import "server-only";

import mongoose from "mongoose";
import Product from "@/models/Product";
import ProductRating from "@/models/ProductRating";
import ReviewStatsJob from "@/models/ReviewStatsJob";
import connectDB from "@/utils/connectDB";
import ReviewStatsCursor from "@/models/ReviewStatsCursor";

interface ReviewStats {
  _id: mongoose.Types.ObjectId;
  numReviews: number;
  avgRating: number;
}

export interface ReviewStatsRepairResult {
  processed: number;
  repaired: number;
  failed: number;
}

export async function enqueueReviewStatsRepair(productId: string): Promise<void> {
  await connectDB();
  await ReviewStatsJob.updateOne(
    { productId: new mongoose.Types.ObjectId(productId) },
    { $setOnInsert: { attempts: 0 }, $unset: { lastError: 1 } },
    { upsert: true },
  );
}

export async function rebuildReviewStats(productId: string): Promise<void> {
  const objectId = new mongoose.Types.ObjectId(productId);
  const stats = await ProductRating.aggregate<ReviewStats>([
    { $match: { product: objectId } },
    {
      $group: {
        _id: null,
        numReviews: { $sum: 1 },
        avgRating: { $avg: "$rating" },
      },
    },
  ]);

  const aggregate = stats[0];
  await Product.updateOne(
    { _id: objectId },
    {
      $set: {
        numReviews: aggregate?.numReviews ?? 0,
        rating: aggregate ? Math.round(aggregate.avgRating * 10) / 10 : 0,
      },
    },
  );
}

export async function processReviewStatsRepairs(
  limit = 50,
): Promise<ReviewStatsRepairResult> {
  await connectDB();
  const jobs = await ReviewStatsJob.find()
    .sort({ createdAt: 1 })
    .limit(limit)
    .lean();
  let repaired = 0;
  let failed = 0;

  for (const job of jobs) {
    try {
      await rebuildReviewStats(job.productId.toString());
      await ReviewStatsJob.deleteOne({ _id: job._id });
      repaired += 1;
    } catch (error) {
      failed += 1;
      const message = error instanceof Error ? error.message : "Unknown error";
      await ReviewStatsJob.updateOne(
        { _id: job._id },
        {
          $inc: { attempts: 1 },
          $set: { lastError: message.slice(0, 1000) },
        },
      );
      console.error("Review stats repair failed:", job.productId.toString(), error);
    }
  }

  return { processed: jobs.length, repaired, failed };
}

export async function reconcileReviewStatsBatch(
  limit = 200,
): Promise<ReviewStatsRepairResult> {
  await connectDB();
  const cursor = await ReviewStatsCursor.findOneAndUpdate(
    { key: "products" },
    { $setOnInsert: { lastProductId: null } },
    { upsert: true, new: true },
  ).lean();
  const lastProductId = cursor?.lastProductId;
  let products = await Product.find(
    lastProductId ? { _id: { $gt: lastProductId } } : {},
  )
    .select("_id")
    .sort({ _id: 1 })
    .limit(limit)
    .lean();

  if (products.length === 0 && lastProductId) {
    products = await Product.find()
      .select("_id")
      .sort({ _id: 1 })
      .limit(limit)
      .lean();
  }

  let repaired = 0;
  let failed = 0;

  for (const product of products) {
    try {
      await rebuildReviewStats(product._id.toString());
      repaired += 1;
    } catch (error) {
      failed += 1;
      console.error("Review stats reconciliation failed:", product._id.toString(), error);
    }
  }

  if (products.length > 0) {
    await ReviewStatsCursor.updateOne(
      { key: "products" },
      { $set: { lastProductId: products[products.length - 1]._id } },
    );
  }

  return { processed: products.length, repaired, failed };
}

import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/utils/connectDB", () => ({ default: vi.fn() }));
vi.mock("@/models/ProductRating", () => ({ default: { aggregate: vi.fn() } }));
vi.mock("@/models/Product", () => ({
  default: {
    updateOne: vi.fn(),
    find: vi.fn(),
  },
}));
vi.mock("@/models/ReviewStatsJob", () => ({
  default: {
    updateOne: vi.fn(),
    find: vi.fn(),
    deleteOne: vi.fn(),
  },
}));
vi.mock("@/models/ReviewStatsCursor", () => ({
  default: {
    findOneAndUpdate: vi.fn(),
    updateOne: vi.fn(),
  },
}));

import Product from "@/models/Product";
import ProductRating from "@/models/ProductRating";
import ReviewStatsJob from "@/models/ReviewStatsJob";
import ReviewStatsCursor from "@/models/ReviewStatsCursor";
import {
  enqueueReviewStatsRepair,
  processReviewStatsRepairs,
  rebuildReviewStats,
  reconcileReviewStatsBatch,
} from "@/utils/reviewStats";

const productModel = vi.mocked(Product);
const ratingModel = vi.mocked(ProductRating);
const jobModel = vi.mocked(ReviewStatsJob);
const cursorModel = vi.mocked(ReviewStatsCursor);
const productId = "507f1f77bcf86cd799439011";

beforeEach(() => {
  vi.clearAllMocks();
  ratingModel.aggregate.mockResolvedValue([
    { _id: productId, numReviews: 2, avgRating: 4.25 },
  ] as never);
  productModel.updateOne.mockResolvedValue({ acknowledged: true } as never);
  jobModel.updateOne.mockResolvedValue({ acknowledged: true } as never);
  jobModel.deleteOne.mockResolvedValue({ deletedCount: 1 } as never);
  cursorModel.findOneAndUpdate.mockReturnValue({
    lean: vi.fn().mockResolvedValue({ lastProductId: null }),
  } as never);
  cursorModel.updateOne.mockResolvedValue({ acknowledged: true } as never);
});

describe("review stats rebuild and repair queue", () => {
  it("rebuilds rounded average and count from persisted reviews", async () => {
    await rebuildReviewStats(productId);

    expect(ratingModel.aggregate).toHaveBeenCalledWith([
      { $match: { product: expect.anything() } },
      {
        $group: {
          _id: null,
          numReviews: { $sum: 1 },
          avgRating: { $avg: "$rating" },
        },
      },
    ]);
    expect(productModel.updateOne).toHaveBeenCalledWith(
      { _id: expect.anything() },
      { $set: { numReviews: 2, rating: 4.3 } },
    );
  });

  it("resets stats to zero when no review documents remain", async () => {
    ratingModel.aggregate.mockResolvedValueOnce([] as never);

    await rebuildReviewStats(productId);

    expect(productModel.updateOne).toHaveBeenCalledWith(
      { _id: expect.anything() },
      { $set: { numReviews: 0, rating: 0 } },
    );
  });

  it("enqueues one repair job per product using an upsert", async () => {
    await enqueueReviewStatsRepair(productId);

    expect(jobModel.updateOne).toHaveBeenCalledWith(
      { productId: expect.anything() },
      { $setOnInsert: { attempts: 0 }, $unset: { lastError: 1 } },
      { upsert: true },
    );
  });

  it("repairs queued products and deletes completed jobs", async () => {
    const job = { _id: "job-1", productId: { toString: () => productId } };
    jobModel.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([job]) }),
      }),
    } as never);

    const result = await processReviewStatsRepairs(10);

    expect(result).toEqual({ processed: 1, repaired: 1, failed: 0 });
    expect(productModel.updateOne).toHaveBeenCalledOnce();
    expect(jobModel.deleteOne).toHaveBeenCalledWith({ _id: "job-1" });
  });

  it("retains failed jobs, increments attempts, and saves the error", async () => {
    const job = { _id: "job-1", productId: { toString: () => productId } };
    jobModel.find.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue([job]) }),
      }),
    } as never);
    ratingModel.aggregate.mockRejectedValueOnce(new Error("temporary outage"));

    const result = await processReviewStatsRepairs(10);

    expect(result).toEqual({ processed: 1, repaired: 0, failed: 1 });
    expect(jobModel.updateOne).toHaveBeenCalledWith(
      { _id: "job-1" },
      {
        $inc: { attempts: 1 },
        $set: { lastError: "temporary outage" },
      },
    );
    expect(jobModel.deleteOne).not.toHaveBeenCalled();
  });

  it("reconciles a bounded batch of products and counts individual failures", async () => {
    productModel.find.mockReturnValue({
      select: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          limit: vi.fn().mockReturnValue({
            lean: vi.fn().mockResolvedValue([
              { _id: { toString: () => productId } },
              { _id: { toString: () => "507f1f77bcf86cd799439012" } },
            ]),
          }),
        }),
      }),
    } as never);
    cursorModel.findOneAndUpdate.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ lastProductId: null }),
    } as never);
    ratingModel.aggregate
      .mockResolvedValueOnce([
        { _id: productId, numReviews: 2, avgRating: 4.25 },
      ] as never)
      .mockRejectedValueOnce(new Error("temporary outage"));

    const result = await reconcileReviewStatsBatch(2);

    expect(result).toEqual({ processed: 2, repaired: 1, failed: 1 });
    expect(productModel.find).toHaveBeenCalledOnce();
    expect(productModel.updateOne).toHaveBeenCalledOnce();
    expect(cursorModel.updateOne).toHaveBeenCalledWith(
      { key: "products" },
      { $set: { lastProductId: expect.anything() } },
    );
  });
});

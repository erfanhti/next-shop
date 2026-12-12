"use server";
import mongoose from "mongoose";
import Review from "@/models/Review";
import ProductRating from "@/models/ProductRating";
import Product from "@/models/Product";
import connectDB from "@/utils/connectDB";
import { revalidatePath } from "next/cache";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { isMongoDuplicateError } from "@/utils/errorHelpers";
import User_Shop from "@/models/User";
import { createNotification } from "@/utils/createNotification";
import {
  enqueueReviewStatsRepair,
  rebuildReviewStats,
} from "@/utils/reviewStats";
import { requireAdmin } from "@/utils/requireAdminFn";
import { escapeRegex } from "@/utils/sanitizeRegex";
import type { IReview } from "@/models/Review";

// ─────────────────────────────────────────
interface SubmitReviewResult {
  success: boolean;
  message: string;
}

export interface ReviewActionResult {
  success: boolean;
  message: string;
}

export interface AdminReviewsQuery {
  search?: string;
  productId?: string;
  rating?: number;
  page?: number;
  targetReviewId?: string;
}

export async function getAdminReviews(input: AdminReviewsQuery = {}) {
  await requireAdmin();
  await connectDB();

  const page = Number.isInteger(input.page) && (input.page ?? 0) > 0 ? input.page! : 1;
  const limit = 20;
  const filter: mongoose.mongo.Filter<IReview> = {};
  const clauses: mongoose.mongo.Filter<IReview>[] = [];
  if (input.productId && mongoose.isValidObjectId(input.productId)) {
    filter.product = new mongoose.Types.ObjectId(input.productId);
  }
  if (Number.isInteger(input.rating) && input.rating! >= 1 && input.rating! <= 5) {
    const matchingRatings = await ProductRating.find({
      rating: input.rating,
      ...(input.productId && mongoose.isValidObjectId(input.productId)
        ? { product: new mongoose.Types.ObjectId(input.productId) }
        : {}),
    }).select("product user").lean();
    clauses.push({
      $or: matchingRatings.length
        ? matchingRatings.map((vote) => ({ product: vote.product, user: vote.user }))
        : [{ _id: { $in: [] } }],
    });
  }
  if (input.search?.trim()) {
    const term = escapeRegex(input.search.trim().slice(0, 100));
    const matchingUsers = await User_Shop.find({ name: { $regex: term, $options: "i" } })
      .select("_id")
      .limit(100)
      .lean();
    const matchingProducts = await Product.find({ name: { $regex: term, $options: "i" } })
      .select("_id")
      .limit(100)
      .lean();
    clauses.push({ $or: [
      { comment: { $regex: term, $options: "i" } },
      { adminReply: { $regex: term, $options: "i" } },
      { user: { $in: matchingUsers.map((user) => user._id) } },
      { product: { $in: matchingProducts.map((product) => product._id) } },
    ] });
  }
  if (clauses.length) filter.$and = clauses;

  const [rows, total] = await Promise.all([
    Review.find(filter)
      .populate("user", "name")
      .populate("product", "name")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Review.countDocuments(filter),
  ]);
  const votePairs = rows.flatMap((review) => {
    const product = review.product as unknown as { _id?: mongoose.Types.ObjectId } | null;
    const user = review.user as unknown as { _id?: mongoose.Types.ObjectId } | null;
    return product?._id && user?._id ? [{ product: product._id, user: user._id }] : [];
  });
  const currentRatings = votePairs.length
    ? await ProductRating.find({ $or: votePairs }).select("product user rating").lean()
    : [];
  const ratingByPair = new Map(
    currentRatings.map((vote) => [`${vote.product.toString()}:${vote.user.toString()}`, vote.rating]),
  );
  const reviewsWithRating = rows.map((review) => {
    const product = review.product as unknown as { _id?: mongoose.Types.ObjectId } | null;
    const user = review.user as unknown as { _id?: mongoose.Types.ObjectId } | null;
    return {
      ...review,
      currentRating: product?._id && user?._id
        ? ratingByPair.get(`${product._id.toString()}:${user._id.toString()}`) ?? null
        : null,
    };
  });
  const totalPages = Math.max(1, Math.ceil(total / limit));
  let targetReviewPage: number | null = null;
  if (input.targetReviewId && mongoose.isValidObjectId(input.targetReviewId)) {
    const target = await Review.findById(input.targetReviewId).select("createdAt").lean();
    if (target) {
      const newerCount = await Review.countDocuments({
        ...filter,
        $or: [
          { createdAt: { $gt: target.createdAt } },
          { createdAt: target.createdAt, _id: { $gt: target._id } },
        ],
      });
      targetReviewPage = Math.floor(newerCount / limit) + 1;
    }
  }

  return {
    reviews: JSON.parse(JSON.stringify(reviewsWithRating)) as Array<Record<string, unknown>>,
    total,
    totalPages,
    currentPage: page,
    targetReviewPage,
  };
}

export async function replyToReview(
  reviewId: string,
  replyInput: string,
): Promise<ReviewActionResult> {
  await requireAdmin();
  if (!mongoose.isValidObjectId(reviewId)) {
    return { success: false, message: "شناسهٔ نظر معتبر نیست." };
  }
  if (typeof replyInput !== "string" || replyInput.trim().length < 1 || replyInput.trim().length > 1000) {
    return { success: false, message: "پاسخ باید بین ۱ تا ۱۰۰۰ نویسه باشد." };
  }

  await connectDB();
  const review = await Review.findByIdAndUpdate(
    reviewId,
    { $set: { adminReply: replyInput.trim(), adminRepliedAt: new Date() } },
    { new: true, runValidators: true },
  ).select("_id user product adminReply");
  if (!review) return { success: false, message: "نظر موردنظر پیدا نشد." };

  await createNotification({
    recipientId: review.user.toString(),
    type: "review_replied",
    title: "پاسخ مدیر به نظر شما",
    message: "مدیر به نظر شما پاسخ داده است. برای مشاهده وارد بخش نظرات محصول شوید.",
    href: `/product/${review.product.toString()}?review=${review._id.toString()}#reviews`,
    entityType: "review",
    entityId: review._id.toString(),
    eventKey: `review-replied:${review._id.toString()}:${new Date().toISOString()}`,
  });

  revalidatePath(`/product/${review.product.toString()}`);
  revalidatePath("/panel/reviews");
  revalidatePath("/panel/notifications");
  revalidatePath("/dashboard/notifications");
  return { success: true, message: "پاسخ شما ثبت شد و برای کاربر اعلان فرستاده شد." };
}

export async function deleteReview(reviewId: string): Promise<ReviewActionResult> {
  await requireAdmin();
  if (!mongoose.isValidObjectId(reviewId)) {
    return { success: false, message: "شناسهٔ نظر معتبر نیست." };
  }
  await connectDB();
  const review = await Review.findByIdAndDelete(reviewId).select("product");
  if (!review) return { success: false, message: "نظر موردنظر پیدا نشد." };
  const productId = review.product.toString();
  revalidatePath(`/product/${productId}`);
  revalidatePath("/panel/reviews");
  return { success: true, message: "نظر با موفقیت حذف شد." };
}

// ─────────────────────────────────────────

export async function submitReview(
  productId: string,
  userId: string,
  rating: number,
  comment: string,
): Promise<SubmitReviewResult> {
  try {
    await connectDB();

    const user = await getServerSession(authOptions);
    if (!user || !user?.user?.id)
      return { success: false, message: "لطفا ابتدا وارد شوید" };

    if (userId !== user.user.id)
      return {
        success: false,
        message: "شما دسترسی لازم برای انجام این عملیات را ندارید",
      };

    if (!mongoose.isValidObjectId(productId)) {
      return { success: false, message: "شناسه محصول معتبر نیست" };
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { success: false, message: "امتیاز وارد شده معتبر نیست" };
    }

    if (typeof comment !== "string" || comment.length > 500) {
      return { success: false, message: "متن نظر بیش از حد طولانی است" };
    }

    const productExists = await Product.exists({ _id: productId, isActive: true });
    if (!productExists) {
      return { success: false, message: "محصول موردنظر پیدا نشد" };
    }

    await ProductRating.findOneAndUpdate(
      { product: productId, user: user.user.id },
      { $set: { rating } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    ).catch(async (error: unknown) => {
      if (!isMongoDuplicateError(error)) throw error;
      await ProductRating.updateOne(
        { product: productId, user: user.user.id },
        { $set: { rating } },
        { runValidators: true },
      );
    });

    let savedReview: { _id: mongoose.Types.ObjectId } | null = null;
    if (comment.trim()) {
      savedReview = await Review.create({
        product: productId,
        user: user.user.id,
        comment: comment.trim(),
      });
    }

    try {
      await rebuildReviewStats(productId);
    } catch (error) {
      console.error("Review stats update error:", error);
      try {
        await enqueueReviewStatsRepair(productId);
      } catch (queueError) {
        console.error("Review stats repair enqueue error:", queueError);
      }
    }

    const admins = savedReview
      ? await User_Shop.find({ role: "ADMIN" }).select("_id").lean()
      : [];
    await Promise.all(admins.map((admin) => createNotification({
      recipientId: admin._id.toString(),
      type: "new_review",
      title: "نظر جدید ثبت شد",
      message: "یک نظر جدید برای محصول ثبت شده است.",
      href: `/panel/reviews?review=${savedReview?._id.toString() ?? ""}`,
      entityType: "review",
      entityId: savedReview?._id.toString() ?? productId,
      eventKey: `review-created:${savedReview?._id.toString()}:${admin._id.toString()}`,
    })));

    revalidatePath(`/product/${productId}`);
    revalidatePath("/");
    revalidatePath("/filter");

    return {
      success: true,
      message: savedReview
        ? "امتیاز شما به‌روز شد و دیدگاه جدیدتان ثبت شد."
        : "امتیاز شما با موفقیت به‌روز شد.",
    };
  } catch (error) {
    return {
      success: false,
      message: "خطایی در ثبت امتیاز رخ داد. لطفاً دوباره تلاش کنید.",
    };
  }
}

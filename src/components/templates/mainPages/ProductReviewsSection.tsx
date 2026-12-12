"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, MessageSquare } from "lucide-react";
import { submitReview } from "@/actions/reviewActions";
import toast from "react-hot-toast";
import { e2p } from "@/utils/replaceNumbers";

export interface ProductReview {
  _id: string;
  user: {
    _id: string;
    name: string;
  };
  rating: number;
  comment?: string;
  createdAt?: string;
}

interface ProductReviewsSectionProps {
  productId: string;
  userId?: string;
  initialReviews: ProductReview[];
  rating: number;
  reviewCount: number;
}

export default function ProductReviewsSection({
  productId,
  userId,
  initialReviews,
  rating,
  reviewCount,
}: ProductReviewsSectionProps) {
  const [starHover, setStarHover] = useState<number>(0);
  const [selectedRating, setSelectedRating] = useState<number>(0);

  const formRef = useRef<HTMLFormElement>(null);

  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const reviews = initialReviews;

  // تعداد نظرات بر اساس امتیاز
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  const totalForDist = reviews.length;

  const formAction = async (formData: FormData): Promise<void> => {
    if (!userId) {
      toast.error("لطفا ابتدا وارد شوید");
      return;
    }

    if (selectedRating === 0) {
      toast.error("لطفاً امتیاز انتخاب کنید");
      return;
    }

    const commentValue = formData.get("comment");

    const comment = typeof commentValue === "string" ? commentValue : "";

    // مقدار امتیاز را قبل از reset نگه می‌داریم
    const ratingToSubmit = selectedRating;

    startTransition(async () => {
      const res = await submitReview(
        productId,
        userId,
        ratingToSubmit,
        comment,
      );

      if (res.success) {
        toast.success(res.message);
        setSelectedRating(0);
        setStarHover(0);
        formRef.current?.reset();
        router.refresh();
      } else {
        toast.error(res.message);
      }
    });
  };

  const totalReviews = reviewCount;
  const totalTextReviews = reviews.filter((review) => review.comment?.trim()).length;

  return (
    <div className="space-y-6">
      {/* Rating Summary */}
      {totalReviews > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-col sm:flex-row gap-6 items-center">
            {/* Overall score */}
            <div className="flex flex-col items-center justify-center bg-sky-50 dark:bg-sky-900/20 rounded-2xl p-4 min-w-35 text-center shrink-0">
              <span className="text-5xl font-black text-sky-700 dark:text-sky-400">
                {e2p(rating.toFixed(1))}
              </span>

              <div className="flex gap-0.5 mt-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={16}
                    className={
                      s <= Math.round(rating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300 dark:text-gray-600"
                    }
                  />
                ))}
              </div>

              <span className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                بر اساس {e2p(totalReviews)} رأی
              </span>
            </div>

            {/* Distribution */}
            <div className="flex-1 space-y-2 w-full">
              {dist.map(({ star, count }) => {
                const pct = totalForDist > 0 ? (count / totalForDist) * 100 : 0;

                return (
                  <div key={star} className="flex items-center gap-3">
                    <div className="flex items-center gap-1 w-16 shrink-0">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {e2p(star)}
                      </span>

                      <Star
                        size={12}
                        className="fill-yellow-400 text-yellow-400"
                      />
                    </div>

                    <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                        }}
                      />
                    </div>

                    <span className="text-xs text-gray-500 dark:text-gray-400 w-5 text-left shrink-0">
                      {e2p(count)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Submit Review Form */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-4">
        <h3 className="font-bold text-gray-800 dark:text-gray-200 mb-4 flex items-center gap-2">
          <MessageSquare size={18} className="text-sky-500" />
          ثبت دیدگاه
        </h3>

        <form
          ref={formRef}
          id="review-form-new"
          action={formAction}
          className="space-y-4"
        >
          {/* Star selector */}
          <div>
            <label className="text-sm text-gray-600 dark:text-gray-400 mb-2 block">
              امتیاز شما:
            </label>

            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setSelectedRating(s)}
                  onMouseEnter={() => setStarHover(s)}
                  onMouseLeave={() => setStarHover(0)}
                  className="focus:outline-none cursor-pointer transition-transform active:scale-90"
                >
                  <Star
                    size={28}
                    className={`transition-colors ${
                      s <= (starHover || selectedRating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300 dark:text-gray-600"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Comment */}
          <div>
            <label
              htmlFor="comment"
              className="text-sm text-gray-600 dark:text-gray-400 mb-2 block"
            >
              دیدگاه (اختیاری):
            </label>

            <textarea
              name="comment"
              id="comment"
              rows={3}
              placeholder="تجربه خرید خود را بنویسید..."
              className="w-full resize-none"
            />
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isPending || selectedRating === 0}
            className="px-6 py-2.5 bg-sky-700 hover:bg-sky-600 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-bold rounded-xl text-sm transition flex items-center gap-2 cursor-pointer active:scale-95"
          >
            {isPending ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                در حال ارسال...
              </>
            ) : (
              "ثبت دیدگاه"
            )}
          </button>
        </form>
      </div>

      {/* Reviews List */}
      {totalTextReviews > 0 ? (
        <div className="space-y-3">
          {reviews.filter((review) => review.comment?.trim()).map((rev) => (
            <div
              key={rev._id}
              className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5"
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-linear-to-br from-sky-500 to-sky-700 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {(rev.user?.name || "؟")[0]}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                    <span className="font-bold text-gray-800 dark:text-gray-200 text-sm">
                      {rev.user?.name || "کاربر ناشناس"}
                    </span>

                    <span className="text-xs text-gray-400">
                      {rev.createdAt
                        ? e2p(
                            new Date(rev.createdAt).toLocaleDateString("fa-IR"),
                          )
                        : ""}
                    </span>
                  </div>

                  {/* Stars */}
                  <div className="flex gap-0.5 mb-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={13}
                        className={
                          s <= rev.rating
                            ? "fill-yellow-400 text-yellow-400"
                            : "text-gray-300 dark:text-gray-600"
                        }
                      />
                    ))}
                  </div>

                  {/* Comment */}
                  {rev.comment && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
                      {rev.comment}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 py-12 text-center">
          <MessageSquare className="w-10 h-10 mx-auto mb-3 text-gray-300 dark:text-gray-600" />

          <p className="text-gray-400 text-sm">هنوز دیدگاهی ثبت نشده است</p>

          <p className="text-gray-300 dark:text-gray-600 text-xs mt-1">
            اولین نفری باشید که نظر می‌دهد!
          </p>
        </div>
      )}
    </div>
  );
}

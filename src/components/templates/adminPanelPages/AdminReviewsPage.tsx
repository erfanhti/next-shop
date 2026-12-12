"use client";

import { deleteReview, replyToReview } from "@/actions/reviewActions";
import Pagination from "@/components/modules/Pagination";
import { e2p } from "@/utils/replaceNumbers";
import { MessageSquare, Star, Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export interface AdminReview {
  _id: string;
  product: { _id: string; name: string } | null;
  user: { _id: string; name: string } | null;
  currentRating?: number | null;
  comment?: string;
  adminReply?: string;
  createdAt?: string;
  adminRepliedAt?: string | null;
}

interface AdminReviewsPageProps {
  reviews: AdminReview[];
  products: Array<{ _id: string; name: string }>;
  total: number;
  totalPages: number;
  currentPage: number;
  targetReviewId?: string;
  search: string;
  productId: string;
  rating: string;
}

export default function AdminReviewsPage(props: AdminReviewsPageProps) {
  const {
    reviews,
    products,
    total,
    totalPages,
    currentPage,
    targetReviewId,
    search,
    productId,
    rating,
  } = props;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!targetReviewId) return;
    const target = document.getElementById(`review-${targetReviewId}`);
    target?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [targetReviewId, reviews]);

  function updateFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("review");
    params.set("page", "1");
    router.push(`${pathname}?${params.toString()}`);
  }

  async function submitReply(reviewId: string, currentReply = "") {
    setBusyId(reviewId);
    try {
      const result = await replyToReview(
        reviewId,
        replies[reviewId] ?? currentReply,
      );
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      router.refresh();
    } catch {
      toast.error("ثبت پاسخ انجام نشد. دوباره تلاش کنید.");
    } finally {
      setBusyId(null);
    }
  }

  async function removeReview(reviewId: string) {
    if (!window.confirm("این نظر و پاسخ آن حذف شود؟")) return;
    setBusyId(reviewId);
    try {
      const result = await deleteReview(reviewId);
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      router.refresh();
    } catch {
      toast.error("حذف نظر انجام نشد. دوباره تلاش کنید.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-5" dir="rtl">
      <header className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white">
          <MessageSquare className="text-sky-600" /> مدیریت نظرهای محصولات
        </h1>
        <p className="mt-2 text-sm text-gray-500">
          {e2p(total)} نظر ثبت شده است.
        </p>
      </header>

      <form
        className="grid gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800 md:grid-cols-3"
        onSubmit={(event) => {
          event.preventDefault();
          updateFilter(
            "search",
            (
              event.currentTarget.elements.namedItem(
                "reviewSearch",
              ) as HTMLInputElement
            ).value,
          );
        }}
      >
        <input
          key={search}
          name="reviewSearch"
          defaultValue={search}
          placeholder="جست‌وجوی متن، محصول یا کاربر"
          className="w-full rounded-xl border border-gray-200 p-3 dark:border-gray-600 dark:bg-gray-900"
        />
        <select
          value={productId}
          onChange={(event) => updateFilter("product", event.target.value)}
          className="w-full rounded-xl border border-gray-200 p-3 dark:border-gray-600 dark:bg-gray-900"
        >
          <option value="">همهٔ محصولات</option>
          {products.map((product) => (
            <option key={product._id} value={product._id}>
              {product.name}
            </option>
          ))}
        </select>
        <select
          value={rating}
          onChange={(event) => updateFilter("rating", event.target.value)}
          className="w-full rounded-xl border border-gray-200 p-3 dark:border-gray-600 dark:bg-gray-900"
        >
          <option value="">همهٔ امتیازها</option>
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>
              {e2p(value)} ستاره
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="cursor-pointer rounded-xl bg-sky-700 px-4 py-2.5 font-bold text-white shadow-md transition-all hover:bg-sky-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800 md:col-span-3"
        >
          جست‌وجو
        </button>
      </form>

      <div className="space-y-4">
        {reviews.length === 0 ? (
          <p className="rounded-2xl bg-white p-10 text-center text-gray-500 dark:bg-gray-800">
            نظری با این مشخصات پیدا نشد.
          </p>
        ) : (
          reviews.map((review) => (
            <article
              id={`review-${review._id}`}
              key={review._id}
              className={`scroll-mt-24 rounded-2xl border bg-white p-5 shadow-sm transition dark:bg-gray-800 ${targetReviewId === review._id ? "border-amber-400 ring-2 ring-amber-200 dark:ring-amber-900" : "border-gray-100 dark:border-gray-700"}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-gray-800 dark:text-gray-100">
                    {review.product?.name ?? "محصول حذف‌شده"}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {review.user?.name ?? "کاربر حذف‌شده"} ·{" "}
                    {review.createdAt
                      ? e2p(
                          new Date(review.createdAt).toLocaleDateString(
                            "fa-IR",
                          ),
                        )
                      : ""}
                  </p>
                </div>
                <div
                  className="flex items-center gap-1 text-amber-500"
                  aria-label={
                    review.currentRating
                      ? `امتیاز فعلی کاربر ${review.currentRating} از ۵`
                      : "این کاربر هنوز امتیازی ثبت نکرده است"
                  }
                >
                  {review.currentRating
                    ? [1, 2, 3, 4, 5].map((value) => (
                        <Star
                          key={value}
                          size={16}
                          className={
                            value <= review.currentRating!
                              ? "fill-current"
                              : "text-gray-300"
                          }
                        />
                      ))
                    : "بدون امتیاز"}
                </div>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-700 dark:text-gray-300">
                {review.comment?.trim() || "این کاربر فقط امتیاز ثبت کرده است."}
              </p>
              <div className="mt-5 rounded-xl bg-sky-50 p-4 dark:bg-sky-950/30">
                <label
                  htmlFor={`reply-${review._id}`}
                  className="mb-2 block text-sm font-bold text-sky-800 dark:text-sky-200"
                >
                  پاسخ عمومی مدیر
                </label>
                <textarea
                  id={`reply-${review._id}`}
                  rows={3}
                  maxLength={1000}
                  value={replies[review._id] ?? review.adminReply ?? ""}
                  onChange={(event) =>
                    setReplies((current) => ({
                      ...current,
                      [review._id]: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-sky-200 bg-white p-3 text-sm dark:border-sky-900 dark:bg-gray-900"
                  placeholder="پاسخ شما زیر نظر برای همه نمایش داده می‌شود"
                />
                <div className="mt-3 flex flex-wrap justify-between gap-2">
                  <button
                    type="button"
                    disabled={busyId === review._id}
                    onClick={() =>
                      void submitReply(review._id, review.adminReply)
                    }
                    className="cursor-pointer rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-sky-600 active:scale-95 disabled:cursor-not-allowed disabled:bg-gray-500 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-800"
                  >
                    {busyId === review._id
                      ? "در حال ثبت…"
                      : review.adminReply
                        ? "ویرایش پاسخ و ارسال اعلان"
                        : "ثبت پاسخ و ارسال اعلان"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === review._id}
                    onClick={() => void removeReview(review._id)}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-600 transition-all hover:border-red-400 hover:bg-red-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-900/40 dark:focus-visible:ring-offset-gray-800"
                  >
                    <Trash2 size={16} /> حذف نظر
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
      {totalPages > 1 && (
        <Pagination currentPage={currentPage} totalPages={totalPages} />
      )}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { FileText, Settings2, MessageSquare } from "lucide-react";
import { e2p } from "@/utils/replaceNumbers";
import ProductSpecsTable from "./ProductSpecsTable";
import ProductReviewsSection, {
  type ProductReview,
} from "./ProductReviewsSection";
import type { IProduct } from "@/models/Product";

export type TabProduct = Omit<IProduct, "category"> & {
  category: {
    _id: string;
    name: string;
  };
};

interface TabSectionsClientProps {
  product: TabProduct;
  userId?: string;
  productId: string;
  reviews: ProductReview[];
  ratings: Array<{ rating: number }>;
  currentUserRating: number;
  rating: number;
}

const TABS = [
  {
    id: "specs",
    label: "مشخصات",
    icon: Settings2,
  },
  {
    id: "desc",
    label: "توضیحات",
    icon: FileText,
  },
  {
    id: "reviews",
    label: "نظرات",
    icon: MessageSquare,
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function TabSectionsClient({
  product,
  userId,
  productId,
  reviews,
  ratings,
  currentUserRating,
  rating,
}: TabSectionsClientProps) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>("specs");
  useEffect(() => {
    if (searchParams.has("review")) setActiveTab("reviews");
  }, [searchParams]);

  const reviewsCount = reviews.length;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto scrollbar-none">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-4 text-sm font-bold transition whitespace-nowrap border-b-2 cursor-pointer ${
                isActive
                  ? "border-sky-600 text-sky-600 dark:text-sky-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              }`}
            >
              <tab.icon size={16} />

              {tab.label}

              {tab.id === "reviews" && reviewsCount > 0 && (
                <span className="bg-sky-100 dark:bg-sky-900/40 text-sky-600 dark:text-sky-400 text-xs font-bold px-2 py-0.5 rounded-full">
                  {e2p(reviewsCount)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="p-3">
        {/* Description */}
        <div className={activeTab === "desc" ? "block" : "hidden"}>
          <div className="prose prose-sm max-w-none dark:prose-invert text-gray-700 dark:text-gray-300 leading-8">
            <p>{product.description}</p>
          </div>
        </div>

        {/* Specs */}
        <div className={activeTab === "specs" ? "block" : "hidden"}>
          <ProductSpecsTable
            specs={product.specs}
            brand={product.brand}
            category={product.category}
            sku={product.sku}
          />
        </div>

        {/* Reviews */}
        <div className={activeTab === "reviews" ? "block" : "hidden"}>
          <ProductReviewsSection
            productId={productId}
            userId={userId}
            initialReviews={reviews}
            ratings={ratings}
            currentUserRating={currentUserRating}
            targetReviewId={searchParams.get("review") ?? undefined}
            rating={rating}
            reviewCount={product.numReviews}
            commentCount={reviewsCount}
          />
        </div>
      </div>
    </div>
  );
}

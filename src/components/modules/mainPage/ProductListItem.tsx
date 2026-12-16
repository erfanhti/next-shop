"use client";
import {
  ImageIcon,
  Star,
  TrendingUp,
  Tag,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { sp, e2p } from "@/utils/replaceNumbers";
import Link from "next/link";
import Image from "next/image";
import type { IProduct } from "@/models/Product";
import { getProductPricing } from "@/utils/productPricing";
import { useDiscountClock } from "@/hooks/useDiscountClock";

interface ProductListItemProps {
  product: IProduct;
}

function ProductListItem({ product }: ProductListItemProps) {
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const isNew = new Date(product.createdAt) >= oneWeekAgo;
  const now = useDiscountClock(product.discountEndsAt);
  const pricing = getProductPricing(product, now);
  const hasDiscount = pricing.hasActiveDiscount;
  const isOutOfStock = product.stock === 0;

  return (
    <Link href={`/product/${product._id}`}>
      <div className="group flex flex-col sm:flex-row bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-500 border border-gray-100 dark:border-gray-700">
        {/* تصویر */}
        <div className="relative w-full sm:w-52 shrink-0 aspect-4/3 sm:aspect-square bg-linear-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center overflow-hidden">
          {product.images?.length > 0 ? (
            <Image
              src={product.images[0].url}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <ImageIcon className="text-gray-300 dark:text-gray-600 transform group-hover:scale-105 transition-transform duration-500" />
          )}

          <div className="absolute w-full top-3 flex justify-between items-center px-3">
            {hasDiscount && (
              <div className="flex items-center gap-1 bg-red-400 text-white text-xs font-black px-3 py-1.5 rounded-full shadow-lg">
                <span>{e2p(product.discount)}% تخفیف</span>
              </div>
            )}
            {isNew && (
              <div className="flex items-center gap-1 bg-sky-500 text-white text-xs font-black px-3 py-1.5 rounded-full shadow-lg mr-auto">
                <TrendingUp className="w-3 h-3" />
                <span>جدید</span>
              </div>
            )}
          </div>
        </div>

        {/* محتوا */}
        <div className="flex flex-col grow p-5 gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-bold text-gray-800 dark:text-gray-100 text-lg line-clamp-1">
                {product.name}
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                <div className="flex items-center gap-1 bg-gray-50 dark:bg-gray-700/60 px-2 py-1 rounded-lg">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span className="text-sm font-bold text-gray-800 dark:text-white">
                    {e2p(product.rating)}
                  </span>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  (از مجموع {e2p(product.numReviews)} رأی)
                </span>

                {product.brand && (
                  <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <Tag className="w-3.5 h-3.5" />
                    {product.brand}
                  </span>
                )}
              </div>
            </div>
          </div>

          {product.description && (
            <p className="hidden sm:block text-sm text-gray-500 dark:text-gray-400 line-clamp-2 leading-6">
              {product.description}
            </p>
          )}

          <div className="mt-auto flex items-center justify-between gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
            {/* وضعیت موجودی */}
            <div>
              {isOutOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 px-2.5 py-1 rounded-full text-xs font-medium">
                  <XCircle className="w-3.5 h-3.5" />
                  ناموجود
                </span>
              ) : product.stock < 5 ? (
                <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2.5 py-1 rounded-full text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  تنها {e2p(product.stock)} عدد مانده
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-2.5 py-1 rounded-full text-xs font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  موجود در انبار
                </span>
              )}
            </div>

            {/* قیمت */}
            <div className="flex flex-col items-end gap-0.5">
              {hasDiscount && (
                <span className="text-xs text-gray-400 dark:text-gray-500 line-through">
                  {sp(product.price)}
                </span>
              )}
              <div className="flex items-baseline gap-1">
                <span
                  className={`font-black text-lg ${hasDiscount ? "text-green-600" : "text-sky-600 dark:text-sky-400"}`}
                >
                  {sp(pricing.finalPrice)}
                </span>
                <span className="text-[10px] text-gray-400 dark:text-gray-500 font-bold">
                  تومان
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default ProductListItem;

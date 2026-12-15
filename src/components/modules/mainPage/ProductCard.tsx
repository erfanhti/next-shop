"use client";

import Image from "next/image";
import Link from "next/link";
import { Image as ImageIcon } from "lucide-react";
import { e2p, sp } from "@/utils/replaceNumbers";
import type { IProduct } from "@/models/Product";
import DiscountCountdown from "@/components/modules/mainPage/DiscountCountdown";
import { getProductPricing } from "@/utils/productPricing";
import { useDiscountClock } from "@/hooks/useDiscountClock";

interface ProductCardProps {
  product: IProduct & { category?: { name?: string } | string };
}

function ProductCard({ product }: ProductCardProps) {
  const now = useDiscountClock(product.discountEndsAt);
  const pricing = getProductPricing(product, now);
  const categoryName =
    typeof product.category === "object" ? product.category?.name : undefined;

  return (
    <Link href={`/product/${product._id}`} className="block h-full">
      <article className="group flex h-full flex-col overflow-hidden rounded-[1.65rem] border border-gray-100 bg-white p-3 shadow-[0_10px_30px_rgba(25,25,25,0.07)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_38px_rgba(25,25,25,0.12)] dark:border-gray-700 dark:bg-gray-800 sm:p-4">
        <div className="relative aspect-square w-full overflow-hidden rounded-[1.15rem] bg-[#efeee9] dark:bg-gray-700">
          {product.images.length > 0 ? (
            <Image
              src={product.images[0].url}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 45vw, (max-width: 1200px) 30vw, 260px"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <ImageIcon
                aria-hidden="true"
                className="h-10 w-10 text-gray-400 dark:text-gray-500"
              />
            </div>
          )}

          {pricing.hasActiveDiscount && (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-[#d92f42] px-3 py-1.5 text-xs font-extrabold text-white shadow-sm">
              {e2p(product.discount)}٪ تخفیف
            </span>
          )}

          {pricing.hasActiveDiscount && product.discountEndsAt && (
            <DiscountCountdown
              endsAt={product.discountEndsAt}
              className="absolute inset-x-2.5 bottom-2.5 flex max-w-none justify-between rounded-xl bg-[#19171c] px-3 py-2.5 text-white shadow-none"
            />
          )}
        </div>

        <div className="flex grow flex-col px-1 pt-4 sm:px-2 sm:pt-5">
          <div className="mb-1 min-h-4 text-xs font-medium text-gray-500 dark:text-gray-400">
            {categoryName ?? ""}
          </div>
          <h2 className="line-clamp-2 min-h-12 text-sm font-extrabold leading-6 text-gray-900 dark:text-gray-100 sm:text-base">
            {product.name}
          </h2>

          <div
            className="mt-auto flex min-h-10 flex-wrap items-baseline justify-start gap-x-2 gap-y-1 pt-2"
            dir="rtl"
          >
            {product.stock === 0 ? (
              <span className="text-md font-medium text-gray-400">ناموجود</span>
            ) : (
              <>
                <span className="text-base font-black tracking-tight text-gray-950 dark:text-white sm:text-lg">
                  {sp(pricing.finalPrice)}
                </span>
                <span className="text-md font-medium text-gray-500 dark:text-gray-400">
                  تومان
                </span>
                {pricing.hasActiveDiscount && (
                  <span className="mr-1 text-md text-gray-400 line-through dark:text-gray-500">
                    {sp(product.price)}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}

export default ProductCard;

"use client";
import Link from "next/link";
import { Star, ChevronLeft } from "lucide-react";
import { sp, e2p } from "@/utils/replaceNumbers";
import { getProductPricing } from "@/utils/productPricing";
import { useDiscountClock } from "@/hooks/useDiscountClock";
import ProductImageGallery from "./ProductImageGallery";
import ProductPurchaseActions from "./ProductPurchaseActions";
import RelatedProducts from "./RelatedProducts";
import TrustBadges from "./TrustBadges";
import TabSectionsClient from "./TabSectionsClient";
import ShareProductButton from "@/components/elements/ShareProductButton";
import AddToWishlistButton from "@/components/modules/mainPage/AddToWishlistButton";
import TrackProductView from "@/components/modules/mainPage/TrackProductView";
import { IProduct } from "@/models/Product";
import { IReview } from "@/models/Review";
import DiscountCountdown from "@/components/modules/mainPage/DiscountCountdown";
import { isDiscountActive } from "@/utils/productPricing";

interface ProductReview extends Omit<IReview, "user" | "createdAt" | "updatedAt" | "adminRepliedAt"> {
  user: {
    _id: string;
    name: string;
  };
  createdAt?: string;
  adminReply?: string;
  adminRepliedAt?: string | null;
}

interface RelatedProduct extends Omit<IProduct, "category"> {
  category: {
    _id: string;
    name: string;
  };
}

interface HomeProduct extends Omit<IProduct, "category"> {
  category: {
    _id: string;
    name: string;
  };
}

interface HomeProductDetailProps {
  product: HomeProduct;
  initialInCart: boolean;
  currentUserId?: string;
  productReviews: ProductReview[];
  productRatings: Array<{ rating: number }>;
  currentUserRating: number;
  initialIsFavorite: boolean;
  relatedProducts: RelatedProduct[];
}

export default function HomeProductDetail({
  product,
  initialInCart,
  currentUserId,
  productReviews,
  productRatings,
  currentUserRating,
  initialIsFavorite,
  relatedProducts,
}: HomeProductDetailProps) {
  const skuFormatted = product.sku
    ? `SKU-${String(product.sku).padStart(5, "0")}`
    : null;

  const pricingNow = useDiscountClock(product.discountEndsAt);
  const hasActiveDiscount = isDiscountActive(product, pricingNow);
  const pricing = getProductPricing(product, pricingNow);
  const savedAmount =
    hasActiveDiscount
      ? Math.round((product.price * product.discount) / 100)
      : 0;

  return (
    <div className="container mx-auto my-4 bg-gray-50 dark:bg-gray-900 p-6 rounded-2xl shadow-md space-y-8">
      {/* ثبت بازدید محصول در localStorage (بدون رندر UI) */}
      <TrackProductView product={product} />

      {/* Breadcrumb */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex min-w-0 items-center gap-1 text-sm text-gray-500 dark:text-gray-400">
          <Link href="/" className="hover:text-sky-600 transition shrink-0">
            خانه
          </Link>
          <ChevronLeft size={14} className="shrink-0" />
          <Link
            href="/filter"
            className="hover:text-sky-600 transition shrink-0"
          >
            محصولات
          </Link>
          {product.category?.name && (
            <>
              <ChevronLeft size={14} className="shrink-0" />
              <Link
                href={`/filter?category=${product.category._id}`}
                className="hover:text-sky-600 transition shrink-0"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronLeft size={14} className="shrink-0" />
          <span className="text-gray-800 dark:text-gray-200 font-medium truncate">
            {product.name}
          </span>
        </nav>
        <div className="grid grid-cols-2 gap-2 self-start sm:self-auto">
          <AddToWishlistButton
            productId={product._id}
            userId={currentUserId}
            initialIsFavorite={initialIsFavorite}
          />
          <ShareProductButton />
        </div>
      </div>

      {/* Hero: Image + Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-5">
          <div className="sticky top-24">
            <ProductImageGallery
              images={product.images}
              productName={product.name}
              discount={product.discount}
              discountEndsAt={product.discountEndsAt}
            />
          </div>
        </div>

        {/* Right: Product Info */}
        <div className="lg:col-span-7 flex flex-col space-y-4 justify-between gap-4 lg:gap-0">
          {/* Badges / Tags */}
          <div className="flex flex-wrap gap-2">
            {product.category?.name && (
              <Link
                href={`/filter?category=${product.category._id}`}
                className="px-3 py-1 text-xs font-medium bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-400 rounded-full hover:bg-sky-200 transition"
              >
                {product.category.name}
              </Link>
            )}
            {product.brand && (
              <span className="px-3 py-1 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
                {product.brand}
              </span>
            )}
            {product.discount > 0 && (
              <span className="px-3 py-1 text-xs font-bold bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 rounded-full">
                ویژه
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white leading-tight">
            {product.name}
          </h1>

          {/* Meta: Rating + SKU */}
          <div className="flex flex-wrap items-center gap-4 text-sm">
            {/* Rating */}
            <div className="flex items-center gap-2">
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={15}
                    className={
                      s <= Math.round(product.rating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300 dark:text-gray-600"
                    }
                  />
                ))}
              </div>
              <span className="font-bold text-gray-700 dark:text-gray-200">
                {e2p(product.rating)}
              </span>
              <span className="text-gray-400">
                ({e2p(product.numReviews)} رأی)
              </span>
            </div>

            {/* Divider */}
            <span className="text-gray-300 dark:text-gray-600">|</span>

            {/* Brand */}
            {product.brand && (
              <span className="text-gray-500 dark:text-gray-400">
                برند:{" "}
                <span className="font-semibold text-gray-700 dark:text-gray-200">
                  {product.brand}
                </span>
              </span>
            )}

            {skuFormatted && (
              <>
                <span className="text-gray-300 dark:text-gray-600">|</span>
                <span className="text-gray-500 dark:text-gray-400 font-mono text-xs">
                  {skuFormatted}
                </span>
              </>
            )}
          </div>

          {/* Price Section */}
          <div className="bg-linear-to-l from-sky-50 to-blue-50 dark:from-sky-900/20 dark:to-blue-900/20 rounded-2xl p-5 border border-sky-100 dark:border-sky-800/40">
            {product.stock === 0 ? (
              <p className="text-gray-400 font-bold text-lg">--- ناموجود ---</p>
            ) : (
              <div className="space-y-2">
                {hasActiveDiscount && (
                  <div className="flex items-center gap-3">
                    <span className="text-gray-400 dark:text-gray-500 line-through text-lg">
                      {sp(product.price)} تومان
                    </span>
                    <span className="bg-red-600 dark:bg-red-400 text-white text-sm font-bold px-2.5 py-0.5 rounded-full">
                      {e2p(product.discount)}٪ تخفیف
                    </span>
                  </div>
                )}
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-black text-sky-700 dark:text-sky-400">
                    {sp(pricing.finalPrice)}
                  </span>
                  <span className="text-lg text-gray-500 dark:text-gray-400">
                    تومان
                  </span>
                </div>
                {hasActiveDiscount && product.discountEndsAt && (
                  <DiscountCountdown
                    endsAt={product.discountEndsAt}
                    className="mt-2"
                  />
                )}
                {savedAmount > 0 && (
                  <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                    🎉 {sp(savedAmount)} تومان سود شما از این خرید !
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Key Features from specs (first 4) */}
          {product.specs && product.specs.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {product.specs.slice(0, 4).map((spec, i) => (
                <div
                  key={i}
                  className="flex flex-col gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-3 border border-gray-200 dark:border-gray-700"
                >
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    {spec.key}
                  </span>
                  <span className="text-sm font-bold text-gray-700 dark:text-gray-200 truncate">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Purchase Actions */}
          <ProductPurchaseActions
            product={product}
            initialInCart={initialInCart}
          />
        </div>
      </div>

      {/* Trust Badges full */}
      <section>
        <TrustBadges />
      </section>

      {/* Tab sections: Description + Specs + Reviews */}

      <TabSectionsClient
        product={product}
        userId={currentUserId}
        productId={product._id}
        reviews={productReviews}
        ratings={productRatings}
        currentUserRating={currentUserRating}
        rating={product.rating}
      />

      {/* Related Products */}
      {relatedProducts && relatedProducts.length > 0 && (
        <RelatedProducts products={relatedProducts} />
      )}
    </div>
  );
}

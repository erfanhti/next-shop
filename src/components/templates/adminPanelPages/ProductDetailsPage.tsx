import type { IProduct } from "@/models/Product";
import { e2p, sp } from "@/utils/replaceNumbers";
import Image from "next/image";
import Link from "next/link";
import type { ICategory } from "@/models/Category";
import TimedDiscountIndicator from "@/components/modules/adminPanel/TimedDiscountIndicator";

interface ProductDetailsPageProps {
  product: IProduct;
  categories: ICategory[];
}

function ProductDetailsPage({ product, categories }: ProductDetailsPageProps) {
  if (!product) {
    return (
      <div className="flex justify-center items-center h-64 font-vazir">
        <div className="animate-spin rounded-full h-30 w-30 border-b-8 border-blue-600"></div>
      </div>
    );
  }

  const {
    name,
    description,
    price,
    finalPrice,
    discount,
    brand,
    images,
    stock,
    specs,
    sku,
    isActive,
    createdAt,
    salesHistory,
    _id,
  } = product;

  const categoryById = new Map(categories.map((item) => [item._id, item]));
  const categoryParts: string[] = [];
  let currentCategory = product.category as unknown as ICategory | null;
  const visitedCategories = new Set<string>();
  while (currentCategory && !visitedCategories.has(currentCategory._id)) {
    categoryParts.unshift(currentCategory.name);
    visitedCategories.add(currentCategory._id);
    currentCategory = currentCategory.parentId
      ? categoryById.get(currentCategory.parentId) ?? null
      : null;
  }
  const categoryPath = categoryParts.join(" / ") || "بدون دسته‌بندی";

  return (
    <div className="min-h-screen dir-rtl text-right font-vazir">
      {/* هدر صفحه */}
      <div className="max-lg:flex-col max-lg:items-start max-lg:gap-2 flex justify-between items-center mb-8 bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
        <div>
          <h1 className="text-2xl font-black text-gray-800 dark:text-gray-300">
            جزئیات کامل <span className="text-sky-600">{name}</span>
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            مشاهده و مدیریت اطلاعات کالا در سیستم
          </p>
          <p className="mt-2 text-sm font-medium text-sky-600">
            دسته‌بندی: {categoryPath}
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href={`/panel/products/edit/${_id}`}
            className="bg-blue-50 dark:bg-gray-700 text-sky-600 dark:text-sky-500 px-5 py-2.5 rounded-xl font-bold hover:bg-blue-100 dark:hover:bg-gray-600 transition-all border border-blue-100 dark:border-gray-700"
          >
            ویرایش محصول
          </Link>
          <Link
            href="/panel/products"
            className="bg-white dark:bg-gray-600 text-gray-600 dark:text-gray-300 px-5 py-2.5 rounded-xl font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-all border border-gray-200 dark:border-gray-700 cursor-pointer"
          >
            بازگشت به لیست
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ستون سمت راست: اطلاعات اصلی و قیمت */}
        <div className="lg:col-span-2 space-y-6">
          {/* کارت اطلاعات کلی */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <div className="flex items-start gap-6">
              <div className="relative w-40 aspect-5/4 bg-gray-100 dark:bg-gray-700 rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 shrink-0">
                <Image
                  src={images[0]?.url}
                  alt={name}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  className="object-cover hover:scale-115 transition-transform duration-500"
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold ${isActive ? "bg-emerald-100 text-emerald-600 dark:bg-emerald-600 dark:text-emerald-50" : "bg-red-100 text-red-600"}`}
                  >
                    {isActive ? "فعال در سایت" : "غیرفعال"}
                  </span>
                  <span className="text-gray-400 text-xs">SKU: {sku}</span>
                </div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-300 mb-2">
                  {name}
                </h2>
                <p className="text-gray-500 dark:text-gray-400 leading-relaxed text-sm line-clamp-2">
                  {description}
                </p>
              </div>
            </div>
          </div>

          {/* کارت مشخصات فنی */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-300 mb-4 pb-3 border-b border-gray-50 dark:border-gray-700">
              مشخصات فنی (Specs)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {specs?.map((spec) => (
                <div
                  key={spec.id}
                  className="flex justify-between p-3 bg-gray-50 dark:bg-gray-600 rounded-xl border border-gray-100 dark:border-gray-600"
                >
                  <span className="text-gray-500 dark:text-gray-300 text-sm">
                    {spec.key}
                  </span>
                  <span className="font-bold text-gray-800 dark:text-gray-300 text-sm">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ستون سمت چپ: وضعیت موجودی و مالی */}
        <div className="space-y-6">
          {/* کارت مالی */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-300 mb-5">
              اطلاعات مالی
            </h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center"></div>
              <span className="text-gray-500 dark:text-gray-300">
                قیمت اصلی :{" "}
              </span>
              <span className="text-gray-400 line-through font-medium">
                {sp(price)}
              </span>
              <small className="text-xs font-normal mr-2 text-gray-400">
                تومان
              </small>
            </div>
            <div className="flex gap-2 items-center">
              <span className="text-gray-500 dark:text-gray-400">تخفیف:</span>
              <span className="text-red-500 dark:text-red-50 font-bold bg-red-50 dark:bg-red-500 px-2 py-1 rounded-lg text-sm">
                {e2p(discount)}%
              </span>
            </div>
            <TimedDiscountIndicator
              discount={discount}
              endsAt={product.discountEndsAt}
            />
            <div className="flex justify-between items-center pt-4 border-t border-dashed border-gray-200 dark:border-gray-700 mt-4">
              <span className="font-bold text-gray-800 dark:text-gray-300">
                قیمت فروش نهایی:
              </span>
              <span className="text-xl font-black text-sky-600">
                {sp(finalPrice)}{" "}
                <small className="text-xs font-normal">تومان</small>
              </span>
            </div>
          </div>
        </div>

        {/* کارت انبارداری */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
          <h3 className="text-lg font-bold text-gray-800 dark:text-gray-300 mb-5">
            وضعیت موجودی
          </h3>
          <div className="flex items-center gap-4 mb-4">
            <div
              className={`text-3xl font-black ${stock > 5 ? "text-gray-800 dark:text-gray-300" : "text-orange-500"}`}
            >
              {sp(stock)}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              عدد موجود در انبار
            </div>
          </div>
          <div className="w-full bg-gray-100 dark:bg-gray-300 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full ${stock > 5 ? "bg-green-500" : "bg-orange-500"}`}
              style={{ width: `${Math.min((stock / 100) * 100, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* اطلاعات سیستمی */}
        <div className="bg-sky-900 p-6 rounded-2xl shadow-sm text-white">
          <h3 className="text-sm font-bold opacity-70 mb-4">اطلاعات سیستمی</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-xs">
              <span className="opacity-60">برند:</span>
              <span className="font-medium">{brand}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="opacity-60">تاریخ ثبت:</span>
              <span className="font-medium">
                {new Date(createdAt).toLocaleDateString("fa-IR")}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="opacity-60">شناسه (ID):</span>
              <span className="font-mono opacity-80 uppercase">
                {product._id}
              </span>
            </div>
          </div>
        </div>

        {/* کارت تاریخچه فروش */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 lg:col-span-2">
          <div className="flex justify-between items-center mb-5">
            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-300">
              تاریخچه فروش
            </h3>
            <span className="text-sm bg-emerald-50 text-emerald-600 dark:bg-emerald-600 dark:text-emerald-50 px-3 py-1 rounded-full font-bold">
              {e2p(product.totalSold || 0)} عدد فروخته شده
            </span>
          </div>

          {!product.salesHistory || product.salesHistory.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">
              هنوز فروشی برای این محصول ثبت نشده است
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {salesHistory
                ?.slice()
                ?.reverse()
                ?.map((sale, i) => (
                  <div
                    key={i}
                    className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-xl text-sm"
                  >
                    <span className="text-gray-600 dark:text-gray-300">
                      {e2p(sale.quantity)} عدد
                    </span>
                    <div className="space-x-8">
                      <Link
                        href={`/panel/orders/${sale?.orderId?._id}`}
                        className="text-sky-600 text-xs"
                      >
                        لینک سفارش
                      </Link>
                      <span className="text-gray-400 text-xs">
                        {new Date(sale.soldAt).toLocaleDateString("fa-IR")}
                      </span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ProductDetailsPage;

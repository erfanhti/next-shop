import { Flame, Sparkles, PercentCircle } from "lucide-react";
import Link from "next/link";
import QuickCategories from "@/components/modules/mainPage/QuickCategories";
import SectionHeader from "@/components/modules/mainPage/SectionHeader";
import ProductRow from "@/components/modules/mainPage/ProductRow";
import RecentlyViewedSection from "@/components/modules/mainPage/RecentlyViewedSection";
import StatsCounterSection from "@/components/modules/mainPage/StatsCounterSection";
import ScrollReveal from "@/components/elements/ScrollReveal";
import HomeCampaignBanners from "@/components/modules/mainPage/HomeCampaignBanners";
import HomeCategoryPromos from "@/components/modules/mainPage/HomeCategoryPromos";
import HomeServiceBanners from "@/components/modules/mainPage/HomeServiceBanners";
import type { IProduct } from "@/models/Product";
import type { ICategory } from "@/models/Category";

interface HomePageProps {
  bestSelling: IProduct[];
  newest: IProduct[];
  discounted: IProduct[];
  categories: ICategory[];
}

function HomePage({
  bestSelling,
  newest,
  discounted,
  categories,
}: HomePageProps) {
  return (
    <div>
      <div className="container mx-auto flex flex-col gap-10 p-4 md:gap-14">
        <ScrollReveal>
          <section className="flex flex-col max-sm:-mx-4 max-sm:-mt-4 max-sm:rounded-none rounded-2xl gap-4 overflow-hidden bg-linear-to-l from-sky-700 via-sky-600 to-sky-500 p-4 shadow-lg dark:from-sky-900 dark:via-sky-800 dark:to-sky-700 sm:gap-6 sm:p-6 lg:grid lg:grid-cols-[0.8fr_1.6fr] lg:items-center lg:gap-4 lg:p-7 xl:grid-cols-[0.75fr_1.75fr]">
            <div className="order-2 flex flex-col items-start gap-3 text-right sm:gap-4 lg:order-1 lg:pr-2">
              <span className="rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm">
                فروشگاه اینترنتی نکست شاپ
              </span>
              <h1 className="text-2xl font-black leading-tight text-white sm:text-3xl xl:text-4xl">
                خرید آسان، تحویل سریع
                <br />
                <span className="text-sky-100">
                  بهترین محصولات با بهترین قیمت
                </span>
              </h1>
              <p className="max-w-xl text-sm leading-7 text-sky-50/90 sm:text-base">
                هزاران محصول متنوع با کیفیت تضمین‌شده و ارسال سریع، منتظر شماست.
                همین حالا خرید خود را شروع کنید.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/filter"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-5 py-3 font-bold text-sky-700 shadow-md transition hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
                >
                  مشاهده محصولات
                </Link>
                <span className="text-xs font-medium text-white/90 sm:text-sm">
                  پرداخت امن · ارسال سریع
                </span>
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <HomeCampaignBanners />
            </div>
          </section>
        </ScrollReveal>

        {/* دسته‌بندی‌های سریع */}
        <ScrollReveal>
          <QuickCategories categories={categories} />
        </ScrollReveal>

        <ScrollReveal>
          <HomeCategoryPromos />
        </ScrollReveal>

        {/* پرفروش‌ترین محصولات */}
        {bestSelling?.length > 0 && (
          <ScrollReveal>
            <section>
              <SectionHeader
                icon={Flame}
                iconColor="bg-orange-500"
                title="پرفروش‌ترین محصولات"
                subtitle="محصولاتی که بیشترین استقبال را داشته‌اند"
                href="/filter?sort=discount_desc"
              />
              <ProductRow products={bestSelling} />
            </section>
          </ScrollReveal>
        )}

        <ScrollReveal>
          <HomeServiceBanners />
        </ScrollReveal>

        {/* محصولات تخفیف‌دار */}
        {discounted?.length > 0 && (
          <ScrollReveal>
            <section>
              <SectionHeader
                icon={PercentCircle}
                iconColor="bg-red-500"
                title="تخفیف‌های محدود"
                subtitle="تخفیف‌های جذاب"
                href="/filter?hasDiscount=true&sort=discount_desc"
              />
              <ProductRow products={discounted} />
            </section>
          </ScrollReveal>
        )}

        {/* جدیدترین محصولات */}
        {newest?.length > 0 && (
          <ScrollReveal>
            <section>
              <SectionHeader
                icon={Sparkles}
                iconColor="bg-sky-500"
                title="جدیدترین محصولات"
                subtitle="تازه‌ترین محصولات اضافه شده به فروشگاه"
                href="/filter?sort=newest"
              />
              <ProductRow products={newest} />
            </section>
          </ScrollReveal>
        )}

        {/* آمار فروشگاه */}
        <ScrollReveal>
          <StatsCounterSection />
        </ScrollReveal>

        {/* به‌تازگی بازدید شده (کلاینت-ساید، از localStorage) */}
        <ScrollReveal>
          <RecentlyViewedSection />
        </ScrollReveal>

        {/* حالت خالی کلی (اگر هیچ محصولی در فروشگاه نبود) */}
        {!bestSelling?.length && !newest?.length && !discounted?.length && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="bg-gray-100 dark:bg-gray-800 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-10 h-10 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300 mb-2">
              هنوز محصولی ثبت نشده است
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              به زودی محصولات جذاب اینجا نمایش داده می‌شوند
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default HomePage;

"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import CategoryCombobox from "@/components/elements/CategoryCombobox";
import PriceFilter from "@/components/elements/PriceFilter";
import StyledSelect from "@/components/elements/StyledSelect";
import type { ProductFiltersController } from "@/hooks/useProductFilters";
import {
  discountOptions,
  sortOptions,
  statusOptions,
  stockOptions,
} from "./productFilterOptions";

interface Category {
  name: string;
  _id: string;
  parentId?: string | null;
}

interface DesktopProductFiltersProps {
  categoryList: Category[];
  filters: ProductFiltersController;
}

function DesktopProductFilters({
  categoryList,
  filters,
}: DesktopProductFiltersProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const fieldClass = "flex min-w-0 flex-col gap-2";
  const labelClass = "text-xs font-bold text-gray-500 dark:text-gray-300";

  return (
    <section className="relative hidden rounded-2xl border border-gray-200 bg-gray-100 p-4 shadow-md dark:border-gray-700 dark:bg-gray-800 md:block">
      <div className="mb-5 border-b border-gray-200 pb-5 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
            <SlidersHorizontal size={19} />
          </span>
          <div>
            <h2 className="text-base font-bold text-gray-800 dark:text-white">
              فیلتر و مرتب‌سازی
            </h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              نمایش محصولات را دقیق‌تر تنظیم کنید
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-[minmax(180px,0.9fr)_minmax(260px,1.2fr)_minmax(180px,0.9fr)_190px] xl:items-end">
        <label className={fieldClass}>
          <span className={labelClass}>ترتیب نمایش</span>
          <StyledSelect
            id="product-sort-filter"
            ariaLabel="مرتب‌سازی محصولات"
            options={sortOptions}
            value={filters.filters.sort}
            onChange={(value) => filters.changeFilter("sort", value)}
          />
        </label>
        <div className={fieldClass}>
          <label className={labelClass} htmlFor="product-category-filter">
            دسته‌بندی
          </label>
          <CategoryCombobox
            id="product-category-filter"
            categories={categoryList}
            value={filters.filters.category}
            emptyLabel="همه محصولات"
            onChange={(value) => filters.changeFilter("category", value)}
            className="h-11 rounded-xl shadow-none [&>button]:h-11"
          />
        </div>
        <div className="flex h-11 items-center">
          <PriceFilter />
        </div>
        <button
          type="button"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((open) => !open)}
          className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
            advancedOpen || filters.hasAdvancedFilter
              ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-900/30 dark:text-sky-300"
              : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
          }`}
        >
          <span>فیلترهای بیشتر</span>
          {filters.hasAdvancedFilter && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] text-white">
              !
            </span>
          )}
          <ChevronDown
            size={16}
            className={`transition-transform ${advancedOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {advancedOpen && (
        <div className="mt-5 rounded-2xl bg-gray-200 p-4 shadow-xs dark:bg-gray-900/40 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-5 w-1 rounded-full bg-sky-500" />
            <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200">
              جزئیات فیلتر
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <label className={fieldClass}>
              <span className={labelClass}>وضعیت نمایش</span>
              <StyledSelect
                id="product-status-filter"
                options={statusOptions}
                value={filters.filters.isActive}
                onChange={(value) => filters.changeFilter("isActive", value)}
              />
            </label>
            <label className={fieldClass}>
              <span className={labelClass}>موجودی</span>
              <StyledSelect
                id="product-stock-filter"
                options={stockOptions}
                value={filters.filters.stock}
                onChange={(value) => filters.changeFilter("stock", value)}
              />
            </label>
            <label className={fieldClass}>
              <span className={labelClass}>نوع تخفیف</span>
              <StyledSelect
                id="product-discount-filter"
                options={discountOptions}
                value={filters.filters.discountType}
                onChange={(value) =>
                  filters.changeFilter("discountType", value)
                }
              />
            </label>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-col-reverse items-start justify-between gap-3 border-t border-gray-200 pt-4 dark:border-gray-700 sm:flex-row sm:items-center">
        <p
          className="text-xs text-gray-500 dark:text-gray-400"
          aria-live="polite"
        >
          {filters.hasFilter
            ? "فیلترهای انتخاب‌شده روی فهرست اعمال شده‌اند"
            : "همه محصولات نمایش داده می‌شوند"}
        </p>
        <button
          type="button"
          onClick={filters.clearDesktopFilters}
          disabled={!filters.hasFilter}
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:bg-transparent dark:text-red-400 dark:hover:bg-red-950/30 dark:disabled:text-gray-500"
        >
          <X size={15} />
          پاک‌کردن فیلترها
        </button>
      </div>
    </section>
  );
}

export default DesktopProductFilters;

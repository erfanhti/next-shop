"use client";

import { useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Check, GripHorizontal, SlidersHorizontal, X } from "lucide-react";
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
import { e2p } from "@/utils/replaceNumbers";

interface Category {
  name: string;
  _id: string;
  parentId?: string | null;
}

interface MobileProductFiltersProps {
  categoryList: Category[];
  filters: ProductFiltersController;
}

function MobileProductFilters({
  categoryList,
  filters,
}: MobileProductFiltersProps) {
  const [sheetSize, setSheetSize] = useState(2);
  const dragStartY = useRef<number | null>(null);
  const fieldClass = "flex min-w-0 flex-col gap-2";
  const labelClass = "text-xs font-bold text-gray-500 dark:text-gray-300";
  const sheetHeights = ["68dvh", "84dvh", "100dvh"];

  const openSheet = () => {
    setSheetSize(2);
    filters.openMobileFilters();
  };

  const handleDragStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleDragEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (dragStartY.current === null) return;
    const deltaY = event.clientY - dragStartY.current;
    if (deltaY > 70) setSheetSize((size) => Math.max(0, size - 1));
    if (deltaY < -70) setSheetSize((size) => Math.min(2, size + 1));
    dragStartY.current = null;
  };

  return (
    <div className="sticky top-20 z-40 -mx-4 bg-transparent px-4 py-2 backdrop-blur-lg md:hidden">
      <button
        type="button"
        onClick={openSheet}
        className="flex min-h-12 w-full items-center justify-between rounded-2xl border border-gray-200 bg-gray-100 px-4 py-3 text-sm font-bold text-gray-800 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal
            size={18}
            className="text-sky-600 dark:text-sky-400"
          />
          فیلتر و مرتب‌سازی
        </span>
        {filters.activeFilterCount > 0 && (
          <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-sky-600 px-1.5 text-xs text-white">
            {e2p(filters.activeFilterCount)}
          </span>
        )}
      </button>

      {filters.mobileOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-100 flex items-end overscroll-contain bg-black/55 backdrop-blur-[2px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget)
                filters.closeMobileFilters();
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-filter-title"
              dir="rtl"
              style={{ height: sheetHeights[sheetSize] }}
              className="flex w-full flex-col rounded-t-[1.75rem] border border-b-0 border-gray-200 bg-white shadow-[0_-16px_60px_rgba(0,0,0,0.2)] transition-[height] duration-300 ease-out dark:border-gray-700 dark:bg-gray-900"
            >
              <button
                type="button"
                aria-label="تغییر اندازه پنل فیلتر"
                onPointerDown={handleDragStart}
                onPointerUp={handleDragEnd}
                onPointerCancel={() => {
                  dragStartY.current = null;
                }}
                className="flex h-7 shrink-0 touch-none items-center justify-center cursor-ns-resize"
              >
                <GripHorizontal
                  size={30}
                  className="text-gray-300 dark:text-gray-600"
                />
              </button>

              <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 pb-4 dark:border-gray-700">
                <div>
                  <h2
                    id="mobile-filter-title"
                    className="font-bold text-gray-900 dark:text-white"
                  >
                    فیلتر و مرتب‌سازی
                  </h2>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    انتخاب‌ها پس از زدن دکمه اعمال می‌شوند
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="بستن فیلترها"
                  onClick={filters.closeMobileFilters}
                  className="rounded-full bg-gray-100 p-2 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                >
                  <X size={20} />
                </button>
              </header>

              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5">
                <label className={fieldClass}>
                  <span className={labelClass}>ترتیب نمایش</span>
                  <StyledSelect
                    id="mobile-product-sort-filter"
                    options={sortOptions}
                    value={filters.draft.sort}
                    onChange={(value) => filters.updateDraft("sort", value)}
                  />
                </label>
                <div className={fieldClass}>
                  <label
                    className={labelClass}
                    htmlFor="mobile-product-category-filter"
                  >
                    دسته‌بندی
                  </label>
                  <CategoryCombobox
                    id="mobile-product-category-filter"
                    categories={categoryList}
                    value={filters.draft.category}
                    emptyLabel="همه محصولات"
                    onChange={(value) => filters.updateDraft("category", value)}
                    className="h-11 rounded-xl [&>button]:h-11"
                  />
                </div>
                <div className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
                  <PriceFilter
                    value={filters.draft.price}
                    onValueChange={(value) =>
                      filters.updateDraft("price", value)
                    }
                  />
                </div>
                <div className="grid grid-cols-1 gap-5 border-t border-gray-200 pt-5 dark:border-gray-700">
                  <label className={fieldClass}>
                    <span className={labelClass}>وضعیت نمایش</span>
                    <StyledSelect
                      id="mobile-product-status-filter"
                      options={statusOptions}
                      value={filters.draft.isActive}
                      onChange={(value) =>
                        filters.updateDraft("isActive", value)
                      }
                    />
                  </label>
                  <label className={fieldClass}>
                    <span className={labelClass}>موجودی</span>
                    <StyledSelect
                      id="mobile-product-stock-filter"
                      options={stockOptions}
                      value={filters.draft.stock}
                      onChange={(value) => filters.updateDraft("stock", value)}
                    />
                  </label>
                  <label className={fieldClass}>
                    <span className={labelClass}>نوع تخفیف</span>
                    <StyledSelect
                      id="mobile-product-discount-filter"
                      options={discountOptions}
                      value={filters.draft.discountType}
                      onChange={(value) =>
                        filters.updateDraft("discountType", value)
                      }
                    />
                  </label>
                </div>
              </div>

              <footer className="flex shrink-0 gap-3 border-t border-gray-200 bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 dark:border-gray-700 dark:bg-gray-900">
                <button
                  type="button"
                  onClick={filters.applyDraft}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 text-sm font-bold text-white transition hover:bg-sky-700"
                >
                  <Check size={17} />
                  اعمال فیلترها
                </button>
                <button
                  type="button"
                  onClick={filters.clearDraft}
                  className="h-12 rounded-xl border border-gray-200 px-4 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  پاک‌کردن
                </button>
              </footer>
            </section>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default MobileProductFilters;

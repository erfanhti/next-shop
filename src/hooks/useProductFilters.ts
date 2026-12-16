"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export interface ProductFilterDraft {
  sort: string;
  category: string;
  isActive: string;
  stock: string;
  discountType: string;
  price: [number, number];
}

export interface ProductFiltersController {
  filters: ProductFilterDraft;
  draft: ProductFilterDraft;
  mobileOpen: boolean;
  hasFilter: boolean;
  hasAdvancedFilter: boolean;
  activeFilterCount: number;
  changeFilter: (name: string, value: string) => void;
  updateDraft: <K extends keyof ProductFilterDraft>(
    key: K,
    value: ProductFilterDraft[K],
  ) => void;
  openMobileFilters: () => void;
  closeMobileFilters: () => void;
  applyDraft: () => void;
  clearDraft: () => void;
  clearDesktopFilters: () => void;
}

const DEFAULT_MAX_PRICE = 1000000000;
const FILTER_KEYS = [
  "category",
  "isActive",
  "stock",
  "discountType",
  "hasDiscount",
  "minPrice",
  "maxPrice",
] as const;

function readDraft(params: URLSearchParams): ProductFilterDraft {
  return {
    sort: params.get("sort") ?? "newest",
    category: params.get("category") ?? "",
    isActive: params.get("isActive") ?? "",
    stock: params.get("stock") ?? "",
    discountType: params.get("discountType") ?? "",
    price: [
      Number(params.get("minPrice") ?? 0),
      Number(params.get("maxPrice") ?? DEFAULT_MAX_PRICE),
    ],
  };
}

function getFilterCount(params: URLSearchParams): number {
  return FILTER_KEYS.filter((key) => params.has(key)).length;
}

export function useProductFilters(): ProductFiltersController {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();
  const params = new URLSearchParams(searchParamsString);
  const filters = readDraft(params);
  const [draft, setDraft] = useState<ProductFilterDraft>(() =>
    readDraft(new URLSearchParams(searchParamsString)),
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  const changeFilter = (name: string, value: string) => {
    const nextParams = new URLSearchParams(searchParamsString);
    if (value) nextParams.set(name, value);
    else nextParams.delete(name);
    nextParams.set("page", "1");
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
  };

  const updateDraft = <K extends keyof ProductFilterDraft>(
    key: K,
    value: ProductFilterDraft[K],
  ) => setDraft((previous) => ({ ...previous, [key]: value }));

  const openMobileFilters = () => {
    setDraft(readDraft(new URLSearchParams(searchParamsString)));
    setMobileOpen(true);
  };

  const applyDraft = () => {
    const nextParams = new URLSearchParams(searchParamsString);
    [...FILTER_KEYS, "sort"].forEach((key) => nextParams.delete(key));

    if (draft.category) nextParams.set("category", draft.category);
    if (draft.isActive) nextParams.set("isActive", draft.isActive);
    if (draft.stock) nextParams.set("stock", draft.stock);
    if (draft.discountType) nextParams.set("discountType", draft.discountType);
    if (draft.sort !== "newest") nextParams.set("sort", draft.sort);
    if (draft.price[0] > 0) nextParams.set("minPrice", String(draft.price[0]));
    if (draft.price[1] < DEFAULT_MAX_PRICE) {
      nextParams.set("maxPrice", String(draft.price[1]));
    }

    nextParams.set("page", "1");
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
    setMobileOpen(false);
  };

  const clearDraft = () =>
    setDraft({
      sort: "newest",
      category: "",
      isActive: "",
      stock: "",
      discountType: "",
      price: [0, DEFAULT_MAX_PRICE],
    });

  const clearDesktopFilters = () => {
    const nextParams = new URLSearchParams(searchParamsString);
    FILTER_KEYS.forEach((key) => nextParams.delete(key));
    nextParams.set("page", "1");
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
  };

  return {
    filters,
    draft,
    mobileOpen,
    hasFilter: getFilterCount(params) > 0,
    hasAdvancedFilter: ["isActive", "stock", "discountType"].some((key) =>
      params.has(key),
    ),
    activeFilterCount: getFilterCount(params),
    changeFilter,
    updateDraft,
    openMobileFilters,
    closeMobileFilters: () => setMobileOpen(false),
    applyDraft,
    clearDraft,
    clearDesktopFilters,
  };
}

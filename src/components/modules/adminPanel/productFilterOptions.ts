import type { StyledSelectOption } from "@/components/elements/StyledSelect";

export const sortOptions: StyledSelectOption[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "oldest", label: "قدیمی‌ترین" },
  { value: "rating_desc", label: "بیشترین امتیاز" },
  { value: "rating_asc", label: "کمترین امتیاز" },
];

export const statusOptions: StyledSelectOption[] = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "true", label: "فعال" },
  { value: "false", label: "غیرفعال" },
];

export const stockOptions: StyledSelectOption[] = [
  { value: "", label: "همه محصولات" },
  { value: "true", label: "موجود" },
  { value: "false", label: "ناموجود" },
];

export const discountOptions: StyledSelectOption[] = [
  { value: "", label: "همه محصولات" },
  { value: "discounted", label: "تخفیف‌دار" },
  { value: "timed", label: "تخفیف مدت‌دار فعال" },
  { value: "none", label: "بدون تخفیف" },
];

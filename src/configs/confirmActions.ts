import { deleteProduct } from "@/actions/productActions";
import { deleteReview } from "@/actions/reviewActions";
import { deleteUser } from "@/actions/userActions";
import { deleteCategory } from "@/actions/categoryActions";
import { deleteCoupon } from "@/actions/couponActions";
import { deleteAddress } from "@/actions/profileActions";
import { deleteShippingMethod } from "@/actions/ShippingMethodActions";
import type { SimpleActionResult } from "@/types/basicTypes";

export const actionConfig = {
  product: {
    title: "آیا این محصول حذف شود؟",
    message:
      "آیا از حذف این محصول اطمینان دارید؟ این عملیات غیر قابل بازگشت است",
    deleteAction: deleteProduct,
  },

  user: {
    title: "آیا این کاربر حذف شود؟",
    message:
      "آیا از حذف این کاربر اطمینان دارید؟ این عملیات غیر قابل بازگشت است",
    deleteAction: deleteUser,
  },

  category: {
    title: "آیا این دسته‌بندی حذف شود؟",
    message:
      "آیا از حذف این دسته‌بندی اطمینان دارید؟ این عملیات غیر قابل بازگشت است",
    deleteAction: deleteCategory,
  },

  coupon: {
    title: "آیا این کد تخفیف حذف شود؟",
    message:
      "آیا از حذف این کد تخفیف اطمینان دارید؟ این عملیات غیر قابل بازگشت است",
    deleteAction: deleteCoupon,
  },

  address: {
    title: "آیا این آدرس حذف شود؟",
    message:
      "آیا از حذف این آدرس اطمینان دارید؟ این عملیات غیر قابل بازگشت است",
    deleteAction: deleteAddress,
  },

  shippingMethod: {
    title: "آیا این روش ارسال حذف شود؟",
    message:
      "آیا از حذف این روش ارسال اطمینان دارید؟ این عملیات غیر قابل بازگشت است",
    deleteAction: deleteShippingMethod,
  },
  review: {
    title: "آیا این دیدگاه حذف شود؟",
    message: "با حذف این دیدگاه، متن و پاسخ مدیر آن برای همیشه پاک می‌شود.",
    deleteAction: deleteReview,
  },
} satisfies Record<
  string,
  {
    title: string;
    message: string;
    deleteAction: (id: string) => Promise<SimpleActionResult>;
  }
>;

export type ActionType = keyof typeof actionConfig;

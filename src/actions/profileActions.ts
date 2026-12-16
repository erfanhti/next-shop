"use server";

import connectDB from "@/utils/connectDB";
import User_Shop from "@/models/User";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { hashPassword, comparePassword } from "@/utils/authPassword";
import { revalidatePath } from "next/cache";
import { passwordSchema, profileSchema, addressSchema } from "@/lib/validation";
import { z } from "zod";
import { requireAdmin } from "@/utils/requireAdminFn";

// ─────────────────────────────────────────
type ProfileFormErrors = z.inferFlattenedErrors<
  typeof profileSchema
>["fieldErrors"];
type PasswordFormErrors = z.inferFlattenedErrors<
  typeof passwordSchema
>["fieldErrors"];
type AddressFormErrors = z.inferFlattenedErrors<
  typeof addressSchema
>["fieldErrors"];

export interface ProfileActionState {
  success: boolean;
  message: string;
  errors?: ProfileFormErrors;
  updatedName?: string;
  updatedEmail?: string;
  actionId?: string | null;
}

export interface PasswordActionState {
  success: boolean;
  message: string;
  errors?: PasswordFormErrors;
  actionId?: string | null;
}

export interface AddressActionState {
  success: boolean;
  message: string;
  errors?: AddressFormErrors;
  actionId?: string | null;
}

interface SimpleActionResult {
  success: boolean;
  message: string;
}

// ─────────────────────────────────────────

async function getCurrentUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

function unauthenticated(): SimpleActionResult {
  return {
    success: false,
    message: "ابتدا وارد حساب کاربری خود شوید",
  };
}

async function updateProfileInternal(
  _previousState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  try {
    await requireAdmin();
    await connectDB();

    const userId = await getCurrentUserId();

    if (!userId) return unauthenticated();

    const form = {
      name: formData.get("name") as string,
      email: formData.get("email") as string,
      nationalCode: formData.get("nationalCode") as string,
      province: formData.get("province") as string,
      city: formData.get("city") as string,
      phoneNumber: formData.get("phoneNumber") as string,
      gender: formData.get("gender") as string,
    };

    const validated = profileSchema.safeParse(form);
    if (!validated.success) {
      return {
        success: false,
        errors: validated.error.flatten().fieldErrors,
        message: "لطفا خطاهای مشخص شده را اصلاح کنید",
      };
    }

    // بررسی تکراری نبودن ایمیل
    const existingUser = await User_Shop.findOne({
      email: validated.data.email,
      _id: { $ne: userId },
    });

    if (existingUser) {
      return {
        success: false,
        errors: { email: ["این ایمیل قبلاً توسط کاربر دیگری استفاده شده است"] },
        message: "این ایمیل قبلاً توسط کاربر دیگری استفاده شده است",
      };
    }

    await User_Shop.findByIdAndUpdate(userId, {
      name: validated.data.name,
      email: validated.data.email,
      nationalCode: validated.data.nationalCode || undefined,
      province: validated.data.province || undefined,
      city: validated.data.city || undefined,
      phoneNumber: validated.data.phoneNumber || undefined,
      gender: validated.data.gender || undefined,
      updatedAt: new Date(),
    });

    revalidatePath("/dashboard/profile");

    return {
      success: true,
      message: "پروفایل با موفقیت بروزرسانی شد",
      updatedName: validated.data.name,
      updatedEmail: validated.data.email,
    };
  } catch (error) {
    console.error("Update profile error:", error);
    return { success: false, message: "خطا در بروزرسانی پروفایل" };
  }
}

export async function updateProfile(
  previousState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const result = await updateProfileInternal(previousState, formData);
  return { ...result, actionId: crypto.randomUUID() };
}

async function updatePasswordInternal(
  _previousState: PasswordActionState,
  formData: FormData,
): Promise<PasswordActionState> {
  try {
    await requireAdmin();
    await connectDB();

    const userId = await getCurrentUserId();

    if (!userId) return unauthenticated();

    const form = {
      currentPassword: formData.get("currentPassword") as string,
      newPassword: formData.get("newPassword") as string,
      confirmPassword: formData.get("confirmPassword") as string,
    };

    const validated = passwordSchema.safeParse(form);
    if (!validated.success) {
      return {
        success: false,
        errors: validated.error.flatten().fieldErrors,
        message: "لطفا خطاهای مشخص شده را اصلاح کنید",
      };
    }

    const user = await User_Shop.findById(userId);
    if (!user) {
      return { success: false, message: "کاربر یافت نشد" };
    }

    const isPasswordValid = await comparePassword(
      validated.data.currentPassword,
      user.password,
    );

    if (!isPasswordValid) {
      return {
        success: false,
        errors: { currentPassword: ["رمز عبور فعلی اشتباه است"] },
        message: "رمز عبور فعلی اشتباه است",
      };
    }

    const hashedPassword = await hashPassword(validated.data.newPassword);

    await User_Shop.findByIdAndUpdate(userId, {
      password: hashedPassword,
      updatedAt: new Date(),
    });

    return { success: true, message: "رمز عبور با موفقیت تغییر یافت" };
  } catch (error) {
    console.error("Update password error:", error);
    return { success: false, message: "خطا در تغییر رمز عبور" };
  }
}

export async function updatePassword(
  previousState: PasswordActionState,
  formData: FormData,
): Promise<PasswordActionState> {
  const result = await updatePasswordInternal(previousState, formData);
  return { ...result, actionId: crypto.randomUUID() };
}

// ─────────────────────────────────────────
// افزودن آدرس جدید
// ─────────────────────────────────────────

async function addAddressInternal(
  _previousState: AddressActionState,
  formData: FormData,
): Promise<AddressActionState> {
  try {
    await connectDB();

    const userId = await getCurrentUserId();

    if (!userId) return unauthenticated();

    const validated = addressSchema.safeParse({
      title: formData.get("title") as string,
      province: formData.get("province") as string,
      city: formData.get("city") as string,
      fullAddress: formData.get("fullAddress") as string,
      postalCode: formData.get("postalCode") as string,
      phoneNumber: formData.get("phoneNumber") as string,
    });

    if (!validated.success) {
      return {
        success: false,
        errors: validated.error.flatten().fieldErrors,
        message: "اطلاعات وارد شده صحیح نیست",
      };
    }

    const user = await User_Shop.findById(userId).select("addresses");
    if (!user) throw new Error("کاربر یافت نشد");

    const isFirstAddress = user.addresses.length === 0;
    user.addresses.push({ ...validated.data, isDefault: isFirstAddress });

    await user.save();

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard/address");

    return { success: true, message: "آدرس جدید با موفقیت اضافه شد" };
  } catch (error) {
    console.error("addAddress error:", error);
    return {
      success: false,
      message: "خطایی در افزودن آدرس رخ داد",
    };
  }
}

export async function addAddress(
  previousState: AddressActionState,
  formData: FormData,
): Promise<AddressActionState> {
  const result = await addAddressInternal(previousState, formData);
  return { ...result, actionId: crypto.randomUUID() };
}

// ─────────────────────────────────────────
// ویرایش آدرس موجود
// ─────────────────────────────────────────

async function updateAddressInternal(
  _previousState: AddressActionState,
  formData: FormData,
): Promise<AddressActionState> {
  try {
    await connectDB();
    const userId = await getCurrentUserId();

    if (!userId) return unauthenticated();

    const addressId = formData.get("addressId") as string;
    if (!addressId) throw new Error("شناسه آدرس نامعتبر است");

    const validated = addressSchema.safeParse({
      title: formData.get("title") as string,
      province: formData.get("province") as string,
      city: formData.get("city") as string,
      fullAddress: formData.get("fullAddress") as string,
      postalCode: formData.get("postalCode") as string,
      phoneNumber: formData.get("phoneNumber") as string,
    });

    if (!validated.success) {
      return {
        success: false,
        errors: validated.error.flatten().fieldErrors,
        message: "اطلاعات وارد شده صحیح نیست",
      };
    }

    const user = await User_Shop.findById(userId).select("addresses");
    if (!user) throw new Error("کاربر یافت نشد");

    const address = user.addresses.id(addressId);
    if (!address) throw new Error("آدرس مورد نظر یافت نشد");

    Object.assign(address, validated.data);
    await user.save();

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard/address");

    return { success: true, message: "آدرس با موفقیت ویرایش شد" };
  } catch (error) {
    console.error("updateAddress error:", error);
    return {
      success: false,
      message: "خطایی در ویرایش آدرس رخ داد",
    };
  }
}

export async function updateAddress(
  previousState: AddressActionState,
  formData: FormData,
): Promise<AddressActionState> {
  const result = await updateAddressInternal(previousState, formData);
  return { ...result, actionId: crypto.randomUUID() };
}

// حذف آدرس
export async function deleteAddress(
  addressId: string,
): Promise<SimpleActionResult> {
  try {
    await connectDB();
    const userId = await getCurrentUserId();

    if (!userId) return unauthenticated();

    const user = await User_Shop.findById(userId).select("addresses");
    if (!user) {
      throw new Error("کاربر یافت نشد");
    }

    const address = user.addresses.find(
      (ad) => ad._id?.toString() === addressId,
    );

    if (!address) throw new Error("آدرس مورد نظر یافت نشد");

    const wasDefault = address.isDefault;
    user.addresses.pull({ _id: addressId });

    // اگر آدرس حذف‌شده پیش‌فرض بود، اولین آدرس باقی‌مانده پیش‌فرض می‌شود
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }
    await user.save();

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard/address");

    return { success: true, message: "آدرس با موفقیت حذف شد" };
  } catch (error) {
    console.error("deleteAddress error:", error);
    return {
      success: false,
      message: "خطایی در حذف آدرس رخ داد",
    };
  }
}

// ─────────────────────────────────────────
// تنظیم آدرس به‌عنوان پیش‌فرض
// ─────────────────────────────────────────
export async function setDefaultAddress(
  addressId: string,
): Promise<SimpleActionResult> {
  try {
    await connectDB();
    const userId = await getCurrentUserId();

    if (!userId) return unauthenticated();

    const user = await User_Shop.findById(userId).select("addresses");
    if (!user) throw new Error("کاربر یافت نشد");

    user.addresses.forEach((addr) => {
      addr.isDefault = addr._id?.toString() === addressId;
    });

    await user.save();

    revalidatePath("/dashboard/profile");
    revalidatePath("/dashboard/address");

    return { success: true, message: "آدرس پیش‌فرض با موفقیت تغییر کرد" };
  } catch (error) {
    console.error("setDefaultAddress error:", error);
    return {
      success: false,
      message: "خطایی در تنظیم آدرس پیش‌فرض رخ داد",
    };
  }
}

"use client";

import { useActionState, useEffect, useState, type ChangeEvent } from "react";
import { useSession } from "next-auth/react";
import { KeyRound, Save, UserRound } from "lucide-react";
import type { IUser } from "@/models/User";
import {
  updatePassword,
  updateProfile,
  type PasswordActionState,
  type ProfileActionState,
} from "@/actions/profileActions";
import { useActionToast } from "@/hooks/useActionToast";
import { IRAN_PROVINCES } from "@/data/iranLocations";
import PhoneNumberInput from "@/components/elements/PhoneNumberInput";
import InputError from "@/components/elements/InputError";
import toast from "react-hot-toast";
import { e2p } from "@/utils/replaceNumbers";

interface AdminProfilePageProps {
  user: IUser;
}

const initialProfileState: ProfileActionState = {
  success: false,
  message: "",
  errors: {},
  actionId: null,
};

const initialPasswordState: PasswordActionState = {
  success: false,
  message: "",
  errors: {},
  actionId: null,
};

export default function AdminProfilePage({ user }: AdminProfilePageProps) {
  const { update } = useSession();
  const [province, setProvince] = useState(user.province ?? "");
  const [city, setCity] = useState(user.city ?? "");
  const cities =
    IRAN_PROVINCES.find((item) => item.name === province)?.cities ?? [];

  const [profileState, profileAction, isProfilePending] = useActionState<
    ProfileActionState,
    FormData
  >(updateProfile, initialProfileState);
  const [passwordState, passwordAction, isPasswordPending] = useActionState<
    PasswordActionState,
    FormData
  >(updatePassword, initialPasswordState);

  useActionToast(profileState);
  useActionToast(passwordState);

  useEffect(() => {
    if (
      profileState.success &&
      profileState.updatedName &&
      profileState.updatedEmail
    ) {
      void update({
        name: profileState.updatedName,
        email: profileState.updatedEmail,
      });
    }
  }, [profileState, update]);

  const handleProfileSubmit = (formData: FormData) => {
    const normalizePhone = (value: string) => {
      const digits = value.replace(/\D/g, "");
      const nationalNumber = digits.startsWith("98") ? digits.slice(2) : digits;
      return nationalNumber.startsWith("0")
        ? nationalNumber
        : `0${nationalNumber}`;
    };

    const unchanged =
      String(formData.get("name") ?? "").trim() === user.name.trim() &&
      String(formData.get("email") ?? "")
        .trim()
        .toLowerCase() === user.email.toLowerCase() &&
      String(formData.get("nationalCode") ?? "").trim() ===
        (user.nationalCode ?? "").trim() &&
      String(formData.get("province") ?? "").trim() ===
        (user.province ?? "").trim() &&
      String(formData.get("city") ?? "").trim() === (user.city ?? "").trim() &&
      normalizePhone(String(formData.get("phoneNumber") ?? "")) ===
        normalizePhone(user.phoneNumber ?? "") &&
      String(formData.get("gender") ?? "") === (user.gender ?? "");

    if (unchanged) {
      toast.error("تغییری در اطلاعات پروفایل ایجاد نشده است");
      return;
    }
    profileAction(formData);
  };

  return (
    <div className="space-y-6" dir="rtl">
      <header>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          حساب کاربری ادمین
        </h1>
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
          اطلاعات شخصی و امنیت حساب خود را مدیریت کنید.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-6 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
            <UserRound className="h-5 w-5 text-sky-600" /> اطلاعات شخصی
          </h2>
          <form action={handleProfileSubmit} className="space-y-4">
            <div className="space-y-2">
              <Field
                label="نام و نام‌خانوادگی"
                name="name"
                defaultValue={user.name}
                disabled={isProfilePending}
                error={profileState.errors?.name}
              />
            </div>
            <div className="space-y-2">
              <Field
                label="ایمیل"
                name="email"
                type="email"
                defaultValue={user.email}
                disabled={isProfilePending}
                required
                autoComplete="email"
                error={profileState.errors?.email}
              />
            </div>
            <div className="space-y-2">
              <Field
                label="کد ملی"
                name="nationalCode"
                defaultValue={user.nationalCode ?? ""}
                disabled={isProfilePending}
                inputMode="numeric"
                maxLength={10}
                onChange={keepDigitsOnly}
                error={profileState.errors?.nationalCode}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField
                label="استان"
                name="province"
                value={province}
                options={IRAN_PROVINCES.map((item) => item.name)}
                disabled={isProfilePending}
                onChange={(value) => {
                  setProvince(value);
                  setCity("");
                }}
                error={profileState.errors?.province}
              />
              <SelectField
                label="شهرستان"
                name="city"
                value={city}
                options={cities}
                disabled={isProfilePending || !province}
                onChange={setCity}
                error={profileState.errors?.city}
              />
            </div>
            <div className="space-y-2">
              <PhoneNumberInput
                defaultValue={user.phoneNumber ?? ""}
                disabled={isProfilePending}
                error={Boolean(profileState.errors?.phoneNumber?.length)}
              />
              <InputError error={profileState.errors?.phoneNumber} />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="gender"
                className="text-sm font-medium text-gray-600 dark:text-gray-400"
              >
                جنسیت
              </label>
              <select
                id="gender"
                name="gender"
                defaultValue={user.gender ?? ""}
                disabled={isProfilePending}
                className="w-full"
              >
                <option value="">انتخاب نشده</option>
                <option value="male">مرد</option>
                <option value="female">زن</option>
                <option value="other">سایر</option>
              </select>
            </div>
            <p className="pt-1 text-xs text-gray-400">
              عضویت از:{" "}
              {e2p(new Date(user.createdAt).toLocaleDateString("fa-IR"))}
            </p>
            <button
              type="submit"
              disabled={isProfilePending}
              className="flex items-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />{" "}
              {isProfilePending ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </button>
          </form>
        </section>

        <section className="h-fit rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
            <KeyRound className="h-5 w-5 text-orange-500" /> تغییر رمز عبور
          </h2>
          <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
            برای امنیت حساب، رمز فعلی را برای ثبت رمز جدید وارد کنید.
          </p>
          <form action={passwordAction} className="space-y-4">
            <div className="space-y-2">
              <Field
                label="رمز عبور فعلی"
                name="currentPassword"
                type="password"
                disabled={isPasswordPending}
                autoComplete="current-password"
                error={passwordState.errors?.currentPassword}
              />
            </div>
            <div className="space-y-2">
              <Field
                label="رمز عبور جدید"
                name="newPassword"
                type="password"
                disabled={isPasswordPending}
                autoComplete="new-password"
                error={passwordState.errors?.newPassword}
              />
            </div>
            <div className="space-y-2">
              <Field
                label="تکرار رمز عبور جدید"
                name="confirmPassword"
                type="password"
                disabled={isPasswordPending}
                autoComplete="new-password"
                error={passwordState.errors?.confirmPassword}
              />
            </div>
            <button
              type="submit"
              disabled={isPasswordPending}
              className="flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <KeyRound className="h-4 w-4" />{" "}
              {isPasswordPending ? "در حال تغییر..." : "تغییر رمز عبور"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

interface FieldProps {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  disabled: boolean;
  required?: boolean;
  autoComplete?: string;
  inputMode?: "text" | "numeric" | "tel" | "email";
  maxLength?: number;
  error?: string[];
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
}

function Field({
  label,
  name,
  type = "text",
  defaultValue,
  disabled,
  required,
  autoComplete,
  inputMode,
  maxLength,
  error,
  onChange,
}: FieldProps) {
  const hasError = Boolean(error?.length);
  return (
    <>
      <label
        htmlFor={name}
        className={`text-sm font-medium ${hasError ? "text-red-500" : "text-gray-600 dark:text-gray-400"}`}
      >
        {error?.[0] ?? label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        disabled={disabled}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        onChange={onChange}
        aria-invalid={hasError}
        className={`w-full ${hasError ? "border-red-400 focus:border-red-500 focus:ring-red-500/20" : ""}`}
      />
      <InputError error={error} />
    </>
  );
}

interface SelectFieldProps {
  label: string;
  name: string;
  value: string;
  options: readonly string[];
  disabled: boolean;
  error?: string[];
  onChange: (value: string) => void;
}

function SelectField({
  label,
  name,
  value,
  options,
  disabled,
  error,
  onChange,
}: SelectFieldProps) {
  const hasError = Boolean(error?.length);
  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className={`text-sm font-medium ${hasError ? "text-red-500" : "text-gray-600 dark:text-gray-400"}`}
      >
        {error?.[0] ?? label}
      </label>
      <select
        id={name}
        name={name}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={hasError}
        className={`w-full ${hasError ? "border-red-400 focus:border-red-500 focus:ring-red-500/20" : ""}`}
      >
        <option value="">انتخاب {label}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}

function keepDigitsOnly(event: ChangeEvent<HTMLInputElement>) {
  event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "");
}

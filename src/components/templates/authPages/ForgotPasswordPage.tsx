"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/actions/passwordResetActions";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import InputError from "../../elements/InputError";
import type { ForgotPasswordActionState } from "@/actions/passwordResetActions";
import { useActionToast } from "@/hooks/useActionToast";

function ForgotPasswordPage() {
  const [state, formAction, isPending] = useActionState<
    ForgotPasswordActionState | null | undefined,
    FormData
  >(requestPasswordReset, null);

  useActionToast(
    state ?? { success: false, message: "", actionId: null },
    3000,
  );

  return (
    <main className="relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-8 sm:px-8 lg:px-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 -top-40 h-96 w-96 rounded-full bg-sky-200/50 blur-3xl dark:bg-sky-900/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -left-32 h-120 w-120 rounded-full bg-indigo-100/70 blur-3xl dark:bg-indigo-950/30"
      />

      <section className="relative grid w-full max-w-6xl overflow-hidden rounded-4xl border border-white/70 bg-white shadow-[0_32px_100px_-48px_rgba(15,45,75,0.35)] dark:border-white/10 dark:bg-[#17222e] lg:min-h-155 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-14 lg:px-16 lg:py-16">
          <Link
            href="/"
            className="mb-10 inline-flex w-fit items-center gap-3 text-gray-800 dark:text-white"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-lg shadow-sky-600/20">
              <ShoppingBag size={21} />
            </span>
            <span className="text-lg font-extrabold">نکست شاپ</span>
          </Link>

          <div className="mb-8">
            <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-4xl">
              بازیابی رمز عبور
            </h1>
            <p className="mt-3 text-sm leading-7 text-gray-500 dark:text-gray-400">
              ایمیل حساب کاربری‌تان را وارد کنید تا لینک بازیابی برای شما ارسال
              شود.
            </p>
          </div>

          {state?.success === true ? (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800/50 dark:bg-emerald-900/20">
              <CheckCircle2
                size={21}
                className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              />
              <p className="text-sm leading-7 text-emerald-800 dark:text-emerald-300">
                {state.message}
              </p>
            </div>
          ) : (
            <form action={formAction} className="flex flex-col gap-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-gray-700 dark:text-gray-200"
                >
                  ایمیل
                </label>
                <div className="relative">
                  <Mail
                    aria-hidden="true"
                    size={18}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="email"
                    name="email"
                    id="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    className="w-full rounded-2xl border border-gray-200 bg-gray-50 py-3.5 pr-11! pl-4 text-sm transition placeholder:text-gray-400 focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-white/10"
                  />
                </div>
                <div className="mt-1.5 min-h-4">
                  {state?.errors?.email && (
                    <InputError error={state.errors.email} />
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="mt-1 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-sky-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-600/20 transition hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500/30 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <span>در حال ارسال</span>
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  </>
                ) : (
                  <>
                    ارسال لینک بازیابی <ArrowRight size={17} />
                  </>
                )}
              </button>
            </form>
          )}

          <Link
            href="/signin"
            className="mt-7 inline-flex items-center justify-center gap-2 text-sm font-bold text-sky-700 hover:underline dark:text-sky-300"
          >
            <ArrowRight size={16} /> بازگشت به صفحهٔ ورود
          </Link>
        </div>

        <aside className="relative hidden overflow-hidden bg-linear-to-br from-[#082b45] via-[#075985] to-[#0284c7] p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, rgba(255,255,255,.38) 0 1px, transparent 1.5px)",
              backgroundSize: "26px 26px",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-28 -right-24 h-128 w-lg rounded-full border border-white/10 bg-white/5"
          />
          <div
            aria-hidden="true"
            className="absolute bottom-16 right-12 h-72 w-72 rounded-full border border-white/10 bg-white/5"
          />
          <div className="relative z-10 flex items-center gap-2 text-sm font-semibold text-sky-100">
            <Sparkles size={16} /> همراه شما تا بازگشت به حساب
          </div>
          <div className="relative z-10 max-w-lg pb-4">
            <span className="mb-5 inline-flex rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs text-sky-50">
              فرایندی ساده و امن
            </span>
            <h2 className="text-4xl font-black leading-[1.45]">
              دوباره به حساب‌تان
              <br />
              دسترسی پیدا کنید.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-8 text-sky-100/85">
              لینک بازیابی به ایمیل حساب شما فرستاده می‌شود تا بتوانید رمز
              تازه‌ای انتخاب کنید و خریدتان را ادامه دهید.
            </p>
            <div className="mt-10 flex items-center gap-3 text-sm text-sky-100">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10">
                <ShieldCheck size={19} />
              </span>{" "}
              لینک بازیابی فقط برای شما ارسال می‌شود
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default ForgotPasswordPage;

"use client";

import EditShippingMethodModal from "@/components/modules/modals/EditShippingMethodModal";
import InputError from "@/components/elements/InputError";
import ConfirmModal from "@/components/modules/modals/ConfirmModal";
import DeleteButton from "@/components/elements/DeleteButton";
import { useActionState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { e2p, sp } from "@/utils/replaceNumbers";
import { SquarePen } from "lucide-react";
import {
  createShippingMethod,
  type ShippingMethodActionState,
} from "@/actions/ShippingMethodActions";
import type { IShippingMethod } from "@/models/ShippingMethod";
import { useActionToast } from "@/hooks/useActionToast";

interface ShippingMethodsPageProps {
  shippingMethods: IShippingMethod[];
}

const SHIPPING_TIME_OPTIONS = [
  "۱ تا ۲ روز کاری",
  "۲ تا ۳ روز کاری",
  "۳ تا ۴ روز کاری",
  "۴ تا ۵ روز کاری",
] as const;

const initialState: ShippingMethodActionState = {
  message: "",
  success: false,
  errors: {},
  actionId: null,
};

export default function ShippingMethodsPage({
  shippingMethods: initialShippingMethods,
}: ShippingMethodsPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [state, formAction, isPending] = useActionState<
    ShippingMethodActionState,
    FormData
  >(createShippingMethod, initialState);

  const methodId = searchParams.get("methodId");

  useActionToast(state);

  const deleteShippingMethodHandler = (id: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("deleteId", id);

    router.replace(`${pathname}?${params.toString()}`, {
      scroll: false,
    });
  };

  const editMethodHandler = (id: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("methodId", id);
    router.replace(`${pathname}?${params.toString()}`, {
      scroll: false,
    });
  };

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* فرم ایجاد */}
      <div className="w-full lg:w-1/3">
        <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-lg">
          <h2 className="text-lg font-bold text-gray-800 dark:text-gray-300 mb-6 flex items-center gap-2">
            <span className="w-2 h-7 bg-sky-500 rounded-full"></span>
            ایجاد روش ارسال جدید
          </h2>

          <form action={formAction} className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                کلید منحصربفرد (به زبان انگلیسی بدون فاصله)
              </label>

              <input
                type="text"
                name="value"
                placeholder="مثلا : express"
                className="w-full"
              />

              <InputError error={state?.errors?.value} />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                عنوان نمایشی
              </label>

              <input
                type="text"
                name="label"
                placeholder="مثلا : ارسال سریع"
                className="w-full"
              />

              <InputError error={state?.errors?.label} />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                هزینه ارسال ( تومان )
              </label>

              <input
                type="number"
                name="price"
                min="0"
                placeholder={e2p(`مثلا ${sp(200000)} تومان`)}
                className="w-full"
              />

              <InputError error={state?.errors?.price} />
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                زمان ارسال
              </label>

              <select name="time" defaultValue="" className="w-full" required>
                <option value="" disabled>
                  انتخاب زمان ارسال
                </option>
                {SHIPPING_TIME_OPTIONS.map((time) => (
                  <option key={time} value={time}>
                    {time}
                  </option>
                ))}
              </select>

              <InputError error={state?.errors?.time} />
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full bg-sky-700 hover:bg-sky-600 disabled:bg-gray-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg active:scale-95 cursor-pointer"
            >
              {isPending ? "در حال ذخیره..." : "ثبت روش ارسال"}
            </button>
          </form>
        </div>
      </div>

      {/* لیست */}
      <div className="w-full lg:w-2/3">
        <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-lg overflow-hidden">
          <div className="p-6 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-lg font-bold text-gray-800 dark:text-gray-300 mb-1 flex items-center gap-2">
              <span className="w-2 h-7 bg-sky-500 rounded-full"></span>
              لیست روش‌های ارسال
            </h2>

            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              مدیریت روش‌های ارسال فروشگاه
            </p>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {initialShippingMethods?.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-gray-400 dark:text-gray-300 italic">
                  هنوز هیچ روش ارسالی ثبت نشده است!
                </p>
              </div>
            ) : (
              initialShippingMethods.map((method, index) => (
                <div
                  key={method._id}
                  className="flex items-center justify-between p-4 bg-transparent hover:bg-gray-100 dark:bg-transparent dark:hover:bg-gray-700/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-sky-50 dark:bg-gray-700 text-sky-600 dark:text-gray-300 rounded-lg flex items-center justify-center font-bold text-md">
                      {e2p(index + 1)}
                    </div>

                    <div>
                      <p className="text-gray-700 dark:text-gray-300 font-bold">
                        {method.label}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                        <span className="px-2 py-1 rounded-md bg-sky-50 text-sky-600 dark:bg-gray-700 dark:text-gray-300 font-mono">
                          {method.value}
                        </span>

                        <span className="text-gray-500 dark:text-gray-400">
                          {sp(method.price)} تومان
                        </span>

                        <span className="text-gray-300 dark:text-gray-600">
                          •
                        </span>

                        <span className="text-gray-500 dark:text-gray-400">
                          {e2p(method.time)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-center gap-2 [&_button]:cursor-pointer">
                    <button
                      onClick={() => editMethodHandler(method._id)}
                      className="p-1.5 text-sky-600 dark:hover:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-700/60 rounded-lg transition-colors"
                      title="ویرایش"
                    >
                      <SquarePen size={22} />
                    </button>

                    <DeleteButton
                      onClick={() => deleteShippingMethodHandler(method._id)}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <ConfirmModal actionType="shippingMethod" />

      {methodId && (
        <EditShippingMethodModal
          methods={initialShippingMethods}
          key={searchParams.get("methodId")}
        />
      )}
    </div>
  );
}

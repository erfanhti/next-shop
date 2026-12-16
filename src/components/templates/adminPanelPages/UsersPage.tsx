"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import ConfirmModal from "@/components/modules/modals/ConfirmModal";
import EditUserModal from "@/components/modules/modals/EditUserModal";
import { e2p } from "@/utils/replaceNumbers";
import Pagination from "@/components/modules/Pagination";
import DeleteButton from "@/components/elements/DeleteButton";
import { SquarePen, Wallet as WalletIcon } from "lucide-react";
import EditUserWalletModal from "@/components/modules/modals/EditUserWalletModal";
import type { IUser } from "@/models/User";
import SearchInput from "@/components/modules/adminPanel/SearchInput";

interface UsersPageProps {
  users: IUser[];
  currentPage: number;
  totalPages: number;
  totalUsers: number;
}

function UsersPage({
  users,
  currentPage = 1,
  totalPages = 1,
  totalUsers = 0,
}: UsersPageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const walletUserId = searchParams.get("walletUserId");
  const editUserId = searchParams.get("editUserId");

  const deleteUserHandler = (id: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("deleteId", id);
    router.replace(`${pathname}?${params.toString()}`, {
      scroll: false,
    });
  };

  const editUserHandler = (id: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("editUserId", id);
    router.replace(`${pathname}?${params.toString()}`, {
      scroll: false,
    });
  };

  const editWalletHandler = (id: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set("walletUserId", id);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const role = searchParams.get("role") ?? "";
  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <div>
      <SearchInput placeholder="جستجوی نام یا ایمیل کاربر ..." />
      <div className="p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-800">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-300 flex items-center gap-3">
            <span className="w-2 h-8 bg-sky-500 rounded-full"></span>
            لیست کاربران
          </h2>
          <span className="text-sm text-gray-500 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 px-4 py-2 rounded-lg border border-gray-100 dark:border-gray-700">
            تعداد کل: {e2p(totalUsers) || 0} نفر
          </span>
        </div>

        <div className="my-4 flex flex-wrap gap-2">
          {[
            { value: "", label: "همه" },
            { value: "ADMIN", label: "ادمین‌ها" },
            { value: "USER", label: "کاربران عادی" },
          ].map((item) => (
            <button
              key={item.value ?? "all"}
              type="button"
              onClick={() => updateParam("role", item.value)}
              className={`cursor-pointer rounded-xl border px-4 py-2 text-sm font-medium transition-all ${role === item.value ? "border-sky-700 bg-sky-700 text-white" : "border-gray-200 bg-gray-50 text-gray-600 hover:border-sky-600 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-400"}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-md">
          <table className="w-full text-md text-right text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-200/70 text-gray-800 dark:bg-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700">
              <tr className=" text-gray-500 dark:text-gray-300 text-sm [&_th]:px-4 [&_th]:py-5 [&_th]:font-semibold [&_th]:text-center">
                <th className="w-12">#</th>
                <th>نام کاربر</th>
                <th>ایمیل</th>
                <th>تاریخ ثبت‌نام</th>
                <th>نقش</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {users?.map((user, index) => (
                <React.Fragment key={user._id}>
                  <tr className="hover:bg-blue-50/40 dark:hover:bg-gray-600/30 transition-colors duration-200 [&_td]:px-4 [&_td]:py-4 [&_td]:text-center whitespace-nowrap">
                    <td>
                      <div className="font-medium text-gray-800 dark:text-gray-300">
                        {e2p(index + 1 + (currentPage - 1) * 10)}
                      </div>
                    </td>
                    <td>
                      <div className="font-medium text-gray-800 dark:text-gray-300">
                        {user.name}
                      </div>
                    </td>
                    <td>
                      <div className="text-gray-600 dark:text-gray-300 text-sm dir-ltr inline-block">
                        {user.email}
                      </div>
                    </td>
                    <td>
                      <div className="text-gray-600 text-sm dark:text-gray-400">
                        {new Date(user.createdAt).toLocaleDateString("fa-IR")}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          user.role === "ADMIN"
                            ? "bg-sky-100 text-sky-700 dark:bg-sky-700/60 dark:text-sky-300"
                            : "bg-emerald-100 text-emerald-700  dark:bg-emerald-700/60 dark:text-emerald-300"
                        }`}
                      >
                        {user.role === "ADMIN"
                          ? "مدیر کل (ادمین)"
                          : "کاربر عادی"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center justify-center gap-2 [&_button]:cursor-pointer">
                        <button
                          onClick={() => editWalletHandler(user._id)}
                          className="p-1.5 text-emerald-600 dark:hover:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-700/60 rounded-lg transition-colors"
                          title="مدیریت کیف پول"
                        >
                          <WalletIcon size={22} />
                        </button>
                        {/* دکمه ویرایش */}
                        <button
                          onClick={() => editUserHandler(user._id)}
                          className="p-1.5 text-sky-600 dark:hover:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-700/60 rounded-lg transition-colors"
                          title="ویرایش"
                        >
                          <SquarePen size={22} />
                        </button>
                        {/* دکمه حذف */}

                        <DeleteButton
                          onClick={() => deleteUserHandler(user._id)}
                        />
                      </div>
                    </td>
                  </tr>

                  {walletUserId === user._id && (
                    <EditUserWalletModal
                      userId={user._id}
                      userName={user.name}
                    />
                  )}
                  {editUserId === user._id && (
                    <EditUserModal
                      userId={user._id}
                      name={user.name}
                      email={user.email}
                      role={user.role}
                    />
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>

          {users.length === 0 && (
            <div className="py-20 text-center text-gray-400">
              هیچ کاربری برای نمایش یافت نشد.
            </div>
          )}
        </div>
        {totalPages > 1 && (
          <Pagination currentPage={currentPage} totalPages={totalPages} />
        )}
        <ConfirmModal actionType="user" />
      </div>
    </div>
  );
}

export default UsersPage;

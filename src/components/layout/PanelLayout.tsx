"use client";

import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import ThemeHandler from "../elements/ThemeHandler";
import SignOutButton from "../elements/SignOutButton";
import type { LucideIcon } from "lucide-react";
import {
  Home,
  PlusCircle,
  Layers,
  Grid,
  Users,
  Menu,
  X,
  Percent,
  ShoppingBag,
  Truck,
  MessageSquare,
  MessageCircle,
  Store,
  UserIcon,
  Bell,
  UserStar,
  UserRoundCog,
  ChevronDown,
} from "lucide-react";
import NotificationBell from "@/components/modules/notifications/NotificationBell";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

interface PanelAdminLayoutProps {
  children: ReactNode;
}

const navGroups: NavGroup[] = [
  {
    id: "overview",
    label: "نمای کلی",
    items: [
      { href: "/panel", label: "داشبورد", icon: Home, exact: true },
      { href: "/panel/notifications", label: "اعلان‌ها", icon: Bell },
    ],
  },
  {
    id: "sales",
    label: "فروش و سفارش‌ها",
    items: [
      { href: "/panel/orders", label: "مدیریت سفارشات", icon: ShoppingBag },
      { href: "/panel/coupons", label: "مدیریت کد های تخفیف", icon: Percent },
      {
        href: "/panel/shippingMethods",
        label: "مدیریت روش های ارسال ",
        icon: Truck,
      },
    ],
  },
  {
    id: "catalog",
    label: "محصولات و دسته‌بندی‌ها",
    items: [
      { href: "/panel/products", label: "لیست محصولات", icon: Layers },
      { href: "/panel/products/add", label: "افزودن محصول", icon: PlusCircle },
      { href: "/panel/category", label: "مدیریت دسته‌بندی‌ها", icon: Grid },
    ],
  },
];

const standaloneNavItems: NavItem[] = [
  { href: "/panel/users", label: "مدیریت کاربرها", icon: Users },
  { href: "/panel/tickets", label: "مدیریت تیکت‌ها", icon: MessageSquare },
  { href: "/panel/reviews", label: "مدیریت کامنت ها", icon: MessageCircle },
  { href: "/panel/profile", label: "مشخصات ادمین", icon: UserRoundCog },
];

function PanelAdminLayout({ children }: PanelAdminLayoutProps) {
  const pathname = usePathname();
  const [isOpenMenu, setIsOpenMenu] = useState(false);
  const [openGroupIds, setOpenGroupIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpenMenu) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
    };
  }, [isOpenMenu]);

  const isActive = (item: NavItem): boolean => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const activeGroupId = navGroups.find((group) =>
    group.items.some(isActive),
  )?.id;

  useEffect(() => {
    setOpenGroupIds(activeGroupId ? [activeGroupId] : []);
  }, [activeGroupId]);

  const activeClass = (item: NavItem): string =>
    isActive(item)
      ? "bg-sky-700 dark:bg-sky-700 text-white shadow-md shadow-sky-100 dark:shadow-sky-950"
      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white";

  const closeMenu = () => setIsOpenMenu(false);

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky md:fixed top-0 z-50 w-full h-20 bg-white/40 dark:bg-gray-900 backdrop-blur-md border-b border-gray-100 dark:border-gray-800 flex items-center justify-between px-6 shadow-sm">
        <div>
          <Link
            href="/panel"
            className="flex items-center gap-2 text-sky-700 dark:text-sky-500 font-bold text-2xl md:text-3xl tracking-tight"
          >
            <UserStar
              className="text-sky-700 dark:text-sky-500"
              size={28}
              strokeWidth={2.8}
            />
            پنل ادمین
          </Link>
        </div>

        <div className="hidden md:flex gap-4 items-center">
          <NotificationBell isAdmin />
          <ThemeHandler />
          <SignOutButton />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <NotificationBell isAdmin />
          <button
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-xl transition-colors"
            onClick={() => setIsOpenMenu(!isOpenMenu)}
            aria-label="Toggle menu"
          >
            <Menu size={26} strokeWidth={1.5} />
          </button>
        </div>
      </header>

      <div className="md:flex md:pt-20 md:h-screen md:overflow-hidden">
        {/* Mobile Overlay */}
        {isOpenMenu && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 md:hidden"
            onClick={closeMenu}
          />
        )}
        {/* Sidebar - Desktop + Mobile Drawer */}
        <aside
          className={`
            fixed md:static overflow-y-scroll z-60 h-full inset-y-0 right-0 w-72 bg-white dark:bg-gray-800 
            border-l border-gray-200 dark:border-gray-700 p-4 
            flex flex-col gap-2 shadow-xl 
            md:z-auto
            transition-transform duration-300 ease-in-out
            ${isOpenMenu ? "translate-x-0" : "translate-x-full md:translate-x-0"}`}
        >
          {/* Close Button - Mobile */}
          <div className="px-4 pt-4 mb-2 text-sm tracking-widest text-gray-400 dark:text-gray-400 font-bold flex justify-between items-center">
            <span>منوی ادمین</span>
            <button
              className="md:hidden text-gray-500 dark:text-gray-400"
              onClick={closeMenu}
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <nav
            className="flex flex-col gap-1.5 font-medium text-sm"
            aria-label="دسترسی‌های پنل"
          >
            {navGroups.map((group) => {
              const isOpen = openGroupIds.includes(group.id);
              const hasActiveItem = group.items.some(isActive);

              return (
                <section key={group.id} className="rounded-xl">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`panel-nav-${group.id}`}
                    onClick={() =>
                      setOpenGroupIds((current) =>
                        isOpen
                          ? current.filter((id) => id !== group.id)
                          : [...current, group.id],
                      )
                    }
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-right transition-colors ${
                      hasActiveItem
                        ? "text-sky-700 dark:text-sky-400"
                        : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                    }`}
                  >
                    <span>{group.label}</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`panel-nav-${group.id}`}
                      className="flex flex-col gap-1 pr-2"
                    >
                      {group.items.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={closeMenu}
                          aria-current={isActive(item) ? "page" : undefined}
                          className={`flex items-center gap-3 rounded-xl p-3 transition-all duration-200 ${activeClass(item)}`}
                        >
                          <item.icon className="h-5 w-5 shrink-0" />
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
            <div
              aria-hidden="true"
              className="my-2 border-t border-gray-200 dark:border-gray-700"
            />
            {standaloneNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenu}
                aria-current={isActive(item) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl p-3 transition-all duration-200 ${activeClass(item)}`}
              >
                <item.icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-700">
            <p className="mb-2 px-3 text-xs font-bold text-gray-400 dark:text-gray-500">
              دسترسی سریع
            </p>
            <nav className="flex flex-col gap-1.5 font-medium text-sm">
              <Link
                href="/"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl p-3 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
              >
                <Store className="h-5 w-5" />
                فروشگاه
              </Link>
              <Link
                href="/dashboard"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl p-3 text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white"
              >
                <UserIcon className="h-5 w-5" />
                پنل کاربری
              </Link>
            </nav>
          </div>

          {/* Footer Section */}
          <div className="mt-auto">
            <div className="mb-4 md:hidden flex justify-between">
              <SignOutButton />
              <ThemeHandler />
            </div>
            <div className="p-4 max-md:hidden bg-gray-50 dark:bg-gray-700/50 rounded-2xl border border-dashed border-gray-200 dark:border-gray-600">
              <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed text-center">
                خوش آمدید! شما با سطح دسترسی{" "}
                <b className="text-sky-600 dark:text-sky-500">مدیر کل</b> وارد
                شده‌اید.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="p-4 md:flex-1 md:overflow-y-auto md:p-6">
          <div className="max-w-full mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

export default PanelAdminLayout;

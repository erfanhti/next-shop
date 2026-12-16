import { sp, e2p } from "@/utils/replaceNumbers";
import Link from "next/link";
import {
  ShoppingBag,
  Heart,
  User,
  Clock,
  CheckCircle,
  Package,
} from "lucide-react";

interface DashboardUser {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
}

type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

interface DashboardOrder {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  totalPrice: number;
  createdAt: string;
}

interface UserDashboardPageProps {
  user: DashboardUser;
  orders: DashboardOrder[];
  favoritesCount: number;
}

const STATUS_MAP: Record<
  OrderStatus,
  {
    label: string;
    color: string;
  }
> = {
  pending: {
    label: "در انتظار",
    color:
      "text-yellow-600 bg-yellow-50 dark:bg-yellow-900/30 dark:text-yellow-400",
  },
  confirmed: {
    label: "تایید شده",
    color: "text-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:text-blue-400",
  },
  processing: {
    label: "در حال پردازش",
    color:
      "text-purple-600 bg-purple-50 dark:bg-purple-900/30 dark:text-purple-400",
  },
  shipped: {
    label: "ارسال شده",
    color: "text-sky-600 bg-sky-50 dark:bg-sky-900/30 dark:text-sky-400",
  },
  delivered: {
    label: "تحویل داده شده",
    color:
      "text-green-600 bg-green-50 dark:bg-green-900/30 dark:text-green-400",
  },
  cancelled: {
    label: "لغو شده",
    color: "text-red-600 bg-red-50 dark:bg-red-900/30 dark:text-red-400",
  },
};

export default function UserDashboardPage({
  user,
  orders,
  favoritesCount,
}: UserDashboardPageProps) {
  const totalOrders = orders.length;
  const deliveredOrders = orders.filter((o) => o.status === "delivered").length;
  const pendingOrders = orders.filter(
    (o) =>
      o.status === "pending" ||
      o.status === "processing" ||
      o.status === "confirmed" ||
      o.status === "shipped",
  ).length;
  // const cancelledOrders = orders.filter((o) => o.status === "cancelled").length;
  const totalSpent = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.totalPrice, 0);

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* خوش‌آمدگویی */}
      <div className="bg-linear-to-l from-sky-600 to-sky-800 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold mb-1">خوش آمدید، {user.name} 👋</h1>
        <p className="text-sky-100 text-sm">
          خلاصه‌ای از فعالیت‌های شما در فروشگاه
        </p>
      </div>

      {/* کارت‌های آمار */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="کل سفارشات"
          value={e2p(totalOrders)}
          icon={<ShoppingBag className="w-6 h-6 text-sky-600" />}
          bg="bg-sky-300 dark:bg-sky-900/50"
          href="/dashboard/orders"
        />
        <StatCard
          title="تحویل‌شده"
          value={e2p(deliveredOrders)}
          icon={<CheckCircle className="w-6 h-6 text-green-600" />}
          bg="bg-green-300 dark:bg-green-900/50"
        />
        <StatCard
          title="در جریان"
          value={e2p(pendingOrders)}
          icon={<Clock className="w-6 h-6 text-yellow-600" />}
          bg="bg-yellow-300 dark:bg-yellow-900/50"
        />
        <StatCard
          title="علاقه‌مندی‌ها"
          value={e2p(favoritesCount)}
          icon={<Heart className="w-6 h-6 text-red-500" />}
          bg="bg-red-300 dark:bg-red-900/50"
          href="/dashboard/favorites"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* آخرین سفارشات */}
        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
              <span className="w-1.5 h-6 bg-sky-500 rounded-full"></span>
              آخرین سفارشات
            </h2>
            <Link
              href="/dashboard/orders"
              className="text-sm text-sky-600 hover:text-sky-700 dark:text-sky-400 transition"
            >
              مشاهده همه ←
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div className="text-center py-10 text-gray-400">
              <Package className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>هنوز سفارشی ثبت نکرده‌اید</p>
              <Link
                href="/"
                className="text-sky-600 text-sm mt-2 inline-block hover:underline"
              >
                رفتن به فروشگاه
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <div
                  key={order._id}
                  className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-700/50 hover:bg-gray-100 dark:hover:bg-gray-700 transition"
                >
                  <div>
                    <p className="font-mono text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {order.orderNumber}
                    </p>
                    <p className="font-bold text-gray-800 dark:text-gray-200 text-sm">
                      {sp(order.totalPrice)} تومان
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_MAP[order.status]?.color}`}
                    >
                      {STATUS_MAP[order.status]?.label}
                    </span>
                    <p className="text-xs text-gray-400 hidden sm:block">
                      {e2p(
                        new Date(order.createdAt).toLocaleDateString("fa-IR"),
                      )}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* اطلاعات کاربر + میانبرها */}
        <div className="flex flex-col gap-4">
          {/* پروفایل */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-md border border-gray-100 dark:border-gray-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-sky-100 dark:bg-sky-900/40 flex items-center justify-center">
                <User className="w-6 h-6 text-sky-600" />
              </div>
              <div>
                <p className="font-bold text-gray-800 dark:text-gray-200">
                  {user.name}
                </p>
                <p className="text-xs text-gray-400 truncate">{user.email}</p>
              </div>
            </div>
            <div className="text-xs text-gray-400 mb-4">
              عضو از {e2p(new Date(user.createdAt).toLocaleDateString("fa-IR"))}
            </div>
            <Link
              href="/dashboard/profile"
              className="block w-full text-center py-2 rounded-xl border border-sky-600 text-sky-600 hover:bg-sky-600 hover:text-white transition text-sm font-medium"
            >
              ویرایش پروفایل
            </Link>
          </div>

          {/* مجموع خرید */}
          <div className="bg-linear-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-2xl border border-green-100 dark:border-green-800 p-5">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">
              مجموع خرید شما
            </p>
            <p className="text-2xl font-bold text-green-700 dark:text-green-400">
              {sp(totalSpent)} تومان
            </p>
            <p className="text-xs text-gray-400 mt-1">
              از {e2p(deliveredOrders)} سفارش تحویل‌شده
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value?: string;
  icon: React.ReactNode;
  bg: string;
  href?: string;
}

function StatCard({ title, value, icon, bg, href }: StatCardProps) {
  const content = (
    <div
      className={`${bg} rounded-2xl p-5 flex items-center gap-4 border border-transparent hover:border-gray-200 dark:hover:border-gray-600 transition`}
    >
      <div className="p-2 bg-white/70 dark:bg-gray-800/70 rounded-xl shadow-sm">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-700 dark:text-gray-200">
          {value}
        </p>
        <p className="text-xs text-gray-600 dark:text-gray-400">{title}</p>
      </div>
    </div>
  );

  if (href) return <Link href={href}>{content}</Link>;
  return content;
}

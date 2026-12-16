"use client";

import { useRef, useState, useTransition } from "react";
import { e2p, sp } from "@/utils/replaceNumbers";
import {
  ShoppingBag,
  Users,
  Package,
  DollarSign,
  Clock,
  XCircle,
} from "lucide-react";
import {
  getOrdersAnalytics,
  getUsersAnalytics,
  getProductsAnalytics,
  getPaymentMethodsAnalytics,
} from "@/actions/dashboardActions";
import type { PaymentMethodsAnalyticsData } from "@/actions/dashboardActions";

// chart primitives
import ChartSection from "@/components/charts/ChartSection";
import PeriodSelector from "@/components/charts/PeriodSelector";

// chart sections
import OrdersChart from "@/components/charts/OrdersChart";
import type { OrdersChartProps } from "@/components/charts/OrdersChart";
import UsersChart from "@/components/charts/UsersChart";
import type { UsersChartProps } from "@/components/charts/UsersChart";
import ProductsChart from "@/components/charts/ProductsChart";
import type { ProductsChartProps } from "@/components/charts/ProductsChart";
import PaymentMethodsChart from "@/components/charts/PaymentMethodsChart";

// standalone UI blocks
import StatCard from "@/components/modules/adminPanel/DashboardStatCard";
import CouponsTable from "@/components/templates/adminPanelPages/CouponsTable";
import type { SerializedCoupon } from "@/components/templates/adminPanelPages/CouponsTable";

interface OverviewStats {
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  totalProducts: number;
  totalCategories: number;
  pendingOrders: number;
  cancelledOrders: number;
  growth: { revenue: number; orders: number; users: number };
}

type OrdersAnalyticsData = OrdersChartProps["data"];
type UsersAnalyticsData = UsersChartProps["data"];
type ProductsAnalyticsData = ProductsChartProps["data"];

interface CouponsData {
  coupons: SerializedCoupon[];
  total: number;
  totalPages: number;
}

interface DashboardPageProps {
  adminName: string;
  adminEmail: string;
  overviewStats: OverviewStats;
  initialOrdersData: OrdersAnalyticsData;
  initialUsersData: UsersAnalyticsData;
  initialProductsData: ProductsAnalyticsData;
  initialPaymentMethodsData: PaymentMethodsAnalyticsData;
  initialCoupons: CouponsData;
}

// ─── hook: encapsulates period state + data fetch for one analytics section ──
function useAnalyticsSection<T>(
  initialData: T,
  fetchFn: (
    period?: string,
    customStart?: string,
    customEnd?: string,
  ) => Promise<T>,
) {
  const [period, setPeriod] = useState("monthly");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [data, setData] = useState(initialData);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, startTransition] = useTransition();
  const requestIdRef = useRef(0);

  const loadData = (request: () => Promise<T>) => {
    const requestId = ++requestIdRef.current;
    setError(null);
    startTransition(async () => {
      try {
        const result = await request();
        if (requestId === requestIdRef.current) {
          setData(result);
        }
      } catch (error) {
        console.error("Dashboard analytics error:", error);
        if (requestId === requestIdRef.current) {
          setError("دریافت اطلاعات این نمودار با خطا مواجه شد.");
        }
      }
    });
  };

  const handlePeriodChange = (p: string) => {
    setPeriod(p);
    if (p === "custom") return;
    loadData(() => fetchFn(p));
  };

  const handleCustomChange = (type: "start" | "end", val: string) => {
    const newStart = type === "start" ? val : customStart;
    const newEnd = type === "end" ? val : customEnd;
    if (type === "start") setCustomStart(val);
    if (type === "end") setCustomEnd(val);
    if (newStart && newEnd) {
      loadData(() => fetchFn("custom", newStart, newEnd));
    }
  };

  return {
    period,
    customStart,
    customEnd,
    data,
    isLoading,
    error,
    handlePeriodChange,
    handleCustomChange,
  };
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function DashboardPage({
  adminName,
  adminEmail,
  overviewStats,
  initialOrdersData,
  initialUsersData,
  initialProductsData,
  initialPaymentMethodsData,
  initialCoupons,
}: DashboardPageProps) {
  const orders = useAnalyticsSection<OrdersAnalyticsData>(
    initialOrdersData,
    getOrdersAnalytics,
  );
  const users = useAnalyticsSection<UsersAnalyticsData>(
    initialUsersData,
    getUsersAnalytics,
  );
  const products = useAnalyticsSection<ProductsAnalyticsData>(
    initialProductsData,
    getProductsAnalytics,
  );
  const paymentMethods = useAnalyticsSection<PaymentMethodsAnalyticsData>(
    initialPaymentMethodsData,
    getPaymentMethodsAnalytics,
  );

  return (
    <div className="space-y-6">
      {/* ── Page Header ── */}
      <div className="bg-linear-to-l from-sky-600 to-sky-800 rounded-2xl p-6 text-white shadow-md">
        <h1 className="text-2xl font-black mb-1">داشبورد مدیریت</h1>
        <p className="text-sky-100 text-sm">خلاصه کامل عملکرد فروشگاه</p>
        <div className="mt-4 flex flex-col gap-1 border-t border-white/20 pt-3 text-sm sm:flex-row sm:items-center sm:gap-5">
          <span className="font-semibold">{adminName}</span>
          <span className="text-sky-100">{adminEmail}</span>
        </div>
      </div>

      {/* ── Primary stat cards ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="درآمد کل (تومان)"
          value={sp(overviewStats.totalRevenue) ?? ""}
          icon={<DollarSign size={22} className="text-amber-600" />}
          iconBg="bg-amber-50"
          growth={overviewStats.growth.revenue}
          subtitle="نسبت به ماه گذشته"
        />
        <StatCard
          title="کل سفارشات"
          value={e2p(overviewStats.totalOrders) ?? ""}
          icon={<ShoppingBag size={22} className="text-sky-600" />}
          iconBg="bg-sky-50"
          growth={overviewStats.growth.orders}
          subtitle="نسبت به ماه گذشته"
        />
        <StatCard
          title="کل کاربران"
          value={e2p(overviewStats.totalUsers) ?? ""}
          icon={<Users size={22} className="text-purple-600" />}
          iconBg="bg-purple-50"
          growth={overviewStats.growth.users}
          subtitle="نسبت به ماه گذشته"
        />
        <StatCard
          title="کل محصولات"
          value={e2p(overviewStats.totalProducts) ?? ""}
          icon={<Package size={22} className="text-emerald-600" />}
          iconBg="bg-emerald-50"
          subtitle={`در ${e2p(overviewStats.totalCategories)} دسته‌بندی`}
        />
      </div>

      {/* ── Secondary alert cards ── */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/40 rounded-2xl p-5 flex items-center gap-4">
          <div className="p-3 bg-yellow-100 dark:bg-yellow-900/40 rounded-xl">
            <Clock size={22} className="text-yellow-600 dark:text-yellow-400" />
          </div>
          <div>
            <p className="text-sm text-yellow-700 dark:text-yellow-400">
              سفارشات در انتظار
            </p>
            <p className="text-2xl font-black text-yellow-800 dark:text-yellow-300">
              {e2p(overviewStats.pendingOrders)}
            </p>
          </div>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 rounded-2xl p-5 flex items-center gap-4">
          <div className="p-3 bg-red-100 dark:bg-red-900/40 rounded-xl">
            <XCircle size={22} className="text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm text-red-700 dark:text-red-400">
              سفارشات لغو شده
            </p>
            <p className="text-2xl font-black text-red-800 dark:text-red-300">
              {e2p(overviewStats.cancelledOrders)}
            </p>
          </div>
        </div>
      </div>

      {/* ── Orders analytics ── */}
      <ChartSection
        title="آنالیز سفارشات"
        loading={orders.isLoading}
        error={orders.error}
        extra={
          <PeriodSelector
            period={orders.period}
            onChange={orders.handlePeriodChange}
            customStart={orders.customStart}
            customEnd={orders.customEnd}
            onCustomChange={orders.handleCustomChange}
          />
        }
      >
        <OrdersChart data={orders.data} />
      </ChartSection>

      {/* ── Payment methods analytics ── */}
      <ChartSection
        title="روش‌های پرداخت سفارش‌ها"
        loading={paymentMethods.isLoading}
        error={paymentMethods.error}
        extra={
          <PeriodSelector
            period={paymentMethods.period}
            onChange={paymentMethods.handlePeriodChange}
            customStart={paymentMethods.customStart}
            customEnd={paymentMethods.customEnd}
            onCustomChange={paymentMethods.handleCustomChange}
          />
        }
      >
        <PaymentMethodsChart data={paymentMethods.data} />
      </ChartSection>

      {/* ── Users analytics ── */}
      <ChartSection
        title="آنالیز کاربران"
        loading={users.isLoading}
        error={users.error}
        extra={
          <PeriodSelector
            period={users.period}
            onChange={users.handlePeriodChange}
            customStart={users.customStart}
            customEnd={users.customEnd}
            onCustomChange={users.handleCustomChange}
          />
        }
      >
        <UsersChart data={users.data} />
      </ChartSection>

      {/* ── Products & categories analytics ── */}
      <ChartSection
        title="آنالیز محصولات و دسته‌بندی‌ها"
        loading={products.isLoading}
        error={products.error}
        extra={
          <PeriodSelector
            period={products.period}
            onChange={products.handlePeriodChange}
            customStart={products.customStart}
            customEnd={products.customEnd}
            onCustomChange={products.handleCustomChange}
          />
        }
      >
        <ProductsChart data={products.data} />
      </ChartSection>

      {/* ── Coupons table ── */}
      <CouponsTable initialData={initialCoupons} />
    </div>
  );
}

import DashboardPage from "@/components/templates/adminPanelPages/DashboardPage";
import ErrorPage from "@/components/templates/ErrorPage";
import {
  getOverviewStats,
  getOrdersAnalytics,
  getUsersAnalytics,
  getProductsAnalytics,
  getPaymentMethodsAnalytics,
  getCouponsForDashboard,
} from "@/actions/dashboardActions";
import { connection } from "next/server";
import { Suspense } from "react";
import PageSkeleton from "@/components/skeletons/PageSkeletons";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import User_Shop from "@/models/User";
import connectDB from "@/utils/connectDB";

const serialize = (data: unknown) => JSON.parse(JSON.stringify(data));

export default function Panel() {
  return (
    <Suspense fallback={<PageSkeleton variant="dashboard" />}>
      <PanelContent />
    </Suspense>
  );
}

async function PanelContent() {
  await connection();

  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;
    if (!userId || session.user.role !== "ADMIN") {
      return <ErrorPage error="برای مشاهدهٔ این صفحه دسترسی ندارید" />;
    }

    await connectDB();
    const [
      overviewStats,
      ordersAnalytics,
      usersAnalytics,
      productsAnalytics,
      paymentMethodsAnalytics,
      couponsData,
      admin,
    ] = await Promise.all([
      getOverviewStats(),
      getOrdersAnalytics("monthly"),
      getUsersAnalytics("monthly"),
      getProductsAnalytics("monthly"),
      getPaymentMethodsAnalytics("monthly"),
      getCouponsForDashboard({ page: 1, limit: 8 }),
      User_Shop.findById(userId).select("name email").lean(),
    ]);

    if (!admin) return <ErrorPage error="اطلاعات حساب ادمین پیدا نشد" />;

    return (
      <DashboardPage
        adminName={admin.name}
        adminEmail={admin.email}
        overviewStats={serialize(overviewStats)}
        initialOrdersData={serialize(ordersAnalytics)}
        initialUsersData={serialize(usersAnalytics)}
        initialProductsData={serialize(productsAnalytics)}
        initialPaymentMethodsData={serialize(paymentMethodsAnalytics)}
        initialCoupons={serialize(couponsData)}
      />
    );
  } catch (error) {
    console.error("Panel Error:", error);
    return <ErrorPage error="خطا در دریافت اطلاعات صفحه پنل ادمین" />;
  }
}

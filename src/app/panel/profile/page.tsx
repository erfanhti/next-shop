import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import User_Shop from "@/models/User";
import connectDB from "@/utils/connectDB";
import ErrorPage from "@/components/templates/ErrorPage";
import AdminProfilePage from "@/components/templates/adminPanelPages/AdminProfilePage";
import { connection } from "next/server";
import { Suspense } from "react";
import PageSkeleton from "@/components/skeletons/PageSkeletons";

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton variant="form" />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  await connection();

  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id;

    if (!userId || session.user.role !== "ADMIN") {
      return <ErrorPage error="برای مشاهدهٔ این صفحه دسترسی ندارید" />;
    }

    await connectDB();
    const user = await User_Shop.findById(userId).select(
      "name email createdAt nationalCode province city phoneNumber gender",
    );

    if (!user) {
      return <ErrorPage error="اطلاعات حساب ادمین پیدا نشد" />;
    }

    return <AdminProfilePage user={JSON.parse(JSON.stringify(user))} />;
  } catch (error) {
    console.error("Admin Profile Page error:", error);
    return <ErrorPage error="خطا در بارگذاری اطلاعات حساب ادمین" />;
  }
}

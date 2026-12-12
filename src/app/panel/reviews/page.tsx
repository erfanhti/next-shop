import { getAdminReviews } from "@/actions/reviewActions";
import PageSkeleton from "@/components/skeletons/PageSkeletons";
import ErrorPage from "@/components/templates/ErrorPage";
import AdminReviewsPage from "@/components/templates/adminPanelPages/AdminReviewsPage";
import type { AdminReview } from "@/components/templates/adminPanelPages/AdminReviewsPage";
import Product from "@/models/Product";
import connectDB from "@/utils/connectDB";
import { connection } from "next/server";
import { Suspense } from "react";

interface ReviewsPageProps {
  searchParams: Promise<{
    search?: string;
    product?: string;
    rating?: string;
    page?: string;
    review?: string;
  }>;
}

export default function ReviewsPage({ searchParams }: ReviewsPageProps) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <ReviewsPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ReviewsPageContent({ searchParams }: ReviewsPageProps) {
  await connection();
  try {
    const params = await searchParams;
    await connectDB();
    const products = await Product.find().select("_id name").sort({ name: 1 }).lean();
    const result = await getAdminReviews({
      search: params.search,
      productId: params.product,
      rating: params.rating ? Number(params.rating) : undefined,
      page: Number(params.page) || 1,
      targetReviewId: params.review,
    });
    const requestedPage = result.targetReviewPage ?? result.currentPage;
    const pageResult = requestedPage === result.currentPage
      ? result
      : await getAdminReviews({
          search: params.search,
          productId: params.product,
          rating: params.rating ? Number(params.rating) : undefined,
          page: requestedPage,
          targetReviewId: params.review,
        });

    return (
      <AdminReviewsPage
        reviews={pageResult.reviews as unknown as AdminReview[]}
        products={JSON.parse(JSON.stringify(products)) as Array<{ _id: string; name: string }>}
        total={pageResult.total}
        totalPages={pageResult.totalPages}
        currentPage={pageResult.currentPage}
        targetReviewId={params.review}
        search={params.search ?? ""}
        productId={params.product ?? ""}
        rating={params.rating ?? ""}
      />
    );
  } catch (error) {
    console.error("Admin reviews page error:", error);
    return <ErrorPage error="دریافت نظرهای محصولات با خطا روبه‌رو شد." />;
  }
}

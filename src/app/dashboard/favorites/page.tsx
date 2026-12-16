import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import ErrorPage from "@/components/templates/ErrorPage";
import FavoritesListPage from "@/components/templates/mainPages/FavoritesListPage";
import Wishlist from "@/models/Wishlist";
import connectDB from "@/utils/connectDB";
import { paginationData } from "@/utils/paginationData";
import { connection } from "next/server";
import { Suspense } from "react";
import PageSkeleton from "@/components/skeletons/PageSkeletons";

interface FavoritesPageProps {
  searchParams: Promise<{
    page?: string | string[];
  }>;
}

export default function Favorites({ searchParams }: FavoritesPageProps) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <FavoritesContent searchParams={searchParams} />
    </Suspense>
  );
}

async function FavoritesContent({ searchParams }: FavoritesPageProps) {
  await connection();
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;

  try {
    await connectDB();

    if (!userId) {
      return <ErrorPage error="لطفاً ابتدا وارد حساب کاربری خود شوید" />;
    }

    const { currentPage: requestedPage, limit } = await paginationData(searchParams, 8);
    const wishlist = await Wishlist.findOne({ userId })
      .select("_id products")
      .lean();
    const result = wishlist
      ? await Wishlist.aggregate([
      { $match: { _id: wishlist._id } },
      { $unwind: "$products" },
      {
        $lookup: {
          from: "products",
          localField: "products",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $lookup: {
          from: "categories",
          localField: "product.category",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: "$product._id",
          name: "$product.name",
          description: "$product.description",
          price: "$product.price",
          discount: "$product.discount",
          brand: "$product.brand",
          images: "$product.images",
          stock: "$product.stock",
          category: {
            _id: "$category._id",
            name: "$category.name",
          },
        },
      },
    ])
      : [];
    const totalProducts = result.length;
    const totalPages = Math.ceil(totalProducts / limit);
    const currentPage = Math.min(requestedPage, Math.max(1, totalPages));
    const skip = (currentPage - 1) * limit;
    const products = result.slice(skip, skip + limit);

    return (
      <FavoritesListPage
        products={JSON.parse(JSON.stringify(products))}
        userId={userId}
        currentPage={currentPage}
        totalPages={totalPages}
        totalProducts={totalProducts}
      />
    );
  } catch (error) {
    console.error("Favorites Page error:", error);

    return <ErrorPage error="خطا در دریافت اطلاعات صفحه علاقه مندی ها" />;
  }
}

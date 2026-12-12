import { beforeEach, describe, expect, it, vi } from "vitest";

const { sessionMock, requireAdminMock, notificationMock, rebuildStatsMock, enqueueRepairMock } = vi.hoisted(() => ({
  sessionMock: vi.fn(),
  requireAdminMock: vi.fn(),
  notificationMock: vi.fn(),
  rebuildStatsMock: vi.fn(),
  enqueueRepairMock: vi.fn(),
}));

vi.mock("@/utils/connectDB", () => ({ default: vi.fn() }));
vi.mock("@/utils/requireAdminFn", () => ({ requireAdmin: requireAdminMock }));
vi.mock("@/utils/createNotification", () => ({ createNotification: notificationMock }));
vi.mock("@/utils/reviewStats", () => ({ rebuildReviewStats: rebuildStatsMock, enqueueReviewStatsRepair: enqueueRepairMock }));
vi.mock("@/utils/errorHelpers", () => ({ isMongoDuplicateError: vi.fn(() => false) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next-auth", () => ({ getServerSession: sessionMock }));
vi.mock("@/app/api/auth/[...nextauth]/route", () => ({ authOptions: {} }));
vi.mock("@/models/Review", () => ({ default: {
  findByIdAndUpdate: vi.fn(),
  findByIdAndDelete: vi.fn(),
} }));

import Review from "@/models/Review";
import { deleteReview, replyToReview } from "@/actions/reviewActions";

const reviewModel = vi.mocked(Review);
const reviewId = "507f1f77bcf86cd799439011";

beforeEach(() => {
  vi.clearAllMocks();
  requireAdminMock.mockResolvedValue(undefined);
  notificationMock.mockResolvedValue(undefined);
  rebuildStatsMock.mockResolvedValue(undefined);
  enqueueRepairMock.mockResolvedValue(undefined);
});

describe("review management actions", () => {
  it("stores a public admin reply and notifies the review author at the exact review", async () => {
    reviewModel.findByIdAndUpdate.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: reviewId,
        user: { toString: () => "507f191e810c19729de860ea" },
        product: { toString: () => "507f1f77bcf86cd799439022" },
      }),
    } as never);

    const result = await replyToReview(reviewId, "  پاسخ مدیر  ");

    expect(result.success).toBe(true);
    expect(reviewModel.findByIdAndUpdate).toHaveBeenCalledWith(
      reviewId,
      { $set: { adminReply: "پاسخ مدیر", adminRepliedAt: expect.any(Date) } },
      { new: true, runValidators: true },
    );
    expect(notificationMock).toHaveBeenCalledWith(expect.objectContaining({
      recipientId: "507f191e810c19729de860ea",
      type: "review_replied",
      entityId: reviewId,
      href: `/product/507f1f77bcf86cd799439022?review=${reviewId}#reviews`,
    }));
  });

  it("rejects invalid replies before database writes", async () => {
    const result = await replyToReview("bad-id", " ");

    expect(result.success).toBe(false);
    expect(reviewModel.findByIdAndUpdate).not.toHaveBeenCalled();
    expect(notificationMock).not.toHaveBeenCalled();
  });

  it("deletes a comment without changing its author's separate rating", async () => {
    reviewModel.findByIdAndDelete.mockReturnValue({
      select: vi.fn().mockResolvedValue({ product: { toString: () => "507f1f77bcf86cd799439022" } }),
    } as never);

    const result = await deleteReview(reviewId);

    expect(result.success).toBe(true);
    expect(rebuildStatsMock).not.toHaveBeenCalled();
  });
});

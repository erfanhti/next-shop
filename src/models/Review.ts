import mongoose, { models, model, Schema } from "mongoose";

export interface IReview {
  _id: string;
  product: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  rating?: number;
  comment?: string;
  adminReply?: string;
  adminRepliedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const reviewSchema = new Schema<IReview>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User_Shop",
      required: true,
    },
    rating: {
      type: Number,
      min: [1, "کمترین امتیاز ممکن 1 است"],
      max: [5, "بیشترین امتیاز ممکن 5 است"],
    },
    comment: {
      type: String,
      default: "",
      maxlength: 500,
    },
    adminReply: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    adminRepliedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

reviewSchema.index({ product: 1, user: 1, createdAt: -1 });

const Review = models.Review || model<IReview>("Review", reviewSchema);

export default Review;

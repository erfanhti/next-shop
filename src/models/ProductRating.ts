import mongoose, { model, models, Schema } from "mongoose";

export interface IProductRating {
  _id: string;
  product: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  rating: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const productRatingSchema = new Schema<IProductRating>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User_Shop", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
  },
  { timestamps: true },
);

productRatingSchema.index({ product: 1, user: 1 }, { unique: true });
productRatingSchema.index({ product: 1, rating: 1 });

const ProductRating = models.ProductRating || model<IProductRating>("ProductRating", productRatingSchema);

export default ProductRating;

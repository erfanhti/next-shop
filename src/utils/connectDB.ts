import mongoose from "mongoose";

import Category from "@/models/Category";
import Cart from "@/models/Cart";
import Product from "@/models/Product";
import User from "@/models/User";
import Order from "@/models/Order";
import Wallet from "@/models/Wallet";
import Coupon from "@/models/Coupon";
import Review from "@/models/Review";
import ProductRating from "@/models/ProductRating";
import WalletTransaction from "@/models/WalletTransaction";
import Wishlist from "@/models/Wishlist";
import ShippingMethod from "@/models/ShippingMethod";
import Ticket from "@/models/Ticket";
import TicketMessage from "@/models/TicketMessage";
import Notification from "@/models/Notification";
import ReviewStatsJob from "@/models/ReviewStatsJob";
import ReviewStatsCursor from "@/models/ReviewStatsCursor";

const models = [
  Category,
  Cart,
  Product,
  User,
  Order,
  Wallet,
  Coupon,
  Review,
  ProductRating,
  WalletTransaction,
  Wishlist,
  ShippingMethod,
  Ticket,
  TicketMessage,
  Notification,
  ReviewStatsJob,
  ReviewStatsCursor,
];

async function connectDB() {
  if (mongoose.connections[0].readyState) return;

  const mongoUri = process.env.MONGO_URL || process.env.MONGO_LOCAL;
  if (!mongoUri) {
    throw new Error("MongoDB connection string is not configured");
  }

  mongoose.set("strictQuery", false);

  for (const model of models) {
    if (!mongoose.models[model.modelName]) {
      mongoose.model(model.modelName, model.schema);
    }
  }

  await mongoose.connect(mongoUri);

  console.log("connected to DB");
}

export default connectDB;

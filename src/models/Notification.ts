import mongoose, { model, models, Schema } from "mongoose";

export type NotificationType =
  | "ticket_created"
  | "ticket_replied"
  | "new_order"
  | "payment_received"
  | "new_review"
  | "review_replied"
  | "order_status_changed";

export interface INotification {
  _id: string;
  recipientId: mongoose.Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  href: string;
  entityType: "ticket" | "order" | "review";
  entityId: mongoose.Types.ObjectId | string;
  eventKey: string;
  isRead: boolean;
  readAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: "User_Shop", required: true, index: true },
    type: {
      type: String,
      enum: [
        "ticket_created",
        "ticket_replied",
        "new_order",
        "payment_received",
        "new_review",
        "review_replied",
        "order_status_changed",
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    href: { type: String, required: true, trim: true, maxlength: 300 },
    entityType: { type: String, enum: ["ticket", "order", "review"], required: true },
    entityId: { type: Schema.Types.Mixed, required: true },
    eventKey: { type: String, required: true, unique: true, index: true },
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, createdAt: -1 });

const Notification = models.Notification || model<INotification>("Notification", notificationSchema);

export default Notification;

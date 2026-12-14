import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";
import { ORDER_SOURCES, ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "@/lib/constants";

const ItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    name: String,
    sku: String,
    variant: String,
    /** Chosen shape when the product offers more than one. */
    shape: String,
    /** Extras chosen, with the price at order time. Already included in `price`. */
    addons: [{ _id: false, name: String, price: Number }],
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    /** Cost snapshot at sale time, for profit reports. */
    cost: { type: Number, default: 0 },
  },
  { _id: false },
);

const OrderSchema = new Schema(
  {
    number: { type: String, required: true },
    customer: { type: Schema.Types.ObjectId, ref: "Customer", required: true },
    customerName: String,
    customerPhone: String,
    shippingAddress: String,
    source: { type: String, enum: ORDER_SOURCES, default: "facebook" },
    /** Link to the Messenger / page inbox conversation. */
    chatLink: String,
    items: { type: [ItemSchema], validate: (v: unknown[]) => v.length > 0 },
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    deliveryCharge: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    paymentMethod: { type: String, enum: PAYMENT_METHODS, default: "cod" },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "unpaid" },
    paidAmount: { type: Number, default: 0 },
    transactionId: String,
    courier: String,
    trackingNumber: String,
    note: String,
    /** True while stock for this order is deducted. */
    stockApplied: { type: Boolean, default: true },
    history: [
      {
        status: String,
        note: String,
        by: { type: Schema.Types.ObjectId, ref: "User" },
        at: { type: Date, default: Date.now },
      },
    ],
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
OrderSchema.index({ number: 1 }, { unique: true });
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ customer: 1, createdAt: -1 });

export type OrderDoc = InferSchemaType<typeof OrderSchema>;
export const Order = (models.Order as Model<OrderDoc>) || model<OrderDoc>("Order", OrderSchema);

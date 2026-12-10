import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const StockMoveSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    change: { type: Number, required: true },
    after: Number,
    reason: { type: String, enum: ["order", "order-void", "order-restore", "restock", "adjustment", "initial"], required: true },
    note: String,
    order: { type: Schema.Types.ObjectId, ref: "Order" },
    by: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export type StockMoveDoc = InferSchemaType<typeof StockMoveSchema>;
export const StockMove = (models.StockMove as Model<StockMoveDoc>) || model<StockMoveDoc>("StockMove", StockMoveSchema);

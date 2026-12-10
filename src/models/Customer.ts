import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const CustomerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    facebook: { type: String, trim: true, default: "" },
    address: { type: String, default: "" },
    area: { type: String, default: "" },
    notes: { type: String, default: "" },
    orderCount: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderAt: Date,
  },
  { timestamps: true },
);
CustomerSchema.index({ phone: 1 }, { unique: true });
CustomerSchema.index({ name: "text", phone: "text" });

export type CustomerDoc = InferSchemaType<typeof CustomerSchema>;
export const Customer = (models.Customer as Model<CustomerDoc>) || model<CustomerDoc>("Customer", CustomerSchema);

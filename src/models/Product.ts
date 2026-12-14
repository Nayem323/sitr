import { Schema, model, models, type InferSchemaType, type Model } from "mongoose";

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    sku: { type: String, required: true, trim: true, uppercase: true },
    category: { type: String, trim: true, default: "" },
    brand: { type: String, trim: true, default: "" },
    description: { type: String, default: "" },
    costPrice: { type: Number, default: 0, min: 0 },
    price: { type: Number, required: true, min: 0 },
    /** Optional crossed-out price for social posts. */
    comparePrice: { type: Number, min: 0 },
    stock: { type: Number, default: 0 },
    lowStockAt: { type: Number, default: 5 },
    unit: { type: String, default: "pcs" },
    weightGrams: Number,
    sizes: [String],
    colors: [String],
    /** Picked from the lists in Settings. Product details, not order options. */
    shapes: [String],
    fabrics: [String],
    tags: [String],
    images: [{ type: Schema.Types.ObjectId, ref: "ImageFile" }],
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);
ProductSchema.index({ sku: 1 }, { unique: true });
ProductSchema.index({ name: "text", sku: "text", tags: "text" });

export type ProductDoc = InferSchemaType<typeof ProductSchema>;
export const Product = (models.Product as Model<ProductDoc>) || model<ProductDoc>("Product", ProductSchema);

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
    /** Price for a Color × Fabric choice. Missing = selling price. Stock is shared. */
    comboPrices: [{
      _id: false,
      color: { type: String, default: "" },
      fabric: { type: String, default: "" },
      price: { type: Number, min: 0 },
      /** false = this colour doesn't come in this fabric. */
      available: { type: Boolean, default: true },
      /** One of this product's photos, shown when the customer picks this choice. */
      image: { type: Schema.Types.ObjectId, ref: "ImageFile" },
    }],
    /** Paid extras the customer can tick; price is per unit. */
    addons: [{ _id: false, name: String, price: { type: Number, min: 0, default: 0 } }],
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

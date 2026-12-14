import { Schema, model, models, type Model } from "mongoose";

// One document (_id "shop") holds all shop-wide settings.
const SettingSchema = new Schema(
  {
    _id: { type: String, default: "shop" },
    shopName: String,
    shopPhone: String,
    shopAddress: String,
    shopFacebook: String,
    invoiceNote: String,
    deliveryZones: [{ _id: false, label: String, charge: Number }],
    defaultZone: Number,
    freeDeliveryOver: Number,
    couriers: [String],
    shapes: [String],
    fabrics: [String],
    expenseCategories: [String],
    defaultLowStock: Number,
    defaultOrderStatus: String,
  },
  { timestamps: true },
);

export type SettingDoc = { _id: string } & Partial<Record<string, unknown>>;
export const Setting = (models.Setting as Model<SettingDoc>) || model<SettingDoc>("Setting", SettingSchema);

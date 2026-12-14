import "server-only";
import { cache } from "react";
import { db } from "./db";
import { Setting } from "@/models/Setting";

export type DeliveryZone = { label: string; charge: number };
export type ShopSettings = {
  shopName: string;
  shopPhone: string;
  shopAddress: string;
  shopFacebook: string;
  invoiceNote: string;
  deliveryZones: DeliveryZone[];
  defaultZone: number;
  /** Delivery becomes free when the products total reaches this. 0 = never. */
  freeDeliveryOver: number;
  couriers: string[];
  /** Values offered on the product form. */
  shapes: string[];
  fabrics: string[];
  expenseCategories: string[];
  defaultLowStock: number;
  defaultOrderStatus: "pending" | "confirmed";
};

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: "SITR",
  shopPhone: "",
  shopAddress: "",
  shopFacebook: "",
  invoiceNote: "Thank you for your order.",
  deliveryZones: [
    { label: "Inside Dhaka", charge: 70 },
    { label: "Dhaka suburbs", charge: 100 },
    { label: "Outside Dhaka", charge: 130 },
  ],
  defaultZone: 0,
  freeDeliveryOver: 0,
  shapes: [],
  fabrics: [],
  couriers: ["Pathao", "Steadfast", "RedX", "Paperfly", "Sundarban", "Own delivery"],
  expenseCategories: ["Facebook ads", "Delivery / courier", "Packaging", "Stock purchase", "Salary", "Rent", "Utilities", "Other"],
  defaultLowStock: 5,
  defaultOrderStatus: "confirmed",
};

export const getSettings = cache(async (): Promise<ShopSettings> => {
  await db();
  const s = (await Setting.findById("shop").lean()) as Partial<ShopSettings> | null;
  const merged = { ...DEFAULT_SETTINGS };
  if (s) {
    for (const k of Object.keys(DEFAULT_SETTINGS) as (keyof ShopSettings)[]) {
      const v = s[k];
      if (v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0 && k !== "couriers")) {
        (merged as Record<string, unknown>)[k] = v;
      }
    }
  }
  merged.deliveryZones = merged.deliveryZones.map((z) => ({ label: z.label, charge: z.charge }));
  if (merged.defaultZone >= merged.deliveryZones.length) merged.defaultZone = 0;
  return merged;
});

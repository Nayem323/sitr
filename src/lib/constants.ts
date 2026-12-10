export const ORDER_STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** Orders in these states don't count as sales and have stock put back. */
export const VOID_STATUSES: OrderStatus[] = ["cancelled", "returned"];

export const ORDER_SOURCES = ["facebook", "instagram", "whatsapp", "phone", "walk-in", "website", "other"] as const;
export const PAYMENT_METHODS = ["cod", "bkash", "nagad", "rocket", "bank", "cash", "card"] as const;
export const PAYMENT_STATUSES = ["unpaid", "partial", "paid"] as const;


export const LABEL: Record<string, string> = {
  cod: "Cash on delivery", bkash: "bKash", nagad: "Nagad", rocket: "Rocket", bank: "Bank transfer", cash: "Cash", card: "Card",
  facebook: "Facebook", instagram: "Instagram", whatsapp: "WhatsApp", phone: "Phone call", "walk-in": "Walk-in", website: "Website", other: "Other",
};

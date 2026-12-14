import "server-only";
import { Types } from "mongoose";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { Customer } from "@/models/Customer";
import { StockMove } from "@/models/StockMove";
import { VOID_STATUSES } from "@/lib/constants";

// Shared by admin order actions and storefront checkout. Not a "use server" file on purpose:
// these must never be callable from the browser.

export function payStatus(paid: number, total: number) {
  return paid <= 0 ? "unpaid" : paid >= total ? "paid" : "partial";
}

/** Recompute a customer's lifetime numbers from their non-void orders. */
export async function refreshCustomer(id: Types.ObjectId | string) {
  const [agg] = await Order.aggregate([
    { $match: { customer: new Types.ObjectId(String(id)), status: { $nin: VOID_STATUSES } } },
    { $group: { _id: null, n: { $sum: 1 }, spent: { $sum: "$total" }, last: { $max: "$createdAt" } } },
  ]);
  await Customer.findByIdAndUpdate(id, { orderCount: agg?.n ?? 0, totalSpent: agg?.spent ?? 0, lastOrderAt: agg?.last });
}

/** `by` is empty for orders customers place on the website. */
export async function moveStock(
  items: { product: unknown; qty: number }[],
  sign: 1 | -1,
  reason: "order" | "order-void" | "order-restore",
  order: unknown,
  by?: string,
) {
  for (const it of items) {
    const p = await Product.findByIdAndUpdate(it.product, { $inc: { stock: sign * it.qty } }, { returnDocument: "after" });
    if (p) {
      await StockMove.create({
        product: p._id, change: sign * it.qty, after: p.stock, reason, order: order as Types.ObjectId,
        ...(by && { by: new Types.ObjectId(by) }),
      });
    }
  }
}

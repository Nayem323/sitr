"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId, Types } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { Customer } from "@/models/Customer";
import { StockMove } from "@/models/StockMove";
import { nextSeq } from "@/models/Counter";
import { ORDER_SOURCES, ORDER_STATUSES, PAYMENT_METHODS, VOID_STATUSES, type OrderStatus } from "@/lib/constants";
import { normalizePhone } from "@/lib/format";
import { type ActionState, errMsg, numf, str } from "@/lib/action";

const OrderInput = z.object({
  customerName: z.string().trim().min(1, "Enter the customer's name."),
  customerPhone: z.string().trim().min(6, "Enter the customer's phone number."),
  facebook: z.string().trim().optional().default(""),
  address: z.string().trim().min(3, "Enter the delivery address."),
  area: z.string().trim().optional().default(""),
  source: z.enum(ORDER_SOURCES),
  chatLink: z.string().trim().optional().default(""),
  items: z.array(z.object({
    product: z.string().refine(isValidObjectId, "Pick a product."),
    variant: z.string().optional().default(""),
    qty: z.coerce.number().int().min(1, "Quantity must be at least 1."),
    price: z.coerce.number().min(0),
  })).min(1, "Add at least one product."),
  discount: z.coerce.number().min(0).default(0),
  deliveryCharge: z.coerce.number().min(0).default(0),
  paymentMethod: z.enum(PAYMENT_METHODS),
  paidAmount: z.coerce.number().min(0).default(0),
  transactionId: z.string().trim().optional().default(""),
  courier: z.string().trim().optional().default(""),
  note: z.string().trim().optional().default(""),
  status: z.enum(["pending", "confirmed"]).default("pending"),
  allowBackorder: z.boolean().default(false),
});
export type OrderPayload = z.input<typeof OrderInput>;

function payStatus(paid: number, total: number) {
  return paid <= 0 ? "unpaid" : paid >= total ? "paid" : "partial";
}

/** Recompute a customer's lifetime numbers from their non-void orders. */
async function refreshCustomer(id: Types.ObjectId | string) {
  const [agg] = await Order.aggregate([
    { $match: { customer: new Types.ObjectId(String(id)), status: { $nin: VOID_STATUSES } } },
    { $group: { _id: null, n: { $sum: 1 }, spent: { $sum: "$total" }, last: { $max: "$createdAt" } } },
  ]);
  await Customer.findByIdAndUpdate(id, { orderCount: agg?.n ?? 0, totalSpent: agg?.spent ?? 0, lastOrderAt: agg?.last });
}

async function moveStock(items: { product: unknown; qty: number }[], sign: 1 | -1, reason: "order" | "order-void" | "order-restore", order: unknown, by: string) {
  for (const it of items) {
    const p = await Product.findByIdAndUpdate(it.product, { $inc: { stock: sign * it.qty } }, { returnDocument: "after" });
    if (p) await StockMove.create({ product: p._id, change: sign * it.qty, after: p.stock, reason, order: order as Types.ObjectId, by: new Types.ObjectId(by) });
  }
}

export async function createOrder(payload: OrderPayload): Promise<ActionState> {
  const me = await requireUser();
  const parsed = OrderInput.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  await db();

  const products = await Product.find({ _id: { $in: d.items.map((i) => i.product) } }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const items = [];
  for (const i of d.items) {
    const p = byId.get(i.product);
    if (!p) return { error: "One of the products no longer exists." };
    items.push({ product: p._id, name: p.name, sku: p.sku, variant: i.variant, qty: i.qty, price: i.price, cost: p.costPrice ?? 0 });
  }
  // Stock check (same product may appear twice with different variants)
  const need = new Map<string, number>();
  items.forEach((i) => need.set(String(i.product), (need.get(String(i.product)) ?? 0) + i.qty));
  if (!d.allowBackorder) {
    for (const [pid, qty] of need) {
      const p = byId.get(pid)!;
      if ((p.stock ?? 0) < qty) return { error: `Only ${p.stock} of ${p.name} in stock. Lower the quantity or tick "Allow selling below zero".` };
    }
  }

  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  if (d.discount > subtotal) return { error: "Discount can't be more than the products total." };
  const total = subtotal - d.discount + d.deliveryCharge;
  const phone = normalizePhone(d.customerPhone);

  let orderId: string;
  try {
    const customer = await Customer.findOneAndUpdate(
      { phone },
      {
        $set: { name: d.customerName, address: d.address, ...(d.area && { area: d.area }), ...(d.facebook && { facebook: d.facebook }) },
      },
      { upsert: true, returnDocument: "after" },
    );
    const number = String(1000 + (await nextSeq("order")));
    const order = await Order.create({
      number, customer: customer!._id, customerName: d.customerName, customerPhone: phone, shippingAddress: [d.address, d.area].filter(Boolean).join(", "),
      source: d.source, chatLink: d.chatLink, items, subtotal, discount: d.discount, deliveryCharge: d.deliveryCharge, total,
      status: d.status, paymentMethod: d.paymentMethod, paidAmount: Math.min(d.paidAmount, total), paymentStatus: payStatus(d.paidAmount, total),
      transactionId: d.transactionId, courier: d.courier, note: d.note, stockApplied: true, createdBy: me.id,
      history: [{ status: d.status, note: "Order created", by: me.id }],
    });
    await moveStock(items, -1, "order", order._id, me.id);
    await refreshCustomer(customer!._id);
    orderId = String(order._id);
  } catch (e) {
    return { error: errMsg(e) };
  }
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  redirect(`/orders/${orderId}?created=1`);
}

export async function setStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const status = str(fd, "status") as OrderStatus;
  if (!ORDER_STATUSES.includes(status)) return { error: "Unknown status." };
  await db();
  const order = await Order.findById(str(fd, "id"));
  if (!order) return { error: "Order not found." };
  if (order.status === status) return { ok: "No change." };

  const toVoid = VOID_STATUSES.includes(status);
  if (toVoid && order.stockApplied) {
    await moveStock(order.items, 1, "order-void", order._id, me.id);
    order.stockApplied = false;
  } else if (!toVoid && !order.stockApplied) {
    await moveStock(order.items, -1, "order-restore", order._id, me.id);
    order.stockApplied = true;
  }
  order.status = status;
  order.history.push({ status, note: str(fd, "note"), by: new Types.ObjectId(me.id), at: new Date() });
  // Cash on delivery is collected when the parcel is delivered.
  if (status === "delivered" && fd.get("collect") === "on" && order.paidAmount < order.total) {
    order.paidAmount = order.total;
    order.paymentStatus = "paid";
  }
  await order.save();
  await refreshCustomer(order.customer);
  revalidatePath(`/orders/${order._id}`);
  revalidatePath("/orders");
  return { ok: `Marked ${status}.` };
}

export async function updatePayment(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  await db();
  const order = await Order.findById(str(fd, "id"));
  if (!order) return { error: "Order not found." };
  const paid = numf(fd, "paidAmount");
  if (paid < 0) return { error: "Paid amount can't be negative." };
  const method = str(fd, "paymentMethod");
  if ((PAYMENT_METHODS as readonly string[]).includes(method)) order.paymentMethod = method as typeof order.paymentMethod;
  order.paidAmount = Math.min(paid, order.total);
  order.paymentStatus = payStatus(order.paidAmount, order.total);
  order.transactionId = str(fd, "transactionId");
  await order.save();
  revalidatePath(`/orders/${order._id}`);
  return { ok: "Payment saved." };
}

export async function updateShipping(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  await db();
  const order = await Order.findByIdAndUpdate(str(fd, "id"), {
    courier: str(fd, "courier"), trackingNumber: str(fd, "trackingNumber"),
    shippingAddress: str(fd, "shippingAddress"), note: str(fd, "note"), chatLink: str(fd, "chatLink"),
  });
  if (!order) return { error: "Order not found." };
  revalidatePath(`/orders/${order._id}`);
  return { ok: "Delivery details saved." };
}

export async function deleteOrder(fd: FormData) {
  const me = await requireAdmin();
  await db();
  const order = await Order.findById(str(fd, "id"));
  if (order) {
    if (order.stockApplied) await moveStock(order.items, 1, "order-void", order._id, me.id);
    await order.deleteOne();
    await refreshCustomer(order.customer);
  }
  revalidatePath("/orders");
  redirect("/orders");
}

export async function findCustomer(phone: string) {
  await requireUser();
  const p = normalizePhone(phone);
  if (p.length < 6) return null;
  await db();
  const c = await Customer.findOne({ phone: p }).lean();
  return c ? { name: c.name, address: c.address ?? "", area: c.area ?? "", facebook: c.facebook ?? "", orderCount: c.orderCount, notes: c.notes ?? "" } : null;
}

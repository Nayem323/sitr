import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { Order } from "@/models/Order";
import { buildOrderFilter } from "@/lib/orderFilter";
import { TZ } from "@/lib/format";
import { choiceText } from "@/lib/variants";

const esc = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function GET(req: Request) {
  if (!(await getUser())) return new Response("Unauthorized", { status: 401 });
  await db();
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const orders = await Order.find(buildOrderFilter(sp)).sort({ createdAt: -1 }).limit(10000).lean();
  const head = ["Order", "Date", "Customer", "Phone", "Address", "Items", "Subtotal", "Discount", "Delivery", "Total", "Paid", "Due", "Payment", "Payment status", "Status", "Source", "Courier", "Tracking"];
  const rows = orders.map((o) => [
    o.number, new Date(o.createdAt).toLocaleString("en-GB", { timeZone: TZ }), o.customerName, o.customerPhone, o.shippingAddress,
    o.items.map((i) => `${i.name}${i.variant || i.addons?.length ? ` (${choiceText(i.variant, i.addons)})` : ""} x${i.qty}`).join("; "),
    o.subtotal, o.discount, o.deliveryCharge, o.total, o.paidAmount, o.total - o.paidAmount, o.paymentMethod, o.paymentStatus, o.status, o.source, o.courier, o.trackingNumber,
  ]);
  const csv = "﻿" + [head, ...rows].map((r) => r.map(esc).join(",")).join("\n");
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orders-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}

"use server";

// Public storefront actions. No login: keep them narrow and re-check everything on the server.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { availableOptions, cleanCombos, pickedAddons, resolveShape, unitPrice, variantOptions, type Configurable } from "@/lib/variants";
import { moveStock, refreshCustomer } from "@/lib/orderOps";
import { errMsg } from "@/lib/action";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { Customer } from "@/models/Customer";
import { nextSeq } from "@/models/Counter";

export type QuotedProduct = Configurable & { id: string; name: string; image?: string; stock: number; shapes: string[] };

type ProductLean = {
  price: number; colors?: string[] | null; fabrics?: string[] | null;
  comboPrices?: Parameters<typeof cleanCombos>[0];
  addons?: { name?: string | null; price?: number | null }[] | null;
};
function config(p: ProductLean): Configurable {
  return {
    price: p.price, colors: p.colors ?? [], fabrics: p.fabrics ?? [], comboPrices: cleanCombos(p.comboPrices),
    addons: (p.addons ?? []).map((a) => ({ name: a.name ?? "", price: a.price ?? 0 })).filter((a) => a.name),
  };
}

/** Fresh price and stock for the products in a visitor's bag. Missing = archived or deleted. */
export async function quoteCart(ids: string[]): Promise<QuotedProduct[]> {
  const valid = [...new Set(ids)].filter((id) => isValidObjectId(id)).slice(0, 30);
  if (!valid.length) return [];
  await db();
  const rows = await Product.find({ _id: { $in: valid }, active: true })
    .select("name price images stock colors fabrics shapes comboPrices addons").lean();
  return rows.map((p) => ({
    ...config(p),
    id: String(p._id),
    name: p.name,
    image: p.images?.[0] ? String(p.images[0]) : undefined,
    stock: p.stock ?? 0,
    shapes: p.shapes ?? [],
  }));
}

/** Bangladesh mobile number → 01XXXXXXXXX (the form staff type in the back office). */
function bdPhone(raw: string) {
  const d = raw.replace(/[^\d]/g, "").replace(/^88(?=01)/, "");
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
}

const CheckoutInput = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  phone: z.string().trim().min(1, "Enter your mobile number."),
  address: z.string().trim().min(8, "Enter your full address: house, road, area and district.").max(300),
  zone: z.coerce.number().int().min(0),
  note: z.string().trim().max(500).optional().default(""),
  /** Hidden field. People leave it empty; bots fill it. */
  company: z.string().optional().default(""),
  items: z.array(z.object({
    id: z.string().refine(isValidObjectId),
    variant: z.string().max(120).optional().default(""),
    shape: z.string().max(80).optional().default(""),
    addons: z.array(z.string().max(80)).max(20).optional().default([]),
    qty: z.coerce.number().int().min(1).max(20),
  })).min(1, "Your bag is empty.").max(20),
});
export type CheckoutPayload = z.input<typeof CheckoutInput>;

export async function placeOrder(payload: CheckoutPayload): Promise<{ error: string }> {
  const parsed = CheckoutInput.safeParse(payload);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.company) return { error: "Couldn't place the order. Refresh the page and try again." };

  const phone = bdPhone(d.phone);
  if (!phone) return { error: "Enter an 11-digit mobile number, like 01712345678." };

  await db();
  const settings = await getSettings();
  const zone = settings.deliveryZones[d.zone];
  if (!zone) return { error: "Choose where we should deliver." };

  const products = await Product.find({ _id: { $in: d.items.map((i) => i.id) }, active: true }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));
  const items = [];
  for (const i of d.items) {
    const p = byId.get(i.id);
    if (!p) return { error: "One item in your bag is no longer sold. Remove it and try again." };
    const c = config(p);
    const options = variantOptions(c.colors, c.fabrics);
    if (options.length && !availableOptions(c).includes(i.variant)) {
      return { error: options.includes(i.variant) ? `${p.name} in ${i.variant} is no longer available. Remove it to continue.` : `Choose a fabric and colour for ${p.name}.` };
    }
    const variant = options.length ? i.variant : "";
    const shape = resolveShape(p.shapes ?? [], i.shape);
    if ((p.shapes ?? []).length > 1 && !shape) return { error: `Choose a shape for ${p.name}.` };
    const addons = pickedAddons(c, i.addons);
    if (addons.length !== new Set(i.addons).size) return { error: `An add-on for ${p.name} is no longer offered. Remove the item and add it again.` };
    items.push({
      product: p._id, name: p.name, sku: p.sku, variant, shape, addons, qty: i.qty,
      price: unitPrice(c, variant, i.addons), cost: p.costPrice ?? 0,
    });
  }

  const need = new Map<string, number>();
  items.forEach((i) => need.set(String(i.product), (need.get(String(i.product)) ?? 0) + i.qty));
  for (const [pid, qty] of need) {
    const p = byId.get(pid)!;
    const left = Math.max(0, p.stock ?? 0);
    if (left < qty) return { error: left ? `Only ${left} of ${p.name} left. Lower the quantity.` : `${p.name} just sold out. Remove it to continue.` };
  }

  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const free = settings.freeDeliveryOver > 0 && subtotal >= settings.freeDeliveryOver;
  const deliveryCharge = free ? 0 : zone.charge;

  let orderId: string;
  try {
    // A public form must not rewrite a known customer's saved details; staff can do that.
    const customer = await Customer.findOneAndUpdate(
      { phone },
      { $setOnInsert: { name: d.name, address: d.address, area: zone.label } },
      { upsert: true, returnDocument: "after" },
    );
    const number = String(1000 + (await nextSeq("order")));
    const order = await Order.create({
      number, customer: customer!._id, customerName: d.name, customerPhone: phone,
      shippingAddress: `${d.address}, ${zone.label}`, source: "website", items,
      subtotal, discount: 0, deliveryCharge, total: subtotal + deliveryCharge,
      status: "pending", paymentMethod: "cod", paymentStatus: "unpaid", paidAmount: 0,
      note: d.note, stockApplied: true,
      history: [{ status: "pending", note: "Placed on the website" }],
    });
    await moveStock(items, -1, "order", order._id);
    await refreshCustomer(customer!._id);
    orderId = String(order._id);
  } catch (e) {
    return { error: errMsg(e) };
  }
  revalidatePath("/orders");
  revalidatePath("/dashboard");
  revalidatePath("/");
  redirect(`/thanks/${orderId}`);
}

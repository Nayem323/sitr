import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Order } from "@/models/Order";
import { LABEL } from "@/lib/constants";
import { date, money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { PrintButton } from "./PrintButton";
import { choiceText } from "@/lib/variants";

export const metadata = { title: "Invoice" };

export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const o = await Order.findById(id).lean();
  if (!o) notFound();
  const s = await getSettings();
  const shop = s.shopName;
  const shopLine = [s.shopPhone, s.shopFacebook, s.shopAddress].filter(Boolean).join(", ");
  const due = o.total - o.paidAmount;

  return (
    <main className="mx-auto max-w-2xl bg-white p-8 print:p-0">
      <div className="mb-6 flex justify-end print:hidden"><PrintButton /></div>
      <header className="flex items-start justify-between border-b-4 border-brand pb-4">
        <div><p className="text-2xl font-bold text-brand">{shop}</p>{shopLine && <p className="text-sm text-ink-soft">{shopLine}</p>}</div>
        <div className="text-right"><p className="text-xl font-semibold">Invoice #{o.number}</p><p className="text-sm text-ink-soft">{date(o.createdAt)}</p></div>
      </header>
      <section className="my-6 grid grid-cols-2 gap-6 text-sm">
        <div><p className="font-semibold">Deliver to</p><p>{o.customerName}</p><p>{o.customerPhone}</p><p className="whitespace-pre-line">{o.shippingAddress}</p></div>
        <div className="text-right"><p className="font-semibold">Payment</p><p>{LABEL[o.paymentMethod]}</p>{o.courier && <p>{o.courier} {o.trackingNumber}</p>}</div>
      </section>
      <table className="ledger">
        <thead><tr><th>Item</th><th className="amt">Qty</th><th className="amt">Price</th><th className="amt">Amount</th></tr></thead>
        <tbody>{o.items.map((i, k) => (
          <tr key={k}><td>{i.name}{(i.variant || i.addons?.length > 0) && <span className="text-ink-soft">, {choiceText(i.variant, i.addons)}</span>}</td><td className="amt">{i.qty}</td><td className="amt">{money(i.price)}</td><td className="amt">{money(i.qty * i.price)}</td></tr>
        ))}</tbody>
      </table>
      <dl className="ml-auto mt-4 max-w-60 space-y-1 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
        {o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{money(o.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd>{money(o.deliveryCharge)}</dd></div>
        <div className="flex justify-between border-t-2 border-ink pt-1 text-base font-bold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
        <div className="flex justify-between"><dt>Paid</dt><dd>{money(o.paidAmount)}</dd></div>
        <div className="flex justify-between text-lg font-bold text-brand"><dt>Collect</dt><dd>{money(due)}</dd></div>
      </dl>
      {o.note && <p className="mt-6 text-sm">Note: {o.note}</p>}
      {s.invoiceNote && <p className="mt-10 whitespace-pre-line text-center text-sm text-ink-soft">{s.invoiceNote}</p>}
    </main>
  );
}

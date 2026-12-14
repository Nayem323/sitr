import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { Order } from "@/models/Order";
import { ClearBag } from "@/components/shop/Cart";
import { Waybill } from "@/components/shop/Waybill";
import { choiceText } from "@/lib/variants";

export const metadata: Metadata = { title: "Order placed", robots: { index: false } };

export default async function ThanksPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const [o, s] = await Promise.all([Order.findOne({ _id: id, source: "website" }).lean(), getSettings()]);
  if (!o) notFound();
  // Anyone with this link can see it: show no address, and only the end of the phone number.
  const phone = o.customerPhone ? `•••••••${o.customerPhone.slice(-4)}` : "";

  return (
    <div className="mx-auto max-w-xl px-4 pt-10 sm:px-6">
      <ClearBag />
      <h1 className="text-3xl font-bold tracking-tight text-ink">Thank you, {o.customerName?.split(" ")[0]}.</h1>
      <p className="mt-3 text-lg leading-relaxed text-ink-soft">
        We got your order. We'll call {phone} to confirm it, then send the parcel.
      </p>

      <Waybill title={`Order #${o.number}`} className="mt-8">
        <ul className="divide-y divide-dashed divide-ink/20">
          {o.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-4 py-2">
              <span>
                {it.name}{(it.variant || it.addons?.length > 0) && <span className="text-ink-soft"> ({choiceText(it.variant, it.addons)})</span>}
                <span className="text-ink-soft"> × {it.qty}</span>
              </span>
              <span className="whitespace-nowrap">{money(it.qty * it.price)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 border-t border-dashed border-ink/30 pt-3">
          <div className="flex justify-between"><dt className="text-ink-soft">Delivery</dt><dd>{o.deliveryCharge ? money(o.deliveryCharge) : "Free"}</dd></div>
          <div className="flex justify-between text-lg font-bold"><dt>Pay the rider</dt><dd>{money(o.total)}</dd></div>
        </dl>
      </Waybill>

      <p className="mt-6 text-ink-soft">
        Keep your order number <strong className="text-ink">#{o.number}</strong> for any question
        {s.shopPhone ? <>, or call <a className="text-ink underline" href={`tel:${s.shopPhone}`}>{s.shopPhone}</a></> : null}.
      </p>
      <Link href="/" className="btn-ghost mt-6">Keep shopping</Link>
    </div>
  );
}

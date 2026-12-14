import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Order } from "@/models/Order";
import { User } from "@/models/User";
import { LABEL } from "@/lib/constants";
import { date, money } from "@/lib/format";
import { choiceText } from "@/lib/variants";
import { Badge, PageHead } from "@/components/PageHead";
import { deleteOrder } from "@/actions/orders";
import { PaymentForm, ShippingForm, StatusForm } from "./OrderActions";
import { Submit } from "@/components/Submit";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  const { created } = await searchParams;
  if (!isValidObjectId(id)) notFound();
  await db();
  const o = await Order.findById(id).lean();
  if (!o) notFound();
  const users = await User.find({ _id: { $in: o.history.map((h) => h.by).filter(Boolean) } }).select("name").lean();
  const who = Object.fromEntries(users.map((u) => [String(u._id), u.name]));
  const due = o.total - o.paidAmount;
  const plain = {
    id, status: o.status, paidAmount: o.paidAmount, total: o.total, paymentMethod: o.paymentMethod, transactionId: o.transactionId ?? "",
    courier: o.courier ?? "", trackingNumber: o.trackingNumber ?? "", shippingAddress: o.shippingAddress ?? "", note: o.note ?? "", chatLink: o.chatLink ?? "",
  };
  const profit = o.items.reduce((s, i) => s + i.qty * (i.price - (i.cost ?? 0)), 0) - o.discount;

  return (
    <>
      {created && <p role="status" className="mb-4 rounded-md border-l-4 border-paid bg-paid/5 px-3 py-2 text-paid">Order #{o.number} saved. Stock updated.</p>}
      <PageHead title={`Order #${o.number}`} back={{ href: "/orders", label: "Orders" }}
        sub={<>{date(o.createdAt, true)}, via {LABEL[o.source]}{o.chatLink && <>, <a href={o.chatLink} target="_blank" rel="noreferrer" className="underline">open chat</a></>}</>}>
        <Link href={`/invoice/${id}`} className="btn-ghost" target="_blank">Print invoice</Link>
        {me.role === "admin" && (
          <form action={deleteOrder}><input type="hidden" name="id" value={id} /><Submit className="btn-danger" pending="Deleting…" confirm={`Delete order #${o.number}? Its stock will be put back. This can't be undone.`}>Delete</Submit></form>
        )}
      </PageHead>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3"><Badge value={o.status} /><Badge value={o.paymentStatus} /></div>
          <section className="sheet p-2">
            <table className="ledger">
              <thead><tr><th>Item</th><th className="amt">Qty</th><th className="amt">Price</th><th className="amt">Total</th></tr></thead>
              <tbody>
                {o.items.map((i, k) => (
                  <tr key={k}>
                    <td><Link href={`/products/${i.product}`} className="font-semibold hover:text-brand">{i.name}</Link><p className="text-sm text-ink-soft">{i.sku}{(i.variant || i.addons?.length > 0) && `, ${choiceText(i.variant, i.addons)}`}</p></td>
                    <td className="amt">{i.qty}</td><td className="amt">{money(i.price)}</td><td className="amt">{money(i.qty * i.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="ml-auto max-w-xs space-y-1 px-3 py-3">
              <div className="flex justify-between"><dt className="text-ink-soft">Products</dt><dd>{money(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt className="text-ink-soft">Discount</dt><dd>−{money(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-soft">Delivery</dt><dd>{money(o.deliveryCharge)}</dd></div>
              <div className="flex justify-between border-t-2 border-ink pt-1 text-lg font-bold"><dt>Total</dt><dd>{money(o.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-soft">Paid</dt><dd className="text-paid">{money(o.paidAmount)}</dd></div>
              {due > 0 && <div className="flex justify-between font-semibold text-due"><dt>Due</dt><dd>{money(due)}</dd></div>}
              {me.role === "admin" && <div className="flex justify-between pt-2 text-sm text-ink-soft"><dt>Gross profit</dt><dd>{money(profit)}</dd></div>}
            </dl>
          </section>

          <section className="sheet p-5">
            <h2 className="mb-2 text-lg font-semibold">Customer</h2>
            <p className="font-semibold"><Link href={`/customers/${o.customer}`} className="hover:text-brand">{o.customerName}</Link></p>
            <p><a href={`tel:${o.customerPhone}`} className="underline-offset-2 hover:underline">{o.customerPhone}</a></p>
            <p className="mt-1 whitespace-pre-line text-ink-soft">{o.shippingAddress}</p>
            {o.note && <p className="mt-3 rounded bg-thread/15 px-3 py-2 text-sm">{o.note}</p>}
          </section>

          <section>
            <h2 className="mb-2 text-lg font-semibold">History</h2>
            <ol className="border-l-2 border-rule pl-4">
              {[...o.history].reverse().map((h, k) => (
                <li key={k} className="mb-3">
                  <p><span className="font-semibold capitalize">{h.status}</span>{h.note && <span className="text-ink-soft">: {h.note}</span>}</p>
                  <p className="text-sm text-ink-soft">{date(h.at, true)}{h.by && who[String(h.by)] ? `, by ${who[String(h.by)]}` : ""}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          <section className="sheet p-5"><h2 className="mb-3 text-lg font-semibold">Status</h2><StatusForm o={plain} /></section>
          <section className="sheet p-5"><h2 className="mb-3 text-lg font-semibold">Payment</h2><PaymentForm o={plain} /></section>
          <section className="sheet p-5"><h2 className="mb-3 text-lg font-semibold">Delivery</h2><ShippingForm o={plain} /></section>
        </div>
      </div>
    </>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Order } from "@/models/Order";
import { LABEL, ORDER_SOURCES, ORDER_STATUSES } from "@/lib/constants";
import { buildOrderFilter, type OrderQuery } from "@/lib/orderFilter";
import { cn, date, money } from "@/lib/format";
import { Badge, Empty, PageHead } from "@/components/PageHead";

export const metadata = { title: "Orders" };
const PAGE = 50;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<OrderQuery & { page?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  await db();
  const filter = buildOrderFilter(sp);
  const [orders, total, counts, sum] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PAGE).limit(PAGE).lean(),
    Order.countDocuments(filter),
    Order.aggregate<{ _id: string; n: number }>([{ $group: { _id: "$status", n: { $sum: 1 } } }]),
    Order.aggregate<{ total: number; due: number }>([{ $match: filter }, { $group: { _id: null, total: { $sum: "$total" }, due: { $sum: { $subtract: ["$total", "$paidAmount"] } } } }]),
  ]);
  const count = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  const { page: _p, ...rest } = sp;
  const qs = new URLSearchParams(Object.entries(rest).filter(([, v]) => v) as [string, string][]).toString();
  const s = sum[0];

  return (
    <>
      <PageHead title="Orders" sub={s ? `${total} orders, ${money(s.total)} billed, ${money(s.due)} still to collect.` : undefined}>
        <a href={`/api/orders/export?${qs}`} className="btn-ghost">Download CSV</a>
        <Link href="/orders/new" className="btn-primary">New order</Link>
      </PageHead>

      <nav className="mb-4 flex flex-wrap gap-x-5 gap-y-2 border-b border-rule" aria-label="Order status">
        {[undefined, ...ORDER_STATUSES].map((st) => (
          <Link key={st ?? "all"} href={{ query: { ...rest, status: st } }}
            className={cn("-mb-px border-b-2 pb-2 capitalize", (sp.status || undefined) === st ? "border-brand font-semibold" : "border-transparent text-ink-soft hover:text-ink")}>
            {st ?? "All"}{st && count[st] ? <span className="ml-1 text-sm text-ink-soft">{count[st]}</span> : null}
          </Link>
        ))}
      </nav>

      <form className="mb-4 flex flex-wrap gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <input name="q" defaultValue={sp.q} placeholder="Order no., name, phone, tracking" className="field w-64" aria-label="Search orders" />
        <select name="source" defaultValue={sp.source ?? ""} className="field w-36" aria-label="Channel">
          <option value="">All channels</option>{ORDER_SOURCES.map((x) => <option key={x} value={x}>{LABEL[x]}</option>)}
        </select>
        <select name="pay" defaultValue={sp.pay ?? ""} className="field w-36" aria-label="Payment">
          <option value="">Any payment</option><option value="due">Has due</option><option value="paid">Paid</option><option value="unpaid">Unpaid</option><option value="partial">Partly paid</option>
        </select>
        <input type="date" name="from" defaultValue={sp.from} className="field w-40" aria-label="From date" />
        <input type="date" name="to" defaultValue={sp.to} className="field w-40" aria-label="To date" />
        <button className="btn-ghost">Filter</button>
        {qs && <Link href="/orders" className="btn px-2 text-ink-soft hover:text-ink">Clear</Link>}
      </form>

      {orders.length === 0 ? (
        <Empty title={qs ? "No orders match these filters." : "No orders yet."}>
          {!qs && <Link href="/orders/new" className="btn-primary mt-2">Record your first order</Link>}
        </Empty>
      ) : (
        <div className="sheet overflow-x-auto p-2">
          <table className="ledger">
            <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Status</th><th>Payment</th><th className="amt">Total</th><th className="amt">Due</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={String(o._id)}>
                  <td><Link href={`/orders/${o._id}`} className="font-semibold hover:text-brand">#{o.number}</Link><p className="text-xs text-ink-soft">{date(o.createdAt, true)}</p></td>
                  <td><p>{o.customerName}</p><p className="text-sm text-ink-soft">{o.customerPhone}</p></td>
                  <td className="max-w-56 text-sm text-ink-soft">{o.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}</td>
                  <td><Badge value={o.status} /><p className="mt-1 text-xs text-ink-soft">{LABEL[o.source]}</p></td>
                  <td><Badge value={o.paymentStatus} /><p className="mt-1 text-xs text-ink-soft">{LABEL[o.paymentMethod]}</p></td>
                  <td className="amt font-semibold">{money(o.total)}</td>
                  <td className={cn("amt", o.total - o.paidAmount > 0 && o.status !== "cancelled" ? "text-due" : "text-ink-soft")}>{money(o.total - o.paidAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {total > PAGE && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-ink-soft">Page {page} of {Math.ceil(total / PAGE)}</span>
          <div className="flex gap-2">
            {page > 1 && <Link className="btn-ghost" href={{ query: { ...rest, page: page - 1 } }}>Newer</Link>}
            {page * PAGE < total && <Link className="btn-ghost" href={{ query: { ...rest, page: page + 1 } }}>Older</Link>}
          </div>
        </div>
      )}
    </>
  );
}

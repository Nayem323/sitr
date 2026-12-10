import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { breakdown, categorySales, outstanding, productSales, RANGES, rangeBounds, summary, trend, type Range } from "@/lib/analytics";
import { LABEL } from "@/lib/constants";
import { cn, date, money, num } from "@/lib/format";
import { Badge, PageHead } from "@/components/PageHead";
import { TrendChart } from "@/components/TrendChart";

export const metadata = { title: "Dashboard" };

function Change({ now, before, invert }: { now: number; before: number; invert?: boolean }) {
  if (!before) return <span className="text-sm text-ink-soft">no earlier data</span>;
  const pct = ((now - before) / Math.abs(before)) * 100;
  const good = invert ? pct < 0 : pct > 0;
  return <span className={cn("text-sm", Math.abs(pct) < 0.5 ? "text-ink-soft" : good ? "text-paid" : "text-brand")}>{pct > 0 ? "+" : ""}{pct.toFixed(0)}% vs previous</span>;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ range?: Range; denied?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const range: Range = RANGES.some((r) => r.key === sp.range) ? sp.range! : "30d";
  const admin = me.role === "admin";
  const b = rangeBounds(range);
  await db();

  const [now, prev, daily, weekly, monthly, products, categories, sources, statuses, due, lowStock, toConfirm, recent] = await Promise.all([
    summary(b.start, b.end), summary(b.prevStart, b.prevEnd),
    trend("day", 30), trend("week", 12), trend("month", 12),
    productSales(b.start, b.end, 10), categorySales(b.start, b.end),
    breakdown(b.start, b.end, "source"), breakdown(b.start, b.end, "status"),
    outstanding(),
    Product.find({ active: true, $expr: { $lte: ["$stock", "$lowStockAt"] } }).sort({ stock: 1 }).limit(8).select("name sku stock unit").lean(),
    Order.countDocuments({ status: "pending" }),
    Order.find().sort({ createdAt: -1 }).limit(6).select("number customerName total status createdAt").lean(),
  ]);
  const topRevenue = products[0]?.revenue || 1;
  const sourceTotal = sources.reduce((s, x) => s + x.n, 0) || 1;
  const catTotal = categories.reduce((s, x) => s + x.revenue, 0) || 1;

  const figures = [
    { label: "Sales", value: money(now.sales), c: <Change now={now.sales} before={prev.sales} /> },
    { label: "Orders", value: num(now.orders), c: <Change now={now.orders} before={prev.orders} /> },
    { label: "Average order", value: money(now.aov), c: <Change now={now.aov} before={prev.aov} /> },
    ...(admin
      ? [
          { label: "Gross profit", value: money(now.grossProfit), c: <Change now={now.grossProfit} before={prev.grossProfit} /> },
          { label: "Expenses", value: money(now.expenses), c: <Change now={now.expenses} before={prev.expenses} invert /> },
          { label: "Net profit", value: money(now.netProfit), c: <Change now={now.netProfit} before={prev.netProfit} />, strong: true },
        ]
      : [{ label: "Units sold", value: num(now.units), c: <Change now={now.units} before={prev.units} /> }]),
  ];

  return (
    <>
      {sp.denied && <p role="alert" className="mb-4 rounded-md border-l-4 border-brand bg-brand/5 px-3 py-2 text-brand">That page is for admins only.</p>}
      <PageHead title="Dashboard">
        <nav className="flex flex-wrap rounded-md border border-rule bg-sheet p-0.5 text-sm" aria-label="Date range">
          {RANGES.map((r) => (
            <Link key={r.key} href={{ query: { range: r.key } }} aria-current={r.key === range ? "true" : undefined}
              className={cn("rounded px-3 py-1.5", r.key === range ? "bg-brand font-semibold text-white" : "text-ink-soft hover:text-ink")}>{r.label}</Link>
          ))}
        </nav>
      </PageHead>

      {/* Ledger strip: one ruled row of totals */}
      <section className="sheet mb-6 grid grid-cols-2 divide-rule sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none lg:divide-x">
        {figures.map((f) => (
          <div key={f.label} className={cn("border-b border-rule px-5 py-4 lg:border-b-0", f.strong && "bg-paper/60")}>
            <p className="text-sm text-ink-soft">{f.label}</p>
            <p className={cn("text-2xl font-semibold", f.strong && (now.netProfit < 0 ? "text-brand" : "text-paid"))}>{f.value}</p>
            {f.c}
          </div>
        ))}
      </section>

      <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <TrendChart series={{ Daily: daily, Weekly: weekly, Monthly: monthly }} showProfit={admin} />

        <section className="sheet p-5">
          <h2 className="mb-3 text-lg font-semibold">Needs attention</h2>
          <ul className="divide-y divide-rule">
            <li className="flex justify-between py-2"><Link href="/orders?status=pending" className="hover:text-brand">Orders to confirm</Link><span className={cn("font-semibold", toConfirm > 0 && "text-due")}>{toConfirm}</span></li>
            <li className="flex justify-between py-2"><Link href="/orders?status=shipped&pay=due" className="hover:text-brand">Cash with couriers</Link><span className="font-semibold">{money(due.inTransit)}</span></li>
            <li className="flex justify-between py-2"><Link href="/orders?status=delivered&pay=due" className="hover:text-brand">Delivered, not marked paid</Link><span className={cn("font-semibold", due.deliveredUnpaid > 0 && "text-brand")}>{money(due.deliveredUnpaid)}</span></li>
            <li className="flex justify-between py-2"><Link href="/orders?pay=due" className="hover:text-brand">All money to collect</Link><span className="font-semibold">{money(due.due)}</span></li>
            <li className="flex justify-between py-2"><span>Cancelled or returned</span><span className={cn("font-semibold", now.voidRate > 0.15 && "text-brand")}>{(now.voidRate * 100).toFixed(0)}%</span></li>
          </ul>
          <h3 className="mb-1 mt-5 font-semibold">Running low</h3>
          {lowStock.length === 0 ? <p className="text-sm text-ink-soft">Everything is above its reorder level.</p> : (
            <ul className="text-sm">
              {lowStock.map((p) => (
                <li key={String(p._id)} className="flex justify-between py-1">
                  <Link href={`/products/${p._id}`} className="truncate hover:text-brand">{p.name}</Link>
                  <span className={cn("ml-3 font-semibold", (p.stock ?? 0) <= 0 ? "text-brand" : "text-due")}>{p.stock} {p.unit}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className="sheet p-2">
          <h2 className="px-3 pt-3 text-lg font-semibold">Sales by product</h2>
          <p className="px-3 pb-2 text-sm text-ink-soft">{RANGES.find((r) => r.key === range)!.label}, top 10 by sales</p>
          {products.length === 0 ? <p className="px-3 pb-4 text-ink-soft">No sales in this period yet.</p> : (
            <table className="ledger">
              <thead><tr><th>Product</th><th className="amt">Units</th><th className="amt">Sales</th>{admin && <th className="amt">Profit</th>}</tr></thead>
              <tbody>{products.map((p) => (
                <tr key={String(p._id)}>
                  <td>
                    <Link href={`/products/${p._id}`} className="font-semibold hover:text-brand">{p.name}</Link>
                    <div className="mt-1 h-1.5 rounded-full bg-paper"><div className="h-1.5 rounded-full bg-ink" style={{ width: `${(p.revenue / topRevenue) * 100}%` }} /></div>
                  </td>
                  <td className="amt">{num(p.units)}</td>
                  <td className="amt font-semibold">{money(p.revenue)}</td>
                  {admin && <td className={cn("amt", p.profit < 0 ? "text-brand" : "text-paid")}>{money(p.profit)}</td>}
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>

        <div className="space-y-6">
          <section className="sheet p-5">
            <h2 className="mb-3 text-lg font-semibold">Where orders come from</h2>
            {sources.length === 0 ? <p className="text-sm text-ink-soft">No orders in this period.</p> : sources.map((s) => (
              <div key={s._id} className="mb-2">
                <div className="flex justify-between text-sm"><span>{LABEL[s._id] ?? s._id}</span><span className="text-ink-soft">{s.n} orders, {money(s.sales)}</span></div>
                <div className="h-1.5 rounded-full bg-paper"><div className="h-1.5 rounded-full bg-brand" style={{ width: `${(s.n / sourceTotal) * 100}%` }} /></div>
              </div>
            ))}
          </section>
          <section className="sheet p-5">
            <h2 className="mb-3 text-lg font-semibold">By category</h2>
            {categories.length === 0 ? <p className="text-sm text-ink-soft">No sales in this period.</p> : (
              <ul className="text-sm">{categories.map((c) => (
                <li key={c._id || "none"} className="flex justify-between py-1"><span>{c._id || "Uncategorised"}</span><span><span className="text-ink-soft">{((c.revenue / catTotal) * 100).toFixed(0)}%</span> <span className="ml-2 font-semibold">{money(c.revenue)}</span></span></li>
              ))}</ul>
            )}
          </section>
          <section className="sheet p-5">
            <h2 className="mb-3 text-lg font-semibold">Order status</h2>
            <div className="flex flex-wrap gap-2">{statuses.map((s) => <span key={s._id} className="flex items-center gap-1"><Badge value={s._id} /><span className="text-sm font-semibold">{s.n}</span></span>)}</div>
          </section>
        </div>
      </div>

      <section className="sheet p-2">
        <div className="flex items-center justify-between px-3 pt-3"><h2 className="text-lg font-semibold">Latest orders</h2><Link href="/orders" className="text-sm underline-offset-2 hover:underline">All orders</Link></div>
        <table className="ledger mt-2"><tbody>
          {recent.map((o) => (
            <tr key={String(o._id)}>
              <td><Link href={`/orders/${o._id}`} className="font-semibold hover:text-brand">#{o.number}</Link></td>
              <td>{o.customerName}</td><td className="text-ink-soft">{date(o.createdAt, true)}</td><td><Badge value={o.status} /></td><td className="amt font-semibold">{money(o.total)}</td>
            </tr>
          ))}
          {recent.length === 0 && <tr><td className="text-ink-soft">No orders yet. <Link href="/orders/new" className="underline">Record one</Link> from your page inbox.</td></tr>}
        </tbody></table>
      </section>
    </>
  );
}

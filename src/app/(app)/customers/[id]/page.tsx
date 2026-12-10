import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Customer } from "@/models/Customer";
import { Order } from "@/models/Order";
import { date, money } from "@/lib/format";
import { Badge, PageHead } from "@/components/PageHead";
import { CustomerForm } from "./CustomerForm";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const c = await Customer.findById(id).lean();
  if (!c) notFound();
  const orders = await Order.find({ customer: id }).sort({ createdAt: -1 }).limit(100).lean();
  const returned = orders.filter((o) => o.status === "returned" || o.status === "cancelled").length;
  const due = orders.filter((o) => o.status !== "cancelled" && o.status !== "returned").reduce((s, o) => s + (o.total - o.paidAmount), 0);
  return (
    <>
      <PageHead title={c.name} back={{ href: "/customers", label: "Customers" }}
        sub={<><a href={`tel:${c.phone}`} className="underline-offset-2 hover:underline">{c.phone}</a>{c.facebook && <>, {c.facebook.startsWith("http") ? <a href={c.facebook} target="_blank" rel="noreferrer" className="underline">Facebook profile</a> : c.facebook}</>}</>}>
        <Link href="/orders/new" className="btn-primary">New order</Link>
      </PageHead>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <p className="text-lg">{c.orderCount} orders, {money(c.totalSpent)} spent{due > 0 && <>, <span className="font-semibold text-due">{money(due)} due</span></>}{returned > 0 && <>, <span className="text-brand">{returned} cancelled or returned</span></>}.</p>
          <div className="sheet overflow-x-auto p-2">
            <table className="ledger">
              <thead><tr><th>Order</th><th>Items</th><th>Status</th><th className="amt">Total</th></tr></thead>
              <tbody>{orders.map((o) => (
                <tr key={String(o._id)}>
                  <td><Link href={`/orders/${o._id}`} className="font-semibold hover:text-brand">#{o.number}</Link><p className="text-xs text-ink-soft">{date(o.createdAt)}</p></td>
                  <td className="text-sm text-ink-soft">{o.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}</td>
                  <td><Badge value={o.status} /></td>
                  <td className="amt">{money(o.total)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
        <section className="sheet p-5"><h2 className="mb-3 text-lg font-semibold">Details</h2>
          <CustomerForm c={{ id, name: c.name, facebook: c.facebook ?? "", address: c.address ?? "", area: c.area ?? "", notes: c.notes ?? "" }} /></section>
      </div>
    </>
  );
}

import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Customer } from "@/models/Customer";
import { cn, date, money } from "@/lib/format";
import { Empty, PageHead } from "@/components/PageHead";

export const metadata = { title: "Customers" };

const SORTS = { recent: { lastOrderAt: -1 }, top: { totalSpent: -1 }, orders: { orderCount: -1 } } as const;

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: keyof typeof SORTS }> }) {
  await requireUser();
  const sp = await searchParams;
  await db();
  const f: Record<string, unknown> = {};
  if (sp.q) {
    const rx = new RegExp(sp.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    f.$or = [{ name: rx }, { phone: rx }, { facebook: rx }, { area: rx }];
  }
  const sort = SORTS[sp.sort ?? "recent"] ?? SORTS.recent;
  const [customers, total, repeat] = await Promise.all([
    Customer.find(f).sort(sort).limit(200).lean(),
    Customer.countDocuments(),
    Customer.countDocuments({ orderCount: { $gte: 2 } }),
  ]);
  return (
    <>
      <PageHead title="Customers" sub={total ? `${total} customers, ${repeat} have ordered more than once.` : undefined} />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <nav className="flex gap-5" aria-label="Sort customers">
          {([["recent", "Recent"], ["top", "Top spenders"], ["orders", "Most orders"]] as const).map(([k, l]) => (
            <Link key={k} href={{ query: { ...sp, sort: k } }} className={cn("border-b-2 pb-2", (sp.sort ?? "recent") === k ? "border-brand font-semibold" : "border-transparent text-ink-soft hover:text-ink")}>{l}</Link>
          ))}
        </nav>
        <form className="flex gap-2">
          {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
          <input name="q" defaultValue={sp.q} placeholder="Name, phone, area" className="field w-56" aria-label="Search customers" />
          <button className="btn-ghost">Search</button>
        </form>
      </div>
      {customers.length === 0 ? (
        <Empty title={sp.q ? "No customers match." : "No customers yet."}>{!sp.q && <p>Customers are added automatically when you save an order.</p>}</Empty>
      ) : (
        <div className="sheet overflow-x-auto p-2">
          <table className="ledger">
            <thead><tr><th>Customer</th><th>Area</th><th className="amt">Orders</th><th className="amt">Spent</th><th>Last order</th></tr></thead>
            <tbody>
              {customers.map((c) => (
                <tr key={String(c._id)}>
                  <td><Link href={`/customers/${c._id}`} className="font-semibold hover:text-brand">{c.name}</Link><p className="text-sm text-ink-soft">{c.phone}</p></td>
                  <td className="text-ink-soft">{c.area}</td>
                  <td className="amt">{c.orderCount}</td>
                  <td className="amt font-semibold">{money(c.totalSpent)}</td>
                  <td className="text-ink-soft">{c.lastOrderAt ? date(c.lastOrderAt) : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

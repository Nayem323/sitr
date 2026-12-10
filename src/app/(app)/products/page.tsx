import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { money, num, cn } from "@/lib/format";
import { Empty, PageHead } from "@/components/PageHead";

export const metadata = { title: "Products" };

type SP = { q?: string; category?: string; view?: string };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const me = await requireUser();
  const sp = await searchParams;
  await db();
  const filter: Record<string, unknown> = {};
  if (sp.q) {
    const rx = new RegExp(sp.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { sku: rx }, { tags: rx }];
  }
  if (sp.category) filter.category = sp.category;
  if (sp.view === "low") Object.assign(filter, { active: true, $expr: { $lte: ["$stock", "$lowStockAt"] } });
  else if (sp.view === "archived") filter.active = false;
  else filter.active = true;

  const [products, categories, value] = await Promise.all([
    Product.find(filter).sort({ updatedAt: -1 }).limit(300).lean(),
    Product.distinct("category"),
    Product.aggregate<{ cost: number; retail: number; units: number }>([
      { $match: { active: true, stock: { $gt: 0 } } },
      { $group: { _id: null, cost: { $sum: { $multiply: ["$stock", "$costPrice"] } }, retail: { $sum: { $multiply: ["$stock", "$price"] } }, units: { $sum: "$stock" } } },
    ]),
  ]);
  const v = value[0] ?? { cost: 0, retail: 0, units: 0 };
  const tab = (view: string | undefined, label: string) => (
    <Link href={{ query: { ...sp, view } }} className={cn("border-b-2 px-1 pb-2", (sp.view || undefined) === view ? "border-brand font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink")}>{label}</Link>
  );

  return (
    <>
      <PageHead title="Products"
        sub={<>{num(v.units)} units in stock, worth {money(v.retail)} at selling price{me.role === "admin" && <> ({money(v.cost)} at cost)</>}.</>}>
        <Link href="/products/new" className="btn-primary">Add product</Link>
      </PageHead>

      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <nav className="flex gap-5" aria-label="Product views">{tab(undefined, "Active")}{tab("low", "Low stock")}{tab("archived", "Archived")}</nav>
        <form className="flex gap-2">
          {sp.view && <input type="hidden" name="view" value={sp.view} />}
          <input name="q" defaultValue={sp.q} placeholder="Name, SKU or tag" className="field w-52" aria-label="Search products" />
          <select name="category" defaultValue={sp.category ?? ""} className="field w-40" aria-label="Category">
            <option value="">All categories</option>
            {(categories as string[]).filter(Boolean).map((c) => <option key={c}>{c}</option>)}
          </select>
          <button className="btn-ghost">Filter</button>
        </form>
      </div>

      {products.length === 0 ? (
        <Empty title={sp.q || sp.category || sp.view ? "No products match." : "No products yet."}>
          {!sp.q && !sp.view && <Link href="/products/new" className="btn-primary mt-2">Add your first product</Link>}
        </Empty>
      ) : (
        <div className="sheet overflow-x-auto p-2">
          <table className="ledger">
            <thead><tr><th className="w-14" /><th>Product</th><th>Category</th><th className="amt">Price</th>{me.role === "admin" && <th className="amt">Margin</th>}<th className="amt">Stock</th></tr></thead>
            <tbody>
              {products.map((p) => {
                const low = (p.stock ?? 0) <= (p.lowStockAt ?? 0);
                const margin = p.price ? ((p.price - (p.costPrice ?? 0)) / p.price) * 100 : 0;
                return (
                  <tr key={String(p._id)}>
                    <td>
                      {p.images[0]
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={`/api/images/${p.images[0]}`} alt="" className="size-11 rounded object-cover" loading="lazy" />
                        : <div className="size-11 rounded bg-paper" />}
                    </td>
                    <td><Link href={`/products/${p._id}`} className="font-semibold hover:text-brand">{p.name}</Link><p className="text-sm text-ink-soft">{p.sku}</p></td>
                    <td className="text-ink-soft">{p.category}</td>
                    <td className="amt">{money(p.price)}</td>
                    {me.role === "admin" && <td className="amt text-ink-soft">{p.costPrice ? `${margin.toFixed(0)}%` : ""}</td>}
                    <td className={cn("amt font-semibold", low && "text-brand")}>{num(p.stock)}{low && <span className="block text-xs font-normal">Reorder</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

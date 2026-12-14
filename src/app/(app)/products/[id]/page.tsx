import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidObjectId, Types } from "mongoose";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { StockMove } from "@/models/StockMove";
import { Order } from "@/models/Order";
import { VOID_STATUSES } from "@/lib/constants";
import { date, money, num, cn } from "@/lib/format";
import { PageHead } from "@/components/PageHead";
import { deleteProduct } from "@/actions/products";
import { StockForm } from "./StockForm";
import { Submit } from "@/components/Submit";

const REASON: Record<string, string> = { order: "Sold", "order-void": "Order cancelled", "order-restore": "Order reopened", restock: "Restock", adjustment: "Correction", initial: "Opening stock" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const p = await Product.findById(id).lean();
  if (!p) notFound();
  const [moves, sales] = await Promise.all([
    StockMove.find({ product: id }).sort({ createdAt: -1 }).limit(30).lean(),
    Order.aggregate<{ units: number; revenue: number; cost: number; orders: number }>([
      { $match: { status: { $nin: VOID_STATUSES }, "items.product": new Types.ObjectId(id) } },
      { $unwind: "$items" },
      { $match: { "items.product": new Types.ObjectId(id) } },
      { $group: { _id: null, units: { $sum: "$items.qty" }, revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } }, cost: { $sum: { $multiply: ["$items.qty", "$items.cost"] } }, orders: { $sum: 1 } } },
    ]),
  ]);
  const s = sales[0] ?? { units: 0, revenue: 0, cost: 0, orders: 0 };
  const low = (p.stock ?? 0) <= (p.lowStockAt ?? 0);

  return (
    <>
      <PageHead title={p.name} sub={<>{p.sku}{p.category && <> in {p.category}</>}{!p.active && <span className="ml-2 font-semibold text-brand">Archived</span>}</>}
        back={{ href: "/products", label: "Products" }}>
        <Link href={`/products/${id}/edit`} className="btn-ghost">Edit</Link>
        {p.active ? (
          <form action={deleteProduct}><input type="hidden" name="id" value={id} />
            <Submit className="btn-danger" pending="Deleting…" confirm="Delete this product? If it has orders it will be archived instead.">Delete</Submit></form>
        ) : me.role === "admin" && (
          <form action={deleteProduct}><input type="hidden" name="id" value={id} />
            <Submit className="btn-danger" pending="Deleting…" confirm="Delete this product for good? Its photos and stock history go too. Past orders keep the item name and price. This can't be undone.">Delete for good</Submit></form>
        )}
      </PageHead>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          {p.images.length > 0 && (
            <div className="flex gap-3 overflow-x-auto">
              {p.images.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={String(img)} src={`/api/images/${img}`} alt={p.name} className="h-56 rounded-lg border border-rule object-cover" />
              ))}
            </div>
          )}
          <dl className="sheet grid grid-cols-2 gap-x-6 gap-y-4 p-5 sm:grid-cols-3">
            <div><dt className="text-sm text-ink-soft">Selling price</dt><dd className="text-xl font-semibold">{money(p.price)}{p.comparePrice ? <s className="ml-2 text-base font-normal text-ink-soft">{money(p.comparePrice)}</s> : null}</dd></div>
            {me.role === "admin" && <div><dt className="text-sm text-ink-soft">Cost price</dt><dd className="text-xl font-semibold">{money(p.costPrice)}</dd></div>}
            <div><dt className="text-sm text-ink-soft">In stock</dt><dd className={cn("text-xl font-semibold", low && "text-brand")}>{num(p.stock)} {p.unit}</dd></div>
            {p.sizes.length > 0 && <div><dt className="text-sm text-ink-soft">Sizes</dt><dd>{p.sizes.join(", ")}</dd></div>}
            {p.colors.length > 0 && <div><dt className="text-sm text-ink-soft">Colors</dt><dd>{p.colors.join(", ")}</dd></div>}
            {(p.shapes?.length ?? 0) > 0 && <div><dt className="text-sm text-ink-soft">Shape</dt><dd>{p.shapes.join(", ")}</dd></div>}
            {(p.fabrics?.length ?? 0) > 0 && <div><dt className="text-sm text-ink-soft">Fabric</dt><dd>{p.fabrics.join(", ")}</dd></div>}
            {p.comboPrices.some((c) => c.price != null) && <div className="col-span-full"><dt className="text-sm text-ink-soft">Prices by choice</dt><dd>{p.comboPrices.filter((c) => c.price != null && c.available !== false).map((c) => `${[c.color, c.fabric].filter(Boolean).join(" / ")}: ${money(c.price!)}`).join(", ")}</dd></div>}
            {p.comboPrices.some((c) => c.available === false) && <div className="col-span-full"><dt className="text-sm text-ink-soft">Not offered</dt><dd>{p.comboPrices.filter((c) => c.available === false).map((c) => [c.color, c.fabric].filter(Boolean).join(" / ")).join(", ")}</dd></div>}
            {(p.addons?.length ?? 0) > 0 && <div className="col-span-full"><dt className="text-sm text-ink-soft">Add-ons</dt><dd>{p.addons.map((a) => `${a.name} +${money(a.price)}`).join(", ")}</dd></div>}
            {p.brand && <div><dt className="text-sm text-ink-soft">Brand</dt><dd>{p.brand}</dd></div>}
            {p.weightGrams ? <div><dt className="text-sm text-ink-soft">Weight</dt><dd>{p.weightGrams} g</dd></div> : null}
            {p.tags.length > 0 && <div><dt className="text-sm text-ink-soft">Tags</dt><dd>{p.tags.join(", ")}</dd></div>}
          </dl>
          {p.description && <div className="sheet whitespace-pre-line p-5 leading-relaxed">{p.description}</div>}

          <section>
            <h2 className="mb-2 text-lg font-semibold">Sales to date</h2>
            <p className="text-ink-soft">
              {num(s.units)} sold across {num(s.orders)} orders for {money(s.revenue)}
              {me.role === "admin" && <>, {money(s.revenue - s.cost)} gross profit</>}.
            </p>
          </section>
        </div>

        <div className="space-y-6">
          <section className="sheet p-5">
            <h2 className="mb-3 text-lg font-semibold">Change stock</h2>
            <StockForm id={id} />
          </section>
          <section className="sheet p-2">
            <h2 className="px-3 pb-1 pt-3 text-lg font-semibold">Stock history</h2>
            {moves.length === 0 ? <p className="px-3 pb-3 text-ink-soft">No stock changes yet.</p> : (
              <table className="ledger">
                <tbody>
                  {moves.map((m) => (
                    <tr key={String(m._id)}>
                      <td><p>{REASON[m.reason]}</p><p className="text-xs text-ink-soft">{date(m.createdAt, true)}{m.note ? `, ${m.note}` : ""}</p></td>
                      <td className={cn("amt font-semibold", m.change < 0 ? "text-brand" : "text-paid")}>{m.change > 0 ? "+" : ""}{m.change}</td>
                      <td className="amt text-ink-soft">{m.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

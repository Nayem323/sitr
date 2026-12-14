"use client";
import { useMemo, useState, useTransition } from "react";
import { createOrder, findCustomer, type OrderPayload } from "@/actions/orders";
import { Notice } from "@/components/Submit";
import { Spinner } from "@/components/Spinner";
import { LABEL, ORDER_SOURCES, PAYMENT_METHODS } from "@/lib/constants";
import { money } from "@/lib/format";
import { unitPrice, type Configurable } from "@/lib/variants";

export type PickProduct = Configurable & { id: string; name: string; sku: string; stock: number; variants: string[]; shapes: string[]; image?: string };
type Line = { key: number; product: string; variant: string; shape: string; addons: string[]; qty: number; price: number };

export type OrderFormSettings = {
  deliveryZones: { label: string; charge: number }[];
  defaultZone: number;
  freeDeliveryOver: number;
  couriers: string[];
  defaultOrderStatus: "pending" | "confirmed";
};

export function OrderForm({ products, settings }: { products: PickProduct[]; settings: OrderFormSettings }) {
  const zones = settings.deliveryZones;
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const [c, setC] = useState({ customerName: "", customerPhone: "", facebook: "", address: "", area: "" });
  const [known, setKnown] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [search, setSearch] = useState("");
  const [o, setO] = useState({
    source: "facebook", chatLink: "", discount: 0, deliveryCharge: zones[settings.defaultZone]?.charge ?? 0, paymentMethod: "cod", paidAmount: 0,
    transactionId: "", courier: "", note: "", status: settings.defaultOrderStatus as string, allowBackorder: false,
  });
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const [zone, setZone] = useState<number | null>(settings.defaultZone);
  const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
  const freeShip = settings.freeDeliveryOver > 0 && subtotal >= settings.freeDeliveryOver;
  // A zone button sets the charge; free delivery overrides it once the threshold is reached.
  const delivery = zone !== null && freeShip ? 0 : o.deliveryCharge;
  const total = Math.max(0, subtotal - o.discount) + delivery;
  const matches = search.trim()
    ? products.filter((p) => (p.name + " " + p.sku).toLowerCase().includes(search.toLowerCase())).slice(0, 8)
    : [];

  async function lookup() {
    const found = await findCustomer(c.customerPhone);
    if (found) {
      setC((x) => ({ ...x, customerName: x.customerName || found.name, address: x.address || found.address, area: x.area || found.area, facebook: x.facebook || found.facebook }));
      setKnown(`Returning customer, ${found.orderCount} previous order${found.orderCount === 1 ? "" : "s"}.${found.notes ? ` Note: ${found.notes}` : ""}`);
    } else setKnown(null);
  }

  function add(p: PickProduct) {
    const variant = p.variants[0] ?? "";
    setLines((ls) => [...ls, { key: Date.now(), product: p.id, variant, shape: p.shapes[0] ?? "", addons: [], qty: 1, price: unitPrice(p, variant, []) }]);
    setSearch("");
  }
  const upd = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(undefined);
    const payload = { ...c, ...o, deliveryCharge: delivery, items: lines.map(({ product, variant, shape, addons, qty, price }) => ({ product, variant, shape, addons, qty, price })) } as OrderPayload;
    start(async () => {
      const res = await createOrder(payload);
      if (res?.error) setError(res.error);
    });
  }

  const set = <K extends keyof typeof o>(k: K) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setO((x) => ({ ...x, [k]: typeof x[k] === "number" ? Number(e.target.value) || 0 : e.target.value }));

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="space-y-6">
        <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="col-span-full text-lg font-semibold">Customer</h2>
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input id="phone" className="field" required value={c.customerPhone} onBlur={lookup} placeholder="01XXXXXXXXX"
              onChange={(e) => setC({ ...c, customerPhone: e.target.value })} />
          </div>
          <div><label className="label" htmlFor="cname">Name</label>
            <input id="cname" className="field" required value={c.customerName} onChange={(e) => setC({ ...c, customerName: e.target.value })} /></div>
          {known && <p className="col-span-full rounded-md bg-paid/10 px-3 py-2 text-sm text-paid">{known}</p>}
          <div className="col-span-full"><label className="label" htmlFor="addr">Delivery address</label>
            <textarea id="addr" rows={2} className="field" required value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} /></div>
          <div><label className="label" htmlFor="area">Area / district</label>
            <input id="area" className="field" value={c.area} onChange={(e) => setC({ ...c, area: e.target.value })} /></div>
          <div><label className="label" htmlFor="fb">Facebook name or profile link</label>
            <input id="fb" className="field" value={c.facebook} onChange={(e) => setC({ ...c, facebook: e.target.value })} /></div>
        </section>

        <section className="sheet p-5">
          <h2 className="mb-3 text-lg font-semibold">Products</h2>
          <div className="relative">
            <input className="field" placeholder="Search by name or SKU to add" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
            {matches.length > 0 && (
              <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border border-rule bg-sheet shadow-lg">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => add(p)} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-paper">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p.image ? <img src={`/api/images/${p.image}`} alt="" className="size-9 rounded object-cover" /> : <span className="size-9 rounded bg-paper" />}
                      <span className="flex-1"><span className="font-semibold">{p.name}</span> <span className="text-sm text-ink-soft">{p.sku}</span></span>
                      <span className="text-right text-sm">{money(p.price)}<br /><span className={p.stock > 0 ? "text-ink-soft" : "text-brand"}>{p.stock} left</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {lines.length === 0 ? (
            <p className="mt-4 text-ink-soft">Search above and pick what the customer ordered in the chat.</p>
          ) : (
            <table className="ledger mt-4">
              <thead><tr><th>Item</th><th className="w-20">Qty</th><th className="amt w-28">Price</th><th className="amt">Total</th><th /></tr></thead>
              <tbody>
                {lines.map((l) => {
                  const p = byId.get(l.product)!;
                  return (
                    <tr key={l.key}>
                      <td>
                        <p className="font-semibold">{p.name}</p>
                        {p.variants.length > 0 && (
                          <select className="field mt-1 py-1 text-sm" value={l.variant} aria-label="Colour and fabric"
                            onChange={(e) => upd(l.key, { variant: e.target.value, price: unitPrice(p, e.target.value, l.addons) })}>
                            {p.variants.map((v) => <option key={v}>{v}</option>)}
                          </select>
                        )}
                        {p.shapes.length > 1 && (
                          <select className="field mt-1 py-1 text-sm" value={l.shape} aria-label="Shape" onChange={(e) => upd(l.key, { shape: e.target.value })}>
                            {p.shapes.map((s) => <option key={s}>{s}</option>)}
                          </select>
                        )}
                        {p.addons.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                            {p.addons.map((a) => (
                              <label key={a.name} className="flex items-center gap-1.5 text-sm">
                                <input type="checkbox" className="size-4 accent-brand" checked={l.addons.includes(a.name)} onChange={(e) => {
                                  const addons = e.target.checked ? [...l.addons, a.name] : l.addons.filter((x) => x !== a.name);
                                  upd(l.key, { addons, price: unitPrice(p, l.variant, addons) });
                                }} />
                                {a.name} <span className="text-ink-soft">+{money(a.price)}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        {l.qty > p.stock && <p className="mt-1 text-xs text-brand">Only {p.stock} in stock</p>}
                      </td>
                      <td><input type="number" min={1} className="field px-2" value={l.qty} onChange={(e) => upd(l.key, { qty: Math.max(1, Number(e.target.value) || 1) })} aria-label="Quantity" /></td>
                      <td><input type="number" min={0} step="0.01" className="field px-2 text-right" value={l.price} onChange={(e) => upd(l.key, { price: Number(e.target.value) || 0 })} aria-label="Unit price" /></td>
                      <td className="amt font-semibold">{money(l.qty * l.price)}</td>
                      <td><button type="button" className="text-sm text-brand hover:underline" onClick={() => setLines(lines.filter((x) => x.key !== l.key))}>Remove</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
          <h2 className="col-span-full text-lg font-semibold">Where the order came from</h2>
          <div><label className="label" htmlFor="src">Channel</label>
            <select id="src" className="field" value={o.source} onChange={set("source")}>{ORDER_SOURCES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select></div>
          <div><label className="label" htmlFor="chat">Chat link</label>
            <input id="chat" className="field" value={o.chatLink} onChange={set("chatLink")} placeholder="Messenger or page inbox URL" /></div>
          <div className="col-span-full"><label className="label" htmlFor="note">Note</label>
            <textarea id="note" rows={2} className="field" value={o.note} onChange={set("note")} placeholder="Gift wrap, call before delivery…" /></div>
        </section>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
        <section className="sheet space-y-4 p-5">
          <h2 className="text-lg font-semibold">Bill</h2>
          <div className="flex justify-between"><span className="text-ink-soft">Products</span><span>{money(subtotal)}</span></div>
          <div className="flex items-center justify-between gap-4"><label htmlFor="disc" className="text-ink-soft">Discount</label>
            <input id="disc" type="number" min={0} className="field w-32 text-right" value={o.discount} onChange={set("discount")} /></div>
          <div>
            <div className="flex items-center justify-between gap-4"><label htmlFor="dc" className="text-ink-soft">Delivery charge</label>
              <input id="dc" type="number" min={0} className="field w-32 text-right" value={delivery}
                onChange={(e) => { setZone(null); setO({ ...o, deliveryCharge: Number(e.target.value) || 0 }); }} /></div>
            <div className="mt-2 flex flex-wrap justify-end gap-2">
              {zones.map((z, i) => (
                <button key={z.label} type="button" onClick={() => { setZone(i); setO({ ...o, deliveryCharge: z.charge }); }}
                  className={`rounded border px-2 py-0.5 text-xs ${zone === i ? "border-ink bg-ink text-white" : "border-rule hover:border-ink"}`}>
                  {z.label} {money(z.charge)}
                </button>
              ))}
            </div>
            {freeShip && zone !== null && <p className="mt-1 text-right text-xs text-paid">Free delivery: products total is over {money(settings.freeDeliveryOver)}.</p>}
          </div>
          <div className="flex justify-between border-t-2 border-ink pt-3 text-xl font-bold"><span>Total</span><span>{money(total)}</span></div>
        </section>

        <section className="sheet grid gap-4 p-5">
          <h2 className="text-lg font-semibold">Payment</h2>
          <div><label className="label" htmlFor="pm">Method</label>
            <select id="pm" className="field" value={o.paymentMethod} onChange={set("paymentMethod")}>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{LABEL[m]}</option>)}</select></div>
          <div><label className="label" htmlFor="paid">Paid in advance</label>
            <input id="paid" type="number" min={0} className="field" value={o.paidAmount} onChange={set("paidAmount")} />
            <p className="mt-1 text-sm text-ink-soft">Due on delivery: {money(Math.max(0, total - o.paidAmount))}</p></div>
          {o.paymentMethod !== "cod" && o.paymentMethod !== "cash" && (
            <div><label className="label" htmlFor="trx">Transaction ID</label><input id="trx" className="field" value={o.transactionId} onChange={set("transactionId")} /></div>
          )}
          <div><label className="label" htmlFor="cour">Courier</label>
            <input id="cour" className="field" list="couriers" value={o.courier} onChange={set("courier")} />
            <datalist id="couriers">{settings.couriers.map((x) => <option key={x} value={x} />)}</datalist></div>
          <div><label className="label" htmlFor="st">Status</label>
            <select id="st" className="field" value={o.status} onChange={set("status")}>
              <option value="confirmed">Confirmed with customer</option><option value="pending">Pending, needs confirmation</option></select></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-brand" checked={o.allowBackorder}
            onChange={(e) => setO({ ...o, allowBackorder: e.target.checked })} /> Allow selling below zero stock (pre-order)</label>
        </section>

        {error && <Notice state={{ error }} />}
        <button type="submit" disabled={pending || lines.length === 0} className="btn-primary w-full py-3 text-base">
          {pending && <Spinner />}{pending ? "Saving order…" : `Save order, ${money(total)}`}
        </button>
      </aside>
    </form>
  );
}

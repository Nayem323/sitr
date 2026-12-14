"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { placeOrder, quoteCart, type QuotedProduct } from "@/actions/shop";
import { money } from "@/lib/format";
import type { DeliveryZone } from "@/lib/settings";
import { Spinner } from "@/components/Spinner";
import { availableOptions, choiceText, resolveShape, unitPrice, variantOptions } from "@/lib/variants";
import { lineKey, useBag } from "./Cart";

type Props = { zones: DeliveryZone[]; defaultZone: number; freeOver: number };

export function Checkout({ zones, defaultZone, freeOver }: Props) {
  const bag = useBag();
  const [quotes, setQuotes] = useState<Map<string, QuotedProduct> | null>(null);
  const [zone, setZone] = useState(defaultZone);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const ids = useMemo(() => [...new Set(bag.lines.map((l) => l.id))].sort().join(","), [bag.lines]);
  useEffect(() => {
    if (!bag.ready) return;
    if (!ids) { setQuotes(new Map()); return; }
    let live = true;
    quoteCart(ids.split(",")).then((q) => { if (live) setQuotes(new Map(q.map((p) => [p.id, p]))); }).catch(() => { if (live) setQuotes(new Map()); });
    return () => { live = false; };
  }, [ids, bag.ready]);

  if (!bag.ready || (bag.lines.length > 0 && !quotes)) {
    return <div className="flex items-center gap-2 py-16 text-ink-soft"><Spinner /> Loading your bag…</div>;
  }
  if (bag.lines.length === 0) {
    return (
      <div className="py-16">
        <p className="text-lg text-ink">Your bag is empty.</p>
        <Link href="/" className="btn-primary mt-4">Browse products</Link>
      </div>
    );
  }

  // Server price wins over what was saved in the browser.
  const rows = bag.lines.map((l) => {
    const q = quotes!.get(l.id);
    const opts = q ? variantOptions(q.colors, q.fabrics) : [];
    const offered = q ? availableOptions(q) : [];
    const bad = !q ? "No longer sold"
      : q.stock <= 0 ? "Sold out"
      : (opts.length ? !offered.includes(l.variant) : !!l.variant) ? "This choice is no longer available"
      : q.shapes.length > 1 && !resolveShape(q.shapes, l.shape) ? "This shape is no longer available"
      : l.addons.some((a) => !q.addons.some((x) => x.name === a)) ? "An add-on is no longer available"
      : "";
    return { ...l, key: lineKey(l), q, bad, price: q && !bad ? unitPrice(q, l.variant, l.addons) : l.price, max: Math.max(1, Math.min(20, q?.stock ?? 1)) };
  });
  const ok = rows.filter((r) => !r.bad);
  const subtotal = ok.reduce((s, r) => s + r.price * Math.min(r.qty, r.max), 0);
  const free = freeOver > 0 && subtotal >= freeOver;
  const delivery = free ? 0 : (zones[zone]?.charge ?? 0);
  const blocked = rows.some((r) => r.bad);

  function submit(fd: FormData) {
    setError("");
    if (blocked) { setError("Remove the unavailable items first."); return; }
    start(async () => {
      const res = await placeOrder({
        name: String(fd.get("name") ?? ""),
        phone: String(fd.get("phone") ?? ""),
        address: String(fd.get("address") ?? ""),
        zone,
        note: String(fd.get("note") ?? ""),
        company: String(fd.get("company") ?? ""),
        items: ok.map((r) => ({ id: r.id, variant: r.variant, shape: r.shape, addons: r.addons, qty: Math.min(r.qty, r.max) })),
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem] lg:items-start">
      <div className="space-y-10">
        <section aria-labelledby="bag-h">
          <h2 id="bag-h" className="text-xl font-bold text-ink">In your bag</h2>
          <ul className="mt-4 divide-y divide-rule border-y border-rule">
            {rows.map((r) => (
              <li key={r.key} className="flex gap-4 py-4">
                <Link href={`/p/${r.id}`} className="size-20 shrink-0 overflow-hidden rounded bg-rule/60">
                  {(r.image ?? r.q?.image) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/images/${r.image ?? r.q?.image}`} alt="" className="size-full object-cover" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/p/${r.id}`} className="font-medium text-ink hover:underline">{r.q?.name ?? r.name}</Link>
                  {choiceText(r) && <p className="text-sm text-ink-soft">{choiceText(r)}</p>}
                  {r.bad ? (
                    <p className="mt-1 text-sm font-medium text-brand">{r.bad}</p>
                  ) : (
                    <div className="mt-2 flex items-center gap-3">
                      <label className="sr-only" htmlFor={`q-${r.key}`}>Quantity</label>
                      <select id={`q-${r.key}`} className="field w-auto py-1"
                        value={Math.min(r.qty, r.max)} onChange={(e) => bag.setQty(r.key, Number(e.target.value))}>
                        {Array.from({ length: r.max }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
                      </select>
                      <span className="text-sm text-ink-soft">× {money(r.price)}</span>
                    </div>
                  )}
                  <button type="button" className="mt-2 text-sm text-ink-soft underline hover:text-brand" onClick={() => bag.remove(r.key)}>Remove</button>
                </div>
                {!r.bad && <p className="font-semibold text-ink">{money(r.price * Math.min(r.qty, r.max))}</p>}
              </li>
            ))}
          </ul>
        </section>

        <form id="checkout" action={submit} className="space-y-4" aria-labelledby="addr-h">
          <h2 id="addr-h" className="text-xl font-bold text-ink">Where should we deliver?</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="name">Your name</label>
              <input id="name" name="name" className="field" autoComplete="name" required maxLength={80} />
            </div>
            <div>
              <label className="label" htmlFor="phone">Mobile number</label>
              <input id="phone" name="phone" className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" required />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="zone">Delivery area</label>
            <select id="zone" className="field" value={zone} onChange={(e) => setZone(Number(e.target.value))}>
              {zones.map((z, i) => <option key={z.label} value={i}>{z.label}: {money(z.charge)}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="address">Full address</label>
            <textarea id="address" name="address" className="field" rows={3} required maxLength={300} autoComplete="street-address"
              placeholder="House, road, area, thana, district" />
          </div>
          <div>
            <label className="label" htmlFor="note">Note for us (optional)</label>
            <input id="note" name="note" className="field" maxLength={500} placeholder="Best time to call, landmark…" />
          </div>
          {/* Bots fill every field; people never see this one. */}
          <div aria-hidden className="absolute -left-[9999px]">
            <label htmlFor="company">Company</label>
            <input id="company" name="company" tabIndex={-1} autoComplete="off" />
          </div>
        </form>
      </div>

      <div className="lg:sticky lg:top-24">
        <section className="waybill" aria-labelledby="sum-h">
          <header className="flex items-start justify-between gap-3 border-b border-dashed border-ink/30 pb-3">
            <h2 id="sum-h" className="text-lg font-bold text-ink">Order summary</h2>
            <span className="cod-stamp">Cash on delivery</span>
          </header>
          <dl className="space-y-2 py-3">
            <div className="flex justify-between"><dt className="text-ink-soft">Products</dt><dd>{money(subtotal)}</dd></div>
            <div className="flex justify-between">
              <dt className="text-ink-soft">Delivery</dt>
              <dd>{free ? <span className="text-paid">Free</span> : money(delivery)}</dd>
            </div>
            <div className="flex justify-between border-t border-dashed border-ink/30 pt-3 text-lg font-bold">
              <dt>Pay on delivery</dt><dd>{money(subtotal + delivery)}</dd>
            </div>
          </dl>
          {!free && freeOver > 0 && subtotal < freeOver && (
            <p className="text-sm text-ink-soft">Add {money(freeOver - subtotal)} more for free delivery.</p>
          )}
          <p className="mt-3 text-sm text-ink-soft">No advance payment. We call to confirm, then you pay the rider in cash when the parcel arrives.</p>
          {error && <p role="alert" className="mt-4 rounded-md border-l-4 border-brand bg-brand/5 px-3 py-2 text-sm text-brand">{error}</p>}
          <button type="submit" form="checkout" disabled={pending || ok.length === 0} aria-busy={pending} className="btn-primary mt-4 w-full py-3 text-base">
            {pending && <Spinner />}
            {pending ? "Placing order…" : "Place order"}
          </button>
        </section>
      </div>
    </div>
  );
}

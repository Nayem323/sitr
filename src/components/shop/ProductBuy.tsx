"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { money } from "@/lib/format";
import { comboPrice, unitPrice, variantLabel, type Configurable } from "@/lib/variants";
import { useBag } from "./Cart";

type Props = Configurable & { id: string; name: string; image?: string; stock: number; lowStockAt: number; shapes: string[] };

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length) {
    return <div className="grid aspect-[4/5] place-items-center rounded-md bg-rule/60 text-ink-soft">No photo yet</div>;
  }
  return (
    <div>
      <div className="aspect-[4/5] overflow-hidden rounded-md bg-rule/60">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/images/${images[i]}`} alt={name} className="size-full object-cover" />
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Photos">
          {images.map((img, j) => (
            <button key={img} type="button" onClick={() => setI(j)} aria-label={`Photo ${j + 1}`} aria-pressed={i === j}
              className={`size-16 shrink-0 overflow-hidden rounded border-2 ${i === j ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/images/${img}`} alt="" className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Choice({ label, options, value, onChange, priceOf }: {
  label: string; options: string[]; value: string; onChange: (v: string) => void; priceOf?: (o: string) => number | null;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-soft">
        {label}{value && <span className="text-ink">: {value}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const pr = priceOf?.(o);
          return (
            <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={value === o}
              className={`min-w-12 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${value === o ? "border-ink bg-ink text-white" : "border-rule bg-sheet text-ink hover:border-ink"}`}>
              {o}{pr != null && <span className={value === o ? "text-white/80" : "text-ink-soft"}> {money(pr)}</span>}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function ProductBuy(p: Props) {
  const bag = useBag();
  const router = useRouter();
  const [color, setColor] = useState(p.colors.length === 1 ? p.colors[0] : "");
  const [fabric, setFabric] = useState(p.fabrics.length === 1 ? p.fabrics[0] : "");
  const [shape, setShape] = useState(p.shapes.length === 1 ? p.shapes[0] : "");
  const [addons, setAddons] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ error?: string; added?: boolean }>({});

  const max = Math.max(0, Math.min(20, p.stock));
  const soldOut = p.stock <= 0;
  const chosen = (!p.colors.length || color) && (!p.fabrics.length || fabric);
  const variant = variantLabel(color, fabric);
  const unit = chosen ? unitPrice(p, variant, addons) : null;
  const configurable = p.colors.length > 0 || p.fabrics.length > 0;

  // Show a fabric's price on its button once the colour is known (or when there is no colour).
  const fabricPrice = (f: string) => {
    if (p.colors.length && !color) return null;
    const pr = comboPrice(p, variantLabel(color, f));
    return p.fabrics.some((x) => comboPrice(p, variantLabel(color, x)) !== pr) ? pr : null;
  };

  function put(): boolean {
    if (p.colors.length && !color) { setMsg({ error: "Choose a colour." }); return false; }
    if (p.fabrics.length && !fabric) { setMsg({ error: "Choose a fabric." }); return false; }
    if (p.shapes.length > 1 && !shape) { setMsg({ error: "Choose a shape." }); return false; }
    bag.add({ id: p.id, variant, shape, addons, qty, name: p.name, price: unit ?? p.price, image: p.image });
    setMsg({ added: true });
    return true;
  }

  if (soldOut) {
    return <p className="rounded-md border border-rule bg-sheet px-4 py-3 font-medium text-ink">Sold out for now. Message us on Facebook to ask when it's back.</p>;
  }

  return (
    <div className="space-y-5">
      {p.colors.length > 0 && <Choice label="Colour" options={p.colors} value={color} onChange={(v) => { setColor(v); setMsg({}); }} />}
      {p.fabrics.length > 0 && <Choice label="Fabric" options={p.fabrics} value={fabric} onChange={(v) => { setFabric(v); setMsg({}); }} priceOf={fabricPrice} />}

      {p.shapes.length > 1 && <Choice label="Shape" options={p.shapes} value={shape} onChange={(v) => { setShape(v); setMsg({}); }} />}

      {p.addons.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink-soft">Add-ons</legend>
          <div className="space-y-2">
            {p.addons.map((a) => (
              <label key={a.name} className="flex cursor-pointer items-center gap-3 rounded-md border border-rule bg-sheet px-3 py-2 has-[:checked]:border-ink">
                <input type="checkbox" className="size-4 accent-brand" checked={addons.includes(a.name)}
                  onChange={(e) => setAddons(e.target.checked ? [...addons, a.name] : addons.filter((x) => x !== a.name))} />
                <span className="flex-1 text-ink">{a.name}</span>
                <span className="font-medium text-ink">+{money(a.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <span className="mb-2 block text-sm font-medium text-ink-soft" id="qty-label">Quantity</span>
        <div className="inline-flex items-center rounded-md border border-rule bg-sheet" role="group" aria-labelledby="qty-label">
          <button type="button" className="px-3.5 py-2 text-lg text-ink disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One less">−</button>
          <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
          <button type="button" className="px-3.5 py-2 text-lg text-ink disabled:opacity-30" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="One more">+</button>
        </div>
        {p.stock <= p.lowStockAt && <p className="mt-2 text-sm font-medium text-due">Only {p.stock} left</p>}
      </div>

      {(configurable || p.addons.length > 0) && (
        <p className="text-ink" aria-live="polite">
          {unit != null
            ? <>Total: <strong className="text-lg">{money(unit * qty)}</strong>{qty > 1 && <span className="text-ink-soft"> ({money(unit)} each)</span>}</>
            : <span className="text-ink-soft">Choose {[p.colors.length && !color && "a colour", p.fabrics.length && !fabric && "a fabric"].filter(Boolean).join(" and ")} to see the price.</span>}
        </p>
      )}

      {msg.error && <p role="alert" className="text-sm font-medium text-brand">{msg.error}</p>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn-primary py-3 text-base sm:flex-1" onClick={() => { if (put()) router.push("/cart"); }}>
          Order now
        </button>
        <button type="button" className="btn-ghost py-3 text-base sm:flex-1" onClick={put}>Add to bag</button>
      </div>
      {msg.added && (
        <p role="status" className="text-sm text-paid">
          Added to your bag. <Link href="/cart" className="font-semibold underline">View bag</Link>
        </p>
      )}
    </div>
  );
}

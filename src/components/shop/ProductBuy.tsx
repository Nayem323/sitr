"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { money } from "@/lib/format";
import { comboImage, comboPrice, isOffered, unitPrice, variantLabel, type Configurable } from "@/lib/variants";
import { useBag } from "./Cart";

type Props = Configurable & { id: string; name: string; image?: string; stock: number; lowStockAt: number; shapes: string[] };

/* Gallery and buy box sit in different columns; this lets a colour choice switch the photo. */
type GalleryCtx = { images: string[]; index: number; setIndex: (i: number) => void; show: (imageId?: string) => void };
const Ctx = createContext<GalleryCtx | null>(null);

export function GalleryProvider({ images, children }: { images: string[]; children: React.ReactNode }) {
  const [index, setIndex] = useState(0);
  const show = useCallback((id?: string) => {
    const i = id ? images.indexOf(id) : -1;
    if (i >= 0) setIndex(i);
  }, [images]);
  const value = useMemo(() => ({ images, index, setIndex, show }), [images, index, show]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function Gallery({ name }: { name: string }) {
  const g = useContext(Ctx)!;
  const { images, index: i, setIndex: setI } = g;
  const touchX = useRef<number | null>(null);
  // Phone: square, edge to edge, never taller than ~55% of the screen. Tablet up: 4:5 in its column.
  const frame = "-mx-4 h-[min(100vw,55svh)] overflow-hidden bg-rule/60 sm:mx-0 sm:h-auto sm:aspect-[4/5] sm:rounded-md";
  if (!images.length) {
    return <div className={`${frame} grid place-items-center text-ink-soft`}>No photo yet</div>;
  }
  const go = (d: number) => setI((i + d + images.length) % images.length);
  return (
    <div>
      <div className={`${frame} relative touch-pan-y`}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (touchX.current == null || images.length < 2) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}>
        {/* key restarts the fade so a colour change is visible */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={images[i]} src={`/api/images/${images[i]}`} alt={name} className="photo-swap size-full object-cover" draggable={false} />
        {images.length > 1 && (
          <span className="absolute bottom-2 right-2 rounded bg-ink/70 px-2 py-0.5 text-xs font-medium text-white sm:hidden" aria-hidden>
            {i + 1} / {images.length}
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-2 flex gap-2 overflow-x-auto pb-1 sm:mt-3" role="group" aria-label="Photos">
          {images.map((img, j) => (
            <button key={img} type="button" onClick={() => setI(j)} aria-label={`Photo ${j + 1}`} aria-pressed={i === j}
              className={`size-12 shrink-0 overflow-hidden rounded border-2 sm:size-16 ${i === j ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/images/${img}`} alt="" className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type Opt = { value: string; price?: number | null; image?: string };

function Choice({ label, options, value, onChange }: { label: string; options: Opt[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-soft">
        {label}{value && <span className="text-ink">: {value}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button key={o.value} type="button" onClick={() => onChange(o.value)} aria-pressed={on}
              className={`inline-flex min-w-12 items-center gap-2 rounded-md border text-sm font-medium transition-colors ${o.image ? "py-1 pl-1 pr-3" : "px-3 py-2"} ${on ? "border-ink bg-ink text-white" : "border-rule bg-sheet text-ink hover:border-ink"}`}>
              {o.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/images/${o.image}`} alt="" className="size-8 rounded object-cover" />
              )}
              <span>{o.value}{o.price != null && <span className={on ? "text-white/80" : "text-ink-soft"}> {money(o.price)}</span>}</span>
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
  const gallery = useContext(Ctx);

  // Fabrics that come in at least one colour; colours offered in the chosen fabric.
  const fabrics = p.fabrics.filter((f) => (p.colors.length ? p.colors.some((c) => isOffered(p, c, f)) : isOffered(p, "", f)));
  const [fabric, setFabric] = useState(fabrics.length === 1 ? fabrics[0] : "");
  const colorsFor = (f: string) => p.colors.filter((c) => (p.fabrics.length ? (f ? isOffered(p, c, f) : false) : isOffered(p, c, "")));
  const colors = colorsFor(fabric);
  const [color, setColor] = useState(() => { const cs = colorsFor(fabrics.length === 1 ? fabrics[0] : ""); return cs.length === 1 ? cs[0] : ""; });
  const [shape, setShape] = useState(p.shapes.length === 1 ? p.shapes[0] : "");
  const [addons, setAddons] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ error?: string; added?: boolean }>({});

  const max = Math.max(0, Math.min(20, p.stock));
  const configurable = p.colors.length > 0 || p.fabrics.length > 0;
  const nothingOffered = configurable && (p.fabrics.length ? fabrics.length === 0 : colors.length === 0);
  const soldOut = p.stock <= 0 || nothingOffered;
  const chosen = (!p.colors.length || color) && (!p.fabrics.length || fabric);
  const variant = variantLabel(color, fabric);
  const unit = chosen ? unitPrice(p, variant, addons) : null;

  // Show prices on colour buttons only when they differ within the chosen fabric.
  const colorPrices = colors.map((c) => comboPrice(p, variantLabel(c, fabric)));
  const showColorPrice = new Set(colorPrices).size > 1;

  function pickFabric(f: string) {
    setFabric(f);
    setMsg({});
    const keep = color && isOffered(p, color, f) ? color : "";
    const cs = colorsFor(f);
    const next = keep || (cs.length === 1 ? cs[0] : "");
    setColor(next);
    gallery?.show(comboImage(p, next || cs[0] || "", f));
  }
  function pickColor(c: string) {
    setColor(c);
    setMsg({});
    gallery?.show(comboImage(p, c, fabric));
  }

  function put(): boolean {
    if (p.fabrics.length && !fabric) { setMsg({ error: "Choose a fabric." }); return false; }
    if (p.colors.length && !color) { setMsg({ error: "Choose a colour." }); return false; }
    if (p.shapes.length > 1 && !shape) { setMsg({ error: "Choose a shape." }); return false; }
    bag.add({ id: p.id, variant, shape, addons, qty, name: p.name, price: unit ?? p.price, image: comboImage(p, color, fabric) ?? p.image });
    setMsg({ added: true });
    return true;
  }

  if (soldOut) {
    return <p className="rounded-md border border-rule bg-sheet px-4 py-3 font-medium text-ink">Sold out for now. Message us on Facebook to ask when it's back.</p>;
  }

  return (
    <div className="space-y-5">
      {p.fabrics.length > 0 && (
        <Choice label="Fabric" value={fabric} onChange={pickFabric}
          options={fabrics.map((f) => ({ value: f }))} />
      )}
      {p.colors.length > 0 && (p.fabrics.length === 0 || fabric ? (
        <Choice label="Colour" value={color} onChange={pickColor}
          options={colors.map((c, i) => ({ value: c, image: comboImage(p, c, fabric), price: showColorPrice ? colorPrices[i] : null }))} />
      ) : (
        <p className="text-sm text-ink-soft">Choose a fabric to see its colours.</p>
      ))}
      {p.shapes.length > 1 && <Choice label="Shape" value={shape} onChange={(v) => { setShape(v); setMsg({}); }} options={p.shapes.map((s) => ({ value: s }))} />}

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
            : <span className="text-ink-soft">Choose {[p.fabrics.length && !fabric && "a fabric", p.colors.length && !color && "a colour"].filter(Boolean).join(" and ")} to see the price.</span>}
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

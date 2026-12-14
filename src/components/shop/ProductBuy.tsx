"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBag } from "./Cart";

type Props = {
  id: string; name: string; price: number; image?: string; stock: number; lowStockAt: number;
  colors: string[]; sizes: string[];
};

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

function Choice({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink-soft">
        {label}{value && <span className="text-ink">: {value}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o} type="button" onClick={() => onChange(o)} aria-pressed={value === o}
            className={`min-w-12 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${value === o ? "border-ink bg-ink text-white" : "border-rule bg-sheet text-ink hover:border-ink"}`}>
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function ProductBuy(p: Props) {
  const bag = useBag();
  const router = useRouter();
  const [color, setColor] = useState(p.colors.length === 1 ? p.colors[0] : "");
  const [size, setSize] = useState(p.sizes.length === 1 ? p.sizes[0] : "");
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ error?: string; added?: boolean }>({});

  const max = Math.max(0, Math.min(20, p.stock));
  const soldOut = p.stock <= 0;

  function put(): boolean {
    if (p.colors.length && !color) { setMsg({ error: "Choose a colour." }); return false; }
    if (p.sizes.length && !size) { setMsg({ error: "Choose a size." }); return false; }
    const variant = color && size ? `${color} / ${size}` : color || size;
    bag.add({ id: p.id, variant, qty, name: p.name, price: p.price, image: p.image });
    setMsg({ added: true });
    return true;
  }

  if (soldOut) {
    return <p className="rounded-md border border-rule bg-sheet px-4 py-3 font-medium text-ink">Sold out for now. Message us on Facebook to ask when it's back.</p>;
  }

  return (
    <div className="space-y-5">
      {p.colors.length > 0 && <Choice label="Colour" options={p.colors} value={color} onChange={(v) => { setColor(v); setMsg({}); }} />}
      {p.sizes.length > 0 && <Choice label="Size" options={p.sizes} value={size} onChange={(v) => { setSize(v); setMsg({}); }} />}

      <div>
        <span className="mb-2 block text-sm font-medium text-ink-soft" id="qty-label">Quantity</span>
        <div className="inline-flex items-center rounded-md border border-rule bg-sheet" role="group" aria-labelledby="qty-label">
          <button type="button" className="px-3.5 py-2 text-lg text-ink disabled:opacity-30" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="One less">−</button>
          <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
          <button type="button" className="px-3.5 py-2 text-lg text-ink disabled:opacity-30" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="One more">+</button>
        </div>
        {p.stock <= p.lowStockAt && <p className="mt-2 text-sm font-medium text-due">Only {p.stock} left</p>}
      </div>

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

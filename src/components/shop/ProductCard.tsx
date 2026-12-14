import Link from "next/link";
import { money } from "@/lib/format";
import { imageUrl, type ShopCard } from "@/lib/shop";

export function PriceTag({ price, compare, from, size = "md" }: { price: number; compare?: number; from?: boolean; size?: "md" | "lg" }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      {from && <span className="text-sm text-ink-soft">From</span>}
      <span className={size === "lg" ? "price-tag price-tag-lg" : "price-tag"}>{money(price)}</span>
      {compare && <s className="text-sm text-ink-soft">{money(compare)}</s>}
    </span>
  );
}

export function ProductCard({ p }: { p: ShopCard }) {
  return (
    <Link href={`/p/${p.id}`} className="group block rounded-md focus-visible:outline-offset-4">
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-rule/60">
        {p.image ? (
          // Photos come from MongoDB already resized; next/image would add nothing on the free plan.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(p.image)} alt="" loading="lazy"
            className={`size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${p.inStock ? "" : "opacity-50 grayscale"}`} />
        ) : (
          <div className="grid size-full place-items-center text-sm text-ink-soft">No photo yet</div>
        )}
        {!p.inStock && <span className="absolute left-2 top-2 rounded bg-ink px-2 py-0.5 text-xs font-semibold text-white">Sold out</span>}
      </div>
      <h3 className="mt-2.5 line-clamp-2 text-[0.95rem] font-medium leading-snug text-ink group-hover:underline">{p.name}</h3>
      <div className="mt-1.5"><PriceTag price={p.price} compare={p.comparePrice} from={p.priceFrom} /></div>
    </Link>
  );
}

export function ProductGrid({ items }: { items: ShopCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((p) => <li key={p.id}><ProductCard p={p} /></li>)}
    </ul>
  );
}

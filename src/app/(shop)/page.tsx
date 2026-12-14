import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { getCategories, listProducts } from "@/lib/shop";
import { ProductGrid } from "@/components/shop/ProductCard";
import { RateRows, Waybill } from "@/components/shop/Waybill";

export default async function ShopHome({ searchParams }: { searchParams: Promise<{ q?: string; c?: string }> }) {
  const { q = "", c = "" } = await searchParams;
  const [s, cats, items] = await Promise.all([getSettings(), getCategories(), listProducts({ q: q.trim(), c })]);
  const browsing = !q && !c;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {browsing && (
        <section className="grid gap-8 py-10 sm:py-14 md:grid-cols-[1fr_22rem] md:items-center md:gap-14">
          <div>
            <h1 className="hero-title text-ink">{s.shopName}</h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-ink-soft">
              Order right here, no chat needed. Pay in cash when the parcel reaches your door.
            </p>
            <a href="#products" className="btn-primary mt-6 px-6 py-3 text-base">Shop now</a>
          </div>
          <Waybill title="Delivery charge" className="md:rotate-[1.2deg]">
            <RateRows zones={s.deliveryZones} freeOver={s.freeDeliveryOver} />
          </Waybill>
        </section>
      )}

      <section id="products" className={browsing ? "scroll-mt-20" : "pt-8"} aria-labelledby="list-h">
        {cats.length > 0 && (
          <nav aria-label="Categories" className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <ul className="flex gap-1 border-b border-rule">
              {["", ...cats].map((cat) => {
                const on = cat === c && !q;
                return (
                  <li key={cat || "all"}>
                    <Link href={cat ? `/?c=${encodeURIComponent(cat)}#products` : "/#products"} aria-current={on ? "page" : undefined}
                      className={`-mb-px block whitespace-nowrap border-b-2 px-3 py-2.5 font-medium ${on ? "border-brand text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}>
                      {cat || "All"}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        <h2 id="list-h" className={q || c ? "mb-6 text-2xl font-bold text-ink" : "sr-only"}>
          {q ? `Results for “${q}”` : c || "All products"}
        </h2>

        {items.length ? (
          <ProductGrid items={items} />
        ) : (
          <div className="py-16 text-center">
            <p className="text-lg text-ink">{q ? `Nothing matches “${q}”.` : "No products here yet."}</p>
            <p className="mt-1 text-ink-soft">Try a shorter word, or browse everything.</p>
            <Link href="/" className="btn-ghost mt-5">See all products</Link>
          </div>
        )}
      </section>
    </div>
  );
}

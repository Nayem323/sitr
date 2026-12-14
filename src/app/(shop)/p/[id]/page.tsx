import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { getProduct, imageUrl, relatedProducts } from "@/lib/shop";
import { PriceTag, ProductGrid } from "@/components/shop/ProductCard";
import { Gallery, GalleryProvider, ProductBuy } from "@/components/shop/ProductBuy";
import { RateRows, Waybill } from "@/components/shop/Waybill";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getProduct((await params).id);
  if (!p) return { title: "Not found" };
  return {
    title: p.name,
    description: p.description.slice(0, 160) || undefined,
    openGraph: p.image ? { images: [imageUrl(p.image)] } : undefined,
  };
}

export default async function ProductPage({ params }: Params) {
  const p = await getProduct((await params).id);
  if (!p) notFound();
  const [s, related] = await Promise.all([getSettings(), relatedProducts(p)]);
  const off = p.comparePrice ? Math.round((1 - p.price / p.comparePrice) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-3 sm:px-6 sm:pt-6">
      <nav aria-label="Breadcrumb" className="mb-3 truncate text-sm text-ink-soft sm:mb-5">
        <Link href="/" className="hover:underline">All products</Link>
        {p.category && <> / <Link href={`/?c=${encodeURIComponent(p.category)}#products`} className="hover:underline">{p.category}</Link></>}
      </nav>

      <GalleryProvider images={p.images}>
      <div className="grid gap-5 md:grid-cols-2 md:gap-12">
        <div className="md:sticky md:top-20 md:self-start"><Gallery name={p.name} /></div>

        <div>
          {p.brand && <p className="text-ink-soft">{p.brand}</p>}
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 sm:mt-4">
            <PriceTag price={p.price} compare={p.comparePrice} from={p.priceFrom} size="lg" />
            {off >= 5 && <span className="text-sm font-semibold text-brand">Save {off}%</span>}
          </div>

          {p.shapes.length === 1 && (
            <dl className="mt-6 grid max-w-sm grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-[0.95rem]">
              {p.shapes.length > 0 && <><dt className="text-ink-soft">Shape</dt><dd className="font-medium text-ink">{p.shapes.join(", ")}</dd></>}
            </dl>
          )}

          <div className="mt-6 sm:mt-8">
            <ProductBuy id={p.id} name={p.name} price={p.basePrice} image={p.image} stock={p.stock} lowStockAt={p.lowStockAt}
              colors={p.colors} fabrics={p.fabrics} shapes={p.shapes} comboPrices={p.comboPrices} addons={p.addons} />
          </div>

          {p.description && (
            <section className="mt-10" aria-labelledby="desc-h">
              <h2 id="desc-h" className="text-lg font-bold text-ink">Details</h2>
              <p className="mt-2 max-w-prose whitespace-pre-line leading-relaxed text-ink">{p.description}</p>
            </section>
          )}

          <Waybill title="Delivery charge" className="mt-10">
            <RateRows zones={s.deliveryZones} freeOver={s.freeDeliveryOver} />
            <p className="mt-3 text-sm text-ink-soft">Check the parcel in front of the rider, then pay.</p>
          </Waybill>
        </div>
      </div>
      </GalleryProvider>

      {related.length > 0 && (
        <section className="mt-14 sm:mt-20" aria-labelledby="rel-h">
          <h2 id="rel-h" className="mb-6 text-2xl font-bold text-ink">You may also like</h2>
          <ProductGrid items={related} />
        </section>
      )}
    </div>
  );
}

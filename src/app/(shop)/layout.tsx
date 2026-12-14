import type { Metadata } from "next";
import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { BagLink, BagProvider } from "@/components/shop/Cart";

// Prices, stock and delivery charges change from the back office: always render fresh.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { default: s.shopName, template: `%s | ${s.shopName}` }, robots: { index: true, follow: true } };
}

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <BagProvider>
      <div className="flex min-h-dvh flex-col bg-paper">
        <header className="sticky top-0 z-20 border-b border-rule bg-sheet/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:gap-6 sm:px-6">
            <Link href="/" className="shrink-0 text-xl font-bold tracking-tight text-brand">{s.shopName}</Link>
            <form action="/" role="search" className="min-w-0 flex-1">
              <label htmlFor="q" className="sr-only">Search products</label>
              <input id="q" name="q" type="search" placeholder="Search products" className="field py-1.5" />
            </form>
            <BagLink />
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="mt-20 border-t border-rule bg-sheet">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-ink-soft sm:grid-cols-3 sm:px-6">
            <div>
              <p className="text-base font-bold text-ink">{s.shopName}</p>
              {s.shopAddress && <p className="mt-1 whitespace-pre-line">{s.shopAddress}</p>}
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-ink">Questions about an order?</p>
              {s.shopPhone && <p>Call <a className="text-ink underline" href={`tel:${s.shopPhone}`}>{s.shopPhone}</a></p>}
              {s.shopFacebook && <p>Message us on <a className="text-ink underline" href={s.shopFacebook} target="_blank" rel="noreferrer">Facebook</a></p>}
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-ink">Payment</p>
              <p>Cash on delivery only. You pay the rider when the parcel arrives.</p>
            </div>
          </div>
        </footer>
      </div>
    </BagProvider>
  );
}

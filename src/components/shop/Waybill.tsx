import { money } from "@/lib/format";
import type { DeliveryZone } from "@/lib/settings";

/** The parcel label: the one decorative motif of the storefront. */
export function Waybill({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`waybill ${className}`} aria-label={title}>
      <header className="flex items-start justify-between gap-3 border-b border-dashed border-ink/30 pb-3">
        <h2 className="text-lg font-bold leading-tight text-ink">{title}</h2>
        <span className="cod-stamp">Cash on delivery</span>
      </header>
      <div className="pt-3">{children}</div>
    </section>
  );
}

export function RateRows({ zones, freeOver }: { zones: DeliveryZone[]; freeOver: number }) {
  return (
    <>
      <dl className="divide-y divide-dashed divide-ink/20">
        {zones.map((z) => (
          <div key={z.label} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="text-ink">{z.label}</dt>
            <dd className="font-semibold text-ink">{money(z.charge)}</dd>
          </div>
        ))}
      </dl>
      {freeOver > 0 && <p className="mt-3 text-sm text-paid">Free delivery on orders of {money(freeOver)} or more.</p>}
    </>
  );
}

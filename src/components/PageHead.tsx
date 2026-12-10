import Link from "next/link";

export function PageHead({ title, sub, back, children }: { title: string; sub?: React.ReactNode; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-6">
      {back && <Link href={back.href} className="mb-2 inline-block text-sm text-ink-soft hover:text-ink">← {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold leading-tight">{title}</h1>
          {sub && <p className="mt-1 text-ink-soft">{sub}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="sheet px-6 py-12 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="mt-3 text-ink-soft">{children}</div>}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-due/10 text-due",
  confirmed: "bg-ink/10 text-ink",
  packed: "bg-ink/10 text-ink",
  shipped: "bg-thread/25 text-brand-deep",
  delivered: "bg-paid/10 text-paid",
  cancelled: "bg-brand/10 text-brand line-through",
  returned: "bg-brand/10 text-brand",
  paid: "bg-paid/10 text-paid",
  partial: "bg-due/10 text-due",
  unpaid: "bg-brand/10 text-brand",
};

export function Badge({ value }: { value: string }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[value] ?? "bg-rule text-ink"}`}>{value}</span>;
}

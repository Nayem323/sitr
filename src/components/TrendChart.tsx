"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Point } from "@/lib/analytics";

const CUR = process.env.NEXT_PUBLIC_CURRENCY || "৳";
const short = (n: number) => (n >= 100000 ? `${(n / 100000).toFixed(1)}L` : n >= 1000 ? `${(n / 1000).toFixed(0)}k` : String(n));

export function TrendChart({ series, showProfit }: { series: Record<"Daily" | "Weekly" | "Monthly", Point[]>; showProfit: boolean }) {
  const [tab, setTab] = useState<keyof typeof series>("Daily");
  const data = series[tab];
  const total = data.reduce((s, p) => s + p.sales, 0);
  const orders = data.reduce((s, p) => s + p.orders, 0);
  const caption = { Daily: "last 30 days", Weekly: "last 12 weeks", Monthly: "last 12 months" }[tab];

  return (
    <section className="sheet p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Sales trend</h2>
          <p className="text-sm text-ink-soft">{CUR}{total.toLocaleString("en-IN")} from {orders} orders, {caption}</p>
        </div>
        <div role="tablist" className="flex rounded-md border border-rule p-0.5 text-sm">
          {(Object.keys(series) as (keyof typeof series)[]).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`rounded px-3 py-1 ${tab === k ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}>{k}</button>
          ))}
        </div>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: -12, right: 4 }} barGap={2}>
            <CartesianGrid vertical={false} stroke="#d9dee4" />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "#17324d" }} tick={{ fontSize: 12, fill: "#5a6b7d" }} interval="preserveStartEnd" minTickGap={12} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#5a6b7d" }} tickFormatter={short} />
            <Tooltip cursor={{ fill: "#f3f5f7" }}
              formatter={(v, name) => [`${CUR}${Number(v).toLocaleString("en-IN")}`, name === "sales" ? "Sales" : "Gross profit"]}
              labelFormatter={(l, p) => `${l}: ${p?.[0]?.payload?.orders ?? 0} orders`}
              contentStyle={{ borderRadius: 6, border: "1px solid #d9dee4", fontSize: 13 }} />
            <Bar dataKey="sales" fill="#17324d" radius={[3, 3, 0, 0]} maxBarSize={36} />
            {showProfit && <Bar dataKey="profit" fill="#2e7d4f" radius={[3, 3, 0, 0]} maxBarSize={36} />}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 flex gap-4 text-sm text-ink-soft">
        <span><span className="mr-1 inline-block size-2.5 rounded-sm bg-ink" />Sales</span>
        {showProfit && <span><span className="mr-1 inline-block size-2.5 rounded-sm bg-paid" />Gross profit</span>}
      </p>
    </section>
  );
}

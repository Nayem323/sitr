import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Expense } from "@/models/Expense";
import { date, money, TZ } from "@/lib/format";
import { dayStart } from "@/lib/orderFilter";
import { Empty, PageHead } from "@/components/PageHead";
import { deleteExpense } from "@/actions/misc";
import { getSettings } from "@/lib/settings";
import { ExpenseForm } from "./ExpenseForm";
import { Submit } from "@/components/Submit";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: TZ });
  const month = /^\d{4}-\d{2}$/.test(sp.month ?? "") ? sp.month! : today.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const start = dayStart(`${month}-01`);
  const nextMonth = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const prevMonth = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const end = dayStart(`${nextMonth}-01`);
  await db();
  const [items, byCat] = await Promise.all([
    Expense.find({ date: { $gte: start, $lt: end } }).sort({ date: -1, createdAt: -1 }).lean(),
    Expense.aggregate<{ _id: string; total: number }>([{ $match: { date: { $gte: start, $lt: end } } }, { $group: { _id: "$category", total: { $sum: "$amount" } } }, { $sort: { total: -1 } }]),
  ]);
  const total = byCat.reduce((s, c) => s + c.total, 0);
  const label = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  return (
    <>
      <PageHead title="Expenses" sub="Ad spend, courier bills, packaging and other costs. These come off your profit on the dashboard." />
      <ExpenseForm today={today} categories={(await getSettings()).expenseCategories} />
      <div className="mb-3 mt-8 flex items-center justify-between">
        <h2 className="text-xl font-semibold">{label}: {money(total)}</h2>
        <div className="flex gap-2">
          <Link href={{ query: { month: prevMonth } }} className="btn-ghost">Previous month</Link>
          {month < today.slice(0, 7) && <Link href={{ query: { month: nextMonth } }} className="btn-ghost">Next month</Link>}
        </div>
      </div>
      {byCat.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {byCat.map((c) => <p key={c._id}><span className="text-ink-soft">{c._id}</span> <span className="font-semibold">{money(c.total)}</span></p>)}
        </div>
      )}
      {items.length === 0 ? <Empty title="No expenses this month." /> : (
        <div className="sheet overflow-x-auto p-2">
          <table className="ledger">
            <thead><tr><th>Date</th><th>Category</th><th>Note</th><th className="amt">Amount</th>{me.role === "admin" && <th />}</tr></thead>
            <tbody>{items.map((e) => (
              <tr key={String(e._id)}>
                <td className="whitespace-nowrap">{date(e.date)}</td><td>{e.category}</td><td className="text-ink-soft">{e.note}</td><td className="amt font-semibold">{money(e.amount)}</td>
                {me.role === "admin" && <td className="text-right"><form action={deleteExpense}><input type="hidden" name="id" value={String(e._id)} /><Submit className="inline-flex items-center gap-1 text-sm text-brand hover:underline disabled:opacity-60" pending="Deleting…" confirm="Delete this expense?">Delete</Submit></form></td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}

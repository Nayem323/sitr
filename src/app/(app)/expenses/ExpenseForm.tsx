"use client";
import { useActionState, useEffect, useRef } from "react";
import { addExpense } from "@/actions/misc";
import { Notice, Submit } from "@/components/Submit";

export function ExpenseForm({ today, categories }: { today: string; categories: string[] }) {
  const [state, action] = useActionState(addExpense, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="sheet grid gap-3 p-5 sm:grid-cols-[9rem_12rem_9rem_1fr_auto] sm:items-end">
      <div className="sm:col-span-full"><Notice state={state} /></div>
      <div><label className="label" htmlFor="d">Date</label><input id="d" name="date" type="date" defaultValue={today} className="field" required /></div>
      <div><label className="label" htmlFor="c">Category</label>
        <select id="c" name="category" className="field">{categories.map((c) => <option key={c}>{c}</option>)}</select></div>
      <div><label className="label" htmlFor="a">Amount</label><input id="a" name="amount" type="number" min="0" step="0.01" className="field" required /></div>
      <div><label className="label" htmlFor="n">Note</label><input id="n" name="note" className="field" placeholder="e.g. Boost for Eid post" /></div>
      <Submit>Add expense</Submit>
    </form>
  );
}

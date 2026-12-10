"use client";
import { useActionState } from "react";
import { adjustStock } from "@/actions/products";
import { Notice, Submit } from "@/components/Submit";

export function StockForm({ id }: { id: string }) {
  const [state, action] = useActionState(adjustStock, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <Notice state={state} />
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="change">Units</label><input id="change" name="change" type="number" step="1" className="field" placeholder="+20 or -2" required /></div>
        <div><label className="label" htmlFor="reason">Type</label>
          <select id="reason" name="reason" className="field"><option value="restock">Restock</option><option value="adjustment">Correction</option></select></div>
      </div>
      <input name="note" className="field" placeholder="Note, e.g. supplier or damaged" aria-label="Note" />
      <Submit>Update stock</Submit>
    </form>
  );
}

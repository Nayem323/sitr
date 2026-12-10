"use client";
import { useActionState, useState } from "react";
import { setStatus, updatePayment, updateShipping } from "@/actions/orders";
import { Notice, Submit } from "@/components/Submit";
import { LABEL, ORDER_STATUSES, PAYMENT_METHODS } from "@/lib/constants";

type O = { id: string; status: string; paidAmount: number; total: number; paymentMethod: string; transactionId: string; courier: string; trackingNumber: string; shippingAddress: string; note: string; chatLink: string };

const NEXT: Record<string, string> = { pending: "confirmed", confirmed: "packed", packed: "shipped", shipped: "delivered" };

export function StatusForm({ o }: { o: O }) {
  const [state, action] = useActionState(setStatus, undefined);
  const [status, setS] = useState(NEXT[o.status] ?? o.status);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={o.id} />
      <Notice state={state} />
      <div><label className="label" htmlFor="status">Move order to</label>
        <select id="status" name="status" className="field capitalize" value={status} onChange={(e) => setS(e.target.value)}>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}{s === o.status ? " (current)" : ""}</option>)}
        </select></div>
      {status === "delivered" && o.paidAmount < o.total && (
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="collect" defaultChecked className="size-4 accent-brand" /> Cash collected, mark as fully paid</label>
      )}
      {(status === "cancelled" || status === "returned") && <p className="text-sm text-due">Stock for these items will be put back.</p>}
      <input name="note" className="field" placeholder="Note (optional)" aria-label="Status note" />
      <Submit>Update status</Submit>
    </form>
  );
}

export function PaymentForm({ o }: { o: O }) {
  const [state, action] = useActionState(updatePayment, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={o.id} />
      <Notice state={state} />
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="pm">Method</label>
          <select id="pm" name="paymentMethod" defaultValue={o.paymentMethod} className="field">{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{LABEL[m]}</option>)}</select></div>
        <div><label className="label" htmlFor="pa">Amount received</label>
          <input id="pa" name="paidAmount" type="number" min={0} step="0.01" defaultValue={o.paidAmount} className="field" /></div>
      </div>
      <input name="transactionId" defaultValue={o.transactionId} className="field" placeholder="Transaction ID" aria-label="Transaction ID" />
      <Submit>Save payment</Submit>
    </form>
  );
}

export function ShippingForm({ o }: { o: O }) {
  const [state, action] = useActionState(updateShipping, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={o.id} />
      <Notice state={state} />
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="co">Courier</label><input id="co" name="courier" defaultValue={o.courier} className="field" /></div>
        <div><label className="label" htmlFor="tr">Tracking / consignment</label><input id="tr" name="trackingNumber" defaultValue={o.trackingNumber} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="sa">Delivery address</label><textarea id="sa" name="shippingAddress" rows={2} defaultValue={o.shippingAddress} className="field" /></div>
      <div><label className="label" htmlFor="cl">Chat link</label><input id="cl" name="chatLink" defaultValue={o.chatLink} className="field" /></div>
      <div><label className="label" htmlFor="nt">Note</label><textarea id="nt" name="note" rows={2} defaultValue={o.note} className="field" /></div>
      <Submit>Save delivery details</Submit>
    </form>
  );
}

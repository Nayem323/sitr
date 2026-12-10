"use client";
import { useActionState } from "react";
import { updateCustomer } from "@/actions/misc";
import { Notice, Submit } from "@/components/Submit";

export function CustomerForm({ c }: { c: { id: string; name: string; facebook: string; address: string; area: string; notes: string } }) {
  const [state, action] = useActionState(updateCustomer, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={c.id} />
      <Notice state={state} />
      <div><label className="label" htmlFor="n">Name</label><input id="n" name="name" defaultValue={c.name} className="field" /></div>
      <div><label className="label" htmlFor="f">Facebook</label><input id="f" name="facebook" defaultValue={c.facebook} className="field" /></div>
      <div><label className="label" htmlFor="a">Address</label><textarea id="a" name="address" rows={2} defaultValue={c.address} className="field" /></div>
      <div><label className="label" htmlFor="ar">Area</label><input id="ar" name="area" defaultValue={c.area} className="field" /></div>
      <div><label className="label" htmlFor="no">Private note</label><textarea id="no" name="notes" rows={2} defaultValue={c.notes} className="field" placeholder="e.g. refused delivery twice, prefers evening calls" /></div>
      <Submit>Save customer</Submit>
    </form>
  );
}

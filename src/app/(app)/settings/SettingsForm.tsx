"use client";
import { useActionState, useState } from "react";
import { saveSettings } from "@/actions/settings";
import { Notice, Submit } from "@/components/Submit";
import type { ShopSettings } from "@/lib/settings";

export function SettingsForm({ s }: { s: ShopSettings }) {
  const [state, action] = useActionState(saveSettings, undefined);
  const [zones, setZones] = useState(s.deliveryZones.map((z, i) => ({ ...z, key: i })));
  const [def, setDef] = useState(s.defaultZone);

  const remove = (i: number) => {
    setZones(zones.filter((_, j) => j !== i));
    setDef((d) => (d === i ? 0 : d > i ? d - 1 : d));
  };

  return (
    <form action={action} className="space-y-6">
      <Notice state={state} />

      <section className="sheet p-5">
        <h2 className="text-lg font-semibold">Delivery charges</h2>
        <p className="mb-4 text-sm text-ink-soft">These show as quick buttons on the new order form. The selected one is filled in by default.</p>
        <table className="ledger">
          <thead><tr><th>Zone</th><th className="amt w-36">Charge</th><th className="w-24 text-center">Default</th><th className="w-20" /></tr></thead>
          <tbody>
            {zones.map((z, i) => (
              <tr key={z.key}>
                <td><input name="zoneLabel" defaultValue={z.label} className="field" aria-label={`Zone ${i + 1} name`} placeholder="e.g. Inside Dhaka" required /></td>
                <td><input name="zoneCharge" type="number" min={0} step="1" defaultValue={z.charge} className="field text-right" aria-label={`Zone ${i + 1} charge`} required /></td>
                <td className="text-center"><input type="radio" name="defaultZone" value={i} checked={def === i} onChange={() => setDef(i)} className="size-4 accent-brand" aria-label="Use by default" /></td>
                <td className="text-right">{zones.length > 1 && <button type="button" onClick={() => remove(i)} className="text-sm text-brand hover:underline">Remove</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={() => setZones([...zones, { label: "", charge: 0, key: Date.now() }])} className="btn-ghost mt-3">Add zone</button>
        <div className="mt-5 max-w-xs">
          <label className="label" htmlFor="free">Free delivery when products total reaches</label>
          <input id="free" name="freeDeliveryOver" type="number" min={0} defaultValue={s.freeDeliveryOver || ""} className="field" placeholder="Leave empty for never" />
        </div>
      </section>

      <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="col-span-full text-lg font-semibold">Orders and stock</h2>
        <div>
          <label className="label" htmlFor="couriers">Couriers you use</label>
          <textarea id="couriers" name="couriers" rows={5} defaultValue={s.couriers.join("\n")} className="field" />
          <p className="mt-1 text-xs text-ink-soft">One per line. Suggested when filling in an order.</p>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="dos">New orders start as</label>
            <select id="dos" name="defaultOrderStatus" defaultValue={s.defaultOrderStatus} className="field">
              <option value="confirmed">Confirmed</option><option value="pending">Pending, needs confirmation</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="dls">Default reorder level for new products</label>
            <input id="dls" name="defaultLowStock" type="number" min={0} defaultValue={s.defaultLowStock} className="field" />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="ec">Expense categories</label>
          <textarea id="ec" name="expenseCategories" rows={5} defaultValue={s.expenseCategories.join("\n")} className="field sm:w-1/2" />
          <p className="mt-1 text-xs text-ink-soft">One per line.</p>
        </div>
      </section>

      <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
        <div className="col-span-full">
          <h2 className="text-lg font-semibold">Product details</h2>
          <p className="text-sm text-ink-soft">Choices shown when adding or editing a product. One per line.</p>
        </div>
        <div>
          <label className="label" htmlFor="shapes">Shapes</label>
          <textarea id="shapes" name="shapes" rows={5} defaultValue={s.shapes.join("\n")} className="field" placeholder={"Round\nSquare\nRectangle"} />
        </div>
        <div>
          <label className="label" htmlFor="fabrics">Fabrics</label>
          <textarea id="fabrics" name="fabrics" rows={5} defaultValue={s.fabrics.join("\n")} className="field" placeholder={"Cotton\nLinen\nGeorgette"} />
        </div>
        <p className="col-span-full text-xs text-ink-soft">Removing a value here doesn't change products that already use it.</p>
      </section>

      <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="col-span-full text-lg font-semibold">Shop details on invoices</h2>
        <div><label className="label" htmlFor="sn">Shop name</label><input id="sn" name="shopName" defaultValue={s.shopName} className="field" required /></div>
        <div><label className="label" htmlFor="sp">Phone</label><input id="sp" name="shopPhone" defaultValue={s.shopPhone} className="field" /></div>
        <div><label className="label" htmlFor="sf">Facebook page</label><input id="sf" name="shopFacebook" defaultValue={s.shopFacebook} className="field" placeholder="facebook.com/yourpage" /></div>
        <div><label className="label" htmlFor="sa">Address</label><input id="sa" name="shopAddress" defaultValue={s.shopAddress} className="field" /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="in">Note at the bottom of invoices</label>
          <textarea id="in" name="invoiceNote" rows={2} defaultValue={s.invoiceNote} className="field" placeholder="Return policy, thank-you message…" /></div>
      </section>

      <Submit>Save settings</Submit>
    </form>
  );
}

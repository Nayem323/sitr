"use client";
import { useState } from "react";
import { combos, variantLabel, type Addon, type ComboPrice } from "@/lib/variants";

const split = (s: string) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))];

/** Colors, fabrics, a price per combination, and paid add-ons. */
export function ConfigOptions({ colors: c0 = [], fabrics: f0 = [], fabricOptions, comboPrices = [], addons: a0 = [], admin }: {
  colors?: string[]; fabrics?: string[]; fabricOptions: string[]; comboPrices?: ComboPrice[]; addons?: Addon[]; admin: boolean;
}) {
  const [colorText, setColorText] = useState(c0.join(", "));
  const [fabrics, setFabrics] = useState<string[]>(f0);
  const [prices, setPrices] = useState<Record<string, string>>(
    Object.fromEntries(comboPrices.map((c) => [variantLabel(c.color, c.fabric), String(c.price)])),
  );
  const [addons, setAddons] = useState(a0.map((a, i) => ({ key: i, name: a.name, price: String(a.price) })));

  const colors = split(colorText);
  const allFabrics = [...fabricOptions, ...fabrics.filter((f) => !fabricOptions.includes(f))];
  const rows = combos(colors, fabrics);
  const toggle = (f: string) => setFabrics((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : [...fs, f]));

  return (
    <>
      <div className="col-span-full grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="colors">Colors</label>
          <input id="colors" name="colors" className="field" value={colorText} onChange={(e) => setColorText(e.target.value)} placeholder="Black, Maroon" />
          <p className="mt-1 text-xs text-ink-soft">Comma separated. The customer picks one.</p>
        </div>
        <fieldset>
          <legend className="label">Fabrics</legend>
          {allFabrics.length === 0 ? (
            <p className="py-2 text-sm text-ink-soft">
              No fabrics set up yet.{admin ? <> Add them in <a href="/settings" className="underline">Settings</a>.</> : " Ask an admin to add them in Settings."}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {allFabrics.map((f) => (
                <label key={f} className="cursor-pointer">
                  <input type="checkbox" name="fabrics" value={f} checked={fabrics.includes(f)} onChange={() => toggle(f)} className="peer sr-only" />
                  <span className="inline-block rounded-md border border-rule bg-sheet px-3 py-1.5 text-sm text-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-thread">{f}</span>
                </label>
              ))}
            </div>
          )}
          <p className="mt-1 text-xs text-ink-soft">The customer picks one.</p>
        </fieldset>
      </div>

      {rows.length > 0 && (
        <div className="col-span-full">
          <h3 className="font-semibold">Price for each choice</h3>
          <p className="mb-2 text-sm text-ink-soft">Leave empty to use the selling price. Stock is shared by all choices.</p>
          <table className="ledger max-w-xl">
            <thead><tr><th>Choice</th><th className="amt w-40">Price</th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const k = variantLabel(r.color, r.fabric);
                return (
                  <tr key={k}>
                    <td className="align-middle">
                      {k}
                      <input type="hidden" name="cpColor" value={r.color} />
                      <input type="hidden" name="cpFabric" value={r.fabric} />
                    </td>
                    <td>
                      <input name="cpPrice" type="number" min={0} step="0.01" className="field text-right" aria-label={`Price for ${k}`}
                        value={prices[k] ?? ""} onChange={(e) => setPrices({ ...prices, [k]: e.target.value })} placeholder="Selling price" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="col-span-full border-t border-rule pt-4">
        <h3 className="font-semibold">Add-ons</h3>
        <p className="mb-2 text-sm text-ink-soft">Extras the customer can tick, like gift wrap or embroidery. The price is added per unit.</p>
        {addons.length > 0 && (
          <table className="ledger max-w-xl">
            <thead><tr><th>Name</th><th className="amt w-40">Extra price</th><th className="w-20" /></tr></thead>
            <tbody>
              {addons.map((a, i) => (
                <tr key={a.key}>
                  <td><input name="addonName" className="field" value={a.name} aria-label={`Add-on ${i + 1} name`} placeholder="Gift wrap"
                    onChange={(e) => setAddons(addons.map((x) => (x.key === a.key ? { ...x, name: e.target.value } : x)))} /></td>
                  <td><input name="addonPrice" type="number" min={0} step="0.01" className="field text-right" value={a.price} aria-label={`Add-on ${i + 1} price`}
                    onChange={(e) => setAddons(addons.map((x) => (x.key === a.key ? { ...x, price: e.target.value } : x)))} /></td>
                  <td className="text-right align-middle"><button type="button" className="text-sm text-brand hover:underline"
                    onClick={() => setAddons(addons.filter((x) => x.key !== a.key))}>Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <button type="button" className="btn-ghost mt-3" onClick={() => setAddons([...addons, { key: Date.now(), name: "", price: "" }])}>Add add-on</button>
      </div>
    </>
  );
}

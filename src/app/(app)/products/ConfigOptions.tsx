"use client";
import { useState } from "react";
import { combos, variantLabel, type Addon, type ComboPrice } from "@/lib/variants";

const split = (s: string) => [...new Set(s.split(",").map((x) => x.trim()).filter(Boolean))];

type RowState = { price: string; available: boolean; image: string };

/** Colors, fabrics, per-combination price / availability / photo, and paid add-ons. */
export function ConfigOptions({ colors: c0 = [], fabrics: f0 = [], fabricOptions, comboPrices = [], addons: a0 = [], images = [], admin }: {
  colors?: string[]; fabrics?: string[]; fabricOptions: string[]; comboPrices?: ComboPrice[]; addons?: Addon[];
  /** Saved photo ids of this product. New uploads can be linked after saving. */
  images?: string[]; admin: boolean;
}) {
  const [colorText, setColorText] = useState(c0.join(", "));
  const [fabrics, setFabrics] = useState<string[]>(f0);
  const [rows, setRows] = useState<Record<string, RowState>>(
    Object.fromEntries(comboPrices.map((c) => [variantLabel(c.color, c.fabric), {
      price: c.price != null ? String(c.price) : "", available: c.available !== false, image: c.image ?? "",
    }])),
  );
  const [addons, setAddons] = useState(a0.map((a, i) => ({ key: i, name: a.name, price: String(a.price) })));

  const colors = split(colorText);
  const allFabrics = [...fabricOptions, ...fabrics.filter((f) => !fabricOptions.includes(f))];
  const list = combos(colors, fabrics);
  const toggle = (f: string) => setFabrics((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : [...fs, f]));
  const row = (k: string): RowState => rows[k] ?? { price: "", available: true, image: "" };
  const setRow = (k: string, patch: Partial<RowState>) => setRows((r) => ({ ...r, [k]: { ...row(k), ...patch } }));
  const offered = list.filter((c) => row(variantLabel(c.color, c.fabric)).available).length;

  return (
    <>
      <div className="col-span-full grid gap-4 sm:grid-cols-2">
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
          <p className="mt-1 text-xs text-ink-soft">The customer picks a fabric first.</p>
        </fieldset>
        <div>
          <label className="label" htmlFor="colors">Colors</label>
          <input id="colors" name="colors" className="field" value={colorText} onChange={(e) => setColorText(e.target.value)} placeholder="Black, Maroon" />
          <p className="mt-1 text-xs text-ink-soft">Comma separated. Every colour you sell in any fabric. Untick the ones a fabric doesn't come in below.</p>
        </div>
      </div>

      {list.length > 0 && (
        <div className="col-span-full">
          <h3 className="font-semibold">Each choice</h3>
          <p className="mb-2 text-sm text-ink-soft">
            Untick what you don't sell. Leave the price empty to use the selling price. Stock is shared by all choices.
            {images.length === 0 && " To link a photo to a choice, save the product with photos first."}
          </p>
          <div className="overflow-x-auto">
            <table className="ledger">
              <thead><tr><th>Choice</th><th className="w-20 text-center">Offered</th><th className="amt w-36">Price</th>{images.length > 0 && <th>Photo</th>}</tr></thead>
              <tbody>
                {list.map((c) => {
                  const k = variantLabel(c.color, c.fabric);
                  const r = row(k);
                  return (
                    <tr key={k} className={r.available ? "" : "opacity-50"}>
                      <td className="align-middle whitespace-nowrap">
                        {k}
                        <input type="hidden" name="cpColor" value={c.color} />
                        <input type="hidden" name="cpFabric" value={c.fabric} />
                        <input type="hidden" name="cpAvail" value={r.available ? "1" : "0"} />
                        <input type="hidden" name="cpImage" value={r.image} />
                      </td>
                      <td className="text-center align-middle">
                        <input type="checkbox" className="size-4 accent-brand" checked={r.available} aria-label={`Offer ${k}`}
                          onChange={(e) => setRow(k, { available: e.target.checked })} />
                      </td>
                      <td>
                        <input name="cpPrice" type="number" min={0} step="0.01" className="field text-right" aria-label={`Price for ${k}`}
                          value={r.price} onChange={(e) => setRow(k, { price: e.target.value })} placeholder="Selling price" disabled={!r.available} />
                        {!r.available && <input type="hidden" name="cpPrice" value={r.price} />}
                      </td>
                      {images.length > 0 && (
                        <td>
                          <div className="flex gap-1.5" role="radiogroup" aria-label={`Photo for ${k}`}>
                            <button type="button" role="radio" aria-checked={!r.image} onClick={() => setRow(k, { image: "" })}
                              className={`grid size-11 shrink-0 place-items-center rounded border-2 text-xs text-ink-soft ${!r.image ? "border-ink" : "border-rule"}`}>None</button>
                            {images.map((img, i) => (
                              <button key={img} type="button" role="radio" aria-checked={r.image === img} aria-label={`Photo ${i + 1}`}
                                onClick={() => setRow(k, { image: img })}
                                className={`size-11 shrink-0 overflow-hidden rounded border-2 ${r.image === img ? "border-ink" : "border-transparent opacity-60 hover:opacity-100"}`}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={`/api/images/${img}`} alt="" className="size-full object-cover" />
                              </button>
                            ))}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {offered === 0 && <p className="mt-2 text-sm text-brand">No choice is offered, so customers can't order this product.</p>}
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

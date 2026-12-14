"use client";
import { useActionState } from "react";
import { saveProduct } from "@/actions/products";
import { Notice, Submit } from "@/components/Submit";
import { ImagePicker } from "@/components/ImagePicker";
import { ConfigOptions } from "./ConfigOptions";
import type { ComboPrice } from "@/lib/variants";

export type ProductInput = {
  id?: string; name?: string; sku?: string; category?: string; brand?: string; description?: string;
  costPrice?: number; price?: number; comparePrice?: number; stock?: number; lowStockAt?: number; unit?: string;
  weightGrams?: number; sizes?: string[]; colors?: string[]; shapes?: string[]; fabrics?: string[];
  comboPrices?: ComboPrice[]; addons?: { name: string; price: number }[]; tags?: string[]; images?: string[]; active?: boolean;
};

function F({ label, name, hint, ...rest }: { label: string; name: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} className="field" {...rest} />
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

/** Tick boxes for a Settings list. Keeps values the product has even if removed from Settings. */
function Pick({ label, name, options, value = [], admin }: { label: string; name: string; options: string[]; value?: string[]; admin: boolean }) {
  const all = [...options, ...value.filter((v) => !options.includes(v))];
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      {all.length === 0 ? (
        <p className="py-2 text-sm text-ink-soft">
          No {label.toLowerCase()} set up yet.{admin ? <> Add them in <a href="/settings" className="underline">Settings</a>.</> : " Ask an admin to add them in Settings."}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {all.map((o) => (
            <label key={o} className="cursor-pointer">
              <input type="checkbox" name={name} value={o} defaultChecked={value.includes(o)} className="peer sr-only" />
              <span className="inline-block rounded-md border border-rule bg-sheet px-3 py-1.5 text-sm text-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-thread">{o}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  );
}

export function ProductForm({ p = {}, categories, shapeOptions = [], fabricOptions = [], admin = false }: {
  p?: ProductInput; categories: string[]; shapeOptions?: string[]; fabricOptions?: string[]; admin?: boolean;
}) {
  const [state, action] = useActionState(saveProduct, undefined);
  const isNew = !p.id;
  return (
    <form action={action} className="space-y-6">
      {p.id && <input type="hidden" name="id" value={p.id} />}
      <Notice state={state} />

      <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="sr-only">Basics</h2>
        <div className="sm:col-span-2"><F label="Product name" name="name" defaultValue={p.name} required /></div>
        <F label="SKU" name="sku" defaultValue={p.sku} required hint="Your own code for this item. Must be unique." />
        <div>
          <label className="label" htmlFor="category">Category</label>
          <input id="category" name="category" list="cats" className="field" defaultValue={p.category} />
          <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <F label="Brand" name="brand" defaultValue={p.brand} />
        <F label="Unit" name="unit" defaultValue={p.unit ?? "pcs"} hint="pcs, kg, set, box…" />
        <div className="sm:col-span-2">
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={4} className="field" defaultValue={p.description} />
        </div>
      </section>

      <section className="sheet grid gap-4 p-5 sm:grid-cols-3">
        <h2 className="col-span-full text-lg font-semibold">Price and stock</h2>
        <F label="Selling price" name="price" type="number" step="0.01" min="0" defaultValue={p.price} required />
        <F label="Cost price" name="costPrice" type="number" step="0.01" min="0" defaultValue={p.costPrice} hint="What you paid. Used for profit." />
        <F label="Regular price (optional)" name="comparePrice" type="number" step="0.01" min="0" defaultValue={p.comparePrice} hint="Shown crossed out in offers." />
        {isNew
          ? <F label="Opening stock" name="stock" type="number" step="1" defaultValue={0} />
          : <div><p className="label">Stock</p><p className="py-2 text-lg font-semibold">{p.stock} {p.unit}</p><p className="text-xs text-ink-soft">Change stock from the product page.</p></div>}
        <F label="Warn when stock is at or below" name="lowStockAt" type="number" min="0" defaultValue={p.lowStockAt ?? 5} />
        <F label="Weight in grams" name="weightGrams" type="number" min="0" defaultValue={p.weightGrams} hint="Helps estimate courier charge." />
      </section>

      <section className="sheet grid gap-4 p-5 sm:grid-cols-3">
        <h2 className="col-span-full text-lg font-semibold">Choices and add-ons</h2>
        <ConfigOptions productId={p.id} colors={p.colors} fabrics={p.fabrics} fabricOptions={fabricOptions} comboPrices={p.comboPrices} addons={p.addons} images={p.images} admin={admin} />
      </section>

      <section className="sheet grid gap-4 p-5 sm:grid-cols-2">
        <h2 className="col-span-full text-lg font-semibold">Details</h2>
        <Pick label="Shape" name="shapes" options={shapeOptions} value={p.shapes} admin={admin} />
        <F label="Tags" name="tags" defaultValue={p.tags?.join(", ")} placeholder="eid, cotton" hint="For searching." />
      </section>

      <section className="sheet p-5">
        <h2 className="mb-3 text-lg font-semibold">Photos</h2>
        <ImagePicker existing={p.images} />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={p.active ?? true} className="size-4 accent-brand" /> Available for new orders</label>
        <Submit>{isNew ? "Add product" : "Save product"}</Submit>
      </div>
    </form>
  );
}

// Configurable products: Color × Fabric combinations with their own price, plus paid add-ons.
// Shared by server and browser code, so no server-only imports here.

export type Addon = { name: string; price: number };
export type ComboPrice = { color: string; fabric: string; price: number };
export type Configurable = { price: number; colors: string[]; fabrics: string[]; comboPrices: ComboPrice[]; addons: Addon[] };

/** How a choice is written on orders and invoices: "Maroon / Cotton". */
export const variantLabel = (color: string, fabric: string) => [color, fabric].filter(Boolean).join(" / ");

export function combos(colors: string[], fabrics: string[]) {
  if (!colors.length && !fabrics.length) return [];
  const cs = colors.length ? colors : [""];
  const fs = fabrics.length ? fabrics : [""];
  return cs.flatMap((color) => fs.map((fabric) => ({ color, fabric })));
}

export const variantOptions = (colors: string[], fabrics: string[]) => combos(colors, fabrics).map((c) => variantLabel(c.color, c.fabric));

/** Price of one combination; falls back to the base price when none is set. */
export function comboPrice(p: Pick<Configurable, "price" | "comboPrices">, variant: string) {
  const m = p.comboPrices.find((c) => variantLabel(c.color, c.fabric) === variant);
  return m ? m.price : p.price;
}

/** Lowest and highest price a customer can pay before add-ons. */
export function priceRange(p: Configurable): [number, number] {
  const opts = variantOptions(p.colors, p.fabrics);
  if (!opts.length) return [p.price, p.price];
  const prices = opts.map((v) => comboPrice(p, v));
  return [Math.min(...prices), Math.max(...prices)];
}

export function pickedAddons(p: Pick<Configurable, "addons">, names: string[]) {
  return p.addons.filter((a) => names.includes(a.name));
}

/** Price of one unit: combination price + chosen add-ons. */
export function unitPrice(p: Configurable, variant: string, addonNames: string[]) {
  return comboPrice(p, variant) + pickedAddons(p, addonNames).reduce((s, a) => s + a.price, 0);
}

/**
 * Shape is a free choice (no price change). Customers must pick when a product has several;
 * with one, it is recorded automatically. Returns "" when the choice is invalid.
 */
export function resolveShape(shapes: string[], picked?: string | null) {
  if (shapes.length === 0) return "";
  if (shapes.length === 1) return shapes[0];
  return picked && shapes.includes(picked) ? picked : "";
}

type ChoiceLike = { variant?: string | null; shape?: string | null; addons?: ({ name?: string | null } | string)[] | null };

/** Text for lists: "Maroon / Cotton / Round + Gift wrap, Embroidery". Empty when nothing was chosen. */
export function choiceText(i: ChoiceLike) {
  const a = (i.addons ?? []).map((x) => (typeof x === "string" ? x : x.name)).filter(Boolean).join(", ");
  const base = [i.variant, i.shape].filter(Boolean).join(" / ");
  return [base, a && `+ ${a}`].filter(Boolean).join(" ");
}

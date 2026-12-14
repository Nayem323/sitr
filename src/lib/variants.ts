// Configurable products: Color × Fabric combinations with their own price, plus paid add-ons.
// Shared by server and browser code, so no server-only imports here.

export type Addon = { name: string; price: number };
/**
 * One Color × Fabric combination. A row only exists when something differs from the default:
 * its own price, its own photo, or not offered at all. Missing row = offered, selling price, no photo.
 */
export type ComboPrice = { color: string; fabric: string; price?: number; available?: boolean; image?: string };
export type Configurable = { price: number; colors: string[]; fabrics: string[]; comboPrices: ComboPrice[]; addons: Addon[] };

type RawCombo = { color?: string | null; fabric?: string | null; price?: number | null; available?: boolean | null; image?: unknown };
/** Normalise combos from a Mongo document (nulls, ObjectIds) into plain values. */
export const cleanCombos = (c?: RawCombo[] | null): ComboPrice[] =>
  (c ?? []).map((x) => ({
    color: x.color ?? "",
    fabric: x.fabric ?? "",
    ...(x.price != null && { price: x.price }),
    ...(x.available === false && { available: false }),
    ...(x.image ? { image: String(x.image) } : {}),
  }));

/** How a choice is written on orders and invoices: "Maroon / Cotton". */
export const variantLabel = (color: string, fabric: string) => [color, fabric].filter(Boolean).join(" / ");

export function combos(colors: string[], fabrics: string[]) {
  if (!colors.length && !fabrics.length) return [];
  const cs = colors.length ? colors : [""];
  const fs = fabrics.length ? fabrics : [""];
  return cs.flatMap((color) => fs.map((fabric) => ({ color, fabric })));
}

/** Every combination, offered or not (for the admin table and validation). */
export const variantOptions = (colors: string[], fabrics: string[]) => combos(colors, fabrics).map((c) => variantLabel(c.color, c.fabric));

const findCombo = (p: Pick<Configurable, "comboPrices">, color: string, fabric: string) =>
  p.comboPrices.find((c) => c.color === color && c.fabric === fabric);

export function isOffered(p: Pick<Configurable, "comboPrices">, color: string, fabric: string) {
  return findCombo(p, color, fabric)?.available !== false;
}

/** Combinations a customer can actually order. */
export function availableCombos(p: Pick<Configurable, "colors" | "fabrics" | "comboPrices">) {
  return combos(p.colors, p.fabrics).filter((c) => isOffered(p, c.color, c.fabric));
}
export const availableOptions = (p: Pick<Configurable, "colors" | "fabrics" | "comboPrices">) =>
  availableCombos(p).map((c) => variantLabel(c.color, c.fabric));

/** Photo for a combination; falls back to any photo of the same colour. */
export function comboImage(p: Pick<Configurable, "comboPrices">, color: string, fabric: string) {
  return findCombo(p, color, fabric)?.image ?? (color ? p.comboPrices.find((c) => c.color === color && c.image)?.image : undefined);
}

/** Price of one combination; falls back to the base price when none is set. */
export function comboPrice(p: Pick<Configurable, "price" | "comboPrices">, variant: string) {
  const m = p.comboPrices.find((c) => variantLabel(c.color, c.fabric) === variant);
  return m?.price ?? p.price;
}

/** Lowest and highest price a customer can pay before add-ons. */
export function priceRange(p: Configurable): [number, number] {
  const opts = availableOptions(p);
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

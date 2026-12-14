import "server-only";
import { cache } from "react";
import { isValidObjectId } from "mongoose";
import { db } from "./db";
import { Product } from "@/models/Product";

export type ShopCard = {
  id: string;
  name: string;
  price: number;
  comparePrice?: number;
  image?: string;
  category: string;
  inStock: boolean;
};

export type ShopProduct = ShopCard & {
  description: string;
  brand: string;
  unit: string;
  images: string[];
  sizes: string[];
  colors: string[];
  shapes: string[];
  fabrics: string[];
  tags: string[];
  stock: number;
  lowStockAt: number;
};

type Lean = {
  _id: unknown; name: string; price: number; comparePrice?: number | null; images?: unknown[];
  category?: string | null; stock?: number | null;
};

const CARD_FIELDS = "name price comparePrice images category stock";

export const imageUrl = (id: string) => `/api/images/${id}`;

/** Same option format the admin order form uses: "Color / Size". */
export function variantsOf(colors: string[], sizes: string[]) {
  return colors.length && sizes.length ? colors.flatMap((c) => sizes.map((s) => `${c} / ${s}`)) : [...colors, ...sizes];
}

function toCard(p: Lean): ShopCard {
  return {
    id: String(p._id),
    name: p.name,
    price: p.price,
    comparePrice: p.comparePrice && p.comparePrice > p.price ? p.comparePrice : undefined,
    image: p.images?.[0] ? String(p.images[0]) : undefined,
    category: p.category ?? "",
    inStock: (p.stock ?? 0) > 0,
  };
}

const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export async function listProducts({ q, c }: { q?: string; c?: string }) {
  await db();
  const filter: Record<string, unknown> = { active: true };
  if (c) filter.category = c;
  if (q) {
    const rx = new RegExp(escapeRx(q.slice(0, 60)), "i");
    filter.$or = [{ name: rx }, { tags: rx }, { category: rx }, { brand: rx }, { fabrics: rx }, { shapes: rx }];
  }
  // In-stock first, newest first.
  const rows = await Product.aggregate([
    { $match: filter },
    { $addFields: { _out: { $cond: [{ $gt: ["$stock", 0] }, 0, 1] } } },
    { $sort: { _out: 1, createdAt: -1 } },
    { $limit: 60 },
    { $project: { name: 1, price: 1, comparePrice: 1, images: { $slice: ["$images", 1] }, category: 1, stock: 1 } },
  ]);
  return (rows as Lean[]).map(toCard);
}

export const getCategories = cache(async () => {
  await db();
  const cats = (await Product.distinct("category", { active: true })) as string[];
  return cats.filter(Boolean).sort((a, b) => a.localeCompare(b));
});

export const getProduct = cache(async (id: string): Promise<ShopProduct | null> => {
  if (!isValidObjectId(id)) return null;
  await db();
  const p = await Product.findOne({ _id: id, active: true }).lean();
  if (!p) return null;
  return {
    ...toCard(p as unknown as Lean),
    description: p.description ?? "",
    brand: p.brand ?? "",
    unit: p.unit ?? "pcs",
    images: (p.images ?? []).map(String),
    sizes: p.sizes ?? [],
    colors: p.colors ?? [],
    shapes: p.shapes ?? [],
    fabrics: p.fabrics ?? [],
    tags: p.tags ?? [],
    stock: p.stock ?? 0,
    lowStockAt: p.lowStockAt ?? 5,
  };
});

/** Same category first, then shared tags, then newest. In-stock only. */
export async function relatedProducts(p: ShopProduct, limit = 4) {
  await db();
  const seen = new Set([p.id]);
  const out: ShopCard[] = [];
  const take = async (filter: Record<string, unknown>) => {
    if (out.length >= limit) return;
    const rows = await Product.find({ ...filter, active: true, stock: { $gt: 0 }, _id: { $nin: [...seen] } })
      .select(CARD_FIELDS).sort({ createdAt: -1 }).limit(limit - out.length).lean();
    for (const r of rows as unknown as Lean[]) {
      seen.add(String(r._id));
      out.push(toCard(r));
    }
  };
  if (p.category) await take({ category: p.category });
  if (p.tags.length) await take({ tags: { $in: p.tags } });
  await take({});
  return out;
}

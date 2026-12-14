"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Product } from "@/models/Product";
import { ImageFile } from "@/models/Image";
import { StockMove } from "@/models/StockMove";
import { type ActionState, errMsg, list, numf, str } from "@/lib/action";
import { variantLabel, variantOptions } from "@/lib/variants";

const MAX_IMG = 1.5 * 1024 * 1024;
function readComboPrices(fd: FormData) {
  const colors = fd.getAll("cpColor").map(String);
  const fabrics = fd.getAll("cpFabric").map(String);
  const prices = fd.getAll("cpPrice").map((v) => String(v).trim());
  const avail = fd.getAll("cpAvail").map(String);
  const images = fd.getAll("cpImage").map(String);
  return colors
    .map((color, i) => {
      const n = prices[i] === "" || prices[i] == null ? NaN : Number(prices[i]);
      return {
        color, fabric: fabrics[i] ?? "",
        price: Number.isFinite(n) && n >= 0 ? n : undefined,
        available: avail[i] !== "0",
        image: isValidObjectId(images[i]) ? images[i] : undefined,
      };
    })
    // Only keep rows that differ from the defaults.
    .filter((c) => c.price !== undefined || !c.available || c.image);
}
function readAddons(fd: FormData) {
  const names = fd.getAll("addonName").map((v) => String(v).trim());
  const prices = fd.getAll("addonPrice").map((v) => Number(v));
  const seen = new Set<string>();
  return names
    .map((name, i) => ({ name, price: Number.isFinite(prices[i]) && prices[i] > 0 ? prices[i] : 0 }))
    .filter((a) => a.name && !seen.has(a.name.toLowerCase()) && seen.add(a.name.toLowerCase()))
    .slice(0, 20);
}
const picks = (fd: FormData, k: string) => [...new Set(fd.getAll(k).map((v) => String(v).trim()).filter(Boolean))].slice(0, 30);
const MAX_IMAGES = 8;

export async function saveProduct(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const id = str(fd, "id");
  const name = str(fd, "name");
  const sku = str(fd, "sku");
  const price = numf(fd, "price", NaN);
  if (!name) return { error: "Enter a product name." };
  if (!sku) return { error: "Enter a SKU (a short code like TSHIRT-BLK-M)." };
  if (!Number.isFinite(price) || price < 0) return { error: "Enter a selling price." };

  const files = (fd.getAll("images") as File[]).filter((f) => f && f.size > 0);
  for (const f of files) {
    if (!f.type.startsWith("image/")) return { error: `${f.name} is not an image.` };
    if (f.size > MAX_IMG) return { error: `${f.name} is larger than 1.5 MB.` };
  }

  await db();
  const data = {
    name, sku,
    category: str(fd, "category"),
    brand: str(fd, "brand"),
    description: str(fd, "description"),
    costPrice: numf(fd, "costPrice"),
    price,
    comparePrice: str(fd, "comparePrice") ? numf(fd, "comparePrice") : undefined,
    lowStockAt: numf(fd, "lowStockAt", 5),
    unit: str(fd, "unit") || "pcs",
    weightGrams: str(fd, "weightGrams") ? numf(fd, "weightGrams") : undefined,
    // Size is no longer an option; Color × Fabric replaces it.
    sizes: [] as string[],
    colors: list(fd, "colors"),
    shapes: picks(fd, "shapes"),
    fabrics: picks(fd, "fabrics"),
    comboPrices: readComboPrices(fd),
    addons: readAddons(fd),
    tags: list(fd, "tags"),
    active: fd.get("active") === "on",
  };

  const allowed = new Set(variantOptions(data.colors, data.fabrics));
  data.comboPrices = data.comboPrices.filter((c) => allowed.has(variantLabel(c.color, c.fabric)));

  let productId = id;
  try {
    const keep = fd.getAll("keepImages").map(String);
    if (id) {
      const p = await Product.findById(id);
      if (!p) return { error: "Product not found." };
      const removed = p.images.filter((i) => !keep.includes(String(i)));
      if (keep.length + files.length > MAX_IMAGES) return { error: `Up to ${MAX_IMAGES} images per product.` };
      const added = await storeImages(files);
      const images = [...p.images.filter((i) => keep.includes(String(i))), ...added];
      // A choice can only point at one of this product's own photos.
      const ids = new Set(images.map(String));
      const comboPrices = data.comboPrices.map((c) => (c.image && !ids.has(c.image) ? { ...c, image: undefined } : c));
      p.set({ ...data, comboPrices, images });
      await p.save();
      if (removed.length) await ImageFile.deleteMany({ _id: { $in: removed } });
    } else {
      if (files.length > MAX_IMAGES) return { error: `Up to ${MAX_IMAGES} images per product.` };
      const stock = Math.trunc(numf(fd, "stock"));
      const images = await storeImages(files);
      const p = await Product.create({ ...data, comboPrices: data.comboPrices.map((c) => ({ ...c, image: undefined })), stock, images });
      productId = String(p._id);
      if (stock) await StockMove.create({ product: p._id, change: stock, after: stock, reason: "initial", by: me.id });
    }
  } catch (e) {
    return { error: errMsg(e) };
  }
  revalidatePath("/products");
  redirect(`/products/${productId}`);
}

async function storeImages(files: File[]) {
  const docs = await ImageFile.insertMany(
    await Promise.all(files.map(async (f) => ({ data: Buffer.from(await f.arrayBuffer()), contentType: f.type, size: f.size }))),
  );
  return docs.map((d) => d._id);
}

/** Restock (+) or correct (+/-) inventory with a logged reason. */
export async function adjustStock(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const change = Math.trunc(numf(fd, "change"));
  const reason = str(fd, "reason") === "restock" ? "restock" : "adjustment";
  if (!change) return { error: "Enter how many units to add or remove." };
  if (reason === "restock" && change < 0) return { error: "Restock adds units. Use 'Correction' to remove." };
  await db();
  const p = await Product.findByIdAndUpdate(str(fd, "id"), { $inc: { stock: change } }, { returnDocument: "after" });
  if (!p) return { error: "Product not found." };
  await StockMove.create({ product: p._id, change, after: p.stock, reason, note: str(fd, "note"), by: me.id });
  revalidatePath(`/products/${p._id}`);
  return { ok: `Stock is now ${p.stock}.` };
}

export async function deleteProduct(fd: FormData) {
  const me = await requireUser();
  await db();
  const { Order } = await import("@/models/Order");
  const id = str(fd, "id");
  const p = await Product.findById(id).select("active images").lean();
  if (!p) redirect("/products");

  // First delete of a product with sales history archives it, so reports stay correct.
  // Deleting it again from the archive removes it for good (admin only); orders keep their
  // own copy of the item name, SKU, price and cost.
  const used = p.active && (await Order.exists({ "items.product": id }));
  if (used) {
    await Product.findByIdAndUpdate(id, { active: false });
  } else {
    if (!p.active && me.role !== "admin") redirect(`/products/${id}?denied=1`);
    await Product.findByIdAndDelete(id);
    if (p.images?.length) await ImageFile.deleteMany({ _id: { $in: p.images } });
    await StockMove.deleteMany({ product: id });
  }
  revalidatePath("/products");
  revalidatePath("/");
  redirect(used ? "/products?view=archived" : "/products");
}

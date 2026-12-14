"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Product } from "@/models/Product";
import { ImageFile } from "@/models/Image";
import { StockMove } from "@/models/StockMove";
import { type ActionState, errMsg, list, numf, str } from "@/lib/action";

const MAX_IMG = 1.5 * 1024 * 1024;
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
    sizes: list(fd, "sizes"),
    colors: list(fd, "colors"),
    shapes: picks(fd, "shapes"),
    fabrics: picks(fd, "fabrics"),
    tags: list(fd, "tags"),
    active: fd.get("active") === "on",
  };

  let productId = id;
  try {
    const keep = fd.getAll("keepImages").map(String);
    if (id) {
      const p = await Product.findById(id);
      if (!p) return { error: "Product not found." };
      const removed = p.images.filter((i) => !keep.includes(String(i)));
      if (keep.length + files.length > MAX_IMAGES) return { error: `Up to ${MAX_IMAGES} images per product.` };
      const added = await storeImages(files);
      p.set({ ...data, images: [...p.images.filter((i) => keep.includes(String(i))), ...added] });
      await p.save();
      if (removed.length) await ImageFile.deleteMany({ _id: { $in: removed } });
    } else {
      if (files.length > MAX_IMAGES) return { error: `Up to ${MAX_IMAGES} images per product.` };
      const stock = Math.trunc(numf(fd, "stock"));
      const images = await storeImages(files);
      const p = await Product.create({ ...data, stock, images });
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

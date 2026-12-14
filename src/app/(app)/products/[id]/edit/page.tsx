import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { PageHead } from "@/components/PageHead";
import { ProductForm } from "../../ProductForm";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const p = await Product.findById(id).lean();
  if (!p) notFound();
  const categories = (await Product.distinct("category")).filter(Boolean) as string[];
  const s = await getSettings();
  return (
    <>
      <PageHead title={`Edit ${p.name}`} back={{ href: `/products/${id}`, label: p.name }} />
      <ProductForm categories={categories} shapeOptions={s.shapes} fabricOptions={s.fabrics} admin={me.role === "admin"} p={{
        id, name: p.name, sku: p.sku, category: p.category ?? "", brand: p.brand ?? "", description: p.description ?? "",
        costPrice: p.costPrice ?? 0, price: p.price, comparePrice: p.comparePrice ?? undefined, stock: p.stock ?? 0,
        lowStockAt: p.lowStockAt ?? 5, unit: p.unit ?? "pcs", weightGrams: p.weightGrams ?? undefined,
        sizes: p.sizes, colors: p.colors, shapes: p.shapes ?? [], fabrics: p.fabrics ?? [],
        comboPrices: (p.comboPrices ?? []).map((c) => ({ color: c.color ?? "", fabric: c.fabric ?? "", price: c.price ?? 0 })),
        addons: (p.addons ?? []).map((a) => ({ name: a.name ?? "", price: a.price ?? 0 })), tags: p.tags, images: p.images.map(String), active: p.active,
      }} />
    </>
  );
}

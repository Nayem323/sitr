import { notFound } from "next/navigation";
import { isValidObjectId } from "mongoose";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { PageHead } from "@/components/PageHead";
import { ProductForm } from "../../ProductForm";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  if (!isValidObjectId(id)) notFound();
  await db();
  const p = await Product.findById(id).lean();
  if (!p) notFound();
  const categories = (await Product.distinct("category")).filter(Boolean) as string[];
  return (
    <>
      <PageHead title={`Edit ${p.name}`} back={{ href: `/products/${id}`, label: p.name }} />
      <ProductForm categories={categories} p={{
        id, name: p.name, sku: p.sku, category: p.category ?? "", brand: p.brand ?? "", description: p.description ?? "",
        costPrice: p.costPrice ?? 0, price: p.price, comparePrice: p.comparePrice ?? undefined, stock: p.stock ?? 0,
        lowStockAt: p.lowStockAt ?? 5, unit: p.unit ?? "pcs", weightGrams: p.weightGrams ?? undefined,
        sizes: p.sizes, colors: p.colors, tags: p.tags, images: p.images.map(String), active: p.active,
      }} />
    </>
  );
}

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { PageHead } from "@/components/PageHead";
import { getSettings } from "@/lib/settings";
import { ProductForm } from "../ProductForm";

export const metadata = { title: "Add product" };

export default async function NewProduct() {
  const me = await requireUser();
  await db();
  const categories = (await Product.distinct("category")).filter(Boolean) as string[];
  const s = await getSettings();
  return (
    <>
      <PageHead title="Add product" back={{ href: "/products", label: "Products" }} />
      <ProductForm categories={categories} shapeOptions={s.shapes} fabricOptions={s.fabrics} admin={me.role === "admin"} p={{ lowStockAt: s.defaultLowStock }} />
    </>
  );
}

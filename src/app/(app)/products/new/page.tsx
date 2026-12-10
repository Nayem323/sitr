import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { PageHead } from "@/components/PageHead";
import { getSettings } from "@/lib/settings";
import { ProductForm } from "../ProductForm";

export const metadata = { title: "Add product" };

export default async function NewProduct() {
  await requireUser();
  await db();
  const categories = (await Product.distinct("category")).filter(Boolean) as string[];
  return (
    <>
      <PageHead title="Add product" back={{ href: "/products", label: "Products" }} />
      <ProductForm categories={categories} p={{ lowStockAt: (await getSettings()).defaultLowStock }} />
    </>
  );
}

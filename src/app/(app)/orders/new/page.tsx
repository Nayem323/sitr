import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { PageHead } from "@/components/PageHead";
import { getSettings } from "@/lib/settings";
import { OrderForm, type PickProduct } from "./OrderForm";

export const metadata = { title: "New order" };

export default async function NewOrderPage() {
  await requireUser();
  await db();
  const s = await getSettings();
  const ps = await Product.find({ active: true }).select("name sku price stock sizes colors images").sort({ name: 1 }).lean();
  const products: PickProduct[] = ps.map((p) => {
    const sizes = p.sizes ?? [];
    const colors = p.colors ?? [];
    const variants = sizes.length && colors.length ? colors.flatMap((c) => sizes.map((s) => `${c} / ${s}`)) : [...colors, ...sizes];
    return { id: String(p._id), name: p.name, sku: p.sku, price: p.price, stock: p.stock ?? 0, variants, image: p.images[0] ? String(p.images[0]) : undefined };
  });
  return (
    <>
      <PageHead title="New order" sub="Copy the details from the customer's chat." back={{ href: "/orders", label: "Orders" }} />
      <OrderForm products={products} settings={{ deliveryZones: s.deliveryZones, defaultZone: s.defaultZone, freeDeliveryOver: s.freeDeliveryOver, couriers: s.couriers, defaultOrderStatus: s.defaultOrderStatus }} />
    </>
  );
}

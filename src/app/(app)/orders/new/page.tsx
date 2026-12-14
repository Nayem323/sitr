import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Product } from "@/models/Product";
import { PageHead } from "@/components/PageHead";
import { getSettings } from "@/lib/settings";
import { OrderForm, type PickProduct } from "./OrderForm";
import { variantOptions } from "@/lib/variants";

export const metadata = { title: "New order" };

export default async function NewOrderPage() {
  await requireUser();
  await db();
  const s = await getSettings();
  const ps = await Product.find({ active: true }).select("name sku price stock colors fabrics shapes comboPrices addons images").sort({ name: 1 }).lean();
  const products: PickProduct[] = ps.map((p) => {
    const colors = p.colors ?? [];
    const fabrics = p.fabrics ?? [];
    return {
      id: String(p._id), name: p.name, sku: p.sku, price: p.price, stock: p.stock ?? 0, image: p.images[0] ? String(p.images[0]) : undefined,
      colors, fabrics, shapes: p.shapes ?? [], variants: variantOptions(colors, fabrics),
      comboPrices: (p.comboPrices ?? []).map((c) => ({ color: c.color ?? "", fabric: c.fabric ?? "", price: c.price ?? 0 })),
      addons: (p.addons ?? []).filter((a) => a.name).map((a) => ({ name: a.name!, price: a.price ?? 0 })),
    };
  });
  return (
    <>
      <PageHead title="New order" sub="Copy the details from the customer's chat." back={{ href: "/orders", label: "Orders" }} />
      <OrderForm products={products} settings={{ deliveryZones: s.deliveryZones, defaultZone: s.defaultZone, freeDeliveryOver: s.freeDeliveryOver, couriers: s.couriers, defaultOrderStatus: s.defaultOrderStatus }} />
    </>
  );
}

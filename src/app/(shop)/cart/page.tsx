import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { Checkout } from "@/components/shop/Checkout";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default async function CartPage() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <h1 className="mb-8 text-3xl font-bold tracking-tight text-ink">Your bag</h1>
      <Checkout zones={s.deliveryZones} defaultZone={s.defaultZone} freeOver={s.freeDeliveryOver} />
    </div>
  );
}

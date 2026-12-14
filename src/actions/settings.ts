"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { Setting } from "@/models/Setting";
import { type ActionState, numf, str } from "@/lib/action";

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
const uniq = (a: string[]) => [...new Map(a.map((x) => [x.toLowerCase(), x])).values()];

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const labels = fd.getAll("zoneLabel").map((x) => String(x).trim());
  const charges = fd.getAll("zoneCharge").map((x) => Number(x));
  const zones = labels
    .map((label, i) => ({ label, charge: charges[i] }))
    .filter((z) => z.label);
  if (zones.length === 0) return { error: "Add at least one delivery zone." };
  if (zones.some((z) => !Number.isFinite(z.charge) || z.charge < 0)) return { error: "Each delivery charge must be 0 or more." };
  const shopName = str(fd, "shopName");
  if (!shopName) return { error: "Enter the shop name." };
  const expenseCategories = lines(str(fd, "expenseCategories"));
  if (expenseCategories.length === 0) return { error: "Keep at least one expense category." };

  await db();
  await Setting.findByIdAndUpdate(
    "shop",
    {
      shopName,
      shopPhone: str(fd, "shopPhone"),
      shopAddress: str(fd, "shopAddress"),
      shopFacebook: str(fd, "shopFacebook"),
      invoiceNote: str(fd, "invoiceNote"),
      deliveryZones: zones,
      defaultZone: Math.min(Math.max(0, Math.trunc(numf(fd, "defaultZone"))), zones.length - 1),
      freeDeliveryOver: Math.max(0, numf(fd, "freeDeliveryOver")),
      couriers: lines(str(fd, "couriers")),
      shapes: uniq(lines(str(fd, "shapes"))),
      fabrics: uniq(lines(str(fd, "fabrics"))),
      expenseCategories,
      defaultLowStock: Math.max(0, Math.trunc(numf(fd, "defaultLowStock", 5))),
      defaultOrderStatus: str(fd, "defaultOrderStatus") === "pending" ? "pending" : "confirmed",
    },
    { upsert: true },
  );
  revalidatePath("/", "layout");
  revalidatePath("/products", "layout");
  return { ok: "Settings saved." };
}

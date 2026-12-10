import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { Nav } from "@/components/Nav";
import { NavProgress } from "@/components/NavProgress";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  await db();
  const [pending, lowStock] = await Promise.all([
    Order.countDocuments({ status: "pending" }),
    Product.countDocuments({ active: true, $expr: { $lte: ["$stock", "$lowStockAt"] } }),
  ]);
  return (
    <div className="lg:flex">
      <NavProgress />
      <Nav name={user.name} role={user.role} pending={pending} lowStock={lowStock} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

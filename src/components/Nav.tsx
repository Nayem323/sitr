"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/actions/auth";
import { Submit } from "./Submit";

const ITEMS = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/orders", label: "Orders" },
  { href: "/products", label: "Products" },
  { href: "/customers", label: "Customers" },
  { href: "/expenses", label: "Expenses" },
  { href: "/users", label: "Team", admin: true },
  { href: "/settings", label: "Settings", admin: true },
  { href: "/guide", label: "Guide" },
  { href: "/account", label: "My account" },
];

export function Nav({ name, role, pending, lowStock }: { name: string; role: string; pending: number; lowStock: number }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const badge: Record<string, number> = { "/orders": pending, "/products": lowStock };

  const links = (
    <ul className="space-y-0.5">
      {ITEMS.filter((i) => !i.admin || role === "admin").map((i) => {
        const active = path === i.href || path.startsWith(i.href + "/");
        return (
          <li key={i.href}>
            <Link href={i.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
              className={`flex items-center justify-between rounded-md px-3 py-2 text-base ${active ? "bg-white text-brand font-semibold" : "text-white/85 hover:bg-white/10"}`}>
              {i.label}
              {badge[i.href] ? (
                <span className={`min-w-6 rounded-full px-1.5 text-center text-xs font-bold ${active ? "bg-brand text-white" : "bg-thread text-brand-deep"}`}
                  title={i.href === "/orders" ? "Pending orders" : "Low on stock"}>{badge[i.href]}</span>
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/* Mobile bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-brand px-4 py-3 text-white lg:hidden">
        <Link href="/dashboard" className="text-xl font-bold">SITR</Link>
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="rounded-md border border-white/30 px-3 py-1 text-sm">
          {open ? "Close" : "Menu"}
        </button>
      </header>
      {open && <div className="bg-brand px-3 pb-4 lg:hidden">{links}</div>}

      {/* Desktop sidebar: the red cloth cover with its gold binding stitch */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-brand py-6 pl-4 pr-9 text-white lg:flex">
        <div aria-hidden className="pointer-events-none absolute inset-y-5 right-4 border-r-2 border-dashed border-thread/60" />
        <Link href="/dashboard" className="mb-8 px-3 text-2xl font-bold">SITR</Link>
        <Link href="/orders/new" className="mb-6 rounded-md bg-thread px-3 py-2 text-center text-sm font-bold text-brand-deep hover:bg-white">
          New order
        </Link>
        <nav aria-label="Main" className="flex-1">{links}</nav>
        <div className="border-t border-white/20 px-3 pt-4 text-sm">
          <p className="font-semibold">{name}</p>
          <p className="text-white/60 capitalize">{role}</p>
          <form action={logout}><Submit className="mt-2 inline-flex items-center gap-1.5 text-white/80 underline-offset-2 hover:underline" pending="Logging out…">Log out</Submit></form>
        </div>
      </aside>
    </>
  );
}

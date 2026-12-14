import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHead } from "@/components/PageHead";

export const metadata = { title: "Guide" };

type Section = { id: string; title: string; admin?: boolean; body: React.ReactNode };

function Steps({ items }: { items: React.ReactNode[] }) {
  return <ol className="list-decimal space-y-1.5 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ol>;
}
function Tips({ items }: { items: React.ReactNode[] }) {
  return <ul className="list-disc space-y-1.5 pl-5">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}
function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md border-l-4 border-thread bg-thread/10 px-4 py-2 text-sm">{children}</p>;
}
const L = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <Link href={href} className="font-semibold text-brand underline-offset-2 hover:underline">{children}</Link>
);

const SECTIONS: Section[] = [
  {
    id: "start",
    title: "Getting started",
    body: (
      <>
        <p>SITR is the back office for orders that come in through Facebook, Messenger, WhatsApp and other chats. Every order you take in chat should be entered here so stock, money and reports stay correct.</p>
        <Tips items={[
          <>Log in with your email <em>or</em> phone number and password. After 5 wrong tries the account locks for 15 minutes.</>,
          <>Sessions last 7 days. If an admin changes your password or role you are signed out everywhere.</>,
          <>Change your own password from <L href="/account">My account</L>.</>,
          <>Badges in the menu: the number beside <strong>Orders</strong> is pending orders, beside <strong>Products</strong> is items low on stock.</>,
        ]} />
      </>
    ),
  },
  {
    id: "daily",
    title: "Daily routine",
    body: (
      <Steps items={[
        <>Open <L href="/dashboard">Dashboard</L>: check orders to confirm, low stock and money still with couriers.</>,
        <>Enter every new chat order with <L href="/orders/new">New order</L>.</>,
        <>Call or message pending customers, then mark orders <strong>confirmed</strong>.</>,
        <>Pack, print invoices, mark <strong>packed</strong>, hand to courier, mark <strong>shipped</strong> with tracking number.</>,
        <>When courier pays out, mark orders <strong>delivered</strong> and collect payment.</>,
        <>Log the day&apos;s spending (ads, packaging, courier) in <L href="/expenses">Expenses</L>.</>,
      ]} />
    ),
  },
  {
    id: "orders",
    title: "Taking an order",
    body: (
      <>
        <Steps items={[
          <>Go to <L href="/orders/new">New order</L>. Type the customer&apos;s phone first: a returning customer&apos;s name and address fill in automatically.</>,
          <>Pick the source (Facebook, WhatsApp…) and paste the chat link so anyone can open the conversation later.</>,
          <>Search products, choose colour / fabric and any add-ons, set quantity. The price fills in from the product and stays editable for special deals.</>,
          <>Choose delivery zone (charge fills from Settings), add discount if any.</>,
          <>If the customer paid an advance by bKash / Nagad / etc., enter amount, method and transaction ID.</>,
          <>Choose courier, add a note, save.</>,
        ]} />
        <Note>Stock is deducted the moment the order is saved. If stock is not enough you get an error. For a pre-order tick <strong>Allow selling below zero stock (pre-order)</strong>.</Note>
      </>
    ),
  },
  {
    id: "workflow",
    title: "Order statuses and payment",
    body: (
      <>
        <p className="font-semibold">pending → confirmed → packed → shipped → delivered</p>
        <Tips items={[
          <><strong>Cancelled</strong> or <strong>returned</strong>: stock goes back automatically and the order leaves sales reports. Moving it back to an active status deducts stock again.</>,
          <>Every status change is saved in history with who did it and when. Add a note when useful (e.g. reason for cancel).</>,
          <>When marking <strong>delivered</strong>, tick <strong>Cash collected, mark as fully paid</strong> for cash on delivery.</>,
          <>Edit payment any time on the order page: paid amount sets status to <strong>unpaid</strong>, <strong>partial</strong> or <strong>paid</strong>.</>,
          <>Update courier, tracking number, address and chat link in delivery details.</>,
          <>Print invoice from the order page. Shop details on it come from Settings.</>,
          <>On the <L href="/orders">Orders</L> list, filter then click <strong>Download CSV</strong> to get a file of exactly what you see.</>,
        ]} />
      </>
    ),
  },
  {
    id: "products",
    title: "Products and stock",
    body: (
      <Tips items={[
        <>Add products from <L href="/products/new">Products → New</L>: name, SKU, prices, stock, reorder level, colours, fabrics (from <L href="/settings">Settings</L>), a price for each colour and fabric, paid add-ons and up to 8 photos.</>,
        <><strong>Reorder level</strong>: when stock falls to this number the product shows as low stock.</>,
        <>Use <strong>Restock</strong> on a product page when new units arrive. Use <strong>Correction</strong> to fix counts (damaged, lost, miscount). Both are logged in stock history.</>,
        <>Never edit stock by creating fake orders. Use restock / correction so history stays clear.</>,
        <>Deleting a product that has sales archives it instead, so old reports stay correct.</>,
      ]} />
    ),
  },
  {
    id: "customers",
    title: "Customers",
    body: (
      <Tips items={[
        <>Customers are created automatically from orders, matched by phone number. Always enter the phone correctly.</>,
        <>A customer page shows lifetime orders, spend, dues and cancel / return count. Check it before confirming a risky COD order.</>,
        <>Add private notes (e.g. &quot;asks for exchange often&quot;). Customers never see them.</>,
      ]} />
    ),
  },
  {
    id: "expenses",
    title: "Expenses",
    body: (
      <Tips items={[
        <>Record ad spend, courier fees, packaging, salary and other costs in <L href="/expenses">Expenses</L> with date and category.</>,
        <>Expenses are subtracted from gross profit to give net profit on the dashboard.</>,
        <>Only admins can delete an expense. Ask an admin if you made a mistake.</>,
      ]} />
    ),
  },
  {
    id: "dashboard",
    title: "Reading the dashboard",
    body: (
      <Tips items={[
        <><strong>Sales</strong> = product totals after discount, without delivery charge (that goes to the courier).</>,
        <><strong>Gross profit</strong> = sales − cost of goods (cost captured when the order was made). <strong>Net profit</strong> = gross profit − expenses. Admins only.</>,
        <>Cancelled and returned orders never count as sales.</>,
        <>Switch daily / weekly / monthly charts; compare with the previous period.</>,
        <><strong>With couriers</strong> = shipped, not yet paid. <strong>Delivered but unpaid</strong> = follow up for money.</>,
      ]} />
    ),
  },
  {
    id: "roles",
    title: "Who can do what",
    body: (
      <div className="overflow-x-auto">
        <table className="ledger">
          <thead><tr><th>Task</th><th>Staff</th><th>Admin</th></tr></thead>
          <tbody>
            {[
              ["Create and update orders, payments, delivery", "✓", "✓"],
              ["Products, stock, customers, add expenses", "✓", "✓"],
              ["See cost price, margin, profit", "", "✓"],
              ["Delete orders or expenses", "", "✓"],
              ["Manage team, Settings", "", "✓"],
            ].map(([t, s, a]) => <tr key={t}><td>{t}</td><td>{s}</td><td>{a}</td></tr>)}
          </tbody>
        </table>
      </div>
    ),
  },
  {
    id: "team",
    title: "Admin: managing the team",
    admin: true,
    body: (
      <Tips items={[
        <>Add staff or admins in <L href="/users">Team</L>. Give <strong>staff</strong> role unless the person must see profit or change settings.</>,
        <>When someone leaves, <strong>deactivate</strong> them instead of sharing passwords. They are signed out immediately.</>,
        <>Set a new password for anyone who forgets theirs; this signs them out everywhere.</>,
      ]} />
    ),
  },
  {
    id: "settings",
    title: "Admin: settings",
    admin: true,
    body: (
      <Tips items={[
        <><strong>Delivery zones</strong>: name and charge for each zone (e.g. Inside Dhaka / Outside Dhaka). Choose one as default.</>,
        <><strong>Free delivery</strong>: product total at which delivery becomes free. Leave empty for never.</>,
        <><strong>Couriers</strong> and <strong>expense categories</strong>: one per line; they appear in dropdowns.</>,
        <><strong>New orders start as</strong>: default status for new orders. <strong>Default reorder level</strong> for new products.</>,
        <><strong>Shop details</strong>: name, phone, page, address and invoice footer note printed on every invoice.</>,
        <>Deleting an order puts its stock back and removes it from reports permanently. Prefer <strong>cancelled</strong> so history remains.</>,
      ]} />
    ),
  },
  {
    id: "faq",
    title: "Common questions",
    body: (
      <dl className="space-y-3">
        {[
          ["Customer changed items after ordering?", "Cancel the old order (stock returns) and create a new one."],
          ["Stock count on shelf differs from system?", "Open the product and use Correction with a note."],
          ["Customer paid part in advance?", "Enter the advance on the order. Status shows partial; the rest is the due."],
          ["Parcel came back?", "Mark the order returned. Stock goes back and sales are corrected."],
          ["Can't see a menu item?", "Team and Settings are for admins only."],
        ].map(([q, a]) => <div key={q}><dt className="font-semibold">{q}</dt><dd className="text-ink-soft">{a}</dd></div>)}
      </dl>
    ),
  },
];

export default async function GuidePage() {
  const me = await requireUser();
  const sections = SECTIONS.filter((s) => !s.admin || me.role === "admin");
  return (
    <>
      <PageHead title="Guide" sub="How to run the shop in SITR, step by step." />
      <div className="lg:grid lg:grid-cols-[14rem_1fr] lg:gap-8">
        <nav aria-label="Guide contents" className="mb-6 lg:sticky lg:top-6 lg:mb-0 lg:self-start">
          <ul className="sheet space-y-0.5 p-3 text-sm">
            {sections.map((s) => (
              <li key={s.id}><a href={`#${s.id}`} className="block rounded px-2 py-1 text-ink-soft hover:bg-paper hover:text-ink">{s.title}</a></li>
            ))}
          </ul>
        </nav>
        <div className="space-y-6">
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="sheet scroll-mt-6 space-y-3 p-6 leading-relaxed">
              <h2 className="text-xl font-semibold">{s.title}</h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

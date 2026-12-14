# SITR: back office for a Facebook page shop

Admin ERP for a small e-commerce business that takes orders through Facebook / Messenger chat.
Next.js 16 (App Router, server actions), MongoDB (Mongoose 9), Tailwind CSS 4, Recharts, Zod, jose.
Runs on Vercel's free (Hobby) plan with a free MongoDB Atlas M0 cluster. No other paid services.

## Features

- **Storefront** (public, at `/`): product list with categories and search, product page with photos, colour + fabric choice with its own price, paid add-ons, related products and delivery charges, bag + checkout on one page. Cash on delivery only. Orders arrive in the back office as `pending` with source *Website*; prices and stock are re-checked on the server and stock is deducted.
- **Login** with email *or* phone + password. httpOnly JWT cookie, 7-day sessions, lockout after 5 wrong tries (15 min).
- **First-run setup**: with an empty database, `/setup` creates the first admin. It disappears after that.
- **Team** (admin only): add staff or admins, edit details, deactivate, set a new password. Changing a password or role signs that person out everywhere.
- **Roles**: `admin` sees everything including cost, profit and team. `staff` handles orders, products, customers and expenses.
- **Configurable products**: colours × fabrics, each combination with its own price (blank = selling price), one shared stock. Per-product add-ons with extra price, stored on the order line.
- **Products**: name, SKU, category, brand, description, cost / selling / regular price, stock, reorder level, unit, weight, sizes, colors, tags, up to 8 photos (resized in the browser, stored in MongoDB), archive instead of delete when a product has sales.
- **Stock**: auto-deducted on order, put back on cancel/return, restock and correction with a full history per product.
- **Orders from chat**: phone lookup fills returning customers, product search with colour/fabric choices and add-ons (price fills in, stays editable), discount, delivery presets, advance payment (bKash/Nagad/etc. with transaction ID), courier, chat link, pre-order (sell below zero).
- **Order workflow**: pending → confirmed → packed → shipped → delivered (or cancelled / returned), status history with who did it, payment tracking with dues, printable invoice, CSV export of any filtered list.
- **Customers**: created automatically from orders, lifetime orders/spend, dues, cancel/return count, private notes.
- **Settings** (admin only): delivery zones and charges (with a default and an optional free-delivery threshold), couriers, expense categories, default order status, default reorder level, and the shop name, phone, page, address and footer note printed on invoices.
- **Expenses**: ad spend, courier, packaging, salary… by month and category; subtracted for net profit.
- **Dashboard**: sales, orders, average order, gross profit, expenses and net profit vs the previous period; daily (30 days), weekly (12 weeks) and monthly (12 months) chart; sales by product, by category and by channel; money with couriers, delivered-but-unpaid, low stock, orders to confirm.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in MONGODB_URI and AUTH_SECRET
npm run dev                  # open http://localhost:3000 → /setup
```

## Deploy free on Vercel

1. **MongoDB Atlas**: create a free M0 cluster → Database Access: add a user → Network Access: allow `0.0.0.0/0` (Vercel has no fixed IPs) → copy the connection string, add a database name, e.g. `.../sitr?retryWrites=true&w=majority`.
2. Push this folder to a GitHub repo.
3. In Vercel: **Add New → Project →** import the repo. Framework is detected as Next.js.
4. Add environment variables (Settings → Environment Variables):
   | Name | Value |
   |---|---|
   | `MONGODB_URI` | your Atlas string |
   | `AUTH_SECRET` | output of `openssl rand -base64 48` |
   | `REPORT_TZ` | `Asia/Dhaka` (or your zone) |
   | `REPORT_WEEK_START` | `sat` (or `mon`, `sun`…) |
   | `NEXT_PUBLIC_CURRENCY` | `৳` |
5. Deploy, open the site, create the admin on `/setup`, then fill in **Settings**.

## Notes and limits

- Photos are stored in MongoDB to avoid a paid storage service. They are resized to ≤1400px JPEG before upload (~150–300 KB each). Atlas M0 has 512 MB, enough for a few thousand photos. To move to Cloudinary or Vercel Blob later, only `storeImages()` in `src/actions/products.ts` and `src/app/api/images/[id]/route.ts` change.
- "Sales" excludes the delivery charge (it goes to the courier). Gross profit = sales − cost of goods (cost price captured at order time). Net profit = gross profit − expenses.
- Cancelled and returned orders are left out of sales and their stock is restored.

## Layout

```
src/
  proxy.ts              route guard (Next 16 "middleware")
  actions/              server actions: auth, users, products, orders, misc
  models/               Mongoose schemas
  lib/                  db, session/auth, analytics aggregations, formatting
  app/(shop)/           public storefront: /, /p/[id], /cart, /thanks/[id]
  app/(app)/            signed-in pages: dashboard, orders, products, customers, expenses, users, settings, account
  app/login, app/setup  auth pages
  app/invoice/[id]      printable invoice
  app/api/              image serving, CSV export
```

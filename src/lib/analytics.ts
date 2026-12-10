import "server-only";
import { Order } from "@/models/Order";
import { Expense } from "@/models/Expense";
import { VOID_STATUSES } from "./constants";
import { TZ } from "./format";
import { dayStart } from "./orderFilter";

const WEEK_START = (process.env.REPORT_WEEK_START || "sat").toLowerCase().slice(0, 3);
const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** Today's date (YYYY-MM-DD) in the report timezone. */
export const localToday = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });

function addDays(ymd: string, n: number) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export type Range = "7d" | "30d" | "month" | "lastmonth" | "year";
export const RANGES: { key: Range; label: string }[] = [
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "month", label: "This month" },
  { key: "lastmonth", label: "Last month" },
  { key: "year", label: "This year" },
];

/** Returns [start, end) for the range plus the equally long period before it. */
export function rangeBounds(r: Range) {
  const today = localToday();
  let from: string, to: string;
  switch (r) {
    case "30d": from = addDays(today, -29); to = addDays(today, 1); break;
    case "month": from = today.slice(0, 8) + "01"; to = addDays(today, 1); break;
    case "lastmonth": {
      to = today.slice(0, 8) + "01";
      const d = new Date(`${to}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - 1);
      from = d.toISOString().slice(0, 10); break;
    }
    case "year": from = today.slice(0, 4) + "-01-01"; to = addDays(today, 1); break;
    default: from = addDays(today, -6); to = addDays(today, 1);
  }
  const start = dayStart(from), end = dayStart(to);
  const len = end.getTime() - start.getTime();
  return { start, end, prevStart: new Date(start.getTime() - len), prevEnd: start };
}

const live = { status: { $nin: VOID_STATUSES } };
// "Sales" excludes the delivery charge, which is passed on to the courier.
const salesExpr = { $subtract: ["$total", "$deliveryCharge"] };

export async function summary(start: Date, end: Date) {
  const [o] = await Order.aggregate([
    { $match: { createdAt: { $gte: start, $lt: end } } },
    {
      $facet: {
        live: [
          { $match: live },
          {
            $group: {
              _id: null, orders: { $sum: 1 }, sales: { $sum: salesExpr }, billed: { $sum: "$total" }, collected: { $sum: "$paidAmount" },
              discount: { $sum: "$discount" },
              cogs: { $sum: { $reduce: { input: "$items", initialValue: 0, in: { $add: ["$$value", { $multiply: ["$$this.qty", "$$this.cost"] }] } } } },
              units: { $sum: { $sum: "$items.qty" } },
              customers: { $addToSet: "$customer" },
            },
          },
        ],
        voided: [{ $match: { status: { $in: VOID_STATUSES } } }, { $count: "n" }],
      },
    },
  ]);
  const l = o.live[0] ?? { orders: 0, sales: 0, billed: 0, collected: 0, discount: 0, cogs: 0, units: 0, customers: [] };
  const [e] = await Expense.aggregate([{ $match: { date: { $gte: start, $lt: end } } }, { $group: { _id: null, total: { $sum: "$amount" } } }]);
  const expenses = e?.total ?? 0;
  const voided = o.voided[0]?.n ?? 0;
  const grossProfit = l.sales - l.cogs;
  return {
    orders: l.orders as number, sales: l.sales as number, units: l.units as number, cogs: l.cogs as number, discount: l.discount as number,
    aov: l.orders ? l.sales / l.orders : 0, grossProfit, expenses, netProfit: grossProfit - expenses,
    customers: (l.customers as unknown[]).length, voided, voidRate: l.orders + voided ? voided / (l.orders + voided) : 0,
  };
}

export type Point = { key: string; label: string; sales: number; profit: number; orders: number };

/** Sales trend in daily / weekly / monthly buckets, with empty buckets filled in. */
export async function trend(unit: "day" | "week" | "month", count: number): Promise<Point[]> {
  const today = localToday();
  const keys: string[] = [];
  if (unit === "day") for (let i = count - 1; i >= 0; i--) keys.push(addDays(today, -i));
  else if (unit === "week") {
    const dow = new Date(`${today}T00:00:00Z`).getUTCDay();
    const back = (dow - WEEKDAYS.indexOf(WEEK_START) + 7) % 7;
    const thisWeek = addDays(today, -back);
    for (let i = count - 1; i >= 0; i--) keys.push(addDays(thisWeek, -7 * i));
  } else {
    const [y, m] = today.split("-").map(Number);
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(Date.UTC(y, m - 1 - i, 1));
      keys.push(d.toISOString().slice(0, 7));
    }
  }
  const start = dayStart(unit === "month" ? `${keys[0]}-01` : keys[0]);
  const fmt = unit === "month" ? "%Y-%m" : "%Y-%m-%d";
  const bucket = unit === "week"
    ? { $dateToString: { format: fmt, timezone: TZ, date: { $dateTrunc: { date: "$createdAt", unit: "week", timezone: TZ, startOfWeek: WEEK_START } } } }
    : { $dateToString: { format: fmt, timezone: TZ, date: "$createdAt" } };

  const rows = await Order.aggregate<{ _id: string; sales: number; cogs: number; orders: number }>([
    { $match: { createdAt: { $gte: start }, ...live } },
    {
      $group: {
        _id: bucket, sales: { $sum: salesExpr }, orders: { $sum: 1 },
        cogs: { $sum: { $reduce: { input: "$items", initialValue: 0, in: { $add: ["$$value", { $multiply: ["$$this.qty", "$$this.cost"] }] } } } },
      },
    },
  ]);
  const map = new Map(rows.map((r) => [r._id, r]));
  return keys.map((k) => {
    const r = map.get(k);
    const d = new Date(`${unit === "month" ? k + "-01" : k}T00:00:00Z`);
    const label = unit === "month"
      ? d.toLocaleDateString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" })
      : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    return { key: k, label, sales: r?.sales ?? 0, profit: (r?.sales ?? 0) - (r?.cogs ?? 0), orders: r?.orders ?? 0 };
  });
}

export async function productSales(start: Date, end: Date, limit = 10) {
  return Order.aggregate<{ _id: string; name: string; sku: string; units: number; revenue: number; profit: number }>([
    { $match: { createdAt: { $gte: start, $lt: end }, ...live } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product", name: { $last: "$items.name" }, sku: { $last: "$items.sku" }, units: { $sum: "$items.qty" },
        revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } },
        cost: { $sum: { $multiply: ["$items.qty", "$items.cost"] } },
      },
    },
    { $addFields: { profit: { $subtract: ["$revenue", "$cost"] } } },
    { $sort: { revenue: -1 } },
    { $limit: limit },
  ]);
}

export async function categorySales(start: Date, end: Date) {
  return Order.aggregate<{ _id: string; revenue: number; units: number }>([
    { $match: { createdAt: { $gte: start, $lt: end }, ...live } },
    { $unwind: "$items" },
    { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "p", pipeline: [{ $project: { category: 1 } }] } },
    { $group: { _id: { $ifNull: [{ $first: "$p.category" }, ""] }, revenue: { $sum: { $multiply: ["$items.qty", "$items.price"] } }, units: { $sum: "$items.qty" } } },
    { $sort: { revenue: -1 } },
  ]);
}

export async function breakdown(start: Date, end: Date, field: "source" | "status" | "paymentMethod") {
  return Order.aggregate<{ _id: string; n: number; sales: number }>([
    { $match: { createdAt: { $gte: start, $lt: end }, ...(field === "status" ? {} : live) } },
    { $group: { _id: `$${field}`, n: { $sum: 1 }, sales: { $sum: salesExpr } } },
    { $sort: { n: -1 } },
  ]);
}

/** Money still to collect on live orders, grouped by how it will arrive. */
export async function outstanding() {
  const [r] = await Order.aggregate([
    { $match: { ...live, paymentStatus: { $ne: "paid" } } },
    { $group: { _id: null, due: { $sum: { $subtract: ["$total", "$paidAmount"] } }, inTransit: { $sum: { $cond: [{ $eq: ["$status", "shipped"] }, { $subtract: ["$total", "$paidAmount"] }, 0] } }, deliveredUnpaid: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, { $subtract: ["$total", "$paidAmount"] }, 0] } } } },
  ]);
  return { due: r?.due ?? 0, inTransit: r?.inTransit ?? 0, deliveredUnpaid: r?.deliveredUnpaid ?? 0 };
}

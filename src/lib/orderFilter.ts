import { ORDER_STATUSES } from "./constants";
import { TZ } from "./format";

export type OrderQuery = { q?: string; status?: string; source?: string; pay?: string; from?: string; to?: string };

/** Milliseconds the timezone is ahead of UTC at a given instant. */
function tzOffset(at: number) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(new Date(at)).map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(at / 1000) * 1000;
}

/** Start of a YYYY-MM-DD day in the report timezone, as a UTC Date. */
export function dayStart(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d);
  return new Date(guess - tzOffset(guess - tzOffset(guess)));
}

export function buildOrderFilter(sp: OrderQuery) {
  const f: Record<string, unknown> = {};
  if (sp.status && (ORDER_STATUSES as readonly string[]).includes(sp.status)) f.status = sp.status;
  if (sp.source) f.source = sp.source;
  if (sp.pay === "due") f.paymentStatus = { $ne: "paid" };
  else if (sp.pay) f.paymentStatus = sp.pay;
  if (sp.q) {
    const rx = new RegExp(sp.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    f.$or = [{ number: rx }, { customerName: rx }, { customerPhone: rx }, { trackingNumber: rx }];
  }
  const created: Record<string, Date> = {};
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) created.$gte = dayStart(sp.from);
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) created.$lt = new Date(dayStart(sp.to).getTime() + 86400000);
  if (Object.keys(created).length) f.createdAt = created;
  return f;
}

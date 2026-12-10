export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "৳";

export function money(n: number | undefined | null) {
  const v = Math.round((n ?? 0) * 100) / 100;
  return `${CURRENCY}${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

export function num(n: number | undefined | null) {
  return (n ?? 0).toLocaleString("en-IN");
}

export const TZ = process.env.REPORT_TZ || "Asia/Dhaka";

export function date(d: Date | string, withTime = false) {
  return new Date(d).toLocaleString("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function normalizePhone(p: string) {
  return p.replace(/[^\d+]/g, "");
}

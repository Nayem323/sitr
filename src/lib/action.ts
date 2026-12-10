export type ActionState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

export function str(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}
export function numf(fd: FormData, k: string, fallback = 0) {
  const v = str(fd, k);
  if (v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}
export function list(fd: FormData, k: string) {
  return str(fd, k).split(",").map((s) => s.trim()).filter(Boolean);
}
export function errMsg(e: unknown) {
  if (e && typeof e === "object" && "code" in e && (e as { code: number }).code === 11000) {
    const key = Object.keys((e as { keyValue?: object }).keyValue ?? {})[0] ?? "value";
    return `That ${key} is already in use.`;
  }
  return e instanceof Error ? e.message : "Something went wrong.";
}

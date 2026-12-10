import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import { User } from "@/models/User";
import { COOKIE, MAX_AGE, signSession, verifySession } from "./session";

export type CurrentUser = { id: string; name: string; role: "admin" | "staff"; email?: string; phone?: string };

export async function startSession(u: { _id: unknown; role: "admin" | "staff"; tokenVersion: number }) {
  const token = await signSession({ uid: String(u._id), role: u.role, tv: u.tokenVersion });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Verifies the cookie AND the DB (so deactivation / password reset kicks the user out). */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const s = await verifySession((await cookies()).get(COOKIE)?.value);
  if (!s) return null;
  await db();
  const u = await User.findById(s.uid).lean();
  if (!u || !u.active || u.tokenVersion !== s.tv) return null;
  return { id: String(u._id), name: u.name, role: u.role, email: u.email ?? undefined, phone: u.phone ?? undefined };
});

export async function requireUser() {
  const u = await getUser();
  if (!u) redirect("/login");
  return u;
}

export async function requireAdmin() {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/dashboard?denied=1");
  return u;
}

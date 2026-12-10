"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { User } from "@/models/User";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { type ActionState, str } from "@/lib/action";

const MAX_FAILS = 5;
const LOCK_MIN = 15;

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "identifier");
  const password = str(fd, "password");
  if (!id || !password) return { error: "Enter your email or phone and password.", fields: { identifier: id } };

  await db();
  const query = id.includes("@") ? { email: id.toLowerCase() } : { phone: normalizePhone(id) };
  const user = await User.findOne(query);
  const fail = { error: "Email/phone or password is incorrect.", fields: { identifier: id } };
  if (!user) {
    await bcrypt.compare(password, "$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv"); // even out timing
    return fail;
  }
  if (!user.active) return { error: "This account is deactivated. Ask an admin to turn it back on.", fields: { identifier: id } };
  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
    return { error: `Too many wrong attempts. Try again in ${mins} min.`, fields: { identifier: id } };
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    user.failedLogins = (user.failedLogins ?? 0) + 1;
    if (user.failedLogins >= MAX_FAILS) {
      user.lockedUntil = new Date(Date.now() + LOCK_MIN * 60000);
      user.failedLogins = 0;
    }
    await user.save();
    return fail;
  }
  user.failedLogins = 0;
  user.lockedUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();
  await startSession(user);

  const next = str(fd, "next");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
}

export async function logout() {
  await endSession();
  redirect("/login");
}

const SetupSchema = z.object({
  name: z.string().min(2, "Name is too short"),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  phone: z.string().optional(),
  password: z.string().min(8, "Password needs at least 8 characters"),
});

/** One-time: creates the first admin when the database has no users. */
export async function setupAdmin(_: ActionState, fd: FormData): Promise<ActionState> {
  await db();
  if ((await User.estimatedDocumentCount()) > 0) redirect("/login");
  const p = SetupSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const phone = p.data.phone ? normalizePhone(p.data.phone) : undefined;
  if (!p.data.email && !phone) return { error: "Add an email or a phone number to log in with." };
  const user = await User.create({
    name: p.data.name,
    email: p.data.email || undefined,
    phone: phone || undefined,
    passwordHash: await bcrypt.hash(p.data.password, 10),
    role: "admin",
  });
  await startSession(user);
  redirect("/dashboard");
}

export async function changeOwnPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const current = str(fd, "current");
  const next = str(fd, "password");
  if (next.length < 8) return { error: "New password needs at least 8 characters." };
  if (next !== str(fd, "confirm")) return { error: "The two new passwords don't match." };
  await db();
  const user = await User.findById(me.id);
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Current password is incorrect." };
  user.passwordHash = await bcrypt.hash(next, 10);
  user.tokenVersion += 1; // sign out other devices
  await user.save();
  await startSession(user);
  return { ok: "Password changed. Other devices were signed out." };
}

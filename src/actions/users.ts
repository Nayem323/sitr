"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { User } from "@/models/User";
import { normalizePhone } from "@/lib/format";
import { type ActionState, errMsg, str } from "@/lib/action";

export async function createUser(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd, "name");
  const email = str(fd, "email").toLowerCase();
  const phone = normalizePhone(str(fd, "phone"));
  const password = str(fd, "password");
  const role = str(fd, "role") === "admin" ? "admin" : "staff";
  if (name.length < 2) return { error: "Enter the person's name." };
  if (!email && !phone) return { error: "Add an email or phone number they will log in with." };
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "That email doesn't look right." };
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  try {
    await db();
    await User.create({ name, email: email || undefined, phone: phone || undefined, role, passwordHash: await bcrypt.hash(password, 10) });
  } catch (e) {
    return { error: errMsg(e) };
  }
  revalidatePath("/users");
  return { ok: `${name} added. Share their login and password with them.` };
}

export async function updateUser(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const id = str(fd, "id");
  await db();
  const user = await User.findById(id);
  if (!user) return { error: "User not found." };
  const role = str(fd, "role") === "admin" ? "admin" : "staff";
  const active = fd.get("active") === "on";
  if (id === me.id && (role !== "admin" || !active)) return { error: "You can't remove your own admin access or deactivate yourself." };
  if (user.role === "admin" && (role !== "admin" || !active)) {
    const admins = await User.countDocuments({ role: "admin", active: true, _id: { $ne: id } });
    if (admins === 0) return { error: "Keep at least one active admin." };
  }
  user.name = str(fd, "name") || user.name;
  user.email = str(fd, "email").toLowerCase() || undefined;
  user.phone = normalizePhone(str(fd, "phone")) || undefined;
  if (!user.email && !user.phone) return { error: "Keep an email or phone so they can log in." };
  if (user.role !== role || user.active !== active) user.tokenVersion += 1;
  user.role = role;
  user.active = active;
  try {
    await user.save();
  } catch (e) {
    return { error: errMsg(e) };
  }
  revalidatePath("/users");
  return { ok: "Saved." };
}

export async function resetPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const password = str(fd, "password");
  if (password.length < 8) return { error: "Password needs at least 8 characters." };
  await db();
  const user = await User.findById(str(fd, "id"));
  if (!user) return { error: "User not found." };
  user.passwordHash = await bcrypt.hash(password, 10);
  user.tokenVersion += 1;
  user.failedLogins = 0;
  user.lockedUntil = undefined;
  await user.save();
  return { ok: `Password updated. ${user.name} was signed out everywhere.` };
}

"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/auth";
import { Customer } from "@/models/Customer";
import { Expense } from "@/models/Expense";
import { type ActionState, errMsg, numf, str } from "@/lib/action";
import { dayStart } from "@/lib/orderFilter";

export async function updateCustomer(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  await db();
  const id = str(fd, "id");
  const name = str(fd, "name");
  if (!name) return { error: "Name can't be empty." };
  await Customer.findByIdAndUpdate(id, { name, facebook: str(fd, "facebook"), address: str(fd, "address"), area: str(fd, "area"), notes: str(fd, "notes") });
  revalidatePath(`/customers/${id}`);
  return { ok: "Customer saved." };
}

export async function addExpense(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const amount = numf(fd, "amount");
  const day = str(fd, "date");
  if (amount <= 0) return { error: "Enter an amount above zero." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { error: "Pick a date." };
  try {
    await db();
    // Store at local noon so it never slips into the previous/next day across timezones.
    await Expense.create({ date: new Date(dayStart(day).getTime() + 12 * 3600000), category: str(fd, "category") || "Other", amount, note: str(fd, "note"), createdBy: me.id });
  } catch (e) {
    return { error: errMsg(e) };
  }
  revalidatePath("/expenses");
  return { ok: "Expense added." };
}

export async function deleteExpense(fd: FormData) {
  await requireAdmin();
  await db();
  await Expense.findByIdAndDelete(str(fd, "id"));
  revalidatePath("/expenses");
}

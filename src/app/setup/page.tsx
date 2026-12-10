import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { User } from "@/models/User";
import { AuthShell } from "@/components/AuthShell";
import { SetupForm } from "./SetupForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Set up" };

export default async function SetupPage() {
  await db();
  if ((await User.estimatedDocumentCount()) > 0) redirect("/login");
  return (
    <AuthShell title="Set up your shop" intro="Create the admin account. You can add staff after this. Fill in an email, a phone number, or both.">
      <SetupForm />
    </AuthShell>
  );
}

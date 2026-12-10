import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { User } from "@/models/User";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  await db();
  if ((await User.estimatedDocumentCount()) === 0) redirect("/setup");
  const { next } = await searchParams;
  return (
    <AuthShell title="Log in" intro="Use the email or phone number your admin set up for you.">
      <LoginForm next={next} />
    </AuthShell>
  );
}

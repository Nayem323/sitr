"use client";
import { useActionState } from "react";
import { setupAdmin } from "@/actions/auth";
import { Notice, Submit } from "@/components/Submit";

export function SetupForm() {
  const [state, action] = useActionState(setupAdmin, undefined);
  return (
    <form action={action} className="space-y-4">
      <Notice state={state} />
      <div><label className="label" htmlFor="name">Your name</label><input id="name" name="name" className="field" required /></div>
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" className="field" /></div>
      <div><label className="label" htmlFor="phone">Phone</label><input id="phone" name="phone" className="field" placeholder="01XXXXXXXXX" /></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" minLength={8} className="field" required autoComplete="new-password" /></div>
      <Submit pending="Creating…" className="btn-primary w-full py-2.5">Create admin account</Submit>
    </form>
  );
}

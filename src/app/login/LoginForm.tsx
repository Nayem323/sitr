"use client";
import { useActionState } from "react";
import { login } from "@/actions/auth";
import { Notice, Submit } from "@/components/Submit";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <Notice state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label className="label" htmlFor="identifier">Email or phone</label>
        <input id="identifier" name="identifier" className="field" autoComplete="username" required
          defaultValue={state?.fields?.identifier} placeholder="you@shop.com or 01XXXXXXXXX" />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="field" autoComplete="current-password" required />
      </div>
      <Submit pending="Logging in…" className="btn-primary w-full py-2.5">Log in</Submit>
    </form>
  );
}

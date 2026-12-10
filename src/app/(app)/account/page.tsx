"use client";
import { useActionState } from "react";
import { changeOwnPassword } from "@/actions/auth";
import { Notice, Submit } from "@/components/Submit";
import { PageHead } from "@/components/PageHead";

export default function AccountPage() {
  const [state, action] = useActionState(changeOwnPassword, undefined);
  return (
    <>
      <PageHead title="My account" sub="Change the password you log in with." />
      <form action={action} className="sheet max-w-md space-y-4 p-5">
        <Notice state={state} />
        <div><label className="label" htmlFor="c">Current password</label><input id="c" name="current" type="password" className="field" required autoComplete="current-password" /></div>
        <div><label className="label" htmlFor="p">New password</label><input id="p" name="password" type="password" minLength={8} className="field" required autoComplete="new-password" /></div>
        <div><label className="label" htmlFor="cf">Repeat new password</label><input id="cf" name="confirm" type="password" className="field" required autoComplete="new-password" /></div>
        <Submit>Change password</Submit>
      </form>
    </>
  );
}

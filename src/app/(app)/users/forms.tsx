"use client";
import { useActionState, useState } from "react";
import { createUser, resetPassword, updateUser } from "@/actions/users";
import { Notice, Submit } from "@/components/Submit";

export function AddUserForm() {
  const [state, action] = useActionState(createUser, undefined);
  return (
    <form action={action} className="sheet grid gap-4 p-5 sm:grid-cols-2">
      <h2 className="text-lg font-semibold sm:col-span-2">Add a team member</h2>
      <div className="sm:col-span-2"><Notice state={state} /></div>
      <div><label className="label" htmlFor="n">Name</label><input id="n" name="name" className="field" required /></div>
      <div><label className="label" htmlFor="r">Role</label>
        <select id="r" name="role" className="field"><option value="staff">Staff: orders, products, customers</option><option value="admin">Admin: everything, incl. profit and team</option></select></div>
      <div><label className="label" htmlFor="e">Email</label><input id="e" name="email" type="email" className="field" /></div>
      <div><label className="label" htmlFor="p">Phone</label><input id="p" name="phone" className="field" placeholder="01XXXXXXXXX" /></div>
      <div><label className="label" htmlFor="pw">Password</label><input id="pw" name="password" type="text" minLength={8} className="field" required autoComplete="off" /></div>
      <div className="flex items-end"><Submit>Add member</Submit></div>
    </form>
  );
}

type U = { id: string; name: string; email?: string; phone?: string; role: string; active: boolean };

export function UserRow({ u, lastLogin }: { u: U; lastLogin: string }) {
  const [open, setOpen] = useState<"edit" | "pw" | null>(null);
  const [s1, editAction] = useActionState(updateUser, undefined);
  const [s2, pwAction] = useActionState(resetPassword, undefined);
  return (
    <>
      <tr>
        <td><p className="font-semibold">{u.name}</p>{!u.active && <p className="text-sm text-brand">Deactivated</p>}</td>
        <td className="text-ink-soft">{u.email ?? ""}{u.email && u.phone ? <br /> : null}{u.phone ?? ""}</td>
        <td className="capitalize">{u.role}</td>
        <td className="text-ink-soft">{lastLogin}</td>
        <td className="text-right whitespace-nowrap">
          <button className="text-sm font-semibold text-ink underline-offset-2 hover:underline" onClick={() => setOpen(open === "edit" ? null : "edit")}>Edit</button>
          <button className="ml-4 text-sm font-semibold text-brand underline-offset-2 hover:underline" onClick={() => setOpen(open === "pw" ? null : "pw")}>Set password</button>
        </td>
      </tr>
      {open && (
        <tr><td colSpan={5} className="bg-paper/60">
          {open === "edit" ? (
            <form action={editAction} className="grid gap-3 py-2 sm:grid-cols-3">
              <input type="hidden" name="id" value={u.id} />
              <div className="sm:col-span-3"><Notice state={s1} /></div>
              <input name="name" defaultValue={u.name} className="field" aria-label="Name" />
              <input name="email" defaultValue={u.email} className="field" placeholder="Email" aria-label="Email" />
              <input name="phone" defaultValue={u.phone} className="field" placeholder="Phone" aria-label="Phone" />
              <select name="role" defaultValue={u.role} className="field" aria-label="Role"><option value="staff">Staff</option><option value="admin">Admin</option></select>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={u.active} className="size-4 accent-brand" /> Can log in</label>
              <div><Submit>Save changes</Submit></div>
            </form>
          ) : (
            <form action={pwAction} className="flex flex-wrap items-end gap-3 py-2">
              <input type="hidden" name="id" value={u.id} />
              <div className="w-full"><Notice state={s2} /></div>
              <div><label className="label" htmlFor={`pw-${u.id}`}>New password for {u.name}</label>
                <input id={`pw-${u.id}`} name="password" type="text" minLength={8} required className="field w-72" autoComplete="off" /></div>
              <Submit>Update password</Submit>
            </form>
          )}
        </td></tr>
      )}
    </>
  );
}

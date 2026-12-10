import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { User } from "@/models/User";
import { date } from "@/lib/format";
import { PageHead } from "@/components/PageHead";
import { AddUserForm, UserRow } from "./forms";

export const metadata = { title: "Team" };

export default async function UsersPage() {
  await requireAdmin();
  await db();
  const users = await User.find().sort({ createdAt: 1 }).lean();
  return (
    <>
      <PageHead title="Team" sub="People who can log in to this back office." />
      <div className="sheet mb-8 overflow-x-auto p-2">
        <table className="ledger">
          <thead><tr><th>Name</th><th>Login</th><th>Role</th><th>Last login</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <UserRow key={String(u._id)} lastLogin={u.lastLoginAt ? date(u.lastLoginAt, true) : "Never"}
                u={{ id: String(u._id), name: u.name, email: u.email ?? undefined, phone: u.phone ?? undefined, role: u.role, active: u.active }} />
            ))}
          </tbody>
        </table>
      </div>
      <AddUserForm />
    </>
  );
}

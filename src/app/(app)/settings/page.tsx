import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { PageHead } from "@/components/PageHead";
import { SettingsForm } from "./SettingsForm";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  const s = await getSettings();
  return (
    <>
      <PageHead title="Settings" sub="Delivery charges, couriers, invoice details and defaults for your shop." />
      <SettingsForm s={s} />
    </>
  );
}

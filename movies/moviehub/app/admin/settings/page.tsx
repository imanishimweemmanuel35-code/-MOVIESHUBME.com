import ModuleNotice from "@/components/admin/ModuleNotice";
import { requireAdmin } from "@/lib/admin";

export const metadata = { title: "Website settings" };

export default async function SettingsPage() {
  await requireAdmin();
  return <ModuleNotice title="Website settings" eyebrow="SITE CONFIGURATION" description="Core catalogue behavior is controlled from title records and genres. Broader site settings need a persisted configuration store before editing is enabled." current={["Homepage feature selection follows published titles marked Featured", "Search and genre navigation use the live catalogue"]} pending={["Site name, logo, footer, and navigation editor", "SEO defaults and social sharing image", "Email and external API configuration", "Backup history and database health details"]}/>;
}

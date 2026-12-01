import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import AdminWorkspace from "@/components/admin/AdminWorkspace";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login?callbackUrl=%2Fadmin");
  const user = session.user as typeof session.user & { role?: string };
  if (user.role !== "admin") redirect("/");
  return <AdminWorkspace name={session.user?.name ?? "Administrator"}>{children}</AdminWorkspace>;
}

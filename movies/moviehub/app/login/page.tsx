import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import LoginForm from "./LoginForm";

export const metadata = { title: "Administrator sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const session = await auth();
  if (session) redirect((session.user as typeof session.user & { role?: string }).role === "admin" ? "/admin" : "/");
  const { callbackUrl } = await searchParams;
  const safeCallback = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/admin";
  return <main className="admin-login-page"><LoginForm callbackUrl={safeCallback}/></main>;
}

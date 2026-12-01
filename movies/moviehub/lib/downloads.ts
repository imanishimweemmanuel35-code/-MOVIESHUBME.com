import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export const DOWNLOAD_FORMATS = ["MP4", "MKV", "WebM"] as const;
export const DOWNLOAD_QUALITIES = ["480p", "720p", "1080p", "4K"] as const;
export const DOWNLOAD_STATUSES = ["active", "disabled", "processing"] as const;
export const MAX_MANAGED_DOWNLOAD_BYTES = 100n * 1024n ** 3n;

export function isSecureDownloadUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.trim()) return false;
  try { return new URL(value.trim()).protocol === "https:"; } catch { return false; }
}

export function isManagedStoragePath(value: unknown): value is string {
  return typeof value === "string" && /^downloads\/[a-zA-Z0-9._-]+$/.test(value);
}

export function toByteString(value: bigint | number | null | undefined) {
  return value == null ? "0" : value.toString();
}

export function formatBytes(value: bigint | number | string | null | undefined) {
  const bytes = Number(value ?? 0);
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unit).toFixed(unit ? 1 : 0)} ${units[unit]}`;
}

export async function requireAdminApi() {
  const session = await auth();
  const user = session?.user as { role?: string } | undefined;
  if (!session || user?.role !== "admin") return null;
  return session;
}

export function unauthorized() {
  return NextResponse.json({ error: "Administrator access is required." }, { status: 401 });
}

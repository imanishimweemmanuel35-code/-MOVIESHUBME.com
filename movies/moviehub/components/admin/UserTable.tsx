"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Ban, UserCheck } from "lucide-react";

type UserRow = { id: string; name: string; email: string; role: string; status: string; createdAt: Date; lastLoginAt: Date | null; lastLoginCountry: string | null };

function countryName(code: string | null) {
  if (!code) return "Not available";
  return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
}

export default function UserTable({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  async function toggle(user: UserRow) {
    const status = user.status === "active" ? "suspended" : "active";
    if (status === "suspended" && !window.confirm(`Suspend ${user.name} (${user.email})? They will be blocked from future sign-ins.`)) return;
    setBusy(user.id); setError("");
    try { const response = await fetch(`/api/admin/users/${user.id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); router.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update user."); }
    finally { setBusy(""); }
  }
  return <><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>ACCOUNT</th><th>ROLE</th><th>STATUS</th><th>LAST SIGN-IN COUNTRY</th><th>JOINED</th><th>LAST SIGN IN</th><th>ACTIONS</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td><b>{user.name}</b><small className="admin-user-email">{user.email}</small></td><td>{user.role}</td><td><span className={`admin-status status-${user.status}`}>{user.status}</span></td><td><span className={user.lastLoginCountry ? "user-country" : "user-country unavailable"}>{countryName(user.lastLoginCountry)}</span>{user.lastLoginCountry && <small className="user-country-code">{user.lastLoginCountry}</small>}</td><td>{user.createdAt.toLocaleDateString()}</td><td>{user.lastLoginAt?.toLocaleString() ?? "Never"}</td><td><button className={`admin-icon-button${user.status === "active" ? " danger" : ""}`} disabled={busy === user.id} onClick={() => void toggle(user)} title={user.status === "active" ? "Suspend account" : "Restore account"} aria-label={user.status === "active" ? `Suspend ${user.name}` : `Restore ${user.name}`}>{user.status === "active" ? <Ban size={14}/> : <UserCheck size={14}/>}</button></td></tr>)}</tbody></table>{!users.length && <div className="admin-not-configured">No user accounts match these filters.</div>}</div>{error && <p className="admin-error" role="alert">{error}</p>}</>;
}

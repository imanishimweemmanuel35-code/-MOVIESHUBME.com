"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type RequestRow = { id: string; title: string; year: number | null; type: string; audio: string; notes: string | null; status: string; createdAt: Date | string };
const statuses = ["pending", "in_review", "fulfilled", "declined"] as const;

export default function RequestTable({ requests }: { requests: RequestRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function updateStatus(id: string, status: string) {
    setBusy(id); setError("");
    try {
      const response = await fetch(`/api/admin/requests/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update this request.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this request.");
    } finally {
      setBusy("");
    }
  }

  return <>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>TITLE</th><th>TYPE</th><th>YEAR</th><th>PREFERRED AUDIO</th><th>NOTES</th><th>SUBMITTED</th><th>STATUS</th></tr></thead>
      <tbody>{requests.map((request) => <tr key={request.id}>
        <td><b>{request.title}</b></td><td className="request-type-cell">{request.type}</td><td>{request.year ?? "—"}</td><td>{request.audio}</td><td className="request-notes-cell" title={request.notes || undefined}>{request.notes || "—"}</td><td>{new Date(request.createdAt).toLocaleDateString()}</td>
        <td><select className="admin-select request-status-select" value={request.status} disabled={busy === request.id} onChange={(event) => void updateStatus(request.id, event.target.value)} aria-label={`Status for ${request.title}`}>{statuses.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}</select></td>
      </tr>)}</tbody>
    </table>{!requests.length && <div className="admin-not-configured">No title requests have been submitted yet.</div>}</div>
    {error && <p className="admin-error" role="alert">{error}</p>}
  </>;
}

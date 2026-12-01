"use client";
import { useRouter, useSearchParams } from "next/navigation";

interface Props {
  currentPage: number;
  totalPages: number;
}

export default function Pagination({ currentPage, totalPages }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  if (totalPages <= 1) return null;

  function go(page: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(page));
    router.push(`?${params.toString()}`);
  }

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div style={{ display: "flex", gap: 8, justifyContent: "center", padding: "32px 0" }}>
      <button onClick={() => go(currentPage - 1)} disabled={currentPage === 1}
        style={{ padding: "8px 14px", borderRadius: 4, border: "1px solid var(--line)", background: "transparent", color: currentPage === 1 ? "#555" : "#fff", cursor: currentPage === 1 ? "default" : "pointer", fontSize: 12 }}>
        ← Prev
      </button>

      {pages.map((p) => (
        <button key={p} onClick={() => go(p)}
          style={{ padding: "8px 12px", borderRadius: 4, border: `1px solid ${p === currentPage ? "var(--lime)" : "var(--line)"}`, background: p === currentPage ? "var(--lime)" : "transparent", color: p === currentPage ? "#13190a" : "#fff", cursor: "pointer", fontWeight: p === currentPage ? 700 : 400, fontSize: 12 }}>
          {p}
        </button>
      ))}

      <button onClick={() => go(currentPage + 1)} disabled={currentPage === totalPages}
        style={{ padding: "8px 14px", borderRadius: 4, border: "1px solid var(--line)", background: "transparent", color: currentPage === totalPages ? "#555" : "#fff", cursor: currentPage === totalPages ? "default" : "pointer", fontSize: 12 }}>
        Next →
      </button>
    </div>
  );
}

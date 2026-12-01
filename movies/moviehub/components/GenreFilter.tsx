"use client";
import { useRouter, useSearchParams } from "next/navigation";

const GENRES = ["All", "Action", "Adventure", "Animation", "Biography", "Comedy", "Crime", "Documentary", "Drama", "Fantasy", "Horror", "Mystery", "Romance", "Sci-Fi", "Thriller"];

export default function GenreFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const active = searchParams.get("genre") ?? "All";

  function select(genre: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (genre === "All") params.delete("genre");
    else params.set("genre", genre);
    params.delete("page");
    router.push(`?${params.toString()}`);
  }

  return (
    <div style={{ display: "flex", gap: 9, flexWrap: "wrap", margin: "24px 0 22px" }} role="group" aria-label="Filter by genre">
      {GENRES.map((g) => (
        <button
          key={g}
          onClick={() => select(g)}
          style={{
            border: `1px solid ${active === g ? "var(--lime)" : "var(--line)"}`,
            background: active === g ? "var(--lime)" : "transparent",
            borderRadius: 22,
            color: active === g ? "#1b210f" : "#a7acb5",
            padding: "8px 14px",
            fontSize: 10,
            cursor: "pointer",
            fontWeight: active === g ? 700 : 400,
          }}
        >
          {g}
        </button>
      ))}
    </div>
  );
}

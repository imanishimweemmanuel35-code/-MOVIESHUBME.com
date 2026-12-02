"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import type { Movie } from "@/types";

interface Props {
  movie: Movie;
}

export default function MovieCard({ movie }: Props) {
  const genre = movie.genres?.[0]?.genre.name ?? "";
  const [hovered, setHovered] = useState(false);

  return (
    <Link href={`${movie.type === "Series" ? "/series" : "/movie"}/${movie.slug}`} style={{ display: "block", minWidth: 0, cursor: "pointer" }}>
      <article>
        {/* Poster */}
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            aspectRatio: "2 / 3", width: "100%", position: "relative", overflow: "hidden", borderRadius: "7px 7px 0 0",
            background: "#20242e",
            transition: "transform .25s",
            transform: hovered ? "translateY(-4px)" : "translateY(0)",
          }}
        >
          <Image src={movie.posterUrl} alt={`${movie.title} poster`} fill sizes="(max-width: 560px) 46vw, (max-width: 1050px) 24vw, 16vw" quality={72} loading="lazy" unoptimized={!movie.posterUrl.startsWith("https://images.unsplash.com/")} style={{ objectFit: "cover" }} />
          {/* Gradient overlay */}
          <div style={{ position: "absolute", inset: "30% 0 0", background: "linear-gradient(0deg,rgba(0,0,0,.55),transparent)" }} />

          <div className={`poster-play-hover${hovered ? " is-visible" : ""}`} aria-hidden="true"><span>▶</span></div>

          {/* Quality badge */}
          <span style={{ position: "absolute", zIndex: 1, top: 10, left: 10, background: "#159d77", padding: "5px 7px", border: "1px solid rgba(255,255,255,.16)", borderRadius: 4, fontSize: 8, fontWeight: 800, letterSpacing: ".35px" }}>
            {movie.quality}
          </span>

          {/* Rating */}
          <span style={{ position: "absolute", zIndex: 1, right: 10, top: 10, fontSize: 10, color: "#facc15", background: "rgba(9,12,19,.88)", border: "1px solid rgba(250,204,21,.18)", borderRadius: 5, padding: "4px 6px" }}>
            ★ <strong style={{ color: "#facc15" }}>{movie.rating}</strong>
          </span>
        </div>

        {/* Info */}
        <div style={{ padding: "12px 13px", background: "#131c30", border: "1px solid #252d3d", borderTop: 0, borderRadius: "0 0 7px 7px", minHeight: 72 }}>
          <div style={{ fontFamily: "var(--font-manrope)", fontWeight: 600, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {movie.title}
          </div>
          <div style={{ fontSize: 10, color: "#9298a2", marginTop: 5 }}>
            {movie.releaseYear} · {genre}
          </div>
        </div>
      </article>
    </Link>
  );
}

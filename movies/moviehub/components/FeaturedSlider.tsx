"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Movie } from "@/types";
import { formatDuration } from "@/lib/utils";

export default function FeaturedSlider({ movies }: { movies: Movie[] }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (movies.length < 2) return;
    const timer = window.setInterval(() => setActive((index) => (index + 1) % movies.length), 6500);
    return () => window.clearInterval(timer);
  }, [movies.length]);
  if (!movies.length) return null;
  const movie = movies[active % movies.length];
  const genres = movie.genres?.map((item) => item.genre.name).slice(0, 2) ?? [];

  return (
    <section className="feature-hero" aria-label="Featured releases">
      <div key={movie.id} className="feature-backdrop is-active" aria-hidden="true"><Image src={movie.backdropUrl ?? movie.posterUrl} alt="" fill sizes="100vw" priority={active === 0} quality={75} unoptimized={!(movie.backdropUrl ?? movie.posterUrl).startsWith("https://images.unsplash.com/")} style={{ objectFit: "cover" }} /></div>
      <div className="feature-shade" />
      <div className="feature-copy" key={movie.id}>
        <div className="feature-kicker"><span /> FEATURED RELEASE</div>
        <h1>{movie.title}</h1>
        <div className="feature-meta"><span className="feature-rating">★ IMDb {movie.rating.toFixed(1)}</span><i />{movie.releaseYear}<i />{formatDuration(movie.duration)}<i />{movie.quality}<i />{movie.language}</div>
        <p>{movie.description}</p>
        {genres.length > 0 && <div className="feature-genres">{genres.map((genre) => <span key={genre}>{genre}</span>)}</div>}
        <div className="feature-actions"><Link href={`/movie/${movie.slug}`} className="feature-info">ⓘ &nbsp; Info</Link><a className="feature-trailer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${movie.title} official trailer`)}`} target="_blank" rel="noreferrer">▶ &nbsp; Trailer</a></div>
      </div>
      <div className="feature-dots" aria-label="Select featured release">{movies.map((item, index) => <button key={item.id} aria-label={`Show ${item.title}`} aria-current={index === active} className={index === active ? "current" : ""} onClick={() => setActive(index)} />)}</div>
      {movies.length > 1 && <div className="feature-arrows" aria-label="Featured release controls">
        <button type="button" aria-label="Previous featured release" onClick={() => setActive((index) => (index - 1 + movies.length) % movies.length)}><ChevronLeft size={18} /></button>
        <button type="button" aria-label="Next featured release" onClick={() => setActive((index) => (index + 1) % movies.length)}><ChevronRight size={18} /></button>
      </div>}
      <div className="feature-counter">0{active + 1} <span>/</span> 0{movies.length}</div>
    </section>
  );
}

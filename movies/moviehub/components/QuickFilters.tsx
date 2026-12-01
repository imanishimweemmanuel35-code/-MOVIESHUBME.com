import Link from "next/link";
import type { Genre } from "@/types";

const qualityFilters = [
  ["4K UHD", "4K"],
  ["1080p FHD", "1080p"],
  ["720p HD", "720p"],
] as const;

export default function QuickFilters({ genres }: { genres: Genre[] }) {
  return (
    <nav className="quick-filters" aria-label="Browse movie categories">
      <Link className="quick-filter active" href="/movies">All Movies</Link>
      {qualityFilters.map(([name, quality]) => <Link className="quick-filter" key={quality} href={`/movies?quality=${encodeURIComponent(quality)}`}>{name}</Link>)}
      <Link className="quick-filter" href="/movies?language=Dual%20Audio">Dual Audio</Link>
      {genres.map((genre) => <Link className="quick-filter" key={genre.id} href={`/movies?genre=${encodeURIComponent(genre.slug)}`}>{genre.name}</Link>)}
    </nav>
  );
}

import MovieCard from "./MovieCard";
import type { Movie } from "@/types";

interface Props {
  movies: Movie[];
  emptyMessage?: string;
}

export default function MovieGrid({ movies, emptyMessage = "No movies found." }: Props) {
  if (!movies.length) {
    return <p style={{ color: "var(--muted)", fontSize: 13, padding: "30px 0" }}>{emptyMessage}</p>;
  }

  return (
    <div className="movie-grid">
      {movies.map((movie) => (
        <MovieCard key={movie.id} movie={movie} />
      ))}
    </div>
  );
}

import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MovieGrid from "@/components/MovieGrid";
import GenreFilter from "@/components/GenreFilter";
import Pagination from "@/components/Pagination";
import AdPlacement from "@/components/ads/AdPlacement";
import { getAllMovies } from "@/lib/movies";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Movies" };

interface Props {
  searchParams: Promise<{ genre?: string; page?: string; search?: string; quality?: string; language?: string; type?: string }>;
}

export default async function MoviesPage({ searchParams }: Props) {
  const params = await searchParams;
  const genre = params.genre ?? "All";
  const page = Number(params.page ?? 1);
  const search = params.search;
  const quality = params.quality;
  const language = params.language;
  const type = params.type === "all" ? undefined : "Movie";

  const { movies, pages } = await getAllMovies({ genre, page, limit: 20, search, type, quality, language });

  return (
    <>
      <Header />
      <main className="listing-shell" style={{ padding: "48px 11.5% 74px" }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 8, letterSpacing: "1.7px", color: "#a7acb4", fontWeight: 700 }}>CATALOGUE</div>
          <h1 style={{ fontFamily: "var(--font-manrope)", fontWeight: 700, fontSize: 32, letterSpacing: "-1.5px", margin: "8px 0 0" }}>
            {quality ? `${quality} Movies` : language ? `${language} Movies` : genre && genre !== "All" ? `${genre} Movies` : type ? "All Movies" : "All Titles"}
          </h1>
        </div>

        <Suspense>
          <GenreFilter />
        </Suspense>

        <AdPlacement placement="search_results" />

        <MovieGrid movies={movies as Parameters<typeof MovieGrid>[0]["movies"]} emptyMessage="No movies match that filter." />

        <Suspense>
          <Pagination currentPage={page} totalPages={pages} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

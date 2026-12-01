import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MovieGrid from "@/components/MovieGrid";
import Pagination from "@/components/Pagination";
import AdPlacement from "@/components/ads/AdPlacement";
import { getAllMovies } from "@/lib/movies";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Search" };

interface Props {
  searchParams: Promise<{ q?: string; page?: string }>;
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = params.q ?? "";
  const page = Number(params.page ?? 1);

  const { movies, total, pages } = await getAllMovies({ search: query, page, limit: 20 });

  return (
    <>
      <Header />
      <main className="listing-shell" style={{ padding: "48px 11.5% 74px" }}>
        <div style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 8, letterSpacing: "1.7px", color: "#a7acb4", fontWeight: 700 }}>SEARCH RESULTS</div>
          <h1 style={{ fontFamily: "var(--font-manrope)", fontWeight: 700, fontSize: 32, letterSpacing: "-1.5px", margin: "8px 0 4px" }}>
            {query ? `Results for "${query}"` : "Search Movies"}
          </h1>
          {query && <p style={{ fontSize: 13, color: "#757b85" }}>{total} result{total !== 1 ? "s" : ""} found</p>}
        </div>

        <AdPlacement placement="search_results" />

        <MovieGrid movies={movies as Parameters<typeof MovieGrid>[0]["movies"]} emptyMessage={`No results for "${query}". Try a different title or genre.`} />

        <Suspense>
          <Pagination currentPage={page} totalPages={pages} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

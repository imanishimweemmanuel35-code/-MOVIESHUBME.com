import { Suspense } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MovieGrid from "@/components/MovieGrid";
import Pagination from "@/components/Pagination";
import { getAllMovies } from "@/lib/movies";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Web Series" };

interface Props {
  searchParams: Promise<{ page?: string }>;
}

export default async function SeriesPage({ searchParams }: Props) {
  const params = await searchParams;
  const page = Number(params.page ?? 1);

  const { movies, pages } = await getAllMovies({ type: "Series", page, limit: 20 });

  return (
    <>
      <Header />
      <main className="listing-shell" style={{ padding: "48px 11.5% 74px" }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 8, letterSpacing: "1.7px", color: "#a7acb4", fontWeight: 700 }}>STREAMING</div>
          <h1 style={{ fontFamily: "var(--font-manrope)", fontWeight: 700, fontSize: 32, letterSpacing: "-1.5px", margin: "8px 0 0" }}>Web Series</h1>
        </div>

        <MovieGrid movies={movies as Parameters<typeof MovieGrid>[0]["movies"]} emptyMessage="No series available yet." />

        <Suspense>
          <Pagination currentPage={page} totalPages={pages} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}

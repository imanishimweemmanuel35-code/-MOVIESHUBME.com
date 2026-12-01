import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MovieGrid from "@/components/MovieGrid";
import FeaturedSlider from "@/components/FeaturedSlider";
import QuickFilters from "@/components/QuickFilters";
import AdPlacement from "@/components/ads/AdPlacement";
import { getFeaturedMovie, getTrendingMovies, getAllMovies, getAllGenres } from "@/lib/movies";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, trending, latest, genres] = await Promise.all([
    getFeaturedMovie(),
    getTrendingMovies(5),
    getAllMovies({ limit: 20 }),
    getAllGenres(),
  ]);
  const slides = [featured, ...trending.filter((movie) => movie.id !== featured?.id)].filter((movie): movie is NonNullable<typeof movie> => Boolean(movie)).slice(0, 5);

  return <>
    <Header />
    <main>
      <AdPlacement placement="homepage_top" />
      <FeaturedSlider movies={slides} />
      <div className="home-catalogue">
        <AdPlacement placement="homepage_middle" />
        <QuickFilters genres={genres} />
        <div className="catalogue-title-row"><div><h2>Latest HD &amp; 4K Indexed Movies</h2><p>Fresh picks, updated for your next movie night.</p></div><span className="catalogue-page">Page 1 of {Math.max(latest.pages, 1)}</span></div>
        <MovieGrid movies={latest.movies as Parameters<typeof MovieGrid>[0]["movies"]} emptyMessage="No movies have been added yet. Add a title from the admin dashboard." />
        {latest.pages > 1 && <div className="catalogue-pagination"><Link href="/movies?page=2&type=all">Next page &nbsp;›</Link></div>}
        <section className="discovery-row"><div><span>MORE TO EXPLORE</span><h2>Find your next favourite.</h2><p>Browse the full collection by genre, language, or picture quality.</p></div><Link href="/movies">Explore all movies <b>↗</b></Link></section>
      </div>
    </main>
    <Footer />
  </>;
}

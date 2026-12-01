import { notFound } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MovieGrid from "@/components/MovieGrid";
import WatchExperience from "@/components/WatchExperience";
import MovieDiscussion from "@/components/MovieDiscussion";
import AdPlacement from "@/components/ads/AdPlacement";
import { getMovieBySlug, getRelatedMovies } from "@/lib/movies";
import { formatDuration } from "@/lib/utils";
import type { Metadata } from "next";
import { prisma } from "@/lib/database";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const movie = await getMovieBySlug(slug);
  if (!movie) return { title: "Movie not found" };
  const description = movie.metaDescription || movie.description;
  const canonical = movie.canonicalUrl || `/movie/${movie.slug}`;
  const indexable = movie.status === "published" && movie.allowIndexing;
  const image = movie.socialImageUrl || movie.backdropUrl || movie.posterUrl;
  return {
    title: movie.seoTitle || movie.title,
    description,
    alternates: { canonical },
    robots: { index: indexable, follow: indexable },
    keywords: movie.seoKeywords?.split(",").map((value) => value.trim()).filter(Boolean),
    openGraph: { type: "video.movie", title: movie.seoTitle || movie.title, description, images: image ? [{ url: image }] : [], videos: movie.trailerUrl ? [{ url: movie.trailerUrl }] : [] },
    twitter: { card: "summary_large_image", title: movie.seoTitle || movie.title, description, images: image ? [image] : [] },
  };
}

export default async function MovieDetailPage({ params }: Props) {
  const { slug } = await params;
  const movie = await getMovieBySlug(slug);
  if (!movie) notFound();

  const genreIds = movie.genres?.map((g) => g.genre.id) ?? [];
  const related = await getRelatedMovies(movie.id, genreIds);
  const initialComments = (await prisma.movieComment.findMany({ where: { movieId: movie.id }, orderBy: { createdAt: "desc" }, take: 100 })).reverse();
  const safeHttps = (value: string | null | undefined) => {
    if (!value) return false;
    try { return new URL(value).protocol === "https:"; } catch { return false; }
  };
  const watchSources = (movie.videoSources ?? []).filter((source) => safeHttps(source.playbackUrl));
  const downloadable = movie.downloadFiles.length > 0;
  const structuredMovie = {
    "@context": "https://schema.org",
    "@type": movie.type === "Series" ? "TVSeries" : "Movie",
    name: movie.title,
    description: movie.description,
    datePublished: movie.releaseDate?.toISOString(),
    image: [movie.socialImageUrl || movie.backdropUrl || movie.posterUrl].filter(Boolean),
    genre: movie.genres.map((item) => item.genre.name),
    inLanguage: movie.language,
    countryOfOrigin: movie.country ? { "@type": "Country", name: movie.country } : undefined,
    director: movie.director ? { "@type": "Person", name: movie.director } : undefined,
    actor: movie.cast.map((item) => ({ "@type": "Person", name: item.actor.name })),
    aggregateRating: movie.rating > 0 ? { "@type": "AggregateRating", ratingValue: movie.rating, bestRating: 10, worstRating: 0 } : undefined,
    duration: `PT${movie.duration}M`,
    trailer: movie.trailerUrl ? { "@type": "VideoObject", name: `${movie.title} trailer`, embedUrl: movie.trailerUrl } : undefined,
  };

  return (
    <>
      <Header />
      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredMovie).replace(/</g, "\u003c") }} />
        {/* Backdrop */}
        <div style={{ position: "relative", height: 460, overflow: "hidden" }}>
          <div className="detail-backdrop" style={{ position: "absolute", inset: 0, backgroundImage: `url('${movie.backdropUrl ?? movie.posterUrl}')`, backgroundSize: "cover", backgroundPosition: "center 30%", filter: "saturate(.6)" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg,#090b10 0%,rgba(9,11,16,.65) 50%,transparent 100%)" }} />
        </div>

        {/* Detail card */}
        <div className="detail-shell" style={{ padding: "0 11.5% 64px", marginTop: -180, position: "relative" }}>
          <AdPlacement placement="movie_details" />
          <div className="detail-grid" style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 40, alignItems: "flex-start" }}>

            {/* Poster */}
            <div className="detail-poster" style={{ height: 310, borderRadius: 8, overflow: "hidden", backgroundImage: `url('${movie.posterUrl}')`, backgroundSize: "cover", backgroundPosition: "center", flexShrink: 0, boxShadow: "0 24px 64px rgba(0,0,0,.7)" }} />

            {/* Info */}
            <div style={{ paddingTop: 60 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                {movie.genres?.map((g) => (
                  <Link key={g.genre.id} href={`/movies?genre=${g.genre.slug}`} style={{ background: "rgba(212,243,107,.12)", color: "var(--lime)", fontSize: 10, padding: "4px 10px", borderRadius: 20, border: "1px solid rgba(212,243,107,.3)" }}>
                    {g.genre.name}
                  </Link>
                ))}
              </div>

              <h1 style={{ fontFamily: "var(--font-manrope)", fontWeight: 700, fontSize: 42, letterSpacing: "-2px", margin: "0 0 10px", lineHeight: 1.1 }}>{movie.title}</h1>

              <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 13, color: "#b3b7c0", marginBottom: 20 }}>
                <span style={{ color: "var(--lime)", fontWeight: 700, fontSize: 15 }}>★ {movie.rating}</span>
                <span>{movie.releaseYear}</span>
                <span>{formatDuration(movie.duration)}</span>
                <span style={{ background: "rgba(255,255,255,.1)", padding: "3px 8px", borderRadius: 3, fontSize: 11 }}>{movie.quality}</span>
                <span style={{ background: "rgba(255,255,255,.1)", padding: "3px 8px", borderRadius: 3, fontSize: 11 }}>{movie.language}</span>
              </div>

              <p style={{ fontSize: 14, lineHeight: 1.75, color: "#b3b7c0", maxWidth: 600, margin: "0 0 28px" }}>{movie.description}</p>

              {movie.trailerUrl && <a href={movie.trailerUrl} target="_blank" rel="noreferrer" className="detail-trailer-link">▶ &nbsp; Watch official trailer</a>}

              {(watchSources.length > 0 || downloadable) && <div className="detail-watch-actions">
                {watchSources.length > 0 && <a className="detail-watch-primary" href="#watch-player">▶ &nbsp; Watch online</a>}
                {downloadable && <a className="detail-watch-secondary" href="#download-options">↓ &nbsp; Download options</a>}
              </div>}

              {(movie.director || movie.country || movie.originalTitle) && <div className="detail-facts"><span><b>Director</b>{movie.director || "—"}</span><span><b>Country</b>{movie.country || "—"}</span><span><b>Original title</b>{movie.originalTitle || movie.title}</span></div>}

              {/* Cast */}
              {(movie.cast?.length ?? 0) > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 10, color: "#757b85", letterSpacing: "1px", marginBottom: 8 }}>CAST</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    {movie.cast?.map((c) => (
                      <span key={c.actor.id} style={{ fontSize: 12, color: "#c5c9d0", background: "rgba(255,255,255,.07)", padding: "5px 10px", borderRadius: 4 }}>
                        {c.actor.name}{c.characterName ? ` as ${c.characterName}` : ""}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>

        <div className="detail-watch-wrap">
          <AdPlacement placement="watch_page" />
          {downloadable && <AdPlacement placement="download_page" />}
          <WatchExperience title={movie.title} posterUrl={movie.posterUrl} sources={watchSources} subtitles={movie.subtitles ?? []} downloads={movie.downloadFiles.map((file) => ({ ...file, fileSize: file.fileSize.toString(), links: file.links.map((link) => ({ id: link.id, label: link.label })) }))}/>
        </div>

        <div className="movie-discussion-wrap">
          <MovieDiscussion movieId={movie.id} title={movie.title} initialComments={initialComments}/>
        </div>

        {/* Related movies */}
        {related.length > 0 && (
          <section className="movie-detail-related" style={{ padding: "0 11.5% 74px" }}>
            <div style={{ fontSize: 8, letterSpacing: "1.7px", color: "#a7acb4", fontWeight: 700 }}>YOU MAY ALSO LIKE</div>
            <h2 style={{ fontFamily: "var(--font-manrope)", fontWeight: 700, fontSize: 24, letterSpacing: "-1px", margin: "8px 0 20px" }}>Related Movies</h2>
            <MovieGrid movies={related as Parameters<typeof MovieGrid>[0]["movies"]} />
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}

import type { Prisma } from "@prisma/client";

export type MovieRevisionSource = Prisma.MovieGetPayload<{
  include: { genres: { include: { genre: true } }; cast: { include: { actor: true } } };
}>;

/** Store the editable metadata. Playback and download records remain independent. */
export function movieRevisionSnapshot(movie: MovieRevisionSource): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify({
    title: movie.title,
    slug: movie.slug,
    description: movie.description,
    releaseYear: movie.releaseYear,
    duration: movie.duration,
    rating: movie.rating,
    originalTitle: movie.originalTitle,
    releaseDate: movie.releaseDate?.toISOString() ?? null,
    country: movie.country,
    director: movie.director,
    trailerUrl: movie.trailerUrl,
    posterUrl: movie.posterUrl,
    backdropUrl: movie.backdropUrl,
    language: movie.language,
    quality: movie.quality,
    type: movie.type,
    featured: movie.featured,
    featuredFrom: movie.featuredFrom?.toISOString() ?? null,
    featuredUntil: movie.featuredUntil?.toISOString() ?? null,
    status: movie.status,
    publishAt: movie.publishAt?.toISOString() ?? null,
    unpublishAt: movie.unpublishAt?.toISOString() ?? null,
    ageRating: movie.ageRating,
    seoTitle: movie.seoTitle,
    metaDescription: movie.metaDescription,
    seoKeywords: movie.seoKeywords,
    socialImageUrl: movie.socialImageUrl,
    canonicalUrl: movie.canonicalUrl,
    allowIndexing: movie.allowIndexing,
    genres: movie.genres.map((item) => item.genre.name),
    cast: movie.cast.map((item) => item.actor.name),
  }));
}

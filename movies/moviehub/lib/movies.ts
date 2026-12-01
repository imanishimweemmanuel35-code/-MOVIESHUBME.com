import { prisma } from "./database";
import type { Prisma } from "@prisma/client";

let scheduleCheckAt = 0;
let scheduleCheck: Promise<void> | null = null;

/** Apply due publication windows when the catalogue is requested. */
async function applyPublicationSchedule() {
  const now = Date.now();
  if (now - scheduleCheckAt < 30_000) return;
  if (scheduleCheck) return scheduleCheck;
  scheduleCheck = (async () => {
    const at = new Date();
    await prisma.$transaction([
      prisma.movie.updateMany({
        where: { status: "scheduled", deletedAt: null, publishAt: { lte: at }, OR: [{ unpublishAt: null }, { unpublishAt: { gt: at } }] },
        data: { status: "published" },
      }),
      prisma.movie.updateMany({
        where: { status: "published", deletedAt: null, unpublishAt: { lte: at } },
        data: { status: "archived", featured: false },
      }),
      prisma.movie.updateMany({
        where: { status: "scheduled", deletedAt: null, publishAt: { lte: at }, unpublishAt: { lte: at } },
        data: { status: "archived", featured: false },
      }),
    ]);
    scheduleCheckAt = now;
  })().finally(() => { scheduleCheck = null; });
  return scheduleCheck;
}

const catalogueInclude = {
  genres: { include: { genre: true } },
} satisfies Prisma.MovieInclude;

const movieDetailInclude = {
  ...catalogueInclude,
  cast: { include: { actor: true } },
  videoSources: {
    where: { isActive: true },
    // Remote download URLs are deliberately not exposed in public page data.
    select: { id: true, provider: true, playbackUrl: true, resolution: true, language: true, fileSize: true, isActive: true },
  },
  subtitles: { where: { isActive: true } },
  downloadFiles: {
    where: {
      status: "active",
      deletedAt: null,
      accessLevel: { in: ["public", "registered"] },
      OR: [
        { storageServerId: null },
        { storageServer: { is: { status: "active" } } },
      ],
    },
    // Do not serialize provider URLs or private storage paths into public HTML.
    select: {
      id: true,
      fileName: true,
      fileSize: true,
      format: true,
      quality: true,
      language: true,
      links: {
        where: {
          isActive: true,
          OR: [
            { serverId: null },
            { server: { is: { status: "active" } } },
          ],
        },
        select: { id: true, label: true },
        orderBy: [{ isPrimary: "desc" as const }, { createdAt: "asc" as const }],
      },
    },
    orderBy: [{ quality: "desc" }, { createdAt: "desc" }],
  },
} satisfies Prisma.MovieInclude;

export async function getAllMovies(params?: {
  genre?: string;
  search?: string;
  page?: number;
  limit?: number;
  type?: string;
  quality?: string;
  language?: string;
  status?: string;
  includeUnpublished?: boolean;
}) {
  await applyPublicationSchedule();
  const { genre, search, page = 1, limit = 20, type, quality, language, status, includeUnpublished = false } = params ?? {};
  const skip = (page - 1) * limit;

  const where: Prisma.MovieWhereInput = {};
  if (type) where.type = type;
  if (status) where.status = status;
  else if (!includeUnpublished) {
    where.status = "published";
    where.AND = [
      { OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }] },
      { OR: [{ unpublishAt: null }, { unpublishAt: { gt: new Date() } }] },
    ];
  }
  where.deletedAt = null;
  if (search) where.title = { contains: search, mode: "insensitive" };
  if (quality) where.quality = { contains: quality.replace(/\s*(FHD|HD|UHD)/i, "").trim(), mode: "insensitive" };
  if (language) where.language = { contains: language, mode: "insensitive" };
  if (genre && genre !== "All") {
    where.genres = { some: { genre: { slug: genre.toLowerCase() } } };
  }

  const [movies, total] = await Promise.all([
    prisma.movie.findMany({ where, include: catalogueInclude, orderBy: { createdAt: "desc" }, skip, take: limit }),
    prisma.movie.count({ where }),
  ]);

  return { movies, total, pages: Math.ceil(total / limit) };
}

export async function getMovieBySlug(slug: string) {
  await applyPublicationSchedule();
  return prisma.movie.findFirst({ where: { slug, status: { in: ["published", "unlisted"] }, deletedAt: null, OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }], AND: [{ OR: [{ unpublishAt: null }, { unpublishAt: { gt: new Date() } }] }] }, include: movieDetailInclude });
}

export async function getFeaturedMovie() {
  await applyPublicationSchedule();
  const now = new Date();
  return prisma.movie.findFirst({ where: { featured: true, status: "published", deletedAt: null, OR: [{ publishAt: null }, { publishAt: { lte: now } }], AND: [{ OR: [{ unpublishAt: null }, { unpublishAt: { gt: now } }] }, { OR: [{ featuredFrom: null }, { featuredFrom: { lte: now } }] }, { OR: [{ featuredUntil: null }, { featuredUntil: { gt: now } }] }] }, include: catalogueInclude });
}

export async function getRelatedMovies(movieId: string, genreIds: string[]) {
  await applyPublicationSchedule();
  return prisma.movie.findMany({
    where: { id: { not: movieId }, status: "published", deletedAt: null, OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }], AND: [{ OR: [{ unpublishAt: null }, { unpublishAt: { gt: new Date() } }] }], genres: { some: { genreId: { in: genreIds } } } },
    include: catalogueInclude,
    take: 6,
  });
}

export async function getTrendingMovies(limit = 10) {
  await applyPublicationSchedule();
  return prisma.movie.findMany({ where: { status: "published", deletedAt: null, OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }], AND: [{ OR: [{ unpublishAt: null }, { unpublishAt: { gt: new Date() } }] }] }, orderBy: { rating: "desc" }, take: limit, include: catalogueInclude });
}

export async function getAllGenres() {
  return prisma.genre.findMany({ orderBy: { name: "asc" } });
}

// Admin CRUD
export async function createMovie(data: {
  title: string; slug: string; description: string; releaseYear: number;
  duration: number; rating: number; posterUrl: string; backdropUrl?: string;
  language: string; quality: string; type: string; featured: boolean; genreIds: string[];
  originalTitle?: string; releaseDate?: Date; country?: string; director?: string; trailerUrl?: string; status?: string;
  publishAt?: Date; unpublishAt?: Date; featuredFrom?: Date; featuredUntil?: Date; ageRating?: string; seoTitle?: string; metaDescription?: string; seoKeywords?: string; socialImageUrl?: string; canonicalUrl?: string; allowIndexing?: boolean;
  castNames?: string[];
}) {
  const { genreIds, castNames = [], ...rest } = data;
  return prisma.$transaction(async (tx) => {
    const movie = await tx.movie.create({ data: { ...rest, genres: { create: genreIds.map((id) => ({ genreId: id })) } } });
    for (const name of [...new Set(castNames.map((value) => value.trim()).filter(Boolean))]) {
      const actor = await tx.actor.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }) ?? await tx.actor.create({ data: { name } });
      await tx.movieCast.create({ data: { movieId: movie.id, actorId: actor.id } });
    }
    return tx.movie.findUniqueOrThrow({ where: { id: movie.id }, include: movieDetailInclude });
  });
}

export async function updateMovie(id: string, data: Partial<{
  title: string; description: string; releaseYear: number; duration: number;
  rating: number; posterUrl: string; backdropUrl: string; language: string;
  quality: string; featured: boolean; genreIds: string[];
  originalTitle: string; releaseDate: Date | null; country: string; director: string; trailerUrl: string; type: string; status: string;
  publishAt: Date | null; unpublishAt: Date | null; featuredFrom: Date | null; featuredUntil: Date | null; ageRating: string; seoTitle: string; metaDescription: string; seoKeywords: string; socialImageUrl: string; canonicalUrl: string; allowIndexing: boolean;
  slug: string;
  castNames: string[];
}>) {
  const { genreIds, castNames, ...rest } = data;
  return prisma.$transaction(async (tx) => {
    if (genreIds !== undefined) {
      await tx.movieGenre.deleteMany({ where: { movieId: id } });
      if (genreIds.length) await tx.movieGenre.createMany({ data: genreIds.map((genreId) => ({ movieId: id, genreId })) });
    }
    if (castNames !== undefined) {
      await tx.movieCast.deleteMany({ where: { movieId: id } });
      for (const name of [...new Set(castNames.map((value) => value.trim()).filter(Boolean))]) {
        const actor = await tx.actor.findFirst({ where: { name: { equals: name, mode: "insensitive" } } }) ?? await tx.actor.create({ data: { name } });
        await tx.movieCast.create({ data: { movieId: id, actorId: actor.id } });
      }
    }
    return tx.movie.update({ where: { id }, data: rest, include: movieDetailInclude });
  });
}

export async function deleteMovie(id: string) {
  return prisma.movie.update({ where: { id }, data: { status: "trash", deletedAt: new Date(), featured: false } });
}

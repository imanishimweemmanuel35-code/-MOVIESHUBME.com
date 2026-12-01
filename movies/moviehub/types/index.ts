export interface Movie {
  id: string;
  title: string;
  originalTitle?: string | null;
  slug: string;
  description: string;
  releaseYear: number;
  duration: number;
  rating: number;
  releaseDate?: Date | null;
  country?: string | null;
  director?: string | null;
  trailerUrl?: string | null;
  posterUrl: string;
  backdropUrl?: string | null;
  language: string;
  quality: string;
  type: string;
  featured: boolean;
  status: string;
  createdAt: Date;
  genres?: { genre: { id: string; name: string; slug: string } }[];
  cast?: { actor: { id: string; name: string; profileImage?: string | null }; characterName?: string | null }[];
  videoSources?: VideoSource[];
  subtitles?: { id: string; label: string; language: string; format: string; url: string; isDefault: boolean }[];
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface VideoSource {
  id: string;
  provider: string;
  playbackUrl: string;
  downloadUrl?: string | null;
  resolution: string;
  language: string;
  fileSize?: string | null;
  isActive: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

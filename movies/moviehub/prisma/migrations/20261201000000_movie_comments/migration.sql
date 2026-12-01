CREATE TABLE "MovieComment" (
    "id" TEXT NOT NULL,
    "movieId" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MovieComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "MovieComment_movieId_createdAt_idx" ON "MovieComment"("movieId", "createdAt");

ALTER TABLE "MovieComment" ADD CONSTRAINT "MovieComment_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;

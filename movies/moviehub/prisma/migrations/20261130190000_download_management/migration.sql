CREATE TABLE "DownloadServer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "baseUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "capacityBytes" BIGINT,
    "usedBytes" BIGINT NOT NULL DEFAULT 0,
    "bandwidthBytes" BIGINT NOT NULL DEFAULT 0,
    "isBackup" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DownloadServer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DownloadFile" (
    "id" TEXT NOT NULL,
    "movieId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileSize" BIGINT NOT NULL,
    "format" TEXT NOT NULL,
    "quality" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'English',
    "subtitles" TEXT,
    "storagePath" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "accessLevel" TEXT NOT NULL DEFAULT 'registered',
    "maxDownloadAttempts" INTEGER NOT NULL DEFAULT 5,
    "downloadCount" BIGINT NOT NULL DEFAULT 0,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DownloadFile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DownloadLink" (
    "id" TEXT NOT NULL,
    "downloadFileId" TEXT NOT NULL,
    "serverId" TEXT,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DownloadLink_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DownloadLog" (
    "id" TEXT NOT NULL,
    "movieId" TEXT,
    "downloadFileId" TEXT,
    "userId" TEXT,
    "status" TEXT NOT NULL,
    "country" TEXT,
    "bytesDelivered" BIGINT NOT NULL DEFAULT 0,
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    CONSTRAINT "DownloadLog_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DownloadSetting" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "requireRegisteredUsers" BOOLEAN NOT NULL DEFAULT true,
    "defaultMaxDownloadAttempts" INTEGER NOT NULL DEFAULT 5,
    "rateLimitWindowMinutes" INTEGER NOT NULL DEFAULT 60,
    "rateLimitAttempts" INTEGER NOT NULL DEFAULT 5,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DownloadSetting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DownloadServer_name_key" ON "DownloadServer"("name");
CREATE INDEX "DownloadServer_status_idx" ON "DownloadServer"("status");
CREATE INDEX "DownloadFile_movieId_status_createdAt_idx" ON "DownloadFile"("movieId", "status", "createdAt");
CREATE INDEX "DownloadFile_status_deletedAt_idx" ON "DownloadFile"("status", "deletedAt");
CREATE INDEX "DownloadLink_downloadFileId_isActive_idx" ON "DownloadLink"("downloadFileId", "isActive");
CREATE INDEX "DownloadLink_serverId_idx" ON "DownloadLink"("serverId");
CREATE INDEX "DownloadLog_downloadFileId_createdAt_idx" ON "DownloadLog"("downloadFileId", "createdAt");
CREATE INDEX "DownloadLog_status_createdAt_idx" ON "DownloadLog"("status", "createdAt");
CREATE INDEX "DownloadLog_userId_createdAt_idx" ON "DownloadLog"("userId", "createdAt");

ALTER TABLE "DownloadFile" ADD CONSTRAINT "DownloadFile_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DownloadLink" ADD CONSTRAINT "DownloadLink_downloadFileId_fkey" FOREIGN KEY ("downloadFileId") REFERENCES "DownloadFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DownloadLink" ADD CONSTRAINT "DownloadLink_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "DownloadServer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DownloadLog" ADD CONSTRAINT "DownloadLog_movieId_fkey" FOREIGN KEY ("movieId") REFERENCES "Movie"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DownloadLog" ADD CONSTRAINT "DownloadLog_downloadFileId_fkey" FOREIGN KEY ("downloadFileId") REFERENCES "DownloadFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DownloadLog" ADD CONSTRAINT "DownloadLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

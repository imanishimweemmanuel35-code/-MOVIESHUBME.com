ALTER TABLE "DownloadFile" ADD COLUMN "storageServerId" TEXT;

CREATE INDEX "DownloadFile_storageServerId_idx" ON "DownloadFile"("storageServerId");

ALTER TABLE "DownloadFile" ADD CONSTRAINT "DownloadFile_storageServerId_fkey"
FOREIGN KEY ("storageServerId") REFERENCES "DownloadServer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import DownloadFileForm from "@/components/admin/DownloadFileForm";

export const metadata = { title: "Add download" };

export default async function NewDownloadPage({ searchParams }: { searchParams: Promise<{ replace?: string; movieId?: string; episodeId?: string }> }) {
  await requireAdmin();
  const { replace, movieId, episodeId } = await searchParams;
  const [titles, servers, oldFile] = await Promise.all([prisma.movie.findMany({ where: { deletedAt: null, status: { not: "trash" } }, select: { id: true, title: true, type: true }, orderBy: { title: "asc" } }), prisma.downloadServer.findMany({ select: { id: true, name: true, status: true }, orderBy: { name: "asc" } }), replace ? prisma.downloadFile.findFirst({ where: { id: replace, deletedAt: null }, include: { storageServer: true, links: { where: { isActive: true }, orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }] } } }) : null]);
  const replacement = oldFile ? { id: oldFile.id, movieId: oldFile.movieId, fileName: oldFile.fileName, fileSize: oldFile.fileSize.toString(), format: oldFile.format, quality: oldFile.quality, language: oldFile.language, subtitles: oldFile.subtitles || "", status: oldFile.status, maxDownloadAttempts: oldFile.maxDownloadAttempts, accessLevel: oldFile.accessLevel, primaryUrl: oldFile.links[0]?.url || "", primaryLabel: oldFile.links[0]?.label || "Primary link", alternativeUrl: oldFile.links[1]?.url || "", alternativeLabel: oldFile.links[1]?.label || "Alternative link", serverId: oldFile.storageServerId || oldFile.links[0]?.serverId || "" } : null;
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">AUTHORIZED DELIVERY</div><h1>{replacement ? "Replace a download" : "Add a download"}</h1><p>{replacement ? "Register the new authorized file. The existing record will be archived after the replacement is saved." : "Upload an owned file to private storage or register a licensed HTTPS source."}</p></div></div>{replace && !replacement && <p className="admin-error">This download record could not be found or is already archived.</p>}<DownloadFileForm titles={titles} servers={servers} replacement={replacement} initialMovieId={movieId} initialEpisodeId={episodeId}/></div>;
}

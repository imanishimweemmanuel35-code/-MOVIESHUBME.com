import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/database";
import RequestTable from "@/components/admin/RequestTable";

export const metadata = { title: "Movie requests" };

export default async function RequestsPage() {
  await requireAdmin();
  const requests = await prisma.movieRequest.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">COMMUNITY REQUESTS</div><h1>Movie requests</h1><p>{requests.length} requests · review titles and update their status.</p></div></div><RequestTable requests={requests}/><div className="admin-callout"><b>Queue workflow.</b> Mark requests in review while sourcing them, fulfilled after adding the title, or declined when they cannot be fulfilled.</div></div>;
}

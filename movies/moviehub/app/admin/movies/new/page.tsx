import MovieEditorForm from "@/components/admin/MovieEditorForm";
import { requireAdmin } from "@/lib/admin";
import { getAllGenres } from "@/lib/movies";

export const metadata = { title: "Add a title" };

export default async function NewMoviePage() {
  await requireAdmin();
  const genres = await getAllGenres();
  return <div><div className="admin-page-head"><div><div className="admin-eyebrow">CONTENT MANAGEMENT</div><h1>Add a movie or series</h1><p>Save as a draft or publish directly to the public catalogue.</p></div></div><MovieEditorForm genres={genres}/></div>;
}

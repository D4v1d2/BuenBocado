import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ModerationQueue } from "@/components/ModerationQueue";

export const dynamic = "force-dynamic";
export const metadata = { title: "Moderación", robots: { index: false, follow: false } };

export default async function ModerationPage() {
  const supabase = await createClient();
  if (!supabase) redirect("/login?next=%2Fmoderacion");
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login?next=%2Fmoderacion");

  const { data: isStaff, error: roleError } = await supabase.rpc("is_staff");
  if (roleError || !isStaff) notFound();

  const [recommendationsResult, reviewsResult] = await Promise.all([
    supabase
      .from("recommendations")
      .select("id, user_id, category_id, name, neighborhood, address, price_level, rating, review, photos_consent, created_at, category:place_categories(name), photos:recommendation_photos(storage_path, alt_text, display_order)")
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
    supabase
      .from("reviews")
      .select("id, place_id, rating, body, created_at, place:places(name, slug)")
      .eq("status", "pending")
      .order("created_at", { ascending: true }),
  ]);
  const { data, error } = recommendationsResult;
  const { data: pendingReviews, error: reviewError } = reviewsResult;

  const paths = [...new Set((data || []).flatMap((item) => (item.photos || []).map((photo) => photo.storage_path)))];
  const { data: signedPhotos } = paths.length
    ? await supabase.storage.from("recommendation-photos").createSignedUrls(paths, 3600)
    : { data: [] };
  const urls = new Map((signedPhotos || []).filter((photo) => photo.signedUrl).map((photo) => [photo.path, photo.signedUrl]));
  const items = (data || []).map((item) => ({
    ...item,
    photos: (item.photos || []).map((photo) => ({ ...photo, url: urls.get(photo.storage_path) })).filter((photo) => photo.url),
  }));

  return (
    <section className="container page-section">
      <div className="page-heading">
        <span className="eyebrow">BuenBocado · Equipo</span>
        <h1>Revisar recomendaciones.</h1>
        <p>Las aprobadas se publican en el catálogo; las rechazadas conservan el motivo para su autor.</p>
      </div>
      {error || reviewError
        ? <p className="error-message" role="alert">No pudimos cargar la fila de revisión.</p>
        : <ModerationQueue initialItems={items} initialReviews={pendingReviews || []} />}
    </section>
  );
}

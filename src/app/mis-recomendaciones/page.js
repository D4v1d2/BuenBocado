import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppLink as Link } from "@/components/AppLink";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Mis recomendaciones",
  robots: { index: false, follow: false },
};

const statusLabels = {
  pending: "En revisión",
  approved: "Aprobada",
  rejected: "Necesita cambios",
  withdrawn: "Retirada",
};

export default async function MyRecommendationsPage() {
  const supabase = await createClient();
  if (!supabase) {
    return (
      <section className="container page-section empty-state">
        <h1>Configura Supabase</h1>
        <p>Agrega las variables de Supabase para consultar tus recomendaciones.</p>
      </section>
    );
  }

  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) redirect("/login?next=%2Fmis-recomendaciones");

  const [{ data, error }, { data: ownReviews, error: reviewError }, { data: isStaff }] = await Promise.all([
    supabase
      .from("recommendations")
      .select("id, name, neighborhood, address, specialty, hours_text, phone, website_url, review, status, moderation_note, created_at, category:place_categories(name)")
      .eq("user_id", authData.user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("reviews")
      .select("id, rating, body, status, moderation_note, created_at, place:places(name, slug)")
      .eq("user_id", authData.user.id)
      .order("created_at", { ascending: false }),
    supabase.rpc("is_staff"),
  ]);

  return (
    <section className="container page-section">
      <div className="page-heading">
        <span className="eyebrow">Tu participación</span>
        <h1>Mis recomendaciones.</h1>
        <p>Revisa el estado de los lugares que enviaste a la comunidad.</p>
        {isStaff && <Link className="button button-outline" href="/moderacion">Abrir moderación</Link>}
      </div>
      {error ? (
        <p className="error-message" role="alert">No pudimos cargar tus recomendaciones. Inténtalo de nuevo.</p>
      ) : data?.length ? (
        <div className="recommendation-list">
          {data.map((item) => {
            const category = Array.isArray(item.category) ? item.category[0] : item.category;
            return (
              <article className="recommendation-item" key={item.id}>
                <div>
                  <span className={`recommendation-status status-${item.status}`}>
                    {statusLabels[item.status] || item.status}
                  </span>
                  <h2>{item.name}</h2>
                  <p>{category?.name || "Categoría"} · {item.neighborhood}</p>
                  {item.specialty && <p>Especialidad: {item.specialty}</p>}
                  {item.hours_text && <p>Horarios: {item.hours_text}</p>}
                  {item.address && <p>Dirección: {item.address}</p>}
                  {item.phone && <p>Teléfono público: {item.phone}</p>}
                  {item.website_url && <p><a href={item.website_url} target="_blank" rel="noreferrer">Sitio o redes</a></p>}
                  {item.moderation_note && <p className="moderation-note">{item.moderation_note}</p>}
                </div>
                <time dateTime={item.created_at}>
                  {new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" }).format(new Date(item.created_at))}
                </time>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon"><Icon name="plus" size={34} /></span>
          <h2>Aún no has enviado recomendaciones</h2>
          <p>Cuando envíes un lugar, aquí podrás seguir su revisión.</p>
          <Link className="button button-primary" href="/recomendar">Recomendar un lugar</Link>
        </div>
      )}
      {reviewError ? (
        <p className="error-message" role="alert">No pudimos cargar tus reseñas.</p>
      ) : ownReviews?.length ? (
        <section className="recommendation-list review-history">
          <h2>Mis reseñas</h2>
          {ownReviews.map((review) => {
            const place = Array.isArray(review.place) ? review.place[0] : review.place;
            return (
              <article className="recommendation-item" key={review.id}>
                <div>
                  <span className={`recommendation-status status-${review.status}`}>
                    {statusLabels[review.status] || review.status}
                  </span>
                  <h2>{place?.name || "Lugar"} · {review.rating}/5</h2>
                  <p>{review.body}</p>
                  {review.moderation_note && <p className="moderation-note">{review.moderation_note}</p>}
                </div>
              </article>
            );
          })}
        </section>
      ) : null}
    </section>
  );
}

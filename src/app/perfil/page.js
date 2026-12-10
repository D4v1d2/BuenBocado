import { redirect } from "next/navigation";
import { AppLink as Link } from "@/components/AppLink";
import { Icon } from "@/components/Icon";
import { ProfileForm } from "@/components/ProfileForm";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Mi perfil",
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const supabase = await createClient();
  if (!supabase) redirect("/login?next=%2Fperfil");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=%2Fperfil");

  const [{ data: profile }, { data: isStaff }, favorites, recommendations, reviews] = await Promise.all([
    supabase.from("profiles").select("display_name, avatar_url, created_at").eq("id", user.id).maybeSingle(),
    supabase.rpc("is_staff"),
    supabase.from("favorites").select("place_id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("recommendations").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    supabase.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", user.id),
  ]);
  const displayName = profile?.display_name || user.user_metadata?.display_name || user.email?.split("@")[0] || "Comensal";
  const createdAt = profile?.created_at || user.created_at;
  const createdAtLabel = createdAt
    ? new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeZone: "America/Mexico_City" }).format(new Date(createdAt))
    : "—";
  const stats = [
    { icon: "heart", label: "Lugares guardados", count: favorites.error ? null : favorites.count, href: "/guardados" },
    { icon: "plus", label: "Recomendaciones", count: recommendations.error ? null : recommendations.count, href: "/mis-recomendaciones" },
    { icon: "star", label: "Reseñas", count: reviews.error ? null : reviews.count, href: "/mis-recomendaciones" },
  ];

  return (
    <section className="container page-section">
      <div className="profile-heading">
        <div className="page-heading">
          <span className="eyebrow">TU ESPACIO EN BUENBOCADO</span>
          <h1>Hola, {displayName}.</h1>
          <p>Tu perfil reúne tus favoritos y todo lo que compartes con la comunidad.</p>
        </div>
        <Link className="button button-primary" href="/recomendar">＋ Recomendar un lugar</Link>
      </div>
      <div className="profile-stats" aria-label="Tu actividad">
        {stats.map((stat) => (
          <Link className="profile-stat" href={stat.href} key={stat.label}>
            <span className="profile-stat-icon"><Icon name={stat.icon} size={19} /></span>
            <span className="profile-stat-copy"><strong>{stat.count ?? "—"}</strong><small>{stat.label}</small></span>
            <span className="profile-stat-arrow" aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>
      <div className="profile-content-grid">
        <section className="profile-panel">
          <div className="profile-panel-heading">
            <span className="eyebrow">INFORMACIÓN PERSONAL</span>
            <h2>Tu perfil</h2>
            <p>Elige cómo quieres aparecer cuando recomiendas o reseñas un lugar.</p>
          </div>
          <ProfileForm userId={user.id} initialName={displayName} initialAvatarUrl={profile?.avatar_url} email={user.email} createdAtLabel={createdAtLabel} />
        </section>
        <aside className="profile-quick-links">
          <span className="eyebrow">ACCESOS RÁPIDOS</span>
          <h2>Tu actividad</h2>
          <Link href="/mis-recomendaciones"><span className="quick-link-icon"><Icon name="plus" size={19} /></span><span><strong>Mis aportaciones</strong><small>Revisa recomendaciones y reseñas</small></span><span aria-hidden="true">→</span></Link>
          <Link href="/guardados"><span className="quick-link-icon"><Icon name="heart" size={19} /></span><span><strong>Lugares guardados</strong><small>Vuelve a tus próximos antojos</small></span><span aria-hidden="true">→</span></Link>
          {isStaff && <Link href="/moderacion"><span className="quick-link-icon"><Icon name="check" size={19} /></span><span><strong>Moderación</strong><small>Gestiona aportaciones pendientes</small></span><span aria-hidden="true">→</span></Link>}
          <div className="profile-member-note"><span aria-hidden="true">✳</span><p>En BuenBocado, cada recomendación ayuda a descubrir un nuevo favorito.</p></div>
        </aside>
      </div>
    </section>
  );
}

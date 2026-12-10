import { redirect } from "next/navigation";
import { AppLink as Link } from "@/components/AppLink";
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

  const [{ data: profile }, { data: isStaff }] = await Promise.all([
    supabase.from("profiles").select("display_name, created_at").eq("id", user.id).maybeSingle(),
    supabase.rpc("is_staff"),
  ]);

  return (
    <section className="container page-section">
      <div className="page-heading">
        <span className="eyebrow">Tu cuenta</span>
        <h1>Mi perfil.</h1>
        <p>Administra cómo aparece tu nombre en la comunidad y consulta tu actividad.</p>
      </div>
      <ProfileForm userId={user.id} initialName={profile?.display_name} email={user.email} createdAt={profile?.created_at || user.created_at} />
      <div className="profile-links">
        <Link className="button button-outline" href="/mis-recomendaciones">Mis recomendaciones y reseñas</Link>
        {isStaff && <Link className="button button-outline" href="/moderacion">Abrir moderación</Link>}
      </div>
    </section>
  );
}

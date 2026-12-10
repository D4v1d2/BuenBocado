import { PlaceExplorer } from "@/components/PlaceExplorer";
import { getPublicPlaces, hasSupabaseConfig } from "@/lib/supabase/places";
export const metadata = {
  title: "Mis guardados",
  description: "Consulta tus lugares favoritos de BuenBocado.",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const places = await getPublicPlaces();
  const accountSync = hasSupabaseConfig();
  return (
    <section className="container page-section">
      <div className="page-heading">
        <span className="eyebrow">Para volver con hambre</span>
        <h1>Tus lugares guardados.</h1>
        <p>{accountSync
          ? "Tus lugares guardados se sincronizan con tu cuenta al iniciar sesión. Sin cuenta, quedan en este navegador."
          : "Tu lista de antojos queda guardada en este navegador."}</p>
      </div>
      <PlaceExplorer places={places} savedOnly />
    </section>
  );
}

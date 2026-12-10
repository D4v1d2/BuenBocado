import { PlaceExplorer } from "@/components/PlaceExplorer";
import { getCategories, getPublicPlaces, hasSupabaseConfig } from "@/lib/supabase/places";
export const metadata = {
  title: "Explorar lugares",
  description: "Busca restaurantes, cafeterías y comida local en Villahermosa, Tabasco.",
  alternates: { canonical: "/explorar" },
};
export default async function ExplorePage({ searchParams }) {
  const [categories, places] = await Promise.all([getCategories(), getPublicPlaces()]);
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const category = categories.some((item) => item.name === params.categoria)
    ? params.categoria
    : "";
  return (
    <section className="container page-section">
      <div className="page-heading">
        <span className="eyebrow">Un lugar para cada antojo</span>
        <h1>Descubre tu próximo bocado.</h1>
        <p>
          Busca, elige y encuentra pequeños lugares con mucho sabor en
          Villahermosa.
        </p>
      </div>
      {!hasSupabaseConfig() && (
        <div className="demo-note">
          Catálogo de ejemplo · Lugares, calificaciones y reseñas ficticios.
        </div>
      )}
      <PlaceExplorer
        key={`${query}:${category}`}
        places={places}
        categories={categories}
        initialQuery={query}
        initialCategory={category}
      />
    </section>
  );
}

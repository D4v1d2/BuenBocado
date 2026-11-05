import { PlaceExplorer } from "@/components/PlaceExplorer";
import { categories, places } from "@/lib/places";
export const metadata = { title: "Explorar lugares" };
export default async function ExplorePage({ searchParams }) {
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
      <div className="demo-note">
        Catálogo de ejemplo · Lugares, calificaciones y reseñas ficticios.
      </div>
      <PlaceExplorer
        key={`${query}:${category}`}
        places={places}
        initialQuery={query}
        initialCategory={category}
      />
    </section>
  );
}

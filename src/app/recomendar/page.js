import { RecommendationForm } from "@/components/RecommendationForm";
import { getCategories } from "@/lib/supabase/places";
export const metadata = {
  title: "Recomendar un lugar",
  description: "Comparte un lugar para comer en Villahermosa y ayuda a la comunidad a descubrirlo.",
  robots: { index: false, follow: false },
};
export default async function RecommendPage() {
  const categories = await getCategories();
  return (
    <section className="container page-section form-page">
      <div className="page-heading">
        <span className="eyebrow">Tu hallazgo merece compartirse</span>
        <h1>
          Un buen lugar empieza
          <br />
          con una recomendación.
        </h1>
        <p>Cuéntanos de ese rincón al que siempre quieres volver.</p>
      </div>
      <RecommendationForm categories={categories} />
    </section>
  );
}

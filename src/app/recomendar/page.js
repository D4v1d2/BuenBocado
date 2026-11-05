import { RecommendationForm } from "@/components/RecommendationForm";
export const metadata = {
  title: "Recomendar un lugar",
  robots: { index: false, follow: false },
};
export default function RecommendPage() {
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
      <RecommendationForm />
    </section>
  );
}

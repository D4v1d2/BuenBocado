import { PlaceExplorer } from "@/components/PlaceExplorer";
import { places } from "@/lib/places";
export const metadata = {
  title: "Mis guardados",
  robots: { index: false, follow: false },
};
export default function SavedPage() {
  return (
    <section className="container page-section">
      <div className="page-heading">
        <span className="eyebrow">Para volver con hambre</span>
        <h1>Tus lugares guardados.</h1>
        <p>
          Tu lista de antojos, guardada en este navegador. Por ahora no se
          sincroniza entre dispositivos.
        </p>
      </div>
      <PlaceExplorer places={places} savedOnly />
    </section>
  );
}

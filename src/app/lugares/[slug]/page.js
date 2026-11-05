import Image from "next/image";
import { AppLink as Link } from "@/components/AppLink";
import { notFound } from "next/navigation";
import { places } from "@/lib/places";
import { Icon } from "@/components/Icon";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ShareButton } from "@/components/ShareButton";
export function generateStaticParams() {
  return places.map((place) => ({ slug: place.slug }));
}
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const place = places.find((item) => item.slug === slug);
  return {
    title: place?.name || "Lugar no encontrado",
    description: place?.description,
  };
}
export default async function PlacePage({ params }) {
  const { slug } = await params;
  const place = places.find((item) => item.slug === slug);
  if (!place) notFound();
  return (
    <article className="container page-section detail-page">
      <Link href="/explorar" className="text-link back-link">
        <Icon name="back" size={18} />
        Volver a explorar
      </Link>
      <div className="detail-photo">
        <Image
          src={place.image}
          alt={place.imageAlt}
          fill
          sizes="(max-width: 760px) 100vw, 1100px"
          preload
        />
        <span className="place-badge">{place.badge}</span>
      </div>
      <div className="detail-layout">
        <div>
          <span className="eyebrow">
            {place.category} · {place.neighborhood}
          </span>
          <h1>{place.name}</h1>
          <div className="detail-rating">
            <span className="rating">
              <Icon name="star" size={18} />
              {place.rating.toFixed(1)}
            </span>
            <span>{place.reviewCount} reseñas de ejemplo</span>
          </div>
          <p className="detail-description">{place.description}</p>
          <div className="demo-note">
            <Icon name="info" size={18} />
            Este lugar es ficticio y forma parte del catálogo de demostración.
          </div>
          <h2>El bocado que tienes que probar</h2>
          <p>{place.specialty}</p>
          <div className="tip-box">
            <Icon name="utensils" size={24} />
            <div>
              <strong>Un consejo para tu visita</strong>
              <p>{place.tip}</p>
            </div>
          </div>
          <h2>Lo que dice la comunidad</h2>
          <div className="review-card">
            <div className="review-header">
              <span className="avatar">{place.reviewer[0]}</span>
              <div>
                <strong>{place.reviewer}</strong>
                <small>Reseña ilustrativa</small>
              </div>
              <span className="rating">
                <Icon name="star" size={15} />
                {place.rating.toFixed(1)}
              </span>
            </div>
            <p>{place.review}</p>
          </div>
        </div>
        <aside className="detail-sidebar">
          <h2>Planea tu próximo bocado</h2>
          <div className="info-row">
            <Icon name="pin" />
            <div>
              <strong>Zona</strong>
              <p>
                {place.address}, {place.city}
              </p>
            </div>
          </div>
          <div className="info-row">
            <Icon name="clock" />
            <div>
              <strong>Horario</strong>
              <p>{place.hours}</p>
            </div>
          </div>
          <div className="info-row">
            <span className="price-icon">$</span>
            <div>
              <strong>Presupuesto por persona</strong>
              <p>
                {place.priceRange} · {"$".repeat(place.price)}
              </p>
            </div>
          </div>
          <div className="detail-actions">
            <FavoriteButton place={place} extended />
            <ShareButton title={place.name} />
          </div>
          <p className="sidebar-note">
            Los datos son ejemplos para probar la app. No corresponden a un
            establecimiento verificado.
          </p>
        </aside>
      </div>
    </article>
  );
}

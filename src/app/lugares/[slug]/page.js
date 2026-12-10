import Image from "next/image";
import { AppLink as Link } from "@/components/AppLink";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ShareButton } from "@/components/ShareButton";
import { ReviewForm } from "@/components/ReviewForm";
import { getPublicPlaceBySlug, getPublicReviews, hasSupabaseConfig } from "@/lib/supabase/places";
import { JsonLd } from "@/components/JsonLd";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const place = await getPublicPlaceBySlug(slug);
  return {
    title: place?.name || "Lugar no encontrado",
    description: place?.description || "Lugar recomendado por la comunidad de BuenBocado en Villahermosa, Tabasco.",
    alternates: { canonical: `/lugares/${slug}` },
    openGraph: place ? {
      type: "article",
      title: `${place.name} · BuenBocado`,
      description: place.description,
      url: `https://buen-bocado-seven.vercel.app/lugares/${slug}`,
      images: [{ url: place.image, alt: place.imageAlt }],
    } : undefined,
  };
}
export default async function PlacePage({ params }) {
  const { slug } = await params;
  const place = await getPublicPlaceBySlug(slug);
  if (!place) notFound();
  const databaseMode = hasSupabaseConfig();
  const reviews = databaseMode ? await getPublicReviews(place.id) : [];
  return (
    <article className="container page-section detail-page">
      {databaseMode && <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Restaurant",
        name: place.name,
        url: `https://buen-bocado-seven.vercel.app/lugares/${place.slug}`,
        image: place.image,
        description: place.description,
        servesCuisine: place.category,
        telephone: place.phone || undefined,
        priceRange: place.priceRange,
        address: {
          "@type": "PostalAddress",
          streetAddress: place.address || undefined,
          addressLocality: place.city || "Villahermosa",
          addressRegion: "Tabasco",
          addressCountry: "MX",
        },
        ...(place.reviewCount ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: place.rating,
            reviewCount: place.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        } : {}),
      }} />}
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
          loading="eager"
          fetchPriority="high"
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
                {place.reviewCount ? place.rating.toFixed(1) : "—"}
            </span>
            <span>
              {place.reviewCount} {databaseMode ? "reseñas" : "reseñas de ejemplo"}
            </span>
          </div>
          <p className="detail-description">{place.description}</p>
          {!databaseMode && (
            <div className="demo-note">
              <Icon name="info" size={18} />
              Este lugar es ficticio y forma parte del catálogo de demostración.
            </div>
          )}
          {place.specialty && <><h2>El bocado que tienes que probar</h2><p>{place.specialty}</p></>}
          {place.tip && (
            <div className="tip-box">
              <Icon name="utensils" size={24} />
              <div>
                <strong>Un consejo para tu visita</strong>
                <p>{place.tip}</p>
              </div>
            </div>
          )}
          <h2>Lo que dice la comunidad</h2>
          {databaseMode ? (
            reviews.length ? reviews.map((review) => (
              <div className="review-card" key={review.id}>
                <div className="review-header">
                  <span className="avatar">{review.author[0]}</span>
                  <div><strong>{review.author}</strong><small>Aprobada por moderación</small></div>
                  <span className="rating"><Icon name="star" size={15} />{review.rating}</span>
                </div>
                <p>{review.body}</p>
              </div>
            )) : <p className="review-form-note">Aún no hay reseñas aprobadas. Puedes ser la primera persona.</p>
          ) : (
            <div className="review-card">
              <div className="review-header">
                <span className="avatar">{place.reviewer[0]}</span>
                <div><strong>{place.reviewer}</strong><small>Reseña ilustrativa</small></div>
                <span className="rating"><Icon name="star" size={15} />{place.rating.toFixed(1)}</span>
              </div>
              <p>{place.review}</p>
            </div>
          )}
          {databaseMode && <ReviewForm placeId={place.id} slug={slug} />}
        </div>
        <aside className="detail-sidebar">
          <h2>Planea tu próximo bocado</h2>
          <div className="info-row">
            <Icon name="pin" />
            <div>
              <strong>Zona</strong>
              <p>
                {place.address ? `${place.address}, ` : ""}{place.neighborhood}, {place.city}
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
          {place.phone && <div className="info-row">
            <Icon name="pin" />
            <div><strong>Teléfono</strong><p><a href={`tel:${place.phone}`}>{place.phone}</a></p></div>
          </div>}
          {place.websiteUrl && <div className="info-row">
            <Icon name="share" />
            <div><strong>Sitio o redes</strong><p><a href={place.websiteUrl} target="_blank" rel="noreferrer">Abrir enlace</a></p></div>
          </div>}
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
          {!databaseMode && <p className="sidebar-note">
            Los datos son ejemplos para probar la app. No corresponden a un
            establecimiento verificado.
          </p>}
        </aside>
      </div>
    </article>
  );
}

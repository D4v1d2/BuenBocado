import Image from "next/image";
import { AppLink as Link } from "@/components/AppLink";
import { Icon } from "@/components/Icon";
import { PlaceCard } from "@/components/PlaceCard";
import { getCategories, getPublicPlaces, hasSupabaseConfig } from "@/lib/supabase/places";
import { JsonLd } from "@/components/JsonLd";

export const metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const [categories, places] = await Promise.all([getCategories(), getPublicPlaces()]);
  const databaseMode = hasSupabaseConfig();
  return (
    <>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "Organization",
        name: "BuenBocado",
        url: "https://buen-bocado-seven.vercel.app",
        description: "Comunidad para descubrir y recomendar pequeños lugares para comer en Villahermosa, Tabasco.",
        areaServed: { "@type": "City", name: "Villahermosa" },
      }} />
      <section className="hero container">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="tiny-dot" /> De la comunidad, para tu antojo
          </span>
          <h1>
            Los mejores bocados
            <br />
            están <em>más cerca.</em>
          </h1>
          <p>
            Descubre esa fondita, los tacos de la esquina y los lugares que
            merecen ser compartidos.
          </p>
          <form action="/explorar" className="search-box" role="search">
            <Icon name="search" />
            <label className="sr-only" htmlFor="home-search">
              Busca un lugar, comida o colonia
            </label>
            <input
              id="home-search"
              name="q"
              placeholder="¿Qué se te antoja hoy?"
              maxLength={100}
            />
            <button className="button button-primary" type="submit">
              Explorar <Icon name="arrow" />
            </button>
          </form>
          <div className="hero-footnote">
            <Icon name="pin" size={16} /> Empezamos en Villahermosa, Tabasco{" "}
            <span>·</span> Hecho para descubrir
          </div>
        </div>
        <div className="hero-visual">
          <Image
            src="/images/tacos.jpg"
            alt="Tacos servidos con vegetales y limón, fotografía ilustrativa"
            fill
            sizes="(max-width: 640px) 100vw, 48vw"
            loading="eager"
            fetchPriority="high"
          />
          <span className="image-label">Un buen antojo comienza aquí</span>
          <div className="hero-sticker">
            <span className="sticker-icon">
              <Icon name="heart" />
            </span>
            <div>
              <strong>Los pequeños lugares.</strong>
              <span>Las grandes recomendaciones.</span>
            </div>
          </div>
          <span className="hero-decoration" aria-hidden="true">
            ✳
          </span>
        </div>
      </section>
      <section
        className="container category-section"
        aria-labelledby="categories-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">Sigue tu antojo</span>
            <h2 id="categories-title">¿Qué vamos a comer?</h2>
          </div>
          <Link href="/explorar" className="text-link">
            Ver todo <Icon name="arrow" size={18} />
          </Link>
        </div>
        <div className="category-grid">
          {categories.map((category) => (
            <Link
              className="category-card"
              href={`/explorar?categoria=${encodeURIComponent(category.name)}`}
              key={category.name}
            >
              <span
                className={`category-symbol ${category.color}`}
                aria-hidden="true"
              >
                {category.symbol}
              </span>
              <strong>{category.name}</strong>
              <span>{category.description}</span>
            </Link>
          ))}
        </div>
      </section>
      <section
        className="container places-section"
        aria-labelledby="places-title"
      >
        <div className="section-heading">
          <div>
            <span className="eyebrow">De boca en boca</span>
            <h2 id="places-title">Tu próximo lugar favorito</h2>
            <p>Un vistazo a lo que podrás descubrir con BuenBocado.</p>
          </div>
          <Link href="/explorar" className="text-link">
            Explorar lugares <Icon name="arrow" size={18} />
          </Link>
        </div>
        {!databaseMode && (
          <div className="demo-note">
            <Icon name="info" size={17} />
            <span>
              Catálogo de ejemplo: los nombres, reseñas y datos son ficticios; las
              fotografías son ilustrativas.
            </span>
          </div>
        )}
        {places.length ? (
          <div className="places-grid">
            {places.slice(0, 3).map((place) => (
              <PlaceCard place={place} key={place.id} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Aún no hay lugares publicados</h2>
            <p>Envía una recomendación y aparecerá aquí cuando la comunidad la revise.</p>
            <Link className="button button-outline" href="/recomendar">
              Recomendar un lugar <Icon name="arrow" size={18} />
            </Link>
          </div>
        )}
      </section>
      <section className="community-banner container">
        <div className="community-art" aria-hidden="true">
          <Icon name="utensils" size={62} />
          <span>✦</span>
        </div>
        <div>
          <span className="eyebrow">
            Las buenas recomendaciones se comparten
          </span>
          <h2>
            ¿Conoces un lugar que merece
            <br />
            más de una visita?
          </h2>
          <p>Guarda tu recomendación y ayúdanos a dar el primer bocado.</p>
        </div>
        <Link className="button button-outline" href="/recomendar">
          <Icon name="plus" size={18} /> Recomendar un lugar
        </Link>
        <a
          className="whatsapp-share"
          href={`https://wa.me/?text=${encodeURIComponent(`Descubre lugares para comer en Villahermosa con BuenBocado: https://buen-bocado-seven.vercel.app`)}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Compartir BuenBocado por WhatsApp"
        >
          <Icon name="share" size={18} /> Compartir por WhatsApp
        </a>
      </section>
    </>
  );
}

import Image from "next/image";
import { AppLink as Link } from "./AppLink";
import { Icon } from "./Icon";
import { FavoriteButton } from "./FavoriteButton";
export function PlaceCard({ place, priority = false }) {
  return (
    <article className="place-card">
      <div className="place-photo">
        <Link
          href={`/lugares/${place.slug}`}
          prefetch={false}
          tabIndex={-1}
          aria-hidden="true"
        >
          <Image
            src={place.image}
            alt={place.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1000px) 50vw, 33vw"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
          />
        </Link>
        <span className="place-badge">{place.badge}</span>
        <FavoriteButton place={place} />
      </div>
      <div className="place-content">
        <div className="place-meta">
          <span>{place.category}</span>
          <span className="rating">
            <Icon name="star" size={15} />
            {place.rating.toFixed(1)} <small>({place.reviewCount})</small>
          </span>
        </div>
        <h3>
          <Link href={`/lugares/${place.slug}`} prefetch={false}>
            {place.name}
          </Link>
        </h3>
        <p className="place-location">
          <Icon name="pin" size={15} />
          {place.neighborhood}, {place.city}
        </p>
        <div className="place-bottom">
          <span>
            <strong>{"$".repeat(place.price)}</strong>
            <span className="price-muted">{"$".repeat(3 - place.price)}</span>
            <span className="dot-separator">·</span>
            {place.priceRange} por persona
          </span>
          <Link
            href={`/lugares/${place.slug}`}
            prefetch={false}
            aria-label={`Ver ${place.name}`}
          >
            <Icon name="arrow" size={18} />
          </Link>
        </div>
      </div>
    </article>
  );
}

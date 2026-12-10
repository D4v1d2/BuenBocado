"use client";
import { useState } from "react";
import { AppLink as Link } from "./AppLink";
import { categories as defaultCategories, filterPlaces } from "@/lib/places";
import { useFavorites } from "@/hooks/useFavorites";
import { PlaceCard } from "./PlaceCard";
import { Icon } from "./Icon";
export function PlaceExplorer({
  places,
  categories = defaultCategories,
  initialQuery = "",
  initialCategory = "",
  savedOnly = false,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [price, setPrice] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [sort, setSort] = useState("recommended");
  const { favorites, ready: favoritesReady } = useFavorites();
  const source = savedOnly
    ? places.filter((place) => favorites.includes(place.id))
    : places;
  const results = filterPlaces(source, {
    query,
    category,
    price,
    neighborhood,
  }).sort((a, b) =>
    sort === "price" ? a.price - b.price : b.rating - a.rating,
  );
  const hasFilters = query || category || price || neighborhood;
  function reset() {
    setQuery("");
    setCategory("");
    setPrice("");
    setNeighborhood("");
  }
  return (
    <>
      <div className="explore-search">
        <Icon name="search" />
        <label className="sr-only" htmlFor="explore-search">
          Buscar por lugar, comida o colonia
        </label>
        <input
          id="explore-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Busca un lugar, comida o colonia…"
          maxLength={100}
        />
      </div>
      <div className="filter-chips" aria-label="Tipo de comida">
        <button
          className={!category ? "chip selected" : "chip"}
          onClick={() => setCategory("")}
          aria-pressed={!category}
        >
          Todo se antoja
        </button>
        {categories.map((item) => (
          <button
            className={category === item.name ? "chip selected" : "chip"}
            key={item.name}
            onClick={() => setCategory(item.name)}
            aria-pressed={category === item.name}
          >
            <span aria-hidden="true">{item.symbol}</span> {item.name}
          </button>
        ))}
      </div>
      <div className="filter-bar">
        <div className="filter-selects">
          <label>
            Presupuesto
            <select
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            >
              <option value="">Todos los precios</option>
              <option value="1">$ · Económico</option>
              <option value="2">$$ · Moderado</option>
              <option value="3">$$$ · Especial</option>
            </select>
          </label>
          <label>
            Zona
            <select
              value={neighborhood}
              onChange={(event) => setNeighborhood(event.target.value)}
            >
              <option value="">Todas las colonias</option>
              {[...new Set(places.map((place) => place.neighborhood))].map(
                (value) => (
                  <option key={value}>{value}</option>
                ),
              )}
            </select>
          </label>
        </div>
        <label className="sort-select">
          Ordenar por
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="recommended">Mejor calificación</option>
            <option value="price">Menor presupuesto</option>
          </select>
        </label>
      </div>
      <div className="results-heading">
        <p role="status" aria-live="polite">
          <strong>{results.length}</strong>{" "}
          {results.length === 1
            ? "lugar para descubrir"
            : "lugares para descubrir"}
        </p>
        {hasFilters && (
          <button className="text-link" onClick={reset}>
            Limpiar filtros
          </button>
        )}
      </div>
      {savedOnly && !favoritesReady ? (
        <div className="empty-state" aria-busy="true"><h2>Cargando tus guardados…</h2></div>
      ) : results.length ? (
        <div className="places-grid">
          {results.map((place, index) => (
            <PlaceCard key={place.id} place={place} priority={index === 0} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">
            <Icon name={savedOnly ? "heart" : "search"} size={34} />
          </span>
          <h2>
            {savedOnly && !source.length
              ? "Tu lista empieza con un antojo"
              : "Todavía no encontramos ese bocado"}
          </h2>
          <p>
            {savedOnly && !source.length
              ? "Toca el corazón de un lugar para guardarlo aquí y volver cuando quieras."
              : "Prueba con otra comida o colonia, o limpia los filtros."}
          </p>
          {hasFilters ? (
            <button className="button button-outline" onClick={reset}>
              Limpiar filtros
            </button>
          ) : (
            <Link className="button button-primary" href="/explorar">
              Descubrir lugares <Icon name="arrow" size={18} />
            </Link>
          )}
        </div>
      )}
    </>
  );
}

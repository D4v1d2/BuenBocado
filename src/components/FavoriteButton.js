"use client";
import { useState } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import { Icon } from "./Icon";
export function FavoriteButton({ place, extended = false }) {
  const { favorites, toggle } = useFavorites();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const saved = favorites.includes(place.id);
  return (
    <div className={extended ? "favorite-action" : "favorite-overlay"}>
      <button
        type="button"
        className={`${extended ? "button button-outline" : "icon-button"} ${saved ? "is-saved" : ""}`}
        aria-label={`${saved ? "Quitar de" : "Añadir a"} guardados: ${place.name}`}
        aria-pressed={saved}
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const result = await toggle(place.id);
          setBusy(false);
          setError(result.ok ? "" : "No pudimos guardar. Revisa tu conexión e inténtalo otra vez.");
        }}
      >
        <Icon name="heart" size={20} />
        {extended && (saved ? "Guardado" : "Guardar lugar")}
      </button>
      {error && (
        <span className="favorite-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

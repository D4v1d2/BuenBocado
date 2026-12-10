"use client";

import { useState } from "react";
import Image from "next/image";
import { normalize } from "@/lib/places";
import { createClient } from "@/lib/supabase/client";

function placeSlug(name, id) {
  const base = normalize(name)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72);
  return `${base || "lugar"}-${id.slice(0, 8)}`;
}

export function ModerationQueue({ initialItems, initialReviews }) {
  const [items, setItems] = useState(initialItems);
  const [reviews, setReviews] = useState(initialReviews);
  const [notes, setNotes] = useState({});
  const [reviewNotes, setReviewNotes] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function decide(item, decision) {
    if (decision === "reject" && (notes[item.id]?.trim().length || 0) < 3) {
      setError("Escribe un motivo de al menos 3 caracteres antes de rechazar.");
      return;
    }
    setBusyId(item.id);
    setMessage("");
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase no está disponible.");
      setBusyId(null);
      return;
    }

    const { data: isStaff, error: staffError } = await supabase.rpc("is_staff");
    if (staffError || !isStaff) {
      setError("Tu cuenta ya no tiene permisos para moderar.");
      setBusyId(null);
      return;
    }

    const { error: moderationError } = await supabase.rpc("moderate_recommendation", {
      p_recommendation_id: item.id,
      p_decision: decision,
      p_place_slug: decision === "approve" ? placeSlug(item.name, item.id) : null,
      p_note: notes[item.id]?.trim() || null,
    });
    setBusyId(null);
    if (moderationError) {
      console.error("No se pudo moderar la recomendación", moderationError.message);
      setError("No se pudo guardar la decisión. Puede que otra persona ya haya revisado esta recomendación.");
      return;
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
    setMessage(decision === "approve"
      ? `“${item.name}” se publicó en el catálogo.`
      : `“${item.name}” se rechazó y se guardó el motivo.`);
  }

  async function decideReview(review, decision) {
    if (decision === "reject" && (reviewNotes[review.id]?.trim().length || 0) < 3) {
      setError("Escribe un motivo de al menos 3 caracteres antes de rechazar la reseña.");
      return;
    }
    setBusyId(review.id);
    setMessage("");
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase no está disponible.");
      setBusyId(null);
      return;
    }
    const { data: isStaff, error: staffError } = await supabase.rpc("is_staff");
    if (staffError || !isStaff) {
      setError("Tu cuenta ya no tiene permisos para moderar.");
      setBusyId(null);
      return;
    }
    const { error: moderationError } = await supabase.rpc("moderate_review", {
      p_review_id: review.id,
      p_decision: decision,
      p_note: reviewNotes[review.id]?.trim() || null,
    });
    setBusyId(null);
    if (moderationError) {
      console.error("No se pudo moderar la reseña", moderationError.message);
      setError("No se pudo guardar la decisión. Puede que otra persona ya la haya revisado.");
      return;
    }
    setReviews((current) => current.filter((item) => item.id !== review.id));
    setMessage(decision === "approve" ? "Reseña aprobada." : "Reseña rechazada y motivo guardado.");
  }

  if (!items.length && !reviews.length) {
    return <div className="empty-state"><h2>La fila de revisión está vacía</h2><p>Las nuevas recomendaciones aparecerán aquí.</p></div>;
  }

  return (
    <div className="moderation-list">
      {message && <p className="success-message" role="status">{message}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      {!!items.length && <section className="moderation-section" aria-labelledby="places-review-title">
        <h2 id="places-review-title">Lugares recomendados</h2>
        {items.map((item) => {
        const category = Array.isArray(item.category) ? item.category[0] : item.category;
        return (
          <article className="moderation-card" key={item.id}>
            <div className="moderation-card-heading">
              <div>
                <span className="eyebrow">{category?.name || "Categoría"} · {item.neighborhood}</span>
                <h2>{item.name}</h2>
              </div>
              {item.rating && <span className="rating">★ {item.rating}/5</span>}
            </div>
            {item.address && <p><strong>Dirección:</strong> {item.address}</p>}
            {item.review && <p className="moderation-review">{item.review}</p>}
            {!!item.photos?.length && (
              <div className="moderation-photos">
                {item.photos.map((photo) => (
                  <Image
                    alt={photo.alt_text || `Foto de ${item.name}`}
                    height={160}
                    key={photo.storage_path}
                    src={photo.url}
                    unoptimized
                    width={200}
                  />
                ))}
              </div>
            )}
            <p className="moderation-date">
              Enviada {new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" }).format(new Date(item.created_at))}
              {item.photos_consent ? " · Autorizó fotos" : ""}
            </p>
            <label className="moderation-note-field">
              Nota para la persona que recomendó el lugar
              <textarea
                maxLength={1000}
                onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))}
                placeholder="Opcional al aprobar; explica qué corregir si rechazas."
                rows={2}
                value={notes[item.id] || ""}
              />
            </label>
            <div className="moderation-actions">
              <button className="button button-primary" disabled={busyId === item.id} onClick={() => decide(item, "approve")} type="button">
                {busyId === item.id ? "Guardando…" : "Aprobar y publicar"}
              </button>
              <button className="button button-outline" disabled={busyId === item.id} onClick={() => decide(item, "reject")} type="button">
                Rechazar
              </button>
            </div>
          </article>
        );
        })}
      </section>}
      {!!reviews.length && <section className="moderation-section" aria-labelledby="reviews-review-title">
        <h2 id="reviews-review-title">Reseñas pendientes</h2>
        {reviews.map((review) => {
          const place = Array.isArray(review.place) ? review.place[0] : review.place;
          return (
            <article className="moderation-card" key={review.id}>
              <div className="moderation-card-heading">
                <div>
                  <span className="eyebrow">{place?.name || "Lugar"}</span>
                  <h2>Reseña de la comunidad</h2>
                </div>
                <span className="rating">★ {review.rating}/5</span>
              </div>
              <p className="moderation-review">{review.body}</p>
              <p className="moderation-date">
                Enviada {new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" }).format(new Date(review.created_at))}
              </p>
              <label className="moderation-note-field">
                Motivo de rechazo
                <textarea
                  maxLength={1000}
                  onChange={(event) => setReviewNotes((current) => ({ ...current, [review.id]: event.target.value }))}
                  placeholder="Escribe al menos 3 caracteres si la rechazas."
                  rows={2}
                  value={reviewNotes[review.id] || ""}
                />
              </label>
              <div className="moderation-actions">
                <button className="button button-primary" disabled={busyId === review.id} onClick={() => decideReview(review, "approve")} type="button">
                  {busyId === review.id ? "Guardando…" : "Aprobar reseña"}
                </button>
                <button className="button button-outline" disabled={busyId === review.id} onClick={() => decideReview(review, "reject")} type="button">
                  Rechazar
                </button>
              </div>
            </article>
          );
        })}
      </section>}
    </div>
  );
}

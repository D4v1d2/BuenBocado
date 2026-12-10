"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppLink as Link } from "./AppLink";
import { createClient } from "@/lib/supabase/client";

export function ReviewForm({ placeId, slug }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [rating, setRating] = useState("5");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [websiteTrap, setWebsiteTrap] = useState("");

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (websiteTrap) return;
    setBusy(true);
    setMessage("");
    setError("");
    const supabase = createClient();
    if (!supabase || !user) {
      setBusy(false);
      setError("Inicia sesión para publicar una reseña.");
      return;
    }

    const { error: insertError } = await supabase.from("reviews").insert({
      place_id: placeId,
      user_id: user.id,
      rating: Number(rating),
      body: body.trim(),
      status: "pending",
    });
    setBusy(false);
    if (insertError) {
      setError(
        insertError.code === "23505"
          ? "Ya enviaste una reseña para este lugar."
          : "No pudimos enviar la reseña. Revisa tu conexión e inténtalo de nuevo.",
      );
      return;
    }
    setBody("");
    setMessage("Reseña enviada. Aparecerá después de la revisión.");
    router.refresh();
  }

  if (!user) {
    return (
      <div className="review-form-note">
        <p>Inicia sesión para compartir tu experiencia con la comunidad.</p>
        <Link className="button button-outline" href={`/login?next=${encodeURIComponent(`/lugares/${slug}`)}`}>
          Iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <form className="review-submit-form" onSubmit={submit}>
      <div className="honeypot" aria-hidden="true">
        <label htmlFor={`review-website-${placeId}`}>Sitio web</label>
        <input id={`review-website-${placeId}`} name="website" tabIndex={-1} autoComplete="off" value={websiteTrap} onChange={(event) => setWebsiteTrap(event.target.value)} />
      </div>
      <label htmlFor={`rating-${placeId}`}>Tu calificación</label>
      <select
        id={`rating-${placeId}`}
        onChange={(event) => setRating(event.target.value)}
        value={rating}
      >
        {[5, 4, 3, 2, 1].map((value) => (
          <option key={value} value={value}>{value} {value === 1 ? "estrella" : "estrellas"}</option>
        ))}
      </select>
      <label htmlFor={`review-${placeId}`}>Cuéntanos cómo te fue</label>
      <textarea
        id={`review-${placeId}`}
        maxLength={2000}
        minLength={10}
        onChange={(event) => setBody(event.target.value)}
        required
        rows={4}
        value={body}
      />
      {message && <p className="success-message" role="status">{message}</p>}
      {error && <p className="error-message" role="alert">{error}</p>}
      <button className="button button-primary" disabled={busy || body.trim().length < 10}>
        {busy ? "Enviando…" : "Enviar reseña"}
      </button>
    </form>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function ProfileForm({ userId, initialName, initialAvatarUrl, email, createdAtLabel }) {
  const router = useRouter();
  const [name, setName] = useState(initialName || "Comensal");
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl || "");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  let safeAvatarUrl = "";
  try {
    const parsedAvatarUrl = new URL(avatarUrl.trim());
    if (parsedAvatarUrl.protocol === "https:") safeAvatarUrl = parsedAvatarUrl.href;
  } catch {
    // An empty or incomplete URL simply shows the initials until it is saved.
  }

  async function save(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    const cleanName = name.trim();
    if (cleanName.length < 1 || cleanName.length > 80) {
      setError("El nombre debe tener entre 1 y 80 caracteres.");
      return;
    }
    const cleanAvatarUrl = avatarUrl.trim();
    if (cleanAvatarUrl) {
      try {
        if (new URL(cleanAvatarUrl).protocol !== "https:") throw new Error("invalid protocol");
      } catch {
        setError("La foto debe usar una dirección HTTPS válida.");
        return;
      }
    }
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase no está configurado en este entorno.");
      return;
    }
    setSaving(true);
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ display_name: cleanName, avatar_url: cleanAvatarUrl || null })
      .eq("id", userId);
    setSaving(false);
    if (updateError) {
      setError("No pudimos guardar tu nombre. Revisa los permisos de perfiles en Supabase.");
      return;
    }
    setMessage("Tu perfil se guardó correctamente.");
    router.refresh();
  }

  return (
    <div className="profile-card">
      <div className="profile-avatar-wrap">
        <div
          className={`profile-avatar${safeAvatarUrl ? " has-photo" : ""}`}
          style={safeAvatarUrl ? { backgroundImage: `url(${JSON.stringify(safeAvatarUrl)})` } : undefined}
          aria-label={safeAvatarUrl ? `Foto de perfil de ${name || "Comensal"}` : undefined}
          role={safeAvatarUrl ? "img" : undefined}
          aria-hidden={safeAvatarUrl ? undefined : "true"}
        >
          {!safeAvatarUrl && (name.trim() || "C").slice(0, 1).toLocaleUpperCase("es-MX")}
        </div>
        <span>Así te verá la comunidad</span>
      </div>
      <form onSubmit={save} className="recommendation-form profile-form">
        <label className="form-field">
          Nombre visible
          <input autoComplete="nickname" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
          <small>Este nombre aparecerá junto a tus recomendaciones y reseñas.</small>
        </label>
        <label className="form-field">
          Foto de perfil <span className="optional">(opcional)</span>
          <input type="url" inputMode="url" autoComplete="url" placeholder="https://ejemplo.com/mi-foto.jpg" value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} maxLength={2048} />
          <small>Agrega un enlace HTTPS público a tu foto. Puedes dejarlo vacío para usar tus iniciales.</small>
        </label>
        <label className="form-field">
          Correo
          <input type="email" autoComplete="email" value={email || ""} readOnly />
          <small>El correo de acceso no se puede cambiar desde esta pantalla.</small>
        </label>
        <p className="profile-meta">✳ Miembro de BuenBocado desde <strong>{createdAtLabel || "—"}</strong></p>
        <button className="button button-primary profile-save" disabled={saving} type="submit">
          {saving ? "Guardando…" : "Guardar perfil"}
        </button>
        {message && <p className="success-message" role="status">{message}</p>}
        {error && <p className="error-message" role="alert">{error}</p>}
      </form>
    </div>
  );
}

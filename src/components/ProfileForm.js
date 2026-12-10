"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function ProfileForm({ userId, initialName, email, createdAt }) {
  const [name, setName] = useState(initialName || "Comensal");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function save(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    const cleanName = name.trim();
    if (cleanName.length < 1 || cleanName.length > 80) {
      setError("El nombre debe tener entre 1 y 80 caracteres.");
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase no está configurado en este entorno.");
      return;
    }
    setSaving(true);
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ display_name: cleanName })
      .eq("id", userId);
    setSaving(false);
    if (updateError) {
      setError("No pudimos guardar tu nombre. Revisa los permisos de perfiles en Supabase.");
      return;
    }
    setMessage("Tu perfil se guardó correctamente.");
  }

  return (
    <div className="profile-card">
      <div className="profile-avatar" aria-hidden="true">
        {(name.trim() || "C").slice(0, 1).toLocaleUpperCase("es-MX")}
      </div>
      <form onSubmit={save} className="recommendation-form profile-form">
        <label className="form-field">
          Nombre visible
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
        </label>
        <label className="form-field">
          Correo
          <input value={email || ""} readOnly />
          <small>El correo de acceso no se puede cambiar desde esta pantalla.</small>
        </label>
        <p className="profile-meta">
          Cuenta creada: {createdAt ? new Intl.DateTimeFormat("es-MX", { dateStyle: "long" }).format(new Date(createdAt)) : "—"}
        </p>
        <button className="button button-primary" disabled={saving} type="submit">
          {saving ? "Guardando…" : "Guardar perfil"}
        </button>
        {message && <p className="success-message" role="status">{message}</p>}
        {error && <p className="error-message" role="alert">{error}</p>}
      </form>
    </div>
  );
}

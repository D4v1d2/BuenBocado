"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { categories } from "@/lib/places";
import { readDraft, saveDraft } from "@/lib/drafts";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Icon } from "./Icon";

const emptyForm = {
  name: "",
  category: "",
  neighborhood: "",
  address: "",
  price: "",
  review: "",
  rating: "",
  consent: false,
};
const MAX_PHOTOS = 3;
const MAX_SIZE = 5 * 1024 * 1024;

function PhotoPreview({ file, onRemove }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    // Object URLs must be released when a photo is replaced or removed.
    let active = true;
    queueMicrotask(() => {
      if (active) setUrl(objectUrl);
    });
    return () => {
      active = false;
      URL.revokeObjectURL(objectUrl);
    };
  }, [file]);
  return (
    <div className="photo-preview">
      {url && (
        <Image
          src={url}
          alt={`Foto adjunta: ${file.name}`}
          fill
          unoptimized
          sizes="140px"
        />
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Quitar ${file.name}`}
      >
        ×
      </button>
      <span>{file.name}</span>
    </div>
  );
}

export function RecommendationForm() {
  const [form, setForm] = useState(emptyForm);
  const [photos, setPhotos] = useState([]);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const online = useOnlineStatus();

  useEffect(() => {
    let active = true;
    readDraft()
      .then((draft) => {
        if (!active) return;
        if (draft) {
          setForm({ ...emptyForm, ...draft.form });
          setPhotos(draft.photos || []);
          setStatus(
            "Recuperamos tu borrador guardado en este dispositivo. Aún no está publicado.",
          );
        }
      })
      .catch(() => {
        if (active)
          setError(
            "No pudimos abrir el almacenamiento local. Revisa los permisos del navegador antes de guardar.",
          );
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function update(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setDirty(true);
    setStatus("");
  }

  function addPhotos(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length + photos.length > MAX_PHOTOS) {
      setError("Puedes adjuntar hasta 3 fotografías.");
      return;
    }
    if (
      files.some(
        (file) =>
          !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
          file.size > MAX_SIZE,
      )
    ) {
      setError("Usa fotografías JPG, PNG o WebP de hasta 5 MB cada una.");
      return;
    }
    setPhotos((current) => [...current, ...files]);
    setDirty(true);
    setStatus("");
    setError("");
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await saveDraft({ form, photos });
      setDirty(false);
      setStatus(
        `${online ? "Borrador guardado" : "Borrador guardado sin conexión"} en este dispositivo. Aún no se ha publicado.`,
      );
    } catch {
      setError(
        "No pudimos guardar. Comprueba el espacio disponible y los permisos del navegador. Tu información sigue en el formulario.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="recommendation-form">
      <div className="form-notice">
        <Icon name="info" />
        <div>
          <strong>Empecemos con un borrador</strong>
          <p>
            Esta primera versión guarda tu recomendación en este dispositivo,
            incluso sin conexión. La publicación comunitaria estará disponible
            cuando conectemos las cuentas y el servidor.
          </p>
        </div>
      </div>
      <fieldset disabled={!ready || saving}>
        <legend>Cuéntanos del lugar</legend>
        <label className="form-field">
          Nombre del lugar
          <input
            name="name"
            value={form.name}
            onChange={update}
            maxLength={100}
            placeholder="¿Cómo se llama ese lugar especial?"
          />
        </label>
        <div className="form-grid">
          <label className="form-field">
            Tipo de comida
            <select name="category" value={form.category} onChange={update}>
              <option value="">Selecciona una categoría</option>
              {categories.map((item) => (
                <option key={item.name}>{item.name}</option>
              ))}
            </select>
          </label>
          <label className="form-field">
            Colonia o zona
            <input
              name="neighborhood"
              value={form.neighborhood}
              onChange={update}
              maxLength={100}
              placeholder="Ej. Centro, Villahermosa"
            />
          </label>
        </div>
        <label className="form-field">
          Dirección pública <span className="optional">(opcional)</span>
          <input
            name="address"
            value={form.address}
            onChange={update}
            maxLength={250}
            placeholder="Calle o referencia para encontrarlo"
          />
          <small>
            Comparte únicamente la ubicación pública del establecimiento.
          </small>
        </label>
        <div className="form-grid">
          <label className="form-field">
            Presupuesto por persona
            <select name="price" value={form.price} onChange={update}>
              <option value="">Selecciona un rango</option>
              <option value="1">$ · Hasta $150</option>
              <option value="2">$$ · $151–$300</option>
              <option value="3">$$$ · Más de $300</option>
            </select>
          </label>
          <label className="form-field">
            Tu calificación <span className="optional">(opcional)</span>
            <select name="rating" value={form.rating} onChange={update}>
              <option value="">Sin calificación</option>
              {[5, 4, 3, 2, 1].map((rating) => (
                <option value={rating} key={rating}>
                  {rating} {rating === 1 ? "estrella" : "estrellas"}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="form-field">
          ¿Por qué lo recomiendas?
          <textarea
            name="review"
            value={form.review}
            onChange={update}
            rows={5}
            maxLength={2000}
            placeholder="Cuéntanos qué probaste, qué te gustó y qué pedirías de nuevo…"
          />
          <small>
            {form.review.length}/2000 caracteres · Puedes guardar el borrador
            aunque esté incompleto.
          </small>
        </label>
        <div className="form-field">
          <span className="field-label">
            Fotografías <span className="optional">(opcional)</span>
          </span>
          <label className="photo-uploader">
            <Icon name="camera" size={29} />
            <strong>Añade un poco de sabor</strong>
            <span>Hasta 3 fotografías · JPG, PNG o WebP · 5 MB por foto</span>
            <span className="button button-outline">Seleccionar fotos</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={addPhotos}
              aria-label="Adjuntar fotografías"
            />
          </label>
          {photos.length > 0 && (
            <div className="photo-previews">
              {photos.map((file, index) => (
                <PhotoPreview
                  key={`${file.name}:${file.lastModified}:${index}`}
                  file={file}
                  onRemove={() => {
                    setPhotos((current) =>
                      current.filter((_, position) => position !== index),
                    );
                    setDirty(true);
                    setStatus("");
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <label className="consent-label">
          <input
            type="checkbox"
            name="consent"
            checked={form.consent}
            onChange={update}
          />
          <span>
            Las fotografías son mías o tengo permiso para compartirlas. Este
            permiso será necesario antes de publicar.
          </span>
        </label>
        <div className="form-submit">
          <button className="button button-primary" type="submit">
            <Icon name="bookmark" size={19} />
            {saving
              ? "Guardando…"
              : ready
                ? "Guardar borrador"
                : "Cargando borrador…"}
          </button>
          <span>
            {dirty
              ? "Tienes cambios sin guardar."
              : "Tu borrador no es una publicación."}
          </span>
        </div>
      </fieldset>
      {status && (
        <div className="success-message" role="status">
          <Icon name="check" size={20} />
          {status}
        </div>
      )}
      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}
    </form>
  );
}

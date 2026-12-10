"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { categories as demoCategories } from "@/lib/places";
import { clearDraft, readDraft, saveDraft } from "@/lib/drafts";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { Icon } from "./Icon";
import { AppLink as Link } from "./AppLink";
import { createClient } from "@/lib/supabase/client";

const emptyForm = {
  name: "",
  category: "",
  neighborhood: "",
  address: "",
  specialty: "",
  hours_text: "",
  phone: "",
  website_url: "",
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

export function RecommendationForm({ categories = demoCategories }) {
  const [form, setForm] = useState(emptyForm);
  const [photos, setPhotos] = useState([]);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [user, setUser] = useState(null);
  const [websiteTrap, setWebsiteTrap] = useState("");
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
    const supabase = createClient();
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user ?? null),
    );
    return () => data.subscription.unsubscribe();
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

  async function submitRecommendation() {
    setError("");
    setStatus("");
    if (websiteTrap) return;
    if (!form.name.trim() || !form.category || !form.neighborhood.trim()) {
      setError("Completa el nombre, la categoría y la colonia antes de enviar.");
      return;
    }
    if (form.name.trim().length < 2 || form.review.trim().length > 2000) {
      setError("Revisa el nombre y la longitud de tu reseña.");
      return;
    }
    if (photos.length && !form.consent) {
      setError("Confirma que tienes permiso para compartir las fotografías.");
      return;
    }
    if (form.website_url && !/^https?:\/\//i.test(form.website_url.trim())) {
      setError("Escribe el sitio web con https:// o http:// al inicio.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase no está configurado en este entorno.");
      return;
    }
    setSaving(true);
    let recommendationId;
    let submittedBy;
    let stage = "auth";
    const uploadedPaths = [];
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!authData.user) {
        setError("Inicia sesión antes de enviar tu recomendación.");
        return;
      }
      submittedBy = authData.user.id;
      setUser(authData.user);

      stage = "category";
      const { data: category, error: categoryError } = await supabase
        .from("place_categories")
        .select("id")
        .eq("name", form.category)
        .eq("is_active", true)
        .single();
      if (categoryError) throw categoryError;
      if (!category) throw Object.assign(new Error("category_not_found"), { code: "P0002" });

      stage = "recommendation";
      const { data: created, error: insertError } = await supabase
        .from("recommendations")
        .insert({
          user_id: authData.user.id,
          category_id: category.id,
          name: form.name.trim(),
          neighborhood: form.neighborhood.trim(),
          address: form.address.trim() || null,
          specialty: form.specialty.trim() || null,
          hours_text: form.hours_text.trim() || null,
          phone: form.phone.trim() || null,
          website_url: form.website_url.trim() || null,
          price_level: form.price ? Number(form.price) : null,
          rating: form.rating ? Number(form.rating) : null,
          review: form.review.trim(),
          photos_consent: photos.length > 0 && form.consent,
        })
        .select("id")
        .single();
      if (insertError) throw insertError;
      if (!created) throw new Error("recommendation_not_created");
      recommendationId = created.id;

      const photoRows = [];
      for (const [index, file] of photos.entries()) {
        stage = "photo-upload";
        const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[file.type];
        const path = `${authData.user.id}/${recommendationId}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("recommendation-photos")
          .upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        photoRows.push({
          recommendation_id: recommendationId,
          uploaded_by: authData.user.id,
          storage_path: path,
          alt_text: file.name.slice(0, 250),
          display_order: index,
        });
      }

      if (photoRows.length) {
        stage = "photo-metadata";
        const { error: photoRowError } = await supabase
          .from("recommendation_photos")
          .insert(photoRows);
        if (photoRowError) throw photoRowError;
      }

      await clearDraft().catch(() => {});
      setForm(emptyForm);
      setPhotos([]);
      setDirty(false);
      setStatus("Recomendación enviada a revisión. Puedes consultar su estado en Mis recomendaciones.");
    } catch (submitError) {
      if (uploadedPaths.length) {
        await supabase.storage.from("recommendation-photos").remove(uploadedPaths);
      }
      if (recommendationId) {
        await supabase.from("recommendations").delete()
          .eq("id", recommendationId)
          .eq("user_id", submittedBy || "");
      }
      const code = submitError?.code || "";
      const message = submitError?.message || "";
      const statusCode = String(submitError?.statusCode || submitError?.status || "");
      console.warn("No se pudo enviar la recomendación", {
        stage,
        code,
        statusCode,
        name: submitError?.name,
      });
      if (code === "42501") {
        setError(stage === "photo-metadata"
          ? "La foto se subió, pero Supabase no permitió guardar su registro. Revisa la política RLS recommendation_photos_insert_consented y que el esquema SQL esté aplicado."
          : stage === "photo-upload"
            ? "Supabase bloqueó la carga de la foto. Revisa la política recommendation_photo_objects_insert del bucket recommendation-photos."
            : "Supabase rechazó el envío por permisos. Revisa las políticas RLS de recommendations y place_categories.");
      } else if (["42P01", "PGRST205"].includes(code)) {
        setError("Falta una tabla de la base de datos. Ejecuta el esquema y las migraciones de Supabase.");
      } else if (["42703", "PGRST204"].includes(code)) {
        setError("La base de datos aún no tiene los nuevos campos. Ejecuta la migración 002 de Supabase.");
      } else if (stage === "photo-upload" && statusCode === "403") {
        setError("Supabase bloqueó la carga (HTTP 403). Revisa la política recommendation_photo_objects_insert del bucket recommendation-photos.");
      } else if (stage === "photo-upload" && (statusCode === "404" || /bucket.*not found|bucket not found/i.test(message))) {
        setError("No existe el bucket recommendation-photos. Ejecuta el esquema SQL en Supabase para habilitar las fotos.");
      } else if (stage === "photo-upload" && (statusCode === "413" || /too large|exceed.*size|payload too large/i.test(message))) {
        setError("La foto excede el límite del bucket. Usa una imagen JPG, PNG o WebP de máximo 5 MB.");
      } else if (stage === "photo-upload" && /mime|content.?type|not allowed/i.test(message)) {
        setError("Supabase no acepta el formato de esta foto. Usa JPG, PNG o WebP.");
      } else if (["23503", "23505", "23514", "P0002"].includes(code)) {
        setError(stage === "category"
          ? "La categoría elegida ya no está disponible. Actualiza la página y vuelve a seleccionarla."
          : "Algunos datos no cumplen las reglas de la base de datos. Revísalos e inténtalo de nuevo.");
      } else if (submitError?.name === "TypeError" || !navigator.onLine) {
        setError("No pudimos conectar con Supabase. Comprueba tu internet y que la URL del proyecto esté disponible. Tu borrador se conserva.");
      } else {
        const detail = stage === "photo-upload"
          ? "Supabase no pudo recibir el archivo. Revisa que recommendation-photos exista, acepte JPG/PNG/WebP y permita cargas para tu usuario."
          : stage === "photo-metadata"
            ? "El archivo se cargó, pero no se guardó su registro en recommendation_photos. Revisa la tabla y su política de inserción."
            : stage === "recommendation"
              ? "No se pudo guardar el lugar recomendado. Revisa las columnas y políticas de recommendations."
              : "No se pudo validar la cuenta o la categoría.";
        setError(`${detail} Conservamos el borrador. Código: ${code || statusCode || "sin código"}.`);
      }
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
            Guarda un borrador local sin conexión o envíalo a revisión cuando
            tengas internet y hayas iniciado sesión.
          </p>
        </div>
      </div>
      <fieldset disabled={!ready || saving}>
        <div className="honeypot" aria-hidden="true">
          <label htmlFor="recommendation-website">Sitio web</label>
          <input id="recommendation-website" name="website" tabIndex={-1} autoComplete="off" value={websiteTrap} onChange={(event) => setWebsiteTrap(event.target.value)} />
        </div>
        <legend>Cuéntanos del lugar</legend>
        <label className="form-field">
          Nombre del lugar
          <input
            name="name"
            value={form.name}
            onChange={update}
            maxLength={100}
            required
            placeholder="¿Cómo se llama ese lugar especial?"
          />
        </label>
        <div className="form-grid">
          <label className="form-field">
            Tipo de comida
            <select name="category" value={form.category} onChange={update} required>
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
              required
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
            Especialidad <span className="optional">(opcional)</span>
            <input name="specialty" value={form.specialty} onChange={update} maxLength={300} placeholder="Ej. Tacos al pastor, pan de masa madre" />
          </label>
          <label className="form-field">
            Teléfono público <span className="optional">(opcional)</span>
            <input name="phone" type="tel" value={form.phone} onChange={update} maxLength={40} placeholder="Número del establecimiento" />
          </label>
        </div>
        <div className="form-grid">
          <label className="form-field">
            Horarios <span className="optional">(opcional)</span>
            <textarea name="hours_text" value={form.hours_text} onChange={update} rows={3} maxLength={500} placeholder="Ej. Lun–sáb 8:00–18:00; domingo cerrado" />
          </label>
          <label className="form-field">
            Sitio web o redes <span className="optional">(opcional)</span>
            <input name="website_url" type="url" value={form.website_url} onChange={update} maxLength={2048} placeholder="https://…" />
          </label>
        </div>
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
        <div className="form-submit form-publish">
          <button
            className="button button-outline"
            disabled={saving || !ready}
            onClick={submitRecommendation}
            type="button"
          >
            {saving ? "Enviando…" : "Enviar a revisión"}
          </button>
          {!user && (
            <Link href="/login?next=%2Frecomendar">Inicia sesión para enviar</Link>
          )}
          {!online && <span>Sin conexión: el envío no se completará hasta recuperar internet.</span>}
          {user && <Link href="/mis-recomendaciones">Ver mis recomendaciones</Link>}
        </div>
        <p className="form-privacy-note">Al enviar, aceptas nuestras <Link href="/aviso-legal">condiciones</Link> y confirmas que leíste el <Link href="/privacidad">aviso de privacidad</Link>.</p>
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

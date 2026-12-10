import { categories as demoCategories, places as demoPlaces } from "@/lib/places";
import { createClient } from "@/lib/supabase/server";

const fallbackImages = {
  Tacos: "/images/tacos.jpg",
  "Comida casera": "/images/comida.jpg",
  Mariscos: "/images/mariscos.jpg",
  "Café y postres": "/images/postres.jpg",
  Antojitos: "/images/tacos.jpg",
};

export function hasSupabaseConfig() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export async function getCategories() {
  const supabase = await createClient();
  if (!supabase) return demoCategories;

  const { data, error } = await supabase
    .from("place_categories")
    .select("name, symbol, color, description")
    .eq("is_active", true)
    .order("sort_order");

  if (error) {
    console.error("No se pudieron cargar las categorías", error.message);
    return [];
  }
  return data || [];
}

export async function getPublicPlaces() {
  const supabase = await createClient();
  if (!supabase) return demoPlaces;

  const placeSelect =
    "id, slug, name, description, specialty, tip, neighborhood, address, phone, website_url, city, price_level, price_min_mxn, price_max_mxn, hours_text, source_recommendation_id, category:place_categories(name, symbol, color), photos:place_photos(storage_path, alt_text, display_order, is_cover)";
  const loadPlaces = (columns) =>
    supabase
      .from("places")
      .select(columns)
      .eq("status", "approved")
      .eq("is_active", true)
      .order("name");

  let { data: rows, error } = await loadPlaces(placeSelect);
  const missingOptionalContactFields =
    error &&
    ["42703", "PGRST204"].includes(error.code) &&
    /(phone|website_url)/i.test(error.message || "");
  if (missingOptionalContactFields) {
    // Older Supabase schemas can still serve the catalog until migration 002 runs.
    ({ data: rows, error } = await loadPlaces(placeSelect.replace(", phone, website_url", "")));
  }

  if (error) {
    console.error("No se pudieron cargar los lugares", error.message);
    return [];
  }
  if (!rows?.length) return [];

  const ids = rows.map((place) => place.id);
  const recommendationIds = rows
    .map((place) => place.source_recommendation_id)
    .filter(Boolean);
  const [ratingsResult, hoursResult] = await Promise.all([
    supabase
      .from("place_rating_summary")
      .select("place_id, average_rating, review_count")
      .in("place_id", ids),
    supabase
      .from("place_opening_hours")
      .select("place_id, day_of_week, shift, opens_at, closes_at, is_closed")
      .in("place_id", ids)
      .order("day_of_week")
      .order("shift"),
  ]);

  if (ratingsResult.error)
    console.error("No se pudieron cargar las calificaciones", ratingsResult.error.message);
  if (hoursResult.error)
    console.error("No se pudieron cargar los horarios", hoursResult.error.message);

  const recommendationPhotosResult = recommendationIds.length
    ? await supabase
        .from("recommendation_photos")
        .select("recommendation_id, storage_path, alt_text, display_order")
        .in("recommendation_id", recommendationIds)
    : { data: [], error: null };
  if (recommendationPhotosResult.error)
    console.error("No se pudieron cargar las fotos de recomendaciones", recommendationPhotosResult.error.message);

  const placePhotoPaths = [
    ...new Set(rows.flatMap((place) => (place.photos || []).map((photo) => photo.storage_path))),
  ];
  const recommendationPhotoPaths = [
    ...new Set((recommendationPhotosResult.data || []).map((photo) => photo.storage_path)),
  ];
  let signedPhotoUrls = new Map();
  const photoRequests = await Promise.all([
    placePhotoPaths.length
      ? supabase.storage.from("place-photos").createSignedUrls(placePhotoPaths, 604800)
      : Promise.resolve({ data: [], error: null }),
    recommendationPhotoPaths.length
      ? supabase.storage.from("recommendation-photos").createSignedUrls(recommendationPhotoPaths, 604800)
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const { data, error: photoError } of photoRequests) {
    if (photoError) {
      console.error("No se pudieron firmar las fotos", photoError.message);
      continue;
    }
    for (const item of data || []) {
      if (item.signedUrl) signedPhotoUrls.set(item.path, item.signedUrl);
    }
  }

  const ratings = new Map((ratingsResult.data || []).map((item) => [item.place_id, item]));
  const hours = new Map();
  for (const item of hoursResult.data || []) {
    const values = hours.get(item.place_id) || [];
    values.push(item);
    hours.set(item.place_id, values);
  }
  const recommendationPhotos = new Map();
  for (const photo of recommendationPhotosResult.data || []) {
    const values = recommendationPhotos.get(photo.recommendation_id) || [];
    values.push({ ...photo, is_cover: false });
    recommendationPhotos.set(photo.recommendation_id, values);
  }

  return rows.map((row) => {
    const category = Array.isArray(row.category) ? row.category[0] : row.category;
    const placePhotos = row.photos || [];
    const photos = (placePhotos.length ? placePhotos : recommendationPhotos.get(row.source_recommendation_id) || []).slice().sort((a, b) => {
      if (a.is_cover !== b.is_cover) return a.is_cover ? -1 : 1;
      return a.display_order - b.display_order;
    });
    const photo = photos.find((item) => signedPhotoUrls.has(item.storage_path));
    const rating = ratings.get(row.id);
    const price = row.price_level || 1;
    const priceRange = row.price_min_mxn != null && row.price_max_mxn != null
      ? `$${row.price_min_mxn}–$${row.price_max_mxn}`
      : ["Hasta $150", "$151–$300", "Más de $300"][price - 1];

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: category?.name || "Otros",
      categorySymbol: category?.symbol || "🍽️",
      neighborhood: row.neighborhood,
      city: row.city,
      price,
      priceRange,
      rating: Number(rating?.average_rating || 0),
      reviewCount: Number(rating?.review_count || 0),
      image: (photo && signedPhotoUrls.get(photo.storage_path)) || fallbackImages[category?.name] || "/images/comida.jpg",
      imageAlt: photo?.alt_text || `Fotografía de ${row.name}`,
      badge: "De la comunidad",
      description: row.description,
      specialty: row.specialty || "",
      address: row.address || "",
      phone: row.phone || "",
      websiteUrl: row.website_url || "",
      hours: row.hours_text || formatHours(hours.get(row.id) || []),
      tip: row.tip || "",
    };
  });
}

export async function getPublicPlaceBySlug(slug) {
  const places = await getPublicPlaces();
  return places.find((place) => place.slug === slug) || null;
}

export async function getPublicReviews(placeId) {
  const supabase = await createClient();
  if (!supabase || !placeId) return [];

  const { data, error } = await supabase
    .from("reviews")
    .select("id, rating, body, created_at, user_id")
    .eq("place_id", placeId)
    .eq("status", "approved")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error("No se pudieron cargar las reseñas", error.message);
    return [];
  }
  if (!data?.length) return [];

  const userIds = [...new Set(data.map((review) => review.user_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", userIds);
  const names = new Map((profiles || []).map((profile) => [profile.id, profile.display_name]));

  return data.map((review) => ({
    ...review,
    author: names.get(review.user_id) || "Comensal",
  }));
}

function formatHours(rows) {
  if (!rows.length) return "Consulta el horario directamente con el establecimiento.";
  const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  return rows
    .map((row) =>
      row.is_closed
        ? `${days[row.day_of_week]}: cerrado`
        : `${days[row.day_of_week]}: ${row.opens_at.slice(0, 5)}–${row.closes_at.slice(0, 5)}`,
    )
    .join(" · ");
}

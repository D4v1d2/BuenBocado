import { getPublicPlaces, hasSupabaseConfig } from "@/lib/supabase/places";

export const dynamic = "force-dynamic";
const baseUrl = "https://buen-bocado-seven.vercel.app";

export default async function sitemap() {
  const staticPaths = ["", "/explorar", "/aviso-legal", "/privacidad", "/cookies"];
  const places = hasSupabaseConfig() ? await getPublicPlaces() : [];
  return [
    ...staticPaths.map((path) => ({
      url: `${baseUrl}${path}`,
      changeFrequency: path ? "weekly" : "daily",
      priority: path ? 0.7 : 1,
    })),
    ...places.map((place) => ({
      url: `${baseUrl}/lugares/${place.slug}`,
      changeFrequency: "weekly",
      priority: 0.6,
    })),
  ];
}

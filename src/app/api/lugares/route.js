import { filterPlaces } from "@/lib/places";
import { getPublicPlaces, hasSupabaseConfig } from "@/lib/supabase/places";

export async function GET(request) {
  const places = await getPublicPlaces();
  const { searchParams } = new URL(request.url);
  const results = filterPlaces(places, {
    query: (searchParams.get("q") || "").slice(0, 100),
    category: searchParams.get("categoria") || "",
    price: searchParams.get("precio") || "",
    neighborhood: searchParams.get("colonia") || "",
  });
  return Response.json(
    { places: results, total: results.length, demo: !hasSupabaseConfig() },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    },
  );
}

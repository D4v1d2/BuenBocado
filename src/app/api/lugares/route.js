import { filterPlaces, places } from "@/lib/places";
export function GET(request) {
  const { searchParams } = new URL(request.url);
  const results = filterPlaces(places, {
    query: (searchParams.get("q") || "").slice(0, 100),
    category: searchParams.get("categoria") || "",
    price: searchParams.get("precio") || "",
    neighborhood: searchParams.get("colonia") || "",
  });
  return Response.json(
    { places: results, total: results.length, demo: true },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    },
  );
}

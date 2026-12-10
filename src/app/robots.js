const baseUrl = "https://buen-bocado-seven.vercel.app";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/login", "/perfil", "/mis-recomendaciones", "/moderacion", "/guardados", "/recomendar", "/api/", "/auth/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}

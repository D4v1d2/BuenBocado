/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep dev output separate so production builds cannot invalidate a running dev server.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  reactCompiler: true,
  allowedDevOrigins: ["192.168.1.87"],
  async headers() {
    return [
      {
        source: "/:worker(sw|sw-build).js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
      ...["/", "/explorar", "/offline", "/recomendar", "/lugares/:slug"].map(
        (source) => ({
          source,
          headers: [{ key: "X-BuenBocado-Public", value: "1" }],
        }),
      ),
    ];
  },
};

export default nextConfig;

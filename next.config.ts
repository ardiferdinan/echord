import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: { remotePatterns: [{ protocol: "https", hostname: "*.mzstatic.com" }, { protocol: "https", hostname: "*.dzcdn.net" }] }, // iTunes / Deezer covers
  partialPrefetching: true,
  // the chord dictionary moved into Echord Learn; old links (and ?c=… queries) keep working
  redirects: async () => [{ source: "/chords", destination: "/learn/chords", permanent: true }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

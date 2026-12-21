import type { NextConfig } from "next";

const apiOrigin = process.env.API_ORIGIN ?? "http://localhost:3333";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // The product moved from /app to /dashboard, and /signup became /register.
    // Redirects run before proxy.ts, so old bookmarks land on the new pages.
    return [
      { source: "/app", destination: "/dashboard", permanent: false },
      { source: "/app/dashboard", destination: "/dashboard", permanent: false },
      { source: "/app/dashboard/:path*", destination: "/dashboard/:path*", permanent: false },
      { source: "/app/:path*", destination: "/dashboard/:path*", permanent: false },
      { source: "/signup", destination: "/register", permanent: false },
    ];
  },
  // The browser talks to the API through this origin, so session cookies are
  // first-party. Route handlers under app/api (such as /api/auth/resume) are
  // matched before this rewrite.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }];
  },
};

export default nextConfig;

import type { NextConfig } from "next";
import { securityHeaders } from "./src/config/security-headers";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The demo database (S.9, C118) runs PGlite, which loads its WebAssembly files from its own folder
  // at run time; keep it out of the bundle and ship those files, and the migrations it is built from.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: {
    "/**": ["./drizzle/*.sql", "./drizzle/meta/_journal.json", "./node_modules/@electric-sql/pglite/dist/*.{wasm,data}"],
  },
  partialPrefetching: true,
  // Attachment uploads go through Server Actions; the default 1 MB limit is too small for bill
  // photos. 10 MB file limit (DECISIONS C33) + headroom for the multipart form overhead.
  experimental: {
    serverActions: { bodySizeLimit: "1mb" }, // files go straight to storage now (C115), not through actions
  },
  // Dev only (DECISIONS C11): let phones and other devices on the home Wi-Fi load the dev server.
  // Each `*` matches exactly one hostname label, so these cover 10.x.x.x, 192.168.x.x and *.local.
  allowedDevOrigins: ["10.*.*.*", "192.168.*.*", "*.local"],
  // Clerk (login, Phase 4.1): never contact Clerk on its own. "Keyless mode" would create a
  // temporary Clerk app by itself when no keys are set, and the SDK sends anonymous telemetry by
  // default; both are switched off so nothing reaches Clerk until you have created your own app.
  env: {
    NEXT_PUBLIC_CLERK_KEYLESS_DISABLED: "true",
    NEXT_PUBLIC_CLERK_TELEMETRY_DISABLED: "1",
  },
  // Reminders and Notifications hang from the bell now (C461): a push, an email or an old link opens it over Home.
  async redirects() {
    return [
      { source: "/reminders", destination: "/#coming-up", permanent: false },
      { source: "/notifications", destination: "/#notifications", permanent: false },
      // Forms now, not pages (C436).
      { source: "/vehicles/new", destination: "/vehicles", permanent: false },
      { source: "/vehicles/:id/edit", destination: "/vehicles/:id", permanent: false },
      { source: "/cheques/new", destination: "/cheques", permanent: false },
      { source: "/warranties/new", destination: "/warranties", permanent: false },
    ];
  },
  // Security headers on every response, and the service worker's own rules (issue #207, DECISIONS C143).
  async headers() {
    return securityHeaders;
  },
  turbopack: {
    rules: {
      // Tailwind for the global sheets only: a CSS module must stay a module, or its class names vanish.
      "*.css": {
        condition: { not: { path: "*.module.css" } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

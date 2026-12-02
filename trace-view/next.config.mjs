// GITHUB_PAGES=true builds a static export for
// https://kancharlavamshi.github.io/multi-tenant-concierge/ (see
// .github/workflows/pages.yml). Normal `npm run dev` is unaffected.
const isPages = process.env.GITHUB_PAGES === "true";

/** @type {import('next').NextConfig} */
const nextConfig = isPages
  ? {
      output: "export",
      basePath: "/multi-tenant-concierge",
      trailingSlash: true,
      images: { unoptimized: true },
    }
  : {};

export default nextConfig;

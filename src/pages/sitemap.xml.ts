import { weddingYears, weddingYearPath } from "../wedding/years";
import type { APIRoute } from "astro";
import { servicePages } from "../wedding/service";

export const GET: APIRoute = ({ site }) => {
  const pages = [
    "/",
    "/guide/",
    ...weddingYears.map(weddingYearPath),
    ...Object.keys(servicePages).map((path) => `/${path}/`),
  ];
  const urls = pages.map(
    (path) => `  <url><loc>${new URL(path, site).href}</loc></url>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};

import { FACILITY_CONTACTS } from "@/lib/facilities";

export const revalidate = 3600;

export async function GET() {
  const lastModified = new Date().toISOString();

  const routes = [
    { loc: "https://www.icefinder.ca/", priority: "1.0", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/map", priority: "0.7", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/figure-skating", priority: "0.9", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/drop-in-hockey", priority: "0.9", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/stick-and-puck", priority: "0.9", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/public-skate", priority: "0.8", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/ottawa", priority: "0.9", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/burnaby", priority: "0.8", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/vancouver", priority: "0.8", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/richmond", priority: "0.8", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/coquitlam", priority: "0.8", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/delta", priority: "0.8", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/maple-ridge", priority: "0.8", changefreq: "hourly" },
    { loc: "https://www.icefinder.ca/schedules/coquitlam-poirier", priority: "0.7", changefreq: "daily" },
    { loc: "https://www.icefinder.ca/gear", priority: "0.6", changefreq: "weekly" },
    { loc: "https://www.icefinder.ca/gear/figure-skating", priority: "0.6", changefreq: "weekly" },
    { loc: "https://www.icefinder.ca/gear/hockey", priority: "0.6", changefreq: "weekly" },
    ...Object.keys(FACILITY_CONTACTS).map((slug) => ({
      loc: `https://www.icefinder.ca/rinks/${slug}`,
      priority: "0.8",
      changefreq: "hourly",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) => `  <url>
    <loc>${r.loc}</loc>
    <lastmod>${lastModified}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`.trim();

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      "CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "Vercel-CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

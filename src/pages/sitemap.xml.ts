import type { APIRoute } from 'astro';
import { pages } from '../config/seo';

export const GET: APIRoute = ({ site, url }) => {
  const entries = Object.values(pages).map(({ path }) => `  <url><loc>${new URL(path, site ?? url).href}</loc></url>`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('\n')}
</urlset>
`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};

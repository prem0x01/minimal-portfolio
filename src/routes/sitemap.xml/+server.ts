import blogs from '../../content/blogs/blogs.json';
import work from '$lib/data/work.json';
import projects from '$lib/data/projects.json';
import { SITE_URL } from '$lib/site';

export const prerender = true;

export function GET() {
  const paths = [
    '/',
    '/work',
    '/blogs',
    '/contact',
    ...work.map((w) => `/work/${w.slug}`),
    ...projects.filter((p) => p.page).map((p) => `/projects/${p.slug}`),
    ...blogs.filter((b) => b.published).map((b) => `/blogs/${b.slug}`)
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${SITE_URL}${p}</loc></url>`).join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}

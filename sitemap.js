import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_SITE_URL =
  (typeof process !== 'undefined' && process.env?.PUBLIC_SITE_URL
    ? process.env.PUBLIC_SITE_URL
    : 'https://www.wetheiclicks.com'
  ).replace(/\/+$/, '');

/**
 * Canonical route manifest for iCLICKS Studios web application.
 * Maps both top-level SPA views/sections and crawlable clean URLs.
 */
export const SITEMAP_ROUTES = [
  {
    path: '/',
    sectionId: 'hero-section',
    title: 'Home — iCLICKS Studios',
    description: 'Indian wedding cinema, candid photography, and same-day mobile reels.',
    changefreq: 'weekly',
    priority: '1.0',
  },
  {
    path: '/about',
    sectionId: 'why-us-section',
    title: 'About & Craftsmanship — iCLICKS Studios',
    description: 'Our approach to 4K wedding films, color grading, and mobile storytelling.',
    changefreq: 'monthly',
    priority: '0.8',
  },
  {
    path: '/crew',
    sectionId: 'team-section',
    title: 'Our Crew — Photographers & Filmmakers',
    description: 'Meet the cinematographers, directors, and editors behind iCLICKS Studios.',
    changefreq: 'weekly',
    priority: '0.8',
  },
  {
    path: '/films',
    sectionId: 'reels-section',
    title: 'Films & Reels Showcase — iCLICKS Studios',
    description: 'Watch recent wedding teasers, vertical reels, and curated audio highlights.',
    changefreq: 'weekly',
    priority: '0.9',
  },
  {
    path: '/packages',
    sectionId: 'packages-section',
    title: 'Photography & Film Packages — iCLICKS Studios',
    description: 'Coverage collections for weddings, pre-weddings, and commercial shoots.',
    changefreq: 'weekly',
    priority: '0.9',
  },
  {
    path: '/reviews',
    sectionId: 'reviews-section',
    title: 'Client Stories & Testimonials — iCLICKS Studios',
    description: 'Verified reviews from couples, families, and brands across India.',
    changefreq: 'weekly',
    priority: '0.85',
  },
  {
    path: '/book',
    sectionId: 'booking-section',
    title: 'Book Your Date — iCLICKS Studios',
    description: 'Check shoot availability and request a custom photography or film quote.',
    changefreq: 'monthly',
    priority: '0.95',
  },
];

/**
 * Escape reserved XML characters in text nodes.
 * @param {string} value
 * @returns {string}
 */
function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Build absolute sitemap entry objects for a given origin.
 * @param {string} [baseUrl]
 * @param {string} [lastmod]
 */
export function generateSitemapEntries(baseUrl = DEFAULT_SITE_URL, lastmod = new Date().toISOString().split('T')[0]) {
  const cleanBase = String(baseUrl || DEFAULT_SITE_URL).replace(/\/+$/, '');
  return SITEMAP_ROUTES.map((route) => ({
    ...route,
    loc: `${cleanBase}${route.path === '/' ? '/' : route.path}`,
    lastmod,
  }));
}

/**
 * Generate a standard XML Sitemap string (sitemaps.org 0.9).
 * @param {string} [baseUrl]
 * @param {string} [lastmod]
 * @returns {string}
 */
export function generateSitemapXml(baseUrl = DEFAULT_SITE_URL, lastmod = new Date().toISOString().split('T')[0]) {
  const entries = generateSitemapEntries(baseUrl, lastmod);
  const urlNodes = entries
    .map(
      (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>
    <changefreq>${escapeXml(entry.changefreq)}</changefreq>
    <priority>${escapeXml(entry.priority)}</priority>
  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;
}

/**
 * Generate robots.txt pointing crawlers to sitemap.xml.
 * @param {string} [baseUrl]
 * @returns {string}
 */
export function generateRobotsTxt(baseUrl = DEFAULT_SITE_URL) {
  const cleanBase = String(baseUrl || DEFAULT_SITE_URL).replace(/\/+$/, '');
  return `User-agent: *
Allow: /

Sitemap: ${cleanBase}/sitemap.xml
`;
}

/**
 * Generate executable JavaScript sitemap payload for /sitemap.js HTTP requests.
 * @param {string} [baseUrl]
 * @param {string} [lastmod]
 * @returns {string}
 */
export function generateSitemapScriptPayload(baseUrl = DEFAULT_SITE_URL, lastmod = new Date().toISOString().split('T')[0]) {
  const entries = generateSitemapEntries(baseUrl, lastmod);
  return `// Auto-generated sitemap manifest for iCLICKS Studios
export const sitemap = ${JSON.stringify(entries, null, 2)};
export default sitemap;
`;
}

/**
 * Write static sitemap.xml and robots.txt files to disk.
 * @param {string} [baseUrl]
 */
export function writeSitemapFiles(baseUrl = DEFAULT_SITE_URL) {
  const rootDir = process.cwd();
  const publicDir = path.join(rootDir, 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  const xml = generateSitemapXml(baseUrl);
  const scriptPayload = generateSitemapScriptPayload(baseUrl);
  const robots = generateRobotsTxt(baseUrl);

  fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'sitemap.js'), scriptPayload, 'utf8');
  fs.writeFileSync(path.join(publicDir, 'robots.txt'), robots, 'utf8');

  return {
    rootSitemapPath: path.join(rootDir, 'sitemap.xml'),
    publicSitemapPath: path.join(publicDir, 'sitemap.xml'),
    publicSitemapJsPath: path.join(publicDir, 'sitemap.js'),
    robotsPath: path.join(publicDir, 'robots.txt'),
    routeCount: SITEMAP_ROUTES.length,
  };
}

// Run generator automatically when invoked directly via `node sitemap.js`
if (
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.basename(process.argv[1]) === 'sitemap.js'
) {
  const cliBaseUrl = process.argv[2] || DEFAULT_SITE_URL;
  const result = writeSitemapFiles(cliBaseUrl);
  console.log(
    `[sitemap.js] Generated ${result.routeCount} routes -> ${result.publicSitemapPath}, ${result.rootSitemapPath}, ${result.robotsPath}`
  );
}

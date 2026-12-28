import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import type { CourseDoc, PostDoc, ResourceDoc } from '../src/types/cms';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://vioba.org').replace(/\/+$/, '');
const CACHE_DIR = path.resolve(process.cwd(), '.content-cache');
const OUT_DIR = path.resolve(process.cwd(), 'out');

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  priority: string;
  changefreq: string;
  viUrl?: string;
  enUrl?: string;
}

function fullUrl(p: string): string {
  if (!p || p === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${p.startsWith('/') ? p : `/${p}`}`;
}

function readJson<T>(filename: string, fallback: T): T {
  const filePath = path.join(CACHE_DIR, filename);
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function main(): void {
  if (!fs.existsSync(OUT_DIR)) {
    throw new Error(`Static export directory "${OUT_DIR}" does not exist. Run "npm run build" first.`);
  }

  const posts = readJson<PostDoc[]>('posts.json', []);
  const courses = readJson<CourseDoc[]>('courses.json', []);
  const resources = readJson<ResourceDoc[]>('resources.json', []);

  const entries: SitemapEntry[] = [];

  const staticPairs: Array<{ vi: string; en?: string; priority: string; changefreq: string }> = [
    { vi: '/', en: '/en', priority: '1.0', changefreq: 'weekly' },
    { vi: '/ve-chung-toi', en: '/en/about', priority: '0.8', changefreq: 'monthly' },
    { vi: '/dich-vu', en: '/en/services', priority: '0.8', changefreq: 'monthly' },
    { vi: '/khoa-hoc', en: '/en/courses', priority: '0.9', changefreq: 'weekly' },
    { vi: '/thu-vien', en: '/en/library', priority: '0.8', changefreq: 'weekly' },
    { vi: '/bai-viet', en: '/en/articles', priority: '0.9', changefreq: 'weekly' },
    { vi: '/lien-he', en: '/en/contact', priority: '0.7', changefreq: 'monthly' },
    { vi: '/chinh-sach-su-dung', priority: '0.4', changefreq: 'yearly' },
  ];

  for (const pair of staticPairs) {
    const viUrl = fullUrl(pair.vi);
    const enUrl = pair.en ? fullUrl(pair.en) : undefined;
    entries.push({
      loc: viUrl,
      priority: pair.priority,
      changefreq: pair.changefreq,
      viUrl,
      enUrl,
    });
    if (enUrl) {
      entries.push({
        loc: enUrl,
        priority: pair.priority,
        changefreq: pair.changefreq,
        viUrl,
        enUrl,
      });
    }
  }

  for (const post of posts) {
    const viUrl = fullUrl(`/bai-viet/${post.slug}`);
    const hasEn = post.en.enabled && Boolean(post.en.title);
    const enUrl = hasEn ? fullUrl(`/en/articles/${post.enSlug || post.slug}`) : undefined;
    entries.push({
      loc: viUrl,
      lastmod: post.updatedAt || post.publishedAt,
      priority: '0.7',
      changefreq: 'monthly',
      viUrl,
      enUrl,
    });
    if (enUrl) {
      entries.push({
        loc: enUrl,
        lastmod: post.updatedAt || post.publishedAt,
        priority: '0.7',
        changefreq: 'monthly',
        viUrl,
        enUrl,
      });
    }
  }

  for (const course of courses) {
    const viUrl = fullUrl(`/khoa-hoc/${course.slug}`);
    const hasEn = course.en.enabled && Boolean(course.en.title);
    const enUrl = hasEn ? fullUrl(`/en/courses/${course.enSlug || course.slug}`) : undefined;
    entries.push({
      loc: viUrl,
      lastmod: course.updatedAt || course.publishedAt,
      priority: '0.8',
      changefreq: 'weekly',
      viUrl,
      enUrl,
    });
    if (enUrl) {
      entries.push({
        loc: enUrl,
        lastmod: course.updatedAt || course.publishedAt,
        priority: '0.8',
        changefreq: 'weekly',
        viUrl,
        enUrl,
      });
    }
  }

  for (const resource of resources) {
    const viUrl = fullUrl(`/thu-vien/${resource.slug}`);
    const hasEn = resource.en.enabled && Boolean(resource.en.title);
    const enUrl = hasEn ? fullUrl(`/en/library/${resource.enSlug || resource.slug}`) : undefined;
    entries.push({
      loc: viUrl,
      lastmod: resource.updatedAt || resource.publishedAt,
      priority: '0.7',
      changefreq: 'monthly',
      viUrl,
      enUrl,
    });
    if (enUrl) {
      entries.push({
        loc: enUrl,
        lastmod: resource.updatedAt || resource.publishedAt,
        priority: '0.7',
        changefreq: 'monthly',
        viUrl,
        enUrl,
      });
    }
  }

  const xmlRows = entries
    .map((e) => {
      const alternates =
        e.viUrl && e.enUrl
          ? [
              `    <xhtml:link rel="alternate" hreflang="vi" href="${escapeXml(e.viUrl)}" />`,
              `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(e.enUrl)}" />`,
              `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(e.viUrl)}" />`,
            ].join('\n')
          : '';
      const lastmodTag = e.lastmod ? `\n    <lastmod>${escapeXml(e.lastmod.slice(0, 10))}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(e.loc)}</loc>${lastmodTag}\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>${alternates ? `\n${alternates}` : ''}\n  </url>`;
    })
    .join('\n');

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${xmlRows}
</urlset>
`;

  // Note: The masked CMS path (/quantri-login) is intentionally omitted from robots.txt
  // so scanners cannot discover it there. It is hidden from search engines via
  // X-Robots-Tag HTTP headers (firebase.json / .htaccess) and meta robots noindex, nofollow.
  const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/

Sitemap: ${SITE_URL}/sitemap.xml
`;

  fs.writeFileSync(path.join(OUT_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'robots.txt'), robotsTxt, 'utf8');

  console.log(`Generated out/sitemap.xml (${entries.length} URLs) and out/robots.txt.`);
}

main();

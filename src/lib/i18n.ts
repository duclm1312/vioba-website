export type Locale = 'vi' | 'en';

export const STATIC_ROUTE_PAIRS: Array<{ vi: string; en: string }> = [
  { vi: '/', en: '/en' },
  { vi: '/ve-chung-toi', en: '/en/about' },
  { vi: '/dich-vu', en: '/en/services' },
  { vi: '/khoa-hoc', en: '/en/courses' },
  { vi: '/thu-vien', en: '/en/library' },
  { vi: '/bai-viet', en: '/en/articles' },
  { vi: '/lien-he', en: '/en/contact' },
  { vi: '/chinh-sach-su-dung', en: '/chinh-sach-su-dung' },
];

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
}

/**
 * Resolves the corresponding VI or EN path for any public page or detail route.
 */
export function getAlternatePath(pathname: string, targetLocale: Locale): string {
  const norm = normalizePathname(pathname);

  for (const pair of STATIC_ROUTE_PAIRS) {
    if (norm === pair.vi || norm === pair.en) {
      return targetLocale === 'en' ? pair.en : pair.vi;
    }
  }

  // Detail route pairs: /bai-viet/<slug> <-> /en/articles/<slug>, etc.
  const detailPrefixes: Array<{ viPrefix: string; enPrefix: string }> = [
    { viPrefix: '/bai-viet/', enPrefix: '/en/articles/' },
    { viPrefix: '/khoa-hoc/', enPrefix: '/en/courses/' },
    { viPrefix: '/thu-vien/', enPrefix: '/en/library/' },
  ];

  for (const { viPrefix, enPrefix } of detailPrefixes) {
    if (norm.startsWith(viPrefix)) {
      const slug = norm.slice(viPrefix.length);
      return targetLocale === 'en' ? `${enPrefix}${slug}` : `${viPrefix}${slug}`;
    }
    if (norm.startsWith(enPrefix)) {
      const slug = norm.slice(enPrefix.length);
      return targetLocale === 'en' ? `${enPrefix}${slug}` : `${viPrefix}${slug}`;
    }
  }

  return targetLocale === 'en' ? '/en' : '/';
}

/**
 * Formats ISO dates or YYYY-MM-DD strings cleanly for Vietnamese & English readers.
 */
export function formatDate(value: string | undefined, locale: Locale): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';

  // Handle plain YYYY or MM/YYYY strings (e.g. resource publishingDate "9/2026" or "2025")
  if (/^\d{4}$/.test(trimmed) || /^\d{1,2}\/\d{4}$/.test(trimmed)) {
    return trimmed;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return trimmed;
  }

  if (locale === 'en') {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  }

  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

export function estimateReadingMinutes(html: string): number {
  const plain = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!plain) return 1;
  const words = plain.split(' ').length;
  return Math.max(1, Math.round(words / 200));
}

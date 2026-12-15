export interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

const NAMED_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&#8211;': '–',
  '&#8212;': '—',
  '&#8220;': '“',
  '&#8221;': '”',
  '&lt;': '<',
  '&gt;': '>',
};

function decodeHtmlEntities(input: string): string {
  return input
    .replace(
      /&(?:amp|quot|#39|apos|nbsp|#8211|#8212|#8220|#8221|lt|gt);/gi,
      (entity) => NAMED_ENTITIES[entity.toLowerCase()] ?? entity,
    )
    .replace(/&#(\d+);/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    });
}

/**
 * Extracts `<h2>` and `<h3>` headings from rendered HTML for a Table of Contents,
 * ensuring every non-empty heading has a deterministic `id` attribute.
 */
export function prepareHtmlWithToc(html: string): {
  html: string;
  headings: TocHeading[];
} {
  if (!html) {
    return { html: '', headings: [] };
  }

  const headings: TocHeading[] = [];
  const usedIds = new Set<string>();
  let sectionCounter = 0;

  const updatedHtml = html.replace(
    /<h([23])(\b[^>]*)>([\s\S]*?)<\/h\1>/gi,
    (fullMatch, levelStr: string, attrs: string, innerHtml: string) => {
      const plainText = decodeHtmlEntities(innerHtml.replace(/<[^>]+>/g, ''))
        .replace(/\s+/g, ' ')
        .trim();

      if (!plainText) {
        return fullMatch;
      }

      const level = (levelStr === '3' ? 3 : 2) as 2 | 3;
      const existingIdMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
      let id = existingIdMatch?.[1]?.trim();

      if (!id || usedIds.has(id)) {
        do {
          sectionCounter += 1;
          id = `section-${sectionCounter}`;
        } while (usedIds.has(id));
      }

      usedIds.add(id);
      headings.push({ id, text: plainText, level });

      if (existingIdMatch) {
        return fullMatch;
      }

      return `<h${level}${attrs} id="${id}">${innerHtml}</h${level}>`;
    },
  );

  return { html: updatedHtml, headings };
}

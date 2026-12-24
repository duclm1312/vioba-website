import type { ReactNode } from 'react';
import { normalizeViobaBrand } from '@/lib/courses';
import type { Locale } from '@/lib/i18n';
import { DocumentEmbedViewer } from '@/components/public/DocumentEmbedViewer';

function decodeAttrValue(value: string): string {
  return value
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function readAttr(attrs: string, name: string): string | undefined {
  const doubleQuoted = attrs.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i'));
  if (doubleQuoted) return decodeAttrValue(doubleQuoted[1]);
  const singleQuoted = attrs.match(new RegExp(`\\b${name}\\s*=\\s*'([^']*)'`, 'i'));
  if (singleQuoted) return decodeAttrValue(singleQuoted[1]);
  return undefined;
}

const EMBED_BLOCK_RE = /<div\b([^>]*\bdata-doc-embed\b[^>]*)>[\s\S]*?<\/div>/gi;

export function BlockRenderer({
  html,
  className = '',
  locale = 'vi',
}: {
  html: string;
  className?: string;
  locale?: Locale;
}) {
  if (!html || !html.trim()) return null;

  const normalizedHtml = normalizeViobaBrand(html);
  const matches = Array.from(normalizedHtml.matchAll(EMBED_BLOCK_RE));
  if (matches.length === 0) {
    return (
      <div
        className={`prose-vioba ${className}`.trim()}
        dangerouslySetInnerHTML={{ __html: normalizedHtml }}
      />
    );
  }

  const segments: ReactNode[] = [];
  let cursor = 0;

  matches.forEach((match, idx) => {
    const start = match.index ?? 0;
    const before = normalizedHtml.slice(cursor, start);
    if (before.trim()) {
      segments.push(
        <div
          key={`html-${idx}`}
          className="prose-vioba"
          dangerouslySetInnerHTML={{ __html: before }}
        />,
      );
    }

    const attrs = match[1] || '';
    const url = readAttr(attrs, 'data-url');
    const title = readAttr(attrs, 'data-title');
    const format = readAttr(attrs, 'data-format');
    const rawHeight = readAttr(attrs, 'data-height');
    const parsedHeight = rawHeight ? Number(rawHeight) : undefined;
    const height =
      parsedHeight && Number.isFinite(parsedHeight) && parsedHeight >= 240
        ? parsedHeight
        : undefined;

    if (url) {
      segments.push(
        <div key={`embed-${idx}`} className="my-6">
          <DocumentEmbedViewer
            url={url}
            title={title}
            format={format}
            height={height}
            locale={locale}
          />
        </div>,
      );
    }

    cursor = start + match[0].length;
  });

  const tail = normalizedHtml.slice(cursor);
  if (tail.trim()) {
    segments.push(
      <div
        key="html-tail"
        className="prose-vioba"
        dangerouslySetInnerHTML={{ __html: tail }}
      />,
    );
  }

  return <div className={`space-y-6 ${className}`.trim()}>{segments}</div>;
}

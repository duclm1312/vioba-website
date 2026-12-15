import crypto from 'node:crypto';
import * as cheerio from 'cheerio';
import type { AnyNode, Element } from 'domhandler';

export interface BlockNoteStyles {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  code?: boolean;
}

export type BlockNoteInline =
  | { type: 'text'; text: string; styles: BlockNoteStyles }
  | {
      type: 'link';
      href: string;
      content: Array<{ type: 'text'; text: string; styles: BlockNoteStyles }>;
    };

export interface BlockNoteBlock {
  id: string;
  type: string;
  props: Record<string, unknown>;
  content?: unknown;
  children: BlockNoteBlock[];
}

const ALLOWED_TAGS = new Set([
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'ul',
  'ol',
  'li',
  'blockquote',
  'figure',
  'figcaption',
  'img',
  'a',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'code',
  'pre',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'hr',
  'br',
]);

const CONTAINER_UNWRAP_TAGS = new Set([
  'div',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'aside',
  'span',
]);

const SHORTCODE_REGEX = /\[(?:dflip|gslogo|wpforms|embedpress)[^\]]*\]/gi;

function isElement(node: AnyNode): node is Element {
  return node.type === 'tag';
}

function normalizeImageUrl(rawSrc: string | undefined): string {
  if (!rawSrc) return '';
  const trimmed = rawSrc.trim();
  if (!trimmed || trimmed.startsWith('data:')) return '';
  return trimmed;
}

/**
 * Cleans raw WordPress Gutenberg/Stackable HTML into semantic HTML
 * while collecting all referenced image URLs.
 */
export function cleanWordPressHtml(rawHtml: string): {
  html: string;
  imageUrls: string[];
  plainText: string;
} {
  if (!rawHtml || !rawHtml.trim()) {
    return { html: '', imageUrls: [], plainText: '' };
  }

  const stripped = rawHtml
    .replace(/<!--[\s\S]*?-->/g, '\n')
    .replace(SHORTCODE_REGEX, '');

  const $ = cheerio.load(`<div id="wp-root">${stripped}</div>`, {
    xml: false,
  });

  const root = $('#wp-root');

  // Remove style/script/svg/spacer noise
  root.find('style, script, noscript, iframe[src=""], .stk-block-spacer, .wp-block-spacer').remove();

  const imageUrls = new Set<string>();

  // Normalize images first
  root.find('img').each((_, el) => {
    const $img = $(el);
    const src =
      normalizeImageUrl($img.attr('data-src')) ||
      normalizeImageUrl($img.attr('data-lazy-src')) ||
      normalizeImageUrl($img.attr('src'));

    if (!src) {
      $img.remove();
      return;
    }

    // Replace Facebook 16x16 emoji images with their native Unicode alt text
    if (src.includes('fbcdn.net/images/emoji.php')) {
      const emojiAlt = ($img.attr('alt') || '').trim();
      $img.replaceWith(emojiAlt);
      return;
    }

    imageUrls.add(src);
    const alt = ($img.attr('alt') || '').trim();
    $img.removeAttr('class style srcset sizes width height loading decoding fetchpriority data-src data-lazy-src data-id');
    $img.attr('src', src);
    if (alt) {
      $img.attr('alt', alt);
    } else {
      $img.attr('alt', '');
    }
  });

  // Unwrap structural wrappers (Stackable columns/cards/containers) bottom-up
  for (let pass = 0; pass < 8; pass++) {
    let unwrapped = false;
    root.find('*').each((_, el) => {
      if (!isElement(el)) return;
      const tag = el.tagName.toLowerCase();
      if (CONTAINER_UNWRAP_TAGS.has(tag)) {
        const $el = $(el);
        const contents = $el.contents();
        if (contents.length === 0) {
          $el.remove();
        } else {
          $el.replaceWith(contents);
        }
        unwrapped = true;
      }
    });
    if (!unwrapped) break;
  }

  // Strip unnecessary attributes from remaining semantic tags and remove disallowed tags
  root.find('*').each((_, el) => {
    if (!isElement(el)) return;
    const tag = el.tagName.toLowerCase();
    const $el = $(el);

    if (!ALLOWED_TAGS.has(tag)) {
      if (tag === 'style' || tag === 'script') {
        $el.remove();
      } else {
        $el.replaceWith($el.contents());
      }
      return;
    }

    if (tag === 'a') {
      const href = ($el.attr('href') || '').trim();
      const target = $el.attr('target');
      $el.removeAttr('class style id data-block-id data-v aria-label rel');
      if (href) $el.attr('href', href);
      if (target === '_blank') {
        $el.attr('target', '_blank');
        $el.attr('rel', 'noopener noreferrer');
      } else {
        $el.removeAttr('target');
      }
    } else if (tag !== 'img') {
      const attrs = Object.keys(el.attribs || {});
      for (const attr of attrs) {
        $el.removeAttr(attr);
      }
    }
  });

  // Remove empty paragraphs/headings/lists (unless containing img or br)
  root.find('p, h1, h2, h3, h4, h5, h6, li, blockquote, figcaption').each((_, el) => {
    const $el = $(el);
    const hasMedia = $el.find('img, hr').length > 0;
    const text = $el.text().replace(/\u00a0/g, ' ').trim();
    if (!hasMedia && text.length === 0) {
      $el.remove();
    }
  });

  // Wrap orphan <li> directly under root into <ul>
  const rootChildren = root.children().toArray();
  let orphanLis: Element[] = [];
  for (const child of rootChildren) {
    if (isElement(child) && child.tagName.toLowerCase() === 'li') {
      orphanLis.push(child);
    } else if (orphanLis.length > 0) {
      const $ul = $('<ul></ul>');
      $(orphanLis[0]).before($ul);
      for (const li of orphanLis) $ul.append(li);
      orphanLis = [];
    }
  }
  if (orphanLis.length > 0) {
    const $ul = $('<ul></ul>');
    $(orphanLis[0]).before($ul);
    for (const li of orphanLis) $ul.append(li);
  }

  const cleanHtml = (root.html() || '').replace(/\n{3,}/g, '\n\n').trim();
  const plainText = root.text().replace(/\s+/g, ' ').trim();

  return {
    html: cleanHtml,
    imageUrls: Array.from(imageUrls),
    plainText,
  };
}

function collectInlineContent(
  $: cheerio.CheerioAPI,
  nodes: AnyNode[],
  activeStyles: BlockNoteStyles = {}
): BlockNoteInline[] {
  const result: BlockNoteInline[] = [];

  for (const node of nodes) {
    if (node.type === 'text') {
      const text = node.data.replace(/\r?\n/g, ' ');
      if (text.length > 0) {
        result.push({ type: 'text', text, styles: { ...activeStyles } });
      }
      continue;
    }

    if (!isElement(node)) continue;
    const tag = node.tagName.toLowerCase();

    if (tag === 'br') {
      result.push({ type: 'text', text: '\n', styles: { ...activeStyles } });
      continue;
    }

    if (tag === 'a') {
      const href = ($(node).attr('href') || '').trim();
      const linkContent = collectInlineContent($, node.children, activeStyles).flatMap((item) =>
        item.type === 'text' ? [item] : item.content
      );
      if (href && linkContent.length > 0) {
        result.push({ type: 'link', href, content: linkContent });
      } else {
        result.push(...linkContent);
      }
      continue;
    }

    const nextStyles: BlockNoteStyles = { ...activeStyles };
    if (tag === 'strong' || tag === 'b') nextStyles.bold = true;
    if (tag === 'em' || tag === 'i') nextStyles.italic = true;
    if (tag === 'u') nextStyles.underline = true;
    if (tag === 's' || tag === 'del') nextStyles.strike = true;
    if (tag === 'code') nextStyles.code = true;

    result.push(...collectInlineContent($, node.children, nextStyles));
  }

  // Trim leading/trailing pure whitespace chunks if array ends up empty
  const joined = result
    .map((n) => (n.type === 'text' ? n.text : n.content.map((c) => c.text).join('')))
    .join('')
    .trim();

  return joined.length > 0 ? result : [];
}

function makeBlock(
  type: string,
  props: Record<string, unknown>,
  content: unknown,
  children: BlockNoteBlock[] = []
): BlockNoteBlock {
  return {
    id: crypto.randomUUID(),
    type,
    props,
    ...(content !== undefined ? { content } : {}),
    children,
  };
}

/**
 * Converts cleaned semantic HTML into BlockNote PartialBlock JSON objects.
 */
export function htmlToBlockNoteBlocks(cleanHtml: string): BlockNoteBlock[] {
  if (!cleanHtml.trim()) return [];

  const $ = cheerio.load(`<div id="bn-root">${cleanHtml}</div>`, { xml: false });
  const root = $('#bn-root');
  const blocks: BlockNoteBlock[] = [];

  for (const node of root.contents().toArray()) {
    if (node.type === 'text') {
      const text = node.data.replace(/\s+/g, ' ').trim();
      if (text) {
        blocks.push(
          makeBlock('paragraph', { textColor: 'default', backgroundColor: 'default', textAlignment: 'left' }, [
            { type: 'text', text, styles: {} },
          ])
        );
      }
      continue;
    }

    if (!isElement(node)) continue;
    const tag = node.tagName.toLowerCase();

    if (/^h[1-6]$/.test(tag)) {
      const rawLevel = Number(tag.slice(1));
      const level = rawLevel <= 1 ? 1 : rawLevel === 2 ? 2 : 3;
      const inline = collectInlineContent($, node.children);
      if (inline.length > 0) {
        blocks.push(
          makeBlock('heading', { level, textColor: 'default', backgroundColor: 'default', textAlignment: 'left' }, inline)
        );
      }
      continue;
    }

    if (tag === 'p' || tag === 'blockquote') {
      const $imgs = $(node).find('img');
      if ($imgs.length > 0 && $(node).text().trim().length === 0) {
        $imgs.each((_, imgEl) => {
          const url = $(imgEl).attr('src') || '';
          const caption = $(imgEl).attr('alt') || '';
          if (url) {
            blocks.push(
              makeBlock('image', { url, caption, name: '', showPreview: true, textAlignment: 'left' }, undefined)
            );
          }
        });
        continue;
      }

      const inline = collectInlineContent($, node.children);
      if (inline.length > 0) {
        blocks.push(
          makeBlock('paragraph', { textColor: 'default', backgroundColor: 'default', textAlignment: 'left' }, inline)
        );
      }
      continue;
    }

    if (tag === 'figure' || tag === 'img') {
      const $img = tag === 'img' ? $(node) : $(node).find('img').first();
      const url = $img.attr('src') || '';
      const caption =
        $(node).find('figcaption').text().trim() || ($img.attr('alt') || '').trim();
      if (url) {
        blocks.push(
          makeBlock('image', { url, caption, name: '', showPreview: true, textAlignment: 'left' }, undefined)
        );
      }
      continue;
    }

    if (tag === 'ul' || tag === 'ol') {
      const blockType = tag === 'ol' ? 'numberedListItem' : 'bulletListItem';
      $(node)
        .children('li')
        .each((_, liEl) => {
          const inline = collectInlineContent(
            $,
            liEl.children.filter((c) => !(isElement(c) && ['ul', 'ol'].includes(c.tagName.toLowerCase())))
          );
          if (inline.length > 0) {
            blocks.push(
              makeBlock(
                blockType,
                { textColor: 'default', backgroundColor: 'default', textAlignment: 'left' },
                inline
              )
            );
          }
        });
      continue;
    }

    if (tag === 'table') {
      const rows: Array<{ cells: BlockNoteInline[][] }> = [];
      $(node)
        .find('tr')
        .each((_, trEl) => {
          const cells: BlockNoteInline[][] = [];
          $(trEl)
            .find('th, td')
            .each((__, cellEl) => {
              cells.push(collectInlineContent($, cellEl.children));
            });
          if (cells.length > 0) rows.push({ cells });
        });
      if (rows.length > 0) {
        blocks.push(
          makeBlock('table', { textColor: 'default' }, { type: 'tableContent', rows })
        );
      }
      continue;
    }

    if (tag === 'pre') {
      const code = $(node).text();
      if (code.trim()) {
        blocks.push(
          makeBlock('codeBlock', { language: 'text' }, [{ type: 'text', text: code, styles: {} }])
        );
      }
      continue;
    }

    // Fallback for any unhandled container/element with text
    const fallbackInline = collectInlineContent($, node.children);
    if (fallbackInline.length > 0) {
      blocks.push(
        makeBlock('paragraph', { textColor: 'default', backgroundColor: 'default', textAlignment: 'left' }, fallbackInline)
      );
    }
  }

  return blocks;
}

/**
 * Rewrites migrated WordPress media URLs in both HTML and BlockNote JSON.
 */
export function rewriteImageUrls(
  html: string,
  blocks: BlockNoteBlock[],
  urlMap: Map<string, string>
): { html: string; blocks: BlockNoteBlock[] } {
  let updatedHtml = html;
  for (const [oldUrl, newUrl] of urlMap.entries()) {
    if (oldUrl !== newUrl && updatedHtml.includes(oldUrl)) {
      updatedHtml = updatedHtml.split(oldUrl).join(newUrl);
    }
  }

  const mapBlock = (block: BlockNoteBlock): BlockNoteBlock => {
    const props = { ...block.props };
    if (typeof props.url === 'string' && urlMap.has(props.url)) {
      props.url = urlMap.get(props.url);
    }
    return {
      ...block,
      props,
      children: block.children.map(mapBlock),
    };
  };

  return {
    html: updatedHtml,
    blocks: blocks.map(mapBlock),
  };
}

const TAG_ALIAS_MAP: Record<string, string> = {
  adi: 'ADI',
  'adi-en': 'ADI',
  alzheimer: 'Alzheimer',
  "alzheimer's disease": 'Alzheimer',
  'alzheimers-disease': 'Alzheimer',
  weaad: 'WEAAD',
  unidop: 'UNIDOP',
  alap: 'ALAP',
  vtv: 'VTV',
  'benh-alzheimer': 'Alzheimer',
};

/**
 * Deduplicates and normalizes mixed-case/bilingual WordPress tags.
 */
export function normalizeTags(rawTags: string[]): string[] {
  const seen = new Map<string, string>();
  for (const tag of rawTags) {
    const trimmed = tag.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    const canonical = TAG_ALIAS_MAP[lower] || trimmed;
    const key = canonical.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, canonical);
    }
  }
  return Array.from(seen.values());
}

export function buildExcerpt(plainText: string, maxLength = 190): string {
  const clean = plainText.replace(/\s+/g, ' ').trim();
  if (!clean || clean.length <= maxLength) return clean;
  const slice = clean.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 80 ? slice.slice(0, lastSpace) : slice).trim()}...`;
}

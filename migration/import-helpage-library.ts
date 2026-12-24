import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { XMLParser } from 'fast-xml-parser';
import sharp from 'sharp';
import { getAdminDb, getAdminStorage } from '../src/lib/firebase-admin';
import { findTopicTerm, findTypeTerm } from '../src/lib/library-taxonomies';
import type {
  LocalizedRichContent,
  MediaDoc,
  MediaRef,
  ResourceDoc,
} from '../src/types/cms';
import {
  buildExcerpt,
  cleanWordPressHtml,
  htmlToBlockNoteBlocks,
  normalizeTags,
} from './lib/html-to-blocks';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const COMMIT = process.argv.includes('--commit') && !process.argv.includes('--dry-run');
const XML_PATH = path.resolve(
  process.cwd(),
  'migration/raw/helpageinternationaltivitnam.WordPress.2026-12-24.xml',
);
const PREVIEW_PATH = path.resolve(process.cwd(), 'migration/raw/helpage-dry-run-preview.json');
const EXISTING_CACHE_PATH = path.resolve(process.cwd(), '.content-cache/resources.json');
const STORAGE_PREFIX = 'uploads/migrated/helpage-library';
const HELPAGE_ORIGIN = 'https://helpagevietnam.org/';

const POLICY_TYPE_SLUG = 'van-ban-phap-quy';
const DRAFT_8083_SLUG =
  'quyet-dinh-so-403-qd-byt-cua-bo-y-te-ve-ban-hanh-ke-hoach-hanh-dong-thuc-hien-chuong-trinh-cham-soc-suc-khoe-nguoi-cao-tuoi-den-nam-2030';

interface RawWpCategoryTag {
  '#text'?: string;
  '@_domain'?: string;
  '@_nicename'?: string;
}

interface RawWpPostMeta {
  'wp:meta_key'?: string;
  'wp:meta_value'?: unknown;
}

interface RawWpItem {
  title?: string;
  link?: string;
  'content:encoded'?: string;
  'excerpt:encoded'?: string;
  'wp:post_id'?: string | number;
  'wp:post_date_gmt'?: string;
  'wp:post_date'?: string;
  'wp:post_modified_gmt'?: string;
  'wp:post_name'?: string;
  'wp:status'?: string;
  'wp:post_type'?: string;
  'wp:attachment_url'?: string;
  category?: RawWpCategoryTag | RawWpCategoryTag[];
  'wp:postmeta'?: RawWpPostMeta | RawWpPostMeta[];
}

interface WpAttachment {
  id: string;
  url: string;
  title: string;
  alt: string;
}

interface ParsedHelpAgeDoc {
  id: string;
  status: 'publish' | 'draft' | 'trash' | string;
  lang: string;
  transGroup: string;
  slug: string;
  link: string;
  title: string;
  wpDate: string;
  wpDateGmt: string;
  wpModifiedGmt: string;
  author: string;
  publishingDateRaw: string;
  format: string;
  synopsis: string;
  downloadUrl: string;
  embedUrl: string;
  extraHtml: string;
  thumbId: string;
  thumb?: WpAttachment;
  rawTypeSlugs: string[];
  rawTopicSlugs: string[];
  rawTags: string[];
}

function asArray<T>(val: T | T[] | undefined): T[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function asString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\u00a0/g, ' ')
    .trim();
}

function getMetaMap(item: RawWpItem): Map<string, string> {
  const map = new Map<string, string>();
  for (const pm of asArray(item['wp:postmeta'])) {
    const key = asString(pm['wp:meta_key']);
    if (key) map.set(key, asString(pm['wp:meta_value']));
  }
  return map;
}

function toIsoDate(wpDate: string | undefined, fallback?: string): string {
  const raw = asString(wpDate);
  if (!raw || raw.startsWith('0000-')) {
    return fallback || new Date().toISOString();
  }
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}${raw.endsWith('Z') ? '' : 'Z'}`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime())
    ? fallback || new Date().toISOString()
    : parsed.toISOString();
}

function slugifyVi(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeForCompare(text: string): string {
  return decodeHtmlEntities(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeEmbedUrlForCompare(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    // Drop query parameters so ?sb=/details variants still match the same Box file
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '').toLowerCase();
  } catch {
    return trimmed.toLowerCase();
  }
}

function extractPolicyDocNumber(title: string): string | null {
  const match = title.match(/\b(\d+\s*\/\s*(?:QĐ|NĐ|NQ|TT|CT|TB|VBHN)-[A-ZĐa-zđ0-9]+)\b/i);
  if (!match) return null;
  return match[1].replace(/\s+/g, '').toLowerCase();
}

function deriveBoxDownloadUrl(embedUrl: string): string | undefined {
  const trimmed = embedUrl.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (!/(?:^|\.)box\.com$/i.test(parsed.hostname)) return undefined;
    const match = parsed.pathname.match(/\/embed\/s\/([a-zA-Z0-9_-]+)/i);
    if (!match) return undefined;
    const fileMatch = parsed.pathname.match(/\/file\/(\d+)/i);
    if (fileMatch) {
      return `https://${parsed.host}/s/${match[1]}/file/${fileMatch[1]}`;
    }
    return `https://${parsed.host}/s/${match[1]}`;
  } catch {
    return undefined;
  }
}

function extractEmbedAndRemainder(rawContent: string): {
  embedUrl: string;
  extraHtml: string;
} {
  let embedUrl = '';
  const blockMatch = rawContent.match(
    /<!--\s*wp:embedpress\/embedpress\s+(\{[\s\S]*?\})\s*-->/i,
  );
  if (blockMatch) {
    try {
      const payload = JSON.parse(blockMatch[1]) as { url?: string };
      if (payload.url) embedUrl = String(payload.url).trim();
    } catch {
      // Fallback to iframe src below
    }
  }
  if (!embedUrl) {
    const iframeMatch = rawContent.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (iframeMatch?.[1]) embedUrl = decodeHtmlEntities(iframeMatch[1].trim());
  }

  const stripped = rawContent
    .replace(
      /<!--\s*wp:embedpress\/embedpress[\s\S]*?<!--\s*\/wp:embedpress\/embedpress\s*-->/gi,
      '',
    )
    .trim();

  const textOnly = stripped
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    embedUrl,
    extraHtml: textOnly.length > 0 ? stripped : '',
  };
}

function parsePolicyEnactmentDate(
  rawDate: string,
  docId: string,
): { displayDate: string; publishedAtIso: string; fixedFrom?: string } | null {
  let candidate = rawDate.trim();
  let fixedFrom: string | undefined;

  // Known typo on HelpAge ID 8066 (Nghị định 168/2026/NĐ-CP): ACF says 15-05-2016
  if (docId === '8066' && candidate === '15-05-2016') {
    fixedFrom = candidate;
    candidate = '15-05-2026';
  }

  const match = candidate.match(/^(\d{1,2})\s*[-/]\s*(\d{1,2})\s*[-/]\s*(\d{4})$/);
  if (!match) return null;

  const day = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const year = Number.parseInt(match[3], 10);
  if (day < 1 || day > 31 || month < 1 || month > 12 || year < 1900 || year > 2100) {
    return null;
  }

  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const yyyy = String(year);
  return {
    displayDate: `${dd}/${mm}/${yyyy}`,
    publishedAtIso: `${yyyy}-${mm}-${dd}T00:00:00.000Z`,
    ...(fixedFrom ? { fixedFrom } : {}),
  };
}

function deriveLegacyResourceType(primaryTypeSlug: string): ResourceDoc['resourceType'] {
  switch (primaryTypeSlug) {
    case 'bao-cao-nghien-cuu':
      return 'report';
    case 'tai-lieu-huong-dan':
      return 'guide';
    case 'mau-bieu-cong-cu-quan-ly':
      return 'toolkit';
    case 'van-ban-phap-quy':
      return 'policy';
    case 'an-pham-truyen-thong':
    case 'khuyen-nghi-chinh-sach':
    default:
      return 'publication';
  }
}

function normalizeTaxonomies(
  rawTypeSlugs: string[],
  rawTopicSlugs: string[],
  unmappedWarnings: string[],
  docId: string,
): {
  typeSlugs: string[];
  typeSlug: string;
  resourceType: ResourceDoc['resourceType'];
  topicSlugs: string[];
} {
  const canonicalTypes: string[] = [];
  for (const raw of rawTypeSlugs) {
    const term = findTypeTerm(raw);
    if (term) {
      if (!canonicalTypes.includes(term.slug)) canonicalTypes.push(term.slug);
    } else {
      unmappedWarnings.push(`Doc ${docId}: unmapped document_type "${raw}"`);
    }
  }

  const canonicalTopics: string[] = [];
  for (const raw of rawTopicSlugs) {
    const term = findTopicTerm(raw);
    if (term) {
      if (!canonicalTopics.includes(term.slug)) canonicalTopics.push(term.slug);
    } else {
      unmappedWarnings.push(`Doc ${docId}: unmapped document_topic "${raw}"`);
    }
  }

  // Prefer a child term over its parent term for the primary badge/label
  const childType = canonicalTypes.find((slug) => Boolean(findTypeTerm(slug)?.parentSlug));
  const primaryTypeSlug = childType || canonicalTypes[0] || 'an-pham-truyen-thong';

  return {
    typeSlugs: canonicalTypes,
    typeSlug: primaryTypeSlug,
    resourceType: deriveLegacyResourceType(primaryTypeSlug),
    topicSlugs: canonicalTopics,
  };
}

function buildLocalizedContent(doc: ParsedHelpAgeDoc): LocalizedRichContent {
  const title = decodeHtmlEntities(doc.title);
  const synopsis = decodeHtmlEntities(doc.synopsis);

  if (doc.extraHtml) {
    const cleaned = cleanWordPressHtml(doc.extraHtml);
    const blocks = htmlToBlockNoteBlocks(cleaned.html);
    return {
      enabled: true,
      title,
      excerpt: synopsis || buildExcerpt(cleaned.plainText),
      blocks,
      html: cleaned.html,
    };
  }

  return {
    enabled: true,
    title,
    excerpt: synopsis,
    blocks: [],
    html: '',
  };
}

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefinedDeep(val);
      }
    }
    return out as T;
  }
  return value;
}

function buildStorageObjectPath(originalUrl: string): {
  storagePath: string;
  isRaster: boolean;
  ext: string;
} {
  const parsed = new URL(originalUrl);
  const cleanBase = path.basename(parsed.pathname).replace(/[^a-zA-Z0-9._-]/g, '-');
  const ext = path.extname(cleanBase).toLowerCase();
  const stem = path.basename(cleanBase, ext);
  const hash = crypto.createHash('sha1').update(originalUrl).digest('hex').slice(0, 8);
  const isRaster = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
  const finalExt = isRaster ? '.webp' : ext || '.bin';
  return {
    storagePath: `${STORAGE_PREFIX}/${stem}-${hash}${finalExt}`,
    isRaster,
    ext: finalExt,
  };
}

async function migrateCoverImages(
  urls: string[],
): Promise<{ urlMap: Map<string, string>; mediaDocs: MediaDoc[] }> {
  const storage = getAdminStorage();
  const bucket = storage.bucket();
  const urlMap = new Map<string, string>();
  const mediaDocs: MediaDoc[] = [];

  console.log(`Uploading ${urls.length} cover image(s) to gs://${bucket.name}/${STORAGE_PREFIX}/ ...`);

  let idx = 0;
  for (const originalUrl of urls) {
    idx++;
    const { storagePath, isRaster, ext } = buildStorageObjectPath(originalUrl);
    const file = bucket.file(storagePath);
    const docId = crypto.createHash('sha1').update(storagePath).digest('hex').slice(0, 20);
    const [exists] = await file.exists();

    if (exists) {
      const [existingMeta] = await file.getMetadata();
      const existingToken = String(existingMeta.metadata?.firebaseStorageDownloadTokens || '');
      const token = existingToken || crypto.randomUUID();
      if (!existingToken) {
        await file.setMetadata({
          metadata: {
            ...existingMeta.metadata,
            firebaseStorageDownloadTokens: token,
          },
        });
      }
      const encodedPath = encodeURIComponent(storagePath);
      const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${token}`;
      urlMap.set(originalUrl, downloadUrl);
      mediaDocs.push({
        id: docId,
        url: downloadUrl,
        path: storagePath,
        filename: path.basename(storagePath),
        mimeType: existingMeta.contentType || 'image/webp',
        sizeBytes: Number(existingMeta.size || 0),
        uploadedBy: 'helpage-library-migration',
        createdAt: new Date().toISOString(),
      });
      console.log(`  [REUSED ${idx}/${urls.length}] ${storagePath}`);
      continue;
    }

    const res = await fetch(originalUrl, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) {
      throw new Error(`Failed to fetch cover image HTTP ${res.status}: ${originalUrl}`);
    }

    const rawBuffer = Buffer.from(await res.arrayBuffer());
    let uploadBuffer: Buffer = rawBuffer;
    let mimeType = res.headers.get('content-type') || 'application/octet-stream';
    let width: number | undefined;
    let height: number | undefined;

    if (isRaster) {
      const image = sharp(rawBuffer).rotate();
      const meta = await image.metadata();
      const converted = await image
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer({ resolveWithObject: true });

      uploadBuffer = converted.data;
      mimeType = 'image/webp';
      width = converted.info.width || meta.width;
      height = converted.info.height || meta.height;
    } else if (ext === '.svg') {
      mimeType = 'image/svg+xml';
    }

    const token = crypto.randomUUID();
    await file.save(uploadBuffer, {
      resumable: false,
      metadata: {
        contentType: mimeType,
        cacheControl: 'public, max-age=31536000, immutable',
        metadata: {
          firebaseStorageDownloadTokens: token,
          legacySourceUrl: originalUrl,
        },
      },
    });

    const encodedPath = encodeURIComponent(storagePath);
    const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${token}`;
    urlMap.set(originalUrl, downloadUrl);
    mediaDocs.push({
      id: docId,
      url: downloadUrl,
      path: storagePath,
      filename: path.basename(storagePath),
      mimeType,
      sizeBytes: uploadBuffer.byteLength,
      ...(width ? { width } : {}),
      ...(height ? { height } : {}),
      uploadedBy: 'helpage-library-migration',
      createdAt: new Date().toISOString(),
    });
    console.log(
      `  [UPLOADED ${idx}/${urls.length}] ${storagePath} (${Math.round(uploadBuffer.byteLength / 1024)} KB)`,
    );
  }

  return { urlMap, mediaDocs };
}

function buildMediaRef(
  thumb: WpAttachment | undefined,
  fallbackAlt: string,
  urlMap: Map<string, string>,
  isEn = false,
): MediaRef | undefined {
  if (!thumb?.url) return undefined;
  const resolvedUrl = urlMap.get(thumb.url) || thumb.url;
  const altText = decodeHtmlEntities(thumb.alt || thumb.title || fallbackAlt);
  return isEn
    ? { url: resolvedUrl, altVi: altText, altEn: altText }
    : { url: resolvedUrl, altVi: altText };
}

async function main(): Promise<void> {
  console.log(`=== HelpAge Library Migration (${COMMIT ? 'COMMIT MODE' : 'DRY-RUN MODE'}) ===`);
  if (!fs.existsSync(XML_PATH)) {
    throw new Error(`XML export not found at: ${XML_PATH}`);
  }

  const xml = fs.readFileSync(XML_PATH, 'utf8');
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    trimValues: true,
  });
  const parsedXml = parser.parse(xml) as {
    rss?: { channel?: { item?: RawWpItem | RawWpItem[] } };
  };
  const items = asArray(parsedXml.rss?.channel?.item);

  // 1. Build attachment map
  const attachmentMap = new Map<string, WpAttachment>();
  for (const item of items) {
    if (asString(item['wp:post_type']) !== 'attachment') continue;
    const id = asString(item['wp:post_id']);
    const url = asString(item['wp:attachment_url']);
    if (!id || !url) continue;
    const metas = getMetaMap(item);
    attachmentMap.set(id, {
      id,
      url,
      title: asString(item.title),
      alt: metas.get('_wp_attachment_image_alt') || '',
    });
  }

  // 2. Parse all `document` items
  const allDocs: ParsedHelpAgeDoc[] = [];
  for (const item of items) {
    if (asString(item['wp:post_type']) !== 'document') continue;
    const metas = getMetaMap(item);
    const cats = asArray(item.category);

    const rawTypeSlugs: string[] = [];
    const rawTopicSlugs: string[] = [];
    const rawTags: string[] = [];
    let lang = 'vi';
    let transGroup = '';

    for (const c of cats) {
      const domain = asString(c['@_domain']);
      const nicename = asString(c['@_nicename']);
      const text = decodeHtmlEntities(asString(c['#text']));
      if (domain === 'language' && nicename) lang = nicename;
      else if (domain === 'post_translations' && nicename) transGroup = nicename;
      else if (domain === 'document_type' && nicename) rawTypeSlugs.push(nicename);
      else if (domain === 'document_topic' && nicename) rawTopicSlugs.push(nicename);
      else if (domain === 'post_tag' && text) rawTags.push(text);
    }

    const { embedUrl, extraHtml } = extractEmbedAndRemainder(asString(item['content:encoded']));
    const thumbId = metas.get('_thumbnail_id') || '';
    const thumb = thumbId ? attachmentMap.get(thumbId) : undefined;

    allDocs.push({
      id: asString(item['wp:post_id']),
      status: asString(item['wp:status']),
      lang,
      transGroup,
      slug: asString(item['wp:post_name']),
      link: asString(item.link),
      title: decodeHtmlEntities(asString(item.title)),
      wpDate: asString(item['wp:post_date']),
      wpDateGmt: asString(item['wp:post_date_gmt']),
      wpModifiedGmt: asString(item['wp:post_modified_gmt']),
      author: decodeHtmlEntities(metas.get('author') || ''),
      publishingDateRaw: metas.get('publishing_date') || '',
      format: decodeHtmlEntities(metas.get('doc_format') || ''),
      synopsis: decodeHtmlEntities(metas.get('synopsis') || ''),
      downloadUrl: metas.get('download') || '',
      embedUrl,
      extraHtml,
      thumbId,
      thumb,
      rawTypeSlugs,
      rawTopicSlugs,
      rawTags,
    });
  }

  const publishedRaw = allDocs.filter((d) => d.status === 'publish');
  const draftsRaw = allDocs.filter((d) => d.status === 'draft');
  const trashedRaw = allDocs.filter((d) => d.status === 'trash');

  // 3. Deduplicate drafts against published items
  const pubEmbedSet = new Set(
    publishedRaw.map((d) => normalizeEmbedUrlForCompare(d.embedUrl)).filter(Boolean),
  );
  const pubTitleSet = new Set(publishedRaw.map((d) => normalizeForCompare(d.title)));
  const pubPolicyNumbers = new Map<string, ParsedHelpAgeDoc>();
  for (const pub of publishedRaw) {
    const docNum = extractPolicyDocNumber(pub.title);
    if (docNum) pubPolicyNumbers.set(docNum, pub);
  }

  const skippedDrafts: Array<{ id: string; title: string; reason: string }> = [];
  const keptDrafts: ParsedHelpAgeDoc[] = [];

  for (const draft of draftsRaw) {
    const normEmbed = normalizeEmbedUrlForCompare(draft.embedUrl);
    const normTitle = normalizeForCompare(draft.title);
    const docNum = extractPolicyDocNumber(draft.title);

    if (normEmbed && pubEmbedSet.has(normEmbed)) {
      const matched = publishedRaw.find(
        (p) => normalizeEmbedUrlForCompare(p.embedUrl) === normEmbed,
      );
      skippedDrafts.push({
        id: draft.id,
        title: draft.title,
        reason: `same Box.com embed URL as published ID ${matched?.id ?? '?'}`,
      });
      continue;
    }
    if (pubTitleSet.has(normTitle)) {
      const matched = publishedRaw.find((p) => normalizeForCompare(p.title) === normTitle);
      skippedDrafts.push({
        id: draft.id,
        title: draft.title,
        reason: `exact title match with published ID ${matched?.id ?? '?'}`,
      });
      continue;
    }
    if (docNum && pubPolicyNumbers.has(docNum)) {
      const matched = pubPolicyNumbers.get(docNum);
      skippedDrafts.push({
        id: draft.id,
        title: draft.title,
        reason: `same policy number (${docNum.toUpperCase()}) as published ID ${matched?.id ?? '?'}`,
      });
      continue;
    }

    keptDrafts.push(draft);
  }

  // 4. Pair published VI <-> EN via Polylang `post_translations`
  const byGroup = new Map<string, ParsedHelpAgeDoc[]>();
  const pairedGroups: Array<{ vi: ParsedHelpAgeDoc; en: ParsedHelpAgeDoc }> = [];
  const standaloneVi: ParsedHelpAgeDoc[] = [];
  const unpairedEn: ParsedHelpAgeDoc[] = [];

  for (const doc of publishedRaw) {
    if (doc.transGroup) {
      const list = byGroup.get(doc.transGroup) || [];
      list.push(doc);
      byGroup.set(doc.transGroup, list);
    } else if (doc.lang === 'en') {
      unpairedEn.push(doc);
    } else {
      standaloneVi.push(doc);
    }
  }

  for (const [, group] of byGroup) {
    const viDoc = group.find((g) => g.lang === 'vi');
    const enDoc = group.find((g) => g.lang === 'en');
    if (viDoc && enDoc) {
      pairedGroups.push({ vi: viDoc, en: enDoc });
    } else if (viDoc) {
      standaloneVi.push(viDoc);
    } else if (enDoc) {
      unpairedEn.push(enDoc);
    }
  }

  if (unpairedEn.length > 0) {
    console.warn(
      'WARNING: Unpaired EN documents found:',
      unpairedEn.map((d) => ({ id: d.id, slug: d.slug, title: d.title })),
    );
  }

  // 5. Collect cover image URLs (all unique VI + EN covers)
  const uniqueCoverUrls = new Set<string>();
  for (const pair of pairedGroups) {
    if (pair.vi.thumb?.url) uniqueCoverUrls.add(pair.vi.thumb.url);
    if (pair.en.thumb?.url) uniqueCoverUrls.add(pair.en.thumb.url);
  }
  for (const doc of [...standaloneVi, ...keptDrafts]) {
    if (doc.thumb?.url) uniqueCoverUrls.add(doc.thumb.url);
  }

  const coverUrlList = Array.from(uniqueCoverUrls);
  let mediaUrlMap = new Map<string, string>();
  let mediaDocsToWrite: MediaDoc[] = [];

  if (COMMIT) {
    const migrated = await migrateCoverImages(coverUrlList);
    mediaUrlMap = migrated.urlMap;
    mediaDocsToWrite = migrated.mediaDocs;
  }

  // 6. Build normalized ResourceDoc entries
  const unmappedWarnings: string[] = [];
  const policyDateIssues: string[] = [];
  const typoFixes: string[] = [];
  const missingEmbedPublished: string[] = [];
  const policyDatesReport: Array<{
    id: string;
    slug: string;
    status: string;
    rawAcfDate: string;
    publishingDate: string;
    publishedAt: string;
    title: string;
  }> = [];
  const pairedBilingualReport: Array<{
    viId: string;
    enId: string;
    slug: string;
    enSlug: string;
    hasViCover: boolean;
    hasEnCover: boolean;
    viEmbed: string;
    enEmbed: string;
    enDownloadDerived: boolean;
  }> = [];

  const resources: ResourceDoc[] = [];

  function buildResource(
    viDoc: ParsedHelpAgeDoc,
    enDoc: ParsedHelpAgeDoc | undefined,
    status: 'published' | 'draft',
  ): ResourceDoc {
    let rawTypes = [...viDoc.rawTypeSlugs];
    let rawTopics = [...viDoc.rawTopicSlugs];
    let slug = viDoc.slug || slugifyVi(viDoc.title);
    let author = viDoc.author;

    // Specific approved overrides
    if (viDoc.id === '8079') {
      rawTypes = [POLICY_TYPE_SLUG];
      rawTopics = ['gia-hoa-dan-so'];
      typoFixes.push(
        'ID 8079 (NQ 109/NQ-CP): assigned type=van-ban-phap-quy, topic=gia-hoa-dan-so',
      );
    }
    if (viDoc.id === '8083') {
      slug = DRAFT_8083_SLUG;
      rawTypes = [POLICY_TYPE_SLUG];
      rawTopics = ['suc-khoe-cham-soc'];
      author = author || 'Bộ Y tế';
      typoFixes.push(
        `ID 8083 (draft QĐ 403/QĐ-BYT): generated slug, assigned type=van-ban-phap-quy, topic=suc-khoe-cham-soc, author="Bộ Y tế"`,
      );
    }

    const tax = normalizeTaxonomies(rawTypes, rawTopics, unmappedWarnings, viDoc.id);
    const isPolicy = tax.typeSlugs.includes(POLICY_TYPE_SLUG);

    if (status === 'published' && !viDoc.embedUrl) {
      missingEmbedPublished.push(`VI ID ${viDoc.id} (${slug})`);
    }
    if (status === 'published' && enDoc && !enDoc.embedUrl) {
      missingEmbedPublished.push(`EN ID ${enDoc.id} (${enDoc.slug})`);
    }

    // Dates: Policy enactment date rule
    const defaultPublishedAt = toIsoDate(viDoc.wpDateGmt, toIsoDate(viDoc.wpDate));
    const updatedAt = toIsoDate(viDoc.wpModifiedGmt, defaultPublishedAt);
    let publishedAt = defaultPublishedAt;
    let publishingDate = viDoc.publishingDateRaw || undefined;

    if (isPolicy) {
      const parsedPolicy = parsePolicyEnactmentDate(viDoc.publishingDateRaw, viDoc.id);
      if (parsedPolicy) {
        publishedAt = parsedPolicy.publishedAtIso;
        publishingDate = parsedPolicy.displayDate;
        if (parsedPolicy.fixedFrom) {
          typoFixes.push(
            `ID ${viDoc.id}: corrected ACF publishing_date typo "${parsedPolicy.fixedFrom}" -> "${parsedPolicy.displayDate}"`,
          );
        }
      } else if (status === 'published') {
        policyDateIssues.push(
          `Published policy ID ${viDoc.id} has unparseable ACF publishing_date="${viDoc.publishingDateRaw}"`,
        );
      }
      policyDatesReport.push({
        id: viDoc.id,
        slug,
        status,
        rawAcfDate: viDoc.publishingDateRaw,
        publishingDate: publishingDate || '(empty)',
        publishedAt,
        title: viDoc.title.slice(0, 95),
      });
    }

    const format = viDoc.format || enDoc?.format || (viDoc.embedUrl ? 'PDF' : undefined);
    const viDownload = viDoc.downloadUrl || deriveBoxDownloadUrl(viDoc.embedUrl);
    const enDownloadDerived = Boolean(enDoc && !enDoc.downloadUrl && enDoc.embedUrl);
    const enDownload = enDoc
      ? enDoc.downloadUrl || deriveBoxDownloadUrl(enDoc.embedUrl)
      : undefined;

    if (enDoc && enDownloadDerived && enDownload) {
      typoFixes.push(
        `EN ID ${enDoc.id}: derived externalDownloadUrl "${enDownload}" from Box.com embedUrl`,
      );
    }

    if (enDoc) {
      pairedBilingualReport.push({
        viId: viDoc.id,
        enId: enDoc.id,
        slug,
        enSlug: enDoc.slug,
        hasViCover: Boolean(viDoc.thumb?.url),
        hasEnCover: Boolean(enDoc.thumb?.url),
        viEmbed: viDoc.embedUrl,
        enEmbed: enDoc.embedUrl,
        enDownloadDerived,
      });
    }

    const mergedTags = normalizeTags([
      ...viDoc.rawTags,
      ...(enDoc ? enDoc.rawTags : []),
    ]);

    const featuredImage = buildMediaRef(viDoc.thumb, viDoc.title, mediaUrlMap, false);
    const enFeaturedImage = enDoc
      ? buildMediaRef(enDoc.thumb, enDoc.title, mediaUrlMap, true)
      : undefined;

    const viLocalized = buildLocalizedContent(viDoc);
    const enLocalized: LocalizedRichContent = enDoc
      ? buildLocalizedContent(enDoc)
      : { enabled: false, title: '', excerpt: '', blocks: [], html: '' };

    return {
      id: slug,
      slug,
      ...(enDoc ? { enSlug: enDoc.slug } : {}),
      status,
      ...(featuredImage ? { featuredImage } : {}),
      ...(enFeaturedImage ? { enFeaturedImage } : {}),
      publishedAt,
      updatedAt,
      resourceType: tax.resourceType,
      typeSlug: tax.typeSlug,
      typeSlugs: tax.typeSlugs,
      topicSlugs: tax.topicSlugs,
      tags: mergedTags,
      ...(author ? { author } : {}),
      ...(enDoc?.author ? { enAuthor: enDoc.author } : {}),
      ...(publishingDate ? { publishingDate } : {}),
      ...(enDoc
        ? enDoc.publishingDateRaw || publishingDate
          ? { enPublishingDate: enDoc.publishingDateRaw || publishingDate }
          : {}
        : {}),
      ...(format ? { format } : {}),
      ...(viDoc.embedUrl ? { embedUrl: viDoc.embedUrl } : {}),
      ...(enDoc?.embedUrl ? { enEmbedUrl: enDoc.embedUrl } : {}),
      ...(viDownload ? { externalDownloadUrl: viDownload } : {}),
      ...(enDownload ? { enExternalDownloadUrl: enDownload } : {}),
      attachments: [],
      vi: viLocalized,
      en: enLocalized,
      ...(viDoc.link ? { legacyWpUrl: viDoc.link } : {}),
    };
  }

  for (const pair of pairedGroups) {
    resources.push(buildResource(pair.vi, pair.en, 'published'));
  }
  for (const doc of standaloneVi) {
    resources.push(buildResource(doc, undefined, 'published'));
  }
  for (const draft of keptDrafts) {
    resources.push(buildResource(draft, undefined, 'draft'));
  }

  // Sort policy report chronologically descending for easy visual check
  policyDatesReport.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  // 7. Collision check against existing VIOBA resources cache
  const existingViobaSlugs = new Set<string>();
  const existingViobaTitles = new Set<string>();
  if (fs.existsSync(EXISTING_CACHE_PATH)) {
    const existing = JSON.parse(fs.readFileSync(EXISTING_CACHE_PATH, 'utf8')) as ResourceDoc[];
    for (const r of existing) {
      if (r.legacyWpUrl && r.legacyWpUrl.startsWith(HELPAGE_ORIGIN)) continue;
      existingViobaSlugs.add(r.slug);
      existingViobaTitles.add(normalizeForCompare(r.vi.title));
    }
  }
  const collisions = resources.filter(
    (r) =>
      existingViobaSlugs.has(r.slug) ||
      existingViobaTitles.has(normalizeForCompare(r.vi.title)),
  );

  // Taxonomy distribution stats
  const typeCounts: Record<string, number> = {};
  const topicCounts: Record<string, number> = {};
  for (const r of resources) {
    if (r.status !== 'published') continue;
    for (const t of r.typeSlugs || []) typeCounts[t] = (typeCounts[t] || 0) + 1;
    for (const tp of r.topicSlugs || []) topicCounts[tp] = (topicCounts[tp] || 0) + 1;
  }

  const stats = {
    mode: COMMIT ? 'commit' : 'dry-run',
    xmlTotalDocuments: allDocs.length,
    publishedRawCount: publishedRaw.length,
    outputPublishedDocs: resources.filter((r) => r.status === 'published').length,
    outputDraftDocs: resources.filter((r) => r.status === 'draft').length,
    skippedDuplicateDrafts: skippedDrafts.length,
    skippedTrash: trashedRaw.length,
    pairedBilingualCount: pairedGroups.length,
    unpairedEnCount: unpairedEn.length,
    uniqueCoverImages: coverUrlList.length,
    collisionsWithVioba: collisions.length,
    unmappedTaxonomyWarnings: unmappedWarnings.length,
    policyDateIssues: policyDateIssues.length,
    missingEmbedPublished: missingEmbedPublished.length,
    publishedTypeCounts: typeCounts,
    publishedTopicCounts: topicCounts,
  };

  // Write dry-run / run preview
  fs.mkdirSync(path.dirname(PREVIEW_PATH), { recursive: true });
  fs.writeFileSync(
    PREVIEW_PATH,
    JSON.stringify(
      {
        stats,
        typoFixes,
        skippedDrafts,
        skippedTrash: trashedRaw.map((t) => ({ id: t.id, slug: t.slug, title: t.title })),
        collisions: collisions.map((c) => ({ slug: c.slug, title: c.vi.title })),
        unmappedWarnings,
        policyDateIssues,
        missingEmbedPublished,
        pairedBilingual: pairedBilingualReport,
        policyDates: policyDatesReport,
        documents: resources,
      },
      null,
      2,
    ),
    'utf8',
  );

  // Print concise report
  console.log('\n--- MIGRATION SUMMARY ---');
  console.log(JSON.stringify(stats, null, 2));

  if (typoFixes.length > 0) {
    console.log('\n--- APPROVED FIXES & DERIVED FIELDS ---');
    for (const fix of typoFixes) console.log('  *', fix);
  }

  console.log('\n--- SKIPPED DUPLICATE DRAFTS ---');
  for (const s of skippedDrafts) {
    console.log(`  - ID ${s.id}: ${s.title.slice(0, 70)} (${s.reason})`);
  }

  console.log('\n--- KEPT DRAFTS ---');
  for (const d of keptDrafts) {
    console.log(`  + ID ${d.id}: ${d.title}`);
  }

  console.log('\n--- POLICY ENACTMENT DATES ---');
  for (const p of policyDatesReport) {
    console.log(
      `  [${p.status}] ID ${p.id} | raw="${p.rawAcfDate}" -> publishingDate="${p.publishingDate}" | publishedAt="${p.publishedAt}" | ${p.title}`,
    );
  }

  if (
    collisions.length > 0 ||
    unmappedWarnings.length > 0 ||
    policyDateIssues.length > 0 ||
    missingEmbedPublished.length > 0
  ) {
    console.error('\n--- ISSUES DETECTED ---');
    if (collisions.length > 0) {
      console.error('Collisions:', collisions.map((c) => c.slug));
    }
    if (unmappedWarnings.length > 0) console.error('Unmapped taxonomies:', unmappedWarnings);
    if (policyDateIssues.length > 0) console.error('Policy date issues:', policyDateIssues);
    if (missingEmbedPublished.length > 0) {
      console.error('Missing embed URLs:', missingEmbedPublished);
    }
  }

  console.log(`\nPreview written to: ${PREVIEW_PATH}`);

  if (!COMMIT) {
    console.log('Dry-run complete. No Firebase Storage or Firestore writes performed.');
    return;
  }

  // 8. Commit to Firestore (protected against overwriting non-HelpAge VIOBA docs)
  if (collisions.length > 0) {
    throw new Error(
      `Aborting commit due to ${collisions.length} collision(s) with existing VIOBA resources.`,
    );
  }

  const db = getAdminDb();

  // Safety check directly against live Firestore `resources` docs
  for (const resource of resources) {
    const existingSnap = await db.collection('resources').doc(resource.slug).get();
    if (existingSnap.exists) {
      const existingData = existingSnap.data() as Partial<ResourceDoc>;
      const legacyUrl = existingData.legacyWpUrl || '';
      if (!legacyUrl.startsWith(HELPAGE_ORIGIN)) {
        throw new Error(
          `Safety abort: Firestore resources/${resource.slug} exists and is NOT from HelpAge (legacyWpUrl="${legacyUrl}").`,
        );
      }
    }
  }

  const BATCH_SIZE = 400;

  // Write media documents
  for (let i = 0; i < mediaDocsToWrite.length; i += BATCH_SIZE) {
    const batch = db.batch();
    for (const media of mediaDocsToWrite.slice(i, i + BATCH_SIZE)) {
      batch.set(db.collection('media').doc(media.id), stripUndefinedDeep(media), {
        merge: true,
      });
    }
    await batch.commit();
  }
  console.log(`Committed ${mediaDocsToWrite.length} media record(s) to Firestore.`);

  // Write resource documents
  for (let i = 0; i < resources.length; i += BATCH_SIZE) {
    const batch = db.batch();
    for (const res of resources.slice(i, i + BATCH_SIZE)) {
      batch.set(db.collection('resources').doc(res.slug), stripUndefinedDeep(res));
    }
    await batch.commit();
  }
  console.log(`Committed ${resources.length} resource record(s) to Firestore.`);
}

main().catch((err) => {
  console.error('HelpAge library migration failed:', err);
  process.exit(1);
});

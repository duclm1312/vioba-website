import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { XMLParser } from 'fast-xml-parser';
import sharp from 'sharp';
import { getAdminDb, getAdminStorage } from '../src/lib/firebase-admin';
import type {
  CategoryDoc,
  CourseDoc,
  LocalizedRichContent,
  MediaDoc,
  MediaRef,
  PageDoc,
  PartnerDoc,
  PostDoc,
  PostKind,
  ResourceDoc,
  SiteSettingsDoc,
} from '../src/types/cms';
import {
  buildExcerpt,
  cleanWordPressHtml,
  htmlToBlockNoteBlocks,
  normalizeTags,
  rewriteImageUrls,
  type BlockNoteBlock,
} from './lib/html-to-blocks';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const DRY_RUN = process.argv.includes('--dry-run');
const SKIP_SITEMAP = process.argv.includes('--skip-sitemap');
const XML_PATH = path.resolve(process.cwd(), 'migration/raw/vioba-export.xml');
const REDIRECTS_PATH = path.resolve(process.cwd(), 'migration/redirects-map.json');
const DRY_PREVIEW_PATH = path.resolve(process.cwd(), 'migration/raw/dry-run-preview.json');

const ADI_VI_SLUG =
  'vioba-dong-hanh-cung-adi-thuc-day-cham-soc-va-nhan-thuc-ve-benh-alzheimer-tai-viet-nam';
const ADI_EN_SLUG =
  'vioba-partners-with-adi-to-promote-alzheimers-care-and-awareness-in-vietnam';
const EMPTY_POST_SLUG = 'gia-hoa-dan-so-tai-viet-nam-co-hoi-va-thach-thuc';

interface WpAttachment {
  id: string;
  url: string;
  title: string;
  alt: string;
  mimeType?: string;
}

interface RedirectRule {
  source: string;
  destination: string;
  type: 301;
}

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
  pubDate?: string;
  'dc:creator'?: string;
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

function asArray<T>(val: T | T[] | undefined): T[] {
  if (!val) return [];
  return Array.isArray(val) ? val : [val];
}

function asString(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function toIsoDate(wpDate: string | undefined, fallback?: string): string {
  const raw = asString(wpDate);
  if (!raw || raw.startsWith('0000-')) {
    return fallback || new Date().toISOString();
  }
  const iso = raw.includes('T') ? raw : raw.replace(' ', 'T') + (raw.endsWith('Z') ? '' : 'Z');
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? fallback || new Date().toISOString() : parsed.toISOString();
}

function parseYyyyMmDd(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!/^\d{8}$/.test(trimmed)) return undefined;
  return `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)}`;
}

function extractPhpSerializedUrl(raw: string): string | undefined {
  if (!raw) return undefined;
  const match = raw.match(/s:\d+:"(https?:\/\/[^"]+)"/i);
  if (match) return match[1];
  if (/^https?:\/\//i.test(raw.trim())) return raw.trim();
  return undefined;
}

function getMetaMap(item: RawWpItem): Map<string, string> {
  const map = new Map<string, string>();
  for (const pm of asArray(item['wp:postmeta'])) {
    const k = asString(pm['wp:meta_key']);
    if (k) map.set(k, asString(pm['wp:meta_value']));
  }
  return map;
}

function emptyLocalized(): LocalizedRichContent {
  return {
    enabled: false,
    title: '',
    excerpt: '',
    blocks: [],
    html: '',
  };
}

function buildLocalizedContent(
  title: string,
  rawHtml: string,
  rawExcerpt: string,
  seoDesc: string,
  enabled = true
): { content: LocalizedRichContent; imageUrls: string[] } {
  const cleaned = cleanWordPressHtml(rawHtml);
  const blocks = htmlToBlockNoteBlocks(cleaned.html);
  const excerpt = rawExcerpt.trim() || buildExcerpt(cleaned.plainText);

  const content: LocalizedRichContent = {
    enabled,
    title: title.trim(),
    excerpt,
    blocks,
    html: cleaned.html,
    ...(seoDesc ? { seoDescription: seoDesc } : {}),
  };

  return { content, imageUrls: cleaned.imageUrls };
}

function guessResourceType(slug: string, title: string): ResourceDoc['resourceType'] {
  const hay = `${slug} ${title}`.toLowerCase();
  if (hay.includes('nghi-quyet') || hay.includes('chinh-sach') || hay.includes('policy')) {
    return 'policy';
  }
  if (hay.includes('dau-hieu') || hay.includes('phong-chong') || hay.includes('guide')) {
    return 'guide';
  }
  if (hay.includes('buc-tranh') || hay.includes('bao-cao') || hay.includes('report')) {
    return 'report';
  }
  return 'publication';
}

function mapCourseFormat(rawFormat: string): CourseDoc['format'] {
  const lower = rawFormat.toLowerCase();
  if (!lower) return undefined;
  if (lower.includes('trực tiếp') || lower.includes('offline')) return 'offline';
  if (lower.includes('trực tuyến') || lower.includes('online')) return 'online';
  return 'hybrid';
}

function mapPageTemplate(slug: string): PageDoc['template'] {
  if (slug === 'trang-chu') return 'home';
  if (slug === 've-chung-toi') return 'about';
  if (slug === 'dich-vu') return 'services';
  if (slug === 'lien-he') return 'contact';
  if (slug === 'chinh-sach-su-dung') return 'policy';
  return 'standard';
}

async function crossCheckLiveSitemap(expectedUrls: Set<string>): Promise<{
  checked: boolean;
  liveCount: number;
  missingFromMigration: string[];
}> {
  if (SKIP_SITEMAP) {
    return { checked: false, liveCount: 0, missingFromMigration: [] };
  }

  try {
    const parser = new XMLParser({ ignoreAttributes: false, trimValues: true });
    const idxRes = await fetch('https://vioba.org/sitemap_index.xml', {
      signal: AbortSignal.timeout(12000),
    });
    if (!idxRes.ok) {
      return { checked: false, liveCount: 0, missingFromMigration: [] };
    }
    const idxXml = parser.parse(await idxRes.text()) as {
      sitemapindex?: { sitemap?: Array<{ loc: string }> | { loc: string } };
    };
    const childMaps = asArray(idxXml.sitemapindex?.sitemap)
      .map((s) => s.loc)
      .filter((loc) =>
        /(?:post|page|khoa-hoc|docs)-sitemap\.xml$/i.test(loc)
      );

    const liveUrls: string[] = [];
    for (const smUrl of childMaps) {
      const smRes = await fetch(smUrl, { signal: AbortSignal.timeout(12000) });
      if (!smRes.ok) continue;
      const smXml = parser.parse(await smRes.text()) as {
        urlset?: { url?: Array<{ loc: string }> | { loc: string } };
      };
      for (const u of asArray(smXml.urlset?.url)) {
        if (u.loc) {
          liveUrls.push(u.loc.replace(/\/+$/, '') || 'https://vioba.org');
        }
      }
    }

    const missing = liveUrls.filter((u) => {
      const pathname = new URL(u).pathname.replace(/\/+$/, '') || '/';
      return !expectedUrls.has(pathname);
    });

    return { checked: true, liveCount: liveUrls.length, missingFromMigration: missing };
  } catch {
    return { checked: false, liveCount: 0, missingFromMigration: [] };
  }
}

function buildStorageObjectPath(originalUrl: string): { storagePath: string; isRaster: boolean; ext: string } {
  const parsed = new URL(originalUrl);
  const cleanBase = path.basename(parsed.pathname).replace(/[^a-zA-Z0-9._-]/g, '-');
  const ext = path.extname(cleanBase).toLowerCase();
  const stem = path.basename(cleanBase, ext);
  const hash = crypto.createHash('sha1').update(originalUrl).digest('hex').slice(0, 8);
  const isRaster = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext);
  const finalExt = isRaster ? '.webp' : ext || '.bin';
  return {
    storagePath: `uploads/migrated/${stem}-${hash}${finalExt}`,
    isRaster,
    ext: finalExt,
  };
}

async function migrateMediaFiles(
  urls: string[]
): Promise<{ urlMap: Map<string, string>; mediaDocs: MediaDoc[] }> {
  const storage = getAdminStorage();
  const bucket = storage.bucket();
  const urlMap = new Map<string, string>();
  const mediaDocs: MediaDoc[] = [];

  console.log(`Uploading ${urls.length} unique media files to gs://${bucket.name}/uploads/migrated/ ...`);

  let index = 0;
  for (const originalUrl of urls) {
    index++;
    try {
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
          uploadedBy: 'wp-migration',
          createdAt: new Date().toISOString(),
        });
        continue;
      }

      const res = await fetch(originalUrl, { signal: AbortSignal.timeout(25000) });
      if (!res.ok) {
        console.warn(`  [SKIP ${index}/${urls.length}] HTTP ${res.status}: ${originalUrl}`);
        continue;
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
          .resize({ width: 1920, withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer({ resolveWithObject: true });

        uploadBuffer = converted.data;
        mimeType = 'image/webp';
        width = converted.info.width || meta.width;
        height = converted.info.height || meta.height;
      } else if (ext === '.svg') {
        mimeType = 'image/svg+xml';
      } else if (ext === '.pdf') {
        mimeType = 'application/pdf';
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
        sizeBytes: uploadBuffer.length,
        ...(width ? { width } : {}),
        ...(height ? { height } : {}),
        uploadedBy: 'wp-migration',
        createdAt: new Date().toISOString(),
      });

      if (index % 10 === 0 || index === urls.length) {
        console.log(`  Uploaded ${index}/${urls.length} media assets...`);
      }
    } catch (err) {
      console.warn(`  [WARN ${index}/${urls.length}] Failed ${originalUrl}:`, (err as Error).message);
    }
  }

  return { urlMap, mediaDocs };
}

async function commitBatchedWrites(
  collectionName: string,
  docs: Array<{ id: string; data: Record<string, unknown> }>
): Promise<void> {
  const db = getAdminDb();
  const CHUNK = 400;
  for (let i = 0; i < docs.length; i += CHUNK) {
    const batch = db.batch();
    for (const item of docs.slice(i, i + CHUNK)) {
      batch.set(db.collection(collectionName).doc(item.id), item.data);
    }
    await batch.commit();
  }
}

async function main(): Promise<void> {
  if (!fs.existsSync(XML_PATH)) {
    throw new Error(`Missing WXR export file at ${XML_PATH}`);
  }

  const xmlText = fs.readFileSync(XML_PATH, 'utf8');
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    trimValues: false,
    parseTagValue: false,
  });

  const parsed = parser.parse(xmlText) as {
    rss?: { channel?: { item?: RawWpItem | RawWpItem[] } };
  };
  const items = asArray(parsed.rss?.channel?.item);

  // 1. Build attachment lookup map
  const attachments = new Map<string, WpAttachment>();
  for (const item of items) {
    if (asString(item['wp:post_type']) !== 'attachment') continue;
    const id = asString(item['wp:post_id']);
    const url = asString(item['wp:attachment_url']) || asString(item.link);
    if (!id || !url) continue;
    const meta = getMetaMap(item);
    attachments.set(id, {
      id,
      url,
      title: asString(item.title),
      alt: meta.get('_wp_attachment_image_alt') || asString(item.title),
    });
  }

  const allMediaUrls = new Set<string>();
  const registerMediaUrl = (url: string | undefined): void => {
    if (url && /^https?:\/\//i.test(url)) {
      allMediaUrls.add(url.trim());
    }
  };

  const rawPosts: RawWpItem[] = [];
  const rawPages: RawWpItem[] = [];
  const rawCourses: RawWpItem[] = [];
  const rawDocs: RawWpItem[] = [];
  const rawPartners: RawWpItem[] = [];

  for (const item of items) {
    const status = asString(item['wp:status']);
    if (status !== 'publish') continue;
    const pt = asString(item['wp:post_type']);
    if (pt === 'post') rawPosts.push(item);
    else if (pt === 'page') rawPages.push(item);
    else if (pt === 'khoa-hoc') rawCourses.push(item);
    else if (pt === 'docs') rawDocs.push(item);
    else if (pt === 'gs-logo-slider') rawPartners.push(item);
  }

  const redirects: RedirectRule[] = [];
  const coveredLegacyPaths = new Set<string>();

  const addRedirect = (source: string, destination: string): void => {
    const cleanSource = source.startsWith('/') ? source : `/${source}`;
    const normSource = cleanSource.replace(/\/+$/, '') || '/';
    if (normSource === destination) return;
    redirects.push({ source: normSource, destination, type: 301 });
  };

  // Static bilingual route parity redirects from old TranslatePress /en/<vi-slug> URLs
  addRedirect('/en/ve-chung-toi', '/en/about');
  addRedirect('/en/dich-vu', '/en/services');
  addRedirect('/en/khoa-hoc', '/en/courses');
  addRedirect('/en/thu-vien', '/en/library');
  addRedirect('/en/bai-viet', '/en/articles');
  addRedirect('/en/lien-he', '/en/contact');
  addRedirect('/trang-chu-english', '/en');

  // 2. Process Posts (merging VI/EN ADI pair and setting empty post #1 to draft)
  const adiEnItem = rawPosts.find((p) => asString(p['wp:post_name']) === ADI_EN_SLUG);
  const posts: PostDoc[] = [];

  for (const item of rawPosts) {
    const slug = asString(item['wp:post_name']);
    const wpCategories = asArray(item.category).filter(
      (c) => c['@_domain'] === 'category'
    );
    const catSlugs = wpCategories.map((c) => asString(c['@_nicename'])).filter(Boolean);
    const publishedAt = toIsoDate(asString(item['wp:post_date_gmt']) || asString(item['wp:post_date']));
    const year = publishedAt.slice(0, 4);
    const rawLinkPath = asString(item.link)
      ? new URL(asString(item.link)).pathname.replace(/\/+$/, '')
      : '';

    if (slug === ADI_EN_SLUG) {
      // Merged into ADI_VI_SLUG below
      const dest = `/en/articles/${ADI_EN_SLUG}`;
      coveredLegacyPaths.add(`/${slug}`);
      addRedirect(`/${slug}`, dest);
      if (rawLinkPath && rawLinkPath !== `/${slug}`) {
        coveredLegacyPaths.add(rawLinkPath);
        addRedirect(rawLinkPath, dest);
      }
      for (const cSlug of catSlugs) {
        const datedPath = `/${year}/${cSlug}/${slug}`;
        coveredLegacyPaths.add(datedPath);
        addRedirect(datedPath, dest);
      }
      continue;
    }

    const meta = getMetaMap(item);
    const title = asString(item.title);
    const rawHtml = asString(item['content:encoded']);
    const rawExcerpt = asString(item['excerpt:encoded']);
    const seoDesc = meta.get('_yoast_wpseo_metadesc') || '';

    const { content: viContent, imageUrls } = buildLocalizedContent(
      title,
      rawHtml,
      rawExcerpt,
      seoDesc,
      true
    );
    imageUrls.forEach(registerMediaUrl);

    let enContent = emptyLocalized();
    let enSlug: string | undefined;

    if (slug === ADI_VI_SLUG && adiEnItem) {
      const enMeta = getMetaMap(adiEnItem);
      const builtEn = buildLocalizedContent(
        asString(adiEnItem.title),
        asString(adiEnItem['content:encoded']),
        asString(adiEnItem['excerpt:encoded']),
        enMeta.get('_yoast_wpseo_metadesc') || '',
        true
      );
      enContent = builtEn.content;
      enSlug = ADI_EN_SLUG;
      builtEn.imageUrls.forEach(registerMediaUrl);
    }

    const thumbId = meta.get('_thumbnail_id') || '';
    const thumb = attachments.get(thumbId);
    let featuredImage: MediaRef | undefined;
    if (thumb) {
      registerMediaUrl(thumb.url);
      featuredImage = {
        url: thumb.url,
        altVi: thumb.alt || title,
      };
    }

    const wpTags = asArray(item.category)
      .filter((c) => c['@_domain'] === 'post_tag')
      .map((c) => asString(c['#text']));

    const isEvent = catSlugs.includes('su-kien') || catSlugs.includes('event');
    const postKind: PostKind = isEvent ? 'event' : 'article';
    const categoryId = isEvent ? 'su-kien' : 'bai-viet';

    const updatedAt = toIsoDate(asString(item['wp:post_modified_gmt']), publishedAt);

    const isBlankPost = slug === EMPTY_POST_SLUG && viContent.html.length === 0;
    const postDoc: PostDoc = {
      id: slug,
      slug,
      ...(enSlug ? { enSlug } : {}),
      status: isBlankPost ? 'draft' : 'published',
      postKind,
      categoryId,
      tags: normalizeTags(wpTags),
      ...(featuredImage ? { featuredImage } : {}),
      authorName: asString(item['dc:creator']) || 'VIOBA',
      publishedAt,
      updatedAt,
      vi: viContent,
      en: enContent,
      legacyWpUrl: asString(item.link) || `https://vioba.org/${year}/${categoryId}/${slug}/`,
    };

    posts.push(postDoc);
    const dest = `/bai-viet/${slug}`;
    coveredLegacyPaths.add(`/${slug}`);
    addRedirect(`/${slug}`, dest);
    if (rawLinkPath && rawLinkPath !== `/${slug}`) {
      coveredLegacyPaths.add(rawLinkPath);
      addRedirect(rawLinkPath, dest);
    }
    for (const cSlug of catSlugs) {
      const datedPath = `/${year}/${cSlug}/${slug}`;
      coveredLegacyPaths.add(datedPath);
      addRedirect(datedPath, dest);
    }
  }

  // 3. Process Courses (`khoa-hoc` -> `courses`)
  const courses: CourseDoc[] = [];
  for (const item of rawCourses) {
    const slug = asString(item['wp:post_name']);
    const meta = getMetaMap(item);
    const title = asString(item.title);
    const rawHtml = asString(item['content:encoded']);
    const shortDesc = meta.get('mieu_ta_ngan') || asString(item['excerpt:encoded']);
    const seoDesc = meta.get('_yoast_wpseo_metadesc') || '';

    const { content: viContent, imageUrls } = buildLocalizedContent(
      title,
      rawHtml,
      shortDesc,
      seoDesc,
      true
    );
    imageUrls.forEach(registerMediaUrl);

    const thumb = attachments.get(meta.get('_thumbnail_id') || '');
    let featuredImage: MediaRef | undefined;
    if (thumb) {
      registerMediaUrl(thumb.url);
      featuredImage = { url: thumb.url, altVi: thumb.alt || title };
    }

    const startDate = parseYyyyMmDd(meta.get('ngay_khai_giang') || '');
    const syllabusCleaned = cleanWordPressHtml(meta.get('noi_dung_khoa_hoc') || '');
    const reqCleaned = cleanWordPressHtml(meta.get('yeu_cau') || '');
    const instructor = meta.get('giang_vien') || meta.get('giao_vien') || undefined;
    const format = mapCourseFormat(meta.get('hinh_thuc') || '');
    const duration = meta.get('thoi_luong') || undefined;
    const fee = meta.get('hoc_phi') || undefined;
    const registrationUrl = extractPhpSerializedUrl(meta.get('link_dang_ky') || '');

    const publishedAt = toIsoDate(asString(item['wp:post_date_gmt']) || asString(item['wp:post_date']));
    const updatedAt = toIsoDate(asString(item['wp:post_modified_gmt']), publishedAt);

    courses.push({
      id: slug,
      slug,
      status: 'published',
      ...(featuredImage ? { featuredImage } : {}),
      ...(startDate ? { startDate } : {}),
      isComingSoon: !startDate,
      ...(format ? { format } : {}),
      ...(duration ? { duration } : {}),
      ...(instructor ? { instructor } : {}),
      ...(fee ? { fee } : {}),
      ...(registrationUrl ? { registrationUrl } : {}),
      ...(syllabusCleaned.html ? { syllabusHtml: syllabusCleaned.html } : {}),
      ...(reqCleaned.html ? { requirementsHtml: reqCleaned.html } : {}),
      registrationEnabled: true,
      publishedAt,
      updatedAt,
      vi: viContent,
      en: emptyLocalized(),
      legacyWpUrl: asString(item.link) || `https://vioba.org/khoa-hoc/${slug}/`,
    });

    coveredLegacyPaths.add(`/khoa-hoc/${slug}`);
  }

  // 4. Process Library Resources (`docs` -> `resources`)
  const resources: ResourceDoc[] = [];
  for (const item of rawDocs) {
    const slug = asString(item['wp:post_name']);
    const meta = getMetaMap(item);
    const title = meta.get('doc_name') || asString(item.title);
    const rawHtml = asString(item['content:encoded']);
    const synopsis = meta.get('synopsis') || asString(item['excerpt:encoded']);
    const seoDesc = meta.get('_yoast_wpseo_metadesc') || '';

    const { content: viContent, imageUrls } = buildLocalizedContent(
      title,
      rawHtml,
      synopsis,
      seoDesc,
      true
    );
    imageUrls.forEach(registerMediaUrl);

    const thumbId = meta.get('_thumbnail_id') || meta.get('cover_img') || '';
    const thumb = attachments.get(thumbId);
    let featuredImage: MediaRef | undefined;
    if (thumb) {
      registerMediaUrl(thumb.url);
      featuredImage = { url: thumb.url, altVi: thumb.alt || title };
    }

    const wpTags = asArray(item.category)
      .filter((c) => c['@_domain'] === 'docs_tag')
      .map((c) => asString(c['#text']));

    const externalDownloadUrl = meta.get('download') || undefined;
    const format = meta.get('format') || undefined;
    const author = meta.get('author') || undefined;
    const publishingDate = meta.get('publising_date') || undefined;

    const publishedAt = toIsoDate(asString(item['wp:post_date_gmt']) || asString(item['wp:post_date']));
    const updatedAt = toIsoDate(asString(item['wp:post_modified_gmt']), publishedAt);

    resources.push({
      id: slug,
      slug,
      status: 'published',
      resourceType: guessResourceType(slug, title),
      categoryId: 'tai-lieu-suc-khoe-cham-soc',
      tags: normalizeTags(wpTags),
      ...(featuredImage ? { featuredImage } : {}),
      ...(author ? { author } : {}),
      ...(publishingDate ? { publishingDate } : {}),
      ...(format ? { format } : {}),
      ...(externalDownloadUrl ? { externalDownloadUrl } : {}),
      attachments: [],
      publishedAt,
      updatedAt,
      vi: viContent,
      en: emptyLocalized(),
      legacyWpUrl: asString(item.link) || `https://vioba.org/docs/${slug}/`,
    });

    coveredLegacyPaths.add(`/docs/${slug}`);
    addRedirect(`/docs/${slug}`, `/thu-vien/${slug}`);
  }

  // 5. Process Pages (`trang-chu-english` folded into `trang-chu.en`)
  const enHomeItem = rawPages.find((p) => asString(p['wp:post_name']) === 'trang-chu-english');
  const pages: PageDoc[] = [];

  for (const item of rawPages) {
    const slug = asString(item['wp:post_name']);
    coveredLegacyPaths.add(slug === 'trang-chu' ? '/' : `/${slug}`);

    if (slug === 'trang-chu-english') {
      continue;
    }

    const meta = getMetaMap(item);
    const title = asString(item.title);
    const rawHtml = asString(item['content:encoded']);
    const seoDesc = meta.get('_yoast_wpseo_metadesc') || '';

    const { content: viContent, imageUrls } = buildLocalizedContent(
      title,
      rawHtml,
      asString(item['excerpt:encoded']),
      seoDesc,
      true
    );
    imageUrls.forEach(registerMediaUrl);

    let enContent = emptyLocalized();
    if (slug === 'trang-chu' && enHomeItem) {
      const enBuilt = buildLocalizedContent(
        'VIOBA — For Better Ageing in Vietnam',
        asString(enHomeItem['content:encoded']),
        asString(enHomeItem['excerpt:encoded']),
        '',
        true
      );
      enContent = enBuilt.content;
      enBuilt.imageUrls.forEach(registerMediaUrl);
    }

    const publishedAt = toIsoDate(asString(item['wp:post_date_gmt']) || asString(item['wp:post_date']));
    const updatedAt = toIsoDate(asString(item['wp:post_modified_gmt']), publishedAt);

    pages.push({
      id: slug,
      slug,
      status: 'published',
      template: mapPageTemplate(slug),
      publishedAt,
      updatedAt,
      vi: viContent,
      en: enContent,
      legacyWpUrl: asString(item.link) || `https://vioba.org/${slug === 'trang-chu' ? '' : slug + '/'}`,
    });
  }

  // 6. Process Partners (`gs-logo-slider` -> `partners`)
  const partners: PartnerDoc[] = [];
  rawPartners.forEach((item, idx) => {
    const slug = asString(item['wp:post_name']);
    const meta = getMetaMap(item);
    const thumb = attachments.get(meta.get('_thumbnail_id') || '');
    const logoUrl = thumb?.url || '';
    if (logoUrl) registerMediaUrl(logoUrl);

    const websiteUrl = meta.get('client_url') || undefined;
    partners.push({
      id: slug,
      name: asString(item.title),
      logoUrl,
      ...(websiteUrl ? { websiteUrl } : {}),
      order: idx + 1,
      status: 'published',
      updatedAt: toIsoDate(asString(item['wp:post_modified_gmt'])),
    });
  });

  // 7. Categories & Site Settings
  const categories: CategoryDoc[] = [
    {
      id: 'bai-viet',
      slug: 'bai-viet',
      enSlug: 'articles',
      nameVi: 'Bài viết',
      nameEn: 'Articles',
      scope: 'post',
      order: 1,
    },
    {
      id: 'su-kien',
      slug: 'su-kien',
      enSlug: 'events',
      nameVi: 'Sự kiện',
      nameEn: 'Events',
      scope: 'post',
      order: 2,
    },
    {
      id: 'tai-lieu-suc-khoe-cham-soc',
      slug: 'tai-lieu-suc-khoe-cham-soc',
      enSlug: 'health-care-resources',
      nameVi: 'Tài liệu sức khỏe & Chăm sóc',
      nameEn: 'Health & Care Resources',
      scope: 'resource',
      order: 1,
    },
  ];

  const siteSettings: SiteSettingsDoc = {
    siteNameVi: 'VIOBA - Doanh nghiệp Xã hội Hỗ trợ Người cao tuổi Việt Nam',
    siteNameEn: 'VIOBA - Vietnam Organisation for Better Ageing',
    taglineVi: 'Vì một Việt Nam già hóa chủ động',
    taglineEn: 'For Better Ageing in Vietnam',
    contactEmail: 'contact@vioba.org',
    contactPhones: ['+84 39 913 1292'],
    addressVi: 'Tầng 4, số 17, ngõ 167 Tây Sơn, Quang Trung, Đống Đa, Hà Nội',
    addressEn: '4th Floor, No. 17, Lane 167 Tay Son, Quang Trung, Dong Da, Hanoi',
    socialLinks: {
      facebook: 'https://www.facebook.com/ViobaSocialEnterprise',
    },
    navVi: [
      { label: 'Về chúng tôi', href: '/ve-chung-toi' },
      { label: 'Khóa học', href: '/khoa-hoc' },
      { label: 'Dịch vụ', href: '/dich-vu' },
      { label: 'Thư viện', href: '/thu-vien' },
      { label: 'Bài viết', href: '/bai-viet' },
      { label: 'Liên hệ', href: '/lien-he' },
    ],
    navEn: [
      { label: 'About us', href: '/en/about' },
      { label: 'Courses', href: '/en/courses' },
      { label: 'Services', href: '/en/services' },
      { label: 'Library', href: '/en/library' },
      { label: 'Articles', href: '/en/articles' },
      { label: 'Contact', href: '/en/contact' },
    ],
    defaultOgImage: '/images/og-default.png',
  };

  // Deduplicate redirects
  const dedupedRedirects = Array.from(
    new Map(redirects.map((r) => [r.source, r])).values()
  );

  // Cross-check against live Yoast sitemaps
  const sitemapCheck = await crossCheckLiveSitemap(coveredLegacyPaths);

  // Write migration/redirects-map.json in both dry-run and live mode
  fs.writeFileSync(REDIRECTS_PATH, JSON.stringify(dedupedRedirects, null, 2), 'utf8');

  const uniqueMediaList = Array.from(allMediaUrls);

  console.log('\n=== VIOBA WordPress Migration Summary ===');
  console.log(`Mode: ${DRY_RUN ? 'DRY RUN (no Firestore/Storage writes)' : 'LIVE IMPORT'}`);
  console.log(`Posts: ${posts.length} (published=${posts.filter((p) => p.status === 'published').length}, draft=${posts.filter((p) => p.status === 'draft').length})`);
  console.log(`Courses (khoa-hoc): ${courses.length}`);
  console.log(`Resources (docs): ${resources.length}`);
  console.log(`Pages: ${pages.length} (trang-chu-english merged into trang-chu.en)`);
  console.log(`Partners: ${partners.length}`);
  console.log(`Categories: ${categories.length}`);
  console.log(`Unique referenced media URLs: ${uniqueMediaList.length}`);
  console.log(`301 Redirects written to migration/redirects-map.json: ${dedupedRedirects.length}`);
  if (sitemapCheck.checked) {
    console.log(
      `Live Yoast Sitemap Cross-Check: ${sitemapCheck.liveCount} URLs checked, missing=${sitemapCheck.missingFromMigration.length}`
    );
    if (sitemapCheck.missingFromMigration.length > 0) {
      console.warn('Missing live URLs:', sitemapCheck.missingFromMigration);
    }
  } else {
    console.log('Live Yoast Sitemap Cross-Check: skipped (offline or --skip-sitemap)');
  }

  if (DRY_RUN) {
    fs.mkdirSync(path.dirname(DRY_PREVIEW_PATH), { recursive: true });
    fs.writeFileSync(
      DRY_PREVIEW_PATH,
      JSON.stringify(
        {
          posts,
          courses,
          resources,
          pages,
          partners,
          categories,
          siteSettings,
          mediaUrls: uniqueMediaList,
        },
        null,
        2
      ),
      'utf8'
    );
    console.log(`Dry-run preview saved to ${DRY_PREVIEW_PATH}`);
    return;
  }

  // Live import: upload media -> rewrite URLs -> commit to Firestore
  const { urlMap, mediaDocs } = await migrateMediaFiles(uniqueMediaList);

  const applyRewrite = (loc: LocalizedRichContent): LocalizedRichContent => {
    if (!loc.enabled) return loc;
    const rewritten = rewriteImageUrls(loc.html, loc.blocks as BlockNoteBlock[], urlMap);
    return {
      ...loc,
      html: rewritten.html,
      blocks: rewritten.blocks,
    };
  };

  const applyFeatured = (ref?: MediaRef): MediaRef | undefined => {
    if (!ref) return undefined;
    return {
      ...ref,
      url: urlMap.get(ref.url) || ref.url,
    };
  };

  for (const post of posts) {
    post.vi = applyRewrite(post.vi);
    post.en = applyRewrite(post.en);
    const rewrittenFeatured = applyFeatured(post.featuredImage);
    if (rewrittenFeatured) post.featuredImage = rewrittenFeatured;
    else delete post.featuredImage;
  }
  for (const course of courses) {
    course.vi = applyRewrite(course.vi);
    course.en = applyRewrite(course.en);
    const rewrittenFeatured = applyFeatured(course.featuredImage);
    if (rewrittenFeatured) course.featuredImage = rewrittenFeatured;
    else delete course.featuredImage;
  }
  for (const resource of resources) {
    resource.vi = applyRewrite(resource.vi);
    resource.en = applyRewrite(resource.en);
    const rewrittenFeatured = applyFeatured(resource.featuredImage);
    if (rewrittenFeatured) resource.featuredImage = rewrittenFeatured;
    else delete resource.featuredImage;
  }
  for (const page of pages) {
    page.vi = applyRewrite(page.vi);
    page.en = applyRewrite(page.en);
    const rewrittenFeatured = applyFeatured(page.featuredImage);
    if (rewrittenFeatured) page.featuredImage = rewrittenFeatured;
    else delete page.featuredImage;
  }
  for (const partner of partners) {
    partner.logoUrl = urlMap.get(partner.logoUrl) || partner.logoUrl;
  }

  console.log('Writing documents to Firestore...');
  await commitBatchedWrites(
    'posts',
    posts.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> }))
  );
  await commitBatchedWrites(
    'courses',
    courses.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> }))
  );
  await commitBatchedWrites(
    'resources',
    resources.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> }))
  );
  await commitBatchedWrites(
    'pages',
    pages.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> }))
  );
  await commitBatchedWrites(
    'partners',
    partners.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> }))
  );
  await commitBatchedWrites(
    'categories',
    categories.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> }))
  );
  await commitBatchedWrites(
    'media',
    mediaDocs.map((d) => ({ id: d.id, data: d as unknown as Record<string, unknown> }))
  );
  await getAdminDb().doc('settings/site').set(siteSettings);

  console.log('Live WordPress migration to Firestore & Cloud Storage complete!');
}

main().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});

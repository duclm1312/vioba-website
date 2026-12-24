import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { getAdminDb } from '../src/lib/firebase-admin';
import type {
  CategoryDoc,
  ContentCacheManifest,
  CourseDoc,
  PageDoc,
  PartnerDoc,
  PostDoc,
  ResourceDoc,
  SiteSettingsDoc,
} from '../src/types/cms';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const CACHE_DIR = path.resolve(process.cwd(), '.content-cache');
const ALLOW_EMPTY = process.argv.includes('--allow-empty');

const DEFAULT_SETTINGS: SiteSettingsDoc = {
  siteNameVi: 'VIOBA - Tổ chức Hỗ trợ Người cao tuổi Việt Nam',
  siteNameEn: 'VIOBA - Vietnam Organisation for Better Ageing',
  taglineVi: 'Vì một Việt Nam già hóa chủ động',
  taglineEn: 'For Better Ageing in Vietnam',
  contactEmail: 'contact@vioba.org',
  contactPhones: ['024 3247 4145'],
  addressVi: 'Tầng 4, Tòa nhà số 17, ngõ 167, phố Tây Sơn, phường Kim Liên, thành phố Hà Nội',
  addressEn: '4th Floor, Building No. 17, Lane 167, Tay Son Street, Kim Lien Ward, Hanoi',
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

function writeJson(filename: string, data: unknown): void {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.writeFileSync(path.join(CACHE_DIR, filename), JSON.stringify(data, null, 2), 'utf8');
}

function writeEmptyCache(): void {
  writeJson('posts.json', []);
  writeJson('courses.json', []);
  writeJson('resources.json', []);
  writeJson('pages.json', []);
  writeJson('partners.json', []);
  writeJson('categories.json', []);
  writeJson('settings.json', DEFAULT_SETTINGS);
  const manifest: ContentCacheManifest = {
    fetchedAt: new Date().toISOString(),
    counts: { posts: 0, courses: 0, resources: 0, pages: 0, partners: 0, categories: 0 },
  };
  writeJson('manifest.json', manifest);
}

async function fetchPublished<T extends { id: string }>(
  collectionName: string,
  orderField: string,
  orderDirection: 'asc' | 'desc' = 'desc'
): Promise<T[]> {
  const db = getAdminDb();
  const snap = await db
    .collection(collectionName)
    .where('status', '==', 'published')
    .get();

  const docs = snap.docs.map((doc) => ({ ...(doc.data() as Omit<T, 'id'>), id: doc.id }) as T);
  const multiplier = orderDirection === 'asc' ? 1 : -1;

  return docs.sort((a, b) => {
    const valA = (a as Record<string, unknown>)[orderField];
    const valB = (b as Record<string, unknown>)[orderField];
    if (typeof valA === 'number' && typeof valB === 'number') {
      return (valA - valB) * multiplier;
    }
    return String(valA ?? '').localeCompare(String(valB ?? '')) * multiplier;
  });
}

async function main(): Promise<void> {
  try {
    const db = getAdminDb();

    const [posts, courses, resources, pagesSnap, partners, categoriesSnap, settingsSnap] =
      await Promise.all([
        fetchPublished<PostDoc>('posts', 'publishedAt', 'desc'),
        fetchPublished<CourseDoc>('courses', 'publishedAt', 'desc'),
        fetchPublished<ResourceDoc>('resources', 'publishedAt', 'desc'),
        db.collection('pages').where('status', '==', 'published').get(),
        fetchPublished<PartnerDoc>('partners', 'order', 'asc'),
        db.collection('categories').get(),
        db.doc('settings/site').get(),
      ]);

    const pages = pagesSnap.docs.map(
      (doc) => ({ ...(doc.data() as Omit<PageDoc, 'id'>), id: doc.id }) as PageDoc
    );
    const categories = categoriesSnap.docs
      .map((doc) => ({ ...(doc.data() as Omit<CategoryDoc, 'id'>), id: doc.id }) as CategoryDoc)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    const settings = settingsSnap.exists
      ? ({ ...DEFAULT_SETTINGS, ...(settingsSnap.data() as Partial<SiteSettingsDoc>) } satisfies SiteSettingsDoc)
      : DEFAULT_SETTINGS;

    writeJson('posts.json', posts);
    writeJson('courses.json', courses);
    writeJson('resources.json', resources);
    writeJson('pages.json', pages);
    writeJson('partners.json', partners);
    writeJson('categories.json', categories);
    writeJson('settings.json', settings);

    const manifest: ContentCacheManifest = {
      fetchedAt: new Date().toISOString(),
      counts: {
        posts: posts.length,
        courses: courses.length,
        resources: resources.length,
        pages: pages.length,
        partners: partners.length,
        categories: categories.length,
      },
    };
    writeJson('manifest.json', manifest);

    console.log('Fetched published content to .content-cache/:', manifest.counts);
  } catch (error) {
    if (ALLOW_EMPTY) {
      console.warn('Skipping Firestore fetch (--allow-empty); writing empty .content-cache/ fallback.');
      writeEmptyCache();
      return;
    }
    throw error;
  }
}

main().catch((err) => {
  console.error('fetch-content failed:', err);
  process.exit(1);
});

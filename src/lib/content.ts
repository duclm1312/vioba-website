import fs from 'node:fs';
import path from 'node:path';
import { ON_DEMAND_CURRICULUM_COURSES } from '@/lib/courses';
import type {
  CategoryDoc,
  CourseDoc,
  PageDoc,
  PartnerDoc,
  PostDoc,
  PostKind,
  ResourceDoc,
  SiteSettingsDoc,
} from '@/types/cms';

const CACHE_DIR = path.resolve(process.cwd(), '.content-cache');

const FALLBACK_SETTINGS: SiteSettingsDoc = {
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

function readCacheFile<T>(filename: string, fallback: T): T {
  const filePath = path.join(CACHE_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return fallback;
  }
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

export function getPublishedPosts(): PostDoc[] {
  return readCacheFile<PostDoc[]>('posts.json', []);
}

export function getPublishedPostsByKind(kind: PostKind): PostDoc[] {
  return getPublishedPosts().filter((post) => post.postKind === kind);
}

export function getPostBySlug(slug: string, lang: 'vi' | 'en' = 'vi'): PostDoc | undefined {
  return getPublishedPosts().find((post) =>
    lang === 'en' ? (post.enSlug || post.slug) === slug : post.slug === slug
  );
}

export function getPublishedCourses(): CourseDoc[] {
  const cached = readCacheFile<CourseDoc[]>('courses.json', []);
  const cachedSlugs = new Set(cached.map((course) => course.slug));
  const curated = ON_DEMAND_CURRICULUM_COURSES.filter((course) => !cachedSlugs.has(course.slug));
  return [...cached, ...curated];
}

export function getCourseBySlug(slug: string, lang: 'vi' | 'en' = 'vi'): CourseDoc | undefined {
  return getPublishedCourses().find((course) =>
    lang === 'en' ? (course.enSlug || course.slug) === slug : course.slug === slug
  );
}

export function getPublishedResources(): ResourceDoc[] {
  return readCacheFile<ResourceDoc[]>('resources.json', []);
}

export function getResourceBySlug(slug: string, lang: 'vi' | 'en' = 'vi'): ResourceDoc | undefined {
  return getPublishedResources().find((resource) =>
    lang === 'en' ? (resource.enSlug || resource.slug) === slug : resource.slug === slug
  );
}

export function getPublishedPages(): PageDoc[] {
  return readCacheFile<PageDoc[]>('pages.json', []);
}

export function getPageBySlug(slug: string, lang: 'vi' | 'en' = 'vi'): PageDoc | undefined {
  return getPublishedPages().find((page) =>
    lang === 'en' ? (page.enSlug || page.slug) === slug : page.slug === slug
  );
}

export function getPublishedPartners(): PartnerDoc[] {
  return readCacheFile<PartnerDoc[]>('partners.json', []);
}

export function getCategories(): CategoryDoc[] {
  return readCacheFile<CategoryDoc[]>('categories.json', []);
}

export function getSiteSettings(): SiteSettingsDoc {
  return readCacheFile<SiteSettingsDoc>('settings.json', FALLBACK_SETTINGS);
}

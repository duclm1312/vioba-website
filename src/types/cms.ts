export type PublishStatus = 'draft' | 'published' | 'archived';

export type PostKind = 'article' | 'news' | 'event';

export interface FocalPoint {
  /** Horizontal percentage (0 = left, 50 = center, 100 = right). */
  x: number;
  /** Vertical percentage (0 = top, 50 = center, 100 = bottom). */
  y: number;
}

export interface MediaRef {
  url: string;
  altVi: string;
  altEn?: string;
  width?: number;
  height?: number;
  focalPoint?: FocalPoint;
}

export interface HeroSlideConfig {
  id: string;
  image: MediaRef;
  eyebrowVi?: string;
  eyebrowEn?: string;
  titleVi: string;
  titleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  primaryCtaLabelVi: string;
  primaryCtaLabelEn: string;
  primaryCtaHrefVi: string;
  primaryCtaHrefEn: string;
  secondaryCtaLabelVi?: string;
  secondaryCtaLabelEn?: string;
  secondaryCtaHrefVi?: string;
  secondaryCtaHrefEn?: string;
}

export interface LocalizedRichContent {
  enabled: boolean;
  title: string;
  excerpt: string;
  /** BlockNote JSON blocks stored losslessly for re-editing in /admin. */
  blocks: unknown[];
  /** Pre-rendered semantic HTML for zero-editor-overhead static public rendering. */
  html: string;
  seoTitle?: string;
  seoDescription?: string;
}

/**
 * Shared base interface for all bilingual, publishable CMS content types.
 * Adding a new custom post type in the future only requires extending BaseContentDoc
 * and registering it in src/lib/collections.ts.
 */
export interface BaseContentDoc {
  id: string;
  slug: string;
  enSlug?: string;
  status: PublishStatus;
  featuredImage?: MediaRef;
  publishedAt: string;
  updatedAt: string;
  vi: LocalizedRichContent;
  en: LocalizedRichContent;
  legacyWpUrl?: string;
  /** Firebase Auth UID of the user who created the document (used for contributor RBAC). */
  createdBy?: string;
}

// Collection: `posts` (Articles, News & Events)
export interface PostDoc extends BaseContentDoc {
  postKind: PostKind;
  categoryId: string;
  tags: string[];
  authorName: string;
}

// Collection: `courses` (Legacy WP CPT: `khoa-hoc`)
export interface CourseDoc extends BaseContentDoc {
  /** ISO date string (YYYY-MM-DD) formatted cleanly in UI. */
  startDate?: string;
  isComingSoon: boolean;
  format?: 'online' | 'offline' | 'hybrid';
  duration?: string;
  instructor?: string;
  fee?: string;
  registrationUrl?: string;
  syllabusHtml?: string;
  requirementsHtml?: string;
  registrationEnabled: boolean;
}

// Collection: `resources` (Legacy WP CPT: `docs` / `/thu-vien/`)
export interface ResourceAttachment {
  labelVi: string;
  labelEn?: string;
  url: string;
  fileSizeBytes?: number;
  mimeType: string;
}

export interface ResourceDoc extends BaseContentDoc {
  resourceType: 'publication' | 'policy' | 'guide' | 'report' | 'toolkit';
  typeSlug?: string;
  typeSlugs?: string[];
  topicSlugs?: string[];
  categoryId?: string;
  tags: string[];
  author?: string;
  enAuthor?: string;
  publishingDate?: string;
  enPublishingDate?: string;
  format?: string;
  enFeaturedImage?: MediaRef;
  embedUrl?: string;
  enEmbedUrl?: string;
  embedHeight?: number;
  externalDownloadUrl?: string;
  enExternalDownloadUrl?: string;
  attachments: ResourceAttachment[];
}

// Collection: `pages` (Home, About, Services, Contact, Policy)
export interface PageDoc extends BaseContentDoc {
  template: 'home' | 'about' | 'services' | 'contact' | 'policy' | 'standard';
  sections?: Record<string, unknown>;
}

// Collection: `partners` (Replaces GS Logo Slider)
export interface PartnerDoc {
  id: string;
  name: string;
  nameEn?: string;
  logoUrl: string;
  websiteUrl?: string;
  order: number;
  status: PublishStatus;
  updatedAt: string;
}

// Collection: `categories`
export interface CategoryDoc {
  id: string;
  slug: string;
  enSlug?: string;
  nameVi: string;
  nameEn: string;
  scope: 'post' | 'resource' | 'course';
  order: number;
}

// Collection: `media`
export interface MediaDoc {
  id: string;
  url: string;
  path: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  altVi?: string;
  altEn?: string;
  focalPoint?: FocalPoint;
  uploadedBy: string;
  createdAt: string;
}

// Singleton: `settings/site`
export interface SiteSettingsDoc {
  siteNameVi: string;
  siteNameEn: string;
  taglineVi: string;
  taglineEn: string;
  contactEmail: string;
  contactPhones: string[];
  addressVi: string;
  addressEn: string;
  socialLinks: {
    facebook?: string;
    youtube?: string;
    instagram?: string;
    tiktok?: string;
    linkedin?: string;
  };
  navVi: Array<{ label: string; href: string }>;
  navEn: Array<{ label: string; href: string }>;
  defaultOgImage: string;
}

// Singleton: `system/deploy`
export interface DeployStatusDoc {
  status: 'idle' | 'queued' | 'building' | 'success' | 'failed';
  triggeredBy: string;
  triggeredAt: string;
  completedAt?: string;
  runUrl?: string;
  errorMessage?: string;
}

// Collection: `admins/{uid}`
export type AdminRole = 'owner' | 'admin' | 'editor' | 'contributor';

export interface AdminUserDoc {
  uid: string;
  email: string;
  name: string;
  role: AdminRole;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContentCacheManifest {
  fetchedAt: string;
  counts: {
    posts: number;
    courses: number;
    resources: number;
    pages: number;
    partners: number;
    categories: number;
  };
}

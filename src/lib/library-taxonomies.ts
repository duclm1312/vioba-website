import type { Locale } from '@/lib/i18n';
import type { ResourceDoc } from '@/types/cms';

export interface TaxonomyTerm {
  slug: string;
  enSlug: string;
  nameVi: string;
  nameEn: string;
  parentSlug?: string;
}

/**
 * Canonical "Loại tài liệu" (Document Type) taxonomy aligned 1-to-1 with
 * helpagevietnam.org so future WordPress library migrations map cleanly.
 */
export const RESOURCE_TYPE_TERMS: TaxonomyTerm[] = [
  {
    slug: 'bao-cao-nghien-cuu',
    enSlug: 'reports-and-research',
    nameVi: 'Báo cáo & Nghiên cứu',
    nameEn: 'Reports & Research',
  },
  {
    slug: 'tai-lieu-huong-dan',
    enSlug: 'manuals',
    nameVi: 'Tài liệu hướng dẫn',
    nameEn: 'Manuals',
  },
  {
    slug: 'mau-bieu-cong-cu-quan-ly',
    enSlug: 'forms-and-management-tools',
    nameVi: 'Mẫu biểu & Công cụ quản lý',
    nameEn: 'Forms & Management Tools',
    parentSlug: 'tai-lieu-huong-dan',
  },
  {
    slug: 'an-pham-truyen-thong',
    enSlug: 'comms-materials',
    nameVi: 'Ấn phẩm truyền thông',
    nameEn: 'Communications Materials',
  },
  {
    slug: 'khuyen-nghi-chinh-sach',
    enSlug: 'policy-briefs',
    nameVi: 'Khuyến nghị chính sách',
    nameEn: 'Policy Briefs',
    parentSlug: 'an-pham-truyen-thong',
  },
  {
    slug: 'van-ban-phap-quy',
    enSlug: 'regulatory-docs',
    nameVi: 'Văn bản pháp quy',
    nameEn: 'Regulatory Documents',
  },
];

/**
 * Canonical "Chủ đề tài liệu" (Document Topic) taxonomy aligned 1-to-1 with
 * helpagevietnam.org so future WordPress library migrations map cleanly.
 */
export const RESOURCE_TOPIC_TERMS: TaxonomyTerm[] = [
  {
    slug: 'cau-lac-bo-lien-the-he-tu-giup-nhau',
    enSlug: 'intergenerational-self-help-club',
    nameVi: 'Câu lạc bộ Liên thế hệ Tự giúp nhau',
    nameEn: 'Intergenerational Self-Help Club',
  },
  {
    slug: 'gia-hoa-dan-so',
    enSlug: 'population-ageing',
    nameVi: 'Già hóa dân số',
    nameEn: 'Population Ageing',
  },
  {
    slug: 'sinh-ke-ben-vung',
    enSlug: 'sustainable-livelihoods',
    nameVi: 'Sinh kế bền vững',
    nameEn: 'Sustainable Livelihoods',
  },
  {
    slug: 'suc-khoe-cham-soc',
    enSlug: 'health-and-care',
    nameVi: 'Sức khỏe & Chăm sóc',
    nameEn: 'Health & Care',
  },
  {
    slug: 'cham-soc-dai-han',
    enSlug: 'longterm-care',
    nameVi: 'Chăm sóc dài hạn',
    nameEn: 'Longterm Care',
    parentSlug: 'suc-khoe-cham-soc',
  },
  {
    slug: 'thich-ung-voi-bien-doi-khi-hau',
    enSlug: 'climate-change-adaptation',
    nameVi: 'Thích ứng với biến đổi khí hậu',
    nameEn: 'Climate Change Adaptation',
  },
];

const LEGACY_TYPE_MAP: Record<ResourceDoc['resourceType'], string> = {
  report: 'bao-cao-nghien-cuu',
  guide: 'tai-lieu-huong-dan',
  toolkit: 'mau-bieu-cong-cu-quan-ly',
  publication: 'an-pham-truyen-thong',
  policy: 'van-ban-phap-quy',
};

const LEGACY_CATEGORY_TO_TOPIC_MAP: Record<string, string> = {
  'tai-lieu-suc-khoe-cham-soc': 'suc-khoe-cham-soc',
  'suc-khoe-cham-soc': 'suc-khoe-cham-soc',
  'cham-soc-dai-han': 'cham-soc-dai-han',
  'cau-lac-bo-lien-the-he-tu-giup-nhau': 'cau-lac-bo-lien-the-he-tu-giup-nhau',
  'gia-hoa-dan-so': 'gia-hoa-dan-so',
  'sinh-ke-ben-vung': 'sinh-ke-ben-vung',
  'thich-ung-voi-bien-doi-khi-hau': 'thich-ung-voi-bien-doi-khi-hau',
};

const TYPE_BY_SLUG = new Map<string, TaxonomyTerm>(
  RESOURCE_TYPE_TERMS.flatMap((term) => [
    [term.slug, term],
    [term.enSlug, term],
  ]),
);

const TOPIC_BY_SLUG = new Map<string, TaxonomyTerm>(
  RESOURCE_TOPIC_TERMS.flatMap((term) => [
    [term.slug, term],
    [term.enSlug, term],
  ]),
);

export function getParentTypeTerms(): TaxonomyTerm[] {
  return RESOURCE_TYPE_TERMS.filter((term) => !term.parentSlug);
}

export function getChildTypeTerms(parentSlug: string): TaxonomyTerm[] {
  return RESOURCE_TYPE_TERMS.filter((term) => term.parentSlug === parentSlug);
}

export function getParentTopicTerms(): TaxonomyTerm[] {
  return RESOURCE_TOPIC_TERMS.filter((term) => !term.parentSlug);
}

export function getChildTopicTerms(parentSlug: string): TaxonomyTerm[] {
  return RESOURCE_TOPIC_TERMS.filter((term) => term.parentSlug === parentSlug);
}

export function getTermLabel(term: TaxonomyTerm, locale: Locale): string {
  return locale === 'en' ? term.nameEn : term.nameVi;
}

export function findTypeTerm(slug: string): TaxonomyTerm | undefined {
  return TYPE_BY_SLUG.get(slug);
}

export function findTopicTerm(slug: string): TaxonomyTerm | undefined {
  return TOPIC_BY_SLUG.get(slug);
}

/**
 * Resolves the canonical Vietnamese `typeSlug` for a resource,
 * supporting both migrated `typeSlug` / `typeSlugs` (VI or EN) and legacy `resourceType`.
 */
export function resolveResourceTypeSlug(resource: ResourceDoc): string {
  if (resource.typeSlug) {
    const found = TYPE_BY_SLUG.get(resource.typeSlug);
    return found ? found.slug : resource.typeSlug;
  }
  if (resource.typeSlugs && resource.typeSlugs.length > 0) {
    const first = resource.typeSlugs[0];
    const found = TYPE_BY_SLUG.get(first);
    return found ? found.slug : first;
  }
  return LEGACY_TYPE_MAP[resource.resourceType] || 'an-pham-truyen-thong';
}

/**
 * Resolves all canonical Vietnamese `typeSlugs` for a resource,
 * supporting multi-type documents as well as single `typeSlug` and legacy `resourceType`.
 */
export function resolveResourceTypeSlugs(resource: ResourceDoc): string[] {
  if (resource.typeSlugs && resource.typeSlugs.length > 0) {
    const normalized = resource.typeSlugs.map((raw) => {
      const found = TYPE_BY_SLUG.get(raw);
      return found ? found.slug : raw;
    });
    return Array.from(new Set(normalized));
  }
  return [resolveResourceTypeSlug(resource)];
}

/**
 * Resolves the canonical Vietnamese `topicSlugs` for a resource,
 * supporting both `topicSlugs` (VI or EN) and legacy `categoryId`.
 */
export function resolveResourceTopicSlugs(resource: ResourceDoc): string[] {
  if (resource.topicSlugs && resource.topicSlugs.length > 0) {
    const normalized = resource.topicSlugs.map((raw) => {
      const found = TOPIC_BY_SLUG.get(raw);
      return found ? found.slug : raw;
    });
    return Array.from(new Set(normalized));
  }

  if (resource.categoryId) {
    const mapped = LEGACY_CATEGORY_TO_TOPIC_MAP[resource.categoryId];
    if (mapped) return [mapped];
    const found = TOPIC_BY_SLUG.get(resource.categoryId);
    if (found) return [found.slug];
  }

  return [];
}

/**
 * Matches exact type slug or any child term whose `parentSlug === selectedSlug`.
 */
export function matchesTypeFilter(resource: ResourceDoc, selectedSlug: string): boolean {
  if (!selectedSlug || selectedSlug === 'all') return true;
  const resolvedTypes = resolveResourceTypeSlugs(resource);
  return resolvedTypes.some((slug) => {
    if (slug === selectedSlug) return true;
    const term = TYPE_BY_SLUG.get(slug);
    return term?.parentSlug === selectedSlug;
  });
}

/**
 * Matches exact topic slug or any child topic whose `parentSlug === selectedSlug`.
 */
export function matchesTopicFilter(resource: ResourceDoc, selectedSlug: string): boolean {
  if (!selectedSlug || selectedSlug === 'all') return true;
  const resolvedTopics = resolveResourceTopicSlugs(resource);
  return resolvedTopics.some((slug) => {
    if (slug === selectedSlug) return true;
    const term = TOPIC_BY_SLUG.get(slug);
    return term?.parentSlug === selectedSlug;
  });
}

export function getResourceTypeLabel(resource: ResourceDoc, locale: Locale): string {
  const slug = resolveResourceTypeSlug(resource);
  const term = TYPE_BY_SLUG.get(slug);
  if (term) return getTermLabel(term, locale);
  return locale === 'en' ? 'Publication' : 'Ấn phẩm';
}

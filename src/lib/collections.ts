export type ContentCollectionId =
  | 'posts'
  | 'courses'
  | 'resources'
  | 'pages'
  | 'partners';

export interface ContentCollectionDefinition {
  id: ContentCollectionId;
  labelVi: string;
  labelEn: string;
  singularVi: string;
  singularEn: string;
  publicPathVi: string;
  publicPathEn: string;
  hasRichContent: boolean;
  supportsPostKind?: boolean;
}

/**
 * Central collection registry used by /admin, sitemap generation, and build scripts.
 * Adding a new custom post type in the future starts with registering it here.
 */
export const CONTENT_COLLECTIONS: Record<ContentCollectionId, ContentCollectionDefinition> = {
  posts: {
    id: 'posts',
    labelVi: 'Bài viết & Tin tức',
    labelEn: 'Posts & News',
    singularVi: 'Bài viết',
    singularEn: 'Post',
    publicPathVi: '/bai-viet',
    publicPathEn: '/en/articles',
    hasRichContent: true,
    supportsPostKind: true,
  },
  courses: {
    id: 'courses',
    labelVi: 'Khóa học',
    labelEn: 'Courses',
    singularVi: 'Khóa học',
    singularEn: 'Course',
    publicPathVi: '/khoa-hoc',
    publicPathEn: '/en/courses',
    hasRichContent: true,
  },
  resources: {
    id: 'resources',
    labelVi: 'Thư viện tài liệu',
    labelEn: 'Library & Resources',
    singularVi: 'Tài liệu',
    singularEn: 'Resource',
    publicPathVi: '/thu-vien',
    publicPathEn: '/en/library',
    hasRichContent: true,
  },
  pages: {
    id: 'pages',
    labelVi: 'Trang tĩnh',
    labelEn: 'Pages',
    singularVi: 'Trang',
    singularEn: 'Page',
    publicPathVi: '',
    publicPathEn: '/en',
    hasRichContent: true,
  },
  partners: {
    id: 'partners',
    labelVi: 'Đối tác',
    labelEn: 'Partners',
    singularVi: 'Đối tác',
    singularEn: 'Partner',
    publicPathVi: '/ve-chung-toi',
    publicPathEn: '/en/about',
    hasRichContent: false,
  },
};

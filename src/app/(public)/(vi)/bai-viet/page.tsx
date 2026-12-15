import { buildPageMetadata } from '@/lib/seo';
import { ArticlesListView } from '@/components/views/ArticlesViews';

export const metadata = buildPageMetadata({
  title: 'Bài viết & Sự kiện',
  description:
    'Tin tức, bài viết chuyên sâu và sự kiện nổi bật về già hóa dân số, kinh tế bạc và chăm sóc người cao tuổi.',
  path: '/bai-viet',
  locale: 'vi',
  alternateViPath: '/bai-viet',
  alternateEnPath: '/en/articles',
});

export default function ArticlesPage() {
  return <ArticlesListView locale="vi" />;
}

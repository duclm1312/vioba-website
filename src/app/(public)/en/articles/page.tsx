import { buildPageMetadata } from '@/lib/seo';
import { ArticlesListView } from '@/components/views/ArticlesViews';

export const metadata = buildPageMetadata({
  title: 'Articles & Events',
  description:
    'News, policy commentary, dementia awareness, and community events from VIOBA.',
  path: '/en/articles',
  locale: 'en',
  alternateViPath: '/bai-viet',
  alternateEnPath: '/en/articles',
});

export default function EnglishArticlesPage() {
  return <ArticlesListView locale="en" />;
}

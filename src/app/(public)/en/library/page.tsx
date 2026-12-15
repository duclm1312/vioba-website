import { buildPageMetadata } from '@/lib/seo';
import { LibraryListView } from '@/components/views/LibraryViews';

export const metadata = buildPageMetadata({
  title: 'Resource Library',
  description:
    'Publications, dementia guides, research reports, and ageing policy briefs curated by VIOBA.',
  path: '/en/library',
  locale: 'en',
  alternateViPath: '/thu-vien',
  alternateEnPath: '/en/library',
});

export default function EnglishLibraryPage() {
  return <LibraryListView locale="en" />;
}

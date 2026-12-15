import { buildPageMetadata } from '@/lib/seo';
import { CoursesListView } from '@/components/views/CoursesViews';

export const metadata = buildPageMetadata({
  title: 'Courses',
  description:
    'Lifelong learning courses for older adults on brain health, AI literacy, internet safety, and smartphone photography.',
  path: '/en/courses',
  locale: 'en',
  alternateViPath: '/khoa-hoc',
  alternateEnPath: '/en/courses',
});

export default function EnglishCoursesPage() {
  return <CoursesListView locale="en" />;
}

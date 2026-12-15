import { buildPageMetadata } from '@/lib/seo';
import { CoursesListView } from '@/components/views/CoursesViews';

export const metadata = buildPageMetadata({
  title: 'Khóa học',
  description:
    'Các khóa học học tập suốt đời dành cho người cao tuổi: sức khỏe não bộ, ứng dụng AI, an toàn số và nhiếp ảnh.',
  path: '/khoa-hoc',
  locale: 'vi',
  alternateViPath: '/khoa-hoc',
  alternateEnPath: '/en/courses',
});

export default function CoursesPage() {
  return <CoursesListView locale="vi" />;
}

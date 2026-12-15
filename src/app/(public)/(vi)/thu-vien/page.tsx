import { buildPageMetadata } from '@/lib/seo';
import { LibraryListView } from '@/components/views/LibraryViews';

export const metadata = buildPageMetadata({
  title: 'Thư viện tài liệu',
  description:
    'Ấn phẩm, báo cáo nghiên cứu, hướng dẫn phòng chống sa sút trí tuệ Alzheimer và chính sách dành cho người cao tuổi.',
  path: '/thu-vien',
  locale: 'vi',
  alternateViPath: '/thu-vien',
  alternateEnPath: '/en/library',
});

export default function LibraryPage() {
  return <LibraryListView locale="vi" />;
}

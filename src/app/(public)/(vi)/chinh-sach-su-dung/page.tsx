import { buildPageMetadata } from '@/lib/seo';
import { PolicyView } from '@/components/views/PolicyView';

export const metadata = buildPageMetadata({
  title: 'Chính sách sử dụng website VIOBA',
  description: 'Điều khoản và chính sách sử dụng website của Doanh nghiệp Xã hội VIOBA.',
  path: '/chinh-sach-su-dung',
  locale: 'vi',
  alternateViPath: '/chinh-sach-su-dung',
});

export default function PolicyPage() {
  return <PolicyView />;
}

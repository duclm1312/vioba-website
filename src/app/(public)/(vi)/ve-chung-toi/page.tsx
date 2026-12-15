import { buildPageMetadata } from '@/lib/seo';
import { AboutView } from '@/components/views/AboutView';

export const metadata = buildPageMetadata({
  title: 'Về chúng tôi',
  description:
    'Tìm hiểu về sứ mệnh, tầm nhìn, giá trị cốt lõi và hành trình đồng hành cùng người cao tuổi Việt Nam của VIOBA.',
  path: '/ve-chung-toi',
  locale: 'vi',
  alternateViPath: '/ve-chung-toi',
  alternateEnPath: '/en/about',
});

export default function AboutPage() {
  return <AboutView locale="vi" />;
}

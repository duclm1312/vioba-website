import { buildPageMetadata } from '@/lib/seo';
import { HomeView } from '@/components/views/HomeView';

export const metadata = buildPageMetadata({
  title: 'VIOBA — Giải pháp sáng tạo cho xã hội già hóa',
  description:
    'Doanh nghiệp Xã hội VIOBA — Học tập suốt đời, nghiên cứu và giải pháp sáng tạo cho một Việt Nam già hóa chủ động.',
  path: '/',
  locale: 'vi',
  alternateViPath: '/',
  alternateEnPath: '/en',
});

export default function HomePage() {
  return <HomeView locale="vi" />;
}

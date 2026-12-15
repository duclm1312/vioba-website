import { buildPageMetadata } from '@/lib/seo';
import { ContactView } from '@/components/views/ContactView';

export const metadata = buildPageMetadata({
  title: 'Liên hệ',
  description:
    'Thông tin liên hệ, địa chỉ văn phòng tại Hà Nội và biểu mẫu kết nối hợp tác cùng VIOBA.',
  path: '/lien-he',
  locale: 'vi',
  alternateViPath: '/lien-he',
  alternateEnPath: '/en/contact',
});

export default function ContactPage() {
  return <ContactView locale="vi" />;
}

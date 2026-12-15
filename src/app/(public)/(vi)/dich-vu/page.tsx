import { buildPageMetadata } from '@/lib/seo';
import { ServicesView } from '@/components/views/ServicesView';

export const metadata = buildPageMetadata({
  title: 'Tư vấn & Dịch vụ',
  description:
    'Nghiên cứu thị trường già hóa, giải pháp CSR & ESG sáng tạo và ươm tạo khởi nghiệp Tuổi vàng cùng VIOBA.',
  path: '/dich-vu',
  locale: 'vi',
  alternateViPath: '/dich-vu',
  alternateEnPath: '/en/services',
});

export default function ServicesPage() {
  return <ServicesView locale="vi" />;
}

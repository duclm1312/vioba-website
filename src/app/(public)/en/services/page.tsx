import { buildPageMetadata } from '@/lib/seo';
import { ServicesView } from '@/components/views/ServicesView';

export const metadata = buildPageMetadata({
  title: 'Consulting & Services',
  description:
    'Ageing market research, innovative CSR & ESG programs, and silver-age entrepreneurship incubation with VIOBA.',
  path: '/en/services',
  locale: 'en',
  alternateViPath: '/dich-vu',
  alternateEnPath: '/en/services',
});

export default function EnglishServicesPage() {
  return <ServicesView locale="en" />;
}

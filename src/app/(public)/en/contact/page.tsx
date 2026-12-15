import { buildPageMetadata } from '@/lib/seo';
import { ContactView } from '@/components/views/ContactView';

export const metadata = buildPageMetadata({
  title: 'Contact',
  description:
    'Contact VIOBA in Hanoi, Vietnam for consulting, CSR/ESG partnerships, and lifelong learning inquiries.',
  path: '/en/contact',
  locale: 'en',
  alternateViPath: '/lien-he',
  alternateEnPath: '/en/contact',
});

export default function EnglishContactPage() {
  return <ContactView locale="en" />;
}

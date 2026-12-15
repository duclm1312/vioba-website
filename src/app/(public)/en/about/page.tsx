import { buildPageMetadata } from '@/lib/seo';
import { AboutView } from '@/components/views/AboutView';

export const metadata = buildPageMetadata({
  title: 'About Us',
  description:
    'Learn about VIOBA’s vision, mission, core values, and commitment to active, dignified ageing in Vietnam.',
  path: '/en/about',
  locale: 'en',
  alternateViPath: '/ve-chung-toi',
  alternateEnPath: '/en/about',
});

export default function EnglishAboutPage() {
  return <AboutView locale="en" />;
}

import { buildPageMetadata } from '@/lib/seo';
import { HomeView } from '@/components/views/HomeView';

export const metadata = buildPageMetadata({
  title: 'VIOBA — For Better Ageing in Vietnam',
  description:
    'Vietnam Organisation for Better Ageing (VIOBA) — Creative solutions, lifelong learning, research, and partnerships for active ageing in Vietnam.',
  path: '/en',
  locale: 'en',
  alternateViPath: '/',
  alternateEnPath: '/en',
});

export default function EnglishHomePage() {
  return <HomeView locale="en" />;
}

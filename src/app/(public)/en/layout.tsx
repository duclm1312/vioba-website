import { getSiteSettings } from '@/lib/content';
import { buildOrganizationJsonLd } from '@/lib/seo';
import { JsonLd } from '@/components/public/JsonLd';
import { SiteFooter } from '@/components/public/SiteFooter';
import { SiteHeader } from '@/components/public/SiteHeader';

export default function EnglishLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = getSiteSettings();

  return (
    <div lang="en" className="flex min-h-screen flex-col bg-white text-vioba-ink">
      <JsonLd data={buildOrganizationJsonLd(settings)} />
      <SiteHeader locale="en" settings={settings} />
      <main data-pagefind-body className="flex-1">
        {children}
      </main>
      <SiteFooter locale="en" settings={settings} />
    </div>
  );
}

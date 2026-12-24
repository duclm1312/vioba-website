import Link from 'next/link';
import { ArrowLeft, Calendar, Download, FileText, User } from 'lucide-react';
import { getPublishedResources } from '@/lib/content';
import { hasMeaningfulHtml, sanitizeLegacyResourceHtml } from '@/lib/embed';
import type { Locale } from '@/lib/i18n';
import { buildBreadcrumbJsonLd } from '@/lib/seo';
import { BlockRenderer } from '@/components/public/BlockRenderer';
import {
  DocumentEmbedViewer,
  type DocumentEmbedItem,
} from '@/components/public/DocumentEmbedViewer';
import { JsonLd } from '@/components/public/JsonLd';
import { LibraryExplorer } from '@/components/public/LibraryExplorer';
import { PageHero } from '@/components/public/PageHero';
import type { ResourceDoc } from '@/types/cms';

export function LibraryListView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const resources = getPublishedResources();

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'Resource Library' : 'Thư viện tài liệu'}
        title={
          isEn
            ? 'Publications, Guides & Ageing Policies'
            : 'Ấn phẩm, Tài liệu & Chính sách về Già hóa'
        }
        description={
          isEn
            ? 'Curated reports, dementia guides, and national policy documents supporting older adults and caregivers.'
            : 'Tổng hợp báo cáo, tài liệu hướng dẫn chăm sóc sức khỏe và văn bản chính sách về già hóa dân số và người cao tuổi.'
        }
        breadcrumbs={[{ label: isEn ? 'Library' : 'Thư viện' }]}
      />

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <LibraryExplorer resources={resources} locale={locale} />
      </section>
    </>
  );
}

function buildResourceEmbedItems(
  resource: ResourceDoc,
  title: string,
  isEn: boolean,
): DocumentEmbedItem[] {
  const items: DocumentEmbedItem[] = [];
  const seenUrls = new Set<string>();

  const pushItem = (url: string | undefined, itemTitle: string, format?: string) => {
    const cleanUrl = url?.trim();
    if (!cleanUrl || seenUrls.has(cleanUrl)) return;
    seenUrls.add(cleanUrl);
    items.push({ url: cleanUrl, title: itemTitle, format });
  };

  const embedUrl = (isEn && resource.enEmbedUrl) || resource.embedUrl;
  const downloadUrl =
    (isEn && resource.enExternalDownloadUrl) || resource.externalDownloadUrl;

  if (embedUrl) {
    pushItem(embedUrl, title, resource.format);
  } else if (downloadUrl) {
    pushItem(downloadUrl, title, resource.format);
  }

  for (const att of resource.attachments || []) {
    const label = (isEn && att.labelEn) || att.labelVi || title;
    const inferredFormat =
      att.mimeType === 'application/pdf' ? 'PDF' : resource.format;
    pushItem(att.url, label, inferredFormat);
  }

  return items;
}

export function ResourceDetailView({
  resource,
  locale,
}: {
  resource: ResourceDoc;
  locale: Locale;
}) {
  const isEn = locale === 'en';
  const loc = isEn && resource.en.enabled ? resource.en : resource.vi;
  const listHref = isEn ? '/en/library' : '/thu-vien';
  const slug = isEn ? resource.enSlug || resource.slug : resource.slug;

  const author = (isEn && resource.enAuthor) || resource.author;
  const publishingDate = (isEn && resource.enPublishingDate) || resource.publishingDate;
  const downloadUrl =
    (isEn && resource.enExternalDownloadUrl) || resource.externalDownloadUrl;

  const cleanExcerpt = sanitizeLegacyResourceHtml(loc.excerpt);
  const cleanedHtml = sanitizeLegacyResourceHtml(loc.html);
  const showBodyCard = hasMeaningfulHtml(cleanedHtml);
  const embedItems = buildResourceEmbedItems(resource, loc.title, isEn);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: isEn ? 'Home' : 'Trang chủ', path: isEn ? '/en' : '/' },
          { name: isEn ? 'Library' : 'Thư viện', path: listHref },
          { name: loc.title, path: `${listHref}/${slug}` },
        ])}
      />

      <PageHero
        locale={locale}
        eyebrow={resource.format || (isEn ? 'Resource' : 'Tài liệu')}
        title={loc.title}
        description={cleanExcerpt || undefined}
        breadcrumbs={[
          { label: isEn ? 'Library' : 'Thư viện', href: listHref },
          { label: loc.title },
        ]}
      />

      <section className="mx-auto max-w-6xl space-y-8 px-5 py-12 sm:px-8">
        <Link
          href={listHref}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-vioba-purple hover:text-vioba-coral-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          {isEn ? 'Back to Library' : 'Quay lại Thư viện'}
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e3d5ea] bg-vioba-sand/65 p-6">
          <div className="space-y-1.5 text-sm">
            {author ? (
              <p className="flex items-center gap-2 font-semibold text-vioba-ink">
                <User className="h-4 w-4 text-vioba-purple" />
                <span>{author}</span>
              </p>
            ) : null}
            {publishingDate ? (
              <p className="flex items-center gap-2 font-semibold text-vioba-muted">
                <Calendar className="h-4 w-4 text-vioba-purple" />
                <span>{publishingDate}</span>
              </p>
            ) : null}
            {resource.format ? (
              <p className="flex items-center gap-2 font-semibold text-vioba-muted">
                <FileText className="h-4 w-4 text-vioba-purple" />
                <span>{resource.format}</span>
              </p>
            ) : null}
          </div>

          {downloadUrl ? (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-5 py-3 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
            >
              <Download className="h-4 w-4" />
              {isEn ? 'Download Full Document' : 'Tải tài liệu đầy đủ'}
            </a>
          ) : null}
        </div>

        {embedItems.length > 0 ? (
          <DocumentEmbedViewer
            items={embedItems}
            height={resource.embedHeight}
            locale={locale}
          />
        ) : null}

        {showBodyCard ? (
          <div className="rounded-2xl border border-[#ebdfd2] bg-white p-6 shadow-2xs sm:p-10">
            <BlockRenderer html={cleanedHtml} locale={locale} />
          </div>
        ) : null}
      </section>
    </>
  );
}

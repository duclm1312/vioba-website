import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedResources, getResourceBySlug } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';
import { ResourceDetailView } from '@/components/views/LibraryViews';

export function generateStaticParams() {
  return getPublishedResources().map((res) => ({ slug: res.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resource = getResourceBySlug(slug, 'vi');
  if (!resource) return { title: 'Thư viện' };

  return buildPageMetadata({
    title: resource.vi.seoTitle || resource.vi.title,
    description: resource.vi.seoDescription || resource.vi.excerpt,
    path: `/thu-vien/${resource.slug}`,
    locale: 'vi',
    alternateViPath: `/thu-vien/${resource.slug}`,
    alternateEnPath: `/en/library/${resource.enSlug || resource.slug}`,
    image: resource.featuredImage?.url,
  });
}

export default async function ResourceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resource = getResourceBySlug(slug, 'vi');
  if (!resource) notFound();
  return <ResourceDetailView resource={resource} locale="vi" />;
}

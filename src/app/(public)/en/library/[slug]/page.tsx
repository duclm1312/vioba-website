import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedResources, getResourceBySlug } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';
import { ResourceDetailView } from '@/components/views/LibraryViews';

export function generateStaticParams() {
  return getPublishedResources().map((res) => ({
    slug: res.enSlug || res.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const resource = getResourceBySlug(slug, 'en');
  if (!resource) return { title: 'Library' };

  const loc = resource.en.enabled ? resource.en : resource.vi;
  const enSlug = resource.enSlug || resource.slug;

  return buildPageMetadata({
    title: loc.seoTitle || loc.title,
    description: loc.seoDescription || loc.excerpt,
    path: `/en/library/${enSlug}`,
    locale: 'en',
    alternateViPath: `/thu-vien/${resource.slug}`,
    alternateEnPath: `/en/library/${enSlug}`,
    image: resource.enFeaturedImage?.url || resource.featuredImage?.url,
  });
}

export default async function EnglishResourceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resource = getResourceBySlug(slug, 'en');
  if (!resource) notFound();
  return <ResourceDetailView resource={resource} locale="en" />;
}

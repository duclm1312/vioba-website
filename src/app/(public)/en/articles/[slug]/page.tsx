import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPostBySlug, getPublishedPosts } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';
import { ArticleDetailView } from '@/components/views/ArticlesViews';

export function generateStaticParams() {
  return getPublishedPosts().map((post) => ({
    slug: post.enSlug || post.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug, 'en');
  if (!post) return { title: 'Article' };

  const loc = post.en.enabled ? post.en : post.vi;
  const enSlug = post.enSlug || post.slug;

  return buildPageMetadata({
    title: loc.seoTitle || loc.title,
    description: loc.seoDescription || loc.excerpt,
    path: `/en/articles/${enSlug}`,
    locale: 'en',
    alternateViPath: `/bai-viet/${post.slug}`,
    alternateEnPath: `/en/articles/${enSlug}`,
    image: post.featuredImage?.url,
    type: 'article',
  });
}

export default async function EnglishArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug, 'en');
  if (!post) notFound();
  return <ArticleDetailView post={post} locale="en" />;
}

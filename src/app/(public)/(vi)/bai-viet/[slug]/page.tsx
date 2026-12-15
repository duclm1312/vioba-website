import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPostBySlug, getPublishedPosts } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';
import { ArticleDetailView } from '@/components/views/ArticlesViews';

export function generateStaticParams() {
  return getPublishedPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug, 'vi');
  if (!post) return { title: 'Bài viết' };

  return buildPageMetadata({
    title: post.vi.seoTitle || post.vi.title,
    description: post.vi.seoDescription || post.vi.excerpt,
    path: `/bai-viet/${post.slug}`,
    locale: 'vi',
    alternateViPath: `/bai-viet/${post.slug}`,
    alternateEnPath: `/en/articles/${post.enSlug || post.slug}`,
    image: post.featuredImage?.url,
    type: 'article',
  });
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug, 'vi');
  if (!post) notFound();
  return <ArticleDetailView post={post} locale="vi" />;
}

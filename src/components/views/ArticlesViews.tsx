import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, Globe2, User } from 'lucide-react';
import { getPublishedPosts } from '@/lib/content';
import { estimateReadingMinutes, formatDate, type Locale } from '@/lib/i18n';
import { buildArticleJsonLd, buildBreadcrumbJsonLd } from '@/lib/seo';
import { ArticlesExplorer } from '@/components/public/ArticlesExplorer';
import { BlockRenderer } from '@/components/public/BlockRenderer';
import { PostCard } from '@/components/public/Cards';
import { JsonLd } from '@/components/public/JsonLd';
import { PageHero } from '@/components/public/PageHero';
import type { PostDoc } from '@/types/cms';

export function ArticlesListView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const posts = getPublishedPosts();

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'Articles & Events' : 'Bài viết & Sự kiện'}
        title={isEn ? 'Ageing & Related Issues' : 'Già hóa và những vấn đề liên quan'}
        description={
          isEn
            ? 'News, policy analysis, dementia education, and community events from VIOBA.'
            : 'Tin tức, phân tích chính sách, kiến thức chăm sóc sức khỏe và hoạt động cộng đồng từ VIOBA.'
        }
        breadcrumbs={[{ label: isEn ? 'Articles' : 'Bài viết' }]}
      />

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <ArticlesExplorer posts={posts} locale={locale} />
      </section>
    </>
  );
}

export function ArticleDetailView({
  post,
  locale,
}: {
  post: PostDoc;
  locale: Locale;
}) {
  const isEn = locale === 'en';
  const hasEnTranslation = post.en.enabled && Boolean(post.en.title);
  const loc = isEn && hasEnTranslation ? post.en : post.vi;
  const listHref = isEn ? '/en/articles' : '/bai-viet';
  const slug = isEn ? post.enSlug || post.slug : post.slug;
  const pageUrl = `https://vioba.org${listHref}/${slug}`;
  const minutes = estimateReadingMinutes(loc.html);

  const related = getPublishedPosts()
    .filter((p) => p.id !== post.id)
    .slice(0, 3);

  return (
    <>
      <JsonLd data={buildArticleJsonLd(post, locale, pageUrl)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: isEn ? 'Home' : 'Trang chủ', path: isEn ? '/en' : '/' },
          { name: isEn ? 'Articles' : 'Bài viết', path: listHref },
          { name: loc.title, path: `${listHref}/${slug}` },
        ])}
      />

      <PageHero
        locale={locale}
        eyebrow={
          post.postKind === 'event'
            ? isEn
              ? 'Event'
              : 'Sự kiện'
            : isEn
              ? 'Article'
              : 'Bài viết'
        }
        title={loc.title}
        breadcrumbs={[
          { label: isEn ? 'Articles' : 'Bài viết', href: listHref },
          { label: loc.title },
        ]}
      />

      <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ebdfd2] pb-6 text-sm text-vioba-muted">
          <Link
            href={listHref}
            className="inline-flex items-center gap-1.5 font-bold text-vioba-purple hover:text-vioba-coral-dark"
          >
            <ArrowLeft className="h-4 w-4" />
            {isEn ? 'All articles' : 'Tất cả bài viết'}
          </Link>

          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <User className="h-4 w-4 text-vioba-purple" />
              {post.authorName || 'VIOBA'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-vioba-purple" />
              <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, locale)}</time>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-vioba-purple" />
              {isEn ? `${minutes} min read` : `${minutes} phút đọc`}
            </span>
          </div>
        </div>

        {isEn && !hasEnTranslation ? (
          <div className="mt-6 flex items-center gap-3 rounded-xl border border-vioba-lavender bg-vioba-sand/80 px-4 py-3 text-sm text-vioba-ink">
            <Globe2 className="h-5 w-5 shrink-0 text-vioba-purple" />
            <span>
              This article is currently available in Vietnamese. An English translation can be added anytime via the VIOBA CMS.
            </span>
          </div>
        ) : null}

        {post.featuredImage?.url ? (
          <div className="mt-8 overflow-hidden rounded-2xl border border-[#ebdfd2]">
            <img
              src={post.featuredImage.url}
              alt={post.featuredImage.altVi || loc.title}
              className="max-h-[480px] w-full object-cover object-top"
            />
          </div>
        ) : null}

        <div className="mt-8">
          <BlockRenderer html={loc.html} />
        </div>

        {post.tags.length > 0 ? (
          <div className="mt-10 flex flex-wrap gap-2 border-t border-[#ebdfd2] pt-6">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-vioba-lavender/70 px-3 py-1 text-xs font-semibold text-vioba-purple"
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : null}
      </article>

      {/* Related Articles */}
      {related.length > 0 ? (
        <section className="border-t border-[#ebdfd2] bg-vioba-sand/50 py-14">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="font-heading text-2xl font-bold text-vioba-purple">
              {isEn ? 'Related Articles' : 'Bài viết liên quan'}
            </h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <PostCard key={item.id} post={item} locale={locale} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}

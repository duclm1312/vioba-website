import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Calendar,
  Clock,
  Globe2,
  List,
  User,
} from 'lucide-react';
import { getPublishedPosts } from '@/lib/content';
import { estimateReadingMinutes, formatDate, type Locale } from '@/lib/i18n';
import { getObjectPosition } from '@/lib/media';
import { buildArticleJsonLd, buildBreadcrumbJsonLd } from '@/lib/seo';
import { prepareHtmlWithToc } from '@/lib/toc';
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
  const servicesHref = isEn ? '/en/services' : '/dich-vu';
  const slug = isEn ? post.enSlug || post.slug : post.slug;
  const pageUrl = `https://vioba.org${listHref}/${slug}`;
  const minutes = estimateReadingMinutes(loc.html);

  const { html: contentHtml, headings } = prepareHtmlWithToc(loc.html);

  const otherPosts = getPublishedPosts().filter((p) => p.id !== post.id);
  const sidebarPosts = otherPosts.slice(0, 4);
  const sidebarIds = new Set(sidebarPosts.map((p) => p.id));
  const nonOverlappingRelated = otherPosts.filter((p) => !sidebarIds.has(p.id));
  const related = (
    nonOverlappingRelated.length >= 3 ? nonOverlappingRelated : otherPosts
  ).slice(0, 3);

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
        image={post.featuredImage}
        breadcrumbs={[
          { label: isEn ? 'Articles' : 'Bài viết', href: listHref },
          { label: loc.title },
        ]}
      />

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
          {/* Main Article Column */}
          <article className="min-w-0 lg:col-span-8">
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
                  This article is currently available in Vietnamese. An English translation can be
                  added anytime via the VIOBA CMS.
                </span>
              </div>
            ) : null}

            <div className="mt-8">
              <BlockRenderer html={contentHtml} />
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

          {/* Sticky Right Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:col-span-4">
            {headings.length >= 2 ? (
              <nav
                aria-label={isEn ? 'Table of contents' : 'Mục lục bài viết'}
                className="rounded-2xl border border-[#ebdfd2] bg-vioba-sand/60 p-5"
              >
                <div className="flex items-center gap-2 font-heading text-base font-bold text-vioba-purple">
                  <List className="h-4 w-4 shrink-0" />
                  <h2>{isEn ? 'In this article' : 'Mục lục bài viết'}</h2>
                </div>
                <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1 text-sm">
                  {headings.map((heading) => (
                    <li
                      key={heading.id}
                      className={heading.level === 3 ? 'pl-3 text-xs' : ''}
                    >
                      <a
                        href={`#${heading.id}`}
                        className="block leading-snug text-vioba-ink/85 transition hover:text-vioba-purple hover:underline"
                      >
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}

            {sidebarPosts.length > 0 ? (
              <div className="rounded-2xl border border-[#ebdfd2] bg-white p-5 shadow-2xs">
                <h2 className="font-heading text-base font-bold text-vioba-purple">
                  {isEn ? 'Latest Articles' : 'Bài viết mới nhất'}
                </h2>
                <div className="mt-4 space-y-4">
                  {sidebarPosts.map((item) => {
                    const itemLoc = isEn && item.en.enabled ? item.en : item.vi;
                    const itemSlug = isEn ? item.enSlug || item.slug : item.slug;
                    const itemHref = isEn ? `/en/articles/${itemSlug}` : `/bai-viet/${itemSlug}`;
                    return (
                      <Link
                        key={item.id}
                        href={itemHref}
                        className="group flex items-start gap-3"
                      >
                        {item.featuredImage?.url ? (
                          <img
                            src={item.featuredImage.url}
                            alt={
                              (isEn && item.featuredImage.altEn) ||
                              item.featuredImage.altVi ||
                              itemLoc.title
                            }
                            style={{
                              objectPosition: getObjectPosition(item.featuredImage, {
                                x: 50,
                                y: 20,
                              }),
                            }}
                            className="h-14 w-20 shrink-0 rounded-lg object-cover bg-vioba-lavender/40"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-vioba-lavender/50">
                            <BookOpen className="h-5 w-5 text-vioba-purple/60" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-2 text-sm font-bold leading-snug text-vioba-ink transition group-hover:text-vioba-purple">
                            {itemLoc.title}
                          </h3>
                          <time
                            dateTime={item.publishedAt}
                            className="mt-1 block text-xs font-semibold text-vioba-muted"
                          >
                            {formatDate(item.publishedAt, locale)}
                          </time>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="rounded-2xl bg-vioba-purple p-5 text-white shadow-sm">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-vioba-sun">
                <Briefcase className="h-5 w-5" />
              </div>
              <h2 className="mt-3 font-heading text-lg font-bold">
                {isEn ? 'VIOBA Consulting & Services' : 'Dịch vụ & Tư vấn VIOBA'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/85">
                {isEn
                  ? 'Ageing market research, policy advisory, tailored CSR/ESG programs, and age-friendly solutions for businesses and communities.'
                  : 'Nghiên cứu thị trường kinh tế bạc, tư vấn chính sách, thiết kế giải pháp CSR/ESG và đồng hành phát triển mô hình thân thiện với người cao tuổi.'}
              </p>
              <Link
                href={servicesHref}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vioba-coral px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
              >
                {isEn ? 'Explore our services' : 'Tìm hiểu dịch vụ'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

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

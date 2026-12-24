import Link from 'next/link';
import { ArrowRight, BookOpen, Calendar, Clock, Download, MapPin, User } from 'lucide-react';
import {
  decodeCourseTitle,
  formatCourseMonthYear,
  getCourseLifecycle,
  normalizeViobaBrand,
  shouldShowInstructor,
} from '@/lib/courses';
import { sanitizeLegacyResourceHtml } from '@/lib/embed';
import { getResourceTypeLabel } from '@/lib/library-taxonomies';
import { formatDate, type Locale } from '@/lib/i18n';
import { extractMediaKey, getObjectPosition } from '@/lib/media';
import type { CourseDoc, PartnerDoc, PostDoc, ResourceDoc } from '@/types/cms';

export function PostCard({ post, locale }: { post: PostDoc; locale: Locale }) {
  const isEn = locale === 'en';
  const loc = isEn && post.en.enabled ? post.en : post.vi;
  const slug = isEn ? post.enSlug || post.slug : post.slug;
  const href = isEn ? `/en/articles/${slug}` : `/bai-viet/${slug}`;
  const kindLabel =
    post.postKind === 'event'
      ? isEn
        ? 'Event'
        : 'Sự kiện'
      : isEn
        ? 'Article'
        : 'Bài viết';

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#ebdfd2] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-vioba-lavender/50">
        {post.featuredImage?.url ? (
          <img
            src={post.featuredImage.url}
            alt={(isEn && post.featuredImage.altEn) || post.featuredImage.altVi || loc.title}
            data-focal-img="true"
            data-focal-key={extractMediaKey(post.featuredImage.url)}
            style={{ objectPosition: getObjectPosition(post.featuredImage, { x: 50, y: 20 }) }}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-vioba-lavender to-vioba-sand">
            <BookOpen className="h-10 w-10 text-vioba-purple/50" />
          </div>
        )}
        <span
          className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold shadow-xs ${
            post.postKind === 'event'
              ? 'bg-vioba-coral text-white'
              : 'bg-vioba-purple text-white'
          }`}
        >
          {kindLabel}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-vioba-muted">
          <Calendar className="h-3.5 w-3.5 text-vioba-purple" />
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt, locale)}</time>
        </div>

        <h3 className="mt-2.5 line-clamp-2 font-heading text-lg font-bold leading-snug text-vioba-ink group-hover:text-vioba-purple">
          <Link href={href}>{loc.title}</Link>
        </h3>

        {loc.excerpt ? (
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-vioba-muted">
            {loc.excerpt}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-vioba-purple transition group-hover:text-vioba-coral-dark"
          >
            {isEn ? 'Read more' : 'Đọc tiếp'}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CourseCard({
  course,
  locale,
  variant = 'lavender',
}: {
  course: CourseDoc;
  locale: Locale;
  variant?: 'lavender' | 'sand';
}) {
  const isEn = locale === 'en';
  const loc = isEn && course.en.enabled ? course.en : course.vi;
  const cleanTitle = decodeCourseTitle(loc.title);
  const lifecycle = getCourseLifecycle(course);
  const slug = isEn ? course.enSlug || course.slug : course.slug;
  const href = isEn ? `/en/courses/${slug}` : `/khoa-hoc/${slug}`;
  const surfaceClass = variant === 'sand' ? 'bg-vioba-sand' : 'bg-vioba-lavender/65';
  const badgeClass =
    lifecycle === 'curriculum'
      ? 'bg-vioba-sun text-vioba-ink'
      : lifecycle === 'active'
        ? 'bg-vioba-purple text-white'
        : 'bg-[#4b2d63]/90 text-white';
  const badgeLabel =
    lifecycle === 'curriculum'
      ? isEn
        ? 'On-Demand Topic'
        : 'Đào tạo theo nhu cầu'
      : lifecycle === 'active'
        ? `${isEn ? 'Start date' : 'Khai giảng'}: ${formatDate(course.startDate, locale)}`
        : `${isEn ? 'Completed' : 'Đã tổ chức'} • ${formatCourseMonthYear(course.startDate, locale)}`;

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3d5ea] ${surfaceClass} shadow-xs transition hover:-translate-y-0.5 hover:shadow-md`}
    >
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-white">
        {course.featuredImage?.url ? (
          <img
            src={course.featuredImage.url}
            alt={(isEn && course.featuredImage.altEn) || course.featuredImage.altVi || cleanTitle}
            data-focal-img="true"
            data-focal-key={extractMediaKey(course.featuredImage.url)}
            style={{ objectPosition: getObjectPosition(course.featuredImage, { x: 50, y: 20 }) }}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-vioba-purple/10">
            <BookOpen className="h-10 w-10 text-vioba-purple/50" />
          </div>
        )}
        <span
          className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold shadow-xs ${badgeClass}`}
        >
          {badgeLabel}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-heading text-lg font-bold leading-snug text-vioba-purple group-hover:text-vioba-purple-dark">
          <Link href={href}>{cleanTitle}</Link>
        </h3>

        {loc.excerpt ? (
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-vioba-ink/85">
            {normalizeViobaBrand(loc.excerpt)}
          </p>
        ) : null}

        <div className="mt-4 space-y-1.5 text-xs font-semibold text-vioba-ink/80">
          {shouldShowInstructor(course.instructor) ? (
            <p className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 shrink-0 text-vioba-purple" />
              <span>{course.instructor}</span>
            </p>
          ) : null}
          {course.duration ? (
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-vioba-purple" />
              <span>{course.duration}</span>
            </p>
          ) : null}
          {course.format ? (
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-vioba-purple" />
              <span>
                {course.format === 'offline'
                  ? isEn
                    ? 'In-person'
                    : 'Trực tiếp'
                  : course.format === 'online'
                    ? isEn
                      ? 'Online'
                      : 'Trực tuyến'
                    : 'Hybrid'}
              </span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto pt-5">
          <Link
            href={href}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
          >
            {isEn ? 'View program details' : 'Xem chương trình'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ResourceCard({ resource, locale }: { resource: ResourceDoc; locale: Locale }) {
  const isEn = locale === 'en';
  const loc = isEn && resource.en.enabled ? resource.en : resource.vi;
  const slug = isEn ? resource.enSlug || resource.slug : resource.slug;
  const href = isEn ? `/en/library/${slug}` : `/thu-vien/${slug}`;
  const typeLabel = getResourceTypeLabel(resource, locale);
  const cleanExcerpt = sanitizeLegacyResourceHtml(loc.excerpt);
  const coverImage =
    isEn && resource.enFeaturedImage?.url
      ? resource.enFeaturedImage
      : resource.featuredImage;
  const author = (isEn && resource.enAuthor) || resource.author;
  const publishingDate = (isEn && resource.enPublishingDate) || resource.publishingDate;
  const downloadUrl =
    (isEn && resource.enExternalDownloadUrl) || resource.externalDownloadUrl;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e6d9ec] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={href}
        className={`relative block aspect-[4/5] overflow-hidden ${
          coverImage?.url ? 'bg-[#f4f1ec] p-3' : 'bg-[#efeee9]'
        }`}
      >
        {coverImage?.url ? (
          <>
            <img
              src={coverImage.url}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-xl"
              loading="lazy"
            />
            <div className="relative z-10 flex h-full w-full items-center justify-center">
              <img
                src={coverImage.url}
                alt={(isEn && coverImage.altEn) || coverImage.altVi || loc.title}
                className="max-h-full max-w-full rounded-md object-contain shadow-md ring-1 ring-black/10 transition duration-300 group-hover:scale-[1.02]"
                loading="lazy"
              />
            </div>
          </>
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <BookOpen className="h-14 w-14 stroke-[1.4] text-[#bab6ad]" aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-block rounded-full bg-vioba-purple px-2.5 py-0.5 text-[11px] font-bold text-white">
            {typeLabel}
          </span>
          {resource.format ? (
            <span className="rounded bg-vioba-lavender px-1.5 py-0.5 text-[11px] font-bold text-vioba-purple">
              {resource.format}
            </span>
          ) : null}
        </div>

        <h3 className="mt-2.5 line-clamp-2 font-heading text-base font-bold leading-snug text-vioba-ink group-hover:text-vioba-purple sm:text-lg">
          <Link href={href}>{loc.title}</Link>
        </h3>

        {author || publishingDate ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-vioba-muted">
            {author ? <span className="truncate">{author}</span> : null}
            {author && publishingDate ? <span>•</span> : null}
            {publishingDate ? <span>{publishingDate}</span> : null}
          </div>
        ) : null}

        {cleanExcerpt ? (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-vioba-muted">
            {cleanExcerpt}
          </p>
        ) : null}

        <div className="mt-auto flex items-center gap-2 pt-4">
          <Link
            href={href}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-vioba-purple px-3 py-2 text-xs font-bold text-white transition hover:bg-vioba-purple-dark sm:text-sm"
          >
            {isEn ? 'Read summary' : 'Xem chi tiết'}
          </Link>
          {downloadUrl ? (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isEn ? 'Download document' : 'Tải tài liệu'}
              title={isEn ? 'Download document' : 'Tải tài liệu'}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-vioba-purple px-3 py-2 text-xs font-bold text-vioba-purple transition hover:bg-vioba-lavender/50 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              <span className="hidden xl:inline">{isEn ? 'Download' : 'Tải'}</span>
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function PartnerStrip({
  partners,
  locale,
}: {
  partners: PartnerDoc[];
  locale: Locale;
}) {
  const isEn = locale === 'en';
  if (partners.length === 0) return null;

  return (
    <section className="border-t border-[#efe4d6] bg-vioba-sand/60 py-14">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
            {isEn ? 'Cooperation & Development' : 'Hợp tác & Phát triển'}
          </p>
          <h2 className="mt-2 font-heading text-2xl font-bold text-vioba-purple sm:text-3xl">
            {isEn ? 'Our Partners' : 'Đối tác của VIOBA'}
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7">
          {partners.map((partner) => {
            const cardContent = (
              <div className="flex h-24 items-center justify-center rounded-xl border border-[#ebdfd2] bg-white p-3.5 shadow-2xs transition hover:border-vioba-purple/40 hover:shadow-sm">
                <img
                  src={partner.logoUrl}
                  alt={partner.name}
                  title={partner.name}
                  className="max-h-14 w-auto object-contain"
                  loading="lazy"
                />
              </div>
            );

            return partner.websiteUrl ? (
              <a
                key={partner.id}
                href={partner.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={partner.name}
              >
                {cardContent}
              </a>
            ) : (
              <div key={partner.id}>{cardContent}</div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

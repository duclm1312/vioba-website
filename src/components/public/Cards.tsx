import Link from 'next/link';
import { ArrowRight, BookOpen, Calendar, Clock, Download, FileText, MapPin, User } from 'lucide-react';
import { sanitizeLegacyResourceHtml } from '@/lib/embed';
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
  const slug = isEn ? course.enSlug || course.slug : course.slug;
  const href = isEn ? `/en/courses/${slug}` : `/khoa-hoc/${slug}`;
  const surfaceClass = variant === 'sand' ? 'bg-vioba-sand' : 'bg-vioba-lavender/65';

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-[#e3d5ea] ${surfaceClass} shadow-xs transition hover:-translate-y-0.5 hover:shadow-md`}
    >
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-white">
        {course.featuredImage?.url ? (
          <img
            src={course.featuredImage.url}
            alt={(isEn && course.featuredImage.altEn) || course.featuredImage.altVi || loc.title}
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
          className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold shadow-xs ${
            course.isComingSoon
              ? 'bg-vioba-sun text-vioba-ink'
              : 'bg-vioba-purple text-white'
          }`}
        >
          {course.isComingSoon
            ? isEn
              ? 'Coming soon'
              : 'Sắp ra mắt'
            : `${isEn ? 'Start date' : 'Khai giảng'}: ${formatDate(course.startDate, locale)}`}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-heading text-lg font-bold leading-snug text-vioba-purple group-hover:text-vioba-purple-dark">
          <Link href={href}>{loc.title}</Link>
        </h3>

        {loc.excerpt ? (
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-vioba-ink/85">
            {loc.excerpt}
          </p>
        ) : null}

        <div className="mt-4 space-y-1.5 text-xs font-semibold text-vioba-ink/80">
          {course.instructor ? (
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vioba-coral px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
          >
            {isEn ? 'Course details' : 'Xem chi tiết khóa học'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

const RESOURCE_TYPE_LABELS: Record<ResourceDoc['resourceType'], { vi: string; en: string }> = {
  report: { vi: 'Báo cáo', en: 'Report' },
  guide: { vi: 'Hướng dẫn', en: 'Guide' },
  policy: { vi: 'Chính sách', en: 'Policy' },
  toolkit: { vi: 'Bộ công cụ', en: 'Toolkit' },
  publication: { vi: 'Ấn phẩm', en: 'Publication' },
};

export function ResourceCard({ resource, locale }: { resource: ResourceDoc; locale: Locale }) {
  const isEn = locale === 'en';
  const loc = isEn && resource.en.enabled ? resource.en : resource.vi;
  const slug = isEn ? resource.enSlug || resource.slug : resource.slug;
  const href = isEn ? `/en/library/${slug}` : `/thu-vien/${slug}`;
  const typeLabel = RESOURCE_TYPE_LABELS[resource.resourceType][locale];
  const cleanExcerpt = sanitizeLegacyResourceHtml(loc.excerpt);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e6d9ec] bg-white shadow-xs transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={href} className="relative block aspect-[16/10] overflow-hidden bg-vioba-sand">
        {resource.featuredImage?.url ? (
          <img
            src={resource.featuredImage.url}
            alt={(isEn && resource.featuredImage.altEn) || resource.featuredImage.altVi || loc.title}
            data-focal-img="true"
            data-focal-key={extractMediaKey(resource.featuredImage.url)}
            style={{ objectPosition: getObjectPosition(resource.featuredImage, { x: 50, y: 50 }) }}
            className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-vioba-purple to-[#582875] p-6 text-white">
            <FileText className="h-10 w-10 text-vioba-sun" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/80">
              {resource.format || typeLabel}
            </span>
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-vioba-purple px-3 py-1 text-xs font-bold text-white shadow-xs">
          {typeLabel}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-vioba-muted">
          {resource.author ? <span>{resource.author}</span> : null}
          {resource.publishingDate ? <span>• {resource.publishingDate}</span> : null}
          {resource.format ? (
            <span className="rounded bg-vioba-lavender px-1.5 py-0.5 text-vioba-purple">
              {resource.format}
            </span>
          ) : null}
        </div>

        <h3 className="mt-2.5 line-clamp-2 font-heading text-lg font-bold leading-snug text-vioba-ink hover:text-vioba-purple">
          <Link href={href}>{loc.title}</Link>
        </h3>

        {cleanExcerpt ? (
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-vioba-muted">
            {cleanExcerpt}
          </p>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-5">
          <Link
            href={href}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-vioba-purple px-3.5 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
          >
            {isEn ? 'Read summary' : 'Xem chi tiết'}
          </Link>
          {resource.externalDownloadUrl ? (
            <a
              href={resource.externalDownloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-vioba-purple px-3.5 py-2.5 text-sm font-bold text-vioba-purple transition hover:bg-vioba-lavender/50"
            >
              <Download className="h-4 w-4" />
              {isEn ? 'Download' : 'Tải tài liệu'}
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

import type { Metadata } from 'next';
import type { Locale } from './i18n';
import type { CourseDoc, PostDoc, SiteSettingsDoc } from '@/types/cms';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://vioba.org').replace(/\/+$/, '');

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  return clean === '/' ? SITE_URL : `${SITE_URL}${clean}`;
}

interface BuildPageMetadataOptions {
  title: string;
  description: string;
  path: string;
  locale: Locale;
  alternateViPath?: string;
  alternateEnPath?: string;
  image?: string;
  type?: 'website' | 'article';
}

export function buildPageMetadata({
  title,
  description,
  path,
  locale,
  alternateViPath,
  alternateEnPath,
  image,
  type = 'website',
}: BuildPageMetadataOptions): Metadata {
  const canonicalUrl = absoluteUrl(path);
  const ogImage = image ? absoluteUrl(image) : absoluteUrl('/images/favicon.png');

  const languages: Record<string, string> = {};
  if (alternateViPath) {
    languages['vi-VN'] = absoluteUrl(alternateViPath);
    languages['x-default'] = absoluteUrl(alternateViPath);
  }
  if (alternateEnPath) {
    languages['en-US'] = absoluteUrl(alternateEnPath);
  }

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
      ...(Object.keys(languages).length > 0 ? { languages } : {}),
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'VIOBA',
      locale: locale === 'en' ? 'en_US' : 'vi_VN',
      type,
      images: [{ url: ogImage }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export function buildOrganizationJsonLd(settings: SiteSettingsDoc): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: settings.siteNameEn || 'VIOBA',
    alternateName: settings.siteNameVi,
    url: SITE_URL,
    logo: absoluteUrl('/images/vioba-logo.png'),
    email: settings.contactEmail,
    telephone: settings.contactPhones[0],
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.addressVi,
      addressLocality: 'Hanoi',
      addressCountry: 'VN',
    },
    sameAs: Object.values(settings.socialLinks).filter(Boolean),
  };
}

export function buildArticleJsonLd(
  post: PostDoc,
  locale: Locale,
  url: string
): Record<string, unknown> {
  const loc = locale === 'en' && post.en.enabled ? post.en : post.vi;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: loc.title,
    description: loc.seoDescription || loc.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: {
      '@type': 'Person',
      name: post.authorName || 'VIOBA',
    },
    publisher: {
      '@type': 'Organization',
      name: 'VIOBA',
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/images/vioba-logo.png'),
      },
    },
    mainEntityOfPage: url,
    ...(post.featuredImage?.url ? { image: [post.featuredImage.url] } : {}),
  };
}

export function buildCourseJsonLd(
  course: CourseDoc,
  locale: Locale,
  url: string
): Record<string, unknown> {
  const loc = locale === 'en' && course.en.enabled ? course.en : course.vi;
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: loc.title,
    description: loc.seoDescription || loc.excerpt,
    provider: {
      '@type': 'Organization',
      name: 'VIOBA',
      sameAs: SITE_URL,
    },
    url,
    ...(course.featuredImage?.url ? { image: course.featuredImage.url } : {}),
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

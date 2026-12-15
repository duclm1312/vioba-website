import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCourseBySlug, getPublishedCourses } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';
import { CourseDetailView } from '@/components/views/CoursesViews';

export function generateStaticParams() {
  return getPublishedCourses().map((course) => ({
    slug: course.enSlug || course.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = getCourseBySlug(slug, 'en');
  if (!course) return { title: 'Course' };

  const loc = course.en.enabled ? course.en : course.vi;
  const enSlug = course.enSlug || course.slug;

  return buildPageMetadata({
    title: loc.seoTitle || loc.title,
    description: loc.seoDescription || loc.excerpt,
    path: `/en/courses/${enSlug}`,
    locale: 'en',
    alternateViPath: `/khoa-hoc/${course.slug}`,
    alternateEnPath: `/en/courses/${enSlug}`,
    image: course.featuredImage?.url,
  });
}

export default async function EnglishCourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = getCourseBySlug(slug, 'en');
  if (!course) notFound();
  return <CourseDetailView course={course} locale="en" />;
}

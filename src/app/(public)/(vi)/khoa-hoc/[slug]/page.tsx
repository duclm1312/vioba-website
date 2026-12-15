import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCourseBySlug, getPublishedCourses } from '@/lib/content';
import { buildPageMetadata } from '@/lib/seo';
import { CourseDetailView } from '@/components/views/CoursesViews';

export function generateStaticParams() {
  return getPublishedCourses().map((course) => ({ slug: course.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = getCourseBySlug(slug, 'vi');
  if (!course) return { title: 'Khóa học' };

  return buildPageMetadata({
    title: course.vi.seoTitle || course.vi.title,
    description: course.vi.seoDescription || course.vi.excerpt,
    path: `/khoa-hoc/${course.slug}`,
    locale: 'vi',
    alternateViPath: `/khoa-hoc/${course.slug}`,
    alternateEnPath: `/en/courses/${course.enSlug || course.slug}`,
    image: course.featuredImage?.url,
  });
}

export default async function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = getCourseBySlug(slug, 'vi');
  if (!course) notFound();
  return <CourseDetailView course={course} locale="vi" />;
}

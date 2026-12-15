import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, ExternalLink, MapPin, Tag, User } from 'lucide-react';
import { getPublishedCourses, getSiteSettings } from '@/lib/content';
import { formatDate, type Locale } from '@/lib/i18n';
import { extractMediaKey, getObjectPosition } from '@/lib/media';
import { buildBreadcrumbJsonLd, buildCourseJsonLd } from '@/lib/seo';
import { BlockRenderer } from '@/components/public/BlockRenderer';
import { CourseCard } from '@/components/public/Cards';
import { CourseRegistrationForm } from '@/components/public/InteractiveForms';
import { JsonLd } from '@/components/public/JsonLd';
import { PageHero } from '@/components/public/PageHero';
import type { CourseDoc } from '@/types/cms';

export function CoursesListView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const courses = getPublishedCourses();
  const settings = getSiteSettings();

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'Lifelong Learning' : 'Học tập suốt đời'}
        title={isEn ? 'VIOBA Courses' : 'Các khóa học tại VIOBA'}
        description={
          isEn
            ? 'Thoughtfully designed learning experiences empowering older adults with health, cognitive, and digital confidence.'
            : 'Các khóa học được thiết kế chuyên biệt giúp người cao tuổi chủ động chăm sóc sức khỏe, làm chủ công nghệ và sống vui khỏe.'
        }
        breadcrumbs={[{ label: isEn ? 'Courses' : 'Khóa học' }]}
      />

      <section className="mx-auto max-w-6xl space-y-14 px-5 py-14 sm:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} locale={locale} variant="sand" />
          ))}
        </div>

        <CourseRegistrationForm
          courses={courses}
          locale={locale}
          contactEmail={settings.contactEmail}
        />
      </section>
    </>
  );
}

export function CourseDetailView({
  course,
  locale,
}: {
  course: CourseDoc;
  locale: Locale;
}) {
  const isEn = locale === 'en';
  const courses = getPublishedCourses();
  const settings = getSiteSettings();
  const loc = isEn && course.en.enabled ? course.en : course.vi;
  const listHref = isEn ? '/en/courses' : '/khoa-hoc';
  const slug = isEn ? course.enSlug || course.slug : course.slug;
  const pageUrl = `https://vioba.org${listHref}/${slug}`;

  return (
    <>
      <JsonLd data={buildCourseJsonLd(course, locale, pageUrl)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: isEn ? 'Home' : 'Trang chủ', path: isEn ? '/en' : '/' },
          { name: isEn ? 'Courses' : 'Khóa học', path: listHref },
          { name: loc.title, path: `${listHref}/${slug}` },
        ])}
      />

      <PageHero
        locale={locale}
        eyebrow={
          course.isComingSoon
            ? isEn
              ? 'Coming Soon'
              : 'Sắp ra mắt'
            : `${isEn ? 'Start Date' : 'Khai giảng'}: ${formatDate(course.startDate, locale)}`
        }
        title={loc.title}
        description={loc.excerpt}
        breadcrumbs={[
          { label: isEn ? 'Courses' : 'Khóa học', href: listHref },
          { label: loc.title },
        ]}
      />

      <section className="mx-auto max-w-6xl space-y-10 px-5 py-12 sm:px-8">
        <Link
          href={listHref}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-vioba-purple hover:text-vioba-coral-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          {isEn ? 'Back to all courses' : 'Quay lại danh sách khóa học'}
        </Link>

        {/* Key Details Summary Card */}
        <div className="grid gap-8 rounded-2xl border border-[#e3d5ea] bg-vioba-sand/65 p-6 md:grid-cols-12 md:p-8">
          {course.featuredImage?.url ? (
            <div className="md:col-span-5">
              <img
                src={course.featuredImage.url}
                alt={course.featuredImage.altVi || loc.title}
                data-focal-img="true"
                data-focal-key={extractMediaKey(course.featuredImage.url)}
                style={{ objectPosition: getObjectPosition(course.featuredImage, { x: 50, y: 20 }) }}
                className="aspect-[16/10] w-full rounded-xl object-cover shadow-sm"
              />
            </div>
          ) : null}

          <div className={`space-y-3 ${course.featuredImage?.url ? 'md:col-span-7' : 'md:col-span-12'}`}>
            <h2 className="font-heading text-xl font-bold text-vioba-purple">
              {isEn ? 'Course Overview' : 'Thông tin khóa học'}
            </h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                <div>
                  <dt className="font-bold text-vioba-muted">{isEn ? 'Schedule' : 'Khai giảng'}</dt>
                  <dd className="font-semibold text-vioba-ink">
                    {course.isComingSoon
                      ? isEn
                        ? 'Coming soon'
                        : 'Sắp ra mắt'
                      : formatDate(course.startDate, locale)}
                  </dd>
                </div>
              </div>

              {course.instructor ? (
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                  <div>
                    <dt className="font-bold text-vioba-muted">{isEn ? 'Instructor' : 'Giảng viên'}</dt>
                    <dd className="font-semibold text-vioba-ink">{course.instructor}</dd>
                  </div>
                </div>
              ) : null}

              {course.duration ? (
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                  <div>
                    <dt className="font-bold text-vioba-muted">{isEn ? 'Duration' : 'Thời lượng'}</dt>
                    <dd className="font-semibold text-vioba-ink">{course.duration}</dd>
                  </div>
                </div>
              ) : null}

              {course.format ? (
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                  <div>
                    <dt className="font-bold text-vioba-muted">{isEn ? 'Format' : 'Hình thức'}</dt>
                    <dd className="font-semibold text-vioba-ink">
                      {course.format === 'offline'
                        ? isEn
                          ? 'In-person'
                          : 'Trực tiếp'
                        : course.format === 'online'
                          ? isEn
                            ? 'Online'
                            : 'Trực tuyến'
                          : 'Hybrid'}
                    </dd>
                  </div>
                </div>
              ) : null}

              {course.fee ? (
                <div className="flex items-start gap-2 sm:col-span-2">
                  <Tag className="mt-0.5 h-4 w-4 shrink-0 text-vioba-coral-dark" />
                  <div>
                    <dt className="font-bold text-vioba-muted">{isEn ? 'Tuition' : 'Học phí'}</dt>
                    <dd className="font-semibold text-vioba-ink">{course.fee}</dd>
                  </div>
                </div>
              ) : null}
            </dl>

            <div className="pt-3">
              {course.registrationUrl ? (
                <a
                  href={course.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-5 py-3 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
                >
                  {isEn ? 'Register via Official Form' : 'Đăng ký khóa học ngay'}
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <a
                  href="#dang-ky-khoa-hoc"
                  className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-5 py-3 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
                >
                  {isEn ? 'Register interest below' : 'Đăng ký tư vấn bên dưới'}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Rich Body, Syllabus & Requirements */}
        <div className="space-y-8 rounded-2xl border border-[#ebdfd2] bg-white p-6 shadow-2xs sm:p-10">
          {loc.html ? <BlockRenderer html={loc.html} /> : null}

          {course.syllabusHtml ? (
            <div className="border-t border-[#efe4d6] pt-6">
              <h2 className="font-heading text-2xl font-bold text-vioba-purple">
                {isEn ? 'Course Curriculum' : 'Nội dung khóa học'}
              </h2>
              <BlockRenderer html={course.syllabusHtml} className="mt-4" />
            </div>
          ) : null}

          {course.requirementsHtml ? (
            <div className="border-t border-[#efe4d6] pt-6">
              <h2 className="font-heading text-2xl font-bold text-vioba-purple">
                {isEn ? 'Prerequisites' : 'Yêu cầu tham gia'}
              </h2>
              <BlockRenderer html={course.requirementsHtml} className="mt-4" />
            </div>
          ) : null}
        </div>

        <CourseRegistrationForm
          courses={courses}
          locale={locale}
          contactEmail={settings.contactEmail}
          defaultCourseSlug={course.slug}
        />
      </section>
    </>
  );
}

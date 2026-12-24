import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Info,
  MapPin,
  Tag,
  User,
} from 'lucide-react';
import { getPublishedCourses } from '@/lib/content';
import {
  CURRICULUM_PRIORITY_SLUGS,
  decodeCourseTitle,
  getCourseLifecycle,
  normalizeViobaBrand,
  shouldShowInstructor,
} from '@/lib/courses';
import { formatDate, type Locale } from '@/lib/i18n';
import { extractMediaKey, getObjectPosition } from '@/lib/media';
import { buildBreadcrumbJsonLd, buildCourseJsonLd } from '@/lib/seo';
import { BlockRenderer } from '@/components/public/BlockRenderer';
import { CourseCard } from '@/components/public/Cards';
import { JsonLd } from '@/components/public/JsonLd';
import { PageHero } from '@/components/public/PageHero';
import type { CourseDoc } from '@/types/cms';

export function CoursesListView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const courses = getPublishedCourses();
  const contactHref = isEn ? '/en/contact' : '/lien-he';

  const completedCourses = courses
    .filter((course) => getCourseLifecycle(course) === 'completed')
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));

  const curriculumCourses = courses
    .filter((course) => getCourseLifecycle(course) === 'curriculum')
    .sort((a, b) => {
      const idxA = CURRICULUM_PRIORITY_SLUGS.indexOf(a.slug);
      const idxB = CURRICULUM_PRIORITY_SLUGS.indexOf(b.slug);
      const rankA = idxA === -1 ? Number.MAX_SAFE_INTEGER : idxA;
      const rankB = idxB === -1 ? Number.MAX_SAFE_INTEGER : idxB;
      return rankA - rankB;
    });

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'Training & Capacity Building' : 'Đào tạo & Nâng cao năng lực'}
        title={isEn ? 'VIOBA Training Programs' : 'Năng lực đào tạo của VIOBA'}
        description={
          isEn
            ? 'A portfolio of past courses delivered with leading experts alongside tailored training modules available for organizations, businesses, and communities.'
            : 'Tổng hợp các khóa học đã triển khai cùng đội ngũ chuyên gia và các chuyên đề sẵn sàng thiết kế theo nhu cầu của tổ chức, doanh nghiệp và cộng đồng.'
        }
        breadcrumbs={[{ label: isEn ? 'Courses' : 'Khóa học' }]}
      />

      <section className="mx-auto max-w-6xl space-y-12 px-5 py-14 sm:px-8">
        {/* Transparent Status Notice Banner */}
        <div className="flex flex-col gap-4 rounded-2xl border border-[#dac6e7] bg-vioba-lavender/45 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-vioba-purple" />
            <div className="space-y-1">
              <p className="font-heading text-base font-bold text-vioba-purple">
                {isEn
                  ? 'No individual classes are currently open for enrollment'
                  : 'Hiện tại VIOBA chưa mở lớp tuyển sinh cá nhân mới'}
              </p>
              <p className="text-sm leading-relaxed text-vioba-ink/85">
                {isEn
                  ? 'Below is our portfolio of completed programs and on-demand training topics. Organizations and partners interested in co-organizing a tailored workshop are warmly invited to get in touch.'
                  : 'Dưới đây là hồ sơ các khóa học VIOBA đã triển khai và các chuyên đề sẵn sàng tổ chức theo yêu cầu. Quý tổ chức, doanh nghiệp và cộng đồng có nhu cầu phối hợp đào tạo vui lòng liên hệ trực tiếp với VIOBA.'}
              </p>
            </div>
          </div>
          <Link
            href={contactHref}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
          >
            {isEn ? 'Contact for training' : 'Liên hệ hợp tác đào tạo'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Past Courses Delivered */}
        {completedCourses.length > 0 ? (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
                {isEn ? 'Delivered Programs' : 'Hồ sơ triển khai'}
              </p>
              <h2 className="mt-1.5 font-heading text-2xl font-bold text-vioba-purple sm:text-3xl">
                {isEn ? 'Past Courses Delivered' : 'Các khóa học đã tổ chức'}
              </h2>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {completedCourses.map((course) => (
                <CourseCard key={course.id} course={course} locale={locale} variant="sand" />
              ))}
            </div>
          </div>
        ) : null}

        {/* On-Demand Training Topics */}
        {curriculumCourses.length > 0 ? (
          <div className="space-y-6 border-t border-[#ebdfd2] pt-12">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
                {isEn ? 'Tailored Curriculum' : 'Khung chương trình mẫu'}
              </p>
              <h2 className="mt-1.5 font-heading text-2xl font-bold text-vioba-purple sm:text-3xl">
                {isEn ? 'On-Demand Training Topics' : 'Chuyên đề đào tạo theo nhu cầu'}
              </h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-vioba-muted sm:text-base">
                {isEn
                  ? 'Modular workshops that VIOBA can adapt and deliver for corporate CSR/ESG initiatives, local communities, and older-adult clubs.'
                  : 'Các chuyên đề thực tiễn có thể điều chỉnh linh hoạt để triển khai cho chương trình CSR/ESG doanh nghiệp, địa phương hoặc câu lạc bộ người cao tuổi.'}
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {curriculumCourses.map((course) => (
                <CourseCard key={course.id} course={course} locale={locale} variant="lavender" />
              ))}
            </div>
          </div>
        ) : null}

        {/* Custom Training / Partnership CTA (replaces public enrollment form) */}
        <div className="rounded-2xl bg-vioba-purple p-7 text-white shadow-md sm:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-sun">
                {isEn ? 'Co-Design & Partnerships' : 'Hợp tác & Thiết kế riêng'}
              </p>
              <h2 className="font-heading text-2xl font-bold sm:text-3xl">
                {isEn
                  ? 'Commission a Custom Training Program'
                  : 'Đặt hàng chương trình đào tạo cho đơn vị của bạn'}
              </h2>
              <p className="text-sm leading-relaxed text-white/90 sm:text-base">
                {isEn
                  ? 'VIOBA works with experts in brain health, digital safety, AI literacy, and active ageing to co-design workshops tailored to your audience and impact goals.'
                  : 'VIOBA đồng hành cùng các chuyên gia về sức khỏe não bộ, an toàn số, ứng dụng AI và già hóa chủ động để thiết kế khóa tập huấn phù hợp với mục tiêu của doanh nghiệp, tổ chức và cộng đồng.'}
              </p>
            </div>

            <Link
              href={contactHref}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-vioba-coral px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-vioba-coral-dark sm:text-base"
            >
              {isEn ? 'Contact VIOBA' : 'Liên hệ tư vấn'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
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
  const loc = isEn && course.en.enabled ? course.en : course.vi;
  const cleanTitle = decodeCourseTitle(loc.title);
  const lifecycle = getCourseLifecycle(course);
  const listHref = isEn ? '/en/courses' : '/khoa-hoc';
  const contactHref = isEn ? '/en/contact' : '/lien-he';
  const slug = isEn ? course.enSlug || course.slug : course.slug;
  const pageUrl = `https://vioba.org${listHref}/${slug}`;

  const heroEyebrow =
    lifecycle === 'curriculum'
      ? isEn
        ? 'On-Demand Training Topic'
        : 'Chuyên đề đào tạo theo nhu cầu'
      : lifecycle === 'active'
        ? `${isEn ? 'Start Date' : 'Khai giảng'}: ${formatDate(course.startDate, locale)}`
        : `${isEn ? 'Completed' : 'Đã tổ chức'} • ${formatDate(course.startDate, locale)}`;

  const scheduleLabel =
    lifecycle === 'curriculum'
      ? isEn
        ? 'Availability'
        : 'Triển khai'
      : lifecycle === 'active'
        ? isEn
          ? 'Schedule'
          : 'Khai giảng'
        : isEn
          ? 'Delivered on'
          : 'Thời gian đã tổ chức';

  const scheduleValue =
    lifecycle === 'curriculum'
      ? isEn
        ? 'Available on request'
        : 'Tổ chức theo đặt hàng'
      : formatDate(course.startDate, locale);

  return (
    <>
      <JsonLd data={buildCourseJsonLd(course, locale, pageUrl)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: isEn ? 'Home' : 'Trang chủ', path: isEn ? '/en' : '/' },
          { name: isEn ? 'Courses' : 'Khóa học', path: listHref },
          { name: cleanTitle, path: `${listHref}/${slug}` },
        ])}
      />

      <PageHero
        locale={locale}
        eyebrow={heroEyebrow}
        title={cleanTitle}
        description={normalizeViobaBrand(loc.excerpt)}
        breadcrumbs={[
          { label: isEn ? 'Courses' : 'Khóa học', href: listHref },
          { label: cleanTitle },
        ]}
      />

      <section className="mx-auto max-w-6xl space-y-10 px-5 py-12 sm:px-8">
        <Link
          href={listHref}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-vioba-purple hover:text-vioba-coral-dark"
        >
          <ArrowLeft className="h-4 w-4" />
          {isEn ? 'Back to training programs' : 'Quay lại danh sách chương trình đào tạo'}
        </Link>

        {/* Key Details Summary Card */}
        <div className="grid gap-8 rounded-2xl border border-[#e3d5ea] bg-vioba-sand/65 p-6 md:grid-cols-12 md:p-8">
          {course.featuredImage?.url ? (
            <div className="md:col-span-5">
              <img
                src={course.featuredImage.url}
                alt={(isEn && course.featuredImage.altEn) || course.featuredImage.altVi || cleanTitle}
                data-focal-img="true"
                data-focal-key={extractMediaKey(course.featuredImage.url)}
                style={{ objectPosition: getObjectPosition(course.featuredImage, { x: 50, y: 20 }) }}
                className="aspect-[16/10] w-full rounded-xl object-cover shadow-sm"
              />
            </div>
          ) : null}

          <div
            className={`space-y-3 ${course.featuredImage?.url ? 'md:col-span-7' : 'md:col-span-12'}`}
          >
            <h2 className="font-heading text-xl font-bold text-vioba-purple">
              {isEn ? 'Program Overview' : 'Thông tin chương trình'}
            </h2>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                <div>
                  <dt className="font-bold text-vioba-muted">{scheduleLabel}</dt>
                  <dd className="font-semibold text-vioba-ink">{scheduleValue}</dd>
                </div>
              </div>

              {shouldShowInstructor(course.instructor) ? (
                <div className="flex items-start gap-2">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                  <div>
                    <dt className="font-bold text-vioba-muted">
                      {isEn ? 'Instructor' : 'Giảng viên'}
                    </dt>
                    <dd className="font-semibold text-vioba-ink">{course.instructor}</dd>
                  </div>
                </div>
              ) : null}

              {course.duration ? (
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                  <div>
                    <dt className="font-bold text-vioba-muted">
                      {isEn ? 'Duration' : 'Thời lượng'}
                    </dt>
                    <dd className="font-semibold text-vioba-ink">{course.duration}</dd>
                  </div>
                </div>
              ) : null}

              {course.format ? (
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                  <div>
                    <dt className="font-bold text-vioba-muted">
                      {isEn ? 'Format' : 'Hình thức'}
                    </dt>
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
                    <dt className="font-bold text-vioba-muted">
                      {isEn ? 'Reference tuition' : 'Học phí tham khảo'}
                    </dt>
                    <dd className="font-semibold text-vioba-ink">{course.fee}</dd>
                  </div>
                </div>
              ) : null}
            </dl>

            <div className="space-y-3 pt-3">
              <p className="inline-flex items-center gap-2 rounded-lg bg-white/80 px-3 py-1.5 text-xs font-semibold text-vioba-muted ring-1 ring-[#e3d5ea]">
                <Info className="h-3.5 w-3.5 shrink-0 text-vioba-purple" />
                {isEn
                  ? 'Individual enrollment is currently closed.'
                  : 'Khóa học này hiện không mở đăng ký cá nhân.'}
              </p>
              <div>
                <Link
                  href={contactHref}
                  className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-5 py-3 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
                >
                  {isEn
                    ? 'Inquire about commissioning this program'
                    : 'Liên hệ tổ chức khóa học này cho đơn vị'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Rich Body, Syllabus & Requirements */}
        <div className="space-y-8 rounded-2xl border border-[#ebdfd2] bg-white p-6 shadow-2xs sm:p-10">
          {loc.html ? <BlockRenderer html={loc.html} locale={locale} /> : null}

          {course.syllabusHtml ? (
            <div className="border-t border-[#efe4d6] pt-6">
              <h2 className="font-heading text-2xl font-bold text-vioba-purple">
                {isEn ? 'Course Curriculum' : 'Nội dung chương trình'}
              </h2>
              <BlockRenderer html={course.syllabusHtml} locale={locale} className="mt-4" />
            </div>
          ) : null}

          {course.requirementsHtml ? (
            <div className="border-t border-[#efe4d6] pt-6">
              <h2 className="font-heading text-2xl font-bold text-vioba-purple">
                {isEn ? 'Prerequisites' : 'Yêu cầu tham gia'}
              </h2>
              <BlockRenderer html={course.requirementsHtml} locale={locale} className="mt-4" />
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}

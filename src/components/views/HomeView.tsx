import Link from 'next/link';
import { ArrowRight, BookOpen, Briefcase, GraduationCap, Handshake, Library, Sparkles, Target, Users } from 'lucide-react';
import {
  getPageBySlug,
  getPublishedCourses,
  getPublishedPartners,
  getPublishedPosts,
  getPublishedResources,
} from '@/lib/content';
import type { Locale } from '@/lib/i18n';
import { CourseCard, PartnerStrip, PostCard, ResourceCard } from '@/components/public/Cards';

function extractImagesFromHtml(html: string | undefined): string[] {
  if (!html) return [];
  return Array.from(html.matchAll(/<img[^>]+src="([^"]+)"/gi)).map((m) => m[1]);
}

export function HomeView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const homePage = getPageBySlug('trang-chu');
  const aboutPage = getPageBySlug('ve-chung-toi');
  const courses = getPublishedCourses().slice(0, 3);
  const posts = getPublishedPosts().slice(0, 6);
  const resources = getPublishedResources().slice(0, 3);
  const partners = getPublishedPartners();

  const homeImages = extractImagesFromHtml(homePage?.vi.html);
  const aboutImages = extractImagesFromHtml(aboutPage?.vi.html);

  const heroImage =
    homeImages[0] ||
    posts[0]?.featuredImage?.url ||
    '';
  const missionImage =
    aboutImages[0] ||
    homeImages[1] ||
    homeImages[2] ||
    '';

  const services = isEn
    ? [
        {
          icon: Target,
          title: 'Ageing Market Research & Consulting',
          desc: 'In-depth research, policy analysis, and product/service advisory tailored to Vietnam’s ageing population and silver economy.',
        },
        {
          icon: Handshake,
          title: 'Innovative CSR & ESG Solutions',
          desc: 'Co-design impactful corporate social responsibility and ESG programs that uplift older adults and inter-generational communities.',
        },
        {
          icon: Sparkles,
          title: 'Silver-Age Entrepreneurship Incubation',
          desc: 'Mentorship, digital readiness, and community incubation helping older adults stay active, independent, and economically engaged.',
        },
      ]
    : [
        {
          icon: Target,
          title: 'Nghiên cứu & Tư vấn thị trường',
          desc: 'Nghiên cứu chuyên sâu, phân tích chính sách và tư vấn phát triển sản phẩm, dịch vụ phù hợp với xã hội già hóa và kinh tế bạc.',
        },
        {
          icon: Handshake,
          title: 'Giải pháp CSR & ESG sáng tạo',
          desc: 'Thiết kế và đồng hành triển khai các chương trình trách nhiệm xã hội (CSR/ESG) tạo tác động bền vững cho người cao tuổi và cộng đồng.',
        },
        {
          icon: Sparkles,
          title: 'Ươm tạo khởi nghiệp Tuổi vàng',
          desc: 'Đào tạo, cố vấn và kết nối nguồn lực giúp người cao tuổi phát huy kinh nghiệm, tự chủ tài chính và sống tích cực.',
        },
      ];

  return (
    <>
      {/* 1. Hero Section with High-Contrast Dark Scrim */}
      <section className="relative overflow-hidden bg-[#35154a] text-white">
        {heroImage ? (
          <img
            src={heroImage}
            alt={isEn ? 'Older adults in Vietnam' : 'Người cao tuổi Việt Nam'}
            className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-[#2c113d]/95 via-[#431b5d]/80 to-[#2c113d]/55" />

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-28 sm:px-8 md:pt-24 md:pb-36">
          <span className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-vioba-sun">
            {isEn ? 'Vietnam Organisation for Better Ageing' : 'Doanh nghiệp Xã hội VIOBA'}
          </span>
          <h1 className="mt-4 max-w-3xl font-heading text-3xl font-bold leading-tight sm:text-5xl">
            {isEn
              ? 'Creative Solutions for an Ageing Society'
              : 'Giải pháp sáng tạo cho xã hội già hóa'}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90">
            {isEn
              ? 'Building an active, dignified, and inclusive ecosystem for older adults across Vietnam through lifelong learning, research, and social innovation.'
              : 'Kiến tạo hệ sinh thái già hóa chủ động, nhân văn và bao trùm tại Việt Nam thông qua học tập suốt đời, nghiên cứu và đổi mới sáng tạo xã hội.'}
          </p>

          <div className="mt-8 flex flex-wrap gap-3.5">
            <Link
              href={isEn ? '/en/about' : '/ve-chung-toi'}
              className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-6 py-3.5 text-base font-bold text-white shadow-md transition hover:bg-vioba-coral-dark"
            >
              {isEn ? 'Learn about VIOBA' : 'Tìm hiểu về VIOBA'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={isEn ? '/en/courses' : '/khoa-hoc'}
              className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-base font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              {isEn ? 'Explore courses' : 'Khám phá khóa học'}
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Overlapping 3-Card Quick Strip */}
      <section className="relative z-10 mx-auto -mt-16 max-w-6xl px-5 sm:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <Link
            href={isEn ? '/en/courses' : '/khoa-hoc'}
            className="group flex flex-col justify-between rounded-2xl border border-[#e9dac7] bg-vioba-sand p-6 shadow-md transition hover:-translate-y-1"
          >
            <div>
              <GraduationCap className="h-8 w-8 text-vioba-purple" />
              <h2 className="mt-3 font-heading text-xl font-bold text-vioba-purple">
                {isEn ? 'Latest Courses' : 'Khóa học mới nhất'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-vioba-ink/85">
                {isEn
                  ? 'Practical courses on brain health, AI literacy, digital safety, and smartphone photography.'
                  : 'Các khóa học thực tiễn về sức khỏe não bộ, ứng dụng AI, an toàn số và kỹ năng sống.'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-vioba-coral-dark group-hover:underline">
              {isEn ? 'View courses' : 'Xem các khóa học'}
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href={isEn ? '/en/services' : '/dich-vu'}
            className="group flex flex-col justify-between rounded-2xl border border-[#dac6e7] bg-vioba-lavender p-6 shadow-md transition hover:-translate-y-1"
          >
            <div>
              <Briefcase className="h-8 w-8 text-vioba-purple" />
              <h2 className="mt-3 font-heading text-xl font-bold text-vioba-purple">
                {isEn ? 'Consulting Services' : 'Dịch vụ tư vấn'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-vioba-ink/85">
                {isEn
                  ? 'Market research, CSR/ESG partnerships, and age-friendly program design.'
                  : 'Nghiên cứu thị trường, giải pháp CSR/ESG và thiết kế chương trình thân thiện với người cao tuổi.'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-vioba-purple group-hover:underline">
              {isEn ? 'Explore services' : 'Xem dịch vụ tư vấn'}
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href={isEn ? '/en/contact' : '/lien-he'}
            className="group flex flex-col justify-between rounded-2xl bg-vioba-purple p-6 text-white shadow-md transition hover:-translate-y-1"
          >
            <div>
              <Users className="h-8 w-8 text-vioba-sun" />
              <h2 className="mt-3 font-heading text-xl font-bold">
                {isEn ? 'Partnership Opportunities' : 'Cơ hội hợp tác'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-white/90">
                {isEn
                  ? 'Partner with VIOBA to co-create community impact for older adults in Vietnam.'
                  : 'Đồng hành cùng VIOBA kiến tạo các sáng kiến cộng đồng bền vững cho người cao tuổi.'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-vioba-sun group-hover:underline">
              {isEn ? 'Partner with us' : 'Cùng hợp tác'}
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* 3. Mission & Vision Split */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-20">
        <div className="grid items-center gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            {missionImage ? (
              <div className="overflow-hidden rounded-2xl border-4 border-vioba-sand shadow-lg">
                <img
                  src={missionImage}
                  alt={isEn ? 'VIOBA Leadership & Mission' : 'Tầm nhìn và Sứ mệnh VIOBA'}
                  className="aspect-[4/3] w-full object-cover object-top"
                  loading="lazy"
                />
              </div>
            ) : null}
          </div>

          <div className="md:col-span-7">
            <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
              {isEn ? 'Mission Statement' : 'Tuyên bố sứ mệnh'}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-vioba-purple sm:text-4xl">
              {isEn ? 'VIOBA Vision & Mission' : 'Tầm nhìn & Sứ mệnh VIOBA'}
            </h2>
            <div className="mt-5 space-y-4 text-base leading-relaxed text-vioba-ink/90 sm:text-lg">
              <p>
                <strong className="text-vioba-purple">
                  {isEn ? 'Vision: ' : 'Tầm nhìn: '}
                </strong>
                {isEn
                  ? 'A Vietnam where every older person lives with dignity, purpose, social connection, and lifelong opportunities.'
                  : 'Hướng tới một xã hội Việt Nam nơi mọi người cao tuổi đều được sống khỏe mạnh, độc lập, được tôn trọng và tiếp tục đóng góp giá trị.'}
              </p>
              <p>
                <strong className="text-vioba-purple">
                  {isEn ? 'Mission: ' : 'Sứ mệnh: '}
                </strong>
                {isEn
                  ? 'Founded in 2025 building on HelpAge International’s legacy in Vietnam, VIOBA pioneers innovative education, care models, and policy advocacy for an ageing population.'
                  : 'Kế thừa nền tảng quốc tế từ HelpAge International tại Việt Nam, VIOBA tiên phong thúc đẩy giáo dục suốt đời, mô hình chăm sóc cộng đồng và đối thoại chính sách cho xã hội già hóa.'}
              </p>
            </div>
            <Link
              href={isEn ? '/en/about' : '/ve-chung-toi'}
              className="mt-6 inline-flex items-center gap-2 font-bold text-vioba-purple hover:text-vioba-coral-dark hover:underline"
            >
              {isEn ? 'Read our story' : 'Đọc thêm về hành trình của VIOBA'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Services Band (#753999) */}
      <section className="bg-vioba-purple py-16 text-white md:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-sun">
                {isEn ? 'Consulting & Services' : 'Tư vấn và Dịch vụ'}
              </p>
              <h2 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">
                {isEn ? 'Sustainable Solutions' : 'Các giải pháp bền vững'}
              </h2>
            </div>
            <Link
              href={isEn ? '/en/services' : '/dich-vu'}
              className="inline-flex items-center gap-2 text-sm font-bold text-vioba-sun hover:underline"
            >
              {isEn ? 'See all services' : 'Xem chi tiết dịch vụ'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {services.map((svc) => {
              const Icon = svc.icon;
              return (
                <div
                  key={svc.title}
                  className="flex flex-col rounded-2xl bg-vioba-sand p-6 text-vioba-ink shadow-md"
                >
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-vioba-purple text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 font-heading text-xl font-bold text-vioba-purple">
                    {svc.title}
                  </h3>
                  <p className="mt-2.5 flex-1 text-base leading-relaxed text-vioba-ink/85">
                    {svc.desc}
                  </p>
                  <Link
                    href={isEn ? '/en/services' : '/dich-vu'}
                    className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-vioba-coral px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
                  >
                    {isEn ? 'Learn more' : 'Tìm hiểu thêm'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Lifelong Learning Courses */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
              {isEn ? 'Lifelong Learning' : 'Học tập suốt đời'}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-vioba-purple sm:text-4xl">
              {isEn ? 'Our Courses' : 'Các khóa học của chúng tôi'}
            </h2>
          </div>
          <Link
            href={isEn ? '/en/courses' : '/khoa-hoc'}
            className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-5 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
          >
            {isEn ? 'View all courses' : 'Xem thêm các khóa học khác'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} locale={locale} />
          ))}
        </div>
      </section>

      {/* 6. Latest Posts & Events */}
      <section className="bg-vioba-sand/55 py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
                {isEn ? 'Latest Posts & Events' : 'Bài viết & Sự kiện mới nhất'}
              </p>
              <h2 className="mt-2 font-heading text-3xl font-bold text-vioba-purple sm:text-4xl">
                {isEn ? 'Ageing & Related Issues' : 'Già hóa và những vấn đề liên quan'}
              </h2>
            </div>
            <Link
              href={isEn ? '/en/articles' : '/bai-viet'}
              className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-5 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
            >
              <BookOpen className="h-4 w-4" />
              {isEn ? 'Read all articles' : 'Đọc thêm bài viết'}
            </Link>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} locale={locale} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Library Resources Highlight */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
              {isEn ? 'Knowledge Hub' : 'Thư viện tài liệu'}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-vioba-purple sm:text-4xl">
              {isEn ? 'Publications, Guides & Policies' : 'Ấn phẩm, Tài liệu & Chính sách'}
            </h2>
          </div>
          <Link
            href={isEn ? '/en/library' : '/thu-vien'}
            className="inline-flex items-center gap-2 rounded-xl border border-vioba-purple px-5 py-2.5 text-sm font-bold text-vioba-purple transition hover:bg-vioba-lavender/60"
          >
            <Library className="h-4 w-4" />
            {isEn ? 'Open full library' : 'Mở thư viện tài liệu'}
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {resources.map((resource) => (
            <ResourceCard key={resource.id} resource={resource} locale={locale} />
          ))}
        </div>
      </section>

      {/* 8. Partners Strip */}
      <PartnerStrip partners={partners} locale={locale} />
    </>
  );
}

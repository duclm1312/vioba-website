import Link from 'next/link';
import { ArrowRight, BookOpen, Briefcase, GraduationCap, Handshake, Library, Sparkles, Target, Users } from 'lucide-react';
import {
  getPageBySlug,
  getPublishedCourses,
  getPublishedPartners,
  getPublishedPosts,
  getPublishedResources,
} from '@/lib/content';
import { getCourseLifecycle } from '@/lib/courses';
import type { Locale } from '@/lib/i18n';
import { extractMediaKey, getObjectPosition } from '@/lib/media';
import type { HeroSlideConfig, MediaRef } from '@/types/cms';
import { CourseCard, PartnerStrip, PostCard, ResourceCard } from '@/components/public/Cards';
import { HeroSlider, type HeroSlide } from '@/components/public/HeroSlider';

function extractImagesFromHtml(html: string | undefined): string[] {
  if (!html) return [];
  return Array.from(html.matchAll(/<img[^>]+src="([^"]+)"/gi)).map((m) => m[1]);
}

function pickHeroMedia(
  preferredRefs: Array<MediaRef | undefined>,
  fallbackPool: Array<MediaRef | undefined>,
  usedUrls: Set<string>,
): MediaRef | undefined {
  for (const ref of [...preferredRefs, ...fallbackPool]) {
    if (ref?.url && !usedUrls.has(ref.url)) {
      usedUrls.add(ref.url);
      return ref;
    }
  }
  return undefined;
}

export function HomeView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const homePage = getPageBySlug('trang-chu');
  const aboutPage = getPageBySlug('ve-chung-toi');
  const allCourses = getPublishedCourses();
  const allPosts = getPublishedPosts();
  const completedCourses = allCourses
    .filter((c) => getCourseLifecycle(c) === 'completed')
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  const courses = (completedCourses.length > 0 ? completedCourses : allCourses).slice(0, 3);
  const posts = allPosts.slice(0, 6);
  const resources = getPublishedResources().slice(0, 3);
  const partners = getPublishedPartners();

  const homeImages = extractImagesFromHtml(homePage?.vi.html);
  const aboutImages = extractImagesFromHtml(aboutPage?.vi.html);

  const postBySlug = new Map(allPosts.map((p) => [p.slug, p]));

  const fullResFallbackPool: MediaRef[] = [
    ...allPosts.map((p) => p.featuredImage),
    ...allCourses.map((c) => c.featuredImage),
    ...homeImages.map((url) => ({ url, altVi: '' })),
  ].filter((ref): ref is MediaRef => Boolean(ref?.url && !ref.url.includes('-900x600')));

  const usedHeroUrls = new Set<string>();
  const slide1Media = pickHeroMedia(
    [
      postBySlug.get(
        'ngay-quoc-te-nguoi-cao-tuoi-2026-ky-nguyen-truong-tho-thiet-ke-lai-he-thong-cho-cuoc-song-dai-lau',
      )?.featuredImage,
    ],
    fullResFallbackPool,
    usedHeroUrls,
  );
  const slide2Media: MediaRef = {
    url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fhero%2Flifelong-learning-reading.webp?alt=media&token=0be4e197-b0a1-4258-b0e8-3815a04658b5',
    altVi: 'Người cao tuổi cùng gia đình đọc sách và học tập suốt đời',
    altEn: 'Older adult reading a book with family members in lifelong learning',
    focalPoint: { x: 50, y: 28 },
  };
  usedHeroUrls.add(slide2Media.url);
  const slide3Media = pickHeroMedia(
    [
      postBySlug.get(
        'nghien-cuu-tu-dai-hoc-yale-gia-hoa-khong-dong-nghia-voi-suy-giam-nhieu-nguoi-cao-tuoi-co-the-cai-thien-suc-khoe-theo-thoi-gian',
      )?.featuredImage,
    ],
    fullResFallbackPool,
    usedHeroUrls,
  );
  const slide4Media = pickHeroMedia(
    [postBySlug.get('lam-the-nao-de-thich-ung-voi-mot-xa-hoi-gia-hoa')?.featuredImage],
    fullResFallbackPool,
    usedHeroUrls,
  );

  const cmsHeroSlidesRaw = homePage?.sections?.heroSlides;
  const cmsHeroSlides: HeroSlide[] = Array.isArray(cmsHeroSlidesRaw)
    ? (cmsHeroSlidesRaw as HeroSlideConfig[])
        .filter((s) => Boolean(s?.image?.url))
        .map((s) => ({
          image: s.image.url,
          focalPoint: s.image.focalPoint,
          alt: (isEn ? s.image.altEn : s.image.altVi) || s.image.altVi || s.titleVi,
          eyebrow: (isEn ? s.eyebrowEn : s.eyebrowVi) || undefined,
          title: (isEn ? s.titleEn : s.titleVi) || s.titleVi,
          description: (isEn ? s.descriptionEn : s.descriptionVi) || s.descriptionVi,
          primaryCta: {
            label:
              (isEn ? s.primaryCtaLabelEn : s.primaryCtaLabelVi) ||
              (isEn ? 'Learn more' : 'Tìm hiểu thêm'),
            href:
              (isEn ? s.primaryCtaHrefEn : s.primaryCtaHrefVi) ||
              (isEn ? '/en/about' : '/ve-chung-toi'),
          },
          secondaryCta:
            (isEn ? s.secondaryCtaLabelEn && s.secondaryCtaHrefEn : s.secondaryCtaLabelVi && s.secondaryCtaHrefVi)
              ? {
                  label: (isEn ? s.secondaryCtaLabelEn : s.secondaryCtaLabelVi) || '',
                  href: (isEn ? s.secondaryCtaHrefEn : s.secondaryCtaHrefVi) || '',
                }
              : undefined,
        }))
    : [];

  const defaultHeroSlides: HeroSlide[] = (
    isEn
      ? [
          {
            image: slide1Media?.url || '',
            focalPoint: slide1Media?.focalPoint,
            alt: 'Older adults learning and connecting at a VIOBA community session',
            eyebrow: 'Vietnam Organisation for Better Ageing',
            title: 'Creative Solutions for an Ageing Society',
            description:
              'Building an active, dignified, and inclusive ecosystem for older adults across Vietnam through lifelong learning, research, and social innovation.',
            primaryCta: { label: 'Learn about VIOBA', href: '/en/about' },
            secondaryCta: { label: 'Sustainable solutions', href: '/en/services' },
          },
          {
            image: slide3Media?.url || '',
            focalPoint: slide3Media?.focalPoint,
            alt: 'Older adults collaborating in a community program in Vietnam',
            eyebrow: 'Consulting & Impact',
            title: 'Research, Advisory & CSR/ESG Solutions',
            description:
              'Evidence-based market research, policy advisory, and tailored CSR/ESG programs helping partners design age-friendly products and services.',
            primaryCta: { label: 'View services', href: '/en/services' },
          },
          {
            image: slide4Media?.url || '',
            focalPoint: slide4Media?.focalPoint,
            alt: 'Intergenerational community gathering supported by VIOBA',
            eyebrow: 'Community & Partnerships',
            title: 'Building Age-Friendly Communities Together',
            description:
              'Partnering with organizations, businesses, and local communities to champion active ageing and lasting social impact across Vietnam.',
            primaryCta: { label: 'Partner with us', href: '/en/contact' },
          },
          {
            image: slide2Media.url,
            focalPoint: slide2Media.focalPoint,
            alt: slide2Media.altEn || 'Older adult reading a book with family members in lifelong learning',
            eyebrow: 'Lifelong Learning',
            title: 'Lifelong Learning for an Active Silver Age',
            description:
              'Practical, age-friendly courses in brain health, digital safety, AI literacy, and everyday life skills that keep older adults confident and connected.',
            primaryCta: { label: 'Explore courses', href: '/en/courses' },
          },
        ]
      : [
          {
            image: slide1Media?.url || '',
            focalPoint: slide1Media?.focalPoint,
            alt: 'Người cao tuổi học tập và kết nối trong hoạt động cộng đồng của VIOBA',
            eyebrow: 'Doanh nghiệp Xã hội VIOBA',
            title: 'Giải pháp sáng tạo cho xã hội già hóa',
            description:
              'Kiến tạo hệ sinh thái già hóa chủ động, nhân văn và bao trùm tại Việt Nam thông qua học tập suốt đời, nghiên cứu và đổi mới sáng tạo xã hội.',
            primaryCta: { label: 'Tìm hiểu về VIOBA', href: '/ve-chung-toi' },
            secondaryCta: { label: 'Các giải pháp bền vững', href: '/dich-vu' },
          },
          {
            image: slide3Media?.url || '',
            focalPoint: slide3Media?.focalPoint,
            alt: 'Người cao tuổi tham gia hoạt động chia sẻ và phát triển cộng đồng tại Việt Nam',
            eyebrow: 'Nghiên cứu & Tư vấn',
            title: 'Nghiên cứu, Tư vấn & Giải pháp CSR/ESG',
            description:
              'Nghiên cứu thị trường, phân tích chính sách và thiết kế các chương trình CSR/ESG tạo tác động bền vững cho người cao tuổi và doanh nghiệp.',
            primaryCta: { label: 'Xem dịch vụ tư vấn', href: '/dich-vu' },
          },
          {
            image: slide4Media?.url || '',
            focalPoint: slide4Media?.focalPoint,
            alt: 'Hoạt động kết nối cộng đồng thân thiện với người cao tuổi cùng VIOBA',
            eyebrow: 'Cộng đồng & Hợp tác',
            title: 'Kiến tạo cộng đồng thân thiện với người cao tuổi',
            description:
              'Đồng hành cùng các tổ chức, doanh nghiệp và địa phương thúc đẩy già hóa chủ động, nâng cao chất lượng sống cho người cao tuổi Việt Nam.',
            primaryCta: { label: 'Cùng hợp tác', href: '/lien-he' },
          },
          {
            image: slide2Media.url,
            focalPoint: slide2Media.focalPoint,
            alt: slide2Media.altVi,
            eyebrow: 'Học tập suốt đời',
            title: 'Học tập suốt đời cho tuổi vàng năng động',
            description:
              'Các khóa học thực tiễn, thân thiện về sức khỏe não bộ, an toàn số, ứng dụng AI và kỹ năng sống giúp người cao tuổi tự tin và gắn kết.',
            primaryCta: { label: 'Khám phá khóa học', href: '/khoa-hoc' },
          },
        ]
  ).filter((slide) => Boolean(slide.image));

  const heroSlides: HeroSlide[] =
    cmsHeroSlides.length > 0 ? cmsHeroSlides : defaultHeroSlides;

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
      {/* 1. Full-Clarity Hero Slider with Blurred Ambient Left Background */}
      <HeroSlider slides={heroSlides} locale={locale} />

      {/* 2. Overlapping 3-Card Quick Strip */}
      <section className="relative z-10 mx-auto -mt-10 max-w-6xl px-5 sm:px-8 md:-mt-12">
        <div className="grid gap-4 md:grid-cols-3">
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

          <Link
            href={isEn ? '/en/courses' : '/khoa-hoc'}
            className="group flex flex-col justify-between rounded-2xl border border-[#e9dac7] bg-vioba-sand p-6 shadow-md transition hover:-translate-y-1"
          >
            <div>
              <GraduationCap className="h-8 w-8 text-vioba-purple" />
              <h2 className="mt-3 font-heading text-xl font-bold text-vioba-purple">
                {isEn ? 'Training Programs' : 'Năng lực đào tạo'}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-vioba-ink/85">
                {isEn
                  ? 'Past courses delivered and tailored modules on brain health, digital safety, and active ageing.'
                  : 'Hồ sơ các khóa học đã triển khai và chuyên đề về sức khỏe não bộ, an toàn số và kỹ năng sống.'}
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-vioba-coral-dark group-hover:underline">
              {isEn ? 'View training portfolio' : 'Xem hồ sơ đào tạo'}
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
                  data-focal-img="true"
                  data-focal-key={extractMediaKey(missionImage)}
                  style={{ objectPosition: getObjectPosition(missionImage, { x: 50, y: 20 }) }}
                  className="aspect-[4/3] w-full object-cover"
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

      {/* 5. Training Portfolio Showcase */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-20">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
              {isEn ? 'Training Portfolio' : 'Năng lực đào tạo'}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-vioba-purple sm:text-4xl">
              {isEn ? 'Featured Training Programs' : 'Các chương trình đào tạo tiêu biểu'}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-vioba-muted sm:text-base">
              {isEn
                ? 'Practical programs delivered by VIOBA and expert partners—available for tailored collaboration with organizations and communities.'
                : 'Những khóa học thực tiễn VIOBA đã triển khai cùng đội ngũ chuyên gia — sẵn sàng thiết kế riêng theo nhu cầu tổ chức và cộng đồng.'}
            </p>
          </div>
          <Link
            href={isEn ? '/en/courses' : '/khoa-hoc'}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-vioba-purple px-5 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
          >
            {isEn ? 'View all programs' : 'Xem toàn bộ hồ sơ đào tạo'}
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

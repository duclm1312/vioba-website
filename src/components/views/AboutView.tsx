import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Compass,
  ExternalLink,
  Globe2,
  HeartHandshake,
  Lightbulb,
  Network,
  Quote,
  Sparkles,
} from 'lucide-react';
import { getPageBySlug, getPublishedPartners, getPublishedPosts } from '@/lib/content';
import type { Locale } from '@/lib/i18n';
import { extractMediaKey, getObjectPosition } from '@/lib/media';
import type { MediaRef } from '@/types/cms';
import { PartnerStrip } from '@/components/public/Cards';
import { PageHero } from '@/components/public/PageHero';

function extractFirstImage(html: string | undefined): string {
  if (!html) return '';
  const match = html.match(/<img[^>]+src="([^"]+)"/i);
  return match?.[1] || '';
}

function pickMedia(
  preferred: MediaRef | undefined,
  fallbacks: Array<MediaRef | undefined>,
): MediaRef | undefined {
  if (preferred?.url) return preferred;
  return fallbacks.find((item) => Boolean(item?.url));
}

export function AboutView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const page = getPageBySlug('ve-chung-toi');
  const partners = getPublishedPartners();
  const posts = getPublishedPosts();
  const postBySlug = new Map(posts.map((p) => [p.slug, p]));
  const postImages = posts
    .map((p) => p.featuredImage)
    .filter((ref): ref is MediaRef => Boolean(ref?.url));

  const heroMedia = pickMedia(
    postBySlug.get('vioba-unidop-2026-goc-nhin')?.featuredImage,
    postImages,
  );
  const missionMedia = pickMedia(
    postBySlug.get('thay-doi-tu-duy-ve-tuoi-tho-10-dinh-kien-sai-lam-ve-gia-hoa-dan-so')
      ?.featuredImage,
    postImages.slice(1),
  );
  const valuesMedia: MediaRef = {
    url: 'https://firebasestorage.googleapis.com/v0/b/vioba-org.firebasestorage.app/o/uploads%2Fabout%2Fcore-values-portrait.webp?alt=media&token=25bcf313-562d-492c-8f9c-a785568b274e',
    altVi: 'Cụ bà mỉm cười rạng rỡ trong không gian gia đình ấm áp',
    altEn: 'Smiling older woman seated warmly at home in Vietnam',
    focalPoint: { x: 52, y: 28 },
  };
  const heritageMedia = pickMedia(
    postBySlug.get('su-kien-ra-mat-doanh-nghiep-xa-hoi-vioba-vi-mot-viet-nam-gia-hoa-chu-dong')
      ?.featuredImage,
    postImages.slice(3),
  );

  const directorImageUrl = extractFirstImage(page?.vi.html) || heroMedia?.url || '';
  const directorMedia: MediaRef | undefined = directorImageUrl
    ? {
        url: directorImageUrl,
        altVi: 'Bà Trần Bích Thủy – Giám đốc VIOBA',
        altEn: 'Ms. Tran Bich Thuy – Director of VIOBA',
      }
    : undefined;

  const coreValues = isEn
    ? [
        {
          icon: HeartHandshake,
          color: 'bg-vioba-coral text-white',
          title: 'Empathy & Companionship',
          desc: 'Ageing is not just about adding years to life, but elevating the quality of those years—a journey requiring empathy and companionship. Putting people first, we advance active ageing through creative, inclusive, and sustainable solutions.',
        },
        {
          icon: Compass,
          color: 'bg-vioba-purple text-white',
          title: 'Dedication, Quality & Accountability',
          desc: 'We are committed to delivering services, products, and programs with high quality, integrity, and responsibility—creating meaningful impact for partners and communities alike.',
        },
        {
          icon: Lightbulb,
          color: 'bg-vioba-sky text-white',
          title: 'Continuous Learning',
          desc: 'We believe learning is a lifelong journey, where insights from research and practice are gathered and shared to build internal capacity and help society adapt thoughtfully to demographic ageing.',
        },
        {
          icon: Sparkles,
          color: 'bg-vioba-sun text-vioba-ink',
          title: 'Respect & Human Potential',
          desc: 'We foster a fair, inclusive, and encouraging environment where respect, collaboration, and creativity are championed—empowering every person to grow and contribute to shared success.',
        },
      ]
    : [
        {
          icon: HeartHandshake,
          color: 'bg-vioba-coral text-white',
          title: 'Thấu hiểu và đồng hành',
          desc: 'Già hóa không chỉ là tăng tuổi thọ, mà là nâng cao chất lượng sống cho những năm tháng ấy – hành trình cần thấu hiểu và đồng hành. Đặt khách hàng làm trọng tâm, chúng tôi thúc đẩy già hóa tích cực bằng giải pháp sáng tạo, bao trùm và bền vững.',
        },
        {
          icon: Compass,
          color: 'bg-vioba-purple text-white',
          title: 'Tận tâm, chất lượng, trách nhiệm',
          desc: 'Chúng tôi cam kết thực hiện các dịch vụ, sản phẩm và chương trình với chất lượng cao, tinh thần liêm chính và trách nhiệm, nhằm mang lại tác động ý nghĩa cho khách hàng và cộng đồng.',
        },
        {
          icon: Lightbulb,
          color: 'bg-vioba-sky text-white',
          title: 'Học hỏi không ngừng',
          desc: 'Chúng tôi tin rằng học tập là hành trình suốt đời, nơi tri thức từ nghiên cứu và thực tiễn được tích lũy và lan tỏa để nâng cao năng lực nội tại và giúp xã hội thích ứng tốt hơn với quá trình già hóa.',
        },
        {
          icon: Sparkles,
          color: 'bg-vioba-sun text-vioba-ink',
          title: 'Tôn trọng và phát huy tiềm năng con người',
          desc: 'Chúng tôi xây dựng một môi trường công bằng, bao trùm và khuyến khích, nơi sự tôn trọng, hợp tác và sáng tạo được đề cao – giúp mỗi cá nhân phát triển và đóng góp vào thành công chung.',
        },
      ];

  const heritagePillars = isEn
    ? [
        {
          icon: Globe2,
          title: 'International Foundation',
          desc: 'Built on decades of global ageing expertise and proven community care models from HelpAge International.',
        },
        {
          icon: Building2,
          title: 'Vietnamese Social Enterprise',
          desc: 'Localized in Vietnam to deliver sustainable, culturally grounded services, research, and silver-economy innovation.',
        },
        {
          icon: Network,
          title: 'Multi-Stakeholder Network',
          desc: 'Connecting older adults, caregivers, researchers, businesses, and policymakers for lasting collective impact.',
        },
      ]
    : [
        {
          icon: Globe2,
          title: 'Nền tảng quốc tế',
          desc: 'Kế thừa tri thức chuyên môn, tiêu chuẩn và các mô hình chăm sóc đã được kiểm chứng từ HelpAge International.',
        },
        {
          icon: Building2,
          title: 'Doanh nghiệp Xã hội tại Việt Nam',
          desc: 'Nội địa hóa linh hoạt để phát triển dịch vụ, nghiên cứu và giải pháp kinh tế bạc phù hợp với bối cảnh Việt Nam.',
        },
        {
          icon: Network,
          title: 'Mạng lưới đối tác rộng khắp',
          desc: 'Kết nối người cao tuổi, chuyên gia, doanh nghiệp và cơ quan hoạch định chính sách vì tác động cộng đồng bền vững.',
        },
      ];

  return (
    <>
      {/* 1. Split-Blur Editorial Hero */}
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'About VIOBA' : 'Về chúng tôi'}
        title={isEn ? 'For a Positive Ageing Future' : 'Vì Một Tương Lai Già Hóa Tích Cực'}
        description={
          isEn
            ? 'Vietnam Organisation for Better Ageing (VIOBA) advances lifelong learning, dementia awareness, community care, and inclusive ageing policy.'
            : 'Doanh nghiệp Xã hội VIOBA thúc đẩy học tập suốt đời, nhận thức về sa sút trí tuệ, chăm sóc cộng đồng và chính sách già hóa bao trùm.'
        }
        image={heroMedia}
        breadcrumbs={[{ label: isEn ? 'About us' : 'Về chúng tôi' }]}
      />

      {/* 2. Vision & Mission Split */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
                {isEn ? 'Mission Statement' : 'Tuyên bố sứ mệnh'}
              </p>
              <h2 className="mt-2 font-heading text-3xl font-bold text-vioba-purple sm:text-4xl">
                {isEn ? 'Our Vision & Mission' : 'Tầm nhìn của chúng tôi'}
              </h2>

              <blockquote className="mt-6 rounded-2xl border-l-4 border-vioba-purple bg-vioba-sand/80 p-6 shadow-2xs">
                <p className="font-heading text-lg font-bold italic leading-relaxed text-vioba-purple-dark sm:text-xl">
                  {isEn
                    ? 'A Vietnam where everyone, especially older adults, participates actively in society, ages healthily, and is assured a future of full dignity.'
                    : 'Một Việt Nam nơi tất cả mọi người, đặc biệt là người cao tuổi, tham gia tích cực vào đời sống xã hội, già hóa khỏe mạnh và được đảm bảo tương lai trọn vẹn phẩm giá.'}
                </p>
              </blockquote>

              <p className="mt-6 text-base leading-relaxed text-vioba-ink/90 sm:text-lg">
                <strong className="text-vioba-purple">
                  {isEn ? 'Our Mission: ' : 'Sứ mệnh của chúng tôi '}
                </strong>
                {isEn ? (
                  <>
                    is to advance active ageing for all by building age-friendly environments and
                    delivering <em>creative, inclusive, and sustainable</em> solutions—through
                    expert advisory, practical services, products, and community programs—helping
                    every person prepare proactively for later life and live fully with confidence
                    and dignity.
                  </>
                ) : (
                  <>
                    là thúc đẩy già hóa tích cực cho mọi người bằng cách kiến tạo môi trường thân
                    thiện với mọi lứa tuổi và triển khai các giải pháp{' '}
                    <em>sáng tạo, bao trùm và bền vững</em> – thông qua tư vấn chuyên môn, cung cấp
                    dịch vụ, sản phẩm thiết thực và triển khai các chương trình cộng đồng – giúp mỗi
                    người chủ động chuẩn bị cho tuổi già và sống trọn vẹn trong suốt cuộc đời với sự
                    tự tin và phẩm giá.
                  </>
                )}
              </p>

              <div className="mt-8 flex flex-wrap gap-3.5">
                <Link
                  href={isEn ? '/en/services' : '/dich-vu'}
                  className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-vioba-coral-dark sm:text-base"
                >
                  {isEn ? 'Explore our services' : 'Khám phá dịch vụ VIOBA'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isEn ? '/en/contact' : '/lien-he'}
                  className="inline-flex items-center gap-2 rounded-xl border border-vioba-purple/30 bg-vioba-lavender/40 px-5 py-3 text-sm font-bold text-vioba-purple transition hover:bg-vioba-lavender/75 sm:text-base"
                >
                  {isEn ? 'Connect with us' : 'Kết nối hợp tác'}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              {missionMedia?.url ? (
                <div className="overflow-hidden rounded-2xl border-4 border-vioba-sand shadow-lg">
                  <img
                    src={missionMedia.url}
                    alt={
                      (isEn && missionMedia.altEn) ||
                      missionMedia.altVi ||
                      (isEn ? 'Active ageing community in Vietnam' : 'Cộng đồng người cao tuổi Việt Nam')
                    }
                    data-focal-img="true"
                    data-focal-key={extractMediaKey(missionMedia.url)}
                    style={{ objectPosition: getObjectPosition(missionMedia, { x: 50, y: 20 }) }}
                    className="aspect-[4/3] w-full object-cover"
                    loading="lazy"
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Core Values Asymmetric Showcase */}
      <section className="bg-vioba-sand/55">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-coral-dark">
              {isEn ? 'Core Values' : 'Giá trị cốt lõi'}
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold text-vioba-purple sm:text-4xl">
              {isEn
                ? 'Foundations for Sustainable Impact'
                : 'Nền tảng cho các tác động bền vững'}
            </h2>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-stretch">
            <div className="lg:col-span-4">
              <div className="h-96 overflow-hidden rounded-2xl border-4 border-white shadow-md sm:h-[440px] lg:h-full">
                <img
                  src={valuesMedia.url}
                  alt={
                    (isEn && valuesMedia.altEn) ||
                    valuesMedia.altVi ||
                    (isEn ? 'Community care and companionship' : 'Đồng hành cùng người cao tuổi tại cộng đồng')
                  }
                  data-focal-img="true"
                  data-focal-key={extractMediaKey(valuesMedia.url)}
                  style={{ objectPosition: getObjectPosition(valuesMedia, { x: 52, y: 28 }) }}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-8">
              {coreValues.map((val) => {
                const Icon = val.icon;
                return (
                  <div
                    key={val.title}
                    className="flex flex-col rounded-2xl border border-[#ebdfd2] bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${val.color}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-bold text-vioba-purple">
                      {val.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-vioba-ink/85">{val.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. History & Heritage Band */}
      <section className="bg-[#3b1a54] text-white">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-extrabold uppercase tracking-widest text-vioba-sun">
                {isEn ? 'Our Heritage' : 'Lịch sử hình thành'}
              </p>
              <h2 className="mt-2 font-heading text-3xl font-bold leading-snug sm:text-4xl">
                {isEn
                  ? 'From Global Roots to Vietnam – Carrying the Legacy Forward'
                  : 'Từ quốc tế tới Việt Nam – Tiếp nối và phát huy'}
              </h2>
              <p className="mt-5 text-base leading-relaxed text-white/90 sm:text-lg">
                {isEn
                  ? 'VIOBA was established as part of the localization of HelpAge International’s programs in Vietnam, ensuring long-term sustainability and deep alignment with local realities. Inheriting the legacy of a leading global ageing NGO, VIOBA Social Enterprise brings an experienced team, an extensive partner network, and proven best practices to walk alongside older adults across Vietnam effectively and creatively.'
                  : 'VIOBA được thành lập trong nỗ lực nội địa hóa chương trình của tổ chức HelpAge International tại Việt Nam, nhằm đảm bảo tính bền vững và phù hợp với bối cảnh địa phương. Với nền tảng kế thừa từ một tổ chức phi chính phủ quốc tế hàng đầu trong lĩnh vực già hóa, Doanh nghiệp Xã hội VIOBA mang theo đội ngũ giàu kinh nghiệm, mạng lưới đối tác rộng khắp và những thực hành tốt đã được chứng minh, để tiếp tục đồng hành cùng người cao tuổi Việt Nam một cách hiệu quả và sáng tạo.'}
              </p>
              <a
                href="https://helpagevietnam.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-7 inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-vioba-coral-dark sm:text-base"
              >
                {isEn ? 'Learn about HelpAge International' : 'Tìm hiểu về HelpAge International'}
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <div className="lg:col-span-6">
              {heritageMedia?.url ? (
                <div className="overflow-hidden rounded-2xl border-4 border-white/15 shadow-2xl">
                  <img
                    src={heritageMedia.url}
                    alt={
                      (isEn && heritageMedia.altEn) ||
                      heritageMedia.altVi ||
                      (isEn
                        ? 'VIOBA launch event and community heritage'
                        : 'Sự kiện ra mắt Doanh nghiệp Xã hội VIOBA')
                    }
                    data-focal-img="true"
                    data-focal-key={extractMediaKey(heritageMedia.url)}
                    style={{ objectPosition: getObjectPosition(heritageMedia, { x: 50, y: 25 }) }}
                    className="aspect-[16/10] w-full object-cover"
                    loading="lazy"
                  />
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {heritagePillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex items-start gap-4 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xs"
                >
                  <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vioba-sun text-[#2a1538]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-heading text-base font-bold text-white">{pillar.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/85">{pillar.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Leadership Quote Feature Band */}
      <section className="bg-vioba-sun text-[#2a1538]">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-18">
          <div className="grid items-center gap-10 md:grid-cols-12">
            <div className="md:col-span-7">
              <Quote className="h-12 w-12 text-[#2a1538]/20" aria-hidden="true" />
              <blockquote className="mt-3 font-heading text-2xl font-bold italic leading-snug text-[#2a1538] sm:text-3xl lg:text-[2rem]">
                {isEn
                  ? '“I believe ageing is inevitable. Preparing proactively will determine how we experience that journey.”'
                  : '“Tôi tin rằng già hóa là điều tất yếu. Việc chuẩn bị chủ động sẽ quyết định chúng ta trải qua quá trình ấy như thế nào.”'}
              </blockquote>
              <p className="mt-5 text-base font-extrabold tracking-wide text-[#2a1538]/90 sm:text-lg">
                {isEn
                  ? 'Ms. Tran Bich Thuy — Director of VIOBA'
                  : 'Bà Trần Bích Thủy — Giám đốc VIOBA'}
              </p>
            </div>

            <div className="md:col-span-5">
              {directorMedia ? (
                <div className="overflow-hidden rounded-2xl border-4 border-white/80 shadow-xl">
                  <img
                    src={directorMedia.url}
                    alt={
                      (isEn && directorMedia.altEn) ||
                      directorMedia.altVi ||
                      (isEn ? 'Director of VIOBA' : 'Giám đốc VIOBA')
                    }
                    data-focal-img="true"
                    data-focal-key={extractMediaKey(directorMedia.url)}
                    style={{ objectPosition: getObjectPosition(directorMedia, { x: 50, y: 18 }) }}
                    className="aspect-[4/3] w-full object-cover"
                    loading="lazy"
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Partners Strip */}
      <PartnerStrip partners={partners} locale={locale} />
    </>
  );
}

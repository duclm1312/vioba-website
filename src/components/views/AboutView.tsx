import { Compass, HeartHandshake, Lightbulb, Sparkles } from 'lucide-react';
import { getPageBySlug, getPublishedPartners } from '@/lib/content';
import type { Locale } from '@/lib/i18n';
import { BlockRenderer } from '@/components/public/BlockRenderer';
import { PartnerStrip } from '@/components/public/Cards';
import { PageHero } from '@/components/public/PageHero';

export function AboutView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const page = getPageBySlug('ve-chung-toi');
  const partners = getPublishedPartners();

  const coreValues = isEn
    ? [
        {
          icon: HeartHandshake,
          color: 'bg-vioba-coral text-white',
          title: 'Empathy & Companionship',
          desc: 'Listening deeply to older adults and caregivers so every solution fits lived realities.',
        },
        {
          icon: Compass,
          color: 'bg-vioba-purple text-white',
          title: 'Dedication, Quality & Accountability',
          desc: 'Grounded in evidence, ethical standards, and measurable community impact.',
        },
        {
          icon: Lightbulb,
          color: 'bg-vioba-sky text-white',
          title: 'Continuous Learning',
          desc: 'Bridging global ageing knowledge with local Vietnamese innovation.',
        },
        {
          icon: Sparkles,
          color: 'bg-vioba-sun text-vioba-ink',
          title: 'Respect & Human Potential',
          desc: 'Honoring the dignity, wisdom, and leadership of older people across generations.',
        },
      ]
    : [
        {
          icon: HeartHandshake,
          color: 'bg-vioba-coral text-white',
          title: 'Thấu hiểu và đồng hành',
          desc: 'Lắng nghe sâu sắc người cao tuổi và người chăm sóc để mọi giải pháp sát với đời sống thực tiễn.',
        },
        {
          icon: Compass,
          color: 'bg-vioba-purple text-white',
          title: 'Tận tâm, chất lượng, trách nhiệm',
          desc: 'Dựa trên bằng chứng khoa học, chuẩn mực đạo đức và tác động cộng đồng bền vững.',
        },
        {
          icon: Lightbulb,
          color: 'bg-vioba-sky text-white',
          title: 'Học hỏi không ngừng',
          desc: 'Kết nối tri thức già hóa quốc tế với bối cảnh văn hóa và xã hội Việt Nam.',
        },
        {
          icon: Sparkles,
          color: 'bg-vioba-sun text-vioba-ink',
          title: 'Tôn trọng và phát huy tiềm năng',
          desc: 'Đề cao phẩm giá, kinh nghiệm và vai trò chủ động của người cao tuổi ở mọi thế hệ.',
        },
      ];

  const html = isEn && page?.en.enabled ? page.en.html : page?.vi.html || '';

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'About VIOBA' : 'Về chúng tôi'}
        title={isEn ? 'For a Positive Ageing Future' : 'Vì Một Tương Lai Già Hóa Tích Cực'}
        description={
          isEn
            ? 'Vietnam Organisation for Better Ageing (VIOBA) advances lifelong learning, dementia awareness, community care, and inclusive ageing policy.'
            : 'Doanh nghiệp Xã hội VIOBA thúc đẩy học tập suốt đời, nhận thức về sa sút trí tuệ, chăm sóc cộng đồng và chính sách già hóa bao trùm.'
        }
        breadcrumbs={[{ label: isEn ? 'About us' : 'Về chúng tôi' }]}
      />

      {/* Core Values Grid */}
      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <h2 className="font-heading text-2xl font-bold text-vioba-purple sm:text-3xl">
          {isEn ? 'Our Core Values' : 'Giá trị cốt lõi'}
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {coreValues.map((val) => {
            const Icon = val.icon;
            return (
              <div
                key={val.title}
                className="rounded-2xl border border-[#ebdfd2] bg-vioba-sand/65 p-6"
              >
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl ${val.color}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-heading text-lg font-bold text-vioba-purple">
                  {val.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-vioba-ink/85">{val.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rich Migrated Content */}
      {html ? (
        <section className="mx-auto max-w-4xl px-5 pb-16 sm:px-8">
          <div className="rounded-2xl border border-[#ebdfd2] bg-white p-6 shadow-2xs sm:p-10">
            <BlockRenderer html={html} />
          </div>
        </section>
      ) : null}

      <PartnerStrip partners={partners} locale={locale} />
    </>
  );
}

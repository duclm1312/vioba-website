import Link from 'next/link';
import { ArrowRight, CheckCircle2, Handshake, Sparkles, Target } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { PageHero } from '@/components/public/PageHero';

export function ServicesView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';

  const pillars = isEn
    ? [
        {
          icon: Target,
          title: 'Ageing Market Research & Policy Advisory',
          summary:
            'Evidence-based insights on Vietnam’s demographic shift, caregiver needs, dementia care gaps, and silver economy opportunities.',
          bullets: [
            'Baseline studies & rapid needs assessments with older adult communities',
            'Product & UX accessibility testing for age-friendly digital tools',
            'Policy briefs and multi-stakeholder workshops',
          ],
        },
        {
          icon: Handshake,
          title: 'Innovative CSR & ESG Programs',
          summary:
            'Turnkey design and implementation of corporate social responsibility initiatives that create measurable wellbeing for older adults.',
          bullets: [
            'Inter-generational community events & digital scam-prevention clinics',
            'Brain health & active ageing education campaigns',
            'Impact measurement & transparent reporting',
          ],
        },
        {
          icon: Sparkles,
          title: 'Silver-Age Entrepreneurship & Workforce Incubation',
          summary:
            'Empowering older adults to stay economically active through tailored training, mentoring, and community enterprise models.',
          bullets: [
            'Skill-building workshops (AI literacy, communication, micro-business)',
            'Mentorship connecting senior founders and social impact partners',
            'Community-based care and peer-support program models',
          ],
        },
      ]
    : [
        {
          icon: Target,
          title: 'Nghiên cứu & Tư vấn thị trường Già hóa',
          summary:
            'Cung cấp dữ liệu, phân tích thực tiễn về nhu cầu người cao tuổi, người chăm sóc, chăm sóc sa sút trí tuệ và cơ hội kinh tế bạc tại Việt Nam.',
          bullets: [
            'Khảo sát thực địa và đánh giá nhu cầu tại cộng đồng người cao tuổi',
            'Kiểm thử trải nghiệm & thiết kế thân thiện cho sản phẩm số',
            'Xây dựng báo cáo chính sách và hội thảo chuyên đề đa bên',
          ],
        },
        {
          icon: Handshake,
          title: 'Giải pháp CSR & ESG sáng tạo',
          summary:
            'Đồng hành cùng doanh nghiệp thiết kế và triển khai các chương trình trách nhiệm xã hội (CSR/ESG) hướng tới nâng cao chất lượng sống cho người cao tuổi.',
          bullets: [
            'Chương trình cộng đồng liên thế hệ & tập huấn phòng chống lừa đảo số',
            'Chiến dịch truyền thông giáo dục về sức khỏe não bộ và già hóa chủ động',
            'Đo lường tác động xã hội và báo cáo minh bạch',
          ],
        },
        {
          icon: Sparkles,
          title: 'Ươm tạo Khởi nghiệp & Việc làm Tuổi vàng',
          summary:
            'Hỗ trợ người cao tuổi tiếp tục tham gia kinh tế thông qua đào tạo kỹ năng, cố vấn và mô hình sinh kế thích ứng.',
          bullets: [
            'Khóa đào tạo ứng dụng AI, công nghệ số và kỹ năng truyền thông',
            'Kết nối cố vấn và đối tác hệ sinh thái doanh nghiệp xã hội',
            'Nhân rộng mô hình chăm sóc cộng đồng và câu lạc bộ liên thế hệ',
          ],
        },
      ];

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'Consulting & Services' : 'Tư vấn & Dịch vụ'}
        title={isEn ? 'Sustainable Solutions for Ageing' : 'Các giải pháp bền vững cho xã hội già hóa'}
        description={
          isEn
            ? 'Partner with VIOBA on research, CSR/ESG initiatives, and silver-economy innovation.'
            : 'Hợp tác cùng VIOBA trong nghiên cứu, chương trình CSR/ESG và phát triển sáng kiến kinh tế bạc.'
        }
        breadcrumbs={[{ label: isEn ? 'Services' : 'Dịch vụ' }]}
      />

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col rounded-2xl border border-[#e3d5ea] bg-vioba-sand/60 p-7 shadow-xs"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-vioba-purple text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <h2 className="mt-5 font-heading text-xl font-bold text-vioba-purple">
                  {item.title}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-vioba-ink/85">{item.summary}</p>
                <ul className="mt-5 space-y-2.5 border-t border-[#e5d5c3] pt-5 text-sm text-vioba-ink/90">
                  {item.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-6">
                  <Link
                    href={isEn ? '/en/contact' : '/lien-he'}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vioba-coral px-4 py-3 text-sm font-bold text-white transition hover:bg-vioba-coral-dark"
                  >
                    {isEn ? 'Request a consultation' : 'Liên hệ tư vấn'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}

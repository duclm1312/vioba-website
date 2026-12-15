import Link from 'next/link';
import { Facebook, Mail, MapPin, Phone } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import type { SiteSettingsDoc } from '@/types/cms';

export function SiteFooter({
  locale,
  settings,
}: {
  locale: Locale;
  settings: SiteSettingsDoc;
}) {
  const isEn = locale === 'en';

  return (
    <footer className="border-t border-[#eadbc9] bg-vioba-sand text-vioba-ink">
      <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <img
              src="/images/vioba-logo.svg"
              alt="VIOBA - For Better Ageing"
              className="h-11 w-auto"
            />
            <p className="mt-4 font-heading text-base font-bold text-vioba-purple">
              {isEn ? 'VIOBA Social Enterprise Co., Ltd.' : 'Công ty TNHH DNXH VIOBA'}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-vioba-muted">
              {isEn ? settings.taglineEn : settings.taglineVi}
            </p>
            <div className="mt-5 flex items-center gap-3">
              {settings.socialLinks.facebook ? (
                <a
                  href={settings.socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="VIOBA Facebook"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-vioba-purple text-white transition hover:bg-vioba-coral"
                >
                  <Facebook className="h-5 w-5" />
                </a>
              ) : null}
            </div>
          </div>

          {/* Navigation Columns (No broken # links!) */}
          <div className="grid grid-cols-2 gap-8 md:col-span-4">
            <div>
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-vioba-purple">
                {isEn ? 'Organisation' : 'Tổ chức'}
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm font-semibold">
                <li>
                  <Link href={isEn ? '/en/about' : '/ve-chung-toi'} className="hover:text-vioba-purple">
                    {isEn ? 'About us' : 'Về chúng tôi'}
                  </Link>
                </li>
                <li>
                  <Link href={isEn ? '/en/services' : '/dich-vu'} className="hover:text-vioba-purple">
                    {isEn ? 'Consulting Services' : 'Dịch vụ tư vấn'}
                  </Link>
                </li>
                <li>
                  <Link href={isEn ? '/en/contact' : '/lien-he'} className="hover:text-vioba-purple">
                    {isEn ? 'Contact' : 'Liên hệ'}
                  </Link>
                </li>
                <li>
                  <Link href="/chinh-sach-su-dung" className="hover:text-vioba-purple">
                    {isEn ? 'Terms & Policy' : 'Chính sách sử dụng'}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-vioba-purple">
                {isEn ? 'Programs' : 'Chương trình'}
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm font-semibold">
                <li>
                  <Link href={isEn ? '/en/courses' : '/khoa-hoc'} className="hover:text-vioba-purple">
                    {isEn ? 'Lifelong Courses' : 'Khóa học'}
                  </Link>
                </li>
                <li>
                  <Link href={isEn ? '/en/library' : '/thu-vien'} className="hover:text-vioba-purple">
                    {isEn ? 'Resource Library' : 'Thư viện tài liệu'}
                  </Link>
                </li>
                <li>
                  <Link href={isEn ? '/en/articles' : '/bai-viet'} className="hover:text-vioba-purple">
                    {isEn ? 'Articles & Events' : 'Bài viết & Sự kiện'}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Column */}
          <div className="md:col-span-3">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-vioba-purple">
              {isEn ? 'Contact' : 'Kết nối'}
            </h2>
            <ul className="mt-3 space-y-3 text-sm text-vioba-ink/90">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-vioba-coral-dark" />
                <span>{isEn ? settings.addressEn : settings.addressVi}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-vioba-purple" />
                <a href={`tel:${settings.contactPhones[0]?.replace(/\s+/g, '')}`} className="font-semibold hover:text-vioba-purple">
                  {settings.contactPhones[0]}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-vioba-sky" />
                <a href={`mailto:${settings.contactEmail}`} className="font-semibold hover:text-vioba-purple">
                  {settings.contactEmail}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[#e5d5c3] pt-6 text-xs text-vioba-muted sm:flex-row">
          <p>© {new Date().getFullYear()} VIOBA Social Enterprise Co., Ltd. All rights reserved.</p>
          <p>{isEn ? 'For Better Ageing in Vietnam' : 'Vì một Việt Nam già hóa chủ động'}</p>
        </div>
      </div>
    </footer>
  );
}

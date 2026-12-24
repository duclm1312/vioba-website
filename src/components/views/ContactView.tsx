import { Facebook, Mail, MapPin, Phone } from 'lucide-react';
import { getSiteSettings } from '@/lib/content';
import type { Locale } from '@/lib/i18n';
import { ContactForm } from '@/components/public/InteractiveForms';
import { PageHero } from '@/components/public/PageHero';

export function ContactView({ locale }: { locale: Locale }) {
  const isEn = locale === 'en';
  const settings = getSiteSettings();

  return (
    <>
      <PageHero
        locale={locale}
        eyebrow={isEn ? 'Contact' : 'Liên hệ'}
        title={isEn ? 'Connect with VIOBA' : 'Kết nối với VIOBA'}
        description={
          isEn
            ? 'We welcome collaborations with NGOs, researchers, businesses, caregivers, and older adults.'
            : 'VIOBA luôn sẵn sàng kết nối cùng các tổ chức, chuyên gia, doanh nghiệp và cộng đồng người cao tuổi.'
        }
        breadcrumbs={[{ label: isEn ? 'Contact' : 'Liên hệ' }]}
      />

      <section className="mx-auto max-w-6xl space-y-12 px-5 py-14 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Contact Details + Map */}
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-4 rounded-2xl border border-[#ebdfd2] bg-white p-6 shadow-2xs">
              <h2 className="font-heading text-xl font-bold text-vioba-purple">
                {isEn ? 'Office Information' : 'Thông tin liên hệ'}
              </h2>

              <div className="flex items-start gap-3 text-sm">
                <div className="rounded-lg bg-vioba-coral/15 p-2 text-vioba-coral-dark">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-vioba-ink">{isEn ? 'Address' : 'Địa chỉ'}</p>
                  <p className="mt-0.5 text-vioba-muted">
                    {isEn ? settings.addressEn : settings.addressVi}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 text-sm">
                <div className="rounded-lg bg-vioba-purple/15 p-2 text-vioba-purple">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-vioba-ink">{isEn ? 'Phone' : 'Điện thoại'}</p>
                  <a
                    href={`tel:${settings.contactPhones[0]?.replace(/\s+/g, '')}`}
                    className="mt-0.5 block font-semibold text-vioba-purple hover:underline"
                  >
                    {settings.contactPhones[0]}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3 text-sm">
                <div className="rounded-lg bg-vioba-sky/15 p-2 text-vioba-sky">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-vioba-ink">Email</p>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="mt-0.5 block font-semibold text-vioba-purple hover:underline"
                  >
                    {settings.contactEmail}
                  </a>
                </div>
              </div>

              {settings.socialLinks.facebook ? (
                <div className="flex items-start gap-3 text-sm">
                  <div className="rounded-lg bg-vioba-lavender p-2 text-vioba-purple">
                    <Facebook className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-vioba-ink">Facebook</p>
                    <a
                      href={settings.socialLinks.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-0.5 block font-semibold text-vioba-purple hover:underline"
                    >
                      VIOBA Social Enterprise
                    </a>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#ebdfd2] shadow-2xs">
              <iframe
                title="VIOBA Office Map"
                src="https://www.google.com/maps?q=17+ngo+167+Tay+Son,+Kim+Lien,+Ha+Noi&output=embed"
                className="h-64 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Dedicated Contact Inquiry Form */}
          <div className="lg:col-span-7">
            <ContactForm locale={locale} contactEmail={settings.contactEmail} />
          </div>
        </div>
      </section>
    </>
  );
}

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

interface PageHeroProps {
  locale: Locale;
  eyebrow: string;
  title: string;
  description?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

export function PageHero({
  locale,
  eyebrow,
  title,
  description,
  breadcrumbs = [],
}: PageHeroProps) {
  const homeLabel = locale === 'en' ? 'Home' : 'Trang chủ';
  const homeHref = locale === 'en' ? '/en' : '/';

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#5d297d] via-[#753999] to-[#4b1f66] text-white">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 md:py-18">
        <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-white/80">
          <Link href={homeHref} className="hover:text-white hover:underline">
            {homeLabel}
          </Link>
          {breadcrumbs.map((crumb, idx) => (
            <span key={idx} className="inline-flex items-center gap-1.5">
              <ChevronRight className="h-3.5 w-3.5 text-white/60" />
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-white hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-semibold text-white">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>

        <span className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-vioba-sun">
          {eyebrow}
        </span>
        <h1 className="mt-3 max-w-4xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-[2.6rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/90 sm:text-lg">
            {description}
          </p>
        ) : null}
      </div>

      {/* Signature 5-color VIOBA geometric accent bar */}
      <div className="grid h-1.5 w-full grid-cols-5">
        <div className="bg-vioba-coral" />
        <div className="bg-vioba-leaf" />
        <div className="bg-vioba-sky" />
        <div className="bg-vioba-sun" />
        <div className="bg-vioba-orange" />
      </div>
    </section>
  );
}

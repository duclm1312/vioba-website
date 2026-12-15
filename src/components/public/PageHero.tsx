import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { extractMediaKey, getObjectPosition } from '@/lib/media';
import type { MediaRef } from '@/types/cms';

interface PageHeroProps {
  locale: Locale;
  eyebrow: string;
  title: string;
  description?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  image?: MediaRef;
}

export function PageHero({
  locale,
  eyebrow,
  title,
  description,
  breadcrumbs = [],
  image,
}: PageHeroProps) {
  const homeLabel = locale === 'en' ? 'Home' : 'Trang chủ';
  const homeHref = locale === 'en' ? '/en' : '/';

  if (image?.url) {
    const objectPosition = getObjectPosition(image, { x: 50, y: 20 });
    const focalKey = extractMediaKey(image.url);
    const altText = (locale === 'en' && image.altEn) || image.altVi || title;

    return (
      <section className="relative overflow-hidden bg-[#1e1526] text-white">
        {/* Layer 1: Ambient zoomed & blurred background */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={image.url}
            alt=""
            data-focal-key={focalKey}
            style={{ objectPosition }}
            className="h-full w-full scale-125 object-cover blur-2xl saturate-110"
          />
        </div>

        {/* Layer 2: Contrast scrim for text legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-black/40 via-black/60 to-black/80 md:bg-gradient-to-r md:from-black/65 md:via-black/50 md:to-black/15"
        />

        {/* Layer 3a: Desktop crisp un-tinted photo on the right side */}
        <div
          aria-hidden="true"
          className="hero-focal-layer hero-mask-desktop pointer-events-none absolute top-0 right-0 bottom-0 left-[44%] z-[2] hidden md:block lg:left-[46%]"
        >
          <img
            src={image.url}
            alt=""
            fetchPriority="high"
            data-focal-img="true"
            data-focal-key={focalKey}
            style={{ objectPosition }}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Layer 3b: Mobile crisp photo at top fading into blurred bottom */}
        <div className="hero-focal-layer hero-mask-mobile relative z-[2] h-52 w-full sm:h-60 md:hidden">
          <img
            src={image.url}
            alt={altText}
            fetchPriority="high"
            data-focal-img="true"
            data-focal-key={focalKey}
            style={{ objectPosition }}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Layer 4: Foreground breadcrumbs, title, and optional description */}
        <div className="pointer-events-none relative z-10 mx-auto max-w-6xl px-5 py-8 sm:px-8 md:flex md:min-h-[340px] md:items-center md:py-14">
          <div className="pointer-events-auto w-full md:max-w-[54%] lg:max-w-[52%]">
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

            <span className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-vioba-sun backdrop-blur-xs">
              {eyebrow}
            </span>
            <h1 className="mt-3 text-2xl font-bold leading-tight tracking-tight text-white drop-shadow-xs sm:text-3xl md:text-[2.25rem]">
              {title}
            </h1>
            {description ? (
              <p className="mt-4 text-base leading-relaxed text-white/90 sm:text-lg">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        {/* Signature 5-color VIOBA geometric accent bar */}
        <div className="relative z-10 grid h-1.5 w-full grid-cols-5">
          <div className="bg-vioba-coral" />
          <div className="bg-vioba-leaf" />
          <div className="bg-vioba-sky" />
          <div className="bg-vioba-sun" />
          <div className="bg-vioba-orange" />
        </div>
      </section>
    );
  }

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

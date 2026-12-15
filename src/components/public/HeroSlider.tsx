'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import { extractMediaKey, getObjectPosition } from '@/lib/media';
import type { FocalPoint } from '@/types/cms';

export interface HeroSlide {
  image: string;
  alt: string;
  eyebrow?: string;
  title: string;
  description: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  focalPoint?: FocalPoint;
  objectPosition?: string;
}

export function HeroSlider({
  slides,
  locale,
}: {
  slides: HeroSlide[];
  locale: Locale;
}) {
  const isEn = locale === 'en';
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);
  const [isTunerPaused, setIsTunerPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = slides.length;
  const currentIndex = count > 0 ? activeIndex % count : 0;
  const activeSlide = slides[currentIndex];

  const goTo = useCallback(
    (index: number) => {
      if (count <= 1) return;
      setActiveIndex(((index % count) + count) % count);
    },
    [count],
  );

  const goPrev = useCallback(() => {
    goTo(currentIndex - 1);
  }, [currentIndex, goTo]);

  const goNext = useCallback(() => {
    goTo(currentIndex + 1);
  }, [currentIndex, goTo]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibilityChange = () => {
      setIsDocumentVisible(!document.hidden);
    };
    handleVisibilityChange();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    const onTunerChange = (e: Event) => {
      const custom = e as CustomEvent<{ active?: boolean }>;
      setIsTunerPaused(Boolean(custom.detail?.active));
    };
    window.addEventListener('vioba-focal-tuner-change', onTunerChange);
    return () => window.removeEventListener('vioba-focal-tuner-change', onTunerChange);
  }, []);

  useEffect(() => {
    if (count <= 1 || !isDocumentVisible || isTunerPaused) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [count, currentIndex, isDocumentVisible, isTunerPaused]);

  if (!activeSlide) {
    return null;
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (count <= 1) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (count <= 1 || e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (count <= 1 || touchStartX.current === null || e.changedTouches.length === 0) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;

    if (Math.abs(deltaX) >= 40) {
      if (deltaX > 0) {
        goPrev();
      } else {
        goNext();
      }
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={isEn ? 'Featured VIOBA highlights' : 'Tiêu điểm VIOBA'}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex h-[700px] flex-col overflow-hidden bg-[#1e1526] text-white outline-none md:block md:h-[580px]"
    >
      {/* Layer 1: Full-bleed ambient zoomed & blurred background */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        {slides.map((slide, index) => {
          const objectPosition =
            slide.objectPosition || getObjectPosition({ url: slide.image, focalPoint: slide.focalPoint });
          const focalKey = extractMediaKey(slide.image);
          return (
            <img
              key={`bg-${slide.image}-${index}`}
              src={slide.image}
              alt=""
              loading={index === 0 ? 'eager' : 'lazy'}
              data-focal-key={focalKey}
              style={{ objectPosition }}
              className={`absolute inset-0 h-full w-full scale-125 object-cover blur-2xl saturate-110 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                index === currentIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          );
        })}
      </div>

      {/* Layer 2: Subtle dark contrast scrim for text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-black/35 via-black/55 to-black/75 md:bg-gradient-to-r md:from-black/60 md:via-black/45 md:to-black/15"
      />

      {/* Layer 3a: Desktop crisp un-tinted photo on the right side */}
      <div
        aria-hidden="true"
        className="hero-focal-layer hero-mask-desktop pointer-events-none absolute top-0 right-0 bottom-0 left-[38%] z-[2] hidden md:block lg:left-[40%]"
      >
        {slides.map((slide, index) => {
          const isActive = index === currentIndex;
          const objectPosition =
            slide.objectPosition || getObjectPosition({ url: slide.image, focalPoint: slide.focalPoint });
          const focalKey = extractMediaKey(slide.image);
          return (
            <img
              key={`desktop-${slide.image}-${index}`}
              src={slide.image}
              alt=""
              loading={index === 0 ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              data-focal-img={isActive ? 'true' : undefined}
              data-focal-key={focalKey}
              style={{ objectPosition }}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
            />
          );
        })}
      </div>

      {/* Layer 3b: Mobile crisp photo at top fading seamlessly into blurred bottom */}
      <div className="hero-focal-layer hero-mask-mobile relative z-[2] h-56 w-full shrink-0 sm:h-64 md:hidden">
        {slides.map((slide, index) => {
          const isActive = index === currentIndex;
          const objectPosition =
            slide.objectPosition || getObjectPosition({ url: slide.image, focalPoint: slide.focalPoint });
          const focalKey = extractMediaKey(slide.image);
          return (
            <img
              key={`mobile-${slide.image}-${index}`}
              src={slide.image}
              alt={isActive ? slide.alt : ''}
              aria-hidden={isActive ? undefined : true}
              loading={index === 0 ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              data-focal-img={isActive ? 'true' : undefined}
              data-focal-key={focalKey}
              style={{ objectPosition }}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
            />
          );
        })}
      </div>

      {/* Layer 4: Foreground text, CTAs, and steady slider controls */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pt-2 pb-14 sm:px-8 md:h-full md:pt-10 md:pb-20">
        <div className="pointer-events-auto flex w-full flex-col md:max-w-[46%] lg:max-w-[44%]">
          <div className="grid" aria-live="polite">
            {slides.map((slide, index) => {
              const isActive = index === currentIndex;
              const TitleTag = isActive ? 'h1' : 'p';
              return (
                <div
                  key={`slide-content-${index}`}
                  aria-hidden={isActive ? undefined : true}
                  className={`col-start-1 row-start-1 flex flex-col justify-center transition-opacity duration-500 motion-reduce:transition-none ${
                    isActive
                      ? 'pointer-events-auto opacity-100'
                      : 'pointer-events-none select-none opacity-0'
                  }`}
                >
                  <div>
                    {slide.eyebrow ? (
                      <span className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-vioba-sun backdrop-blur-xs">
                        {slide.eyebrow}
                      </span>
                    ) : null}

                    <TitleTag className="mt-3 font-heading text-2xl font-bold leading-tight text-white drop-shadow-xs sm:text-3xl md:mt-4 lg:text-[2.5rem]">
                      {slide.title}
                    </TitleTag>

                    <p className="mt-3 text-sm leading-relaxed text-white/90 sm:text-base md:mt-4 lg:text-lg">
                      {slide.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3 md:mt-6">
                    <Link
                      href={slide.primaryCta.href}
                      tabIndex={isActive ? undefined : -1}
                      className="inline-flex items-center gap-2 rounded-xl bg-vioba-coral px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-vioba-coral-dark sm:px-5 sm:py-3 sm:text-base"
                    >
                      {slide.primaryCta.label}
                      <ArrowRight className="h-4 w-4" />
                    </Link>

                    {slide.secondaryCta ? (
                      <Link
                        href={slide.secondaryCta.href}
                        tabIndex={isActive ? undefined : -1}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20 sm:px-5 sm:py-3 sm:text-base"
                      >
                        {slide.secondaryCta.label}
                      </Link>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {count > 1 ? (
            <div className="mt-5 flex items-center gap-4 md:mt-6">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={isEn ? 'Previous slide' : 'Ảnh trước'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-xs transition hover:bg-white/25"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={isEn ? 'Next slide' : 'Ảnh tiếp theo'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white backdrop-blur-xs transition hover:bg-white/25"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              <div
                className="flex items-center gap-2"
                role="tablist"
                aria-label={isEn ? 'Slide pagination' : 'Chọn slide'}
              >
                {slides.map((slide, index) => {
                  const isActive = index === currentIndex;
                  return (
                    <button
                      key={`dot-${index}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-current={isActive ? 'true' : undefined}
                      aria-label={
                        isEn
                          ? `Go to slide ${index + 1}: ${slide.title}`
                          : `Chuyển tới slide ${index + 1}: ${slide.title}`
                      }
                      onClick={() => goTo(index)}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        isActive
                          ? 'w-7 bg-vioba-sun'
                          : 'w-2 bg-white/40 hover:bg-white/75'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

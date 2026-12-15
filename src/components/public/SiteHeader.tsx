'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { getAlternatePath, type Locale } from '@/lib/i18n';
import type { SiteSettingsDoc } from '@/types/cms';
import { SearchModal } from './SearchModal';

export function SiteHeader({
  locale,
  settings,
}: {
  locale: Locale;
  settings: SiteSettingsDoc;
}) {
  const pathname = usePathname() || (locale === 'en' ? '/en' : '/');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const navItems = locale === 'en' ? settings.navEn : settings.navVi;
  const homeHref = locale === 'en' ? '/en' : '/';
  const viHref = getAlternatePath(pathname, 'vi');
  const enHref = getAlternatePath(pathname, 'en');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isActive = (href: string) => {
    const cleanPath = pathname.replace(/\/+$/, '') || '/';
    const cleanHref = href.replace(/\/+$/, '') || '/';
    if (cleanHref === '/' || cleanHref === '/en') return cleanPath === cleanHref;
    return cleanPath === cleanHref || cleanPath.startsWith(`${cleanHref}/`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#eadbc9] bg-vioba-sand/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link href={homeHref} className="flex shrink-0 items-center gap-3">
            <img
              src="/images/vioba-logo.svg"
              alt="VIOBA - For Better Ageing"
              className="h-10 w-auto sm:h-11"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-2 text-sm font-bold uppercase tracking-wide transition ${
                    active
                      ? 'bg-vioba-purple text-white'
                      : 'text-vioba-ink hover:bg-vioba-lavender/70 hover:text-vioba-purple'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions: Search + Header VI/EN Switcher + Mobile Menu Toggle */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={locale === 'en' ? 'Search' : 'Tìm kiếm'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd0bf] bg-white px-3 py-1.5 text-sm font-semibold text-vioba-ink transition hover:border-vioba-purple hover:text-vioba-purple"
            >
              <Search className="h-4 w-4 text-vioba-purple" />
              <span className="hidden sm:inline">
                {locale === 'en' ? 'Search' : 'Tìm kiếm'}
              </span>
            </button>

            <div
              className="inline-flex overflow-hidden rounded-lg border border-[#dfd0bf] bg-white text-xs font-bold"
              role="group"
              aria-label={locale === 'en' ? 'Language switcher' : 'Chọn ngôn ngữ'}
            >
              <Link
                href={viHref}
                className={`px-2.5 py-2 transition ${
                  locale === 'vi'
                    ? 'bg-vioba-purple text-white'
                    : 'text-vioba-ink hover:bg-vioba-lavender/60'
                }`}
              >
                VI
              </Link>
              <Link
                href={enHref}
                className={`px-2.5 py-2 transition ${
                  locale === 'en'
                    ? 'bg-vioba-purple text-white'
                    : 'text-vioba-ink hover:bg-vioba-lavender/60'
                }`}
              >
                EN
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="inline-flex rounded-lg border border-[#dfd0bf] bg-white p-2 text-vioba-purple lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#eadbc9] bg-vioba-sand px-5 py-4 lg:hidden"
          >
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3.5 py-2.5 text-base font-bold ${
                      active
                        ? 'bg-vioba-purple text-white'
                        : 'text-vioba-ink hover:bg-vioba-lavender/60'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        ) : null}
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} locale={locale} />
    </>
  );
}

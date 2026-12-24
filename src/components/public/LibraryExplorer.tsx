'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Mail,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import {
  findTopicTerm,
  findTypeTerm,
  getChildTopicTerms,
  getChildTypeTerms,
  getParentTopicTerms,
  getParentTypeTerms,
  getTermLabel,
  matchesTopicFilter,
  matchesTypeFilter,
} from '@/lib/library-taxonomies';
import type { ResourceDoc } from '@/types/cms';
import { ResourceCard } from './Cards';

const PAGE_SIZE = 12;

export function LibraryExplorer({
  resources,
  locale,
}: {
  resources: ResourceDoc[];
  locale: Locale;
}) {
  const isEn = locale === 'en';
  const contactHref = isEn ? '/en/contact' : '/lien-he';

  const [typeSlug, setTypeSlug] = useState<string>('all');
  const [topicSlug, setTopicSlug] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'title'>('newest');
  const [page, setPage] = useState(1);

  const parentTypes = useMemo(() => getParentTypeTerms(), []);
  const parentTopics = useMemo(() => getParentTopicTerms(), []);

  // Determine active parent type so sub-type chips stay visible when a child type is selected
  const activeParentTypeSlug = useMemo(() => {
    if (typeSlug === 'all') return null;
    const term = findTypeTerm(typeSlug);
    return term?.parentSlug || typeSlug;
  }, [typeSlug]);

  const childTypes = useMemo(
    () => (activeParentTypeSlug ? getChildTypeTerms(activeParentTypeSlug) : []),
    [activeParentTypeSlug],
  );

  // Live counts for Type pills (independent of selected type so users see availability)
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { all: resources.length };
    for (const parent of parentTypes) {
      counts[parent.slug] = resources.filter((res) => matchesTypeFilter(res, parent.slug)).length;
      for (const child of getChildTypeTerms(parent.slug)) {
        counts[child.slug] = resources.filter((res) => matchesTypeFilter(res, child.slug)).length;
      }
    }
    return counts;
  }, [resources, parentTypes]);

  // Live counts for Topic dropdown options
  const topicCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const parent of parentTopics) {
      counts[parent.slug] = resources.filter((res) => matchesTopicFilter(res, parent.slug)).length;
      for (const child of getChildTopicTerms(parent.slug)) {
        counts[child.slug] = resources.filter((res) => matchesTopicFilter(res, child.slug)).length;
      }
    }
    return counts;
  }, [resources, parentTopics]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = resources.filter((res) => {
      if (!matchesTypeFilter(res, typeSlug)) return false;
      if (!matchesTopicFilter(res, topicSlug)) return false;
      if (!q) return true;
      const loc = isEn && res.en.enabled ? res.en : res.vi;
      return (
        loc.title.toLowerCase().includes(q) ||
        loc.excerpt.toLowerCase().includes(q) ||
        ((isEn && res.enAuthor) || res.author || '').toLowerCase().includes(q) ||
        (res.tags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    });

    if (sortBy === 'title') {
      return [...list].sort((a, b) => {
        const titleA = (isEn && a.en.enabled ? a.en.title : a.vi.title) || '';
        const titleB = (isEn && b.en.enabled ? b.en.title : b.vi.title) || '';
        return titleA.localeCompare(titleB, isEn ? 'en' : 'vi');
      });
    }

    return [...list].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
  }, [resources, typeSlug, topicSlug, query, sortBy, isEn]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const hasActiveFilters = typeSlug !== 'all' || topicSlug !== 'all' || query.trim().length > 0;

  const handleSelectType = (next: string) => {
    setTypeSlug(next);
    setPage(1);
  };

  const handleSelectTopic = (next: string) => {
    setTopicSlug(next);
    setPage(1);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const handleReset = () => {
    setTypeSlug('all');
    setTopicSlug('all');
    setQuery('');
    setPage(1);
  };

  const selectedTypeTerm = typeSlug !== 'all' ? findTypeTerm(typeSlug) : undefined;
  const selectedTopicTerm = topicSlug !== 'all' ? findTopicTerm(topicSlug) : undefined;

  return (
    <div className="space-y-8">
      {/* Top Bar: Document Type Filter Pills */}
      <div className="space-y-3 rounded-2xl border border-[#ebdfd2] bg-vioba-sand/60 p-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectType('all')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
              typeSlug === 'all'
                ? 'bg-vioba-purple text-white shadow-xs'
                : 'bg-white text-vioba-ink hover:bg-vioba-lavender'
            }`}
          >
            <span>{isEn ? 'All' : 'Tất cả'}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                typeSlug === 'all' ? 'bg-white/20 text-white' : 'bg-vioba-sand text-vioba-muted'
              }`}
            >
              {typeCounts.all}
            </span>
          </button>

          {parentTypes.map((term) => {
            const isSelected = activeParentTypeSlug === term.slug;
            const count = typeCounts[term.slug] ?? 0;
            return (
              <button
                key={term.slug}
                type="button"
                onClick={() => handleSelectType(term.slug)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                  isSelected
                    ? 'bg-vioba-purple text-white shadow-xs'
                    : 'bg-white text-vioba-ink hover:bg-vioba-lavender'
                }`}
              >
                <span>{getTermLabel(term, locale)}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-vioba-sand text-vioba-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-type secondary chips when selected parent has children */}
        {activeParentTypeSlug && childTypes.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#e5d5c3] pt-3 text-xs">
            <span className="font-bold text-vioba-muted">
              {isEn ? 'Sub-type:' : 'Nhóm con:'}
            </span>
            <button
              type="button"
              onClick={() => handleSelectType(activeParentTypeSlug)}
              className={`rounded-lg px-3 py-1.5 font-bold transition ${
                typeSlug === activeParentTypeSlug
                  ? 'bg-vioba-purple/15 text-vioba-purple ring-1 ring-vioba-purple/40'
                  : 'bg-white text-vioba-ink/80 hover:bg-vioba-lavender/60'
              }`}
            >
              {isEn ? 'All in this type' : 'Tất cả trong nhóm'}
            </button>
            {childTypes.map((child) => (
              <button
                key={child.slug}
                type="button"
                onClick={() => handleSelectType(child.slug)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                  typeSlug === child.slug
                    ? 'bg-vioba-purple/15 text-vioba-purple ring-1 ring-vioba-purple/40'
                    : 'bg-white text-vioba-ink/80 hover:bg-vioba-lavender/60'
                }`}
              >
                <span>{getTermLabel(child, locale)}</span>
                <span className="text-vioba-muted">({typeCounts[child.slug] ?? 0})</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Main 12-Column Grid: Left Results + Right Sticky Search & Topic Sidebar */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Results Column */}
        <div className="order-2 space-y-6 lg:order-1 lg:col-span-9">
          {/* Summary & Sort Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebdfd2] pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-vioba-muted">
                {isEn
                  ? `Showing ${filtered.length} document${filtered.length === 1 ? '' : 's'}`
                  : `Hiển thị ${filtered.length} tài liệu`}
              </p>

              {selectedTypeTerm ? (
                <button
                  type="button"
                  onClick={() => handleSelectType('all')}
                  className="inline-flex items-center gap-1 rounded-full bg-vioba-lavender px-2.5 py-0.5 text-xs font-bold text-vioba-purple transition hover:bg-vioba-lavender/80"
                >
                  {getTermLabel(selectedTypeTerm, locale)}
                  <X className="h-3 w-3" />
                </button>
              ) : null}

              {selectedTopicTerm ? (
                <button
                  type="button"
                  onClick={() => handleSelectTopic('all')}
                  className="inline-flex items-center gap-1 rounded-full bg-vioba-sand px-2.5 py-0.5 text-xs font-bold text-vioba-ink ring-1 ring-[#dfd0bf] transition hover:bg-vioba-lavender/50"
                >
                  {getTermLabel(selectedTopicTerm, locale)}
                  <X className="h-3 w-3" />
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="library-sort" className="font-semibold text-vioba-muted">
                {isEn ? 'Sort:' : 'Sắp xếp:'}
              </label>
              <select
                id="library-sort"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value === 'title' ? 'title' : 'newest');
                  setPage(1);
                }}
                className="rounded-lg border border-[#dfd0bf] bg-white px-2.5 py-1.5 text-sm font-semibold text-vioba-ink outline-none focus:border-vioba-purple"
              >
                <option value="newest">{isEn ? 'Newest' : 'Mới nhất'}</option>
                <option value="title">{isEn ? 'Title A–Z' : 'Tên A–Z'}</option>
              </select>
            </div>
          </div>

          {paginated.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#dfd0bf] bg-vioba-sand/25 px-6 py-14 text-center">
              <p className="text-base font-semibold text-vioba-muted">
                {isEn ? 'No matching resources found.' : 'Chưa tìm thấy tài liệu phù hợp.'}
              </p>
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-4 py-2 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
                >
                  <RotateCcw className="h-4 w-4" />
                  {isEn ? 'Reset filters' : 'Xóa bộ lọc'}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3">
              {paginated.map((res) => (
                <ResourceCard key={res.id} resource={res} locale={locale} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 ? (
            <nav
              aria-label={isEn ? 'Library pagination' : 'Phân trang thư viện'}
              className="flex items-center justify-center gap-2 pt-4"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                aria-label={isEn ? 'Previous page' : 'Trang trước'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfd0bf] bg-white text-vioba-ink transition hover:border-vioba-purple hover:text-vioba-purple disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setPage(pageNum)}
                  aria-current={pageNum === safePage ? 'page' : undefined}
                  className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2.5 text-sm font-bold transition ${
                    pageNum === safePage
                      ? 'bg-vioba-purple text-white'
                      : 'border border-[#dfd0bf] bg-white text-vioba-ink hover:border-vioba-purple hover:text-vioba-purple'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                aria-label={isEn ? 'Next page' : 'Trang sau'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#dfd0bf] bg-white text-vioba-ink transition hover:border-vioba-purple hover:text-vioba-purple disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </nav>
          ) : null}
        </div>

        {/* Sticky Right Sidebar: Search + Topic Filter */}
        <aside className="order-1 space-y-5 lg:sticky lg:top-24 lg:order-2 lg:col-span-3">
          <div className="space-y-4 rounded-2xl border border-[#ebdfd2] bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2 border-b border-[#efe4d6] pb-3 font-heading text-base font-bold text-vioba-purple">
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              <h2>{isEn ? 'Search & Filter' : 'Tìm & Lọc tài liệu'}</h2>
            </div>

            <div>
              <label
                htmlFor="library-search"
                className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-vioba-muted"
              >
                {isEn ? 'Keywords' : 'Từ khóa'}
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-vioba-muted" />
                <input
                  id="library-search"
                  type="search"
                  value={query}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder={isEn ? 'Title, author, tag...' : 'Tên tài liệu, tác giả...'}
                  className="w-full rounded-xl border border-[#dfd0bf] bg-vioba-sand/25 py-2 pr-3 pl-9 text-sm outline-none transition focus:border-vioba-purple focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="library-topic"
                className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-vioba-muted"
              >
                {isEn ? 'Topic' : 'Chủ đề tài liệu'}
              </label>
              <select
                id="library-topic"
                value={topicSlug}
                onChange={(e) => handleSelectTopic(e.target.value)}
                className="w-full rounded-xl border border-[#dfd0bf] bg-vioba-sand/25 px-3 py-2.5 text-sm font-medium text-vioba-ink outline-none transition focus:border-vioba-purple focus:bg-white"
              >
                <option value="all">
                  {isEn ? 'All topics' : 'Tất cả chủ đề'} ({resources.length})
                </option>
                {parentTopics.flatMap((parent) => {
                  const children = getChildTopicTerms(parent.slug);
                  return [
                    <option key={parent.slug} value={parent.slug}>
                      {getTermLabel(parent, locale)} ({topicCounts[parent.slug] ?? 0})
                    </option>,
                    ...children.map((child) => (
                      <option key={child.slug} value={child.slug}>
                        — {getTermLabel(child, locale)} ({topicCounts[child.slug] ?? 0})
                      </option>
                    )),
                  ];
                })}
              </select>
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#dfd0bf] bg-vioba-sand/50 px-3 py-2 text-xs font-bold text-vioba-ink transition hover:border-vioba-purple hover:text-vioba-purple"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {isEn ? 'Reset filters' : 'Xóa bộ lọc'}
              </button>
            ) : null}
          </div>

          {/* Subtle Contact / Contribution CTA */}
          <div className="rounded-2xl border border-[#ebdfd2] bg-vioba-sand/75 p-5">
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-vioba-purple text-white">
              <Mail className="h-4 w-4" />
            </div>
            <h3 className="mt-3 font-heading text-base font-bold text-vioba-purple">
              {isEn ? 'Looking for a resource?' : 'Cần tìm tài liệu chuyên sâu?'}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-vioba-ink/80">
              {isEn
                ? 'Contact VIOBA to request publications, share ageing research, or collaborate on policy briefs.'
                : 'Liên hệ VIOBA để được hỗ trợ cung cấp tài liệu, chia sẻ nghiên cứu hoặc phối hợp xuất bản.'}
            </p>
            <Link
              href={contactHref}
              className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-bold text-vioba-purple hover:text-vioba-coral-dark hover:underline"
            >
              {isEn ? 'Contact VIOBA' : 'Liên hệ VIOBA'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

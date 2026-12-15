'use client';

import { useMemo, useState } from 'react';
import { Search, Tag } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import type { PostDoc, PostKind } from '@/types/cms';
import { PostCard } from './Cards';

const PAGE_SIZE = 9;

export function ArticlesExplorer({
  posts,
  locale,
}: {
  posts: PostDoc[];
  locale: Locale;
}) {
  const isEn = locale === 'en';
  const [kindFilter, setKindFilter] = useState<'all' | PostKind>('all');
  const [tagFilter, setTagFilter] = useState<string>('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 14)
      .map(([tag]) => tag);
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (kindFilter !== 'all' && post.postKind !== kindFilter) return false;
      if (tagFilter && !post.tags.includes(tagFilter)) return false;
      if (!q) return true;
      const loc = isEn && post.en.enabled ? post.en : post.vi;
      return (
        loc.title.toLowerCase().includes(q) ||
        loc.excerpt.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, kindFilter, tagFilter, query, isEn]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const tabs: Array<{ id: 'all' | PostKind; label: string }> = [
    { id: 'all', label: isEn ? 'All' : 'Tất cả' },
    { id: 'article', label: isEn ? 'Articles' : 'Bài viết' },
    { id: 'event', label: isEn ? 'Events' : 'Sự kiện' },
  ];

  return (
    <div className="space-y-8">
      {/* Filter Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#ebdfd2] bg-vioba-sand/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setKindFilter(tab.id);
                setPage(1);
              }}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                kindFilter === tab.id
                  ? 'bg-vioba-purple text-white'
                  : 'bg-white text-vioba-ink hover:bg-vioba-lavender'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-vioba-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder={isEn ? 'Filter by title or tag...' : 'Lọc theo tiêu đề, chủ đề...'}
            className="w-full rounded-xl border border-[#dfd0bf] bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-vioba-purple"
          />
        </div>
      </div>

      {/* Popular Tags */}
      {topTags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-vioba-muted">
            <Tag className="h-3.5 w-3.5 text-vioba-purple" />
            {isEn ? 'Topics:' : 'Chủ đề:'}
          </span>
          {topTags.map((tag) => {
            const active = tagFilter === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  setTagFilter(active ? '' : tag);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'bg-vioba-coral text-white'
                    : 'bg-vioba-lavender/70 text-vioba-purple hover:bg-vioba-lavender'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Grid */}
      {paginated.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#dfd0bf] py-12 text-center text-base text-vioba-muted">
          {isEn ? 'No matching articles found.' : 'Chưa tìm thấy bài viết phù hợp.'}
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      )}

      {/* Working Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2 pt-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                setPage(num);
                window.scrollTo({ top: 240, behavior: 'smooth' });
              }}
              className={`h-10 min-w-10 rounded-xl px-3 text-sm font-bold transition ${
                safePage === num
                  ? 'bg-vioba-purple text-white'
                  : 'border border-[#dfd0bf] bg-white text-vioba-ink hover:bg-vioba-sand'
              }`}
            >
              {num}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

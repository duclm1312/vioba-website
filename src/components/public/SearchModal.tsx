'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Search, X } from 'lucide-react';
import type { Locale } from '@/lib/i18n';

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta?: {
    title?: string;
  };
}

interface PagefindSearchResponse {
  results: Array<{
    id: string;
    data: () => Promise<PagefindResultData>;
  }>;
}

interface PagefindInstance {
  init?: () => Promise<void>;
  search: (query: string) => Promise<PagefindSearchResponse>;
}

export function SearchModal({
  open,
  onClose,
  locale,
}: {
  open: boolean;
  onClose: () => void;
  locale: Locale;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PagefindResultData[]>([]);
  const [loading, setLoading] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const pagefindRef = useRef<PagefindInstance | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 50);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !query.trim()) {
      setResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        if (!pagefindRef.current) {
          const dynamicImport = new Function('p', 'return import(p)') as (
            p: string
          ) => Promise<PagefindInstance>;
          const pf = await dynamicImport('/pagefind/pagefind.js');
          if (pf.init) await pf.init();
          pagefindRef.current = pf;
        }
        const searchRes = await pagefindRef.current.search(query.trim());
        const items = await Promise.all(
          searchRes.results.slice(0, 8).map((r) => r.data())
        );
        if (!cancelled) {
          setResults(items);
          setUnavailable(false);
        }
      } catch {
        if (!cancelled) {
          setUnavailable(true);
          setResults([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  const isEn = locale === 'en';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Search website' : 'Tìm kiếm nội dung'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-vioba-lavender px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-vioba-purple" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search articles, courses, library resources...'
                : 'Tìm bài viết, khóa học, tài liệu...'
            }
            className="w-full text-base text-vioba-ink outline-none placeholder:text-gray-400"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close search' : 'Đóng tìm kiếm'}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-vioba-sand hover:text-vioba-purple"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-vioba-muted">
              <Loader2 className="h-4 w-4 animate-spin text-vioba-purple" />
              {isEn ? 'Searching...' : 'Đang tìm kiếm...'}
            </div>
          ) : unavailable ? (
            <p className="py-6 text-center text-sm text-vioba-muted">
              {isEn
                ? 'Static search index is generated on production builds (npm run build:full).'
                : 'Chỉ mục tìm kiếm tĩnh được tạo khi build production (npm run build:full).'}
            </p>
          ) : !query.trim() ? (
            <p className="py-6 text-center text-sm text-vioba-muted">
              {isEn
                ? 'Type keywords such as Alzheimer, AI, nutrition, or ageing...'
                : 'Nhập từ khóa như Alzheimer, AI, người cao tuổi, Nghị quyết 80...'}
            </p>
          ) : results.length === 0 ? (
            <p className="py-6 text-center text-sm text-vioba-muted">
              {isEn ? 'No matching results found.' : 'Không tìm thấy kết quả phù hợp.'}
            </p>
          ) : (
            <ul className="divide-y divide-vioba-lavender/60">
              {results.map((item, idx) => (
                <li key={idx}>
                  <Link
                    href={item.url}
                    onClick={onClose}
                    className="block rounded-xl px-3 py-3 transition hover:bg-vioba-sand"
                  >
                    <p className="font-heading text-base font-bold text-vioba-purple">
                      {item.meta?.title || item.url}
                    </p>
                    <p
                      className="mt-1 text-sm leading-relaxed text-vioba-ink/80 [&_mark]:rounded [&_mark]:bg-vioba-sun/50 [&_mark]:px-0.5"
                      dangerouslySetInnerHTML={{ __html: item.excerpt }}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

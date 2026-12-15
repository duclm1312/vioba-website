'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Locale } from '@/lib/i18n';
import type { ResourceDoc } from '@/types/cms';
import { ResourceCard } from './Cards';

export function LibraryExplorer({
  resources,
  locale,
}: {
  resources: ResourceDoc[];
  locale: Locale;
}) {
  const isEn = locale === 'en';
  const [typeFilter, setTypeFilter] = useState<'all' | ResourceDoc['resourceType']>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return resources.filter((res) => {
      if (typeFilter !== 'all' && res.resourceType !== typeFilter) return false;
      if (!q) return true;
      const loc = isEn && res.en.enabled ? res.en : res.vi;
      return (
        loc.title.toLowerCase().includes(q) ||
        loc.excerpt.toLowerCase().includes(q) ||
        (res.author || '').toLowerCase().includes(q)
      );
    });
  }, [resources, typeFilter, query, isEn]);

  const tabs: Array<{ id: 'all' | ResourceDoc['resourceType']; label: string }> = [
    { id: 'all', label: isEn ? 'All' : 'Tất cả' },
    { id: 'report', label: isEn ? 'Reports' : 'Báo cáo' },
    { id: 'guide', label: isEn ? 'Guides' : 'Hướng dẫn' },
    { id: 'policy', label: isEn ? 'Policies' : 'Chính sách' },
    { id: 'publication', label: isEn ? 'Publications' : 'Ấn phẩm' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#ebdfd2] bg-vioba-sand/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
                typeFilter === tab.id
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isEn ? 'Search publications...' : 'Tìm kiếm tài liệu...'}
            className="w-full rounded-xl border border-[#dfd0bf] bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-vioba-purple"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#dfd0bf] py-12 text-center text-base text-vioba-muted">
          {isEn ? 'No matching resources found.' : 'Chưa tìm thấy tài liệu phù hợp.'}
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((res) => (
            <ResourceCard key={res.id} resource={res} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, FileText, Maximize2, Minimize2 } from 'lucide-react';
import { resolveDocumentEmbed } from '@/lib/embed';
import type { Locale } from '@/lib/i18n';

export interface DocumentEmbedItem {
  url: string;
  title?: string;
  format?: string;
}

export function DocumentEmbedViewer({
  items,
  url,
  title,
  format,
  height,
  locale = 'vi',
}: {
  items?: DocumentEmbedItem[];
  url?: string;
  title?: string;
  format?: string;
  height?: number;
  locale?: Locale;
}) {
  const isEn = locale === 'en';
  const normalizedItems: DocumentEmbedItem[] =
    items && items.length > 0
      ? items.filter((item) => Boolean(item.url?.trim()))
      : url?.trim()
        ? [{ url: url.trim(), title, format }]
        : [];

  const [activeIdx, setActiveIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded]);

  if (normalizedItems.length === 0) return null;

  const safeIdx = activeIdx < normalizedItems.length ? activeIdx : 0;
  const activeItem = normalizedItems[safeIdx];
  const resolved = resolveDocumentEmbed(activeItem.url, activeItem.format);
  const displayTitle =
    activeItem.title ||
    (isEn ? 'Embedded Document' : 'Tài liệu đính kèm');
  const showFormatBadge =
    resolved.format && resolved.format.toLowerCase() !== resolved.provider.toLowerCase();

  const containerClass = expanded
    ? 'fixed inset-0 z-50 flex flex-col bg-[#1b1124]/95 p-3 backdrop-blur-sm sm:p-6'
    : 'overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-sm';

  const cardInnerClass = expanded
    ? 'flex flex-1 flex-col overflow-hidden rounded-2xl border border-white/15 bg-white shadow-2xl'
    : 'flex flex-col';

  const customIframeStyle =
    !expanded && height && Number.isFinite(height) && height >= 240
      ? { height: `${Math.round(height)}px` }
      : undefined;

  return (
    <div className={containerClass}>
      <div className={cardInnerClass}>
        {/* Multi-file tabs when more than one document is attached */}
        {normalizedItems.length > 1 ? (
          <div
            role="tablist"
            aria-label={isEn ? 'Attached documents' : 'Danh sách tài liệu'}
            className="flex flex-wrap gap-1.5 border-b border-[#ebdfd2] bg-vioba-sand/50 px-4 py-2.5"
          >
            {normalizedItems.map((item, idx) => {
              const isSelected = idx === safeIdx;
              const tabLabel =
                item.title ||
                (isEn ? `Document ${idx + 1}` : `Tài liệu ${idx + 1}`);
              return (
                <button
                  key={`${item.url}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIdx(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    isSelected
                      ? 'bg-vioba-purple text-white shadow-2xs'
                      : 'bg-white text-vioba-ink/80 hover:bg-vioba-lavender/60 hover:text-vioba-purple'
                  }`}
                >
                  {tabLabel}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebdfd2] bg-vioba-sand/75 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <div className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-vioba-purple text-white">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-vioba-ink" title={displayTitle}>
                {displayTitle}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span className="inline-block rounded bg-vioba-lavender px-1.5 py-0.5 text-[11px] font-bold text-vioba-purple">
                  {resolved.provider}
                </span>
                {showFormatBadge ? (
                  <span className="inline-block rounded bg-white px-1.5 py-0.5 text-[11px] font-semibold text-vioba-muted ring-1 ring-[#e3d5ea]">
                    {resolved.format}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {resolved.embeddable ? (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-label={
                  expanded
                    ? isEn
                      ? 'Exit fullscreen viewer'
                      : 'Thu nhỏ trình xem'
                    : isEn
                      ? 'Expand viewer'
                      : 'Mở rộng toàn màn hình'
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd0bf] bg-white px-3 py-1.5 text-xs font-bold text-vioba-ink transition hover:border-vioba-purple hover:text-vioba-purple"
              >
                {expanded ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Close' : 'Thu nhỏ'}</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">
                      {isEn ? 'Expand' : 'Mở rộng'}
                    </span>
                  </>
                )}
              </button>
            ) : null}

            <a
              href={resolved.openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-vioba-coral px-3 py-1.5 text-xs font-bold text-white transition hover:bg-vioba-coral-dark"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{isEn ? 'Open in new tab' : 'Mở trong tab mới'}</span>
            </a>
          </div>
        </div>

        {/* Viewer Body */}
        {resolved.embeddable && resolved.embedUrl ? (
          <div
            style={customIframeStyle}
            className={
              expanded
                ? 'relative flex-1 bg-[#f5f2f7]'
                : customIframeStyle
                  ? 'relative w-full bg-[#f5f2f7]'
                  : 'relative h-[520px] w-full bg-[#f5f2f7] sm:h-[680px] lg:h-[760px]'
            }
          >
            <iframe
              key={resolved.embedUrl}
              src={resolved.embedUrl}
              title={displayTitle}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              className="h-full w-full border-0"
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 bg-vioba-sand/30 px-6 py-12 text-center">
            <FileText className="h-10 w-10 text-vioba-purple/60" />
            <p className="max-w-md text-sm leading-relaxed text-vioba-ink/85">
              {isEn
                ? 'Inline preview is not available for this link format. You can open or download the document directly.'
                : 'Liên kết này chưa hỗ trợ xem trực tiếp trên trang. Bạn có thể mở tài liệu trong tab mới để xem hoặc tải về.'}
            </p>
            <a
              href={resolved.openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
            >
              <ExternalLink className="h-4 w-4" />
              {isEn ? 'Open document' : 'Mở tài liệu'}
            </a>
          </div>
        )}

        {/* Footer fallback helper */}
        {resolved.embeddable ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ebdfd2] bg-vioba-sand/35 px-4 py-2 text-xs text-vioba-muted sm:px-5">
            <span>
              {isEn
                ? 'Having trouble viewing the preview?'
                : 'Không xem được bản xem trước trên trình duyệt?'}
            </span>
            <a
              href={resolved.openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-vioba-purple hover:underline"
            >
              {isEn ? 'Open original file' : 'Mở file gốc trực tiếp'}
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ) : null}
      </div>
    </div>
  );
}

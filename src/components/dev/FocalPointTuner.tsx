'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Copy, Crosshair, RotateCcw, X } from 'lucide-react';
import { ADMIN_BASE_PATH } from '@/lib/admin-routes';
import { extractMediaKey } from '@/lib/media';
import type { FocalPoint } from '@/types/cms';

const STORAGE_KEY = 'vioba-focal-overrides-v1';

interface MarkerState {
  key: string;
  x: number;
  y: number;
  clientX: number;
  clientY: number;
}

function parseSavedOverrides(raw: string | null): Record<string, FocalPoint> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const valid: Record<string, FocalPoint> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (
        value &&
        typeof value === 'object' &&
        typeof (value as FocalPoint).x === 'number' &&
        typeof (value as FocalPoint).y === 'number' &&
        Number.isFinite((value as FocalPoint).x) &&
        Number.isFinite((value as FocalPoint).y)
      ) {
        valid[key] = {
          x: Math.max(0, Math.min(100, Math.round((value as FocalPoint).x))),
          y: Math.max(0, Math.min(100, Math.round((value as FocalPoint).y))),
        };
      }
    }
    return valid;
  } catch {
    return {};
  }
}

export function FocalPointTuner() {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, FocalPoint>>({});
  const [marker, setMarker] = useState<MarkerState | null>(null);
  const [copied, setCopied] = useState(false);

  const overridesRef = useRef<Record<string, FocalPoint>>({});
  const draggingImgRef = useRef<HTMLImageElement | null>(null);
  const originalPositionsRef = useRef<Map<HTMLImageElement, string>>(new Map());
  const suppressClickRef = useRef(false);
  const uiRootRef = useRef<HTMLDivElement | null>(null);

  const applyPointToKey = useCallback((key: string, point: FocalPoint) => {
    const pos = `${point.x}% ${point.y}%`;
    const matching = document.querySelectorAll<HTMLImageElement>('img[data-focal-key]');
    matching.forEach((el) => {
      if (el.dataset.focalKey === key) {
        if (!originalPositionsRef.current.has(el)) {
          originalPositionsRef.current.set(el, el.style.objectPosition);
        }
        if (el.style.objectPosition !== pos) {
          el.style.objectPosition = pos;
        }
      }
    });
  }, []);

  const applyAllOverrides = useCallback(
    (map: Record<string, FocalPoint>) => {
      const entries = Object.entries(map);
      if (entries.length === 0) return;
      for (const [key, point] of entries) {
        applyPointToKey(key, point);
      }
    },
    [applyPointToKey],
  );

  // Load persisted overrides on mount and keep them applied across DOM mutations
  useEffect(() => {
    let saved: Record<string, FocalPoint> = {};
    try {
      saved = parseSavedOverrides(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      saved = {};
    }

    overridesRef.current = saved;
    setOverrides(saved);
    applyAllOverrides(saved);

    const observer = new MutationObserver(() => {
      if (Object.keys(overridesRef.current).length > 0) {
        applyAllOverrides(overridesRef.current);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [applyAllOverrides]);

  // Re-apply saved overrides on client-side route transitions
  useEffect(() => {
    if (Object.keys(overridesRef.current).length > 0) {
      applyAllOverrides(overridesRef.current);
    }
  }, [pathname, applyAllOverrides]);

  const updateFromPointer = useCallback(
    (img: HTMLImageElement, clientX: number, clientY: number) => {
      const rect = img.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const x = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
      const y = Math.max(0, Math.min(100, Math.round(((clientY - rect.top) / rect.height) * 100)));
      const key = img.dataset.focalKey || extractMediaKey(img.src);
      if (!key) return;

      const point: FocalPoint = { x, y };
      applyPointToKey(key, point);

      const next = { ...overridesRef.current, [key]: point };
      overridesRef.current = next;
      setOverrides(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota or private-mode errors
      }

      setMarker({
        key,
        x,
        y,
        clientX: rect.left + (x / 100) * rect.width,
        clientY: rect.top + (y / 100) * rect.height,
      });
    },
    [applyPointToKey],
  );

  useEffect(() => {
    if (active) {
      document.body.dataset.focalTuner = 'on';
    } else {
      delete document.body.dataset.focalTuner;
      setMarker(null);
    }
    window.dispatchEvent(new CustomEvent('vioba-focal-tuner-change', { detail: { active } }));

    return () => {
      delete document.body.dataset.focalTuner;
      window.dispatchEvent(
        new CustomEvent('vioba-focal-tuner-change', { detail: { active: false } }),
      );
    };
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (uiRootRef.current?.contains(e.target as Node | null)) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const img =
        target instanceof HTMLImageElement && target.dataset.focalImg === 'true'
          ? target
          : null;
      if (!img) return;

      e.preventDefault();
      e.stopPropagation();
      draggingImgRef.current = img;
      suppressClickRef.current = true;
      updateFromPointer(img, e.clientX, e.clientY);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const img = draggingImgRef.current;
      if (!img) return;
      e.preventDefault();
      updateFromPointer(img, e.clientX, e.clientY);
    };

    const handlePointerUp = () => {
      if (!draggingImgRef.current) return;
      draggingImgRef.current = null;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 50);
    };

    const handleClickCapture = (e: MouseEvent) => {
      if (uiRootRef.current?.contains(e.target as Node | null)) return;
      const target = e.target as HTMLElement | null;
      const isFocalImg =
        target instanceof HTMLImageElement && target.dataset.focalImg === 'true';

      if (suppressClickRef.current || isFocalImg) {
        e.preventDefault();
        e.stopPropagation();
        suppressClickRef.current = false;
      }
    };

    const handleScroll = () => {
      setMarker(null);
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('pointermove', handlePointerMove, true);
    document.addEventListener('pointerup', handlePointerUp, true);
    document.addEventListener('click', handleClickCapture, true);
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('pointermove', handlePointerMove, true);
      document.removeEventListener('pointerup', handlePointerUp, true);
      document.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('scroll', handleScroll);
      draggingImgRef.current = null;
    };
  }, [active, updateFromPointer]);

  const handleCopy = async () => {
    const entries = Object.entries(overrides)
      .map(([key, pt]) => `  '${key}': { x: ${pt.x}, y: ${pt.y} },`)
      .join('\n');
    if (!entries) return;

    try {
      await navigator.clipboard.writeText(entries);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permissions are denied
    }
  };

  const handleReset = () => {
    originalPositionsRef.current.forEach((origPos, el) => {
      el.style.objectPosition = origPos;
    });
    originalPositionsRef.current.clear();
    overridesRef.current = {};
    setOverrides({});
    setMarker(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const overrideEntries = Object.entries(overrides);
  const savedCount = overrideEntries.length;

  if (pathname?.startsWith(ADMIN_BASE_PATH)) {
    return null;
  }

  return (
    <>
      {active && marker ? (
        <div
          aria-hidden="true"
          style={{ left: marker.clientX, top: marker.clientY }}
          className="pointer-events-none fixed z-[9998] -translate-x-1/2 -translate-y-1/2"
        >
          <div className="h-5 w-5 rounded-full border-2 border-white bg-vioba-coral shadow-md ring-2 ring-black/40" />
          <span className="mt-1.5 inline-block whitespace-nowrap rounded bg-black/85 px-2 py-0.5 font-mono text-[11px] font-bold text-vioba-sun shadow">
            {marker.x}%, {marker.y}%
          </span>
        </div>
      ) : null}

      <div ref={uiRootRef} className="fixed right-4 bottom-4 z-[9999]">
        {!active ? (
          <button
            type="button"
            onClick={() => setActive(true)}
            className="inline-flex items-center gap-2 rounded-full border border-vioba-sun/60 bg-[#251334]/95 px-4 py-2.5 text-xs font-bold text-white shadow-lg backdrop-blur-xs transition hover:bg-[#351b4b]"
          >
            <Crosshair className="h-4 w-4 text-vioba-sun" />
            <span>
              Focal Point Mode{savedCount > 0 ? ` (${savedCount} saved)` : ''}
            </span>
          </button>
        ) : (
          <div className="w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-[#1e1229]/95 p-4 text-white shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Crosshair className="h-4 w-4 text-vioba-sun" />
                <span className="text-sm font-bold">Focal Point Tuner (Dev)</span>
              </div>
              <button
                type="button"
                onClick={() => setActive(false)}
                aria-label="Close focal point tuner"
                className="rounded-lg p-1 text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-white/75">
              Click or drag any yellow-outlined photo to adjust its focal point. Adjustments
              persist across F5 in this browser; click <strong>Copy Overrides</strong> to save
              permanently into <code className="text-vioba-sun">src/lib/media.ts</code>.
            </p>

            {savedCount > 0 ? (
              <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto rounded-xl bg-black/35 p-2.5 font-mono text-[11px]">
                {overrideEntries.map(([key, pt]) => (
                  <div key={key} className="flex items-center justify-between gap-2">
                    <span className="truncate text-white/85" title={key}>
                      {key}
                    </span>
                    <span className="shrink-0 font-bold text-vioba-sun">
                      {pt.x}%, {pt.y}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-white/20 px-3 py-2.5 text-center text-xs text-white/60">
                No adjustments recorded yet.
              </div>
            )}

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                disabled={savedCount === 0}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-vioba-coral px-3 py-2 text-xs font-bold text-white transition hover:bg-vioba-coral-dark disabled:cursor-not-allowed disabled:opacity-45"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Overrides'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={savedCount === 0}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

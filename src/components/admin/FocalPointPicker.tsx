'use client';

import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Crosshair, RotateCcw } from 'lucide-react';
import type { FocalPoint } from '@/types/cms';

export interface FocalPointPickerProps {
  imageUrl: string;
  value: FocalPoint;
  onChange: (next: FocalPoint) => void;
  showAspectPreviews?: boolean;
  inheritedValue?: FocalPoint;
  onResetToInherited?: () => void;
}

function clampPercent(val: number): number {
  if (!Number.isFinite(val)) return 50;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function FocalPointPicker({
  imageUrl,
  value,
  onChange,
  showAspectPreviews = false,
  inheritedValue,
  onResetToInherited,
}: FocalPointPickerProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const safePoint: FocalPoint = {
    x: clampPercent(value.x),
    y: clampPercent(value.y),
  };

  const updateFromClientCoords = (clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = clampPercent(((clientX - rect.left) / rect.width) * 100);
    const y = clampPercent(((clientY - rect.top) / rect.height) * 100);
    onChange({ x, y });
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientCoords(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    e.preventDefault();
    updateFromClientCoords(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const objectPosition = `${safePoint.x}% ${safePoint.y}%`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-vioba-purple">
          <Crosshair className="h-3.5 w-3.5" />
          <span>Focal Point (click or drag on image)</span>
        </div>
        <span className="rounded-md bg-vioba-lavender/70 px-2 py-0.5 font-mono text-[11px] font-bold text-vioba-purple-dark">
          {safePoint.x}%, {safePoint.y}%
        </span>
      </div>

      {/* Interactive Stage */}
      <div
        ref={stageRef}
        role="application"
        aria-label="Focal point selector"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative cursor-crosshair select-none overflow-hidden rounded-xl border border-[#d8c8e2] bg-[#f4eef8] touch-none"
      >
        <img
          src={imageUrl}
          alt="Focal point target"
          draggable={false}
          className="block max-h-80 w-full object-contain pointer-events-none"
        />

        <div
          aria-hidden="true"
          style={{ left: `${safePoint.x}%`, top: `${safePoint.y}%` }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
        >
          <div className="h-6 w-6 rounded-full border-2 border-white bg-vioba-coral/90 shadow-md ring-2 ring-black/45" />
          <div className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        </div>
      </div>

      {/* Presets and Numeric Fine-tuning */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Top (50, 20)', point: { x: 50, y: 20 } },
            { label: 'Portrait (50, 28)', point: { x: 50, y: 28 } },
            { label: 'Center (50, 50)', point: { x: 50, y: 50 } },
          ].map((preset) => {
            const isSelected =
              safePoint.x === preset.point.x && safePoint.y === preset.point.y;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => onChange(preset.point)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  isSelected
                    ? 'bg-vioba-purple text-white'
                    : 'border border-[#d8c8e2] bg-white text-vioba-ink hover:bg-vioba-lavender/50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}

          {onResetToInherited ? (
            <button
              type="button"
              onClick={onResetToInherited}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d8c8e2] bg-vioba-sand/60 px-2.5 py-1 text-[11px] font-bold text-vioba-purple hover:bg-vioba-sand"
            >
              <RotateCcw className="h-3 w-3" />
              Reset to Media Default
              {inheritedValue ? ` (${inheritedValue.x}%, ${inheritedValue.y}%)` : ''}
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="flex items-center gap-1 font-semibold text-vioba-muted">
            X
            <input
              type="number"
              min={0}
              max={100}
              value={safePoint.x}
              onChange={(e) =>
                onChange({ x: clampPercent(Number(e.target.value)), y: safePoint.y })
              }
              className="w-14 rounded-lg border border-[#d8c8e2] bg-white px-2 py-1 font-mono text-xs text-vioba-ink outline-none focus:border-vioba-purple"
            />
          </label>
          <label className="flex items-center gap-1 font-semibold text-vioba-muted">
            Y
            <input
              type="number"
              min={0}
              max={100}
              value={safePoint.y}
              onChange={(e) =>
                onChange({ x: safePoint.x, y: clampPercent(Number(e.target.value)) })
              }
              className="w-14 rounded-lg border border-[#d8c8e2] bg-white px-2 py-1 font-mono text-xs text-vioba-ink outline-none focus:border-vioba-purple"
            />
          </label>
        </div>
      </div>

      {/* Multi-aspect live crop previews */}
      {showAspectPreviews ? (
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
          {[
            { label: 'Hero (16:7)', aspectClass: 'aspect-[16/7]' },
            { label: 'Card (16:10)', aspectClass: 'aspect-[16/10]' },
            { label: 'Banner (21:9)', aspectClass: 'aspect-[21/9]' },
          ].map((preview) => (
            <div key={preview.label} className="space-y-1">
              <div
                className={`${preview.aspectClass} w-full overflow-hidden rounded-lg border border-[#e3d5ea] bg-[#faf8fc]`}
              >
                <img
                  src={imageUrl}
                  alt={preview.label}
                  style={{ objectPosition }}
                  className="h-full w-full object-cover"
                />
              </div>
              <p className="text-[11px] font-semibold text-vioba-muted">
                {preview.label}
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

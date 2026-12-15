import type { FocalPoint, MediaRef } from '@/types/cms';

/**
 * Site-wide focal point overrides keyed by stable filename substrings
 * (for example, `'DSC_8445-2-scaled'`).
 *
 * When a CMS document already specifies `featuredImage.focalPoint`, that
 * per-document value takes priority over this map.
 */
export const FOCAL_POINT_OVERRIDES: Record<string, FocalPoint> = {
  'DSC_8445-2-scaled': { x: 50, y: 22 },
  'lifelong-learning-reading': { x: 50, y: 28 },
  'Mind-Body-class-March-2026-1-scaled': { x: 50, y: 25 },
  'DSC_1838-Enhanced-NR-scaled': { x: 50, y: 22 },
  'DSC_4116-Enhanced-NR-scaled': { x: 45, y: 56 },
  'DSC_4281': { x: 45, y: 54 },
  'core-values-portrait': { x: 52, y: 28 },
  'Vietnam-06342': { x: 60, y: 15 },
};

const DEFAULT_FOCAL_POINT: FocalPoint = { x: 50, y: 25 };

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.max(0, Math.min(100, Math.round(value)));
}

/**
 * Decodes Firebase Storage `%2F` paths and returns a clean filename stem
 * (stripping the migrated `-<8hex>.<ext>` suffix or file extension).
 */
export function extractMediaKey(url: string): string {
  if (!url) return '';
  const withoutQuery = url.split('?')[0].split('#')[0];
  let decoded = withoutQuery;
  try {
    decoded = decodeURIComponent(withoutQuery);
  } catch {
    decoded = withoutQuery;
  }
  const filename = decoded.split('/').pop() || decoded;
  const withoutMigratedHash = filename.replace(/-[0-9a-f]{8}\.[^.]+$/i, '');
  if (withoutMigratedHash !== filename) {
    return withoutMigratedHash;
  }
  return filename.replace(/\.[^.]+$/, '');
}

/**
 * Resolves the focal point `{ x, y }` (0-100%) for an image reference or URL.
 * Priority: explicit `media.focalPoint` > `FOCAL_POINT_OVERRIDES` > `fallback`.
 */
export function getFocalPoint(
  media?: Pick<MediaRef, 'url' | 'focalPoint'> | string | null,
  fallback: FocalPoint = DEFAULT_FOCAL_POINT,
): FocalPoint {
  if (media && typeof media === 'object' && media.focalPoint) {
    return {
      x: clampPercent(media.focalPoint.x),
      y: clampPercent(media.focalPoint.y),
    };
  }

  const url = typeof media === 'string' ? media : media?.url || '';
  if (url) {
    for (const [key, point] of Object.entries(FOCAL_POINT_OVERRIDES)) {
      if (url.includes(key)) {
        return {
          x: clampPercent(point.x),
          y: clampPercent(point.y),
        };
      }
    }
  }

  return {
    x: clampPercent(fallback.x),
    y: clampPercent(fallback.y),
  };
}

/**
 * Formats the resolved focal point as a CSS `object-position` string (`"X% Y%"`).
 */
export function getObjectPosition(
  media?: Pick<MediaRef, 'url' | 'focalPoint'> | string | null,
  fallback: FocalPoint = DEFAULT_FOCAL_POINT,
): string {
  const { x, y } = getFocalPoint(media, fallback);
  return `${x}% ${y}%`;
}

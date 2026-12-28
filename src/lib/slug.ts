/**
 * Converts a Vietnamese or English title into a clean kebab-case URL slug.
 */
export function slugifyVietnamese(input: string): string {
  return input
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Returns true if the string is a valid non-empty lowercase kebab-case slug.
 */
export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

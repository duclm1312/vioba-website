export const ADMIN_BASE_PATH = '/quantri-login';

/**
 * Builds an internal CMS route path under the masked admin base path.
 */
export function adminPath(subpath = ''): string {
  const clean = subpath.replace(/^\/+/, '');
  return clean ? `${ADMIN_BASE_PATH}/${clean}` : ADMIN_BASE_PATH;
}

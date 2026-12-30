import type { EditableCollectionId } from '@/lib/admin-firestore';
import type { AdminRole, BaseContentDoc } from '@/types/cms';

export interface RoleMeta {
  label: string;
  description: string;
  badgeClass: string;
}

export const ROLE_META: Record<AdminRole, RoleMeta> = {
  owner: {
    label: 'Owner',
    description:
      'Full access to content, media, structural pages, site settings, live publishing, and CMS user management.',
    badgeClass: 'bg-vioba-purple/15 text-vioba-purple-dark border-[#dcc8ea]',
  },
  admin: {
    label: 'Admin',
    description:
      'Full access to content, media, structural pages, site settings, and live publishing. Cannot manage CMS users.',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  editor: {
    label: 'Editor',
    description:
      'Create, edit, delete, and publish posts, courses, library resources, and media. Can trigger live site deploys.',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  contributor: {
    label: 'Contributor',
    description:
      'Create and edit own drafts and upload images for drafts. Cannot publish, delete, or trigger live deploys.',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
};

export const ALL_ADMIN_ROLES: AdminRole[] = ['owner', 'admin', 'editor', 'contributor'];

export function canPublishSite(role: AdminRole): boolean {
  return role === 'owner' || role === 'admin' || role === 'editor';
}

export function canManageUsers(role: AdminRole): boolean {
  return role === 'owner';
}

export function canEditStructural(role: AdminRole): boolean {
  return role === 'owner' || role === 'admin';
}

export function canEditMediaMetaOrDelete(role: AdminRole): boolean {
  return role === 'owner' || role === 'admin' || role === 'editor';
}

export function canCreateContent(role: AdminRole, collection: EditableCollectionId): boolean {
  if (collection === 'pages') return canEditStructural(role);
  return true;
}

export function canEditContentDoc(
  role: AdminRole,
  uid: string | undefined,
  collection: EditableCollectionId,
  doc: Pick<BaseContentDoc, 'createdBy' | 'status'>,
): boolean {
  if (collection === 'pages') return canEditStructural(role);
  if (canPublishSite(role)) return true;
  return (
    role === 'contributor' &&
    Boolean(uid) &&
    doc.createdBy === uid &&
    doc.status === 'draft'
  );
}

export function canDeleteContentDoc(
  role: AdminRole,
  collection: EditableCollectionId,
): boolean {
  if (collection === 'pages') return canEditStructural(role);
  return canPublishSite(role);
}

export function canChangePublishStatus(role: AdminRole): boolean {
  return canPublishSite(role);
}

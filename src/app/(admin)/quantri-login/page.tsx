'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  FileText,
  FolderTree,
  GraduationCap,
  Handshake,
  Image as ImageIcon,
  Loader2,
  Newspaper,
  Rocket,
  Settings,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import {
  listCollectionDocs,
  subscribeDeployStatus,
  type EditableCollectionId,
} from '@/lib/admin-firestore';
import { callTriggerPublish, formatCallableError } from '@/lib/admin-functions';
import {
  canEditContentDoc,
  canEditStructural,
  canPublishSite,
} from '@/lib/admin-roles';
import { adminPath } from '@/lib/admin-routes';
import { CONTENT_COLLECTIONS } from '@/lib/collections';
import type {
  BaseContentDoc,
  CategoryDoc,
  DeployStatusDoc,
  MediaDoc,
  PartnerDoc,
  PublishStatus,
} from '@/types/cms';

interface CountSummary {
  total: number;
  published: number;
  draft: number;
}

interface RecentItem {
  id: string;
  collection: EditableCollectionId;
  collectionLabel: string;
  title: string;
  slug: string;
  status: PublishStatus;
  createdBy?: string;
  updatedAt: string;
}

function summarize(docs: Array<{ status?: PublishStatus }>): CountSummary {
  let published = 0;
  let draft = 0;
  for (const d of docs) {
    if (d.status === 'published') published++;
    else if (d.status === 'draft') draft++;
  }
  return { total: docs.length, published, draft };
}

function formatDate(iso: string | undefined): string {
  if (!iso) return 'Unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function statusBadgeClass(status: PublishStatus): string {
  switch (status) {
    case 'published':
      return 'bg-emerald-100 text-emerald-800';
    case 'draft':
      return 'bg-amber-100 text-amber-800';
    case 'archived':
      return 'bg-slate-200 text-slate-700';
  }
}

export default function AdminDashboardPage() {
  const { user, adminProfile } = useAdminAuth();
  const role = adminProfile?.role || 'contributor';
  const allowStructural = canEditStructural(role);
  const allowPublish = canPublishSite(role);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [counts, setCounts] = useState<{
    posts: CountSummary;
    courses: CountSummary;
    resources: CountSummary;
    pages: CountSummary;
    partners: CountSummary;
    categories: number;
    media: number;
  }>({
    posts: { total: 0, published: 0, draft: 0 },
    courses: { total: 0, published: 0, draft: 0 },
    resources: { total: 0, published: 0, draft: 0 },
    pages: { total: 0, published: 0, draft: 0 },
    partners: { total: 0, published: 0, draft: 0 },
    categories: 0,
    media: 0,
  });
  const [recentItems, setRecentItems] = useState<RecentItem[]>([]);
  const [deployStatus, setDeployStatus] = useState<DeployStatusDoc | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [posts, courses, resources, pages, partners, categories, media] =
          await Promise.all([
            listCollectionDocs<BaseContentDoc>('posts'),
            listCollectionDocs<BaseContentDoc>('courses'),
            listCollectionDocs<BaseContentDoc>('resources'),
            listCollectionDocs<BaseContentDoc>('pages'),
            listCollectionDocs<PartnerDoc>('partners'),
            listCollectionDocs<CategoryDoc>('categories'),
            listCollectionDocs<MediaDoc>('media'),
          ]);

        if (!active) return;

        setCounts({
          posts: summarize(posts),
          courses: summarize(courses),
          resources: summarize(resources),
          pages: summarize(pages),
          partners: summarize(partners),
          categories: categories.length,
          media: media.length,
        });

        const merged: RecentItem[] = [
          ...posts.map((d) => ({
            id: d.id,
            collection: 'posts' as const,
            collectionLabel: CONTENT_COLLECTIONS.posts.singularEn,
            title: d.vi?.title || d.en?.title || d.slug,
            slug: d.slug,
            status: d.status,
            createdBy: d.createdBy,
            updatedAt: d.updatedAt || d.publishedAt || '',
          })),
          ...courses.map((d) => ({
            id: d.id,
            collection: 'courses' as const,
            collectionLabel: CONTENT_COLLECTIONS.courses.singularEn,
            title: d.vi?.title || d.en?.title || d.slug,
            slug: d.slug,
            status: d.status,
            createdBy: d.createdBy,
            updatedAt: d.updatedAt || d.publishedAt || '',
          })),
          ...resources.map((d) => ({
            id: d.id,
            collection: 'resources' as const,
            collectionLabel: CONTENT_COLLECTIONS.resources.singularEn,
            title: d.vi?.title || d.en?.title || d.slug,
            slug: d.slug,
            status: d.status,
            createdBy: d.createdBy,
            updatedAt: d.updatedAt || d.publishedAt || '',
          })),
          ...(allowStructural
            ? pages.map((d) => ({
                id: d.id,
                collection: 'pages' as const,
                collectionLabel: CONTENT_COLLECTIONS.pages.singularEn,
                title: d.vi?.title || d.en?.title || d.slug,
                slug: d.slug,
                status: d.status,
                createdBy: d.createdBy,
                updatedAt: d.updatedAt || d.publishedAt || '',
              }))
            : []),
        ];

        merged.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        setRecentItems(merged.slice(0, 8));
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load dashboard metrics from Firestore.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    const unsub = subscribeDeployStatus(
      (data) => setDeployStatus(data),
      () => setDeployStatus(null),
    );

    return () => {
      active = false;
      unsub();
    };
  }, [allowStructural]);

  const isDeployInProgress =
    deployStatus?.status === 'queued' || deployStatus?.status === 'building';

  const handlePublish = async () => {
    setPublishing(true);
    setPublishError(null);
    setPublishNotice(null);
    try {
      const result = await callTriggerPublish();
      setPublishNotice(`Queued by ${result.triggeredBy}.`);
    } catch (err) {
      setPublishError(formatCallableError(err, 'Unable to trigger publish.'));
    } finally {
      setPublishing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading Firestore overview...
      </div>
    );
  }

  const statCards = [
    {
      href: adminPath('posts'),
      label: 'Posts & News',
      icon: Newspaper,
      total: counts.posts.total,
      detail: `${counts.posts.published} published, ${counts.posts.draft} draft`,
      structuralOnly: false,
    },
    {
      href: adminPath('courses'),
      label: 'Courses',
      icon: GraduationCap,
      total: counts.courses.total,
      detail: `${counts.courses.published} published, ${counts.courses.draft} draft`,
      structuralOnly: false,
    },
    {
      href: adminPath('resources'),
      label: 'Library Resources',
      icon: BookOpen,
      total: counts.resources.total,
      detail: `${counts.resources.published} published, ${counts.resources.draft} draft`,
      structuralOnly: false,
    },
    {
      href: adminPath('pages'),
      label: 'Static Pages',
      icon: FileText,
      total: counts.pages.total,
      detail: `${counts.pages.published} published, ${counts.pages.draft} draft`,
      structuralOnly: true,
    },
    {
      href: adminPath('partners'),
      label: 'Partners',
      icon: Handshake,
      total: counts.partners.total,
      detail: `${counts.partners.published} active`,
      structuralOnly: true,
    },
    {
      href: adminPath('categories'),
      label: 'Categories',
      icon: FolderTree,
      total: counts.categories,
      detail: 'Across posts, courses, library',
      structuralOnly: true,
    },
    {
      href: adminPath('media'),
      label: 'Media Library',
      icon: ImageIcon,
      total: counts.media,
      detail: 'WebP assets in Cloud Storage',
      structuralOnly: false,
    },
  ].filter((card) => !card.structuralOnly || allowStructural);

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      <div className="rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-heading text-xl font-bold text-vioba-purple">
              Welcome to VIOBA CMS
            </h2>
            <p className="mt-1 text-sm text-vioba-muted">
              Manage bilingual Vietnamese and English content stored in Cloud Firestore for vioba.org.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={adminPath('posts')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white transition hover:bg-vioba-purple-dark"
            >
              Manage Posts
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href={adminPath('resources')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-purple transition hover:bg-vioba-lavender/50"
            >
              Manage Library
            </Link>
            {allowStructural ? (
              <Link
                href={adminPath('settings')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink transition hover:bg-vioba-sand/60"
              >
                <Settings className="h-3.5 w-3.5" />
                Site Settings
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-[#e3d5ea] bg-white p-5 shadow-2xs transition hover:border-vioba-purple/50 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
                  {card.label}
                </span>
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-vioba-lavender/65 text-vioba-purple transition group-hover:bg-vioba-purple group-hover:text-white">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-vioba-ink">
                {card.total}
              </p>
              <p className="mt-1 text-xs font-semibold text-vioba-muted">
                {card.detail}
              </p>
            </Link>
          );
        })}

        {/* Live deploy status card */}
        <div className="rounded-2xl border border-[#e3d5ea] bg-vioba-sand/55 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Publish Pipeline
            </span>
            <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-vioba-coral">
              {isDeployInProgress ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Rocket className="h-4 w-4" />
              )}
            </div>
          </div>
          <p className="mt-3 font-heading text-2xl font-bold capitalize text-vioba-ink">
            {deployStatus?.status || 'Idle'}
          </p>
          <p className="mt-1 text-xs text-vioba-muted">
            {deployStatus?.triggeredAt
              ? `Last run: ${formatDate(deployStatus.triggeredAt)}${deployStatus.triggeredBy ? ` (${deployStatus.triggeredBy})` : ''}`
              : allowPublish
                ? 'Ready to deploy vioba.org & vn.vioba.org.'
                : 'Drafts are published by Editors or Admins.'}
          </p>
          {deployStatus?.errorMessage ? (
            <p className="mt-1.5 line-clamp-2 text-[11px] font-semibold text-rose-700">
              {deployStatus.errorMessage}
            </p>
          ) : null}
          {publishError ? (
            <p className="mt-1.5 text-[11px] font-semibold text-rose-700">
              {publishError}
            </p>
          ) : null}
          {publishNotice ? (
            <p className="mt-1.5 text-[11px] font-semibold text-emerald-700">
              {publishNotice}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {allowPublish ? (
              <button
                type="button"
                disabled={publishing || isDeployInProgress}
                onClick={() => void handlePublish()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-vioba-coral px-3 py-1.5 text-xs font-bold text-white transition hover:bg-vioba-coral-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {publishing || isDeployInProgress ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Rocket className="h-3 w-3" />
                )}
                {isDeployInProgress ? 'Building...' : 'Publish to Live Site'}
              </button>
            ) : null}
            {deployStatus?.runUrl ? (
              <a
                href={deployStatus.runUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-vioba-purple hover:underline"
              >
                View build log
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {/* Recently updated content */}
      <div className="overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-[#ebdfd2] px-6 py-4">
          <h2 className="font-heading text-lg font-bold text-vioba-ink">
            Recently Updated Content
          </h2>
          <span className="text-xs font-semibold text-vioba-muted">
            Latest 8 entries
          </span>
        </div>

        {recentItems.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-vioba-muted">
            No documents found yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf8fc] text-xs font-bold uppercase tracking-wide text-vioba-muted">
                <tr>
                  <th className="px-6 py-3">Title</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e9f4]">
                {recentItems.map((item) => (
                  <tr key={`${item.collection}-${item.id}`} className="hover:bg-[#faf8fc]/70">
                    <td className="max-w-[280px] px-6 py-3.5 md:max-w-[380px] xl:max-w-[480px]">
                      <Link
                        href={`${adminPath('editor')}?collection=${encodeURIComponent(item.collection)}&id=${encodeURIComponent(item.id)}`}
                        title={item.title}
                        className="line-clamp-2 break-words font-semibold leading-snug text-vioba-ink hover:text-vioba-purple"
                      >
                        {item.title}
                      </Link>
                      <p
                        title={item.slug}
                        className="mt-0.5 truncate text-xs text-vioba-muted"
                      >
                        {item.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block rounded-lg bg-vioba-lavender/65 px-2 py-0.5 text-xs font-bold text-vioba-purple">
                        {item.collectionLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${statusBadgeClass(item.status)}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-vioba-muted">
                      {formatDate(item.updatedAt)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {(() => {
                        const editable = canEditContentDoc(role, user?.uid, item.collection, item);
                        return (
                          <Link
                            href={`${adminPath('editor')}?collection=${encodeURIComponent(item.collection)}&id=${encodeURIComponent(item.id)}`}
                            className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                              editable
                                ? 'border-[#d8c8e2] bg-white text-vioba-purple hover:bg-vioba-purple hover:text-white'
                                : 'border-[#e8dced] bg-[#faf8fc] text-vioba-muted hover:text-vioba-ink'
                            }`}
                          >
                            {editable ? (role === 'contributor' ? 'Edit draft' : 'Edit') : 'View'}
                          </Link>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import {
  createNewContentDoc,
  deleteDocById,
  listCollectionDocs,
  saveDoc,
  type EditableCollectionId,
} from '@/lib/admin-firestore';
import {
  canChangePublishStatus,
  canCreateContent,
  canDeleteContentDoc,
  canEditContentDoc,
  canEditStructural,
} from '@/lib/admin-roles';
import { ADMIN_BASE_PATH, adminPath } from '@/lib/admin-routes';
import { CONTENT_COLLECTIONS } from '@/lib/collections';
import { resolveDocumentEmbed } from '@/lib/embed';
import {
  RESOURCE_TOPIC_TERMS,
  RESOURCE_TYPE_TERMS,
  matchesTopicFilter,
  matchesTypeFilter,
  resolveResourceTypeSlug,
} from '@/lib/library-taxonomies';
import { isValidSlug, slugifyVietnamese } from '@/lib/slug';
import type {
  BaseContentDoc,
  PostDoc,
  PostKind,
  PublishStatus,
  ResourceDoc,
} from '@/types/cms';

type StatusFilter = 'all' | PublishStatus;

const CORE_PAGE_SLUGS = new Set([
  'trang-chu',
  've-chung-toi',
  'dich-vu',
  'lien-he',
  'chinh-sach-su-dung',
  'bai-viet',
  'khoa-hoc',
  'thu-vien',
]);

function formatDate(iso: string | undefined): string {
  if (!iso) return 'Unknown';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getStatusPillClass(status: PublishStatus): string {
  switch (status) {
    case 'published':
      return 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200';
    case 'draft':
      return 'bg-amber-100 text-amber-800 hover:bg-amber-200';
    case 'archived':
      return 'bg-slate-200 text-slate-700 hover:bg-slate-300';
  }
}

function getResourcePrimaryUrl(resource: ResourceDoc): string {
  return (
    resource.embedUrl ||
    resource.externalDownloadUrl ||
    resource.enEmbedUrl ||
    resource.enExternalDownloadUrl ||
    ''
  );
}

export function ContentListManager({
  collection,
}: {
  collection: EditableCollectionId;
}) {
  const router = useRouter();
  const { user, adminProfile } = useAdminAuth();
  const role = adminProfile?.role || 'contributor';
  const allowCreate = canCreateContent(role, collection);
  const allowDelete = canDeleteContentDoc(role, collection);
  const allowTogglePublish = canChangePublishStatus(role);
  const blockedStructuralPages = collection === 'pages' && !canEditStructural(role);
  const def = CONTENT_COLLECTIONS[collection];

  const [docs, setDocs] = useState<BaseContentDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [postKindFilter, setPostKindFilter] = useState<'all' | PostKind>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitleVi, setNewTitleVi] = useState('');
  const [newSlug, setNewSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BaseContentDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listCollectionDocs<BaseContentDoc>(collection);
      items.sort((a, b) => {
        const aTime = a.updatedAt || a.publishedAt || '';
        const bTime = b.updatedAt || b.publishedAt || '';
        return bTime.localeCompare(aTime);
      });
      setDocs(items);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : `Failed to load ${collection} from Firestore.`,
      );
    } finally {
      setLoading(false);
    }
  }, [collection]);

  useEffect(() => {
    void loadDocs();
  }, [loadDocs]);

  const statusCounts = useMemo(() => {
    const counts = { all: docs.length, published: 0, draft: 0, archived: 0 };
    for (const d of docs) {
      if (d.status === 'published') counts.published++;
      else if (d.status === 'draft') counts.draft++;
      else if (d.status === 'archived') counts.archived++;
    }
    return counts;
  }, [docs]);

  const existingSlugs = useMemo(
    () => new Set(docs.map((d) => d.id)),
    [docs],
  );

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docs.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;

      if (collection === 'posts' && postKindFilter !== 'all') {
        const post = item as PostDoc;
        if (post.postKind !== postKindFilter) return false;
      }

      if (collection === 'resources') {
        const resource = item as ResourceDoc;
        if (typeFilter !== 'all' && !matchesTypeFilter(resource, typeFilter)) {
          return false;
        }
        if (topicFilter !== 'all' && !matchesTopicFilter(resource, topicFilter)) {
          return false;
        }
      }

      if (q) {
        const viTitle = (item.vi?.title || '').toLowerCase();
        const enTitle = (item.en?.title || '').toLowerCase();
        const slug = (item.slug || item.id || '').toLowerCase();
        if (!viTitle.includes(q) && !enTitle.includes(q) && !slug.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [docs, statusFilter, collection, postKindFilter, typeFilter, topicFilter, searchQuery]);

  const openCreateModal = () => {
    setNewTitleVi('');
    setNewSlug('');
    setSlugTouched(false);
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleTitleChange = (value: string) => {
    setNewTitleVi(value);
    if (!slugTouched) {
      setNewSlug(slugifyVietnamese(value));
    }
  };

  const handleCreateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const title = newTitleVi.trim();
    const slug = newSlug.trim();

    if (!title) {
      setCreateError('Please enter a Vietnamese title.');
      return;
    }
    if (!isValidSlug(slug)) {
      setCreateError(
        'Slug must contain only lowercase letters, numbers, and single hyphens (for example: bai-viet-moi).',
      );
      return;
    }
    if (existingSlugs.has(slug)) {
      setCreateError(`Slug "${slug}" already exists in this collection.`);
      return;
    }

    setCreating(true);
    setCreateError(null);
    try {
      const createdId = await createNewContentDoc(collection, {
        titleVi: title,
        slug,
        createdBy: user?.uid,
      });
      setCreateOpen(false);
      router.push(
        `${adminPath('editor')}?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(createdId)}`,
      );
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Unable to create document.',
      );
    } finally {
      setCreating(false);
    }
  };

  const handleQuickToggleStatus = async (item: BaseContentDoc) => {
    const nextStatus: PublishStatus =
      item.status === 'published' ? 'draft' : 'published';
    const updatedAt = new Date().toISOString();

    setTogglingId(item.id);
    setError(null);
    try {
      await saveDoc(collection, item.id, { status: nextStatus, updatedAt });
      setDocs((prev) =>
        prev.map((d) =>
          d.id === item.id ? { ...d, status: nextStatus, updatedAt } : d,
        ),
      );
      setFeedback(
        `Updated "${item.vi?.title || item.slug}" status to ${nextStatus}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update status.',
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteDocById(collection, deleteTarget.id);
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setFeedback(`Deleted "${deleteTarget.vi?.title || deleteTarget.slug}".`);
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete document.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const typeLabelMap = useMemo(
    () => new Map(RESOURCE_TYPE_TERMS.map((t) => [t.slug, t.nameVi])),
    [],
  );

  if (blockedStructuralPages) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#e3d5ea] bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold text-vioba-ink">
          Admin access required
        </h2>
        <p className="mt-2 text-sm text-vioba-muted">
          Only <strong>Owners</strong> and <strong>Admins</strong> can edit structural site pages
          and homepage hero slides.
        </p>
        <Link
          href={ADMIN_BASE_PATH}
          className="mt-5 inline-flex items-center rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-vioba-purple">
            {def.labelEn}
          </h2>
          <p className="mt-0.5 text-sm text-vioba-muted">
            {def.labelVi} ({docs.length} total items)
          </p>
        </div>

        {allowCreate ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
          >
            <Plus className="h-4 w-4" />
            New {def.singularEn}
          </button>
        ) : null}
      </div>

      {role === 'contributor' ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          Contributor mode: You can create and edit your own drafts. An Editor, Admin, or Owner
          will review, publish, and trigger the live site build.
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="rounded p-0.5 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Filter toolbar */}
      <div className="space-y-3 rounded-2xl border border-[#e3d5ea] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'published', 'draft', 'archived'] as StatusFilter[]).map(
              (status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                      active
                        ? 'bg-vioba-purple text-white'
                        : 'bg-[#f4eef8] text-vioba-ink/80 hover:bg-vioba-lavender'
                    }`}
                  >
                    {status} ({statusCounts[status]})
                  </button>
                );
              },
            )}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-vioba-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or slug..."
              className="w-full rounded-xl border border-[#d8c8e2] bg-white py-2 pr-3 pl-9 text-sm outline-none transition focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
            />
          </div>
        </div>

        {collection === 'posts' ? (
          <div className="flex flex-wrap items-center gap-2 border-t border-[#f0e9f4] pt-3">
            <span className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Kind:
            </span>
            {(['all', 'article', 'news', 'event'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setPostKindFilter(kind)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold capitalize transition ${
                  postKindFilter === kind
                    ? 'bg-vioba-coral text-white'
                    : 'bg-vioba-sand/70 text-vioba-ink/80 hover:bg-vioba-sand'
                }`}
              >
                {kind}
              </button>
            ))}
          </div>
        ) : null}

        {collection === 'resources' ? (
          <div className="grid grid-cols-1 gap-3 border-t border-[#f0e9f4] pt-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="filter-type"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted"
              >
                Loại tài liệu (Document Type)
              </label>
              <select
                id="filter-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-sm outline-none focus:border-vioba-purple"
              >
                <option value="all">All types</option>
                {RESOURCE_TYPE_TERMS.map((term) => (
                  <option key={term.slug} value={term.slug}>
                    {term.parentSlug ? `↳ ${term.nameVi}` : term.nameVi}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-topic"
                className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted"
              >
                Chủ đề tài liệu (Topic)
              </label>
              <select
                id="filter-topic"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-sm outline-none focus:border-vioba-purple"
              >
                <option value="all">All topics</option>
                {RESOURCE_TOPIC_TERMS.map((term) => (
                  <option key={term.slug} value={term.slug}>
                    {term.parentSlug ? `↳ ${term.nameVi}` : term.nameVi}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ) : null}
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xs">
        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading {def.labelEn.toLowerCase()}...
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-vioba-ink">
              No matching items found.
            </p>
            <p className="mt-1 text-xs text-vioba-muted">
              Try clearing your filters or create a new {def.singularEn.toLowerCase()}.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf8fc] text-xs font-bold uppercase tracking-wide text-vioba-muted">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-3 py-3">Details</th>
                  <th className="whitespace-nowrap px-3 py-3">Status</th>
                  <th className="whitespace-nowrap px-3 py-3">Lang</th>
                  <th className="whitespace-nowrap px-3 py-3">Updated</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e9f4]">
                {filteredDocs.map((item) => {
                  const title = item.vi?.title || item.en?.title || item.slug;
                  const hasEn = Boolean(item.en?.enabled && item.en?.title);
                  const isCorePage =
                    collection === 'pages' && CORE_PAGE_SLUGS.has(item.id);
                  const post =
                    collection === 'posts' ? (item as PostDoc) : undefined;
                  const resource =
                    collection === 'resources'
                      ? (item as ResourceDoc)
                      : undefined;
                  const embedProvider = resource
                    ? resolveDocumentEmbed(
                        getResourcePrimaryUrl(resource),
                        resource.format,
                      )
                    : null;

                  return (
                    <tr key={item.id} className="hover:bg-[#faf8fc]/70">
                      <td className="max-w-[280px] px-4 py-3 md:max-w-[340px] xl:max-w-[420px]">
                        <div className="flex items-center gap-3">
                          {item.featuredImage?.url ? (
                            <img
                              src={item.featuredImage.url}
                              alt=""
                              className="h-12 w-16 shrink-0 rounded-lg border border-[#e8dced] object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#dcc8ea] bg-[#faf8fc] text-vioba-muted/60">
                              <ImageIcon className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`${adminPath('editor')}?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(item.id)}`}
                              title={title}
                              className="line-clamp-2 break-words font-bold leading-snug text-vioba-ink hover:text-vioba-purple"
                            >
                              {title}
                            </Link>
                            <p
                              title={item.slug || item.id}
                              className="mt-0.5 truncate font-mono text-xs text-vioba-muted"
                            >
                              {item.slug || item.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-xs">
                        {post ? (
                          <span className="inline-block rounded-lg bg-vioba-sand px-2 py-0.5 font-bold capitalize text-vioba-ink">
                            {post.postKind}
                          </span>
                        ) : null}

                        {resource ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-block rounded-lg bg-vioba-lavender/70 px-2 py-0.5 font-semibold text-vioba-purple-dark">
                              {typeLabelMap.get(resolveResourceTypeSlug(resource)) ||
                                resource.resourceType}
                            </span>
                            {embedProvider && getResourcePrimaryUrl(resource) ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 font-bold text-sky-700 ring-1 ring-sky-200">
                                <ExternalLink className="h-3 w-3" />
                                {embedProvider.provider}
                              </span>
                            ) : (
                              <span className="inline-block rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                                No link
                              </span>
                            )}
                          </div>
                        ) : null}

                        {collection === 'courses' || collection === 'pages' ? (
                          <span className="text-vioba-muted">
                            {collection === 'pages' && isCorePage
                              ? 'Core route'
                              : def.singularEn}
                          </span>
                        ) : null}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        {allowTogglePublish ? (
                          <button
                            type="button"
                            disabled={togglingId === item.id}
                            onClick={() => void handleQuickToggleStatus(item)}
                            title="Click to toggle between draft and published"
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize transition disabled:opacity-60 ${getStatusPillClass(item.status)}`}
                          >
                            {togglingId === item.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : null}
                            {item.status}
                          </button>
                        ) : (
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${getStatusPillClass(item.status)}`}
                          >
                            {item.status}
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex items-center gap-1">
                          <span className="rounded bg-vioba-purple/10 px-1.5 py-0.5 text-[11px] font-bold text-vioba-purple">
                            VI
                          </span>
                          {hasEn ? (
                            <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[11px] font-bold text-sky-800">
                              EN
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3 text-xs font-semibold text-vioba-muted">
                        {formatDate(item.updatedAt || item.publishedAt)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {(() => {
                          const canEditRow = canEditContentDoc(
                            role,
                            user?.uid,
                            collection,
                            item,
                          );
                          return (
                            <div className="inline-flex items-center gap-1.5">
                              <Link
                                href={`${adminPath('editor')}?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(item.id)}`}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                                  canEditRow
                                    ? 'border-[#d8c8e2] bg-white text-vioba-purple hover:bg-vioba-purple hover:text-white'
                                    : 'border-[#e8dced] bg-[#faf8fc] text-vioba-muted hover:text-vioba-ink'
                                }`}
                              >
                                {canEditRow ? <Pencil className="h-3.5 w-3.5" /> : null}
                                {canEditRow ? 'Edit' : 'View'}
                              </Link>

                              {allowDelete ? (
                                <button
                                  type="button"
                                  disabled={isCorePage}
                                  onClick={() => setDeleteTarget(item)}
                                  title={
                                    isCorePage
                                      ? 'Core site pages cannot be deleted from this list'
                                      : `Delete ${item.slug}`
                                  }
                                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              ) : null}
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-lg font-bold text-vioba-purple">
                Create New {def.singularEn}
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-vioba-muted hover:bg-vioba-lavender/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-4">
              {createError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  {createError}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="new-title-vi"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted"
                >
                  Vietnamese Title
                </label>
                <input
                  id="new-title-vi"
                  type="text"
                  required
                  value={newTitleVi}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Enter title in Vietnamese..."
                  className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2.5 text-sm outline-none focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                />
              </div>

              <div>
                <label
                  htmlFor="new-slug"
                  className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted"
                >
                  URL Slug (kebab-case)
                </label>
                <input
                  id="new-slug"
                  type="text"
                  required
                  value={newSlug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setNewSlug(e.target.value.toLowerCase());
                  }}
                  placeholder="bai-viet-moi"
                  className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2.5 font-mono text-sm outline-none focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                />
                {newSlug ? (
                  <p
                    className={`mt-1 text-xs font-semibold ${
                      !isValidSlug(newSlug) || existingSlugs.has(newSlug)
                        ? 'text-rose-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {!isValidSlug(newSlug)
                      ? 'Use lowercase letters, numbers, and single hyphens only.'
                      : existingSlugs.has(newSlug)
                        ? 'This slug is already taken.'
                        : 'Slug is valid and available.'}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink hover:bg-vioba-sand/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white transition hover:bg-vioba-purple-dark disabled:opacity-60"
                >
                  {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Create Draft & Edit
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete confirmation modal */}
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-vioba-ink">
                  Delete {def.singularEn}?
                </h3>
                <p className="mt-1 text-sm text-vioba-muted">
                  This permanently removes{' '}
                  <strong className="text-vioba-ink">
                    {deleteTarget.vi?.title || deleteTarget.slug}
                  </strong>{' '}
                  from Firestore.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink hover:bg-vioba-sand/50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

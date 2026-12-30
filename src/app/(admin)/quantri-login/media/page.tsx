'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Crosshair,
  FileText,
  Info,
  Loader2,
  Pencil,
  Save,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { FocalPointPicker } from '@/components/admin/FocalPointPicker';
import { listCollectionDocs, saveDoc } from '@/lib/admin-firestore';
import { canEditMediaMetaOrDelete } from '@/lib/admin-roles';
import { getFocalPoint, getObjectPosition } from '@/lib/media';
import { deleteMediaAsset, uploadMediaAsset } from '@/lib/media-upload';
import type { FocalPoint, MediaDoc } from '@/types/cms';

type TypeFilter = 'all' | 'images' | 'pdfs';

interface UploadQueueItem {
  key: string;
  filename: string;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

function formatBytes(bytes: number | undefined): string {
  if (!bytes || !Number.isFinite(bytes)) return 'Unknown';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminMediaPage() {
  const { user, adminProfile } = useAdminAuth();
  const canModifyMedia = canEditMediaMetaOrDelete(adminProfile?.role || 'contributor');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [items, setItems] = useState<MediaDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [dragOver, setDragOver] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);

  const [editTarget, setEditTarget] = useState<MediaDoc | null>(null);
  const [editAltVi, setEditAltVi] = useState('');
  const [editAltEn, setEditAltEn] = useState('');
  const [editFocalPoint, setEditFocalPoint] = useState<FocalPoint>({ x: 50, y: 25 });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await listCollectionDocs<MediaDoc>('media');
      docs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setItems(docs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load media library.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const counts = useMemo(() => {
    let images = 0;
    let pdfs = 0;
    for (const item of items) {
      if (item.mimeType?.startsWith('image/')) images++;
      else if (item.mimeType === 'application/pdf') pdfs++;
    }
    return { all: items.length, images, pdfs };
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((m) => {
      const isImage = m.mimeType?.startsWith('image/');
      const isPdf = m.mimeType === 'application/pdf';
      if (typeFilter === 'images' && !isImage) return false;
      if (typeFilter === 'pdfs' && !isPdf) return false;

      if (q) {
        const hit =
          (m.filename || '').toLowerCase().includes(q) ||
          (m.altVi || '').toLowerCase().includes(q) ||
          (m.altEn || '').toLowerCase().includes(q) ||
          (m.path || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [items, searchQuery, typeFilter]);

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    setError(null);
    setFeedback(null);

    const queueEntries: UploadQueueItem[] = files.map((f, idx) => ({
      key: `${Date.now()}-${idx}-${f.name}`,
      filename: f.name,
      progress: 0,
      status: 'uploading',
    }));
    setUploadQueue((prev) => [...queueEntries, ...prev]);

    let successCount = 0;
    const uploadedBy = adminProfile?.email || user?.email || 'admin';

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const entryKey = queueEntries[i].key;
      try {
        const uploaded = await uploadMediaAsset({
          file,
          uploadedBy,
          onProgress: (pct) => {
            setUploadQueue((prev) =>
              prev.map((q) => (q.key === entryKey ? { ...q, progress: pct } : q)),
            );
          },
        });
        successCount++;
        setItems((prev) => [uploaded, ...prev]);
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.key === entryKey ? { ...q, progress: 100, status: 'done' } : q,
          ),
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Upload failed.';
        setUploadQueue((prev) =>
          prev.map((q) =>
            q.key === entryKey ? { ...q, status: 'error', error: message } : q,
          ),
        );
      }
    }

    if (successCount > 0) {
      setFeedback(
        `Uploaded ${successCount} ${successCount === 1 ? 'file' : 'files'} to Firebase Cloud Storage.`,
      );
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    void handleFilesSelected(e.dataTransfer.files);
  };

  const handleCopyUrl = async (item: MediaDoc) => {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const openEditModal = (item: MediaDoc) => {
    if (!canModifyMedia) return;
    setEditTarget(item);
    setEditAltVi(item.altVi || '');
    setEditAltEn(item.altEn || '');
    setEditFocalPoint(getFocalPoint({ url: item.url, focalPoint: item.focalPoint }));
    setEditError(null);
    setConfirmDelete(false);
  };

  const handleSaveMetadata = async () => {
    if (!editTarget) return;
    setSavingEdit(true);
    setEditError(null);
    const isImage = editTarget.mimeType?.startsWith('image/');
    const updates: Partial<MediaDoc> = {
      altVi: editAltVi.trim() || undefined,
      altEn: editAltEn.trim() || undefined,
      ...(isImage ? { focalPoint: editFocalPoint } : {}),
    };

    try {
      await saveDoc('media', editTarget.id, updates as Record<string, unknown>);
      setItems((prev) =>
        prev.map((item) =>
          item.id === editTarget.id ? { ...item, ...updates } : item,
        ),
      );
      setFeedback(`Saved metadata for "${editTarget.filename}".`);
      setEditTarget(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to save metadata.',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteAsset = async () => {
    if (!editTarget) return;
    setDeleting(true);
    setEditError(null);
    try {
      const result = await deleteMediaAsset(editTarget);
      setItems((prev) => prev.filter((item) => item.id !== editTarget.id));
      setFeedback(
        result.storageDeleted
          ? `Deleted "${editTarget.filename}" from Firestore and Cloud Storage.`
          : `Removed "${editTarget.filename}" from Firestore metadata. Publish the updated storage.rules in Firebase Console if you want deleted files removed from Cloud Storage automatically.`,
      );
      setEditTarget(null);
      setConfirmDelete(false);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to delete asset.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const activeUploadCount = uploadQueue.filter((q) => q.status === 'uploading').length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-vioba-purple">
            Media Library
          </h2>
          <p className="mt-0.5 text-sm text-vioba-muted">
            Upload WebP-optimized images, manage default focal points, and reuse assets across the site ({items.length} files).
          </p>
        </div>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
        >
          <UploadCloud className="h-4 w-4" />
          Upload Files
        </button>
      </div>

      {/* Box.com guidance callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#d8c8e2] bg-vioba-sand/60 p-4 text-sm text-vioba-ink">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-vioba-purple" />
        <p className="text-xs leading-relaxed text-vioba-ink/85">
          <strong>Images:</strong> automatically resized to max 1920px and converted to WebP
          (~82% quality) before uploading to Firebase Cloud Storage.{' '}
          <strong>PDFs & large documents:</strong> direct PDF uploads here are limited to{' '}
          <strong>10 MB</strong>. For large reports and publications, keep uploading to{' '}
          <strong>Box.com</strong> and paste the share link in the Library editor so files stay
          fast on mobile and keep Storage egress near zero.
          {!canModifyMedia ? (
            <>
              {' '}
              <strong>Contributor access:</strong> you can upload images for your drafts and copy
              URLs; Editors, Admins, and Owners manage metadata and deletions.
            </>
          ) : null}
        </p>
      </div>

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
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Drag & drop upload zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition ${
          dragOver
            ? 'border-vioba-purple bg-vioba-lavender/35'
            : 'border-[#d8c8e2] bg-white hover:border-vioba-purple/70'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml,application/pdf"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) {
              void handleFilesSelected(e.target.files);
            }
            e.target.value = '';
          }}
        />
        <UploadCloud className="h-8 w-8 text-vioba-purple" />
        <p className="mt-2 text-sm font-bold text-vioba-ink">
          Drag and drop images or small PDFs here, or click to browse
        </p>
        <p className="mt-1 text-xs text-vioba-muted">
          JPEG, PNG, WebP, GIF, AVIF (auto-converted to WebP), SVG, or PDF (max 10 MB)
        </p>
      </div>

      {/* Upload queue progress */}
      {uploadQueue.length > 0 ? (
        <div className="space-y-2 rounded-2xl border border-[#e3d5ea] bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wide text-vioba-purple">
              Uploads ({activeUploadCount > 0 ? `${activeUploadCount} active` : 'finished'})
            </p>
            {activeUploadCount === 0 ? (
              <button
                type="button"
                onClick={() => setUploadQueue([])}
                className="text-xs font-semibold text-vioba-muted hover:text-vioba-ink"
              >
                Clear list
              </button>
            ) : null}
          </div>
          <div className="space-y-2">
            {uploadQueue.map((entry) => (
              <div
                key={entry.key}
                className="rounded-xl border border-[#ebdfd2] bg-[#faf8fc] px-3.5 py-2.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold text-vioba-ink">
                    {entry.filename}
                  </span>
                  {entry.status === 'uploading' ? (
                    <span className="shrink-0 font-semibold text-vioba-purple">
                      {entry.progress}%
                    </span>
                  ) : entry.status === 'done' ? (
                    <span className="shrink-0 font-bold text-emerald-700">
                      Uploaded
                    </span>
                  ) : (
                    <span className="shrink-0 font-bold text-rose-700">
                      Failed
                    </span>
                  )}
                </div>
                {entry.status === 'uploading' ? (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-vioba-lavender">
                    <div
                      className="h-full rounded-full bg-vioba-purple transition-all"
                      style={{ width: `${entry.progress}%` }}
                    />
                  </div>
                ) : entry.error ? (
                  <p className="mt-1 text-rose-700">{entry.error}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Filter & search toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3d5ea] bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'images', 'pdfs'] as TypeFilter[]).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setTypeFilter(filter)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                typeFilter === filter
                  ? 'bg-vioba-purple text-white'
                  : 'bg-[#f4eef8] text-vioba-ink/80 hover:bg-vioba-lavender'
              }`}
            >
              {filter === 'pdfs' ? 'PDFs' : filter} ({counts[filter]})
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-vioba-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search filename or alt text..."
            className="w-full rounded-xl border border-[#d8c8e2] bg-white py-2 pr-3 pl-9 text-sm outline-none focus:border-vioba-purple"
          />
        </div>
      </div>

      {/* Media grid */}
      {loading ? (
        <div className="flex min-h-[260px] items-center justify-center gap-2 rounded-2xl border border-[#e3d5ea] bg-white text-sm font-semibold text-vioba-purple">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading media items...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e3d5ea] bg-white px-6 py-12 text-center text-sm text-vioba-muted">
          No media assets match your filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const isImage = item.mimeType?.startsWith('image/');
            const focal = isImage
              ? getFocalPoint({ url: item.url, focalPoint: item.focalPoint })
              : null;

            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="relative flex h-40 w-full items-center justify-center overflow-hidden bg-[#faf8fc] text-left focus:outline-none focus:ring-2 focus:ring-inset focus:ring-vioba-purple"
                >
                  {isImage ? (
                    <img
                      src={item.url}
                      alt={item.altVi || item.filename}
                      loading="lazy"
                      style={{ objectPosition: getObjectPosition(item) }}
                      className="h-full w-full object-cover transition hover:scale-[1.03]"
                    />
                  ) : (
                    <FileText className="h-10 w-10 text-vioba-purple/60" />
                  )}
                  {focal ? (
                    <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                      <Crosshair className="h-2.5 w-2.5 text-vioba-sun" />
                      {focal.x}%, {focal.y}%
                    </span>
                  ) : null}
                </button>

                <div className="flex flex-1 flex-col p-3.5">
                  <p
                    className="truncate text-xs font-bold text-vioba-ink"
                    title={item.filename}
                  >
                    {item.filename}
                  </p>
                  <p className="mt-1 text-[11px] text-vioba-muted">
                    {formatBytes(item.sizeBytes)}
                    {item.width && item.height
                      ? ` · ${item.width}x${item.height}`
                      : ''}
                  </p>

                  {item.altVi ? (
                    <p className="mt-1.5 line-clamp-2 text-[11px] text-vioba-ink/75">
                      {item.altVi}
                    </p>
                  ) : null}

                  <div className="mt-auto flex items-center gap-2 pt-3">
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(item)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#d8c8e2] bg-[#faf8fc] px-2.5 py-1.5 text-xs font-bold text-vioba-purple transition hover:bg-vioba-lavender/70"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy URL
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={!canModifyMedia}
                      onClick={() => openEditModal(item)}
                      aria-label={`Edit ${item.filename}`}
                      title={
                        canModifyMedia
                          ? `Edit ${item.filename}`
                          : 'Only Editors, Admins, and Owners can edit or delete media'
                      }
                      className="inline-flex items-center justify-center rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1.5 text-xs font-bold text-vioba-ink transition hover:border-vioba-purple hover:text-vioba-purple disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Asset Modal */}
      {editTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#ebdfd2] px-6 py-4">
              <div className="min-w-0">
                <h3 className="truncate font-heading text-lg font-bold text-vioba-purple">
                  Edit Media Asset
                </h3>
                <p className="truncate font-mono text-xs text-vioba-muted">
                  {editTarget.filename}
                </p>
              </div>
              <button
                type="button"
                disabled={savingEdit || deleting}
                onClick={() => setEditTarget(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-vioba-muted hover:bg-vioba-lavender/50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {editError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                  {editError}
                </div>
              ) : null}

              {editTarget.mimeType?.startsWith('image/') ? (
                <FocalPointPicker
                  imageUrl={editTarget.url}
                  value={editFocalPoint}
                  onChange={setEditFocalPoint}
                  showAspectPreviews
                />
              ) : (
                <div className="flex items-center gap-3 rounded-xl border border-[#e3d5ea] bg-[#faf8fc] p-4">
                  <FileText className="h-10 w-10 text-vioba-purple" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-vioba-ink">
                      {editTarget.filename}
                    </p>
                    <p className="text-xs text-vioba-muted">
                      {editTarget.mimeType} · {formatBytes(editTarget.sizeBytes)}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Alt Text (VI)
                  </label>
                  <input
                    type="text"
                    value={editAltVi}
                    onChange={(e) => setEditAltVi(e.target.value)}
                    placeholder="Mô tả hình ảnh bằng tiếng Việt..."
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Alt Text (EN)
                  </label>
                  <input
                    type="text"
                    value={editAltEn}
                    onChange={(e) => setEditAltEn(e.target.value)}
                    placeholder="Image description in English..."
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-[#ebdfd2] bg-[#faf8fc] p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-vioba-muted">Storage path</span>
                  <code className="font-mono text-[11px] text-vioba-ink">
                    {editTarget.path}
                  </code>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-vioba-muted">Size & Dimensions</span>
                  <span className="font-semibold text-vioba-ink">
                    {formatBytes(editTarget.sizeBytes)}
                    {editTarget.width && editTarget.height
                      ? ` · ${editTarget.width}x${editTarget.height}px`
                      : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="font-semibold text-vioba-muted">Download URL</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl(editTarget)}
                    className="inline-flex items-center gap-1 font-bold text-vioba-purple hover:underline"
                  >
                    {copiedId === editTarget.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy URL
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Inline delete confirmation */}
              {confirmDelete ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
                    <div className="space-y-2 text-xs text-rose-900">
                      <p className="font-bold">
                        Delete "{editTarget.filename}"?
                      </p>
                      <p>
                        Make sure no published article, course, or hero slide still uses this
                        URL. This removes the Firestore record and deletes the file from Cloud
                        Storage.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => void handleDeleteAsset()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                        >
                          {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                          Confirm delete
                        </button>
                        <button
                          type="button"
                          disabled={deleting}
                          onClick={() => setConfirmDelete(false)}
                          className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-800"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ebdfd2] bg-[#faf8fc] px-6 py-4">
              <button
                type="button"
                disabled={savingEdit || deleting || confirmDelete}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete asset
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingEdit || deleting}
                  onClick={() => setEditTarget(null)}
                  className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingEdit || deleting}
                  onClick={() => void handleSaveMetadata()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark disabled:opacity-60"
                >
                  {savingEdit ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save metadata
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

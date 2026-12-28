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
  FileText,
  Image as ImageIcon,
  Info,
  Loader2,
  Search,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { listCollectionDocs } from '@/lib/admin-firestore';
import { getObjectPosition } from '@/lib/media';
import { uploadMediaAsset } from '@/lib/media-upload';
import type { MediaDoc } from '@/types/cms';

export interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (media: MediaDoc) => void;
  accept?: 'images' | 'all';
  title?: string;
}

type ModalTab = 'library' | 'upload';
type TypeFilter = 'all' | 'images' | 'pdfs';

function formatBytes(bytes: number | undefined): string {
  if (!bytes || !Number.isFinite(bytes)) return 'Unknown';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  accept = 'images',
  title = 'Select Media',
}: MediaPickerModalProps) {
  const { user, adminProfile } = useAdminAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<ModalTab>('library');
  const [items, setItems] = useState<MediaDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');

  const [altVi, setAltVi] = useState('');
  const [altEn, setAltEn] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await listCollectionDocs<MediaDoc>('media');
      docs.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setItems(docs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load media library.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setTab('library');
    setSearchQuery('');
    setTypeFilter('all');
    setAltVi('');
    setAltEn('');
    setUploadError(null);
    setProgress(0);
    void loadLibrary();
  }, [open, loadLibrary]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, uploading, onClose]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const isImage = item.mimeType?.startsWith('image/');
      const isPdf = item.mimeType === 'application/pdf';

      if (accept === 'images' && !isImage) return false;
      if (accept === 'all') {
        if (typeFilter === 'images' && !isImage) return false;
        if (typeFilter === 'pdfs' && !isPdf) return false;
      }

      if (q) {
        const matchFilename = (item.filename || '').toLowerCase().includes(q);
        const matchAltVi = (item.altVi || '').toLowerCase().includes(q);
        const matchAltEn = (item.altEn || '').toLowerCase().includes(q);
        if (!matchFilename && !matchAltVi && !matchAltEn) return false;
      }

      return true;
    });
  }, [items, accept, typeFilter, searchQuery]);

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (accept === 'images' && isPdf) {
      setUploadError('Only image files are allowed in this selector.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setProgress(0);
    try {
      const uploaded = await uploadMediaAsset({
        file,
        altVi,
        altEn,
        uploadedBy: adminProfile?.email || user?.email || 'admin',
        onProgress: (pct) => setProgress(pct),
      });
      setItems((prev) => [uploaded, ...prev]);
      onSelect(uploaded);
      onClose();
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Upload failed. Please try again.',
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    void handleFileUpload(file);
  };

  if (!open) return null;

  const inputAccept =
    accept === 'images'
      ? 'image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml'
      : 'image/jpeg,image/png,image/webp,image/gif,image/avif,image/svg+xml,application/pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#ebdfd2] px-6 py-4">
          <h3 className="font-heading text-lg font-bold text-vioba-purple">
            {title}
          </h3>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Close media picker"
            className="rounded-lg p-1.5 text-vioba-muted hover:bg-vioba-lavender/50 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-[#ebdfd2] bg-[#faf8fc] px-6 py-2.5">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === 'library'
                ? 'bg-vioba-purple text-white'
                : 'bg-white text-vioba-ink ring-1 ring-[#e3d5ea] hover:bg-vioba-lavender/50'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Choose from Library
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              tab === 'upload'
                ? 'bg-vioba-purple text-white'
                : 'bg-white text-vioba-ink ring-1 ring-[#e3d5ea] hover:bg-vioba-lavender/50'
            }`}
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Upload New
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'library' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                {accept === 'all' ? (
                  <div className="flex gap-1.5">
                    {(['all', 'images', 'pdfs'] as TypeFilter[]).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setTypeFilter(f)}
                        className={`rounded-full px-3 py-1 text-xs font-bold capitalize transition ${
                          typeFilter === f
                            ? 'bg-vioba-purple text-white'
                            : 'bg-[#f4eef8] text-vioba-ink hover:bg-vioba-lavender'
                        }`}
                      >
                        {f === 'pdfs' ? 'PDFs' : f}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-vioba-muted">
                    Showing image assets ({filteredItems.length})
                  </span>
                )}

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-vioba-muted" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search filename or alt..."
                    className="w-full rounded-xl border border-[#d8c8e2] bg-white py-1.5 pr-3 pl-9 text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
              </div>

              {error ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                  {error}
                </div>
              ) : null}

              {loading ? (
                <div className="flex min-h-[220px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading media library...
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d8c8e2] px-6 py-12 text-center text-sm text-vioba-muted">
                  No matching assets found. Try uploading a new file.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {filteredItems.map((item) => {
                    const isImage = item.mimeType?.startsWith('image/');
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelect(item);
                          onClose();
                        }}
                        className="group flex flex-col overflow-hidden rounded-xl border border-[#e3d5ea] bg-white text-left transition hover:border-vioba-purple hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-vioba-purple/40"
                      >
                        <div className="flex h-28 w-full items-center justify-center overflow-hidden bg-[#faf8fc]">
                          {isImage ? (
                            <img
                              src={item.url}
                              alt={item.altVi || item.filename}
                              loading="lazy"
                              style={{ objectPosition: getObjectPosition(item) }}
                              className="h-full w-full object-cover transition group-hover:scale-[1.03]"
                            />
                          ) : (
                            <FileText className="h-8 w-8 text-vioba-purple/65" />
                          )}
                        </div>
                        <div className="p-2.5">
                          <p
                            className="truncate text-[11px] font-bold text-vioba-ink"
                            title={item.filename}
                          >
                            {item.filename}
                          </p>
                          <p className="mt-0.5 text-[10px] text-vioba-muted">
                            {formatBytes(item.sizeBytes)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {accept === 'all' ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#d8c8e2] bg-vioba-sand/60 p-3.5 text-xs text-vioba-ink">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-vioba-purple" />
                  <p>
                    Images are automatically resized to max 1920px and converted to WebP.
                    Direct PDF uploads are capped at <strong>10 MB</strong>. For larger PDFs,
                    upload to <strong>Box.com</strong> and paste the share link instead.
                  </p>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Alt text (VI, optional)
                  </label>
                  <input
                    type="text"
                    disabled={uploading}
                    value={altVi}
                    onChange={(e) => setAltVi(e.target.value)}
                    placeholder="Mô tả ngắn hình ảnh..."
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple disabled:bg-[#faf8fc]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Alt text (EN, optional)
                  </label>
                  <input
                    type="text"
                    disabled={uploading}
                    value={altEn}
                    onChange={(e) => setAltEn(e.target.value)}
                    placeholder="Short description..."
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple disabled:bg-[#faf8fc]"
                  />
                </div>
              </div>

              {uploadError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
                  {uploadError}
                </div>
              ) : null}

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => !uploading && fileInputRef.current?.click()}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                  dragOver
                    ? 'border-vioba-purple bg-vioba-lavender/30'
                    : 'border-[#d8c8e2] bg-[#faf8fc] hover:border-vioba-purple/70'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={inputAccept}
                  className="hidden"
                  onChange={(e) => {
                    void handleFileUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                {uploading ? (
                  <div className="w-full max-w-xs space-y-3">
                    <Loader2 className="mx-auto h-8 w-8 animate-spin text-vioba-purple" />
                    <p className="text-sm font-bold text-vioba-purple">
                      {progress < 100
                        ? `Uploading (${progress}%)...`
                        : 'Saving metadata...'}
                    </p>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-vioba-lavender">
                      <div
                        className="h-full rounded-full bg-vioba-purple transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <UploadCloud className="h-10 w-10 text-vioba-purple" />
                    <p className="mt-3 text-sm font-bold text-vioba-ink">
                      Click to choose a file or drag and drop here
                    </p>
                    <p className="mt-1 text-xs text-vioba-muted">
                      {accept === 'images'
                        ? 'JPEG, PNG, WebP, GIF, AVIF (auto-converted to WebP max 1920px), or SVG'
                        : 'Images (auto-converted to WebP), SVG, or small PDFs (max 10 MB)'}
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

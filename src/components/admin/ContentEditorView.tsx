'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { BlockNoteEditor } from '@/components/admin/BlockNoteEditor';
import { FocalPointPicker } from '@/components/admin/FocalPointPicker';
import { HeroSlideManager } from '@/components/admin/HeroSlideManager';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import { BlockRenderer } from '@/components/public/BlockRenderer';
import { DocumentEmbedViewer } from '@/components/public/DocumentEmbedViewer';
import {
  listCollectionDocs,
  saveDoc,
  type EditableCollectionId,
} from '@/lib/admin-firestore';
import {
  canChangePublishStatus,
  canEditContentDoc,
} from '@/lib/admin-roles';
import { adminPath } from '@/lib/admin-routes';
import { CONTENT_COLLECTIONS } from '@/lib/collections';
import { resolveDocumentEmbed } from '@/lib/embed';
import {
  RESOURCE_TOPIC_TERMS,
  RESOURCE_TYPE_TERMS,
  resolveResourceTopicSlugs,
  resolveResourceTypeSlug,
  resolveResourceTypeSlugs,
} from '@/lib/library-taxonomies';
import { getFocalPoint, getObjectPosition } from '@/lib/media';
import { mediaDocToRef } from '@/lib/media-upload';
import { isValidSlug } from '@/lib/slug';
import type {
  BaseContentDoc,
  CategoryDoc,
  CourseDoc,
  FocalPoint,
  HeroSlideConfig,
  MediaDoc,
  PageDoc,
  PostDoc,
  PostKind,
  PublishStatus,
  ResourceAttachment,
  ResourceDoc,
} from '@/types/cms';

type ViewMode = 'split' | 'vi' | 'en' | 'preview';
type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

const TYPE_SLUG_TO_LEGACY_RESOURCE_TYPE: Record<string, ResourceDoc['resourceType']> = {
  'bao-cao-nghien-cuu': 'report',
  'tai-lieu-huong-dan': 'guide',
  'mau-bieu-cong-cu-quan-ly': 'toolkit',
  'an-pham-truyen-thong': 'publication',
  'khuyen-nghi-chinh-sach': 'publication',
  'van-ban-phap-quy': 'policy',
};

function toDateInputValue(iso: string | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

function fromDateInputValue(dateStr: string, fallbackIso: string): string {
  if (!dateStr) return fallbackIso;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return `${dateStr}T00:00:00.000Z`;
  }
  return fallbackIso;
}

function formatTime(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function ContentEditorView({
  collection,
  initialDoc,
}: {
  collection: EditableCollectionId;
  initialDoc: BaseContentDoc;
}) {
  const { user, adminProfile } = useAdminAuth();
  const role = adminProfile?.role || 'contributor';
  const canPublish = canChangePublishStatus(role);
  const def = CONTENT_COLLECTIONS[collection];
  const uploadedBy = adminProfile?.email || user?.email || 'admin';

  const [docData, setDocData] = useState<BaseContentDoc>(() => ({
    ...initialDoc,
    vi: {
      enabled: initialDoc.vi?.enabled ?? true,
      title: initialDoc.vi?.title || '',
      excerpt: initialDoc.vi?.excerpt || '',
      blocks: Array.isArray(initialDoc.vi?.blocks) ? initialDoc.vi.blocks : [],
      html: initialDoc.vi?.html || '',
      seoTitle: initialDoc.vi?.seoTitle,
      seoDescription: initialDoc.vi?.seoDescription,
    },
    en: {
      enabled: initialDoc.en?.enabled ?? false,
      title: initialDoc.en?.title || '',
      excerpt: initialDoc.en?.excerpt || '',
      blocks: Array.isArray(initialDoc.en?.blocks) ? initialDoc.en.blocks : [],
      html: initialDoc.en?.html || '',
      seoTitle: initialDoc.en?.seoTitle,
      seoDescription: initialDoc.en?.seoDescription,
    },
  }));

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [previewLocale, setPreviewLocale] = useState<'vi' | 'en'>('vi');
  const [metadataOpen, setMetadataOpen] = useState(true);
  const [focalOpen, setFocalOpen] = useState(false);
  const [seoOpenVi, setSeoOpenVi] = useState(false);
  const [seoOpenEn, setSeoOpenEn] = useState(false);

  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(initialDoc.updatedAt || null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [tagsText, setTagsText] = useState<string>(() => {
    const tags = (initialDoc as PostDoc | ResourceDoc).tags;
    return Array.isArray(tags) ? tags.join(', ') : '';
  });

  const [featuredPickerOpen, setFeaturedPickerOpen] = useState(false);
  const [enFeaturedPickerOpen, setEnFeaturedPickerOpen] = useState(false);
  const [attachmentPickerIdx, setAttachmentPickerIdx] = useState<number | null>(null);
  const [inheritedFocalPoint, setInheritedFocalPoint] = useState<FocalPoint | undefined>(
    initialDoc.featuredImage?.focalPoint,
  );
  const [showResourceEmbedPreview, setShowResourceEmbedPreview] = useState(true);

  const isFirstRenderRef = useRef(true);
  const autoSaveTimerRef = useRef<number | null>(null);
  const latestDocRef = useRef(docData);
  latestDocRef.current = docData;

  useEffect(() => {
    if (collection !== 'posts') return;
    let active = true;
    async function loadCategories() {
      try {
        const all = await listCollectionDocs<CategoryDoc>('categories');
        if (!active) return;
        const postCats = all
          .filter((c) => c.scope === 'post')
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setCategories(postCats);
      } catch {
        // Non-blocking fallback
      }
    }
    void loadCategories();
    return () => {
      active = false;
    };
  }, [collection]);

  const isReadOnly = !canEditContentDoc(role, user?.uid, collection, docData);

  const performSave = useCallback(
    async (dataToSave?: BaseContentDoc) => {
      if (isReadOnly) return;
      const target = dataToSave || latestDocRef.current;
      if (target.enSlug && target.enSlug.trim() && !isValidSlug(target.enSlug.trim())) {
        setSaveState('error');
        setSaveError('English slug must be lowercase kebab-case.');
        return;
      }

      setSaveState('saving');
      setSaveError(null);
      const updatedAt = new Date().toISOString();
      const payload: BaseContentDoc = {
        ...target,
        status: canPublish ? target.status : 'draft',
        createdBy: target.createdBy || (role === 'contributor' ? user?.uid : undefined),
        enSlug: target.enSlug?.trim() || undefined,
        updatedAt,
      };

      try {
        await saveDoc(
          collection,
          target.id,
          payload as unknown as Record<string, unknown>,
        );
        setLastSavedAt(updatedAt);
        setSaveState('saved');
      } catch (err) {
        setSaveState('error');
        setSaveError(
          err instanceof Error ? err.message : 'Failed to save changes to Firestore.',
        );
      }
    },
    [collection, isReadOnly, canPublish, role, user?.uid],
  );

  // Debounced auto-save (1500ms)
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    if (isReadOnly) return;

    setSaveState('dirty');
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(() => {
      void performSave(latestDocRef.current);
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [docData, performSave, isReadOnly]);

  // Ctrl+S / Cmd+S immediate save
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (isReadOnly) return;
        if (autoSaveTimerRef.current !== null) {
          window.clearTimeout(autoSaveTimerRef.current);
        }
        void performSave(latestDocRef.current);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [performSave, isReadOnly]);

  const updateDoc = (patch: Partial<BaseContentDoc>) => {
    setDocData((prev) => ({ ...prev, ...patch }));
  };

  const updateLocalized = (
    lang: 'vi' | 'en',
    patch: Partial<BaseContentDoc['vi']>,
  ) => {
    setDocData((prev) => ({
      ...prev,
      [lang]: {
        ...prev[lang],
        ...patch,
      },
    }));
  };

  const handleSelectFeaturedImage = (media: MediaDoc) => {
    setInheritedFocalPoint(media.focalPoint);
    updateDoc({ featuredImage: mediaDocToRef(media) });
  };

  const handleTagsBlurOrChange = (raw: string) => {
    setTagsText(raw);
    const parsed = raw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    setDocData((prev) => ({
      ...prev,
      tags: Array.from(new Set(parsed)),
    } as BaseContentDoc));
  };

  const postDoc = collection === 'posts' ? (docData as PostDoc) : null;
  const courseDoc = collection === 'courses' ? (docData as CourseDoc) : null;
  const resourceDoc = collection === 'resources' ? (docData as ResourceDoc) : null;
  const pageDoc = collection === 'pages' ? (docData as PageDoc) : null;

  const isHomePage =
    collection === 'pages' && (docData.id === 'trang-chu' || pageDoc?.template === 'home');

  const heroSlides: HeroSlideConfig[] = useMemo(() => {
    if (!pageDoc?.sections) return [];
    const raw = pageDoc.sections.heroSlides;
    return Array.isArray(raw) ? (raw as HeroSlideConfig[]) : [];
  }, [pageDoc]);

  const resourceTypeSlugs = resourceDoc ? resolveResourceTypeSlugs(resourceDoc) : [];
  const resourcePrimaryTypeSlug = resourceDoc ? resolveResourceTypeSlug(resourceDoc) : '';
  const resourceTopicSlugs = resourceDoc ? resolveResourceTopicSlugs(resourceDoc) : [];

  const resourceEmbedUrl =
    resourceDoc?.embedUrl || resourceDoc?.externalDownloadUrl || '';
  const resourceEmbedResolved = resourceDoc
    ? resolveDocumentEmbed(resourceEmbedUrl, resourceDoc.format)
    : null;

  const enSlugInvalid =
    Boolean(docData.enSlug?.trim()) && !isValidSlug(docData.enSlug!.trim());

  return (
    <div className="space-y-5">
      {/* Sticky Top Action Bar */}
      <div className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3d5ea] bg-white/95 px-4 py-3 shadow-xs backdrop-blur-xs">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={adminPath(collection)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#e3d5ea] bg-[#faf8fc] px-2.5 py-1.5 text-xs font-bold text-vioba-purple hover:bg-vioba-lavender/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {def.labelEn}
          </Link>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-vioba-ink">
              {docData.vi.title || docData.en.title || docData.slug}
            </p>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              {saveState === 'saving' ? (
                <span className="inline-flex items-center gap-1 text-vioba-purple">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Saving...
                </span>
              ) : saveState === 'dirty' ? (
                <span className="text-amber-700">Unsaved changes (auto-saving)</span>
              ) : saveState === 'error' ? (
                <span className="inline-flex items-center gap-1 text-rose-700">
                  <AlertCircle className="h-3 w-3" />
                  Save failed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Saved{lastSavedAt ? ` at ${formatTime(lastSavedAt)}` : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Switcher */}
          <div className="inline-flex rounded-xl border border-[#e3d5ea] bg-[#faf8fc] p-0.5 text-xs font-bold">
            {(
              [
                { id: 'split', label: 'Split VI | EN' },
                { id: 'vi', label: 'VI' },
                { id: 'en', label: 'EN' },
                { id: 'preview', label: 'Preview' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  viewMode === mode.id
                    ? 'bg-vioba-purple text-white shadow-2xs'
                    : 'text-vioba-ink/80 hover:text-vioba-purple'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <select
            value={docData.status}
            disabled={isReadOnly || !canPublish}
            title={
              !canPublish
                ? 'Only Editors, Admins, and Owners can publish'
                : undefined
            }
            onChange={(e) => updateDoc({ status: e.target.value as PublishStatus })}
            className="rounded-xl border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs font-bold capitalize outline-none focus:border-vioba-purple disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>

          <button
            type="button"
            disabled={isReadOnly || saveState === 'saving'}
            onClick={() => {
              if (autoSaveTimerRef.current !== null) {
                window.clearTimeout(autoSaveTimerRef.current);
              }
              void performSave(latestDocRef.current);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-vioba-purple-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            Save now
          </button>
        </div>
      </div>

      {isReadOnly ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          {collection === 'pages'
            ? 'Read-only view: Only Owners and Admins can edit structural site pages.'
            : 'Read-only view: Contributors can only edit their own draft items. Changes made here will not be saved.'}
        </div>
      ) : !canPublish ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-semibold text-sky-900">
          Draft mode: Your changes auto-save as a draft. An Editor, Admin, or Owner can review and
          publish this item to the live site.
        </div>
      ) : null}

      {saveError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {saveError}
        </div>
      ) : null}

      {/* Collapsible Metadata & Media Panel */}
      {viewMode !== 'preview' ? (
        <section className="overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xs">
          <button
            type="button"
            onClick={() => setMetadataOpen((prev) => !prev)}
            className="flex w-full items-center justify-between border-b border-[#f0e9f4] bg-[#faf8fc] px-5 py-3 text-left"
          >
            <span className="font-heading text-sm font-bold text-vioba-purple">
              Document Settings, Featured Image & Taxonomy
            </span>
            {metadataOpen ? (
              <ChevronUp className="h-4 w-4 text-vioba-muted" />
            ) : (
              <ChevronDown className="h-4 w-4 text-vioba-muted" />
            )}
          </button>

          {metadataOpen ? (
            <div className="space-y-5 p-5">
              {/* Slugs & Date */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    VI Slug (read-only ID)
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={docData.slug}
                    className="w-full rounded-xl border border-[#e3d5ea] bg-[#faf8fc] px-3 py-2 font-mono text-xs text-vioba-muted"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    EN Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={docData.enSlug || ''}
                    onChange={(e) => updateDoc({ enSlug: e.target.value.toLowerCase() })}
                    placeholder={docData.slug}
                    className={`w-full rounded-xl border px-3 py-2 font-mono text-xs outline-none ${
                      enSlugInvalid
                        ? 'border-rose-400 focus:border-rose-500'
                        : 'border-[#d8c8e2] focus:border-vioba-purple'
                    }`}
                  />
                  {enSlugInvalid ? (
                    <p className="mt-1 text-[11px] font-semibold text-rose-700">
                      Use lowercase kebab-case only.
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Published Date
                  </label>
                  <input
                    type="date"
                    value={toDateInputValue(docData.publishedAt)}
                    onChange={(e) =>
                      updateDoc({
                        publishedAt: fromDateInputValue(
                          e.target.value,
                          docData.publishedAt || new Date().toISOString(),
                        ),
                      })
                    }
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                  />
                </div>
              </div>

              {/* Featured Image + Focal Point */}
              <div className="space-y-3 rounded-xl border border-[#ebdfd2] bg-[#faf8fc]/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Featured Image
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setFeaturedPickerOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-vioba-lavender/75 px-3 py-1.5 text-xs font-bold text-vioba-purple hover:bg-vioba-lavender"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      {docData.featuredImage?.url ? 'Change Image' : 'Choose / Upload Image'}
                    </button>
                    {docData.featuredImage?.url ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setFocalOpen((prev) => !prev)}
                          className="rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs font-bold text-vioba-ink hover:border-vioba-purple"
                        >
                          {focalOpen ? 'Hide Focal Point' : 'Adjust Focal Point'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateDoc({ featuredImage: undefined });
                            setFocalOpen(false);
                          }}
                          className="rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                        >
                          Remove
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                {docData.featuredImage?.url ? (
                  <div className="space-y-3">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <img
                        src={docData.featuredImage.url}
                        alt={docData.featuredImage.altVi || ''}
                        style={{ objectPosition: getObjectPosition(docData.featuredImage) }}
                        className="h-28 w-44 shrink-0 rounded-xl border border-[#e3d5ea] object-cover"
                      />
                      <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-vioba-muted">
                            Alt text (VI)
                          </label>
                          <input
                            type="text"
                            value={docData.featuredImage.altVi || ''}
                            onChange={(e) =>
                              updateDoc({
                                featuredImage: {
                                  ...docData.featuredImage!,
                                  altVi: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-vioba-muted">
                            Alt text (EN)
                          </label>
                          <input
                            type="text"
                            value={docData.featuredImage.altEn || ''}
                            onChange={(e) =>
                              updateDoc({
                                featuredImage: {
                                  ...docData.featuredImage!,
                                  altEn: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                          />
                        </div>
                      </div>
                    </div>

                    {focalOpen ? (
                      <div className="rounded-xl border border-[#e3d5ea] bg-white p-4">
                        <FocalPointPicker
                          imageUrl={docData.featuredImage.url}
                          value={getFocalPoint(docData.featuredImage)}
                          onChange={(fp) =>
                            updateDoc({
                              featuredImage: {
                                ...docData.featuredImage!,
                                focalPoint: fp,
                              },
                            })
                          }
                          inheritedValue={inheritedFocalPoint}
                          onResetToInherited={
                            inheritedFocalPoint
                              ? () =>
                                  updateDoc({
                                    featuredImage: {
                                      ...docData.featuredImage!,
                                      focalPoint: inheritedFocalPoint,
                                    },
                                  })
                              : undefined
                          }
                          showAspectPreviews
                        />
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <p className="text-xs text-vioba-muted">No featured image selected.</p>
                )}
              </div>

              {/* Collection-specific fields: POSTS */}
              {postDoc ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Post Kind
                    </label>
                    <select
                      value={postDoc.postKind || 'article'}
                      onChange={(e) =>
                        updateDoc({ postKind: e.target.value as PostKind } as Partial<PostDoc>)
                      }
                      className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-vioba-purple"
                    >
                      <option value="article">Article</option>
                      <option value="news">News</option>
                      <option value="event">Event</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Category
                    </label>
                    <select
                      value={postDoc.categoryId || ''}
                      onChange={(e) =>
                        updateDoc({ categoryId: e.target.value } as Partial<PostDoc>)
                      }
                      className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-vioba-purple"
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.slug}>
                          {cat.nameVi}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Author
                    </label>
                    <input
                      type="text"
                      value={postDoc.authorName || ''}
                      onChange={(e) =>
                        updateDoc({ authorName: e.target.value } as Partial<PostDoc>)
                      }
                      className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Tags (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={tagsText}
                      onChange={(e) => handleTagsBlurOrChange(e.target.value)}
                      placeholder="Alzheimer, ADI, UNIDOP"
                      className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                </div>
              ) : null}

              {/* Collection-specific fields: COURSES */}
              {courseDoc ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={courseDoc.startDate || ''}
                      onChange={(e) =>
                        updateDoc({ startDate: e.target.value || undefined } as Partial<CourseDoc>)
                      }
                      className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Format
                    </label>
                    <select
                      value={courseDoc.format || ''}
                      onChange={(e) =>
                        updateDoc({
                          format: (e.target.value || undefined) as CourseDoc['format'],
                        } as Partial<CourseDoc>)
                      }
                      className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    >
                      <option value="">Not specified</option>
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                      <option value="hybrid">Hybrid</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Duration
                    </label>
                    <input
                      type="text"
                      value={courseDoc.duration || ''}
                      onChange={(e) =>
                        updateDoc({ duration: e.target.value } as Partial<CourseDoc>)
                      }
                      placeholder="4 sessions"
                      className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Instructor
                    </label>
                    <input
                      type="text"
                      value={courseDoc.instructor || ''}
                      onChange={(e) =>
                        updateDoc({ instructor: e.target.value } as Partial<CourseDoc>)
                      }
                      className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Fee
                    </label>
                    <input
                      type="text"
                      value={courseDoc.fee || ''}
                      onChange={(e) =>
                        updateDoc({ fee: e.target.value } as Partial<CourseDoc>)
                      }
                      placeholder="Free / ..."
                      className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Registration URL
                    </label>
                    <input
                      type="url"
                      value={courseDoc.registrationUrl || ''}
                      onChange={(e) =>
                        updateDoc({ registrationUrl: e.target.value } as Partial<CourseDoc>)
                      }
                      placeholder="https://..."
                      className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-semibold text-vioba-ink">
                    <input
                      type="checkbox"
                      checked={Boolean(courseDoc.isComingSoon)}
                      onChange={(e) =>
                        updateDoc({ isComingSoon: e.target.checked } as Partial<CourseDoc>)
                      }
                      className="h-4 w-4 rounded accent-vioba-purple"
                    />
                    Coming Soon
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-vioba-ink">
                    <input
                      type="checkbox"
                      checked={Boolean(courseDoc.registrationEnabled)}
                      onChange={(e) =>
                        updateDoc({
                          registrationEnabled: e.target.checked,
                        } as Partial<CourseDoc>)
                      }
                      className="h-4 w-4 rounded accent-vioba-purple"
                    />
                    Registration Enabled
                  </label>
                </div>
              ) : null}

              {/* Collection-specific fields: RESOURCES (Box.com primary workflow) */}
              {resourceDoc ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-[#e3d5ea] bg-white p-4">
                      <label className="block text-xs font-bold uppercase tracking-wide text-vioba-purple">
                        Loại tài liệu (Primary & Multi-type)
                      </label>
                      <select
                        value={resourcePrimaryTypeSlug}
                        onChange={(e) => {
                          const slug = e.target.value;
                          const nextTypes = Array.from(new Set([slug, ...resourceTypeSlugs]));
                          updateDoc({
                            typeSlug: slug,
                            typeSlugs: nextTypes,
                            resourceType:
                              TYPE_SLUG_TO_LEGACY_RESOURCE_TYPE[slug] || 'publication',
                          } as Partial<ResourceDoc>);
                        }}
                        className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-vioba-purple"
                      >
                        {RESOURCE_TYPE_TERMS.map((term) => (
                          <option key={term.slug} value={term.slug}>
                            {term.parentSlug ? `↳ ${term.nameVi}` : term.nameVi}
                          </option>
                        ))}
                      </select>

                      <div className="space-y-1.5 pt-1">
                        {RESOURCE_TYPE_TERMS.map((term) => {
                          const checked = resourceTypeSlugs.includes(term.slug);
                          return (
                            <label
                              key={term.slug}
                              className={`flex items-center gap-2 text-xs ${
                                term.parentSlug ? 'pl-5' : 'font-semibold'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? Array.from(new Set([...resourceTypeSlugs, term.slug]))
                                    : resourceTypeSlugs.filter((s) => s !== term.slug);
                                  const primary = next[0] || resourcePrimaryTypeSlug;
                                  updateDoc({
                                    typeSlugs: next,
                                    typeSlug: primary,
                                    resourceType:
                                      TYPE_SLUG_TO_LEGACY_RESOURCE_TYPE[primary] || 'publication',
                                  } as Partial<ResourceDoc>);
                                }}
                                className="h-3.5 w-3.5 rounded accent-vioba-purple"
                              />
                              <span>{term.nameVi}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2 rounded-xl border border-[#e3d5ea] bg-white p-4">
                      <label className="block text-xs font-bold uppercase tracking-wide text-vioba-purple">
                        Chủ đề tài liệu (Topics)
                      </label>
                      <div className="space-y-1.5 pt-1">
                        {RESOURCE_TOPIC_TERMS.map((term) => {
                          const checked = resourceTopicSlugs.includes(term.slug);
                          return (
                            <label
                              key={term.slug}
                              className={`flex items-center gap-2 text-xs ${
                                term.parentSlug ? 'pl-5' : 'font-semibold'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? Array.from(new Set([...resourceTopicSlugs, term.slug]))
                                    : resourceTopicSlugs.filter((s) => s !== term.slug);
                                  updateDoc({ topicSlugs: next } as Partial<ResourceDoc>);
                                }}
                                className="h-3.5 w-3.5 rounded accent-vioba-purple"
                              />
                              <span>{term.nameVi}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Author / Publishing Date / Format / Tags */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                        Author (VI)
                      </label>
                      <input
                        type="text"
                        value={resourceDoc.author || ''}
                        onChange={(e) =>
                          updateDoc({ author: e.target.value } as Partial<ResourceDoc>)
                        }
                        className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                        Author (EN)
                      </label>
                      <input
                        type="text"
                        value={resourceDoc.enAuthor || ''}
                        onChange={(e) =>
                          updateDoc({ enAuthor: e.target.value } as Partial<ResourceDoc>)
                        }
                        className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                        Format
                      </label>
                      <input
                        type="text"
                        value={resourceDoc.format || ''}
                        onChange={(e) =>
                          updateDoc({ format: e.target.value } as Partial<ResourceDoc>)
                        }
                        placeholder="PDF"
                        className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                        Publishing Date (VI)
                      </label>
                      <input
                        type="text"
                        value={resourceDoc.publishingDate || ''}
                        onChange={(e) =>
                          updateDoc({ publishingDate: e.target.value } as Partial<ResourceDoc>)
                        }
                        placeholder="2026"
                        className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                        Publishing Date (EN)
                      </label>
                      <input
                        type="text"
                        value={resourceDoc.enPublishingDate || ''}
                        onChange={(e) =>
                          updateDoc({
                            enPublishingDate: e.target.value,
                          } as Partial<ResourceDoc>)
                        }
                        placeholder="2026"
                        className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                        Tags (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={tagsText}
                        onChange={(e) => handleTagsBlurOrChange(e.target.value)}
                        className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                      />
                    </div>
                  </div>

                  {/* Box.com / External Embed Links (Primary PDF workflow) */}
                  <div className="space-y-4 rounded-xl border border-[#d8c8e2] bg-vioba-sand/35 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-vioba-purple" />
                        <span className="text-xs font-bold uppercase tracking-wide text-vioba-purple">
                          Box.com / External Document Embed & Download Links
                        </span>
                        {resourceEmbedUrl && resourceEmbedResolved ? (
                          <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                            {resourceEmbedResolved.provider}
                          </span>
                        ) : null}
                      </div>
                      {resourceEmbedUrl ? (
                        <button
                          type="button"
                          onClick={() => setShowResourceEmbedPreview((p) => !p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1 text-xs font-bold text-vioba-purple"
                        >
                          {showResourceEmbedPreview ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Hide preview
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Show preview
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-vioba-muted">
                          Embed URL (VI) - Box.com / Drive / OneDrive / PDF
                        </label>
                        <input
                          type="url"
                          value={resourceDoc.embedUrl || ''}
                          onChange={(e) =>
                            updateDoc({ embedUrl: e.target.value } as Partial<ResourceDoc>)
                          }
                          placeholder="https://app.box.com/s/..."
                          className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-vioba-muted">
                          Embed URL (EN, optional)
                        </label>
                        <input
                          type="url"
                          value={resourceDoc.enEmbedUrl || ''}
                          onChange={(e) =>
                            updateDoc({ enEmbedUrl: e.target.value } as Partial<ResourceDoc>)
                          }
                          placeholder="https://app.box.com/s/..."
                          className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold text-vioba-muted">
                          External Download URL (VI, optional)
                        </label>
                        <input
                          type="url"
                          value={resourceDoc.externalDownloadUrl || ''}
                          onChange={(e) =>
                            updateDoc({
                              externalDownloadUrl: e.target.value,
                            } as Partial<ResourceDoc>)
                          }
                          placeholder="https://app.box.com/s/..."
                          className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <label className="mb-1 block text-[11px] font-bold text-vioba-muted">
                            External Download URL (EN)
                          </label>
                          <input
                            type="url"
                            value={resourceDoc.enExternalDownloadUrl || ''}
                            onChange={(e) =>
                              updateDoc({
                                enExternalDownloadUrl: e.target.value,
                              } as Partial<ResourceDoc>)
                            }
                            className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-vioba-muted">
                            Height (px)
                          </label>
                          <input
                            type="number"
                            min={240}
                            value={resourceDoc.embedHeight || ''}
                            onChange={(e) => {
                              const n = Number(e.target.value);
                              updateDoc({
                                embedHeight: e.target.value && Number.isFinite(n) ? n : undefined,
                              } as Partial<ResourceDoc>);
                            }}
                            placeholder="680"
                            className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-2 text-xs outline-none focus:border-vioba-purple"
                          />
                        </div>
                      </div>
                    </div>

                    {showResourceEmbedPreview && resourceEmbedUrl ? (
                      <DocumentEmbedViewer
                        url={resourceEmbedUrl}
                        title={docData.vi.title || 'Preview'}
                        format={resourceDoc.format}
                        height={resourceDoc.embedHeight}
                      />
                    ) : null}
                  </div>

                  {/* Optional EN Featured Image + Extra Attachments */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-[#e3d5ea] bg-white p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
                          EN Featured Image (optional)
                        </span>
                        <button
                          type="button"
                          onClick={() => setEnFeaturedPickerOpen(true)}
                          className="text-xs font-bold text-vioba-purple hover:underline"
                        >
                          {resourceDoc.enFeaturedImage?.url ? 'Change' : 'Choose'}
                        </button>
                      </div>
                      {resourceDoc.enFeaturedImage?.url ? (
                        <div className="flex items-center gap-3">
                          <img
                            src={resourceDoc.enFeaturedImage.url}
                            alt=""
                            className="h-16 w-24 rounded-lg border border-[#e3d5ea] object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateDoc({
                                enFeaturedImage: undefined,
                              } as Partial<ResourceDoc>)
                            }
                            className="text-xs font-bold text-rose-600 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-vioba-muted">Falls back to VI featured image.</p>
                      )}
                    </div>

                    <div className="space-y-2 rounded-xl border border-[#e3d5ea] bg-white p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
                          Extra Attachments ({resourceDoc.attachments?.length || 0})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateDoc({
                              attachments: [
                                ...(resourceDoc.attachments || []),
                                { labelVi: '', url: '', mimeType: 'application/pdf' },
                              ],
                            } as Partial<ResourceDoc>)
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold text-vioba-purple hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add row
                        </button>
                      </div>
                      <div className="space-y-2">
                        {(resourceDoc.attachments || []).map((att, idx) => (
                          <div key={idx} className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Label VI"
                              value={att.labelVi}
                              onChange={(e) => {
                                const next = [...(resourceDoc.attachments || [])];
                                next[idx] = { ...next[idx], labelVi: e.target.value };
                                updateDoc({ attachments: next } as Partial<ResourceDoc>);
                              }}
                              className="w-28 rounded-lg border border-[#d8c8e2] px-2 py-1 text-xs outline-none focus:border-vioba-purple"
                            />
                            <input
                              type="url"
                              placeholder="Box.com or PDF URL"
                              value={att.url}
                              onChange={(e) => {
                                const next = [...(resourceDoc.attachments || [])];
                                next[idx] = { ...next[idx], url: e.target.value };
                                updateDoc({ attachments: next } as Partial<ResourceDoc>);
                              }}
                              className="min-w-0 flex-1 rounded-lg border border-[#d8c8e2] px-2 py-1 text-xs outline-none focus:border-vioba-purple"
                            />
                            <button
                              type="button"
                              onClick={() => setAttachmentPickerIdx(idx)}
                              title="Pick or upload small PDF (<= 10 MB)"
                              className="rounded-lg border border-[#d8c8e2] bg-[#faf8fc] px-2 py-1 text-[11px] font-bold text-vioba-purple"
                            >
                              Pick
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateDoc({
                                  attachments: (resourceDoc.attachments || []).filter(
                                    (_, i) => i !== idx,
                                  ),
                                } as Partial<ResourceDoc>)
                              }
                              aria-label="Remove attachment"
                              className="rounded-lg border border-rose-200 p-1 text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Collection-specific fields: PAGES */}
              {pageDoc ? (
                <div className="space-y-4">
                  <div className="max-w-xs">
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      Page Template
                    </label>
                    <select
                      value={pageDoc.template || 'standard'}
                      onChange={(e) =>
                        updateDoc({
                          template: e.target.value as PageDoc['template'],
                        } as Partial<PageDoc>)
                      }
                      className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-vioba-purple"
                    >
                      <option value="home">Home</option>
                      <option value="about">About</option>
                      <option value="services">Services</option>
                      <option value="contact">Contact</option>
                      <option value="policy">Policy</option>
                      <option value="standard">Standard</option>
                    </select>
                  </div>

                  {isHomePage ? (
                    <HeroSlideManager
                      slides={heroSlides}
                      onChange={(nextSlides) =>
                        updateDoc({
                          sections: {
                            ...(pageDoc.sections || {}),
                            heroSlides: nextSlides,
                          },
                        } as Partial<PageDoc>)
                      }
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Main Editor Workspace OR Live Preview */}
      {viewMode === 'preview' ? (
        <section className="space-y-6 rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xs sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebdfd2] pb-4">
            <span className="text-xs font-bold uppercase tracking-wide text-vioba-purple">
              Live Public Site Preview
            </span>
            <div className="inline-flex rounded-xl border border-[#e3d5ea] bg-[#faf8fc] p-0.5 text-xs font-bold">
              {(['vi', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setPreviewLocale(lang)}
                  className={`rounded-lg px-3 py-1 uppercase transition ${
                    previewLocale === lang
                      ? 'bg-vioba-purple text-white'
                      : 'text-vioba-ink hover:text-vioba-purple'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const loc = docData[previewLocale];
            const previewImg =
              previewLocale === 'en' && resourceDoc?.enFeaturedImage?.url
                ? resourceDoc.enFeaturedImage
                : docData.featuredImage;
            const previewDocUrl =
              previewLocale === 'en'
                ? resourceDoc?.enEmbedUrl ||
                  resourceDoc?.embedUrl ||
                  resourceDoc?.enExternalDownloadUrl ||
                  resourceDoc?.externalDownloadUrl
                : resourceDoc?.embedUrl || resourceDoc?.externalDownloadUrl;

            return (
              <article className="mx-auto max-w-4xl space-y-6">
                {previewImg?.url ? (
                  <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#e3d5ea]">
                    <img
                      src={previewImg.url}
                      alt={
                        (previewLocale === 'en' ? previewImg.altEn : previewImg.altVi) ||
                        previewImg.altVi ||
                        ''
                      }
                      style={{ objectPosition: getObjectPosition(previewImg) }}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : null}

                <div className="space-y-3">
                  <h1 className="font-heading text-3xl font-bold text-vioba-purple">
                    {loc.title || '(Untitled)'}
                  </h1>
                  {loc.excerpt ? (
                    <p className="text-base leading-relaxed text-vioba-muted">{loc.excerpt}</p>
                  ) : null}
                </div>

                {previewDocUrl ? (
                  <DocumentEmbedViewer
                    url={previewDocUrl}
                    title={loc.title}
                    format={resourceDoc?.format}
                    height={resourceDoc?.embedHeight}
                    locale={previewLocale}
                  />
                ) : null}

                <BlockRenderer html={loc.html} locale={previewLocale} />

                {!loc.html?.trim() && !previewDocUrl ? (
                  <p className="rounded-xl border border-dashed border-[#d8c8e2] bg-[#faf8fc] px-5 py-8 text-center text-sm text-vioba-muted">
                    No content body yet for {previewLocale.toUpperCase()}.
                  </p>
                ) : null}
              </article>
            );
          })()}
        </section>
      ) : (
        <div
          className={
            viewMode === 'split'
              ? 'grid grid-cols-1 gap-5 xl:grid-cols-2'
              : 'grid grid-cols-1 gap-5'
          }
        >
          {/* Vietnamese Pane */}
          {viewMode === 'split' || viewMode === 'vi' ? (
            <section className="flex flex-col gap-4 rounded-2xl border border-[#e3d5ea] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#f0e9f4] pb-3">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-vioba-purple">
                  <span className="rounded bg-vioba-purple/10 px-1.5 py-0.5">VI</span>
                  Vietnamese Content
                </span>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-vioba-muted">
                  Title (VI)
                </label>
                <input
                  type="text"
                  value={docData.vi.title}
                  onChange={(e) => updateLocalized('vi', { title: e.target.value })}
                  placeholder="Tiêu đề tiếng Việt..."
                  className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2.5 font-heading text-base font-bold outline-none focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-vioba-muted">
                  Excerpt (VI)
                </label>
                <textarea
                  rows={2}
                  value={docData.vi.excerpt}
                  onChange={(e) => updateLocalized('vi', { excerpt: e.target.value })}
                  placeholder="Mô tả ngắn gọn..."
                  className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-vioba-muted">
                  Body (VI)
                </label>
                <BlockNoteEditor
                  key={`${docData.id}-vi`}
                  initialBlocks={docData.vi.blocks}
                  initialHtml={docData.vi.html}
                  locale="vi"
                  uploadedBy={uploadedBy}
                  onChange={({ blocks, html }) => updateLocalized('vi', { blocks, html })}
                />
              </div>

              <div className="rounded-xl border border-[#ebdfd2] bg-[#faf8fc]">
                <button
                  type="button"
                  onClick={() => setSeoOpenVi((p) => !p)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-bold text-vioba-muted"
                >
                  <span>SEO Metadata (VI)</span>
                  {seoOpenVi ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                {seoOpenVi ? (
                  <div className="space-y-2 border-t border-[#ebdfd2] p-3.5">
                    <input
                      type="text"
                      value={docData.vi.seoTitle || ''}
                      onChange={(e) => updateLocalized('vi', { seoTitle: e.target.value })}
                      placeholder="SEO Title (defaults to title)"
                      className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                    />
                    <textarea
                      rows={2}
                      value={docData.vi.seoDescription || ''}
                      onChange={(e) =>
                        updateLocalized('vi', { seoDescription: e.target.value })
                      }
                      placeholder="SEO Description (defaults to excerpt)"
                      className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* English Pane */}
          {viewMode === 'split' || viewMode === 'en' ? (
            <section className="flex flex-col gap-4 rounded-2xl border border-[#e3d5ea] bg-white p-5 shadow-2xs">
              <div className="flex items-center justify-between border-b border-[#f0e9f4] pb-3">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sky-800">
                  <span className="rounded bg-sky-100 px-1.5 py-0.5">EN</span>
                  English Content
                </span>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-vioba-ink">
                  <input
                    type="checkbox"
                    checked={Boolean(docData.en.enabled)}
                    onChange={(e) => updateLocalized('en', { enabled: e.target.checked })}
                    className="h-4 w-4 rounded accent-vioba-purple"
                  />
                  Enable /en route
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-vioba-muted">
                  Title (EN)
                </label>
                <input
                  type="text"
                  value={docData.en.title}
                  onChange={(e) => updateLocalized('en', { title: e.target.value })}
                  placeholder="English title..."
                  className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2.5 font-heading text-base font-bold outline-none focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-vioba-muted">
                  Excerpt (EN)
                </label>
                <textarea
                  rows={2}
                  value={docData.en.excerpt}
                  onChange={(e) => updateLocalized('en', { excerpt: e.target.value })}
                  placeholder="Short English summary..."
                  className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-vioba-muted">
                  Body (EN)
                </label>
                <BlockNoteEditor
                  key={`${docData.id}-en`}
                  initialBlocks={docData.en.blocks}
                  initialHtml={docData.en.html}
                  locale="en"
                  uploadedBy={uploadedBy}
                  onChange={({ blocks, html }) => updateLocalized('en', { blocks, html })}
                />
              </div>

              <div className="rounded-xl border border-[#ebdfd2] bg-[#faf8fc]">
                <button
                  type="button"
                  onClick={() => setSeoOpenEn((p) => !p)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-bold text-vioba-muted"
                >
                  <span>SEO Metadata (EN)</span>
                  {seoOpenEn ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                {seoOpenEn ? (
                  <div className="space-y-2 border-t border-[#ebdfd2] p-3.5">
                    <input
                      type="text"
                      value={docData.en.seoTitle || ''}
                      onChange={(e) => updateLocalized('en', { seoTitle: e.target.value })}
                      placeholder="SEO Title (EN)"
                      className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                    />
                    <textarea
                      rows={2}
                      value={docData.en.seoDescription || ''}
                      onChange={(e) =>
                        updateLocalized('en', { seoDescription: e.target.value })
                      }
                      placeholder="SEO Description (EN)"
                      className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                    />
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}
        </div>
      )}

      {/* Footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-vioba-muted">
        <span>
          Changes auto-save to Firestore drafts after 1.5s. Press{' '}
          <kbd className="rounded border border-[#d8c8e2] bg-white px-1.5 py-0.5 font-mono text-[10px]">
            Ctrl+S
          </kbd>{' '}
          to save immediately.
        </span>
        {resourceEmbedUrl ? (
          <a
            href={resourceEmbedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-vioba-purple hover:underline"
          >
            Open Box/document link
            <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </div>

      {/* Media Pickers */}
      <MediaPickerModal
        open={featuredPickerOpen}
        onClose={() => setFeaturedPickerOpen(false)}
        onSelect={handleSelectFeaturedImage}
        accept="images"
        title="Choose Featured Image"
      />

      <MediaPickerModal
        open={enFeaturedPickerOpen}
        onClose={() => setEnFeaturedPickerOpen(false)}
        onSelect={(media) =>
          updateDoc({ enFeaturedImage: mediaDocToRef(media) } as Partial<ResourceDoc>)
        }
        accept="images"
        title="Choose English Featured Image"
      />

      <MediaPickerModal
        open={attachmentPickerIdx !== null}
        onClose={() => setAttachmentPickerIdx(null)}
        onSelect={(media) => {
          if (attachmentPickerIdx === null || !resourceDoc) return;
          const next: ResourceAttachment[] = [...(resourceDoc.attachments || [])];
          next[attachmentPickerIdx] = {
            ...next[attachmentPickerIdx],
            labelVi: next[attachmentPickerIdx]?.labelVi || media.altVi || media.filename,
            url: media.url,
            fileSizeBytes: media.sizeBytes,
            mimeType: media.mimeType,
          };
          updateDoc({ attachments: next } as Partial<ResourceDoc>);
          setAttachmentPickerIdx(null);
        }}
        accept="all"
        title="Select or Upload Attachment (PDF <= 10 MB)"
      />
    </div>
  );
}

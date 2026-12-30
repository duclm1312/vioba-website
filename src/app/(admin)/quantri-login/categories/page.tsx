'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Loader2,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { deleteDocById, listCollectionDocs, saveDoc } from '@/lib/admin-firestore';
import { canEditStructural } from '@/lib/admin-roles';
import { ADMIN_BASE_PATH } from '@/lib/admin-routes';
import { isValidSlug, slugifyVietnamese } from '@/lib/slug';
import type { CategoryDoc } from '@/types/cms';

type ScopeFilter = 'all' | CategoryDoc['scope'];

interface CategoryFormState {
  id: string;
  isNew: boolean;
  scope: CategoryDoc['scope'];
  nameVi: string;
  nameEn: string;
  slug: string;
  enSlug: string;
  order: number;
}

const EMPTY_FORM: CategoryFormState = {
  id: '',
  isNew: true,
  scope: 'post',
  nameVi: '',
  nameEn: '',
  slug: '',
  enSlug: '',
  order: 1,
};

export default function AdminCategoriesPage() {
  const { adminProfile } = useAdminAuth();
  const allowStructural = canEditStructural(adminProfile?.role || 'contributor');
  const [categories, setCategories] = useState<CategoryDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CategoryFormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<CategoryDoc | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listCollectionDocs<CategoryDoc>('categories');
      items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setCategories(items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load categories.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const filtered = useMemo(() => {
    if (scopeFilter === 'all') return categories;
    return categories.filter((c) => c.scope === scopeFilter);
  }, [categories, scopeFilter]);

  const openAddModal = () => {
    const nextOrder =
      categories.length > 0
        ? Math.max(...categories.map((c) => c.order || 0)) + 1
        : 1;
    setForm({ ...EMPTY_FORM, order: nextOrder });
    setSlugTouched(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryDoc) => {
    setForm({
      id: cat.id,
      isNew: false,
      scope: cat.scope || 'post',
      nameVi: cat.nameVi || '',
      nameEn: cat.nameEn || '',
      slug: cat.slug || cat.id,
      enSlug: cat.enSlug || '',
      order: cat.order ?? 0,
    });
    setSlugTouched(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const slug = form.slug.trim();
    const docId = form.isNew ? slug : form.id;

    if (!form.nameVi.trim()) {
      setFormError('Vietnamese name is required.');
      return;
    }
    if (!isValidSlug(slug)) {
      setFormError('Slug must be lowercase kebab-case.');
      return;
    }
    if (form.enSlug.trim() && !isValidSlug(form.enSlug.trim())) {
      setFormError('English slug must be lowercase kebab-case.');
      return;
    }
    if (form.isNew && categories.some((c) => c.id === docId)) {
      setFormError(`Category "${docId}" already exists.`);
      return;
    }

    setSaving(true);
    setFormError(null);
    const payload: CategoryDoc = {
      id: docId,
      slug,
      enSlug: form.enSlug.trim() || undefined,
      nameVi: form.nameVi.trim(),
      nameEn: form.nameEn.trim() || form.nameVi.trim(),
      scope: form.scope,
      order: Number.isFinite(form.order) ? form.order : 0,
    };

    try {
      await saveDoc(
        'categories',
        docId,
        payload as unknown as Record<string, unknown>,
      );
      setModalOpen(false);
      setFeedback(
        form.isNew
          ? `Added category "${payload.nameVi}".`
          : `Updated category "${payload.nameVi}".`,
      );
      await loadCategories();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save category.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDocById('categories', deleteTarget.id);
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setFeedback(`Deleted category "${deleteTarget.nameVi}".`);
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete category.',
      );
    } finally {
      setDeleting(false);
    }
  };

  if (!allowStructural) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#e3d5ea] bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold text-vioba-ink">
          Admin access required
        </h2>
        <p className="mt-2 text-sm text-vioba-muted">
          Only <strong>Owners</strong> and <strong>Admins</strong> can manage Categories.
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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-vioba-purple">
            Categories
          </h2>
          <p className="mt-0.5 text-sm text-vioba-muted">
            Organize posts, resources, and courses ({categories.length} total).
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      {feedback ? (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-[#e3d5ea] bg-white p-4 shadow-2xs">
        {(['all', 'post', 'resource', 'course'] as ScopeFilter[]).map((scope) => (
          <button
            key={scope}
            type="button"
            onClick={() => setScopeFilter(scope)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
              scopeFilter === scope
                ? 'bg-vioba-purple text-white'
                : 'bg-[#f4eef8] text-vioba-ink/80 hover:bg-vioba-lavender'
            }`}
          >
            {scope}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xs">
        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading categories...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-vioba-muted">
            No categories in this scope.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf8fc] text-xs font-bold uppercase tracking-wide text-vioba-muted">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-4 py-3">Vietnamese Name</th>
                  <th className="px-4 py-3">English Name</th>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e9f4]">
                {filtered.map((cat) => (
                  <tr key={cat.id} className="hover:bg-[#faf8fc]/70">
                    <td className="px-5 py-3 font-mono text-xs font-bold text-vioba-muted">
                      {cat.order}
                    </td>
                    <td className="px-4 py-3 font-bold text-vioba-ink">
                      {cat.nameVi}
                    </td>
                    <td className="px-4 py-3 text-vioba-muted">{cat.nameEn}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-lg bg-vioba-lavender/70 px-2 py-0.5 text-xs font-bold capitalize text-vioba-purple-dark">
                        {cat.scope}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-vioba-muted">
                      {cat.slug}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(cat)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1.5 text-xs font-bold text-vioba-purple hover:bg-vioba-purple hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cat)}
                          aria-label={`Delete ${cat.nameVi}`}
                          className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-vioba-purple">
                {form.isNew ? 'Add Category' : 'Edit Category'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-vioba-muted hover:bg-vioba-lavender/50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              {formError ? (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  {formError}
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Scope
                  </label>
                  <select
                    value={form.scope}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        scope: e.target.value as CategoryDoc['scope'],
                      }))
                    }
                    className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  >
                    <option value="post">Post</option>
                    <option value="resource">Resource</option>
                    <option value="course">Course</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Order
                  </label>
                  <input
                    type="number"
                    value={form.order}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        order: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Name (VI)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nameVi}
                    onChange={(e) => {
                      const nameVi = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        nameVi,
                        slug:
                          !slugTouched && prev.isNew
                            ? slugifyVietnamese(nameVi)
                            : prev.slug,
                      }));
                    }}
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Name (EN)
                  </label>
                  <input
                    type="text"
                    value={form.nameEn}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, nameEn: e.target.value }))
                    }
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Slug (VI)
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!form.isNew}
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((prev) => ({
                        ...prev,
                        slug: e.target.value.toLowerCase(),
                      }));
                    }}
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 font-mono text-sm outline-none focus:border-vioba-purple disabled:bg-[#f6f4f8] disabled:text-vioba-muted"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Slug (EN, optional)
                  </label>
                  <input
                    type="text"
                    value={form.enSlug}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        enSlug: e.target.value.toLowerCase(),
                      }))
                    }
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 font-mono text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {form.isNew ? 'Add Category' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Delete modal */}
      {deleteTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-vioba-ink">
                  Delete Category?
                </h3>
                <p className="mt-1 text-sm text-vioba-muted">
                  Remove <strong>{deleteTarget.nameVi}</strong> from Firestore?
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

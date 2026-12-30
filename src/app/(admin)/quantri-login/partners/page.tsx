'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ExternalLink,
  Handshake,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import { deleteDocById, listCollectionDocs, saveDoc } from '@/lib/admin-firestore';
import { canEditStructural } from '@/lib/admin-roles';
import { ADMIN_BASE_PATH } from '@/lib/admin-routes';
import { isValidSlug, slugifyVietnamese } from '@/lib/slug';
import type { PartnerDoc, PublishStatus } from '@/types/cms';

interface PartnerFormState {
  id: string;
  isNew: boolean;
  name: string;
  nameEn: string;
  logoUrl: string;
  websiteUrl: string;
  order: number;
  status: PublishStatus;
}

const EMPTY_FORM: PartnerFormState = {
  id: '',
  isNew: true,
  name: '',
  nameEn: '',
  logoUrl: '',
  websiteUrl: '',
  order: 0,
  status: 'published',
};

export default function AdminPartnersPage() {
  const { adminProfile } = useAdminAuth();
  const allowStructural = canEditStructural(adminProfile?.role || 'contributor');
  const [partners, setPartners] = useState<PartnerDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<PartnerFormState>(EMPTY_FORM);
  const [idTouched, setIdTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PartnerDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  const loadPartners = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listCollectionDocs<PartnerDoc>('partners');
      items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      setPartners(items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load partners.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPartners();
  }, [loadPartners]);

  const openAddModal = () => {
    const nextOrder =
      partners.length > 0
        ? Math.max(...partners.map((p) => p.order || 0)) + 1
        : 1;
    setForm({ ...EMPTY_FORM, order: nextOrder });
    setIdTouched(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (partner: PartnerDoc) => {
    setForm({
      id: partner.id,
      isNew: false,
      name: partner.name || '',
      nameEn: partner.nameEn || '',
      logoUrl: partner.logoUrl || '',
      websiteUrl: partner.websiteUrl || '',
      order: partner.order ?? 0,
      status: partner.status || 'published',
    });
    setIdTouched(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const id = form.id.trim();
    if (!form.name.trim()) {
      setFormError('Partner name is required.');
      return;
    }
    if (!isValidSlug(id)) {
      setFormError('ID must be lowercase kebab-case.');
      return;
    }
    if (form.isNew && partners.some((p) => p.id === id)) {
      setFormError(`Partner ID "${id}" already exists.`);
      return;
    }
    if (!form.logoUrl.trim()) {
      setFormError('Logo URL is required.');
      return;
    }

    setSaving(true);
    setFormError(null);
    const updatedAt = new Date().toISOString();
    const payload: PartnerDoc = {
      id,
      name: form.name.trim(),
      nameEn: form.nameEn.trim() || undefined,
      logoUrl: form.logoUrl.trim(),
      websiteUrl: form.websiteUrl.trim() || undefined,
      order: Number.isFinite(form.order) ? form.order : 0,
      status: form.status,
      updatedAt,
    };

    try {
      await saveDoc(
        'partners',
        id,
        payload as unknown as Record<string, unknown>,
      );
      setModalOpen(false);
      setFeedback(
        form.isNew
          ? `Added partner "${payload.name}".`
          : `Updated partner "${payload.name}".`,
      );
      await loadPartners();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save partner.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (partner: PartnerDoc) => {
    const nextStatus: PublishStatus =
      partner.status === 'published' ? 'draft' : 'published';
    const updatedAt = new Date().toISOString();
    try {
      await saveDoc('partners', partner.id, { status: nextStatus, updatedAt });
      setPartners((prev) =>
        prev.map((p) =>
          p.id === partner.id ? { ...p, status: nextStatus, updatedAt } : p,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update partner status.',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDocById('partners', deleteTarget.id);
      setPartners((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setFeedback(`Deleted partner "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete partner.',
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
          Only <strong>Owners</strong> and <strong>Admins</strong> can manage Partners.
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
            Partners
          </h2>
          <p className="mt-0.5 text-sm text-vioba-muted">
            Manage partner logos displayed on the homepage and About page ({partners.length} total).
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
        >
          <Plus className="h-4 w-4" />
          Add Partner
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

      <div className="overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xs">
        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading partners...
          </div>
        ) : partners.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-vioba-muted">
            No partners added yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf8fc] text-xs font-bold uppercase tracking-wide text-vioba-muted">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-4 py-3">Logo</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Website</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e9f4]">
                {partners.map((partner) => (
                  <tr key={partner.id} className="hover:bg-[#faf8fc]/70">
                    <td className="px-5 py-3 font-mono text-xs font-bold text-vioba-muted">
                      {partner.order}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex h-12 w-24 items-center justify-center rounded-lg border border-[#e8dced] bg-white p-1.5">
                        {partner.logoUrl ? (
                          <img
                            src={partner.logoUrl}
                            alt={partner.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <Handshake className="h-5 w-5 text-vioba-muted/50" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-vioba-ink">{partner.name}</p>
                      {partner.nameEn ? (
                        <p className="text-xs text-vioba-muted">{partner.nameEn}</p>
                      ) : null}
                      <p className="font-mono text-[11px] text-vioba-muted/80">
                        {partner.id}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {partner.websiteUrl ? (
                        <a
                          href={partner.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-vioba-purple hover:underline"
                        >
                          Visit site
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-vioba-muted">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(partner)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize transition ${
                          partner.status === 'published'
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                        }`}
                      >
                        {partner.status}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(partner)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1.5 text-xs font-bold text-vioba-purple hover:bg-vioba-purple hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(partner)}
                          aria-label={`Delete ${partner.name}`}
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
                {form.isNew ? 'Add Partner' : 'Edit Partner'}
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

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Name (VI)
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const name = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name,
                        id: !idTouched && prev.isNew ? slugifyVietnamese(name) : prev.id,
                      }));
                    }}
                    className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Name (EN, optional)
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

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                  Document ID (slug)
                </label>
                <input
                  type="text"
                  required
                  disabled={!form.isNew}
                  value={form.id}
                  onChange={(e) => {
                    setIdTouched(true);
                    setForm((prev) => ({
                      ...prev,
                      id: e.target.value.toLowerCase(),
                    }));
                  }}
                  className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 font-mono text-sm outline-none focus:border-vioba-purple disabled:bg-[#f6f4f8] disabled:text-vioba-muted"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Logo URL
                  </label>
                  <button
                    type="button"
                    onClick={() => setMediaPickerOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-vioba-purple hover:underline"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Choose from Media Library
                  </button>
                </div>
                <input
                  type="url"
                  required
                  value={form.logoUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, logoUrl: e.target.value }))
                  }
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                />
                {form.logoUrl ? (
                  <div className="mt-2 flex h-14 items-center justify-center rounded-xl border border-[#e8dced] bg-[#faf8fc] p-2">
                    <img
                      src={form.logoUrl}
                      alt="Logo preview"
                      className="max-h-full max-w-full object-contain"
                    />
                  </div>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                  Website URL (optional)
                </label>
                <input
                  type="url"
                  value={form.websiteUrl}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, websiteUrl: e.target.value }))
                  }
                  placeholder="https://..."
                  className="w-full rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Display Order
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
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as PublishStatus,
                      }))
                    }
                    className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink hover:bg-vioba-sand/50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {form.isNew ? 'Add Partner' : 'Save Changes'}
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
                  Delete Partner?
                </h3>
                <p className="mt-1 text-sm text-vioba-muted">
                  Remove <strong>{deleteTarget.name}</strong> from Firestore?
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

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(media) =>
          setForm((prev) => ({ ...prev, logoUrl: media.url }))
        }
        accept="images"
        title="Choose Partner Logo"
      />
    </div>
  );
}

'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import { getSiteSettingsDoc, saveSiteSettingsDoc } from '@/lib/admin-firestore';
import { canEditStructural } from '@/lib/admin-roles';
import { ADMIN_BASE_PATH } from '@/lib/admin-routes';
import type { SiteSettingsDoc } from '@/types/cms';

const DEFAULT_SETTINGS: SiteSettingsDoc = {
  siteNameVi: 'VIOBA - Tổ chức Hỗ trợ Người cao tuổi Việt Nam',
  siteNameEn: 'VIOBA - Vietnam Organisation for Better Ageing',
  taglineVi: 'Vì một Việt Nam già hóa chủ động',
  taglineEn: 'For Better Ageing in Vietnam',
  contactEmail: 'contact@vioba.org',
  contactPhones: ['024 3247 4145'],
  addressVi: '',
  addressEn: '',
  socialLinks: {},
  navVi: [],
  navEn: [],
  defaultOgImage: '/images/og-default.png',
};

function moveItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const nextIndex = index + delta;
  if (nextIndex < 0 || nextIndex >= items.length) return items;
  const copy = [...items];
  const [removed] = copy.splice(index, 1);
  copy.splice(nextIndex, 0, removed);
  return copy;
}

export default function AdminSettingsPage() {
  const { adminProfile } = useAdminAuth();
  const allowStructural = canEditStructural(adminProfile?.role || 'contributor');
  const [settings, setSettings] = useState<SiteSettingsDoc>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getSiteSettingsDoc();
        if (!active) return;
        if (data) {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...data,
            contactPhones: Array.isArray(data.contactPhones)
              ? data.contactPhones
              : [],
            socialLinks: data.socialLinks || {},
            navVi: Array.isArray(data.navVi) ? data.navVi : [],
            navEn: Array.isArray(data.navEn) ? data.navEn : [],
          });
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load settings/site from Firestore.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const cleaned: SiteSettingsDoc = {
        ...settings,
        contactPhones: settings.contactPhones
          .map((p) => p.trim())
          .filter(Boolean),
        navVi: settings.navVi
          .map((item) => ({ label: item.label.trim(), href: item.href.trim() }))
          .filter((item) => item.label && item.href),
        navEn: settings.navEn
          .map((item) => ({ label: item.label.trim(), href: item.href.trim() }))
          .filter((item) => item.label && item.href),
        socialLinks: {
          facebook: settings.socialLinks.facebook?.trim() || undefined,
          youtube: settings.socialLinks.youtube?.trim() || undefined,
          instagram: settings.socialLinks.instagram?.trim() || undefined,
          tiktok: settings.socialLinks.tiktok?.trim() || undefined,
          linkedin: settings.socialLinks.linkedin?.trim() || undefined,
        },
      };
      await saveSiteSettingsDoc(cleaned);
      setSettings(cleaned);
      setSavedNotice(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save site settings.',
      );
    } finally {
      setSaving(false);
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
          Only <strong>Owners</strong> and <strong>Admins</strong> can manage Site Settings.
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

  if (loading) {
    return (
      <div className="flex min-h-[280px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading site settings...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-vioba-purple">
            Site Settings
          </h2>
          <p className="mt-0.5 text-sm text-vioba-muted">
            Global metadata, contact details, social links, and navigation stored in{' '}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs">
              settings/site
            </code>
            .
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-5 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Settings
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      ) : null}

      {savedNotice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          Site settings saved to Firestore.
        </div>
      ) : null}

      {/* Brand Identity */}
      <section className="space-y-4 rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xs">
        <h3 className="font-heading text-lg font-bold text-vioba-ink">
          Brand & Identity
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Site Name (VI)
            </label>
            <input
              type="text"
              value={settings.siteNameVi}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, siteNameVi: e.target.value }))
              }
              className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Site Name (EN)
            </label>
            <input
              type="text"
              value={settings.siteNameEn}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, siteNameEn: e.target.value }))
              }
              className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Tagline (VI)
            </label>
            <input
              type="text"
              value={settings.taglineVi}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, taglineVi: e.target.value }))
              }
              className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Tagline (EN)
            </label>
            <input
              type="text"
              value={settings.taglineEn}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, taglineEn: e.target.value }))
              }
              className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Default OpenGraph Image URL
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
            type="text"
            value={settings.defaultOgImage}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev,
                defaultOgImage: e.target.value,
              }))
            }
            className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
          />
          {settings.defaultOgImage ? (
            <div className="mt-2 inline-block overflow-hidden rounded-xl border border-[#e3d5ea] bg-[#faf8fc] p-2">
              <img
                src={settings.defaultOgImage}
                alt="OG Preview"
                className="max-h-28 w-auto rounded-lg object-contain"
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* Contact Details */}
      <section className="space-y-4 rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xs">
        <h3 className="font-heading text-lg font-bold text-vioba-ink">
          Contact Details
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Contact Email
            </label>
            <input
              type="email"
              value={settings.contactEmail}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  contactEmail: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-vioba-muted">
                Phone Numbers
              </label>
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    contactPhones: [...prev.contactPhones, ''],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-bold text-vioba-purple hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                Add phone
              </button>
            </div>
            <div className="space-y-2">
              {settings.contactPhones.map((phone, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => {
                      const next = [...settings.contactPhones];
                      next[idx] = e.target.value;
                      setSettings((prev) => ({ ...prev, contactPhones: next }));
                    }}
                    className="flex-1 rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        contactPhones: prev.contactPhones.filter(
                          (_, i) => i !== idx,
                        ),
                      }))
                    }
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    aria-label="Remove phone"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Address (VI)
            </label>
            <textarea
              rows={2}
              value={settings.addressVi}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, addressVi: e.target.value }))
              }
              className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
              Address (EN)
            </label>
            <textarea
              rows={2}
              value={settings.addressEn}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, addressEn: e.target.value }))
              }
              className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
            />
          </div>
        </div>
      </section>

      {/* Social Links */}
      <section className="space-y-4 rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xs">
        <h3 className="font-heading text-lg font-bold text-vioba-ink">
          Social Links
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            ['facebook', 'youtube', 'instagram', 'tiktok', 'linkedin'] as const
          ).map((network) => (
            <div key={network}>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                {network}
              </label>
              <input
                type="url"
                value={settings.socialLinks[network] || ''}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    socialLinks: {
                      ...prev.socialLinks,
                      [network]: e.target.value,
                    },
                  }))
                }
                placeholder={`https://${network}.com/...`}
                className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2 text-sm outline-none focus:border-vioba-purple"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Navigation Links */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {(
          [
            { key: 'navVi', title: 'Vietnamese Navigation' },
            { key: 'navEn', title: 'English Navigation' },
          ] as const
        ).map(({ key, title }) => (
          <section
            key={key}
            className="space-y-3 rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-vioba-ink">
                {title}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setSettings((prev) => ({
                    ...prev,
                    [key]: [...prev[key], { label: '', href: '/' }],
                  }))
                }
                className="inline-flex items-center gap-1 rounded-lg bg-vioba-lavender/70 px-2.5 py-1.5 text-xs font-bold text-vioba-purple hover:bg-vioba-lavender"
              >
                <Plus className="h-3.5 w-3.5" />
                Add link
              </button>
            </div>

            <div className="space-y-2.5">
              {settings[key].map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Label"
                    value={item.label}
                    onChange={(e) => {
                      const next = [...settings[key]];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setSettings((prev) => ({ ...prev, [key]: next }));
                    }}
                    className="w-2/5 rounded-xl border border-[#d8c8e2] px-3 py-2 text-sm outline-none focus:border-vioba-purple"
                  />
                  <input
                    type="text"
                    placeholder="/path"
                    value={item.href}
                    onChange={(e) => {
                      const next = [...settings[key]];
                      next[idx] = { ...next[idx], href: e.target.value };
                      setSettings((prev) => ({ ...prev, [key]: next }));
                    }}
                    className="flex-1 rounded-xl border border-[#d8c8e2] px-3 py-2 font-mono text-xs outline-none focus:border-vioba-purple"
                  />
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        [key]: moveItem(prev[key], idx, -1),
                      }))
                    }
                    className="rounded-lg border border-[#e3d5ea] p-1.5 text-vioba-muted hover:bg-vioba-lavender/40 disabled:opacity-35"
                    aria-label="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === settings[key].length - 1}
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        [key]: moveItem(prev[key], idx, 1),
                      }))
                    }
                    className="rounded-lg border border-[#e3d5ea] p-1.5 text-vioba-muted hover:bg-vioba-lavender/40 disabled:opacity-35"
                    aria-label="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        [key]: prev[key].filter((_, i) => i !== idx),
                      }))
                    }
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    aria-label="Remove link"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={(media) =>
          setSettings((prev) => ({ ...prev, defaultOgImage: media.url }))
        }
        accept="images"
        title="Choose Default OpenGraph Image"
      />
    </form>
  );
}

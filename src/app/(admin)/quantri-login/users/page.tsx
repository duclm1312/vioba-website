'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import {
  callInviteAdminUser,
  callListAdminUsers,
  callRemoveAdminUser,
  callUpdateAdminRole,
  formatCallableError,
  type ManagedAdminUser,
} from '@/lib/admin-functions';
import { ALL_ADMIN_ROLES, canManageUsers, ROLE_META } from '@/lib/admin-roles';
import { ADMIN_BASE_PATH } from '@/lib/admin-routes';
import type { AdminRole } from '@/types/cms';

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminUsersPage() {
  const { user, adminProfile } = useAdminAuth();
  const role = adminProfile?.role || 'contributor';
  const isOwner = canManageUsers(role);

  const [users, setUsers] = useState<ManagedAdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminRole>('editor');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteResult, setInviteResult] = useState<{
    email: string;
    resetLink: string | null;
    createdNewAuthUser: boolean;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const [removeTarget, setRemoveTarget] = useState<ManagedAdminUser | null>(null);
  const [disableAuthOnRemove, setDisableAuthOnRemove] = useState(false);
  const [removing, setRemoving] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!isOwner) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const list = await callListAdminUsers();
      setUsers(list);
    } catch (err) {
      setError(formatCallableError(err, 'Failed to load CMS users.'));
    } finally {
      setLoading(false);
    }
  }, [isOwner]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const ownerCount = useMemo(
    () => users.filter((u) => u.role === 'owner').length,
    [users],
  );

  const openInviteModal = () => {
    setInviteEmail('');
    setInviteName('');
    setInviteRole('editor');
    setInviteError(null);
    setInviteResult(null);
    setCopiedLink(false);
    setInviteOpen(true);
  };

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const email = inviteEmail.trim().toLowerCase();
    const name = inviteName.trim();
    if (!email || !name) {
      setInviteError('Both display name and email are required.');
      return;
    }

    setInviting(true);
    setInviteError(null);
    setInviteResult(null);
    try {
      const result = await callInviteAdminUser({
        email,
        name,
        role: inviteRole,
      });
      setInviteResult({
        email: result.user.email,
        resetLink: result.resetLink,
        createdNewAuthUser: result.createdNewAuthUser,
      });
      setFeedback(`Added/updated ${result.user.email} as ${ROLE_META[result.user.role].label}.`);
      await loadUsers();
    } catch (err) {
      setInviteError(formatCallableError(err, 'Failed to invite user.'));
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (target: ManagedAdminUser, nextRole: AdminRole) => {
    if (nextRole === target.role) return;
    setUpdatingUid(target.uid);
    setError(null);
    setFeedback(null);
    try {
      await callUpdateAdminRole({ uid: target.uid, role: nextRole });
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: nextRole } : u)),
      );
      setFeedback(
        `Updated ${target.email} to ${ROLE_META[nextRole].label}.`,
      );
    } catch (err) {
      setError(formatCallableError(err, 'Failed to update user role.'));
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    setError(null);
    setFeedback(null);
    try {
      await callRemoveAdminUser({
        uid: removeTarget.uid,
        disableAuth: disableAuthOnRemove,
      });
      setUsers((prev) => prev.filter((u) => u.uid !== removeTarget.uid));
      setFeedback(`Removed ${removeTarget.email} from VIOBA CMS.`);
      setRemoveTarget(null);
      setDisableAuthOnRemove(false);
    } catch (err) {
      setError(formatCallableError(err, 'Failed to remove user.'));
    } finally {
      setRemoving(false);
    }
  };

  const handleCopyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  if (!isOwner) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#e3d5ea] bg-white p-8 text-center shadow-2xs">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-heading text-xl font-bold text-vioba-ink">
          Owner access required
        </h2>
        <p className="mt-2 text-sm text-vioba-muted">
          Only users with the <strong>Owner</strong> role can view, invite, or change CMS team accounts.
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
            CMS Users & Roles
          </h2>
          <p className="mt-0.5 text-sm text-vioba-muted">
            Invite VIOBA staff, assign roles, and manage access without opening Firebase Console ({users.length} accounts).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d8c8e2] bg-white px-3.5 py-2.5 text-xs font-bold text-vioba-purple transition hover:bg-vioba-lavender/50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openInviteModal}
            className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
          >
            <UserPlus className="h-4 w-4" />
            Invite User
          </button>
        </div>
      </div>

      {/* Role permissions reference */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ALL_ADMIN_ROLES.map((roleKey) => (
          <div
            key={roleKey}
            className="rounded-2xl border border-[#e3d5ea] bg-white p-4 shadow-2xs"
          >
            <span
              className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${ROLE_META[roleKey].badgeClass}`}
            >
              {ROLE_META[roleKey].label}
            </span>
            <p className="mt-2 text-xs leading-relaxed text-vioba-muted">
              {ROLE_META[roleKey].description}
            </p>
          </div>
        ))}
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

      {/* Users table */}
      <div className="overflow-hidden rounded-2xl border border-[#e3d5ea] bg-white shadow-2xs">
        {loading ? (
          <div className="flex min-h-[220px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading CMS accounts...
          </div>
        ) : users.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-vioba-muted">
            <Users className="mx-auto mb-2 h-8 w-8 text-vioba-purple/40" />
            No CMS users found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#faf8fc] text-xs font-bold uppercase tracking-wide text-vioba-muted">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="whitespace-nowrap px-4 py-3">Status</th>
                  <th className="whitespace-nowrap px-4 py-3">Last Sign-In</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f0e9f4]">
                {users.map((entry) => {
                  const isSelf = entry.uid === user?.uid;
                  const isLastOwner = entry.role === 'owner' && ownerCount <= 1;

                  return (
                    <tr key={entry.uid} className="hover:bg-[#faf8fc]/70">
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-vioba-ink">
                            {entry.name || entry.email}
                          </span>
                          {isSelf ? (
                            <span className="rounded-full bg-vioba-lavender px-2 py-0.5 text-[10px] font-bold text-vioba-purple-dark">
                              You
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs text-vioba-muted">{entry.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <select
                            value={entry.role}
                            disabled={updatingUid === entry.uid || isLastOwner}
                            title={
                              isLastOwner
                                ? 'Cannot demote the last remaining owner'
                                : 'Change user role'
                            }
                            onChange={(e) =>
                              void handleRoleChange(entry, e.target.value as AdminRole)
                            }
                            className="rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1.5 text-xs font-bold text-vioba-ink outline-none focus:border-vioba-purple disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {ALL_ADMIN_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_META[r].label}
                              </option>
                            ))}
                          </select>
                          {updatingUid === entry.uid ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-vioba-purple" />
                          ) : null}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            entry.disabled
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {entry.disabled ? 'Disabled' : 'Active'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs font-semibold text-vioba-muted">
                        {formatDateTime(entry.lastSignInTime)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        {!isSelf && !isLastOwner ? (
                          <button
                            type="button"
                            onClick={() => {
                              setRemoveTarget(entry);
                              setDisableAuthOnRemove(false);
                            }}
                            title={`Remove ${entry.email}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        ) : (
                          <span className="text-xs text-vioba-muted">Protected</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite User Modal */}
      {inviteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading text-lg font-bold text-vioba-purple">
                Invite CMS User
              </h3>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-vioba-muted hover:bg-vioba-lavender/50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {inviteResult ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <p className="font-bold">
                    {inviteResult.createdNewAuthUser
                      ? 'Account created and added to VIOBA CMS!'
                      : 'Existing account added/updated in VIOBA CMS!'}
                  </p>
                  <p className="mt-1 text-xs">
                    <strong>{inviteResult.email}</strong> can sign in immediately with Google
                    (if using a Google / Workspace email), or set a password using the one-time
                    link below.
                  </p>
                </div>

                {inviteResult.resetLink ? (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wide text-vioba-muted">
                      One-time password setup link
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={inviteResult.resetLink}
                        className="flex-1 rounded-xl border border-[#d8c8e2] bg-[#faf8fc] px-3 py-2 font-mono text-xs text-vioba-ink"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCopyLink(inviteResult.resetLink!)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-vioba-purple px-3.5 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-vioba-muted">
                    Could not generate a password setup link automatically. The user can click
                    &ldquo;Forgot password?&rdquo; on the login screen to set one.
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setInviteOpen(false)}
                    className="rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleInviteSubmit} className="mt-4 space-y-4">
                {inviteError ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                    {inviteError}
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="invite-name"
                    className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted"
                  >
                    Display Name
                  </label>
                  <input
                    id="invite-name"
                    type="text"
                    required
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Nguyen Van A"
                    className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2.5 text-sm outline-none focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="invite-email"
                    className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted"
                  >
                    Email Address
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="staff@vioba.org"
                    className="w-full rounded-xl border border-[#d8c8e2] px-3.5 py-2.5 text-sm outline-none focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="invite-role"
                    className="mb-1 block text-xs font-bold uppercase tracking-wide text-vioba-muted"
                  >
                    Role
                  </label>
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as AdminRole)}
                    className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3.5 py-2.5 text-sm font-semibold outline-none focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                  >
                    {ALL_ADMIN_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-vioba-muted">
                    {ROLE_META[inviteRole].description}
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setInviteOpen(false)}
                    className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink hover:bg-[#faf8fc]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={inviting}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-purple px-4 py-2 text-xs font-bold text-white hover:bg-vioba-purple-dark disabled:opacity-60"
                  >
                    {inviting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Inviting...
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-3.5 w-3.5" />
                        Add User
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}

      {/* Remove User Confirmation Modal */}
      {removeTarget ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-vioba-ink">
                  Remove CMS Access
                </h3>
                <p className="mt-1 text-sm text-vioba-muted">
                  Remove <strong>{removeTarget.email}</strong> ({ROLE_META[removeTarget.role].label})
                  from VIOBA CMS?
                </p>
              </div>
            </div>

            <label className="mt-4 flex items-center gap-2 rounded-xl border border-[#e8dced] bg-[#faf8fc] px-3.5 py-2.5 text-xs font-semibold text-vioba-ink">
              <input
                type="checkbox"
                checked={disableAuthOnRemove}
                onChange={(e) => setDisableAuthOnRemove(e.target.checked)}
                className="h-4 w-4 rounded border-[#d8c8e2] text-vioba-purple"
              />
              Also disable their Firebase Auth login account
            </label>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={removing}
                onClick={() => setRemoveTarget(null)}
                className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink hover:bg-[#faf8fc]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removing}
                onClick={() => void handleConfirmRemove()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Remove Access
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

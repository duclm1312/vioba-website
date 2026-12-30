'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  ExternalLink,
  FileText,
  FolderTree,
  GraduationCap,
  Handshake,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Newspaper,
  Rocket,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '@/components/admin/AdminAuthProvider';
import { subscribeDeployStatus } from '@/lib/admin-firestore';
import { callTriggerPublish, formatCallableError } from '@/lib/admin-functions';
import {
  canEditStructural,
  canManageUsers,
  canPublishSite,
  ROLE_META,
} from '@/lib/admin-roles';
import { ADMIN_BASE_PATH, adminPath } from '@/lib/admin-routes';
import type { DeployStatusDoc } from '@/types/cms';

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  structuralOnly?: boolean;
  ownerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: ADMIN_BASE_PATH, label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: adminPath('posts'), label: 'Posts', icon: Newspaper },
  { href: adminPath('courses'), label: 'Courses', icon: GraduationCap },
  { href: adminPath('resources'), label: 'Library', icon: BookOpen },
  { href: adminPath('pages'), label: 'Pages', icon: FileText, structuralOnly: true },
  { href: adminPath('partners'), label: 'Partners', icon: Handshake, structuralOnly: true },
  { href: adminPath('categories'), label: 'Categories', icon: FolderTree, structuralOnly: true },
  { href: adminPath('media'), label: 'Media Library', icon: ImageIcon },
  { href: adminPath('settings'), label: 'Site Settings', icon: Settings, structuralOnly: true },
  { href: adminPath('users'), label: 'Users', icon: Users, ownerOnly: true },
];

function getSectionTitle(pathname: string | null): string {
  if (!pathname || pathname === ADMIN_BASE_PATH) return 'Dashboard';
  if (pathname.startsWith(adminPath('editor'))) return 'Content Editor';
  const match = NAV_ITEMS.find((item) => !item.exact && pathname.startsWith(item.href));
  return match ? match.label : 'VIOBA CMS';
}

function getDeployBadge(deploy: DeployStatusDoc | null): {
  label: string;
  className: string;
} {
  switch (deploy?.status) {
    case 'queued':
      return {
        label: 'Queued',
        className: 'bg-amber-100 text-amber-800 border-amber-200',
      };
    case 'building':
      return {
        label: 'Building',
        className: 'bg-sky-100 text-sky-800 border-sky-200',
      };
    case 'success':
      return {
        label: 'Published',
        className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      };
    case 'failed':
      return {
        label: 'Failed',
        className: 'bg-rose-100 text-rose-800 border-rose-200',
      };
    default:
      return {
        label: 'Idle',
        className: 'bg-vioba-lavender/70 text-vioba-purple-dark border-[#dcc8ea]',
      };
  }
}

function LoginScreen() {
  const {
    signInWithEmail,
    signInWithGoogle,
    sendPasswordReset,
    authError,
    clearErrors,
  } = useAdminAuth();
  const [mode, setMode] = useState<'signin' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
    } catch {
      // Error surfaced via context
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const targetEmail = email.trim();
    if (!targetEmail) return;
    setSubmitting(true);
    setResetSentEmail(null);
    try {
      await sendPasswordReset(targetEmail);
      setResetSentEmail(targetEmail);
    } catch {
      // Error surfaced via context
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch {
      // Error surfaced via context
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (nextMode: 'signin' | 'reset') => {
    clearErrors();
    setResetSentEmail(null);
    setMode(nextMode);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f4f8] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#e3d5ea] bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <img
            src="/images/vioba-logo.png"
            alt="VIOBA"
            className="h-14 w-auto object-contain"
          />
          <h1 className="mt-4 font-heading text-2xl font-bold text-vioba-purple">
            {mode === 'signin' ? 'VIOBA Content Admin' : 'Reset or Set Password'}
          </h1>
          <p className="mt-1.5 text-sm text-vioba-muted">
            {mode === 'signin'
              ? 'Sign in with an authorized admin account to manage content for vioba.org.'
              : 'Enter your admin email address to receive a link to create or reset your password.'}
          </p>
        </div>

        {authError ? (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {authError}
          </div>
        ) : null}

        {mode === 'reset' && resetSentEmail ? (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            If an account exists for <strong>{resetSentEmail}</strong>, a password reset link has
            been sent. Please check your inbox and spam/junk folder.
          </div>
        ) : null}

        {mode === 'signin' ? (
          <>
            <form onSubmit={handleEmailSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-sm font-semibold text-vioba-ink"
                >
                  Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (authError) clearErrors();
                  }}
                  placeholder="contact@vioba.org"
                  className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3.5 py-2.5 text-sm text-vioba-ink outline-none transition focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-semibold text-vioba-ink"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-xs font-semibold text-vioba-purple hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) clearErrors();
                  }}
                  placeholder="Enter password"
                  className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3.5 py-2.5 text-sm text-vioba-ink outline-none transition focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Sign in with Email
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#e8dced]" />
              <span className="text-xs font-semibold uppercase tracking-wide text-vioba-muted">
                or
              </span>
              <div className="h-px flex-1 bg-[#e8dced]" />
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleClick}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#d8c8e2] bg-white px-4 py-2.5 text-sm font-bold text-vioba-ink transition hover:bg-vioba-sand/60 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Sign in with Google
            </button>
          </>
        ) : (
          <form onSubmit={handleResetSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="mb-1.5 block text-sm font-semibold text-vioba-ink"
              >
                Email
              </label>
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (authError) clearErrors();
                  if (resetSentEmail) setResetSentEmail(null);
                }}
                placeholder="name@vioba.org"
                className="w-full rounded-xl border border-[#d8c8e2] bg-white px-3.5 py-2.5 text-sm text-vioba-ink outline-none transition focus:border-vioba-purple focus:ring-2 focus:ring-vioba-purple/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send reset email
            </button>

            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="inline-flex w-full items-center justify-center rounded-xl border border-[#d8c8e2] bg-white px-4 py-2.5 text-sm font-bold text-vioba-ink transition hover:bg-vioba-sand/60"
            >
              Back to sign in
            </button>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs font-semibold text-vioba-purple hover:underline"
          >
            Back to public website
          </Link>
        </div>
      </div>
    </div>
  );
}

function AccessDeniedScreen() {
  const { user, permissionError, signOutUser } = useAdminAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f6f4f8] px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-8 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-vioba-ink">
              Admin Access Required
            </h1>
            <p className="mt-1 text-sm text-vioba-muted">
              {permissionError ||
                'Your account is not listed in the Firestore admins allowlist.'}
            </p>
          </div>
        </div>

        {user ? (
          <div className="mt-5 space-y-2 rounded-xl border border-[#e3d5ea] bg-[#faf8fc] p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-vioba-muted">Signed in as</span>
              <span className="font-bold text-vioba-ink">{user.email || 'Unknown'}</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-vioba-muted">User UID</span>
              <code className="rounded bg-white px-2 py-0.5 font-mono text-vioba-purple ring-1 ring-[#e3d5ea]">
                {user.uid}
              </code>
            </div>
          </div>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => void signOutUser()}
            className="inline-flex items-center gap-2 rounded-xl bg-vioba-purple px-4 py-2.5 text-sm font-bold text-white transition hover:bg-vioba-purple-dark"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
          <Link
            href="/"
            className="text-sm font-semibold text-vioba-purple hover:underline"
          >
            Return to vioba.org
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, adminProfile, loading, signOutUser } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [deployStatus, setDeployStatus] = useState<DeployStatusDoc | null>(null);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!adminProfile) return;
    let unsub: (() => void) | undefined;
    try {
      unsub = subscribeDeployStatus(
        (status) => setDeployStatus(status),
        () => setDeployStatus(null),
      );
    } catch {
      // Ignore subscription error when uninitialized
    }
    return () => {
      if (unsub) unsub();
    };
  }, [adminProfile]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f6f4f8]">
        <img
          src="/images/vioba-logo.png"
          alt="VIOBA"
          className="h-12 w-auto object-contain opacity-90"
        />
        <div className="flex items-center gap-2 text-sm font-semibold text-vioba-purple">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading VIOBA CMS...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (!adminProfile) {
    return <AccessDeniedScreen />;
  }

  const sectionTitle = getSectionTitle(pathname);
  const deployBadge = getDeployBadge(deployStatus);
  const role = adminProfile.role;
  const roleMeta = ROLE_META[role];
  const allowPublish = canPublishSite(role);
  const allowStructural = canEditStructural(role);
  const allowUsers = canManageUsers(role);
  const isDeployInProgress =
    deployStatus?.status === 'queued' || deployStatus?.status === 'building';

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.ownerOnly && !allowUsers) return false;
    if (item.structuralOnly && !allowStructural) return false;
    return true;
  });

  const handleOpenPublishModal = () => {
    setPublishError(null);
    setPublishSuccess(null);
    setPublishModalOpen(true);
  };

  const handleTriggerPublish = async (force = false) => {
    setPublishing(true);
    setPublishError(null);
    setPublishSuccess(null);
    try {
      const result = await callTriggerPublish(force ? { force: true } : undefined);
      setPublishSuccess(
        `Publish build queued by ${result.triggeredBy}. Deployment usually finishes in 2–3 minutes.`,
      );
    } catch (err) {
      setPublishError(
        formatCallableError(err, 'Failed to trigger live site publish.'),
      );
    } finally {
      setPublishing(false);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[#e8dced] px-4">
        <Link href={ADMIN_BASE_PATH} className="flex items-center gap-2.5">
          <img
            src="/images/vioba-logo.png"
            alt="VIOBA"
            className="h-9 w-auto object-contain"
          />
          <div className="leading-tight">
            <p className="font-heading text-sm font-bold text-vioba-purple">
              VIOBA CMS
            </p>
            <p className="text-[11px] font-semibold text-vioba-muted">
              vioba.org
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-vioba-muted hover:bg-vioba-lavender/50 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : Boolean(pathname?.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-vioba-purple text-white shadow-2xs'
                  : 'text-vioba-ink/85 hover:bg-vioba-lavender/60 hover:text-vioba-purple'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#e8dced] p-3">
        <div className="rounded-xl bg-[#faf8fc] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-bold text-vioba-ink">
              {adminProfile.name}
            </p>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${roleMeta.badgeClass}`}
            >
              {roleMeta.label}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-vioba-muted">
            {adminProfile.email || user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#e3d5ea] bg-white px-3 py-2 text-xs font-bold text-vioba-ink transition hover:border-vioba-coral hover:text-vioba-coral-dark"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f4f8]">
      {/* Desktop fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 border-r border-[#e3d5ea] bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <aside className="relative h-full w-64 max-w-[82vw] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-h-screen flex-col lg:pl-60">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#e3d5ea] bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-[#e3d5ea] p-2 text-vioba-ink hover:bg-vioba-lavender/40 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate font-heading text-lg font-bold text-vioba-ink">
              {sectionTitle}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {deployStatus?.runUrl ? (
              <a
                href={deployStatus.runUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition hover:opacity-85 sm:inline-flex ${deployBadge.className}`}
                title={
                  deployStatus.triggeredAt
                    ? `Last deploy: ${deployStatus.triggeredAt} — click to open GitHub Actions`
                    : 'Open GitHub Actions workflow'
                }
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full bg-current ${isDeployInProgress ? 'animate-pulse' : ''}`}
                />
                {deployBadge.label}
              </a>
            ) : (
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold sm:inline-flex ${deployBadge.className}`}
                title="No automated deploys recorded yet"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {deployBadge.label}
              </span>
            )}

            {allowPublish ? (
              <button
                type="button"
                onClick={handleOpenPublishModal}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-white transition ${
                  isDeployInProgress
                    ? 'bg-sky-600 hover:bg-sky-700'
                    : 'bg-vioba-coral hover:bg-vioba-coral-dark'
                }`}
              >
                {isDeployInProgress ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Rocket className="h-3.5 w-3.5" />
                )}
                <span className="hidden md:inline">
                  {isDeployInProgress ? 'Publishing...' : 'Publish to Live Site'}
                </span>
                <span className="md:hidden">
                  {isDeployInProgress ? 'Live...' : 'Publish'}
                </span>
              </button>
            ) : null}

            <a
              href="https://vioba.org"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1 rounded-xl border border-[#e3d5ea] bg-white px-2.5 py-2 text-xs font-bold text-vioba-purple transition hover:bg-vioba-lavender/50 xl:inline-flex"
            >
              <span>vioba.org</span>
              <ExternalLink className="h-3 w-3" />
            </a>

            <button
              type="button"
              onClick={() => void signOutUser()}
              title={`Sign out (${adminProfile.email || user.email || 'admin'})`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e3d5ea] bg-white px-2.5 py-2 text-xs font-bold text-vioba-ink transition hover:border-vioba-purple hover:text-vioba-purple"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Publish to Live Site Modal */}
      {publishModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-2xl border border-[#e3d5ea] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vioba-coral/15 text-vioba-coral">
                  <Rocket className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-heading text-lg font-bold text-vioba-ink">
                    Publish to Live Site
                  </h3>
                  <p className="text-xs text-vioba-muted">
                    Rebuild static HTML from published Firestore content
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                aria-label="Close publish modal"
                className="rounded-lg p-1 text-vioba-muted hover:bg-vioba-lavender/50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-[#e8dced] bg-[#faf8fc] p-4 text-xs text-vioba-ink/85">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold uppercase tracking-wide text-vioba-muted">
                  Current Status
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${deployBadge.className}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full bg-current ${isDeployInProgress ? 'animate-pulse' : ''}`}
                  />
                  {deployBadge.label}
                </span>
              </div>
              {deployStatus?.triggeredBy ? (
                <p className="mt-2">
                  <span className="font-semibold">Last triggered by:</span>{' '}
                  {deployStatus.triggeredBy}
                </p>
              ) : null}
              {deployStatus?.triggeredAt ? (
                <p className="mt-1">
                  <span className="font-semibold">Time:</span>{' '}
                  {new Date(deployStatus.triggeredAt).toLocaleString('en-GB')}
                </p>
              ) : null}
              {deployStatus?.errorMessage ? (
                <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
                  {deployStatus.errorMessage}
                </p>
              ) : null}
              {deployStatus?.runUrl ? (
                <a
                  href={deployStatus.runUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex items-center gap-1 font-bold text-vioba-purple hover:underline"
                >
                  View GitHub Actions log
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-vioba-muted">
              Publishing starts GitHub Actions to fetch all{' '}
              <strong className="text-vioba-ink">published</strong> content from Firestore,
              build the static site with Pagefind search &amp; SEO redirects, deploy to{' '}
              <strong className="text-vioba-ink">vioba.org</strong> (Firebase Hosting), and
              sync <strong className="text-vioba-ink">vn.vioba.org</strong> (NhanHoa standby
              &amp; backup). Usually takes 2–3 minutes.
            </p>

            {publishError ? (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                {publishError}
              </div>
            ) : null}

            {publishSuccess ? (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
                {publishSuccess}
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPublishModalOpen(false)}
                className="rounded-xl border border-[#d8c8e2] bg-white px-4 py-2 text-xs font-bold text-vioba-ink hover:bg-[#faf8fc]"
              >
                Close
              </button>

              {isDeployInProgress ? (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={() => void handleTriggerPublish(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                >
                  {publishing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Force re-trigger
                </button>
              ) : null}

              <button
                type="button"
                disabled={publishing || isDeployInProgress}
                onClick={() => void handleTriggerPublish(false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-vioba-coral px-4 py-2 text-xs font-bold text-white transition hover:bg-vioba-coral-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {publishing || isDeployInProgress ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Rocket className="h-3.5 w-3.5" />
                )}
                {isDeployInProgress ? 'Build in Progress' : 'Publish Now'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

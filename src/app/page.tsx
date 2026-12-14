import { getSiteSettings } from '@/lib/content';

export default function HomePage() {
  const settings = getSiteSettings();

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-vioba-lavender bg-vioba-sand p-8 shadow-sm md:p-12">
        <span className="inline-block rounded-full bg-vioba-purple px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
          Phase 1 Foundation Ready
        </span>
        <h1 className="mt-4 text-3xl font-bold text-vioba-purple md:text-4xl">
          {settings.siteNameVi}
        </h1>
        <p className="mt-3 text-lg text-vioba-ink/90">
          {settings.taglineVi} — {settings.taglineEn}
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-white p-5">
            <h2 className="text-base font-bold text-vioba-purple">Static Export Architecture</h2>
            <p className="mt-1 text-sm text-vioba-muted">
              Next.js App Router (<code>output: &apos;export&apos;</code>) + Firebase Hosting +
              NhanHoa warm standby.
            </p>
          </div>
          <div className="rounded-xl bg-vioba-lavender/60 p-5">
            <h2 className="text-base font-bold text-vioba-purple">Next Up: Phase 2</h2>
            <p className="mt-1 text-sm text-vioba-ink/80">
              Import WordPress WXR XML + REST API cross-check into Firestore &amp; Cloud Storage.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

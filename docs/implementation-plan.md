# VIOBA.org Migration Plan — Static Next.js + Custom Firebase CMS

## 1. Architecture Overview (Unified Firebase Blaze Stack)

```mermaid
flowchart LR
    subgraph Admin["Custom CMS (/admin SPA)"]
        Editor["BlockNote WYSIWYG\n(Side-by-Side VI/EN)"]
        Media["Media Uploader\n(Browser WebP + PDF)"]
        PublishBtn["One-Click Publish"]
    end

    subgraph Firebase["Firebase (Blaze — Unified Stack)"]
        Auth["Firebase Auth\n(Admin Allowlist)"]
        FS["Firestore\n(Drafts & Published)"]
        Storage["Cloud Storage\n(WebP + PDF, Always-Free US Region)"]
        Fn["Cloud Functions 2nd Gen\n(triggerPublish + Secret Manager)"]
    end

    subgraph GitHub["GitHub"]
        Actions["GitHub Actions\n(Firestore -> next build -> Pagefind)"]
    end

    subgraph Live["Production (vioba.org)"]
        Hosting["Firebase Hosting\n100% Static CDN (10 GB Free)"]
    end

    subgraph Standby["NhanHoa Hosting (Locked-In until 14/05/2028)"]
        Mirror["vn.vioba.org\nFTPS Warm Standby + Rolling Firestore Backups"]
        Legacy["legacy.vioba.org\nFrozen WP Archive (Basic Auth + noindex)"]
    end

    Admin --> Auth
    Editor <--> FS
    Media --> Storage
    PublishBtn --> Fn
    Fn --> Actions
    Actions <--> FS
    Actions --> Hosting
    Actions -->|FTPS Sync + Rolling Backup| Mirror
```

> **Guided Step-by-Step Execution Policy:** Every phase and sub-step below—especially manual tasks in Firebase Console, Google Cloud Billing/Secret Manager, WordPress Admin export, NhanHoa cPanel, and `zonedns.vn` DNS—will be executed interactively with explicit, click-by-click and command-by-command instructions before proceeding to the next step.

### Key Architectural Decisions

1. **100% Static Public Site (`output: 'export'`)**:
   - Next.js App Router builds pure static HTML/CSS/JS into `out/`.
   - Build step reads all `status == 'published'` content from Firestore (via Firebase Admin SDK in CI) and pre-renders every VI and EN route via `generateStaticParams()`.
   - Post-build runs **Pagefind** (`npx pagefind --site out`) to generate a fast client-side full-text search index with zero backend cost.
   - Generates `sitemap.xml` (with `xhtml:link` hreflang alternates), `robots.txt` (`Disallow: /admin`), canonical tags, OpenGraph metadata, and **JSON-LD** (`Organization`, `Article`, `BreadcrumbList`).
   - Preserves WordPress SEO equity via a generated `redirects` array in `firebase.json` (301 redirects from legacy WP URLs to new kebab-case URLs).

2. **Custom `/admin` Panel inside Static Export**:
   - Built as a client-side React SPA under `/admin` using query-parameter routing (e.g., `/admin/editor?collection=posts&id=<docId>`) rather than dynamic `/admin/[id]` path segments, because `output: 'export'` cannot pre-render future Firestore document IDs at build time.
   - Excluded from `sitemap.xml`, `robots.txt`, and Pagefind (`data-pagefind-ignore`).
   - Protected by **Firebase Auth** + Firestore Security Rules checking `admins/{uid}`.

3. **WYSIWYG Block Editor — BlockNote (Confirmed)**:
   - Built on TipTap/ProseMirror, giving WordPress Gutenberg-style `/` slash commands, drag-and-drop block handles, floating formatting toolbar, tables, callouts, and inline image/PDF blocks out of the box.
   - Stores content as **structured BlockNote JSON** (lossless re-editing) alongside pre-rendered **clean semantic HTML** (fast static rendering on public pages without bundling the editor into public routes).
   - Supports **Side-by-Side VI / EN Editing** and **Live Preview** using the exact same React renderer used on the public site.

4. **Media Pipeline — Firebase Cloud Storage (Auto-WebP + PDFs)**:
   - Images uploaded in `/admin` are converted client-side to **WebP** (resized to max 1920px width, quality ~82%).
   - WebP images and PDFs are uploaded directly from `/admin` to **Firebase Cloud Storage** (`uploads/YYYY/MM/...`) with long-lived `Cache-Control` headers, keeping binary files out of the Git repository history.
   - **Always-Free Region Requirement**: Provision the Cloud Storage bucket in `us-central1`, `us-west1`, or `us-east1` at creation time so it stays eligible for Firebase/GCP's Always-Free quotas (5 GB storage, 1 GB/day download, 5,000 Class A & 50,000 Class B operations/month). Bucket region cannot be changed after creation.

5. **One-Click "Publish to Live Site" — 2nd Gen Cloud Function**:
   - A lightweight callable Cloud Function (`triggerPublish`, 2nd Gen) verifies `request.auth` and `admins/{uid}` in Firestore, reads the fine-grained GitHub PAT (scoped *only* to this repository's `Actions: Read & Write`) from **Google Cloud Secret Manager**, and dispatches the GitHub Actions workflow server-side.
   - GitHub Actions updates `system/deploy` in Firestore so `/admin` shows live build status (`queued` → `building` → `success` / `failed`).

6. **Account Ownership, Co-Ownership & Cost Guardrails**:
   - **Personal Init → Company Handoff**: Creating the project under a personal Google account (`"No organization"`) allows adding VIOBA's company Google account anytime as IAM **Owner** or **Editor** (without sharing billing card access), and later transferring full ownership and switching the linked Cloud Billing Account to VIOBA with zero downtime.
   - **Cost Safety**: Set Google Cloud Billing Budget Alerts at \$1 and \$5/month. Because the public site is 100% static HTML/CSS/JS on Firebase Hosting, visitor traffic does not hit Firestore or Cloud Functions.
   - **Existing NhanHoa `WP Basic` Hosting (Locked-In until 14/05/2028)**: Retained as (1) `legacy.vioba.org` frozen Basic-Auth WordPress archive and (2) `vn.vioba.org` automated FTPS warm-standby static mirror + rolling off-cloud Firestore snapshot backup target (see Section 4).

7. **WordPress Dual-Source Migration & UI/UX Upgrade (Confirmed)**:
   - **Primary Export**: WordPress WXR XML (`Tools → Export → All content`) to capture drafts, Yoast/RankMath SEO metadata, custom fields, and WPML/Polylang VI↔EN translation pairs.
   - **Automated Cross-Check**: Reconcile the WXR import against the live **WordPress REST API** (`https://vioba.org/wp-json/wp/v2/...`) and live sitemap/URLs so zero published posts, pages, categories, attachments, or legacy redirect slugs are missed.
   - **UI/UX Audit & Modernized Redesign**: Audit live `vioba.org` (information architecture, brand palette, typography, accessibility/readability for ageing-focused audiences, mobile UX) and build a modernized, faster, higher-accessibility bilingual UI.

8. **DNS, Email & Existing NhanHoa `WP Basic` Hosting (Verified)**:
   - **Email**: Hosted on **Microsoft 365** (`MX: vioba-org.mail.protection.outlook.com.`) — completely independent of NhanHoa web hosting; preserve all M365 `MX`, `TXT` (SPF/DMARC), `autodiscover`, and `_domainkey` DKIM records.
   - **DNS**: Migrated to **Cloudflare Free** on `2026-12-30` (`martin.ns.cloudflare.com` and `maxine.ns.cloudflare.com`, NS3/NS4 cleared at NhanHoa, DNSSEC OFF, SSL/TLS `Full (strict)`). All Firebase (`@`, `www`), Microsoft 365 (`autodiscover`), and NhanHoa (`vn`, `legacy`) records are configured as **`DNS only` (Grey Cloud)** to avoid SSL/AutoSSL conflicts.
   - **NhanHoa `WP Basic` (cPanel + LiteSpeed + CloudLinux, Locked-In until 14/05/2028)**: Primary production hosting stays on **Firebase Hosting** for atomic zero-downtime deploys, global CDN performance for international `/en` readers, and zero second migration when the NhanHoa contract expires in May 2028. NhanHoa serves two locked-in secondary roles (detailed in Section 4):
     - **`legacy.vioba.org`**: Password-protected (`cPanel Directory Privacy` + `noindex`) frozen WordPress archive.
     - **`vn.vioba.org`**: Automated FTPS warm-standby static mirror + rolling 20-snapshot compressed Firestore JSON backup (outside webroot).

---

## 2. Proposed Folder Structure

```text
vioba-website/
├── .github/
│   └── workflows/
│       └── deploy.yml              # Pull Firestore -> next build -> pagefind -> firebase deploy
├── docs/
│   └── implementation-plan.md
├── functions/                      # 2nd Gen Cloud Function (triggerPublish + Secret Manager)
│   ├── src/index.ts
│   └── package.json
├── migration/                      # One-time WP migration scripts & exports (raw dumps gitignored)
│   ├── import-wordpress.ts         # WXR XML / WP REST API -> Firestore + Storage WebP + redirects
│   └── redirects-map.json          # Generated legacy WP -> new kebab-case 301 map
├── public/
│   ├── images/                     # Brand assets (logo, favicon, default OG)
│   └── fonts/
├── scripts/
│   ├── fetch-content.ts            # Build-time Firestore snapshot -> .content-cache/
│   ├── generate-seo.ts             # Generates out/sitemap.xml & out/robots.txt
│   ├── build-redirects.ts          # Writes redirects into firebase.json AND out/.htaccess (for vn.vioba.org)
│   └── pack-backup.ts              # Packs .content-cache/ into timestamped .tar.gz for NhanHoa backups/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout (fonts, metadata base)
│   │   ├── (public)/               # Static public site routes
│   │   │   ├── layout.tsx          # Header, Footer, Language Switcher, Pagefind Search modal
│   │   │   ├── page.tsx            # VI Home (/)
│   │   │   ├── gioi-thieu/page.tsx
│   │   │   ├── dich-vu/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── tin-tuc/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── tai-lieu/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── lien-he/page.tsx
│   │   │   └── en/                 # English mirror routes
│   │   │       ├── page.tsx        # EN Home (/en)
│   │   │       ├── about/page.tsx
│   │   │       ├── services/
│   │   │       │   ├── page.tsx
│   │   │       │   └── [slug]/page.tsx
│   │   │       ├── news/
│   │   │       │   ├── page.tsx
│   │   │       │   └── [slug]/page.tsx
│   │   │       ├── resources/
│   │   │       │   ├── page.tsx
│   │   │       │   └── [slug]/page.tsx
│   │   │       └── contact/page.tsx
│   │   └── (admin)/
│   │       └── admin/              # Client-side CMS SPA (noindex, data-pagefind-ignore)
│   │           ├── layout.tsx      # Firebase Auth Guard + Admin Sidebar
│   │           ├── page.tsx        # Dashboard + Publish Button + Deploy Status
│   │           ├── posts/page.tsx
│   │           ├── pages/page.tsx
│   │           ├── resources/page.tsx
│   │           ├── media/page.tsx
│   │           ├── settings/page.tsx
│   │           └── editor/page.tsx # Side-by-side VI/EN BlockNote editor + Live Preview
│   ├── components/
│   │   ├── public/                 # Header, Footer, Hero, PostCard, BlockRenderer, SearchModal, JsonLd
│   │   └── admin/                  # BlockNoteEditor, BilingualSplitPane, MediaPickerModal, PublishBar
│   ├── lib/
│   │   ├── firebase-client.ts      # Client SDK (used only in /admin)
│   │   ├── firebase-admin.ts       # Admin SDK (used only at build time / scripts)
│   │   ├── content.ts              # Typed build-time data loaders (reads .content-cache/)
│   │   ├── i18n.ts                 # Bilingual helpers, hreflang & slug resolution
│   │   ├── seo.ts                  # Metadata + JSON-LD builders
│   │   └── media-upload.ts         # Client-side WebP conversion + upload
│   └── types/
│       └── cms.ts                  # Shared TypeScript interfaces for Firestore schema
├── firebase.json                   # Hosting config (cleanUrls, headers, 301 redirects)
├── firestore.rules                 # Strict RBAC security rules
├── firestore.indexes.json
├── storage.rules                   # Public cached reads for uploads/, admin-only writes
├── next.config.ts                  # output: 'export', images: { unoptimized: true }
└── package.json
```

---

## 3. Firestore Content Schema

Every translatable document stores a `vi` object and an optional `en` object, plus `slug` (Vietnamese, required, kebab-case) and optional `enSlug` (falls back to `slug` if omitted; EN route is only generated when `en.enabled === true` and `en.title` is non-empty).

```ts
export type PublishStatus = 'draft' | 'published' | 'archived';
export type PostKind = 'article' | 'news' | 'event';

export interface FocalPoint {
  x: number;                 // Horizontal percentage (0-100)
  y: number;                 // Vertical percentage (0-100)
}

export interface MediaRef {
  url: string;
  altVi: string;
  altEn?: string;
  width?: number;
  height?: number;
  focalPoint?: FocalPoint;
}

export interface LocalizedRichContent {
  enabled: boolean;
  title: string;
  excerpt: string;
  blocks: unknown[];         // BlockNote JSON blocks
  html: string;              // Pre-rendered clean HTML for static build
  seoTitle?: string;
  seoDescription?: string;
}

// Shared base for all bilingual publishable collections (extensible via src/lib/collections.ts)
export interface BaseContentDoc {
  id: string;
  slug: string;
  enSlug?: string;
  status: PublishStatus;
  featuredImage?: MediaRef;
  publishedAt: string;
  updatedAt: string;
  vi: LocalizedRichContent;
  en: LocalizedRichContent;
  legacyWpUrl?: string;
}

// Collection: `posts` (Articles, News & Events)
export interface PostDoc extends BaseContentDoc {
  postKind: PostKind;
  categoryId: string;
  tags: string[];
  authorName: string;
}

// Collection: `courses` (Legacy WP CPT: `khoa-hoc`)
export interface CourseDoc extends BaseContentDoc {
  startDate?: string;        // ISO YYYY-MM-DD
  isComingSoon: boolean;
  format?: 'online' | 'offline' | 'hybrid';
  duration?: string;
  instructor?: string;
  registrationEnabled: boolean;
}

// Collection: `resources` (Legacy WP CPT: `docs` / `/thu-vien/`)
export interface ResourceDoc extends BaseContentDoc {
  resourceType: 'publication' | 'policy' | 'guide' | 'report' | 'toolkit';
  typeSlug?: string;
  typeSlugs?: string[];
  topicSlugs?: string[];
  categoryId?: string;
  tags: string[];
  author?: string;
  enAuthor?: string;
  publishingDate?: string;
  enPublishingDate?: string;
  format?: string;
  enFeaturedImage?: MediaRef;
  embedUrl?: string;
  enEmbedUrl?: string;
  embedHeight?: number;
  externalDownloadUrl?: string;
  enExternalDownloadUrl?: string;
  attachments: Array<{
    labelVi: string;
    labelEn?: string;
    url: string;
    fileSizeBytes?: number;
    mimeType: string;
  }>;
}

// Collection: `pages` (Home, About, Services, Contact, Policy)
// Note: `pages/trang-chu` uses `sections.heroSlides` (`HeroSlideConfig[]`) for CMS-managed hero slides.
export interface PageDoc extends BaseContentDoc {
  template: 'home' | 'about' | 'services' | 'contact' | 'policy' | 'standard';
  sections?: Record<string, unknown>;
}

// Collection: `partners` (Replaces GS Logo Slider)
export interface PartnerDoc {
  id: string;
  name: string;
  nameEn?: string;
  logoUrl: string;
  websiteUrl?: string;
  order: number;
  status: PublishStatus;
  updatedAt: string;
}

// Collection: `categories`
export interface CategoryDoc {
  id: string;
  slug: string;
  enSlug?: string;
  nameVi: string;
  nameEn: string;
  scope: 'post' | 'resource' | 'course';
  order: number;
}

// Collection: `media`
export interface MediaDoc {
  id: string;
  url: string;
  path: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  altVi?: string;
  altEn?: string;
  focalPoint?: FocalPoint;
  uploadedBy: string;
  createdAt: string;
}

// Singleton: `settings/site`
export interface SiteSettingsDoc {
  siteNameVi: string;
  siteNameEn: string;
  taglineVi: string;
  taglineEn: string;
  contactEmail: string;
  contactPhones: string[];
  addressVi: string;
  addressEn: string;
  socialLinks: { facebook?: string; youtube?: string; instagram?: string; tiktok?: string; linkedin?: string };
  navVi: Array<{ label: string; href: string }>;
  navEn: Array<{ label: string; href: string }>;
  defaultOgImage: string;
}

// Singleton: `system/deploy`
export interface DeployStatusDoc {
  status: 'idle' | 'queued' | 'building' | 'success' | 'failed';
  triggeredBy: string;
  triggeredAt: string;
  completedAt?: string;
  runUrl?: string;
  errorMessage?: string;
}
```

### Security Rules Summary
- `firestore.rules`: Public reads **disabled** (production is 100% static; CI reads via Firebase Admin SDK). All reads/writes require `request.auth != null && exists(/databases/$(database)/documents/admins/$(request.auth.uid))`.
- `storage.rules`: `uploads/{allPaths=**}` allows public `read` (served with long-lived CDN/browser caching on static pages) and restricts `write` to authenticated admins (`request.auth != null && firestore.exists(/databases/(default)/documents/admins/$(request.auth.uid))`).

### Planned Role-Based Access Control (RBAC)
To be enforced during Phase 5 across `src/types/cms.ts`, `firestore.rules`, `storage.rules`, Cloud Functions, and the `/quantri-login` UI:
- **`BaseContentDoc`**: Add `createdBy?: string` (Firebase Auth UID) to track document ownership for contributors.
- **`AdminUserDoc.role`**: Expand to `'owner' | 'admin' | 'editor' | 'contributor'`.

| Role | Content (`posts`, `courses`, `resources`) | Media (`uploads/`) | Structural (`pages`, Hero Slides, `partners`, `categories`, `settings`) | Publish to Live Site (`triggerPublish`) | CMS Users (`/quantri-login/users`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`owner`** | Full access (create, edit, delete, publish) | Full access (upload, edit, delete) | Full access | Yes | Yes (invite, change role, remove) |
| **`admin`** | Full access (create, edit, delete, publish) | Full access (upload, edit, delete) | Full access | Yes | No |
| **`editor`** | Create, edit, delete, toggle publish status | Upload, edit, delete | No | Yes | No |
| **`contributor`** | Create & edit **own drafts only** (`createdBy == request.auth.uid` and `status == 'draft'`); cannot edit/delete others' docs or set `status: 'published'` | Upload only (for own drafts); cannot delete media | No | No | No |

---

## 4. NhanHoa Secondary Hosting Specification (Until 14/05/2028)

Primary production traffic for `vioba.org` is served from **Firebase Hosting**. NhanHoa `WP Basic` (`wordpress-hosting08`, active until **14/05/2028**) runs Linux **cPanel + LiteSpeed + CloudLinux + MySQL + AutoSSL** and serves two locked-in secondary roles with zero risk to production SEO or security.

### 4.1 Isolated cPanel Directory & Least-Privilege FTP Layout

```text
/home/<cpanel_user>/
├── public_html/                    # Existing WordPress install -> re-pointed to legacy.vioba.org
└── vioba_standby/                  # Chroot root for dedicated CI FTP user (ci-deploy@vioba.org)
    ├── www/                        # Document Root of vn.vioba.org (Next.js out/ + .htaccess)
    └── backups/                    # OUTSIDE webroot (not HTTP-accessible): rolling 20 .tar.gz Firestore snapshots
```

- **Isolation & Least Privilege**: The GitHub Actions FTP account (`ci-deploy@vioba.org`) is chrooted strictly to `/home/<cpanel_user>/vioba_standby/`, so CI can update `./www/` and `./backups/` while having **zero read/write access** to `legacy.vioba.org` (`public_html/`) or any other cPanel directory.
- **Non-Public Backups**: Because `./backups/` sits outside `vn.vioba.org`'s Document Root (`./www/`), Firestore JSON snapshots cannot be accessed over HTTP, while NhanHoa's built-in daily server backup automatically backs up both `www/` and `backups/` off Google Cloud.

### 4.2 `vn.vioba.org` LiteSpeed `.htaccess` Parity

Because `vn.vioba.org` is served by LiteSpeed/Apache instead of Firebase Hosting, `scripts/build-redirects.ts` generates `out/.htaccess` alongside updating `firebase.json`:

1. **Clean URLs & Static 404** (matching Firebase `cleanUrls: true`):
   - `RewriteEngine On` serves `<path>.html` or `<path>/index.html` cleanly without `.html` extensions and sets `ErrorDocument 404 /404.html`.
2. **Host-Aware SEO Protection (`X-Robots-Tag`)**:
   - Sends `Header set X-Robots-Tag "noindex, nofollow"` **only when `HTTP_HOST` matches `vn.vioba.org` (or legacy `mirror.vioba.org`)**.
   - Prevents duplicate-content indexing during normal operation, while automatically allowing normal search indexing if `vioba.org` DNS ever fails over to NhanHoa.
3. **Legacy WordPress 301 Redirects**:
   - Every mapping in `migration/redirects-map.json` is emitted as an explicit `.htaccess` `RewriteRule ... [R=301,L]`.
4. **Static Asset Caching & CloudLinux Inode Protection**:
   - Long-lived `Cache-Control` headers for `/_next/static/*`, fonts, and images.
   - CI sync overwrites `./www/` cleanly (`dangerous-clean-slate: true` in `FTP-Deploy-Action`), and `./backups/` keeps only a **rolling window of the latest 20 compressed `.tar.gz` snapshots** (`firestore-snapshot-YYYYMMDD-HHMMSS.tar.gz`) to stay well within CloudLinux inode limits.

### 4.3 `legacy.vioba.org` Frozen WordPress Archive Hardening

- Create subdomain `legacy.vioba.org` in cPanel (AutoSSL issues HTTPS automatically) and add its `A` record in `zonedns.vn` pointing to the `wordpress-hosting08` IP.
- Point `legacy.vioba.org`'s Document Root to the existing WordPress directory (`public_html/`).
- In `wp-config.php`, pin `WP_HOME` and `WP_SITEURL` to `'https://legacy.vioba.org'` and add `define('DISALLOW_FILE_EDIT', true);` and `define('DISALLOW_FILE_MODS', true);` so plugins/themes stay frozen.
- Enable **cPanel → Directory Privacy** (HTTP Basic Auth username + password) on the WordPress root folder and add `Header always set X-Robots-Tag "noindex, nofollow"` to its `.htaccess`. This blocks bots, brute-force scanners, and search crawlers completely while keeping the old WordPress admin/posts browsable for VIOBA staff.

### 4.4 Emergency DNS Failover Runbook (Firebase → NhanHoa & Back)

- **Trigger**: Only needed during a prolonged Firebase Hosting outage or severe international connectivity disruption in Vietnam.
- **Failover Steps**:
  1. In NhanHoa cPanel, ensure `vioba.org` / `www.vioba.org` can route to `/home/<cpanel_user>/vioba_standby/www/` (with AutoSSL active).
  2. In `zonedns.vn`, point `@` (`A` record) and `www` to the `wordpress-hosting08` IP (use a low TTL such as `300s`–`600s` ahead of time if fast cutover is desired).
  3. Public VI/EN pages, Pagefind search, and 301 redirects serve immediately from Vietnam (note: `/admin` edits pause until failback, and external Firebase Storage image URLs stay cached or fall back if international links are disrupted).
- **Failback**: Restore `@` and `www` records in `zonedns.vn` back to Firebase Hosting.

### 4.5 May 2028 Contract Sunset Checklist (`14/05/2028`)

1. Download final archives of `legacy.vioba.org` (WP files + MySQL `.sql` dump from phpMyAdmin/cPanel Backup) and the latest snapshot from `vioba_standby/backups/` to VIOBA's permanent archival drive (e.g., Microsoft 365 OneDrive/SharePoint).
2. Remove the FTPS sync/backup job from `.github/workflows/deploy.yml` and delete `NHANHOA_FTP_*` secrets from GitHub Repository Settings.
3. Remove `legacy.vioba.org` and `vn.vioba.org` DNS `A` records from `zonedns.vn` (or Cloudflare).
4. Let the NhanHoa `WP Basic` contract expire naturally on `14/05/2028` with **zero downtime or changes** to `vioba.org` on Firebase Hosting.

---

## 5. Step-by-Step Implementation Plan

| Phase | Scope | Key Deliverables |
| :--- | :--- | :--- |
| **Phase 0: Pre-Code & Audit** ✅ | Firebase Blaze setup, NhanHoa prep, WP export & UI audit | Firebase Blaze project (`vioba-org`) + `₫25,000` budget alert + Storage (`us-west1`), `mirror.vioba.org` cPanel & FTP prep (`103.28.36.200`), WXR XML export (`298` items), live `vioba.org` UI/UX & Yoast sitemap audit. |
| **Phase 1: Foundation** ✅ | Project scaffolding & Firebase config | Next.js 15 (`output: 'export'`), Tailwind CSS v4 (VIOBA palette & fonts), TypeScript, Firebase SDKs, `.firebaserc`, `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, extensible `cms.ts` + `collections.ts`, `fetch-content.ts` + `content.ts`. |
| **Phase 2: WP Migration** ✅ | Ingest & verify existing `vioba.org` content | `migration/import-wordpress.ts` + `migration/lib/html-to-blocks.ts`: converted `113` media assets to WebP in Firebase Storage, imported `30` posts (`29` published, `1` draft), `6` courses, `5` resources, `8` pages, `7` partners, `3` categories, `settings/site`, and `74` 301 redirects (`51 / 51` live Yoast URLs matched). |
| **Phase 3: Public Static Site** ✅ | Improved UI, bilingual routes, SEO & Pagefind | Upgraded VI + `/en` design system (`99` static pages), header language switcher, `BlockRenderer`, `hreflang` + canonical + JSON-LD, `sitemap.xml` (`56` URLs) + `robots.txt` + `out/.htaccess` (`74` 301s + host-aware `noindex`), `pack-backup.ts`, Pagefind static search (`95` pages indexed). |
| **Phase 4: Custom `/quantri-login` CMS** ✅ | Editor, Auth, Media & Preview | Masked `/quantri-login` SPA (no `/admin`), Firebase Auth (Email/Password, Google, Forgot password) + `admins/{uid}` guard, collection/settings managers, Box.com-primary PDF workflow, Media Library (WebP + Focal Point Picker), side-by-side VI/EN **BlockNote** editor (`/document` embed block, Hero Slide Manager, auto-save, Live Preview). |
| **Phase 5: Publish Pipeline & Cutover** ✅ | CI/CD, NhanHoa standby/legacy, QA & Launch | Deployed 2nd Gen `triggerPublish` + 4 RBAC user-management functions, Secret Manager, 4-role RBAC + `/quantri-login/users`, decoupled `deploy.yml` (~2m3s) + weekly `sync-mirror.yml`, live DNS cutover (`vioba.org` + `www.vioba.org` on Firebase Hosting, `vn.vioba.org` standby + `noindex`, `legacy.vioba.org` frozen with 401 Basic Auth + `noindex` + AutoSSL). Optional post-launch: Steps 5.6 & 5.8. |

### Detailed Execution Steps (Guided One Step at a Time)

#### Phase 0: Pre-Code Setup & Live Site Audit (Completed 2026-12-14)
- **0.1** ✅ Created Firebase project `vioba-org` under personal Google account, upgraded to **Blaze**, configured `₫25,000`/month budget alert.
- **0.2** ✅ Enabled **Authentication** (Email/Password + Google Sign-In), **Cloud Firestore** (`asia-southeast1`, production mode, scheduled backups off), **Cloud Storage** (`us-west1` Always-Free region, production mode), **Firebase Hosting**, and registered `vioba-web`.
- **0.3** ✅ Seeded admin accounts (`contact@vioba.org` and `duclm92@gmail.com`) in Firebase Auth and Firestore `admins/{uid}`.
- **0.4** ✅ Exported `migration/raw/vioba-export.xml` (1.88 MB, 298 items: 31 posts, 9 pages, 6 `khoa-hoc`, 5 `docs`, 7 `gs-logo-slider`, 146 attachments).
- **0.5** ✅ Completed live `vioba.org` visual UI/UX audit (brand palette `#753999` / `#ff6660` / `#f8f0e7` / `#e9ddf1`, fonts `Roboto Slab` + `Nunito Sans`, contact details, accessibility & link issues) and Yoast `sitemap_index.xml` 100% URL cross-check.
- **0.6** ✅ Prepared NhanHoa cPanel (`nhviolhb`, IP `103.28.36.200`): created `/home/nhviolhb/vioba_standby/{www,backups}`, attached `mirror.vioba.org` subdomain *(renamed to `vn.vioba.org` in Phase 5)*, created chrooted FTP user `ci_deploy@vioba.org`, and added `mirror` `A` record (`103.28.36.200`) on `zonedns.vn`.

#### Phase 1: Foundation & Firebase Configuration (Completed 2026-12-14)
- **1.1** ✅ Initialized Next.js 15 (App Router, TypeScript, Tailwind CSS v4) with `output: 'export'`, `images: { unoptimized: true }`, VIOBA brand theme (`src/app/globals.css`), `Roboto_Slab` + `Nunito_Sans` (`src/app/layout.tsx`), and verified static build shell.
- **1.2** ✅ Configured `.firebaserc`, `firebase.json` (`cleanUrls: true`, cache headers, `noindex` on `/admin/**`), `firestore.rules`, `firestore.indexes.json`, and `storage.rules`.
- **1.3** ✅ Implemented extensible `BaseContentDoc` schema (`src/types/cms.ts`), central collection registry (`src/lib/collections.ts`), Firebase Client SDK (`src/lib/firebase-client.ts`), Firebase Admin SDK (`src/lib/firebase-admin.ts`), and `.env.example`.
- **1.4** ✅ Created build-time content fetcher (`scripts/fetch-content.ts`) and typed loaders (`src/lib/content.ts`).

#### Phase 2: WordPress Migration & REST API / Sitemap Reconciliation (Completed 2026-12-15)
- **2.1** ✅ Built `migration/import-wordpress.ts` and `migration/lib/html-to-blocks.ts` to parse `vioba-export.xml`, strip Stackable/Gutenberg noise and Facebook emoji PNGs, normalize tags, extract ACF course/resource fields, merge the VI/EN ADI post pair, and convert content into semantic HTML + BlockNote JSON blocks.
- **2.2** ✅ Cross-checked against live `https://vioba.org/sitemap_index.xml` (`51 / 51` live URLs matched, `missing=0`, including `/YYYY/category/slug` permalinks).
- **2.3** ✅ Downloaded, optimized (`sharp` max 1920px WebP @ 82%), and uploaded `113` unique media assets to Firebase Cloud Storage (`uploads/migrated/...`), creating `113` `media` Firestore records.
- **2.4** ✅ Committed `posts` (`30`), `courses` (`6`), `resources` (`5`), `pages` (`8`), `partners` (`7`), `categories` (`3`), and `settings/site` to Firestore, generated `74` 301 redirect rules in `migration/redirects-map.json`, and verified with `npm run fetch-content`.

#### Phase 3: Public Static Website (Completed 2026-12-15)
- **3.1** ✅ Implemented upgraded VIOBA design system (`src/app/globals.css`, `SiteHeader`, `SiteFooter`, `PageHero`, `Cards`) with official logo/favicon (`public/images/`), accessible editorial prose (`17px` / `1.8` line-height), portrait framing (`object-top`), dark hero scrims, equal-height grids, and header `VI | EN` language switcher.
- **3.2** ✅ Built all bilingual VI (`src/app/(public)/(vi)/...`) and EN (`src/app/(public)/en/...`) routes (`Home`, `About`, `Services`, `Courses` + `[slug]`, `Library` + `[slug]`, `Articles` + `[slug]` with client filter/tags/pagination, `Contact` with inquiry form + map, `Policy`), generating `99` static pages via `generateStaticParams()`.
- **3.3** ✅ Added per-page SEO metadata, `hreflang` alternates, canonical URLs (`src/lib/seo.ts`), and JSON-LD (`Organization`, `Article`, `Course`, `BreadcrumbList`).
- **3.4** ✅ Built `scripts/generate-seo.ts` (`out/sitemap.xml` with `56` URLs + `out/robots.txt`), `scripts/build-redirects.ts` (`firebase.json` + `out/.htaccess` with `74` 301s and host-aware `noindex` on `mirror.vioba.org`), `scripts/pack-backup.ts` (`out-backups/*.json.gz`), and **Pagefind** static search (`95` pages, `2,570` words indexed).
- **3.5** ✅ Implemented the Universal Document Embed Viewer (`src/lib/embed.ts`, `src/components/public/DocumentEmbedViewer.tsx`, `BlockRenderer` `<div data-doc-embed>` inline support, and `LibraryViews` integration) supporting **Box.com**, **Google Drive / Docs / Slides / Sheets**, **OneDrive / SharePoint**, **Office Online** (`.doc`/`.docx`/`.ppt`/`.pptx`/`.xls`/`.xlsx`), and direct **PDF** files with fullscreen expand, multi-file tabs, and legacy `[/dflip]` sanitization.

#### Phase 4: Custom `/quantri-login` CMS (Completed 2026-12-28)
- **4.1** ✅ Built the masked `/quantri-login` SPA shell (removed `/admin` so it returns 404, intentionally omitted `/quantri-login` from `robots.txt`, protected via `X-Robots-Tag: noindex, nofollow` + `data-pagefind-ignore`) with Firebase Auth login (Email/Password, Google Sign-In, and Forgot password reset flow) verifying `admins/{uid}`, plus query-parameter routing (`/quantri-login/editor?collection=posts&id=...`).
- **4.2** ✅ Built collection list views (Dashboard, Posts, Courses, Resources with `Loại tài liệu` / `Chủ đề tài liệu` filters and embed provider badge, Pages, Partners CRUD, Categories CRUD, and `settings/site` manager) with status filters, quick draft/published toggle, search, slug validation, and responsive column wrapping.
- **4.3** ✅ Integrated the **BlockNote** WYSIWYG editor (`0.59.0` with Mantine v8 for Next 15 compatibility and Vietnamese-subset `Nunito Sans` / `Roboto Slab` font overrides) with `/` slash commands, custom `/document` embed block (Box.com, Google Drive, OneDrive, PDF/Office with live preview), side-by-side VI/EN split-pane editing, debounced 1.5s auto-save + `Ctrl+S`, Live Preview using `BlockRenderer`, Featured Image `FocalPointPicker` with inherited media defaults, **Homepage Hero Slide Manager** (`pages/trang-chu` `sections.heroSlides` + one-click default image restore), and Resource taxonomy + Box.com primary embed/download fields.
- **4.4** ✅ Built the Media Library & `MediaPickerModal` (client-side Canvas/WebP conversion max 1920px @ 82%, SVG passthrough, optional <= 10 MB PDF upload with Box.com guidance for large documents, `storage.rules` updated for admin deletes) with per-asset `FocalPointPicker` (`Hero 16:7`, `Card 16:10`, `Banner 21:9` previews) wired into Partners, Site Settings, Editor, and BlockNote.

#### Phase 5: Publish Pipeline, NhanHoa Standby/Legacy & DNS Cutover
- **5.1** ✅ Implemented and deployed the 2nd Gen callable Cloud Function `functions/src/index.ts` (`triggerPublish`) verifying `admins/{uid}` with `role in ['owner', 'admin', 'editor']` (blocking `contributor`), reading the fine-grained GitHub PAT from **Cloud Secret Manager**, dispatching GitHub Actions, and updating `system/deploy` (plus 4 user-management functions & 1-day container cleanup).
- **5.2** ✅ Built the Publish Bar / modal in `/quantri-login` listening to `system/deploy` in real time (`idle` → `queued` → `building` → `success`/`failed`), enabled for `owner`, `admin`, and `editor` (hidden/read-only for `contributor`).
- **5.3** ✅ Created decoupled GitHub Actions workflows (Option 1 for fast deploys & low Actions minutes): `.github/workflows/deploy.yml` (`fetch-content` → `next build` with deterministic `buildId` & `.next/cache` → `generate-seo` → `build-redirects` → `pagefind` → `firebase deploy --only hosting` → fast `--backups-only` FTPS upload of the compressed Firestore snapshot & 20-backup rotation in `vioba_standby/backups/`), and `.github/workflows/sync-mirror.yml` (weekly Monday 03:00 AM GMT+7 + manual `workflow_dispatch` running `scripts/sync-nhanhoa.ts` SHA-256 manifest diff FTPS sync to `vn.vioba.org` at `vioba_standby/www/`). *(Ops switch completed in Phase 5: `vn.vioba.org` subdomain in NhanHoa cPanel pointing to `/home/nhviolhb/vioba_standby/www/` and `vn` `A` record `103.28.36.200` on NhanHoa DNS; AutoSSL green.)*
- **5.4** ✅ Set up and froze `legacy.vioba.org` on NhanHoa cPanel (Document Root pointing to existing WordPress `public_html/`, `wp-config.php` `WP_HOME`/`WP_SITEURL` pinned to `https://legacy.vioba.org` + `DISALLOW_FILE_EDIT`/`DISALLOW_FILE_MODS`, **Directory Privacy** HTTP Basic Auth, `X-Robots-Tag: noindex, nofollow` before line 1 of `.htaccess`, and green AutoSSL). Verified `401 Unauthorized` + `WWW-Authenticate: Basic realm="VIOBA Legacy WordPress Archive"` + `X-Robots-Tag: noindex, nofollow`. Pre-freeze backups stored safely; full reversible rollback procedure in [docs/rollback-to-wordpress.md](rollback-to-wordpress.md).
- **5.5** ✅ Completed live DNS cutover and verification on `2026-12-30`: updated `@` `A` record (`103.28.36.200` → `199.36.158.100`, TTL `5m`) and `www` `CNAME` (`vioba.org.` → `vioba-org.web.app.`, TTL `5m`) on NhanHoa DNS while keeping all Microsoft 365 (`MX`, `TXT`, `autodiscover`, `_dmarc`, DKIM), `vn`, and `legacy` records untouched. Verified live: `https://vioba.org` (`200 OK` on Firebase Hosting Singapore edge), `https://www.vioba.org` (`301` → `https://vioba.org/`), `https://vioba.org/docs/nghi-quyet-80-2026-nq-hdnd` (`301` → `/thu-vien/nghi-quyet-80-2026-nq-hdnd`), `https://vioba.org/robots.txt` (`200 OK`), `https://vioba.org/sitemap.xml` (`200 OK`, `application/xml`), `https://vioba.org/quantri-login` (`200 OK` + `X-Robots-Tag: noindex, nofollow`), `https://vioba.org/admin` (`404 Not Found`), and `https://vn.vioba.org` (`200 OK` + `X-Robots-Tag: noindex, nofollow`).
- **5.6** ✅ Migrated DNS management from `zonedns.vn` to **Cloudflare Free** on `2026-12-30` (12 exact records, all set to `DNS only` Grey Cloud, SSL/TLS `Full (strict)`, NS3/NS4 cleared at NhanHoa, DNSSEC OFF). Verified live at PIR RDAP and `8.8.8.8`: `martin.ns.cloudflare.com` / `maxine.ns.cloudflare.com`, all records identical, and all 4 HTTPS endpoints (`vioba.org` `200`, `www.vioba.org` `301`, `vn.vioba.org` `200` + `noindex`, `legacy.vioba.org` `401` + `noindex`) passing.
- **5.7** ✅ Enforced the 4-role RBAC matrix (`owner`, `admin`, `editor`, `contributor`) in `src/types/cms.ts` (adding `createdBy?: string` to `BaseContentDoc` and `'contributor'` to `AdminUserDoc.role`), `firestore.rules`, `storage.rules`, and the `/quantri-login` UI; plus built and verified the owner-only `/quantri-login/users` invite & role-management page backed by 2nd Gen callable Cloud Functions (`listAdminUsers`, `inviteAdminUser`, `updateAdminRole`, `removeAdminUser`).
- **5.8** *(Optional / Deferred — Email Deliverability via NhanHoa CSP)* Because Microsoft 365 is resold through NhanHoa (no direct tenant admin portal access), request the two DKIM CNAME targets (`selector1._domainkey` and `selector2._domainkey`) and ask NhanHoa support to toggle DKIM signing ON for `vioba.org` via a support ticket, then add both CNAMEs as `DNS only` (Grey Cloud) in Cloudflare.

# VIOBA.org Website & CMS

Production repository for **[vioba.org](https://vioba.org)** (Vietnam Organisation for Better Ageing) — a bilingual (Vietnamese / English) **100% static Next.js site** deployed to **Firebase Hosting**, powered by a custom client-side **BlockNote + Firebase CMS** at `/quantri-login`, with automated **GitHub Actions** publishing, off-cloud backups, and a warm-standby mirror in Vietnam.

---

## Live Endpoints

| URL | Purpose | Notes |
| :--- | :--- | :--- |
| `https://vioba.org` | Primary production site (VI) | Firebase Hosting (global CDN, HSTS, HTTP/3) |
| `https://vioba.org/en` | English version | Bilingual routes with `hreflang` alternates |
| `https://www.vioba.org` | Redirect alias | `301` → `https://vioba.org/` |
| `https://vioba.org/quantri-login` | Custom CMS | Masked route (`noindex, nofollow`; `/admin` returns `404`) |
| `https://vn.vioba.org` | Warm-standby static mirror | NhanHoa (Vietnam); `X-Robots-Tag: noindex, nofollow` |
| `https://legacy.vioba.org` | Frozen WordPress archive | HTTP Basic Auth (`401`) + `noindex`; retired `14/05/2028` |

---

## Infrastructure & Architecture

```mermaid
flowchart LR
    subgraph CMS["Custom CMS (/quantri-login SPA)"]
        Editor["BlockNote Editor\n(Side-by-Side VI/EN)"]
        Media["Media Uploader\n(WebP + <= 10 MB PDF)"]
        PublishBtn["Publish to Live Site"]
    end

    subgraph Firebase["Firebase Project: vioba-org (Blaze)"]
        Auth["Firebase Auth\n(Email/Pass + Google)"]
        FS["Cloud Firestore\n(asia-southeast1)"]
        Storage["Cloud Storage\n(us-west1 Always-Free)"]
        Fn["Cloud Functions 2nd Gen\n(asia-southeast1 + Secret Manager)"]
    end

    subgraph CI["GitHub Actions (Node 22)"]
        Deploy["deploy.yml\n(Manual / Publish button, ~2m)"]
        MirrorSync["sync-mirror.yml\n(Weekly Mon 03:00 GMT+7)"]
    end

    subgraph DNS["Cloudflare Free DNS"]
        CF["DNS only (Grey Cloud)\nSSL/TLS: Full (strict)"]
    end

    subgraph Prod["Primary Hosting"]
        Hosting["Firebase Hosting\nvioba.org (out/)"]
    end

    subgraph NhanHoa["NhanHoa WP Basic (until 14/05/2028)"]
        Standby["vn.vioba.org\n(vioba_standby/www)"]
        Backups["Off-Cloud Backups\n(vioba_standby/backups)"]
        Legacy["legacy.vioba.org\n(Frozen WP, Basic Auth)"]
    end

    CMS --> Auth
    Editor <--> FS
    Media --> Storage
    PublishBtn --> Fn
    Fn --> Deploy
    Deploy <--> FS
    Deploy --> Hosting
    Deploy -->|Compressed .json.gz| Backups
    MirrorSync <--> FS
    MirrorSync -->|SHA-256 diff FTPS| Standby
    CF -.-> Hosting
    CF -.-> Standby
    CF -.-> Legacy
```

### Core Services
- **Frontend & Search:** Next.js 15 App Router (`output: 'export'`), React 19, Tailwind CSS v4, TypeScript, **Pagefind** static full-text search (`Ctrl+K` / header modal). No runtime Node.js server is needed in production.
- **Firebase (`vioba-org`, Blaze plan):**
  - **Hosting:** Serves static `out/` with `cleanUrls: true`, immutable caching for `/_next/static/**`, `X-Robots-Tag: noindex, nofollow` on `/quantri-login/**`, and 301 redirects from legacy WordPress URLs (`firebase.json`).
  - **Authentication:** Email/Password and Google Sign-In; access gated by `admins/{uid}` in Firestore.
  - **Cloud Firestore (`asia-southeast1`):** Stores drafts, published content, media metadata, site settings, and `system/deploy` status. Public reads are **disabled** (`firestore.rules`); the static build reads via Firebase Admin SDK in CI.
  - **Cloud Storage (`us-west1` — Always-Free US region):** Stores client-converted WebP images (max 1920px @ 82%) and optional small PDFs (`<= 10 MB`). Large library PDFs are hosted on **Box.com** and embedded via `DocumentEmbedViewer` (which also supports Google Drive, OneDrive/SharePoint, Office Online, and direct PDFs).
  - **Cloud Functions 2nd Gen (`asia-southeast1`):** `triggerPublish`, `listAdminUsers`, `inviteAdminUser`, `updateAdminRole`, and `removeAdminUser` (`functions/src/index.ts`). The fine-grained GitHub PAT is stored in **Google Cloud Secret Manager** (`GITHUB_DEPLOY_TOKEN`).
  - **Cost Guardrail:** Monthly Cloud Billing budget alert is set at `₫25,000` (~`$1` USD). Public visitor traffic never hits Firestore or Cloud Functions.
- **DNS & Email:**
  - **DNS:** Managed on **Cloudflare Free** (`martin.ns.cloudflare.com`, `maxine.ns.cloudflare.com`), SSL/TLS **`Full (strict)`**, DNSSEC **OFF**. All Firebase (`@`, `www`), Microsoft 365 (`autodiscover`), and NhanHoa (`vn`, `legacy`) records use **`DNS only` (Grey Cloud)** to prevent proxy/AutoSSL conflicts.
  - **Email:** Hosted on **Microsoft 365** (`MX: vioba-org.mail.protection.outlook.com`), completely decoupled from web hosting. *(Optional DKIM `selector1`/`selector2._domainkey` CNAMEs can be requested via NhanHoa CSP support when desired.)*
- **Secondary Hosting (NhanHoa `WP Basic`, active until `14/05/2028`):**
  - Chrooted CI FTP directory `/home/nhviolhb/vioba_standby/`:
    - `www/` — Document root for `vn.vioba.org` (receives static `out/` + auto-generated `.htaccess` with clean URLs, 301 redirects, and host-aware `noindex`).
    - `backups/` — **Outside webroot** (not HTTP-accessible); stores rolling compressed Firestore snapshots (`firestore-snapshot-*.json.gz`).
  - `public_html/` — Frozen WordPress install served only at `legacy.vioba.org` behind HTTP Basic Auth + `noindex`.

---

## Repository Structure

```text
vioba-website/
├── .github/workflows/
│   ├── deploy.yml              # Fast deploy: Firestore -> build -> Firebase Hosting + backup
│   └── sync-mirror.yml         # Weekly/manual SHA-256 diff FTPS sync to vn.vioba.org
├── docs/
│   ├── implementation-plan.md  # Full architecture specs, NhanHoa & May 2028 sunset runbook
│   ├── rollback-to-wordpress.md# Reversible WordPress rollback guide + DNS snapshot
│   └── conversation-log.md     # Project decision history
├── functions/                  # 2nd Gen Cloud Functions (triggerPublish + RBAC user mgmt)
├── migration/                  # One-time WP & HelpAge import scripts + redirects-map.json
├── public/images/              # Official VIOBA SVG/PNG logos & favicon
├── scripts/
│   ├── fetch-content.ts        # Build-time Firestore export -> .content-cache/
│   ├── generate-seo.ts         # Generates out/sitemap.xml & out/robots.txt
│   ├── build-redirects.ts      # Syncs 301s to firebase.json & generates out/.htaccess
│   ├── pack-backup.ts          # Packs .content-cache/*.json -> out-backups/*.json.gz
│   ├── sync-nhanhoa.ts         # FTPS backup uploader & SHA-256 mirror sync
│   └── update-deploy-status.ts # Writes build state to Firestore system/deploy
├── src/
│   ├── app/
│   │   ├── (public)/(vi)/      # Vietnamese routes (/, /ve-chung-toi, /khoa-hoc, /thu-vien, ...)
│   │   ├── (public)/en/        # English routes (/en, /en/about, /en/courses, /en/library, ...)
│   │   └── (admin)/quantri-login/ # Masked CMS SPA (Dashboard, Editor, Media, Users, Settings)
│   ├── components/
│   │   ├── public/             # Header, Footer, SearchModal, Cards, HeroSlider, DocumentEmbedViewer
│   │   ├── views/              # Shared bilingual page views
│   │   └── admin/              # BlockNoteEditor, ContentEditorView, ContentListManager, MediaPicker
│   ├── lib/                    # Firebase SDKs, content loaders, collections, i18n, SEO, RBAC
│   └── types/cms.ts            # Shared Firestore schema (BaseContentDoc + extensible types)
├── firebase.json               # Hosting, Firestore, and Storage config
├── firestore.rules             # 4-role RBAC rules (public reads disabled)
├── firestore.indexes.json      # Firestore composite indexes
└── storage.rules               # Public cached reads for uploads/, RBAC writes/deletes
```

---

## Local Development Setup

### Prerequisites
- **Node.js 22+** and `npm`
- Access to the **`vioba-org`** Firebase project (ask the repository owner to invite your Google account as an IAM member and/or CMS `owner`)

### 1. Clone & Install
```bash
git clone https://github.com/duclm1312/vioba-website.git
cd vioba-website
npm install
```

### 2. Configure Local Environment Files *(gitignored)*
1. **`.env.local`**: Copy `.env.example` to `.env.local` and fill in the `NEXT_PUBLIC_FIREBASE_*` values from **Firebase Console → Project settings → General → Your apps → `vioba-web`**. (Leave `FIREBASE_SERVICE_ACCOUNT_JSON` blank locally.)
2. **`firebase-service-account.json`**: Download from **Firebase Console → Project settings → Service accounts → Generate new private key** and save it at the repo root (`./firebase-service-account.json`).

> **Security:** Never commit `.env.local` or `firebase-service-account.json`.

### 3. Pull Live Content & Run Dev Server
```bash
npm run fetch-content
npm run dev
```
Open `http://localhost:3000` (VI), `http://localhost:3000/en` (EN), or `http://localhost:3000/quantri-login` (CMS).

### Useful npm Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run fetch-content` | Pull published Firestore content into `.content-cache/` |
| `npm run build` | Build static Next.js output into `out/` |
| `npm run build:seo` | Generate `out/sitemap.xml`, `out/robots.txt`, `out/.htaccess`, and sync `firebase.json` redirects |
| `npm run build:search` | Build Pagefind static search index into `out/pagefind/` |
| `npm run build:full` | Run `fetch-content` → `build` → `build:seo` → `build:search` |
| `npm run pack:backup` | Compress `.content-cache/*.json` into `out-backups/firestore-snapshot-*.json.gz` |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |

---

## Working With the Site (Workflows)

> **Important:** Pushing commits to `main` does **NOT** trigger a deployment. Both GitHub Actions workflows only run on `workflow_dispatch` (or the weekly mirror schedule), so pushing code changes is always safe.

### A. Content Updates (Editorial Team)
1. Sign in at **`https://vioba.org/quantri-login`**.
2. Create or edit posts, courses, library resources, homepage hero slides, partners, categories, or site settings (auto-saves drafts to Firestore every 1.5s; `Ctrl+S` saves immediately).
3. Set status to **`Published`** and click **Publish to Live Site**.
4. `.github/workflows/deploy.yml` runs (~2 minutes): fetches Firestore → builds static HTML/SEO/Pagefind → deploys to Firebase Hosting → uploads a compressed Firestore backup to NhanHoa `/backups/` → updates `system/deploy` live status in the CMS.

### B. Code, Design & Layout Changes (Developers)
1. Pull latest `main`, edit code in `src/`, and preview with `npm run dev`.
2. Verify before pushing:
   ```bash
   npm run typecheck
   npm run build:full
   ```
3. Commit and push to `origin/main`. *(Live site is unchanged until published.)*
4. Trigger deployment via **Publish to Live Site** inside `/quantri-login`, **or** in GitHub → **Actions → Build & Deploy VIOBA Static Site → Run workflow**.

### C. Adding a New Custom Post Type
The CMS uses a shared `BaseContentDoc` pattern (`src/types/cms.ts`) and central registry (`src/lib/collections.ts`). To add a new collection later:
1. Define the interface extending `BaseContentDoc` in `src/types/cms.ts`.
2. Register it in `src/lib/collections.ts` (and `scripts/fetch-content.ts` / `scripts/generate-seo.ts`).
3. Add its public Next.js route templates under `src/app/(public)/(vi)/` and `src/app/(public)/en/`.

### D. Deploying Firebase Rules or Cloud Functions
When editing `firestore.rules`, `storage.rules`, `firestore.indexes.json`, or `functions/`:
```bash
# Rules & indexes
npx firebase deploy --only firestore:rules,firestore:indexes,storage

# Cloud Functions (requires functions/ dependencies installed)
npm --prefix functions install
npm --prefix functions run build
npx firebase deploy --only functions
```

### E. Required GitHub Repository Secrets
Configured under **GitHub → Settings → Secrets and variables → Actions**:
- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_SERVICE_ACCOUNT_JSON`
- `NHANHOA_FTP_SERVER`
- `NHANHOA_FTP_USERNAME`
- `NHANHOA_FTP_PASSWORD`

---

## CMS Roles (4-Role RBAC)

Defined in `src/lib/admin-roles.ts` and enforced in `firestore.rules`, `storage.rules`, and Cloud Functions. Owners manage accounts at **`/quantri-login/users`**.

| Role | Content & Media | Structural Pages & Settings | Publish to Live Site | Manage CMS Users |
| :--- | :--- | :--- | :--- | :--- |
| **`owner`** | Full access | Full access | Yes | Yes |
| **`admin`** | Full access | Full access | Yes | No |
| **`editor`** | Create, edit, delete, publish | No | Yes | No |
| **`contributor`** | Own drafts only + image upload | No | No | No |

---

## Backups, Standby Mirror & Failover

- **Automated Off-Cloud Firestore Backups (every deploy):** `deploy.yml` runs `npm run pack:backup` and uploads `firestore-snapshot-YYYYMMDD-HHMMSS.json.gz` via FTPS to `/home/nhviolhb/vioba_standby/backups/` on NhanHoa (outside the webroot, rotating the latest **20** snapshots). NhanHoa also performs daily server-level backups.
- **Automated Warm-Standby Mirror (`vn.vioba.org`):** `.github/workflows/sync-mirror.yml` runs every **Monday at 03:00 AM GMT+7** (and anytime manually) using SHA-256 manifest diffing (`scripts/sync-nhanhoa.ts`) to upload only changed files to `vioba_standby/www/`.
- **Emergency Failover (Firebase → NhanHoa):** Update `@` (`A`) and `www` in Cloudflare DNS to `103.28.36.200` (`DNS only`) and route `vioba.org` to `vioba_standby/www/` in NhanHoa cPanel. The auto-generated `.htaccess` removes `noindex` automatically whenever `HTTP_HOST` is `vioba.org`.
- **Legacy WordPress Rollback:** If ever needed before `14/05/2028`, follow [docs/rollback-to-wordpress.md](docs/rollback-to-wordpress.md).
- **May 2028 NhanHoa Sunset (`14/05/2028`):** Download final archives from `legacy.vioba.org` + `vioba_standby/backups/`, remove FTPS sync steps & `NHANHOA_FTP_*` secrets, delete `vn`/`legacy` DNS records, and let the NhanHoa contract expire with zero impact on `vioba.org`.

---

## Operational Documentation

- [docs/implementation-plan.md](docs/implementation-plan.md) — Detailed architecture, NhanHoa cPanel layout, failover runbook, and May 2028 sunset checklist
- [docs/rollback-to-wordpress.md](docs/rollback-to-wordpress.md) — Step-by-step rollback procedure & pre-cutover DNS snapshot
- [docs/conversation-log.md](docs/conversation-log.md) — Decision log & complete launch history

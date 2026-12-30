# VIOBA.org Website Migration

Migration of **vioba.org** (Vietnam Organisation for Better Ageing) from WordPress to a **100% static Next.js (App Router, `output: 'export'`) + GitHub + Firebase Hosting** architecture with a custom `/admin` CMS.

## Current Progress & Handoff Summary

This repo was initialized to carry forward our planning session so work can resume seamlessly from another machine.

### Decided Architecture
- **Production Site**: 100% static export (`output: 'export'`) deployed to **Firebase Hosting**.
  - Clean kebab-case URLs, bilingual VI (`/`) & EN (`/en/...`) with `hreflang` and optional `enSlug`.
  - **Pagefind** static full-text search, `sitemap.xml`, `robots.txt`, JSON-LD, and 301 redirects from legacy WordPress URLs.
- **Custom `/admin` CMS (No TinaCMS)** on a unified **Firebase Blaze (Pay-as-you-go)** project:
  - Client-side React SPA under `/admin` (excluded from sitemap, robots, and Pagefind).
  - **Firebase Auth** (admin login) + **Cloud Firestore** (drafts, auto-save, live preview, structured pages/posts/resources).
  - **Firebase Cloud Storage**: Direct browser-to-Storage upload of client-converted WebP images and PDFs, secured by `storage.rules` (`admins/{uid}` write access, public cached read access).
  - **Firebase Cloud Functions (2nd Gen)**: Lightweight callable function (`triggerPublish`) storing the fine-grained GitHub PAT in **Cloud Secret Manager** to trigger GitHub Actions securely server-side.
  - **Gutenberg-style WYSIWYG Block Editor** (**BlockNote** — confirmed) with `/` slash commands, drag-and-drop blocks, inline media uploads, and side-by-side VI/EN editing.
  - **One-Click "Publish to Live Site"**: Calls `triggerPublish` → dispatches GitHub Actions (`fetch published content from Firestore` → `next build` → `pagefind` → `firebase deploy --only hosting`).
- **WordPress Migration & UI/UX Upgrade**:
  - **Dual-Source Migration**: Primary **WXR XML Export** (`Tools → Export`) cross-checked automatically against the live **WordPress REST API** (`vioba.org/wp-json/wp/v2/...`) and sitemap so nothing is missed.
  - **UI Redesign**: Audit the live `vioba.org` UI and modernize layout, typography, accessibility, and mobile UX in the new Next.js build.

### Account Ownership, Billing, DNS & Cost Guardrails
- **Unified Firebase Blaze Stack**: Initiated under your personal Google/Firebase account on the **Blaze (pay-as-you-go)** plan.
  - **Co-ownership & Future Transfer**: VIOBA's company Google account can be added anytime via IAM (`Owner` or `Editor`) without exposing personal card details, and full project ownership + Cloud Billing Account can be transferred to VIOBA later with zero downtime.
  - **Always-Free Storage Region**: Provision the Firebase Cloud Storage bucket in `us-central1`, `us-west1`, or `us-east1` (the only regions with Firebase/GCP Always-Free quotas: 5 GB storage, 1 GB/day download, 5,000 uploads & 50,000 downloads/month).
  - **Budget Alerts**: Configure Google Cloud Billing Budget Alerts (e.g., at \$1 and \$5/month) as a safety net. Because the public site is 100% static, traffic spikes will not hit Firestore or Cloud Functions.
- **Email & DNS**:
  - **Email**: Hosted on **Microsoft 365** (`vioba-org.mail.protection.outlook.com.`) — decoupled from NhanHoa web hosting. Keep all `MX`, `SPF`, `DKIM`, and `autodiscover` records untouched during cutover.
  - **DNS**: Migrated to **Cloudflare Free** (`martin.ns.cloudflare.com`, `maxine.ns.cloudflare.com`, SSL/TLS `Full (strict)`, DNSSEC OFF, all Firebase/M365/NhanHoa records on `DNS only` Grey Cloud).
- **Existing NhanHoa `WP Basic` Hosting (cPanel, Locked-In until 14/05/2028)**:
  - Primary `vioba.org` runs on **Firebase Hosting** (atomic deploys, global CDN speed, and zero second migration when the NhanHoa contract ends in May 2028).
  - NhanHoa is locked in for two secondary roles until `14/05/2028`: **`legacy.vioba.org`** (frozen, Basic-Auth protected WordPress archive) and **`vn.vioba.org`** (automated FTPS warm-standby static mirror + rolling 20-snapshot compressed Firestore JSON backups outside webroot).

### Current Progress & Next Steps
All architecture, hosting, migration, and operational decisions are locked in (full specification and Phase 0–5 walkthrough in [docs/implementation-plan.md](docs/implementation-plan.md)):
1. **Phase 0 ✅ Complete**: Firebase Blaze project `vioba-org` (`₫25,000` budget alert, Auth, Firestore `asia-southeast1`, Storage `us-west1`, Hosting, `admins/{uid}`), NhanHoa `mirror.vioba.org` (`vioba_standby/{www,backups}`, FTP `ci_deploy@vioba.org`, DNS `A` `103.28.36.200`), WXR XML export (`298` items), and live `vioba.org` UI/UX + Yoast sitemap audit.
2. **Phase 1 ✅ Complete**: Next.js 15 App Router (`output: 'export'`), Tailwind CSS v4 (VIOBA palette & `Roboto Slab` / `Nunito Sans`), Firebase config & rules (`firebase.json`, `firestore.rules`, `storage.rules`, `firestore.indexes.json`), extensible `BaseContentDoc` CMS schema + collection registry (`src/types/cms.ts`, `src/lib/collections.ts`), SDK helpers, and `scripts/fetch-content.ts` + `src/lib/content.ts`.
3. **Phase 2 ✅ Complete**: Migrated all WordPress content via WXR XML + live Yoast sitemap cross-check (`51 / 51` live URLs matched, `0` missing): `113` media assets converted to WebP and uploaded to Firebase Cloud Storage (`us-west1`), `30` posts (`29` published including merged bilingual VI/EN ADI post, `1` empty draft), `6` courses, `5` library resources, `8` pages, `7` partners, `3` categories, `settings/site`, and `74` 301 redirect rules in [migration/redirects-map.json](migration/redirects-map.json). Verified end-to-end with `npm run fetch-content` and `npm run build`.
4. **Phase 3 ✅ Complete**: Built the redesigned bilingual public website (`99` static pages across VI & `/en`), header `VI | EN` switcher + `Ctrl+K` Pagefind static search (`95` pages indexed, `2,570` words), `sitemap.xml` (`56` URLs with `hreflang`) + `robots.txt`, JSON-LD (`Organization`, `Article`, `Course`, `BreadcrumbList`), `74` 301 redirects synced into `firebase.json` and `out/.htaccess` (with host-aware `noindex` on `mirror.vioba.org`), and `scripts/pack-backup.ts`.
5. **Phase 4 ✅ Complete**: Built the masked `/quantri-login` custom CMS SPA (removed `/admin` so it returns 404, intentionally omitted `/quantri-login` from `robots.txt`, protected via `X-Robots-Tag: noindex, nofollow` + `data-pagefind-ignore`), Firebase Auth login (Email/Password, Google Sign-In, Forgot password flow) verifying `admins/{uid}`, Dashboard, Posts/Courses/Resources/Pages/Partners/Categories/Site Settings managers, Media Library (client-side WebP max 1920px @ 82%, optional <= 10 MB PDF upload, Box.com primary PDF workflow, per-asset Focal Point Picker + reusable `MediaPickerModal`), side-by-side VI/EN **BlockNote** editor (custom `/document` embed block, Mantine v8 compatible with Next 15, Vietnamese-subset fonts), Homepage Hero Slide Manager (`pages/trang-chu`), debounced 1.5s auto-save, and Live Preview.
6. **Phase 5 ✅ Live Launch & Cloudflare DNS Complete (2026-12-30)**: Deployed Cloud Functions (`triggerPublish` + 4 user-management functions), 4-role RBAC + owner-only `/quantri-login/users` page, decoupled GitHub Actions (`deploy.yml` ~2m3s + weekly `sync-mirror.yml`), cut over live DNS (`vioba.org` `200 OK` on Firebase Hosting, `www.vioba.org` `301` → `vioba.org`), verified `vn.vioba.org` (`200 OK` + `noindex`), froze old WordPress at `legacy.vioba.org` (`401 Basic Auth` + `noindex` + green AutoSSL), and completed **Step 5.6 (Cloudflare Free DNS)** live on `martin.ns.cloudflare.com` / `maxine.ns.cloudflare.com`. Optional future task: **Step 5.8** (request M365 DKIM `selector1`/`selector2._domainkey` CNAMEs from NhanHoa CSP support when desired).

### Continuing on Another Computer (Office Setup)
1. Clone or pull the repo:
   ```bash
   git clone https://github.com/duclm1312/vioba-website
   cd vioba-website
   npm install
   ```
2. Copy or re-create the gitignored local files:
   - **`.env.local`**: Copy `.env.example` to `.env.local` and paste the `vioba-web` SDK values from **Firebase Console → Project settings → General → Your apps**.
   - **`firebase-service-account.json`**: Download from **Firebase Console → Project settings → Service accounts → Generate new private key** and save at the repo root (`./firebase-service-account.json`).
   - **`migration/raw/vioba-export.xml`**: Copy from your home PC (only needed until Phase 2 migration finishes, or re-export in 10s from WordPress **Tools → Export → All content**).

### Future Advertising Options (Feasibility Reference)
The static Next.js (`output: 'export'`) + Firebase Hosting + custom `/admin` CMS architecture supports future advertising slots via two approaches:
- **Option A — Programmatic Ads (Google AdSense / Google Ad Manager)**:
  - Load the ad script client-side in public layouts (excluding `/admin` routes) and place a small `<AdSlot />` client component inside reserved containers (e.g., the sticky article sidebar or between sections).
  - Serve `public/ads.txt` for publisher verification, reserve fixed `min-height` containers to prevent cumulative layout shift (CLS), and disable intrusive Auto Ads overlays (anchor/vignette popups) to preserve accessibility and readability for older adults.
- **Option B — Direct Sponsor / Partner Banners (via Custom `/admin` CMS)**:
  - Add a `banners` (or `sponsors`) Firestore collection managed in `/admin` (banner image, destination URL, placement slot such as `article-sidebar` or `home-banner`, active start/end dates, and VI/EN variants).
  - Pre-rendered into static HTML at build time with zero third-party ad trackers, no ad-blocker loss, and full editorial/brand control—often an ideal fit for CSR/ESG sponsors and age-friendly partners.

---

See [docs/implementation-plan.md](docs/implementation-plan.md) for the full folder structure, Firestore schema, and phased roadmap.

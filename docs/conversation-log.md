# Planning Session Log (2026-12-08)

## Requirements Established
- Migrate `vioba.org` from WordPress to static Next.js (App Router, `output: 'export'`) + GitHub + Firebase Hosting (similar to `clblienthehe.vn`).
- **Production site**: 100% static export on Firebase Hosting, clean kebab-case URLs, bilingual VI/EN with `hreflang` and optional `enSlug`, Pagefind static search, `sitemap.xml`, `robots.txt`, JSON-LD.
- **Custom CMS (`/admin`, no TinaCMS)**:
  - Gutenberg-style WYSIWYG block editor with `/` slash commands, drag-and-drop blocks, inline image uploads, and side-by-side VI/EN editing.
  - Firebase Auth (admin login) + Cloud Firestore (drafts, auto-save, live preview, structured pages/posts).
  - One-click "Publish to Live Site" triggering GitHub Actions (`next build` pulling published content from Firestore → static export → `firebase deploy --only hosting`).
- **Strict billing constraint**: **No credit card details anywhere** (even for $0 free tiers).
- **Firebase account**: Create a separate Firebase project for `vioba.org` under the existing VIOBA Google Account (Spark plan, free, no credit card).

## Key Comparisons Discussed

### 1. WordPress Migration: WXR XML Export vs. WP REST API
- **WXR XML Export** (`Tools → Export` in WP Admin): Preserves published posts, drafts, Yoast/RankMath SEO meta, custom fields, and WPML/Polylang VI↔EN links. Recommended; script can still auto-download referenced media from live URLs.
- **WP REST API** (`vioba.org/wp-json/wp/v2/...`): Zero WP login needed, auto-downloads media, but only returns published public content and may miss drafts/SEO/plugin meta.
- **User note**: Wants a detailed step-by-step walkthrough whichever option is chosen.

### 2. Block Editor: BlockNote vs. TipTap
- **BlockNote** (built on TipTap): Gutenberg-style `/` slash commands, drag-and-drop block handles, floating toolbar, tables, and media blocks out of the box. Exports clean HTML for static rendering.
- **TipTap**: Headless; requires building all Gutenberg-like UI from scratch.
- **User preference**: Gutenberg-style editor (familiar from WordPress) → **BlockNote recommended**.

### 3. Media Storage & Publish Trigger (No Credit Card Constraint)
- **Important finding**: Firebase Cloud Storage, Firebase Cloud Functions, and Cloudflare R2 all **require a credit card** even on free tiers.
- **Firebase Spark (100% free, NO credit card)**: Firebase Auth, Cloud Firestore, Firebase Hosting (10 GB storage).
- **Card-free Media Options**:
  - **Option A (Recommended)**: Browser converts images to WebP, uploads WebP + PDFs to `public/uploads/` in this GitHub repo via GitHub API, deployed & served via Firebase Hosting CDN (`vioba.org/uploads/...`).
  - **Option B**: Cloudinary free tier (25 credits/mo, no credit card).
- **Card-free One-Click Publish**: Store a fine-grained GitHub PAT (scoped *only* to this repo's Actions & Contents) in an admin-only Firestore document (`private_config/github`), allowing `/admin` to trigger GitHub Actions directly without Firebase Cloud Functions.

## Pending Confirmations for Next Session
1. Confirm migration source: **WXR XML Export** vs. **WP REST API**.
2. Confirm **BlockNote** as the block editor.
3. Confirm **Option A (GitHub + Firebase Hosting CDN)** vs. **Option B (Cloudinary)** for media storage.
4. Walk step-by-step through WP export & creating the new VIOBA Firebase Spark project.

---

# Planning Session Log (2026-12-14)

## Architecture Revision: Unified Firebase Blaze Stack
- **Decision**: Lifted the strict zero-credit-card constraint. The Firebase project will be initiated under the user's personal Google account on the **Blaze (pay-as-you-go)** plan, keeping Auth, Firestore, Cloud Storage, Cloud Functions, and Hosting under one roof.
- **Co-ownership & Transferability**: Verified that VIOBA's company Google account can be added anytime as IAM `Owner`/`Editor` without sharing personal billing card access, and full project ownership + Cloud Billing Account can be transferred to VIOBA later with zero downtime.
- **Storage & Cost Guardrails**:
  - Switched media storage from GitHub `public/uploads/` / Cloudinary to **Firebase Cloud Storage** (with `storage.rules`: admin-only writes, public cached reads).
  - Storage bucket must be provisioned in an Always-Free US region (`us-central1`, `us-west1`, or `us-east1`) to stay within Always-Free limits (5 GB storage, 1 GB/day download, 5k Class A & 50k Class B ops/mo).
  - Switched one-click publish from Firestore-stored GitHub PAT to a **2nd Gen Cloud Function (`triggerPublish`)** using **Cloud Secret Manager**.
  - Recommended \$1 and \$5/month Google Cloud Billing Budget Alerts.

## Existing Hosting Consideration: NhanHoa `WP Basic` (until 14/05/2028)
- Reviewed existing NhanHoa `WP Basic` hosting (`wordpress-hosting08`, active until `14/05/2028`).
- Verified that `WP Basic` runs Linux **cPanel + LiteSpeed + CloudLinux + MySQL + AutoSSL**, so plain static HTML/JS/CSS, subdomains, Directory Privacy, FTP, and lightweight PHP/MySQL tools all work natively alongside or independent of WordPress (subject to CloudLinux inode/LVE limits and ToS against generic public file-sharing/media streaming).
- Confirmed why **Firebase Hosting** remains the better primary host over NhanHoa: zero second migration when the NhanHoa contract expires in 05/2028, global CDN speed for `/en` visitors, atomic zero-downtime deploys, and no shared-host LVE `503` throttling or PHP/cPanel attack surface.

## Confirmed Decisions (Ready for Phase 0 & Phase 1)
1. **Block Editor**: **BlockNote** confirmed.
2. **WordPress Migration & UI**: **WXR XML Export** + automated **WP REST API (`vioba.org/wp-json/wp/v2/...`) cross-check** + live `vioba.org` UI/UX audit and modernized redesign.
3. **DNS & Email**: Confirmed **Microsoft 365** (`vioba-org.mail.protection.outlook.com.`) handles email and `zonedns.vn` handles DNS. Documented why the earlier Cloudflare attempt failed (clearing NS slots 3 & 4, disabling DNSSEC, avoiding `Flexible` SSL loops) and the `DNS Only` (Grey Cloud) rule required for Firebase Hosting behind Cloudflare.
4. **NhanHoa Secondary Roles (Locked-In)**: Retain NhanHoa until `14/05/2028` for `legacy.vioba.org` (Basic-Auth WP archive) and `mirror.vioba.org` (automated FTPS warm-standby static mirror + rolling 20-snapshot compressed Firestore JSON backups outside webroot). Full cPanel directory isolation, LiteSpeed `.htaccess` parity, emergency DNS failover runbook, and May 2028 sunset checklist documented in `docs/implementation-plan.md`.
5. **Implementation Roadmap & Guided Mode**: Locked in Phase 0–5 step-by-step execution steps in `docs/implementation-plan.md`; every step will be executed with detailed, click-by-click and command-by-command guidance.

## Phase 0 & Phase 1 Progress (2026-12-14)
- **Phase 0 Completed**:
  - Created Firebase Blaze project `vioba-org` (`₫25,000` budget alert), enabled Auth, Firestore (`asia-southeast1`), Storage (`us-west1` Always-Free region), Hosting, and seeded admins (`contact@vioba.org`, `duclm92@gmail.com`).
  - Exported `migration/raw/vioba-export.xml` (1.88 MB, 298 items) and audited live `https://vioba.org/` UI/UX + Yoast `sitemap_index.xml` (31 posts, 9 pages, 6 `khoa-hoc`, 5 `docs`, 7 partner logos, TranslatePress free + Twenty Twenty-Five + Stackable + Yoast SEO).
  - Configured NhanHoa `mirror.vioba.org` (`nhviolhb`, IP `103.28.36.200`, `/home/nhviolhb/vioba_standby/{www,backups}`, chrooted FTP `ci_deploy@vioba.org`, DNS `A` record on `zonedns.vn`).
- **Phase 1 Completed**:
  - Scaffolded Next.js 15 App Router (`output: 'export'`), Tailwind CSS v4 (VIOBA palette `#753999` / `#ff6660` / `#f8f0e7` / `#e9ddf1`, `Roboto Slab` + `Nunito Sans`), Firebase config & security rules, extensible `BaseContentDoc` CMS types + `src/lib/collections.ts` registry, Firebase SDK helpers, `scripts/fetch-content.ts`, and `src/lib/content.ts`.
  - Added office handoff instructions in `README.md` for resuming on another computer before Phase 2.

## Phase 2 Progress (2026-12-15)
- **Phase 2 Completed**:
  - Built `migration/lib/html-to-blocks.ts` (Stackable/Gutenberg cleaner, Facebook emoji-to-Unicode converter, HTML-to-BlockNote JSON converter, tag normalizer) and `migration/import-wordpress.ts`.
  - Ran live migration (`npm run migrate:wp`): cross-checked `51 / 51` live Yoast sitemap URLs (`missing=0`), converted and uploaded `113` media assets to Firebase Cloud Storage (`uploads/migrated/*.webp` in `us-west1`), and wrote `30` posts (`29` published including merged VI/EN ADI pair, `1` empty draft), `6` courses, `5` resources, `8` pages (`trang-chu-english` folded into `trang-chu.en`), `7` partners, `3` categories, `113` `media` docs, and `settings/site` to Firestore.
  - Generated `74` 301 redirect rules in `migration/redirects-map.json` (covering root slugs, `/YYYY/category/slug` post permalinks, `/docs/*` → `/thu-vien/*`, and legacy `/en/<vi-slug>` routes).
  - Updated `scripts/fetch-content.ts` to sort in-memory (no undeployed composite indexes needed) and verified `npm run fetch-content` + `npm run typecheck` + `npm run build`.

## Phase 3 Progress (2026-12-15)
- **Phase 3 Completed**:
  - Downloaded official VIOBA SVG/PNG logos & favicon (`public/images/`, `src/app/icon.png`) and installed `pagefind`.
  - Built accessible bilingual UI components (`SiteHeader` with inline `VI | EN` toggle + `Ctrl+K` `SearchModal`, `SiteFooter` with zero dead links, `PageHero`, `BlockRenderer`, `PostCard`, `CourseCard`, `ResourceCard`, `PartnerStrip`, `ArticlesExplorer`, `LibraryExplorer`, `ContactForm`, `CourseRegistrationForm`).
  - Built all VI (`src/app/(public)/(vi)/`) and EN (`src/app/(public)/en/`) routes (`99` static HTML pages via `generateStaticParams()`), per-page metadata + `hreflang` + JSON-LD (`Organization`, `Article`, `Course`, `BreadcrumbList`).
  - Built `scripts/generate-seo.ts` (`56` URLs in `out/sitemap.xml`, `out/robots.txt`), `scripts/build-redirects.ts` (`74` 301 rules in `firebase.json` and `out/.htaccess` with host-aware `noindex` on `mirror.vioba.org`), `scripts/pack-backup.ts`, and indexed `95` pages (`2,570` words) with `pagefind`.

## Phase 4 Progress (2026-12-28)
- **Bootstrapped office/second machine**: Installed dependencies, added local `.env.local` and `firebase-service-account.json`, verified `npm run fetch-content` (`29` posts, `6` courses, `67` resources, `8` pages, `7` partners, `3` categories), `npm run build` (`229` public pages), `build:seo` (`124` sitemap URLs), and `build:search` (`225` indexed pages).
- **Box.com vs. Firebase Storage PDF audit**: Confirmed `65 / 67` resources use Box.com embed links (`0` use Firebase Cloud Storage), so Box.com remains the primary PDF workflow while Media Library focuses on WebP images plus optional small PDFs (`<= 10 MB`).
- **Route masking & auth hardening**: Moved CMS from `/admin` to `/quantri-login` (removed `/admin` to return 404, kept `/quantri-login` out of `robots.txt`, updated `X-Robots-Tag: noindex, nofollow` in `firebase.json` and `.htaccess`). Added Forgot password flow (`sendPasswordResetEmail` with email enumeration protection), tightened `firestore.rules` (`collection != 'admins' && isAdmin()`) and `storage.rules` (allow admin deletes where `request.resource == null`). Planned Step 5.7 owner-only `/quantri-login/users` invite page.
- **Phase 4.1 & 4.2 completed**: Built `AdminAuthProvider`, `AdminShell`, Dashboard, `ContentListManager` (wrapped titles, truncated slugs, quick draft/published toggle, Resource taxonomy filters + embed provider badge), Partners CRUD, Categories CRUD, and `settings/site` manager.
- **Phase 4.4 completed**: Built `media-upload.ts` (client-side WebP max 1920px @ 82%, optional <= 10 MB PDFs), `FocalPointPicker`, `MediaPickerModal`, and full Media Library page; wired picker into Partners and Site Settings.
- **Phase 4.3 completed**: Installed BlockNote `0.59.0` with Mantine `8.3.18` (avoiding Mantine v9 `useEffectEvent` incompatibility with Next 15's bundled React), removed bundled `inter.css` and overrode editor fonts with Vietnamese-subset `Nunito Sans` + `Roboto Slab`. Built `BlockNoteEditorInner` (custom `/document` embed block + Media Library insert + WebP paste/drag upload), `HeroSlideManager` (with populated default URLs and one-click Fill Missing Default Images), `ContentEditorView` (split VI/EN, auto-save, live preview, focal point override, Resource taxonomy + Box.com preview), and wired CMS-managed `sections.heroSlides` into `HomeView.tsx`.
- **Verified**: `npm run typecheck` passed with 0 errors. Did not run `npm run build` after Phase 4.3 to preserve the running `npm run dev` session.

## Phase 5 Planning Update (2026-12-30)
- **4-Role RBAC Confirmed**:
  - `editor` can delete content/media and trigger **Publish to Live Site** (`triggerPublish`), alongside `owner` and `admin`.
  - Added **`contributor`** role: can only create and edit their own drafts (`createdBy == uid`, `status == 'draft'`) and upload media for their drafts; cannot publish, trigger live deploys, edit/delete others' documents, or delete media.
  - Recorded in `docs/implementation-plan.md` (RBAC table + Phase 5 Steps 5.1, 5.2, and 5.7) to implement alongside Phase 5.
- **Standby Mirror Subdomain Switched to `vn.vioba.org`**:
  - Replacing `mirror.vioba.org` with **`vn.vioba.org`** for the NhanHoa warm-standby mirror.
  - Updated `scripts/build-redirects.ts` so `out/.htaccess` sends `X-Robots-Tag: noindex, nofollow` on both `vn.vioba.org` and legacy `mirror.vioba.org` (auto-indexing on `vioba.org` DNS failover).
  - Reminder for Phase 5: add/switch the `vn.vioba.org` subdomain in NhanHoa cPanel pointing to `/home/nhviolhb/vioba_standby/www/` and add the `vn` `A` record (`103.28.36.200`) on `zonedns.vn`, then remove the old `mirror` subdomain/record.
- **Deploy Speed Optimization (Option 1)**:
  - First end-to-end deploy succeeded in `9m38s` (most of the time spent uploading ~592 files / 31 MB from GitHub US runner to NhanHoa VN over FTPS).
  - Decoupled into two workflows to save GitHub Actions minutes: `deploy.yml` (~1.5 min: Firebase Hosting + `.next/cache` + `--backups-only` ~155 KB Firestore snapshot to `/backups/`) and `sync-mirror.yml` (weekly Monday 03:00 AM GMT+7 + manual run: deterministic `generateBuildId` + SHA-256 manifest diff FTPS sync via `scripts/sync-nhanhoa.ts` to `vn.vioba.org`).

## Phase 5 Implementation & Cutover Handoff (2026-12-30)
- **Completed**:
  - **5.1 ✅**: Deployed 5 2nd Gen Cloud Functions (`asia-southeast1`: `triggerPublish`, `listAdminUsers`, `inviteAdminUser`, `updateAdminRole`, `removeAdminUser`), Secret Manager `GITHUB_DEPLOY_TOKEN`, 4-role RBAC `firestore.rules` & `storage.rules`, and 1-day Artifact Registry cleanup.
  - **5.2 ✅**: Built live Publish modal/bar in `/quantri-login`, 4-role UI enforcement, and owner-only `/quantri-login/users` page (verified loading all 3 `owner` accounts: `duclm@vioba.org`, `duclm92@gmail.com`, `contact@vioba.org`).
  - **5.3 ✅**: Verified first end-to-end deploy to `https://vioba-org.web.app` and `https://vn.vioba.org` (AutoSSL green!). Split into Option 1 workflows (`deploy.yml` verified at **`2m3s`** from `/quantri-login` + weekly `sync-mirror.yml`).
  - **Rollback & DNS Audit ✅**: Verified `vioba.org` DNSSEC is **OFF** (`delegationSigned: false` via PIR RDAP & no DS/DNSKEY on `8.8.8.8`), retrieved all 13 exact untruncated DNS records, and saved `docs/rollback-to-wordpress.md`.
  - **5.4 / 5.5 Part A (In Progress — Paused Here)**:
    - Downloaded pre-freeze `wp-config.php` & `.htaccess` backups to office PC (originals in `public_html/` untouched).
    - Added `legacy` `A` record (`103.28.36.200`) on NhanHoa DNS + created `legacy.vioba.org` cPanel subdomain pointing to `public_html` (unfrozen until cutover completes).
    - Added `vioba.org` & `www.vioba.org` to Firebase Auth Authorized Domains.
    - Added **`vioba.org`** and **`www.vioba.org`** (redirect → `vioba.org`) in Firebase Hosting Custom Domains (**Advanced** mode) and added `TXT` / `_acme-challenge` records in NhanHoa DNS Portal — **waiting on Firebase SSL verification to turn green**.
- **Exact Next Steps When Resuming at Home**:
  1. Run `git pull` on home PC.
  2. Open **Firebase Console → Hosting → Custom domains**, click **Verify** on `vioba.org` and `www.vioba.org` until Step 1 (TXT + pre-minted SSL) turns green.
  3. **Live DNS Cutover (Step 5.5)**: In NhanHoa DNS Portal, change `@` (`A`) from `103.28.36.200` → **`199.36.158.100`** (TTL `5m`; `www` CNAME follows automatically; leave all Microsoft 365, `vn`, and `legacy` records untouched). Verify `https://vioba.org`, `https://www.vioba.org`, and Google Sign-In on `https://vioba.org/quantri-login`.
  4. **Freeze Old WordPress (Step 5.4 Part C — AFTER `vioba.org` is live on Firebase)**: Pin `WP_HOME` / `WP_SITEURL` (`https://legacy.vioba.org`) + `DISALLOW_FILE_EDIT` / `DISALLOW_FILE_MODS` in `public_html/wp-config.php`, add `X-Robots-Tag: noindex, nofollow` in `public_html/.htaccess`, enable cPanel Directory Privacy (Basic Auth) on `public_html`, and ensure AutoSSL is green on `legacy.vioba.org`.
  5. **Optional Post-Launch**: Step 5.6 (move DNS to Cloudflare Free on `contact.vioba@gmail.com` — clear NS3 & NS4, keep Firebase `@`/`www` on `DNS Only` Grey Cloud) and Step 5.8 (enable Microsoft 365 DKIM `selector1`/`selector2._domainkey`).

## Phase 5 Launch Complete (2026-12-30 Evening)
- **Live DNS Cutover (Step 5.5 ✅)**:
  - Verified Firebase Step 1 (`Prepare domain`) green on `vioba.org`; switched `@` `A` (`103.28.36.200` → `199.36.158.100`, TTL `5m`) and `www` `CNAME` (`vioba.org.` → `vioba-org.web.app.`, TTL `5m`) in NhanHoa DNS while leaving all Microsoft 365, `vn`, and `legacy` records untouched.
  - Verified live responses:
    - `https://vioba.org` → `200 OK` (Firebase Hosting, Singapore edge `SIN`, HSTS, HTTP/3)
    - `https://www.vioba.org` → `301 Moved Permanently` → `https://vioba.org/`
    - `https://vioba.org/docs/nghi-quyet-80-2026-nq-hdnd` → `301` → `/thu-vien/nghi-quyet-80-2026-nq-hdnd`
    - `https://vioba.org/robots.txt` → `200 OK`
    - `https://vioba.org/sitemap.xml` → `200 OK` (`Content-Type: application/xml`)
    - `https://vioba.org/quantri-login` → `200 OK` + `X-Robots-Tag: noindex, nofollow`
    - `https://vioba.org/admin` → `404 Not Found`
    - `https://vn.vioba.org` → `200 OK` + `X-Robots-Tag: noindex, nofollow`
- **Legacy WordPress Frozen (Step 5.4 ✅)**:
  - Pinned `WP_HOME` / `WP_SITEURL` (`https://legacy.vioba.org`) + `DISALLOW_FILE_EDIT` / `DISALLOW_FILE_MODS` in `public_html/wp-config.php`.
  - Added `Header always set X-Robots-Tag "noindex, nofollow"` before line 1 of `public_html/.htaccess`.
  - Enabled cPanel **Directory Privacy** (HTTP Basic Auth) on `public_html` and confirmed green AutoSSL on `legacy.vioba.org`.
  - Verified `https://legacy.vioba.org` → `401 Unauthorized` (`WWW-Authenticate: Basic realm="VIOBA Legacy WordPress Archive"`) + `X-Robots-Tag: noindex, nofollow`.
- **Remaining Optional Post-Launch Steps**: Step 5.6 (Cloudflare Free DNS) and Step 5.8 (Microsoft 365 DKIM).

## Step 5.6 Cloudflare Free DNS Complete (2026-12-30 Late Evening)
- **Step 5.6 ✅**:
  - Copied all 12 DNS records into Cloudflare Free (removed unused legacy `ftp` and `mail` CNAMEs; added `vn` and `legacy` `A` records → `103.28.36.200`), set **all** records to `DNS only` (Grey Cloud), and set Cloudflare SSL/TLS encryption mode to **`Full (strict)`**.
  - Updated NhanHoa Name Servers to `martin.ns.cloudflare.com` and `maxine.ns.cloudflare.com` (NS3 & NS4 cleared blank; DNSSEC OFF).
  - Verified live propagation at both PIR RDAP and `8.8.8.8` (`martin.ns.cloudflare.com`, `maxine.ns.cloudflare.com`), matching answers across all web/email records, and all 4 live HTTPS checks passing (`vioba.org` `200`, `www.vioba.org` `301`, `vn.vioba.org` `200` + `noindex`, `legacy.vioba.org` `401` + `noindex`).
- **Step 5.8 (Optional / Deferred)**:
  - Microsoft 365 is resold through NhanHoa (no direct tenant admin access). Whenever desired, submit a support ticket to NhanHoa requesting the `selector1._domainkey` / `selector2._domainkey` CNAME targets, add them as `DNS only` in Cloudflare, and ask NhanHoa to toggle DKIM signing ON.

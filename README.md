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
  - **DNS**: Managed on `ns1`–`ns4.zonedns.vn`. Keep `zonedns.vn` during Firebase cutover; if switching to Cloudflare Free later, clear NS slots 3 & 4, verify DNSSEC is OFF, and keep Firebase records (`@`, `www`) on `DNS Only` (Grey Cloud).
- **Existing NhanHoa `WP Basic` Hosting (cPanel, Locked-In until 14/05/2028)**:
  - Primary `vioba.org` runs on **Firebase Hosting** (atomic deploys, global CDN speed, and zero second migration when the NhanHoa contract ends in May 2028).
  - NhanHoa is locked in for two secondary roles until `14/05/2028`: **`legacy.vioba.org`** (frozen, Basic-Auth protected WordPress archive) and **`mirror.vioba.org`** (automated FTPS warm-standby static mirror + rolling 20-snapshot compressed Firestore JSON backups outside webroot).

### Ready for Phase 0
All architecture, hosting, migration, and operational decisions are locked in. We will proceed **one step at a time with detailed click-by-click and command-by-command instructions** (full specification and Phase 0–5 walkthrough in [docs/implementation-plan.md](docs/implementation-plan.md)):
1. **Phase 0**: Create the dedicated VIOBA Firebase project (Blaze plan, Storage in `us-central1`/`us-west1`/`us-east1`, Budget Alerts), prep NhanHoa `mirror.vioba.org` cPanel/FTP, export WXR XML from WordPress, and audit the live `vioba.org` UI.
2. **Phase 1**: Scaffold Next.js App Router (`output: 'export'`), Tailwind CSS, Firebase config/rules (`firestore.rules` + `storage.rules`), and TypeScript CMS schema.
3. **Phase 2–5**: WXR + REST API migration, upgraded public site, BlockNote `/admin` CMS, and Cloud Function + GitHub Actions publish pipeline with Firebase primary + NhanHoa `mirror.vioba.org` FTPS sync and `legacy.vioba.org` freeze.

---

See [docs/implementation-plan.md](docs/implementation-plan.md) for the full folder structure, Firestore schema, and phased roadmap.

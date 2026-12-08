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

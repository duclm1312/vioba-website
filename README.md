# VIOBA.org Website Migration

Migration of **vioba.org** (Vietnam Organisation for Better Ageing) from WordPress to a **100% static Next.js (App Router, `output: 'export'`) + GitHub + Firebase Hosting** architecture with a custom `/admin` CMS.

## Current Progress & Handoff Summary

This repo was initialized to carry forward our planning session so work can resume seamlessly from another machine.

### Decided Architecture
- **Production Site**: 100% static export (`output: 'export'`) deployed to **Firebase Hosting** (Spark plan — free, no credit card).
  - Clean kebab-case URLs, bilingual VI (`/`) & EN (`/en/...`) with `hreflang` and optional `enSlug`.
  - **Pagefind** static full-text search, `sitemap.xml`, `robots.txt`, JSON-LD, and 301 redirects from legacy WordPress URLs.
- **Custom `/admin` CMS (No TinaCMS)**:
  - Client-side React SPA under `/admin` (excluded from sitemap, robots, and Pagefind).
  - **Firebase Auth** (admin login) + **Cloud Firestore** (drafts, auto-save, live preview, structured pages/posts/resources) on a dedicated VIOBA Firebase project (**Spark plan, no credit card**).
  - **Gutenberg-style WYSIWYG Block Editor** (BlockNote recommended) with `/` slash commands, drag-and-drop blocks, inline media uploads, and side-by-side VI/EN editing.
  - **One-Click "Publish to Live Site"**: Triggers GitHub Actions (`fetch published content from Firestore` → `next build` → `pagefind` → `firebase deploy --only hosting`).

### Important Constraint Discovered: Zero Credit Card
Both **Firebase Cloud Storage**, **Firebase Cloud Functions**, and **Cloudflare R2** now require a credit card on file even for their free tiers.
- **Stays 100% free & card-free on Firebase Spark**: Firebase Auth, Cloud Firestore, Firebase Hosting (10 GB storage).
- **Card-free Media Storage options**:
  - **Option A (Recommended)**: Browser converts images to WebP and uploads WebP + PDFs to `public/uploads/` in this GitHub repo via GitHub API → served from `vioba.org/uploads/...` via Firebase Hosting CDN.
  - **Option B**: Cloudinary free tier (25 credits/mo, no card) for images/media.
- **Card-free One-Click Publish**: Store a fine-grained GitHub PAT (scoped *only* to this repo's Actions & Contents) inside an admin-only Firestore document (`private_config/github`) protected by Firestore Security Rules, so `/admin` can trigger GitHub Actions directly without needing a Blaze Cloud Function.

### Open Decisions to Confirm When Resuming
1. **WordPress Migration Method**: WXR XML Export (`Tools → Export`, recommended to preserve drafts, SEO meta & VI↔EN links) vs. pulling directly from the WordPress REST API (`vioba.org/wp-json/wp/v2/...`).
2. **Block Editor**: Confirm **BlockNote** (Gutenberg-style out of the box).
3. **Media Storage (no credit card)**: Confirm **Option A (GitHub `public/uploads/` + Firebase Hosting CDN)** or **Option B (Cloudinary)**.

### Next Steps When You Continue
1. Confirm the 3 choices above.
2. Follow the step-by-step walkthrough to:
   - Export WordPress content (or run the WP REST API pull script).
   - Create the dedicated VIOBA Firebase project (Spark plan) and enable Auth, Firestore, and Hosting.
3. Begin **Phase 1**: Scaffold Next.js App Router (`output: 'export'`), Tailwind CSS, Firebase config/rules, and TypeScript CMS schema.

---

See [docs/implementation-plan.md](docs/implementation-plan.md) for the full folder structure, Firestore schema, and phased roadmap.

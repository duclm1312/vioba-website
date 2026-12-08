# VIOBA.org Migration Plan — Static Next.js + Custom Firebase CMS

## 1. Architecture Overview (100% No-Credit-Card Stack)

```mermaid
flowchart LR
    subgraph Admin["Custom CMS (/admin SPA)"]
        Editor["BlockNote WYSIWYG\n(Side-by-Side VI/EN)"]
        Media["Media Uploader\n(Browser WebP + PDF)"]
        PublishBtn["One-Click Publish"]
    end

    subgraph Firebase["Firebase Spark (Free, No Card)"]
        Auth["Firebase Auth\n(Admin Allowlist)"]
        FS["Firestore\n(Drafts, Published & Admin PAT)"]
    end

    subgraph GitHub["GitHub (Free, No Card)"]
        Repo["Repo Storage\n(public/uploads/ WebP + PDF)"]
        Actions["GitHub Actions\n(Firestore -> next build -> Pagefind)"]
    end

    subgraph Live["Production (vioba.org)"]
        Hosting["Firebase Hosting\n100% Static CDN (10 GB Free)"]
    end

    Admin --> Auth
    Editor <--> FS
    Media --> Repo
    PublishBtn --> Actions
    Actions <--> FS
    Actions --> Hosting
```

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

3. **WYSIWYG Block Editor — BlockNote (Recommended over raw TipTap)**:
   - Built on TipTap/ProseMirror, giving WordPress Gutenberg-style `/` slash commands, drag-and-drop block handles, floating formatting toolbar, tables, callouts, and inline image/PDF blocks out of the box.
   - Stores content as **structured BlockNote JSON** (lossless re-editing) alongside pre-rendered **clean semantic HTML** (fast static rendering on public pages without bundling the editor into public routes).
   - Supports **Side-by-Side VI / EN Editing** and **Live Preview** using the exact same React renderer used on the public site.

4. **Card-Free Media Pipeline (Auto-WebP + PDFs)**:
   - Images uploaded in `/admin` are converted client-side to **WebP** (resized to max 1920px width, quality ~82%).
   - **Option A (Recommended)**: Uploaded via GitHub Contents API to `public/uploads/YYYY/MM/` in this repo and served from `https://vioba.org/uploads/...` via Firebase Hosting CDN (10 GB free, no credit card).
   - **Option B**: Cloudinary free tier (25 credits/mo, no credit card).

5. **Card-Free One-Click "Publish to Live Site"**:
   - A fine-grained GitHub PAT (scoped *only* to this repository's `Actions: Read & Write` and `Contents: Read & Write`) is stored in a locked-down Firestore document (`private_config/github`) readable **only** by authenticated admins via Firestore Security Rules.
   - Clicking **Publish** dispatches the GitHub Actions workflow directly via GitHub REST API; GitHub Actions updates `system/deploy` in Firestore so `/admin` shows live build status (`queued` → `building` → `success` / `failed`).

---

## 2. Proposed Folder Structure

```text
vioba-website/
├── .github/
│   └── workflows/
│       └── deploy.yml              # Pull Firestore -> next build -> pagefind -> firebase deploy
├── docs/
│   └── implementation-plan.md
├── migration/                      # One-time WP migration scripts & exports (raw dumps gitignored)
│   ├── import-wordpress.ts         # WXR XML / WP REST API -> Firestore + WebP media + redirects
│   └── redirects-map.json          # Generated legacy WP -> new kebab-case 301 map
├── public/
│   ├── images/                     # Brand assets (logo, favicon, default OG)
│   ├── uploads/                    # CMS-uploaded WebP images & PDFs (Option A)
│   └── fonts/
├── scripts/
│   ├── fetch-content.ts            # Build-time Firestore snapshot -> .content-cache/
│   ├── generate-seo.ts             # Generates out/sitemap.xml & out/robots.txt
│   └── build-redirects.ts          # Merges redirects into firebase.json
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
├── next.config.ts                  # output: 'export', images: { unoptimized: true }
└── package.json
```

---

## 3. Firestore Content Schema

Every translatable document stores a `vi` object and an optional `en` object, plus `slug` (Vietnamese, required, kebab-case) and optional `enSlug` (falls back to `slug` if omitted; EN route is only generated when `en.enabled === true` and `en.title` is non-empty).

```ts
export type PublishStatus = 'draft' | 'published' | 'archived';

export interface LocalizedRichContent {
  enabled: boolean;
  title: string;
  excerpt: string;
  blocks: unknown[];         // BlockNote JSON blocks
  html: string;              // Pre-rendered clean HTML for static build
  seoTitle?: string;
  seoDescription?: string;
}

// Collection: `posts`
export interface PostDoc {
  id: string;
  slug: string;
  enSlug?: string;
  status: PublishStatus;
  categoryId: string;
  tags: string[];
  featuredImage?: {
    url: string;
    altVi: string;
    altEn?: string;
    width?: number;
    height?: number;
  };
  authorName: string;
  publishedAt: string;
  updatedAt: string;
  vi: LocalizedRichContent;
  en: LocalizedRichContent;
  legacyWpUrl?: string;
}

// Collection: `resources` (Publications, Reports, Toolkits, Courses)
export interface ResourceDoc {
  id: string;
  slug: string;
  enSlug?: string;
  status: PublishStatus;
  resourceType: 'publication' | 'report' | 'toolkit' | 'course';
  coverImage?: { url: string; altVi: string; altEn?: string };
  attachments: Array<{
    labelVi: string;
    labelEn?: string;
    url: string;
    fileSizeBytes: number;
    mimeType: string;
  }>;
  publishedAt: string;
  updatedAt: string;
  vi: LocalizedRichContent;
  en: LocalizedRichContent;
  legacyWpUrl?: string;
}

// Collection: `pages` (Home, About, Services, Contact)
export interface PageDoc {
  id: string;
  slug: string;
  enSlug?: string;
  template: 'home' | 'standard' | 'service' | 'contact';
  status: PublishStatus;
  sections?: Record<string, unknown>;
  vi: LocalizedRichContent;
  en: LocalizedRichContent;
  updatedAt: string;
}

// Collection: `categories`
export interface CategoryDoc {
  id: string;
  slug: string;
  enSlug?: string;
  nameVi: string;
  nameEn: string;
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
  uploadedBy: string;
  createdAt: string;
}

// Singleton: `settings/site`
export interface SiteSettingsDoc {
  siteNameVi: string;
  siteNameEn: string;
  contactEmail: string;
  contactPhones: string[];
  addressVi: string;
  addressEn: string;
  socialLinks: { facebook?: string; youtube?: string; linkedin?: string };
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

---

## 4. Phased Implementation Plan

| Phase | Scope | Key Deliverables |
| :--- | :--- | :--- |
| **Phase 1: Foundation** | Project scaffolding & Firebase config | Next.js (App Router, `output: 'export'`), Tailwind CSS, TypeScript, Firebase SDKs, `firebase.json`, `firestore.rules`, shared `cms.ts` types. |
| **Phase 2: WP Migration** | Ingest existing `vioba.org` content | Migration script parsing WXR XML (or WP REST API) → converts HTML to BlockNote blocks, converts images to WebP, imports to Firestore, generates 301 redirect map. |
| **Phase 3: Public Static Site** | Bilingual UI, SEO & Pagefind | VI + `/en` routes, design system matching VIOBA brand, semantic block renderer, `hreflang` + canonical + JSON-LD, `sitemap.xml` + `robots.txt`, Pagefind static search modal. |
| **Phase 4: Custom `/admin` CMS** | Editor, Auth, Media & Preview | Firebase Auth login, Dashboard, Posts/Pages/Resources managers, side-by-side VI/EN **BlockNote** editor (slash commands, drag-and-drop, debounced auto-save), Live Preview, WebP/PDF Media Library. |
| **Phase 5: Publish Pipeline & Cutover** | CI/CD, QA & Launch | GitHub Actions workflow (`fetch-content` → `next build` → `pagefind` → `firebase deploy`), one-click Publish trigger + live status bar in `/admin`, Lighthouse & SEO audit, DNS cutover. |

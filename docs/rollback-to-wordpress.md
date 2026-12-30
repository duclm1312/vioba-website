# Rollback Runbook — Reverting `vioba.org` Back to WordPress

> **Reversibility:** **YES — 100% reversible in ~5–15 minutes** (at any time before the NhanHoa `WP Basic` contract expires on **14/05/2028**).

## Why Cutover Is Safely Reversible

1. **WordPress files stay intact**: `/home/nhviolhb/public_html/` is never deleted or overwritten during cutover.
2. **MySQL database stays untouched**: When freezing WordPress at `legacy.vioba.org` (Step 5.4), we **only** override `WP_HOME` and `WP_SITEURL` inside `wp-config.php` — we do **not** run search-and-replace on the MySQL database, so every internal link and `siteurl`/`home` row in MySQL still belongs to `https://vioba.org`.
3. **Email is completely decoupled**: Microsoft 365 (`MX`, `SPF`, `DKIM`, `autodiscover`) stays untouched during both cutover and rollback.
4. **Firebase stays non-destructive**: Reverting DNS does **not** delete your Firestore data, Cloud Storage media, or Next.js site (it remains safely parked at `https://vioba-org.web.app`).

---

## 1. Pre-Cutover Backup Checklist (Do Right Before Step 5.4 / 5.5)

Save these items **before** freezing WordPress or switching DNS:

1. **Verified Pre-Cutover DNS Snapshot (`2026-12-30`, NhanHoa / `zonedns.vn`, 13 records)**:

| Type | Name | Value (exact, untruncated) | TTL | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `A` | `@` | `103.28.36.200` | `5m` | Current WordPress web server (change to Firebase on cutover) |
| `A` | `vn` | `103.28.36.200` | `1h` | NhanHoa warm-standby mirror (keep untouched) |
| `CNAME` | `autodiscover` | `autodiscover.outlook.com.` | `1h` | Microsoft 365 Outlook autodiscover (keep untouched) |
| `CNAME` | `www` | `vioba.org.` | `5m` | Points to `@` (update/add in Firebase Custom domains on cutover) |
| `CNAME` | `mail` | `vioba.org.` | `5m` | Legacy alias (M365 does not use this) |
| `CNAME` | `ftp` | `vioba.org.` | `5m` | Legacy alias (CI uses `103.28.36.200` directly; change to `A 103.28.36.200` if needed for manual FTP) |
| `CNAME` | `_aa5794d5ca84bd3869d11...` | `EA25ED7541FDCAD44260F4F97F6AC8F5.F...` | `15m` | Sectigo/AutoSSL DCV CNAME (harmless; not needed for Firebase or rollback) |
| `CNAME` | `_28f547f8e4b45bf8704446...` | `8C919432CA7204A232CBEC78260DC53C.5...` | `15m` | Sectigo/AutoSSL DCV CNAME (harmless; not needed for Firebase or rollback) |
| `MX` | `@` | `vioba-org.mail.protection.outlook.com.` *(priority `0`)* | `1h` | Microsoft 365 email routing (never touch) |
| `TXT` | `@` | `MS=ms84725701` | `1h` | Microsoft 365 domain verification (never touch) |
| `TXT` | `vioba.org.` | `v=spf1 +ip4:103.28.36.200 +include:_spf.google.com +include:spf.protection.outlook.com ~all` | `1h` | SPF — exact untruncated value fetched from live DNS (never touch) |
| `TXT` | `default._domainkey.vioba.org` | `v=DKIM1; k=rsa; p=MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA0peMUgZBJMtMDg0Psj8KD4srbaZyF2Wqgt6FfodO1Nglg3RYpH4mEq7fGW8q5oUWF4e2VN5IPO/repYjlzb/yUEWSv0O3U8Sp1VKx2lpr0KoPnbLa58WhIim1ptt65nGdJXrou0Yz5t1RPOe2cP0GQBRn5b8tYBFa9e/M8NlU9b3QixFEMHu8PDOEffRwiwm3rgrbfaoGIqhlv7ouLK8tPKwC2jmJyUXUwQfMC9B3XfZ4a6z2hDxve8WHuNNb6vqfTde057d7iyCYBuIMwTuV+2Tgr1a73OtKqKXCUqWnUhENSvPYouRXb2BoXljIBXuO435fobeFgqIiJ6oOdIsnQIDAQAB;` | `1h` | Legacy cPanel DKIM key — exact untruncated value (never touch) |
| `TXT` | `_dmarc` | `v=DMARC1; p=none; fo=1; rua=mailto:contact@vioba.org` | `1h` | DMARC — exact untruncated value (never touch) |

2. **Back up the 2 WordPress config files** in cPanel File Manager (`/home/nhviolhb/public_html/`):
   - Copy `wp-config.php` → `wp-config.pre-freeze.php` (download a copy off-server too).
   - Copy `.htaccess` → `.htaccess.pre-freeze` (download a copy off-server too).
3. *(Optional, recommended)* **Export the MySQL database** via **cPanel → phpMyAdmin → Export** (Quick → SQL) and store the `.sql` file outside `public_html` (e.g., `/home/nhviolhb/vioba_standby/backups/` or VIOBA OneDrive).

---

## 2. Step-by-Step Rollback Procedure *(Order Matters!)*

Always **unfreeze WordPress FIRST** (Step 1), then **switch DNS back** (Step 2) so visitors never hit a password prompt or `noindex` header.

### Step 1 — Unfreeze WordPress on NhanHoa cPanel (BEFORE changing DNS)

1. **Disable HTTP Basic Auth (removes login popup for visitors)**
   - Open **cPanel → Directory Privacy**.
   - Click **Edit** next to `public_html`.
   - Uncheck **"Password protect this directory"** → click **Save**.
2. **Remove the `noindex` header (restores Google Search indexing)**
   - Open `/home/nhviolhb/public_html/.htaccess` in cPanel File Manager → **Edit** (enable *Show Hidden Files* in Settings if needed).
   - Remove the line added in Step 5.4:
     ```apache
     Header always set X-Robots-Tag "noindex, nofollow"
     ```
   - *(Or restore `.htaccess.pre-freeze` as `.htaccess`.)*
   - Save the file.
3. **Remove `legacy.vioba.org` URL overrides in `wp-config.php`**
   - Open `/home/nhviolhb/public_html/wp-config.php` in cPanel File Manager → **Edit**.
   - Delete (or comment out) the lines added in Step 5.4:
     ```php
     define('WP_HOME', 'https://legacy.vioba.org');
     define('WP_SITEURL', 'https://legacy.vioba.org');
     define('DISALLOW_FILE_EDIT', true);
     define('DISALLOW_FILE_MODS', true);
     ```
   - *(Or restore `wp-config.pre-freeze.php` as `wp-config.php`.)*
   - Save the file.
   - *(Note: only remove `DISALLOW_FILE_EDIT` / `DISALLOW_FILE_MODS` if you want to resume WordPress core/plugin updates.)*
4. **Verify domain mapping in cPanel**
   - Open **cPanel → Domains**.
   - Confirm **`vioba.org`** (Main Domain) still has Document Root **`/public_html`**.

### Step 2 — Point DNS Back to NhanHoa (`103.28.36.200`)

Choose the section matching where your DNS is currently managed:

#### Option A — If DNS is still on NhanHoa (`zonedns.vn` / NhanHoa Portal)
1. Go to **NhanHoa Portal → Quản lý DNS Records (`vioba.org`)**.
2. Update **only** these two web records:
   - **`A`** | Name: **`@`** | Value: **`103.28.36.200`** | TTL: **`5m`** (delete any extra Firebase Hosting `A` records if multiple exist).
   - **`CNAME`** | Name: **`www`** | Value: **`vioba.org.`** | TTL: **`5m`** (or `A` → `103.28.36.200`).
3. **Do NOT touch** any Microsoft 365 records (`MX`, `TXT`, `autodiscover`, DKIM) or `vn` / `legacy` records.

#### Option B — If DNS was already moved to Cloudflare (`contact.vioba@gmail.com`)
1. Go to **Cloudflare Dashboard → `vioba.org` → DNS → Records**.
2. Update **only** the two web records:
   - **`A`** | Name: **`@`** | Content: **`103.28.36.200`** | Proxy: **`DNS only` (Grey Cloud)** initially so NhanHoa AutoSSL can verify.
   - **`CNAME`** | Name: **`www`** | Target: **`vioba.org`** | Proxy: **`DNS only` (Grey Cloud)**.
3. Delete any extra Firebase Hosting `A` records pointing to Google IPs (`199.36.158.100`, etc.).
4. **Do NOT touch** Microsoft 365 `MX`, `TXT`, `autodiscover`, or DKIM records.

### Step 3 — Verify DNS Propagation & Refresh SSL

1. Run in PowerShell:
   ```powershell
   nslookup vioba.org 8.8.8.8
   ```
   Wait until it returns **`103.28.36.200`** (usually 5–15 minutes with a 5-minute TTL).
2. In **cPanel → SSL/TLS Status**:
   - Check **`vioba.org`** and **`www.vioba.org`** (if not green/valid).
   - Click **Run AutoSSL** to issue/renew the certificate.

### Step 4 — Post-Rollback Verification Checklist

1. Open an **Incognito** browser window and visit:
   - `https://vioba.org` — confirm WordPress loads with valid HTTPS (no lock warning, no Basic Auth popup).
   - `https://www.vioba.org` — confirm it loads or redirects cleanly to `https://vioba.org`.
2. Verify search engines are **not** blocked (`X-Robots-Tag: noindex` must **not** appear):
   ```powershell
   curl.exe -I https://vioba.org
   ```
3. Log into `https://vioba.org/wp-admin` and confirm pages/posts/media work properly (re-save **Settings → Permalinks** once if any post returns 404).
4. Test sending/receiving one email at `@vioba.org` to confirm Microsoft 365 is unaffected.
5. *(Optional)* Remove `vioba.org` / `www.vioba.org` from **Firebase Console → Hosting → Custom domains** to stop Firebase from retrying SSL checks. *(Your Next.js build stays safely preserved at `https://vioba-org.web.app`.)*

---

## 3. Important Caveats

- **Content created after cutover**: Any posts, courses, or edits published via `/quantri-login` **after** switching to Firebase will **not** automatically appear in WordPress. Nothing is lost — they remain safe in Firestore, `https://vioba-org.web.app`, and `/home/nhviolhb/vioba_standby/backups/firestore-snapshot-*.json.gz` so you can copy them back manually if needed.
- **WordPress security updates**: If WordPress sat frozen for weeks or months before rolling back, immediately run **Dashboard → Updates** for WordPress core, themes, and plugins after unfreezing.
- **After `14/05/2028` (NhanHoa contract expiry)**: Once NhanHoa hosting is retired, rollback requires restoring your archived WordPress files + MySQL `.sql` dump (from Section 4.5 of [implementation-plan.md](implementation-plan.md)) onto a new PHP/MySQL server.

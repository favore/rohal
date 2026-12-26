# Rohal Technologies — Standalone cPanel `public_html` Installation Guide

This production build compiles **Rohal Online** (`rohal.co.ke`) into a pure, API-independent static web application (`HTML + CSS + JS`) powered by **Cloud Firestore**, browser persistence, and **Web Crypto** administrator security. No Node.js server or backend API routes are required.

---

## Step 1: Build the Final Design & cPanel Archive

Run:
```bash
npm install
npm run cpanel:build
```

This compiles the optimized Vite production bundle into `dist/` and generates two ready-to-upload packages in the project root:
- **`cpanel_public_html.zip`** *(Recommended for cPanel File Manager Upload)*
- **`cpanel_public_html.tar.gz`** *(Alternative archive for cPanel Terminal / SSH)*

Both archives include:
- `index.html` and compiled `assets/*` (JS & CSS)
- Store favicon & assets (`rohal-logo.jpg`, `assets/*`)
- `.htaccess` (HTTPS redirect, Apache SPA fallback routing, GZIP compression & cache headers)
- `README_CPANEL_INSTALL.md`

---

## Step 2: Upload & Extract into cPanel `public_html`

1. Log in to your **cPanel Dashboard** (`https://yourdomain.com:2083`).
2. Open **File Manager** under **Files**.
3. Open your domain web root folder (`public_html`, or the document root of your subdomain/addon domain).
4. Click **Upload** and choose **`cpanel_public_html.zip`**.
5. Right-click `cpanel_public_html.zip` and click **Extract** directly inside `public_html`.
6. Confirm **Show Hidden Files (dotfiles)** is checked in File Manager Settings if you want to inspect `.htaccess`.
7. Visit `https://yourdomain.com` — your store is immediately live.

---

## Step 3: Storefront Features & Connectivity (API-Free Architecture)

- **Catalog, Orders, Reviews & CMS:** Stored in browser storage (`localStorage`) and synchronized across devices with **Cloud Firestore**.
- **Plugins & Extensions Studio:** Install, activate, configure, or connect modules under **Admin Settings → Plugins Hub**, including:
  - **Customer Reviews & Moderation Engine** (syncs verified buyer reviews, Top Rated 4.5+ showcase, helpful votes, auto-publish or approval moderation queue).
  - **Safaricom Lipa na M-Pesa Gateway** (generates Paybill `4114283` QR codes & validates M-Pesa SMS receipt codes; optionally connects to an external HTTPS STK relay URL if desired).
  - **WhatsApp Direct Support**, **SKU QR / Code 128 Barcode Labels**, **KRA e-TIMS Tax Invoices**, **Yoast / Rank Math Dynamic Meta Tags**, and **GA4 / Meta Pixel**.

---

## Administrator Accounts

Staff access is restricted to verified administrators:
- **Primary Super Admin:** `info@rohal.co.ke`
- **Owner Super Admin:** `technologiesrohal@gmail.com`

Click **Staff / Admin Login** in the footer or header, sign in, and change your password anytime via **Admin Settings → Staff & RBAC**.

---

## Store Contact
- **Company:** Rohal Technologies Limited
- **Location:** Tarita Centre, 4th Floor Rm 33, Eldoret, Kenya
- **Phones:** +254 735 576 324 / +254 791 972 139 / +256 744 067 141
- **Email:** info@rohal.co.ke / technologiesrohal@gmail.com

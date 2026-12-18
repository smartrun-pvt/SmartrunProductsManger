# SmartRun Product Manager

Admin console for managing electrical and construction products, color variants, promotional offers, and certified field technicians — powered by React, TypeScript, Vite, Tailwind CSS, and Supabase with Row-Level Security (RLS).

## Login Page Preview

![SmartRun Product Manager Login Page](./docs/login-page.jpg)

## Features

- **Admin Authentication:** Email/password and Google OAuth sign-in verified against `public.admin_users` via Supabase RLS.
- **Product Portfolio & Inventory:** Full CRUD catalog management across electrical and construction categories with live stock toggles, filters, and JSONB color variant pricing/image mapping.
- **Promotions & Offers:** Create, edit, toggle, and target discount coupons across the catalog or specific products.
- **Field Technicians Roster:** Manage verified service specialists, availability statuses, and emergency coverage.
- **Persistent Section Navigation:** Quick-access category and operations tab bar stays visible across all primary views and forms.

## Environment Variables

Copy `.env.example` to `.env.local` and configure your values (never commit `.env.local` or real credentials to source control):

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Yes | Your Supabase publishable / anon client key |
| `VITE_SITE_URL` | No | Canonical origin for OAuth redirects (defaults dynamically to `window.location.origin`) |

## Google OAuth Setup

1. Enable **Google** under **Authentication → Providers** in your Supabase project.
2. Under **Authentication → URL Configuration**:
   - Set **Site URL** to your deployed domain (for example `https://listing.smartrun.in`).
   - Add your domain wildcard (for example `https://listing.smartrun.in/**`) to **Redirect URLs**.
3. In **Google Cloud Console → OAuth 2.0 Client IDs**:
   - Add your deployed domain origin to **Authorized JavaScript origins**.
   - Add `https://<project-ref>.supabase.co/auth/v1/callback` to **Authorized redirect URIs**.
4. Ensure every authorized admin's Supabase Auth `user_id` exists in `public.admin_users`.

## Local Development

```bash
npm install
npm run dev
```

## Verification & Build

```bash
npm run lint
npm run build
npx tsx src/lib/adminAuth.test.ts
npx tsx src/lib/productIdentifiers.test.ts
```

## Optional Supabase Migration (Google Merchant Identifiers)

Products automatically save SKU, MPN, GTIN/EAN-13, HSN, Google Product Category, and `identifier_exists` right away (falling back cleanly to `specifications` if columns do not exist). To store them in indexed native columns on `products`, run this SQL in your Supabase SQL Editor:

```sql
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS sku TEXT,
  ADD COLUMN IF NOT EXISTS mpn TEXT,
  ADD COLUMN IF NOT EXISTS gtin TEXT,
  ADD COLUMN IF NOT EXISTS hsn_code TEXT,
  ADD COLUMN IF NOT EXISTS google_product_category TEXT,
  ADD COLUMN IF NOT EXISTS identifier_exists BOOLEAN DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS products_sku_unique_idx
  ON products (sku)
  WHERE sku IS NOT NULL AND sku <> '';
```

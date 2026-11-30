# Shelf & Harvest — Personal Cookbook & CSA Index

A mobile-first **PWA** built with **Next.js (App Router)**, **Supabase Postgres (free tier)**, and **Gemini 2.5 Flash Vision** for indexing a physical cookbook collection, matching weekly CSA produce boxes, filtering for a pescetarian diet, and highlighting blood-sugar-friendly meals and smart swaps.

Pre-seeded with **335 real recipes** from:
- ***Health Nut: A Feel-Good Cookbook*** by Jess Damuck (133 recipes)
- ***Six Seasons: A New Way with Vegetables*** by Joshua McFadden (202 recipes)

---

## Features
- **CSA Box Matcher:** Paste your weekly farm newsletter, tap seasonal presets/produce chips, or snap a photo of your CSA sheet → ranked recipes across all your cookbooks with exact **Book + Page #**.
- **Save to Cook This Week:** One-tap **Cook This Week** bookmarking on any recipe card, detail view, or dinner suggestion, with a live tab count badge, quick **Mark Cooked**, and an automatic non-CSA seafood & pantry checklist.
- **Pescetarian & Hidden-Meat Protection:** Hides meat dishes by default while keeping `Adaptable` dishes toggleable and highlighting hidden meat/chicken-stock catches discovered in back-of-book indexes.
- **Blood-Sugar Kitchen Guide:** Tags recipes as **Everyday**, **Easy Tweaks** (with concrete culinary swaps), or **Occasional**, plus personal cooking logs, star ratings, and blood-sugar response notes.
- **Phone-Camera Book Scanner:** Snap ISBN/Cover + TOC + Index photos on your phone to extract, merge, glare-check, and save new cookbooks in minutes—plus an optional **"Snap Full Recipe Page"** upgrade when you actually cook a dish.
- **PWA & Cross-Device Sync:** Installable standalone app with PNG icons & offline service worker for iPhone, iPad, Android, and desktop. Syncs books, recipes, cooking logs, active CSA box, and your **Saved to Cook This Week** lineup across devices via Supabase.

---

## 5-Minute Free-Tier Cloud Deployment (Vercel + Supabase + Gemini)

### 1. Create a Free Supabase Project
1. Go to [supabase.com](https://supabase.com) → **New Project**.
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and click **Run**.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

### 2. Seed Your First 2 Cookbooks (335 Recipes)
```bash
NEXT_PUBLIC_SUPABASE_URL="..." SUPABASE_SERVICE_ROLE_KEY="..." npm run seed:supabase
```

### 3. Get a Free Gemini API Key (for Phone Photo Scanning)
1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) → **Create API Key**.
2. Copy the key as `GEMINI_API_KEY`.

### 4. Deploy to Vercel (Recommended — Free Hobby Tier) or Netlify
- **Vercel:** Import this repo at [vercel.com/new](https://vercel.com/new), add the 4 environment variables below, and click **Deploy**:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `GEMINI_API_KEY`
- **Netlify:** Import this repo at [app.netlify.com](https://app.netlify.com) (`netlify.toml` is already configured with `@netlify/plugin-nextjs`) and add the same 4 environment variables.

### 5. Install on Your Devices
- **iPhone / iPad (Safari):** Open your live URL → tap **Share** → **Add to Home Screen**.
- **Android (Chrome):** Open your live URL → tap **Install App** (or Menu `⋮` → **Install app**).
- **Desktop (Chrome / Edge / Safari):** Click the **Install** icon in the address bar (or Safari **File → Add to Dock** on macOS).

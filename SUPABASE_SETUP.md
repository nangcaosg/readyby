# ReadyBy Phase 2 — Supabase + Gemini Vision Setup Guide

ReadyBy runs out-of-the-box in **Local Demo Mode** (`localStorage`) and automatically switches to **Cloud Sync + Live Gemini Vision** as soon as Supabase environment variables are provided.

---

## 1. Apply the 7-Table Database Schema & RLS
Open your Supabase project → **SQL Editor** and run:
- `supabase/migrations/001_readyby_mvp.sql`

This creates:
- All 7 tables (`profiles` with `biological_sex`, `countdown_goals`, `weight_logs`, `meals`, `meal_items`, `hydration_logs` with multi-beverage ratios, `daily_summaries`)
- Row Level Security (`auth.uid() = user_id`) on 100% of tables
- `handle_new_user()` trigger to auto-create a profile on signup
- Private Storage bucket `meal-images` (`<= 2 MB`, owner-only RLS)

> **Optional 30-Day Meal Image Auto-Expiration**: In Supabase Dashboard → Storage or `pg_cron`, schedule a daily cleanup deleting objects in `meal-images` older than 30 days while keeping nutrition JSON rows in `meals` & `meal_items`.

---

## 2. Deploy the Gemini Vision Edge Function
Using the [Supabase CLI](https://supabase.com/docs/guides/cli):

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set GEMINI_API_KEY=your_gemini_api_key
supabase functions deploy analyze-meal --no-verify-jwt
```

> Use `--no-verify-jwt` if you want guest/demo users to test live Gemini Vision scanning before signing in, or omit it to require a signed-in Supabase session.

---

## 3. Configure Frontend Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase URL & anon key:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Restart Vite (`npm run dev`), then open **Mục tiêu / Profile → Đồng bộ Supabase & Gemini Vision** to sign in and sync!

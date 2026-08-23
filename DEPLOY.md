# 🚀 goldanalysis - Complete Deployment Guide
*Software Name:* **goldanalysis**  
*by:* **404_ERROR (but caffeine found)**

This guide explains how to deploy **goldanalysis** to **Vercel** with **Supabase Authentication & Database**, as well as how to run it locally.

---

## 1. Local Testing & Quick Start

1. Open your terminal in the project root directory:
   ```bash
   cd e:/PROJ
   ```

2. Serve the static frontend using any standard static web server or VS Code Live Server:
   * Using `npx`:
     ```bash
     npx serve .
     ```
   * Using Python:
     ```bash
     python -m http.server 8000
     ```

3. Open `http://localhost:8000` in your web browser.
   * **Instant Demo Login:** Click **Log In** -> Click **Instant Login as Demo User** (`demo@sonawise.ai` / `gold1234`).

---

## 2. Setting Up Supabase Database & Auth

### Step 1: Create a Free Supabase Project
1. Go to [Supabase.com](https://supabase.com) and click **Start your project**.
2. Create a new project named `sonawise-ai` and set a database password.

### Step 2: Create the `quotes` Table in Supabase SQL Editor
Run the following SQL snippet in the **Supabase SQL Editor**:

```sql
-- Create quotes table for user saved reports
create table public.quotes (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade,
  title text,
  item_weight numeric,
  karat numeric,
  spot_rate numeric,
  making_charges_pct numeric,
  wastage_pct numeric,
  gst_pct numeric,
  pure_gold_value numeric,
  fairness_score numeric,
  total_quoted numeric,
  currency text default 'USD',
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Enable Row Level Security (RLS)
alter table public.quotes enable row level security;

-- Create Security Policies
create policy "Users can view their own quotes" 
  on public.quotes for select 
  using (auth.uid() = user_id);

create policy "Users can insert their own quotes" 
  on public.quotes for insert 
  with check (auth.uid() = user_id);

create policy "Users can delete their own quotes" 
  on public.quotes for delete 
  using (auth.uid() = user_id);
```

### Step 3: Connect Supabase Credentials to Frontend
In `index.html` (or by setting `window.SONAWISE_CONFIG` before loading scripts), add your Supabase URL and Anon Key:

```html
<script>
  window.SONAWISE_CONFIG = {
    SUPABASE_URL: "https://YOUR-PROJECT-REF.supabase.co",
    SUPABASE_ANON_KEY: "YOUR-SUPABASE-ANON-KEY"
  };
</script>
```

---

## 3. Deploying to Vercel (1-Click & CLI)

### Method A: Vercel GitHub Integration (Recommended)
1. Push your project code to GitHub.
2. Go to [Vercel Dashboard](https://vercel.com/new).
3. Import your GitHub repository.
4. Framework Preset: Choose **Other** or **Static HTML**.
5. Click **Deploy**. Vercel will automatically build and issue your production HTTPS URL (e.g., `https://sonawise-ai.vercel.app`).

### Method B: Vercel CLI (Command Line)
1. Install Vercel CLI:
   ```bash
   npm i -g vercel
   ```
2. Run deployment command in root directory:
   ```bash
   vercel
   ```
3. Follow the prompts (Select workspace -> Link to project -> Confirm defaults).
4. For production release:
   ```bash
   vercel --prod
   ```

---

## 4. Verification Checklist

- [x] Live 24K, 22K, 18K Gold Market Spot Ticker updates correctly across currencies.
- [x] Invoice Deconstructor math calculates Pure Gold Melt Value vs Markup correctly.
- [x] Fairness Score gauge triggers green, amber, and red alerts based on fee benchmark thresholds.
- [x] User Registration & Login works via Supabase / Local Storage fallback.
- [x] Saved Quotes portfolio saves and deletes reports per user session.
- [x] Floating SonaWise AI Chatbot responds with context-aware guidance.
- [x] Vercel `vercel.json` static rules route clean URLs.

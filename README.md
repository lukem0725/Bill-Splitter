# Bill Splitter

A Next.js app for splitting a bill item by item. Sign in with email and password, save each split, and look back at your history. Runs locally, with light and dark themes (Auto follows your system setting). Accounts and saved splits are stored in Supabase.

## Set up Supabase (once)

1. Create a free project at https://supabase.com.
2. **Turn off email confirmation:** Authentication → Sign In / Providers → Email → switch off **Confirm email** → Save.
3. **Create the table:** SQL Editor → New query → paste the contents of [`supabase/schema.sql`](supabase/schema.sql) → Run.
4. **Add your keys:** copy `.env.local.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`: your project URL (Project Settings → Data API).
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: the publishable key (Project Settings → API Keys), or the legacy `anon` key. Never use the secret / `service_role` key.

`.env.local` is ignored by git, so your keys stay off GitHub.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000. Restart `npm run dev` whenever you change `.env.local`.

## How it works

- **Login** (`/login`): sign in, or create an account with email and password. You're signed straight in, with no confirmation email.
- **Split** (`/`): add people and items, pick who shared each item, and set tax and tip. Tax and tip are split in proportion to what each person ordered. All maths is in whole cents, so the shares always add up exactly to the total.
- **Save**: name the bill (optional) and press **Save** to store the split in your history.
- **History** (`/history`): every split you've saved, newest first, with each person's share. **Open in splitter** loads one back for viewing or editing; **Delete** removes it.

Each user can only see their own saved splits (enforced by Row Level Security in the database). The bill you're currently editing is also kept in the browser, so a refresh won't lose it.

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isConfigured = Boolean(url && key && !url.includes("your-project-ref"));

// The session is kept in the browser, and Row Level Security in the
// database limits each user to their own rows.
export const supabase = isConfigured ? createClient(url, key) : null;

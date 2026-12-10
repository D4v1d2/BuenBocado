import { createBrowserClient } from "@supabase/ssr";

let supabase;

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;
  if (!supabase) supabase = createBrowserClient(url, key);
  return supabase;
}

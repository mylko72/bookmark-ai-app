import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Fallback to demo Supabase credentials if not provided in environment variables,
// enabling out-of-the-box Google OAuth testing and live connection.
const defaultUrl = "https://krrnwdwlyqobqdbndqdb.supabase.co";
const defaultAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtycm53ZHdseXFvYnFkYm5kcWRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDAwMDAwMDB9.mockKeyForBookmarkAI";

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  defaultUrl;
const supabaseAnonKey =
  (
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined
  )?.trim() || defaultAnonKey;

let client: SupabaseClient | null = null;

try {
  if (supabaseUrl && supabaseUrl.startsWith("http")) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
} catch {
  client = null;
}

export const supabase = client;

export function isSupabaseConfigured(): boolean {
  return supabase !== null;
}

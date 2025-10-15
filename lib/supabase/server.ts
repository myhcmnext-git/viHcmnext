// Replaced to be compatible with pages/ directory (avoids using next/headers)
// This module exports a Supabase client created from env vars.
// Set environment variables in your hosting environment or .env.local:
// NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY if appropriate)

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_KEY;

if (!supabaseUrl) {
  console.warn("Missing Supabase URL env var (NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL).");
}
if (!supabaseAnonKey) {
  console.warn("Missing Supabase Anon Key env var (NEXT_PUBLIC_SUPABASE_ANON_KEY or SUPABASE_ANON_KEY).");
}

const supabase = createClient(supabaseUrl || "", supabaseAnonKey || "");

export default supabase;

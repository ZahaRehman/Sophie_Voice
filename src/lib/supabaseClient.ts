import { createClient, SupabaseClient } from '@supabase/supabase-js';

declare global {
  interface Window {
    SUPABASE_URL?: string;
    SUPABASE_ANON_KEY?: string;
    __SUPABASE_URL__?: string;
    __SUPABASE_ANON_KEY__?: string;
  }
}

let client: SupabaseClient | null = null;

try {
  const url = window.__SUPABASE_URL__ || window.SUPABASE_URL;
  const key = window.__SUPABASE_ANON_KEY__ || window.SUPABASE_ANON_KEY;
  if (url && key) {
    client = createClient(url, key);
  } else {
    console.warn('[Supabase] URL/Anon key not found on window. Falling back to localStorage only.');
  }
} catch (e) {
  console.warn('[Supabase] Initialization failed, using local fallback.', e);
}

export const supabase = client;
export const hasSupabase = !!client;

import { createClient } from '@supabase/supabase-js';

const rawUrl =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_URL) ||
  '';

const rawAnonKey =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ||
  (typeof process !== 'undefined' && process.env?.VITE_SUPABASE_ANON_KEY) ||
  '';

export const configuredSiteUrl = (
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_URL) ||
  (typeof process !== 'undefined' && process.env?.VITE_SITE_URL) ||
  ''
).replace(/\/+$/, '');

export const isSupabaseConfigured = Boolean(rawUrl && rawAnonKey);

export const supabaseProjectRef = (() => {
  try {
    const hostname = new URL(rawUrl).hostname;
    return hostname.split('.')[0] || 'unconfigured';
  } catch {
    return 'unconfigured';
  }
})();

if (!isSupabaseConfigured) {
  console.warn(
    'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.'
  );
}

export const supabase = createClient(
  rawUrl || 'https://placeholder.supabase.co',
  rawAnonKey || 'missing-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  }
);

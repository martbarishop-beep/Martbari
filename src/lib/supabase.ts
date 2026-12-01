import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

function isValidHttpUrl(string: string): boolean {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured =
  Boolean(rawUrl && rawAnonKey) &&
  !rawUrl.includes('placeholder') &&
  !rawAnonKey.includes('placeholder') &&
  isValidHttpUrl(rawUrl);

let clientInstance: SupabaseClient | null = null;
if (isSupabaseConfigured) {
  try {
    clientInstance = createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.error('[Supabase Init Error]:', err);
    clientInstance = null;
  }
}

export const supabase: SupabaseClient | null = clientInstance;

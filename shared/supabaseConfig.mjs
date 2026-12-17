/**
 * Single source of truth for public Supabase project connection defaults
 * across browser Vite client, Node/Express server, and Cloudflare Pages Functions.
 * Secret keys must NEVER be placed in this file.
 */

export const DEFAULT_SUPABASE_URL = 'https://stdisfnpzrsiftejubwv.supabase.co';
export const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_eKY0wvglSAyv_iC6bpnG5Q_4xYTtWEP';

function cleanEnvValue(value) {
  return String(value || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/[\r\n]/g, '');
}

/**
 * Resolves normalized Supabase URL and public/publishable key from environment variables.
 */
export function resolveSupabasePublicConfig(env = {}) {
  const url = cleanEnvValue(
    env?.VITE_SUPABASE_URL ||
    env?.NEXT_PUBLIC_SUPABASE_URL ||
    env?.SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  )
    .replace(/\/rest\/v1\/?$/, '')
    .replace(/\/$/, '');

  const publicKey = cleanEnvValue(
    env?.VITE_SUPABASE_ANON_KEY ||
    env?.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    env?.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env?.SUPABASE_PUBLISHABLE_KEY ||
    env?.SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_PUBLISHABLE_KEY
  );

  return { url, publicKey };
}

/**
 * Resolves Supabase URL, public key, and optional server-only key from environment variables.
 */
export function resolveSupabaseServerConfig(env = {}, { fallbackServerToPublic = false } = {}) {
  const { url, publicKey } = resolveSupabasePublicConfig(env);
  const rawServerKey = cleanEnvValue(env?.SUPABASE_SECRET_KEY || env?.SUPABASE_SERVICE_ROLE_KEY || '');
  const serverKey = rawServerKey || (fallbackServerToPublic ? publicKey : '');
  return { url, publicKey, serverKey };
}

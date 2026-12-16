import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function read(relPath: string) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

async function run() {
  console.log('=== TDD Suite: Supabase Project Connection & Migration ===');

  const configPath = path.join(ROOT, 'shared', 'supabaseConfig.mjs');
  assert.equal(fs.existsSync(configPath), true, 'shared/supabaseConfig.mjs must exist');

  const configSrc = read('shared/supabaseConfig.mjs');
  assert.doesNotMatch(
    configSrc,
    /sb_secret_[A-Za-z0-9_-]{10,}|eyJ[A-Za-z0-9_-]{20,}/i,
    'shared/supabaseConfig.mjs must never contain hardcoded secret tokens'
  );

  const cfg = await import(new URL('../shared/supabaseConfig.mjs', import.meta.url).href);
  assert.equal(cfg.DEFAULT_SUPABASE_URL, 'https://stdisfnpzrsiftejubwv.supabase.co');
  assert.equal(cfg.DEFAULT_SUPABASE_PUBLISHABLE_KEY, 'sb_publishable_eKY0wvglSAyv_iC6bpnG5Q_4xYTtWEP');

  const resolvedDefault = cfg.resolveSupabasePublicConfig({});
  assert.equal(resolvedDefault.url, 'https://stdisfnpzrsiftejubwv.supabase.co');
  assert.equal(resolvedDefault.publicKey, 'sb_publishable_eKY0wvglSAyv_iC6bpnG5Q_4xYTtWEP');

  const resolvedOverride = cfg.resolveSupabasePublicConfig({
    VITE_SUPABASE_URL: 'https://custom.supabase.co/rest/v1/',
    VITE_SUPABASE_ANON_KEY: 'custom_anon_key',
  });
  assert.equal(resolvedOverride.url, 'https://custom.supabase.co');
  assert.equal(resolvedOverride.publicKey, 'custom_anon_key');

  // Ensure dead project reference is removed from active code and config files
  const filesToVerifyClean = [
    '.env.example',
    '.env.production',
    'wrangler.toml',
    'wrangler.json',
    'wrangler.scheduler.toml',
    'wrangler.scheduler.json',
    'src/lib/supabase.ts',
    'src/services/globalAdminService.ts',
    'scripts/setup-db.ts',
    'functions/api/admin/registraduria/official-file.js',
    'functions/api/admin/registraduria/sync.js',
    'functions/api/global-admin/[[path]].js',
    'functions/api/global-admin/auth/_middleware.js',
    'functions/api/saas/[[path]].js',
    'functions/api/strategic/[[path]].js',
    'functions/api/supabase-admin/[[path]].js',
  ];

  for (const rel of filesToVerifyClean) {
    const content = read(rel);
    assert.doesNotMatch(
      content,
      /cjvztlvxdsuiluybvtpl/i,
      `${rel} must no longer reference removed Supabase project cjvztlvxdsuiluybvtpl`
    );
    assert.doesNotMatch(
      content,
      /sb_secret_[A-Za-z0-9_-]{10,}/i,
      `${rel} must never hardcode a Supabase secret key`
    );
  }

  // Ensure setup-db.ts no longer hardcodes legacy JWT service_role or Postgres password
  const setupDbSrc = read('scripts/setup-db.ts');
  assert.doesNotMatch(setupDbSrc, /ZF4tFIHfO_ZzxJ4/, 'scripts/setup-db.ts must not hardcode legacy service_role JWT');
  assert.doesNotMatch(setupDbSrc, /XgOrUhpSHthQknwW/, 'scripts/setup-db.ts must not hardcode legacy DB password');

  // Ensure LoginModal distinguishes missing schema cache from missing user profile
  const loginModalSrc = read('src/components/LoginModal.tsx');
  assert.match(
    loginModalSrc,
    /PGRST205|schema cache/i,
    'LoginModal must detect missing profiles table/schema cache and show clear setup message'
  );

  // Ensure consolidated bootstrap SQL exists for the new project
  const bootstrapSqlPath = path.join(ROOT, 'supabase', 'BOOTSTRAP_STDISFNPZRSIFTEJUBWV.sql');
  assert.equal(fs.existsSync(bootstrapSqlPath), true, 'supabase/BOOTSTRAP_STDISFNPZRSIFTEJUBWV.sql must exist');
  const bootstrapSql = read('supabase/BOOTSTRAP_STDISFNPZRSIFTEJUBWV.sql');
  assert.match(bootstrapSql, /CREATE TABLE IF NOT EXISTS public\.polling_stations/i);
  assert.match(bootstrapSql, /CREATE TABLE IF NOT EXISTS public\.survey_studies/i);
  assert.match(bootstrapSql, /CREATE TABLE IF NOT EXISTS public\.electoral_processes/i);
  assert.match(bootstrapSql, /demo\.campana@campanaganadora\.co/i);
  assert.match(bootstrapSql, /superadmin\.global@campanaganadora\.co/i);

  console.log('PASS - Supabase Project Connection & Migration TDD Suite');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});

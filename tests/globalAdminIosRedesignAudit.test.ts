import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { resolveSupabaseServerConfig } from '../shared/supabaseConfig.mjs';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const GLOBAL_ADMIN_VIEW_FILES = [
  'src/components/global-admin/views/GlobalAdminDashboard.tsx',
  'src/components/global-admin/views/GlobalAdminUsers.tsx',
  'src/components/global-admin/views/GlobalAdminRoles.tsx',
  'src/components/global-admin/views/GlobalAdminCampaigns.tsx',
  'src/components/global-admin/views/GlobalAdminRegistraduria.tsx',
  'src/components/global-admin/views/GlobalAdminAudit.tsx',
  'src/components/global-admin/views/GlobalAdminCommercial.tsx',
];

const REMOVED_HOLLOW_VIEWS = [
  'src/components/global-admin/views/GlobalAdminModules.tsx',
  'src/components/global-admin/views/GlobalAdminApis.tsx',
  'src/components/global-admin/views/GlobalAdminSecurity.tsx',
  'src/components/global-admin/views/GlobalAdminConfig.tsx',
  'src/components/global-admin/views/GlobalAdminSystem.tsx',
];

test('index.css unifies global-admin-shell & auth under Apple SF Pro typography, Liquid Glass, and 44px responsive touch targets', () => {
  const css = read('src/index.css');

  assert.ok(
    css.includes('.global-admin-shell :where(button, a[role="button"])'),
    'src/index.css must enforce 44px minimum touch height on global-admin-shell interactive buttons at <= 1023px'
  );
  assert.ok(
    css.includes('.global-admin-shell select') && css.includes('.global-admin-shell input'),
    'src/index.css must enforce 44px minimum touch height on global-admin-shell inputs and selects at <= 1023px'
  );
  assert.ok(
    css.includes('.global-admin-auth') && css.includes('.global-admin-shell'),
    'src/index.css must apply main-page Apple iOS Liquid Glass styling to global-admin-shell and global-admin-auth'
  );
});

test('GlobalAdminLayout matches main page Apple iOS Liquid Glass chrome, animated pill nav, and floating mobile/tablet dock', () => {
  const layout = read('src/components/global-admin/GlobalAdminLayout.tsx');

  assert.match(
    layout,
    /<MotionConfig[^>]*reducedMotion="user"[^>]*transition=\{\{[^}]*type:\s*'spring'/,
    'GlobalAdminLayout must wrap workspace in MotionConfig reducedMotion="user" with Apple iOS spring physics'
  );
  assert.ok(layout.includes('ios-app-icon'), 'GlobalAdminLayout must use Apple squircle ios-app-icon badges matching the main page');
  assert.ok(layout.includes('layoutId="activeGlobalAdminPill"'), 'GlobalAdminLayout sidebar must animate active state with Apple spring pill');
  assert.ok(layout.includes('ios-bottom-dock lg:hidden'), 'GlobalAdminLayout must provide a floating iOS bottom dock on mobile and tablet');
  assert.ok(layout.includes('backdrop-blur-2xl') && layout.includes('backdrop-saturate-'), 'GlobalAdminLayout header must apply Apple Liquid Glass vibrancy');
  assert.ok(layout.includes('min-h-[44px]'), 'GlobalAdminLayout controls must enforce >=44px touch targets');
});

test('GlobalAdminGuard & GlobalAdminAccessModeModal adopt main-page Apple SF Pro typography and Liquid Glass sheets', () => {
  const guard = read('src/components/global-admin/GlobalAdminGuard.tsx');
  assert.equal(
    guard.includes('Consolas'),
    false,
    'GlobalAdminGuard inputs must use Apple SF Pro / Inter typography rather than Consolas monospace'
  );
  assert.ok(guard.includes('global-admin-auth') && guard.includes('ios-liquid-glass'), 'GlobalAdminGuard must apply .global-admin-auth and .ios-liquid-glass');
  assert.ok(guard.includes('ios-app-icon') && guard.includes('ios-btn-primary'), 'GlobalAdminGuard must reuse main-page Apple squircle & capsule button styles');

  const modal = read('src/components/global-admin/GlobalAdminAccessModeModal.tsx');
  assert.ok(modal.includes('ios-sheet-modal') && modal.includes('ios-sheet-grabber'), 'GlobalAdminAccessModeModal must render an Apple Liquid Glass sheet');
  assert.ok(modal.includes('ios-app-icon') && modal.includes('min-h-[44px]'), 'GlobalAdminAccessModeModal must use Apple squircles and 44px controls');
});

test('All Global Admin views remove clunky monospace UI wrappers, adopt ios-liquid-glass + ios-app-icon, and avoid cramped mobile grids', () => {
  for (const file of GLOBAL_ADMIN_VIEW_FILES) {
    const src = read(file);
    assert.equal(
      src.includes('space-y-6 font-mono'),
      false,
      `${file} must not lock the entire view container to font-mono`
    );
    assert.equal(
      src.includes('fontFamily="monospace"'),
      false,
      `${file} chart axes must use SF Pro / sans typography instead of monospace`
    );
    assert.ok(
      src.includes('ios-liquid-glass') || src.includes('ios-sheet-modal'),
      `${file} must adopt main-page Apple iOS Liquid Glass card/sheet surfaces`
    );
    assert.equal(
      /<div[^>]*className="grid grid-cols-2\s/.test(src),
      false,
      `${file} must stack 2-column form/detail grids on phones (grid-cols-1 sm:grid-cols-2)`
    );
  }

  const dashboard = read('src/components/global-admin/views/GlobalAdminDashboard.tsx');
  assert.ok(dashboard.includes('ios-app-icon'), 'GlobalAdminDashboard must render Apple squircle icons on KPI cards');
  assert.ok(dashboard.includes('tabular-nums'), 'GlobalAdminDashboard metrics must use tabular-nums in SF Pro/Inter');
});

test('Global Admin prevents horizontal overflow, non-portaled modal traps, cramped mobile grids, and truncated headers', () => {
  const layout = read('src/components/global-admin/GlobalAdminLayout.tsx');
  assert.ok(layout.includes('overflow-x-hidden'), 'GlobalAdminLayout main must suppress horizontal overflow');
  assert.ok(layout.includes('flex min-h-0'), 'GlobalAdminLayout flex wrapper must enforce min-h-0 for mobile scrolling');
  assert.ok(layout.includes('w-full min-w-0 max-w-7xl'), 'GlobalAdminLayout animated container must include min-w-0');

  const guard = read('src/components/global-admin/GlobalAdminGuard.tsx');
  assert.ok(guard.includes('flex-wrap sm:flex-nowrap'), 'GlobalAdminGuard card header must wrap cleanly on 375px mobile without clipping title');
  assert.equal(
    /Terminal[\s\S]{0,80}truncate/.test(guard),
    false,
    'GlobalAdminGuard title must not truncate on mobile viewports'
  );

  for (const file of GLOBAL_ADMIN_VIEW_FILES) {
    const src = read(file);
    if (src.includes('fixed inset-0')) {
      assert.ok(
        src.includes('createPortal('),
        `${file} renders fixed inset-0 modal inside GlobalAdminLayout motion container and must portal via createPortal(..., document.body)`
      );
      assert.ok(
        src.includes('global-admin-shell fixed inset-0'),
        `${file} portaled modals must include global-admin-shell class to inherit iOS font/touch rules`
      );
    }
    assert.equal(
      /className="[^"]*\bgrid grid-cols-3\b/.test(src),
      false,
      `${file} must not lock a 3-column grid on <380px phones without a grid-cols-1 fallback`
    );
  }

  const commercial = read('src/components/global-admin/views/GlobalAdminCommercial.tsx');
  assert.ok(commercial.includes('min-w-0 flex-1 min-h-[44px]'), 'GlobalAdminCommercial feature input must include min-w-0');

  const dashboard = read('src/components/global-admin/views/GlobalAdminDashboard.tsx');
  assert.ok(dashboard.includes('lg:col-span-2 ios-liquid-glass min-w-0'), 'GlobalAdminDashboard chart panel must include min-w-0');
  assert.ok(dashboard.includes('height={256}'), 'GlobalAdminDashboard ResponsiveContainer must specify numeric height so Recharts SVG mounts reliably');
});

test('GlobalAdminLayout drawer clears sticky header/dock and globalAdminService uses valid Supabase audit_logs & divipole_polling_places schemas', () => {
  const layout = read('src/components/global-admin/GlobalAdminLayout.tsx');
  assert.ok(
    layout.includes('className="fixed inset-0 z-[60] lg:hidden flex"'),
    'GlobalAdminLayout slide-over drawer must live above z-40 header and bottom dock at z-[60]'
  );

  const svc = read('src/services/globalAdminService.ts');
  assert.equal(svc.includes('user_email, action'), false, 'globalAdminService must not select non-existent user_email on audit_logs');
  assert.equal(svc.includes("'official_polling_stations'"), false, 'globalAdminService must query divipole_polling_places instead of dead official_polling_stations');
  assert.ok(svc.includes(".from('divipole_polling_places')"), 'globalAdminService must query divipole_polling_places');
  assert.ok(svc.includes(".order('timestamp', { ascending: false })"), 'globalAdminService must order audit_logs by timestamp column');

  const css = read('src/index.css');
  assert.ok(
    css.includes('.app-main .recharts-responsive-container .recharts-wrapper') && css.includes('max-width: none !important'),
    'src/index.css must not clamp .recharts-wrapper inside ResponsiveContainer zero-width sizer'
  );
});

test('Global Admin retains only genuine electoral-governance modules without hollow mock stubs or dead actions', () => {
  for (const removedFile of REMOVED_HOLLOW_VIEWS) {
    assert.equal(
      fs.existsSync(path.join(ROOT, removedFile)),
      false,
      `${removedFile} has no real backend/electoral backing and must be removed`
    );
  }

  const layout = read('src/components/global-admin/GlobalAdminLayout.tsx');
  for (const tab of ['dashboard', 'campanas', 'usuarios', 'roles', 'registraduria', 'auditoria', 'comercial']) {
    assert.ok(layout.includes(`id: '${tab}'`), `GlobalAdminLayout must keep authentic tab '${tab}'`);
  }
  for (const deadTab of ['modulos', 'apis', 'seguridad', 'configuracion', 'sistema']) {
    assert.equal(layout.includes(`id: '${deadTab}'`), false, `GlobalAdminLayout must not expose hollow tab '${deadTab}'`);
  }

  const dashboard = read('src/components/global-admin/views/GlobalAdminDashboard.tsx');
  for (const fakeText of ['38 ms Latencia', '99.98% Uptime', 'Escudo Anti-Fuerza Bruta', 'Centro Seguridad', 'heapUsed || 42']) {
    assert.equal(dashboard.includes(fakeText), false, `GlobalAdminDashboard must remove fabricated telemetry "${fakeText}"`);
  }
  assert.ok(dashboard.includes("onNavigateTab('registraduria')"), 'GlobalAdminDashboard must link directly to official Registraduría DIVIPOLE view');

  const usersView = read('src/components/global-admin/views/GlobalAdminUsers.tsx');
  assert.equal(usersView.includes('Nuevo Usuario'), false, 'GlobalAdminUsers must not display dead "Nuevo Usuario" button backed by throwing createUser()');

  const svc = read('src/services/globalAdminService.ts');
  for (const deadMethod of ['getApis(', 'getSecurityEvents(', 'blockIp(', 'getSystemHealth(', 'toggleModule(', 'updateConfig(']) {
    assert.equal(svc.includes(deadMethod), false, `globalAdminService must remove stub/no-op method ${deadMethod}`);
  }
});

test('Serverless and Express auth routes resolve Supabase Auth URL & public key reliably without failing when env vars omit VITE_ prefixes', () => {
  const emptyEnvResolved = resolveSupabaseServerConfig({});
  assert.ok(emptyEnvResolved.url.startsWith('https://'), 'resolveSupabaseServerConfig must resolve default HTTPS Supabase URL');
  assert.ok(emptyEnvResolved.publicKey.length > 10, 'resolveSupabaseServerConfig must resolve default publishable/anon key');

  const vitePublishableResolved = resolveSupabaseServerConfig({
    SUPABASE_URL: 'https://example.supabase.co/',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key',
  });
  assert.equal(vitePublishableResolved.url, 'https://example.supabase.co');
  assert.equal(vitePublishableResolved.publicKey, 'sb_publishable_test_key');

  const serverRoutes = read('server/routes/globalAdmin.ts');
  assert.ok(
    serverRoutes.includes('resolveSupabaseServerConfig(process.env)'),
    'server/routes/globalAdmin.ts must resolve Supabase config via shared/supabaseConfig.mjs'
  );

  const serverEntry = read('server.ts');
  assert.ok(
    serverEntry.includes('resolveSupabaseServerConfig(process.env)'),
    'server.ts must resolve Supabase config via shared/supabaseConfig.mjs'
  );

  const dbService = read('server/services/dbService.ts');
  assert.ok(
    dbService.includes('resolveSupabaseServerConfig(process.env)'),
    'server/services/dbService.ts must resolve Supabase config via shared/supabaseConfig.mjs'
  );

  const vercelJson = read('vercel.json');
  assert.ok(vercelJson.includes('shared/**'), 'vercel.json includeFiles must bundle shared/** alongside server/**');

  for (const file of [
    'src/components/global-admin/GlobalAdminLayout.tsx',
    'src/components/global-admin/GlobalAdminGuard.tsx',
    'src/components/global-admin/GlobalAdminAccessModeModal.tsx',
    ...GLOBAL_ADMIN_VIEW_FILES,
  ]) {
    const src = read(file);
    assert.equal(
      /min-h-\[(3[0-9]|40|42)px\]/.test(src),
      false,
      `${file} must not declare interactive touch heights smaller than 44px`
    );
  }
});

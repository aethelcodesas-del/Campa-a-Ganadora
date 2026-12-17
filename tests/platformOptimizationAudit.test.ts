import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const ROOT = process.cwd();

function read(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Performance & Build: no duplicate Google Fonts CSS @import, lazy jsPDF, zero insforge/node:crypto in browser', async () => {
  const indexCss = read('src/index.css');
  assert.equal(
    indexCss.includes("@import url('https://fonts.googleapis.com"),
    false,
    'src/index.css must not duplicate Google Fonts @import already loaded in index.html'
  );

  const expedienteModal = read('src/components/campana/ExpedienteImprimibleModal.tsx');
  assert.equal(
    expedienteModal.includes("import { jsPDF } from 'jspdf'"),
    false,
    'ExpedienteImprimibleModal must lazy-load jsPDF on export click instead of static bundling'
  );
  assert.ok(
    expedienteModal.includes("import('jspdf')"),
    'ExpedienteImprimibleModal must dynamically import jspdf inside PDF export handler'
  );

  const primeraInterfaz = read('src/components/views/PrimeraInterfaz.tsx');
  assert.equal(
    primeraInterfaz.includes('insforge'),
    false,
    'PrimeraInterfaz must not carry dead insforge client import'
  );

  const auditLogger = read('src/utils/auditLogger.ts');
  assert.equal(
    auditLogger.includes('insforge'),
    false,
    'auditLogger must use Supabase instead of pulling legacy @insforge/sdk into browser bundles'
  );

  const monitorSrc = read('src/services/registraduria/officialSourceMonitor.ts');
  assert.equal(
    monitorSrc.includes("from 'node:crypto'"),
    false,
    'officialSourceMonitor must use browser/worker-compatible synchronous SHA-256 without node:crypto'
  );

  // Runtime behavior verification: computeContentSha256 matches Node crypto bit-for-bit
  const monitor = await import(new URL('../src/services/registraduria/officialSourceMonitor.ts', import.meta.url).href);
  for (const sample of ['', 'abc', 'Registraduría Nacional · Censo 2026 🇨🇴', 'A'.repeat(250)]) {
    const expected = crypto.createHash('sha256').update(sample, 'utf8').digest('hex');
    assert.equal(monitor.computeContentSha256(sample), expected, `SHA-256 mismatch for UTF-8 sample: ${sample.slice(0, 16)}`);
  }
  const binary = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0xff, 0x00, 0xab]);
  assert.equal(
    monitor.computeContentSha256(binary),
    crypto.createHash('sha256').update(binary).digest('hex'),
    'SHA-256 mismatch for binary Uint8Array input'
  );
});

test('App Shell: MotionConfig reducedMotion=user, lazy GlobalAdminAccessModeModal, clean Header telemetry', () => {
  const mainTsx = read('src/main.tsx');
  assert.ok(mainTsx.includes('MotionConfig'), 'main.tsx must import MotionConfig from motion/react');
  assert.ok(mainTsx.includes('reducedMotion="user"'), 'main.tsx must wrap UI with <MotionConfig reducedMotion="user">');
  const appTsx = read('src/App.tsx');
  assert.match(
    appTsx,
    /lazy\(\s*\(\)\s*=>\s*import\(['"]\.\/components\/global-admin\/GlobalAdminAccessModeModal['"]\)/,
    'App.tsx must lazy-load GlobalAdminAccessModeModal'
  );
  assert.ok(
    !appTsx.includes('ModuleFallback') || appTsx.includes('motion-reduce:animate-none'),
    'App.tsx ModuleFallback bar must respect reduced motion'
  );

  const headerTsx = read('src/components/Header.tsx');
  assert.equal(headerTsx.includes('Ober Osorio'), false, 'Header must not hardcode sample person names');
  assert.equal(headerTsx.includes('Aranjuez'), false, 'Header must not hardcode sample comuna notifications');
  assert.ok(headerTsx.includes('min-h-[44px]'), 'Header interactive controls must enforce 44px touch target');
});

test('Multi-tenant isolation: CampaignContext counts and subscribes by campaign_id without cross-tenant fallback', () => {
  const ctx = read('src/contexts/CampaignContext.tsx');
  for (const table of ['leaders', 'voters', 'witnesses', 'jurors']) {
    assert.match(
      ctx,
      new RegExp(`countTable\\('${table}'\\s*,\\s*'campaign_id'\\s*,\\s*campaignId\\)`),
      `CampaignContext must count ${table} scoped by campaign_id`
    );
    assert.ok(
      ctx.includes(`table: '${table}',`) && ctx.includes('filter: `campaign_id=eq.${campaignId}`'),
      `CampaignContext realtime channel must filter ${table} by campaign_id`
    );
  }
  assert.ok(
    ctx.includes('!profileClientId && !profileCampaignId'),
    'CampaignContext must never fall back to a random latest campaign when user already belongs to a tenant'
  );
});

test('Platform-wide Responsive & UI/UX Pro Max: 44px touch targets, accessible labels, reduced motion', () => {
  const landing = read('src/components/RedSunBeeCampaignLanding.tsx');
  const scrollBtnIdx = landing.indexOf('Floating Scroll To Top Button');
  assert.ok(scrollBtnIdx > 0);
  const scrollBtnSlice = landing.slice(scrollBtnIdx, scrollBtnIdx + 600);
  assert.ok(
    scrollBtnSlice.includes('aria-label="Volver al inicio"') && scrollBtnSlice.includes('min-h-[44px]') && scrollBtnSlice.includes('min-w-[44px]'),
    'Landing scroll-to-top button must meet 44x44px touch target and expose aria-label'
  );

  const sidebar = read('src/components/Sidebar.tsx');
  const logoutCancelIdx = sidebar.indexOf('Cancelar');
  const logoutModalSlice = sidebar.slice(Math.max(0, logoutCancelIdx - 250), logoutCancelIdx + 450);
  assert.ok(logoutModalSlice.includes('min-h-[44px]'), 'Sidebar logout modal buttons must meet 44px touch height');

  const moduleSelect = read('src/components/ModuleSelectPage.tsx');
  assert.ok(moduleSelect.includes('min-h-[44px]'), 'ModuleSelectPage action buttons must enforce 44px minimum height');

  const countdown = read('src/components/common/CountdownWidget.tsx');
  assert.equal(
    countdown.includes('animate-bounce') && !countdown.includes('motion-reduce:animate-none'),
    false,
    'CountdownWidget animations must include motion-reduce:animate-none'
  );
  assert.equal(
    countdown.includes('animate-pulse') && !countdown.includes('motion-reduce:animate-none'),
    false,
    'CountdownWidget pulse animations must include motion-reduce:animate-none'
  );

  const errorBoundary = read('src/components/common/ErrorBoundary.tsx');
  assert.ok(errorBoundary.includes('min-h-[44px]'), 'ErrorBoundary retry button must meet 44px touch target');

  const gestionEst = read('src/components/views/GestionEstrategica.tsx');
  assert.ok(
    gestionEst.includes('motion-reduce:animate-none'),
    'GestionEstrategica progress indicator must honor motion-reduce:animate-none'
  );
  const auditBtnIdx = gestionEst.indexOf('audit-options-container');
  const auditSlice = gestionEst.slice(auditBtnIdx, auditBtnIdx + 1000);
  assert.ok(auditSlice.includes('min-h-[44px]') || auditSlice.includes('min-h-[40px]'), 'Audit option buttons must maintain comfortable touch height');

  const gestionTerr = read('src/components/views/GestionTerritorial.tsx');
  assert.ok(
    gestionTerr.includes('animate-ping motion-reduce:animate-none'),
    'GestionTerritorial live radio ping must honor motion-reduce:animate-none'
  );

  const encuestasView = read('src/components/views/EncuestasView.tsx');
  assert.ok(
    encuestasView.includes('animate-pulse motion-reduce:animate-none'),
    'EncuestasView top loading indicator must honor motion-reduce:animate-none'
  );
});

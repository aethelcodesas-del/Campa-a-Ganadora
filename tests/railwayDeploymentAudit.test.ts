import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

test('package.json, .nvmrc, and .node-version pin Node 22+ for Supabase WebSocket & Railway compatibility', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const nvmrc = fs.readFileSync(path.join(ROOT, '.nvmrc'), 'utf8').trim();
  const nodeVersion = fs.readFileSync(path.join(ROOT, '.node-version'), 'utf8').trim();
  const railwayCfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'railway.json'), 'utf8'));

  assert.match(nvmrc, /^22\b/, '.nvmrc must pin Node 22+ (native WebSocket required by @supabase/realtime-js)');
  assert.match(nodeVersion, /^22\./, '.node-version must pin Node 22+');
  assert.match(String(pkg.engines?.node || ''), /^22\.x$|>=22/, 'package.json engines.node must enforce Node 22+');

  assert.notEqual(
    pkg.scripts?.start,
    'node server.ts',
    'scripts.start must not invoke bare `node server.ts`'
  );
  assert.match(
    String(pkg.scripts?.start || ''),
    /\btsx\s+server\.ts\b/,
    'scripts.start must run server.ts via tsx'
  );
  assert.ok(
    pkg.dependencies?.tsx,
    'tsx must be in runtime dependencies so production installs (e.g., Railway) never prune it'
  );
  assert.equal(railwayCfg.build?.buildCommand, 'npm run build');
  assert.equal(railwayCfg.deploy?.startCommand, 'npm start');
  assert.equal(railwayCfg.deploy?.healthcheckPath, '/api/supabase-config');
});

test('server.ts serves static dist/ on Railway even when NODE_ENV is unset and binds 0.0.0.0:PORT', () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  assert.match(
    serverSrc,
    /RAILWAY_ENVIRONMENT|RAILWAY_PROJECT_ID/,
    'server.ts must detect hosted Railway environments so it serves dist/ instead of Vite dev middleware'
  );
  assert.match(
    serverSrc,
    /app\.listen\(PORT,\s*'0\.0\.0\.0'/,
    'server.ts must bind to 0.0.0.0 and PORT'
  );
});

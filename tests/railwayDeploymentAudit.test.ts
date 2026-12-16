import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

test('package.json start script works under Node 20 runtime pinned by .nvmrc/.node-version', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const nvmrc = fs.readFileSync(path.join(ROOT, '.nvmrc'), 'utf8').trim();
  const nodeVersion = fs.readFileSync(path.join(ROOT, '.node-version'), 'utf8').trim();

  assert.match(nvmrc, /^20/, '.nvmrc pins Node 20');
  assert.match(nodeVersion, /^20\./, '.node-version pins Node 20');

  // Node 20 cannot execute raw TypeScript files with bare `node server.ts`.
  assert.notEqual(
    pkg.scripts?.start,
    'node server.ts',
    'scripts.start must not invoke bare `node server.ts` under Node 20'
  );
  assert.match(
    String(pkg.scripts?.start || ''),
    /\btsx\s+server\.ts\b/,
    'scripts.start must run server.ts via tsx for Node 20+ compatibility'
  );
  assert.ok(
    pkg.dependencies?.tsx,
    'tsx must be in runtime dependencies so production installs (e.g., Railway) never prune it'
  );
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

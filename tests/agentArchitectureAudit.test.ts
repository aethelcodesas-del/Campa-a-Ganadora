import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

async function run() {
  console.log('=== TDD Suite: Agent Architecture Audit ===');

  // 1. Shared pure AI contract must exist and enforce strict parsing, empty-SWOT honesty,
  //    structural JSON bounding, safe storage path encoding, and authorization.
  const contractPath = path.join(ROOT, 'shared', 'strategicAiContract.mjs');
  assert.equal(fs.existsSync(contractPath), true, 'shared/strategicAiContract.mjs must exist');
  const contract = await import(new URL('../shared/strategicAiContract.mjs', import.meta.url).href);

  assert.equal(contract.STRATEGIC_AI_MODEL, 'gemini-2.5-flash', 'Unified Gemini model must be gemini-2.5-flash');
  assert.deepEqual(
    contract.CV_STORAGE_BUCKETS,
    ['campaign-documents', 'candidate-cvs', 'documents'],
    'CV storage bucket search order must match upload buckets'
  );

  // Storage path encoding must preserve slashes while encoding unsafe segment characters
  assert.equal(
    contract.encodeStoragePath('camp-1/candidate-cv/hoja de vida #1.pdf'),
    'camp-1/candidate-cv/hoja%20de%20vida%20%231.pdf',
    'encodeStoragePath must preserve / separators and encode segment characters'
  );

  // Empty SWOT must remain empty (never fabricated)
  const emptySwot = contract.normalizeSwotPayload({
    strengths: ['  ', 123],
    weaknesses: [],
    opportunities: null,
    threats: undefined,
  });
  assert.deepEqual(emptySwot, {
    strengths: [],
    weaknesses: [],
    opportunities: [],
    threats: [],
  }, 'normalizeSwotPayload must preserve honest empty arrays');

  // parseStrictJsonResponse must strip optional markdown fences and reject non-JSON
  const fenced = contract.parseStrictJsonResponse('```json\n{"hook":"Hola","hashtags":["#1"]}\n```');
  assert.equal(fenced.hook, 'Hola');
  assert.throws(
    () => contract.parseStrictJsonResponse('No es JSON válido'),
    /JSON/i,
    'parseStrictJsonResponse must throw on invalid JSON'
  );

  // buildBoundedEvidenceJson must never slice mid-JSON
  const hugeEvidence = {
    candidate: 'Candidato Demo',
    items: Array.from({ length: 200 }, (_, i) => `Propuesta detallada número ${i} con texto largo de prueba`),
  };
  const bounded = contract.buildBoundedEvidenceJson(hugeEvidence, 600);
  assert.ok(bounded.length <= 600, `Bounded evidence (${bounded.length}) must fit within 600 chars`);
  assert.doesNotThrow(() => JSON.parse(bounded), 'Bounded evidence must always remain valid JSON');

  // Authorization helper must reject cross-campaign access
  assert.equal(contract.isCampaignAuthorized({ campaign_id: 'c1', client_id: 'cl1' }, { id: 'c1', client_id: 'cl2' }), true);
  assert.equal(contract.isCampaignAuthorized({ campaign_id: 'c2', client_id: 'cl1' }, { id: 'c1', client_id: 'cl1' }), true);
  assert.equal(contract.isCampaignAuthorized({ campaign_id: 'c2', client_id: 'cl2' }, { id: 'c1', client_id: 'cl1' }), false);

  // 2. server.ts & functions/api/strategic/[[path]].js must require auth on ai-diagnose
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8');
  assert.match(
    serverSrc,
    /async function authorizeStrategicCampaign[\s\S]*auth\.getUser\(accessToken\)/,
    'server.ts must define authorizeStrategicCampaign verifying Supabase user session'
  );
  const aiDiagnoseMatch = serverSrc.match(/app\.post\('\/api\/strategic\/ai-diagnose'[\s\S]*?(?=\n  \/\/ ==|\n  app\.(get|post)\()/);
  assert.ok(aiDiagnoseMatch, 'server.ts must define /api/strategic/ai-diagnose');
  assert.match(
    aiDiagnoseMatch[0],
    /authorizeStrategicCampaign\(/,
    '/api/strategic/ai-diagnose in server.ts must enforce authorizeStrategicCampaign'
  );
  assert.doesNotMatch(
    aiDiagnoseMatch[0],
    /db\.strategic\.dafoEntries/,
    '/api/strategic/ai-diagnose must not fall back to local data_db.json seed entries'
  );

  // Runtime behavior check on Cloudflare Strategic Edge Function
  const strategicFnUrl = new URL('../functions/api/strategic/[[path]].js', import.meta.url).href;
  const { onRequest: onStrategicRequest } = await import(`${strategicFnUrl}?t=${Date.now()}`);
  const unauthDiagnose = await onStrategicRequest({
    request: new Request('https://example.test/api/strategic/ai-diagnose', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ campaignId: 'camp-1', prompt: 'Diagnóstico' }),
    }),
    env: {},
  });
  assert.equal(unauthDiagnose.status, 401, 'Edge /api/strategic/ai-diagnose sin token debe devolver 401');

  const strategicFnSrc = fs.readFileSync(path.join(ROOT, 'functions/api/strategic/[[path]].js'), 'utf8');
  assert.match(
    strategicFnSrc,
    /responseMimeType:\s*'application\/json'/,
    'Cloudflare strategic function must enforce JSON responseMimeType'
  );
  assert.match(
    strategicFnSrc,
    /\/ai-diagnose/,
    'Cloudflare strategic function must implement /ai-diagnose parity'
  );

  // 3. Diagnostic360Service must not use nonexistent gemini-3.7-flash model
  const diag360Src = fs.readFileSync(path.join(ROOT, 'server/diagnostic360Service.ts'), 'utf8');
  assert.doesNotMatch(diag360Src, /gemini-3\.7-flash/, 'Diagnostic360Service must not use invalid model gemini-3.7-flash');
  assert.match(diag360Src, /fallbackUsed:\s*true/, 'Diagnostic360Service must explicitly mark deterministic fallback usage');

  // 4. Frontend must never silently fabricate CV or SWOT data as AI output
  const gestionSrc = fs.readFileSync(path.join(ROOT, 'src/components/views/GestionEstrategica.tsx'), 'utf8');
  assert.doesNotMatch(gestionSrc, /Universidad del Sinú \/ Universidad Nacional/, 'GestionEstrategica must not fabricate fake CV degrees');
  assert.doesNotMatch(gestionSrc, /Alejandro Doria/, 'GestionEstrategica must not fabricate fake SWOT template items');

  // 5. ConfiguracionView must not seed a fake AIzaSyD API key
  const configSrc = fs.readFileSync(path.join(ROOT, 'src/components/views/ConfiguracionView.tsx'), 'utf8');
  assert.doesNotMatch(configSrc, /AIzaSyD-73918239102938102938109238/, 'ConfiguracionView must not preload a fake Gemini API key');

  console.log('PASS - Agent Architecture Audit TDD Suite');
}

run().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (relPath: string) => fs.readFileSync(path.join(root, relPath), 'utf8');

test('PresupuestoContabilidad: no undefined setters, no random OCR, no fake CNE hash or hardcoded signer names', () => {
  const src = read('src/components/views/PresupuestoContabilidad.tsx');
  assert.equal(src.includes('setPresupuestoTotal('), false, 'Must not call undefined setPresupuestoTotal');
  assert.equal(src.includes('setLoading('), false, 'Must not call undefined setLoading');
  assert.equal(src.includes('sampleInvoices'), false, 'Must not contain simulated sampleInvoices array');
  assert.equal(src.includes("Math.random().toString(36)"), false, 'Must not fabricate CNE SHA-256 hash with Math.random');
  assert.equal(src.includes('Dr. Ricardo Valencia'), false, 'Must not hardcode fake accountant Dr. Ricardo Valencia');
  assert.equal(src.includes('Dra. Claudia Morales'), false, 'Must not hardcode fake treasurer Dra. Claudia Morales');
  assert.ok(src.includes('/api/strategic/invoice-ocr'), 'Must wire real invoice OCR endpoint');
  assert.ok(src.includes('sha256Hex('), 'Must compute genuine SHA-256 digest via Web Crypto helper');
  const contractsSrc = read('shared/adminModuleContracts.mjs');
  assert.ok(contractsSrc.includes('.subtle.digest(\'SHA-256\''), 'Shared helper must use Web Crypto SHA-256');
});

test('ModuloAdministrativo: honest juror confrontation, separate client/campaign IDs, honest cedula lookup, persisted RBAC', () => {
  const src = read('src/components/views/ModuloAdministrativo.tsx');
  assert.equal(
    src.includes("setJurorClientId(effectiveClientId || rememberedCampaignId"),
    false,
    'Must not fall back jurorClientId to campaignId'
  );
  assert.equal(
    src.includes("setCrmClientId(profileClientId || rememberedCampaignId"),
    false,
    'Must not fall back crmClientId to campaignId'
  );
  assert.equal(
    src.includes("mesaDesignada: 'Mesa 05'"),
    false,
    'Must not blindly assign Mesa 05 to every pending juror during resolution confrontation'
  );
  assert.equal(
    src.includes('Votante Verificado ('),
    false,
    'Must not invent ghost Votante Verificado names'
  );
  assert.equal(
    src.includes('Habilitado en Censo CNE'),
    false,
    'Must not claim Habilitado en Censo CNE without real external census verification'
  );
  assert.ok(src.includes('confrontJurorsWithResolution'), 'Must use deterministic resolution confrontation helper');
  assert.ok(src.includes('rbacTemplates'), 'Must persist RBAC templates to Supabase campaign configuration');
});

test('GestionConfiguracionCampana: never show success toast when save fails', () => {
  const src = read('src/components/views/GestionConfiguracionCampana.tsx');
  const fnStart = src.indexOf('const saveCampaignDossier');
  const fnEnd = src.indexOf('const handleResetEverythingToZero');
  assert.ok(fnStart > 0 && fnEnd > fnStart);
  const fnBody = src.slice(fnStart, fnEnd);
  const catchPart = fnBody.slice(fnBody.indexOf('catch (error'));
  assert.equal(
    catchPart.includes('showToast(sectionName)'),
    false,
    'Catch block must not flash success toast showToast(sectionName) on save failure'
  );
});

test('GestionTestigos: no fake GPS defaults, real campaign_id scoping, full white-mode support', () => {
  const src = read('src/components/views/GestionTestigos.tsx');
  assert.equal(
    src.includes("ultimoPing: 'Hace poco'"),
    false,
    'Must not invent fake ultimoPing when witness has no real GPS report'
  );
  assert.equal(
    src.includes('distanciaMetros: 50'),
    false,
    'Must not invent fake 50m geofence distance when witness has no real GPS report'
  );
  assert.ok(src.includes('campaign_id:'), 'witnessPayload must include campaign_id');
  const listSectionIdx = src.indexOf('WITNESSES LIST (DUAL RESPONSIVE');
  assert.ok(listSectionIdx > 0);
  const listSection = src.slice(listSectionIdx, listSectionIdx + 5000);
  assert.ok(listSection.includes('isWhiteMode'), 'Witnesses list must support isWhiteMode contrast');
});

test('GestionEncuestasSondeos: no fake AI questions, no hardcoded 38.5% results, safe progress division', () => {
  const src = read('src/components/views/GestionEncuestasSondeos.tsx');
  assert.equal(src.includes('38.5%'), false, 'Must not show hardcoded 38.5% fake poll results');
  assert.equal(src.includes('27.2%'), false, 'Must not show hardcoded 27.2% fake poll results');
  assert.equal(src.includes('Nuestro Candidato (Campaña Ganadora)'), false, 'Must not hardcode fake AI questions');
  assert.ok(src.includes('/api/strategic/survey-questions'), 'Must call real AI survey generator endpoint');
  assert.ok(src.includes('safeProgressPct('), 'Must use safeProgressPct to prevent NaN%');
});

test('Server & Worker security + AI endpoints parity', () => {
  const serverSrc = read('server.ts');
  const postIdx = serverSrc.indexOf("app.post('/api/supabase-admin/political-crm'");
  const patchIdx = serverSrc.indexOf("app.patch('/api/supabase-admin/political-crm'");
  const deleteIdx = serverSrc.indexOf("app.delete('/api/supabase-admin/political-crm'");
  assert.ok(postIdx > 0 && patchIdx > postIdx && deleteIdx > patchIdx);
  assert.ok(serverSrc.includes('verifyPoliticalCrmRequester'), 'server.ts must define verifyPoliticalCrmRequester');
  assert.ok(serverSrc.includes('authVerifier.auth.getUser(accessToken)'), 'verifyPoliticalCrmRequester must verify JWT');
  const postBlock = serverSrc.slice(postIdx, patchIdx);
  const patchBlock = serverSrc.slice(patchIdx, deleteIdx);
  const deleteBlock = serverSrc.slice(deleteIdx, deleteIdx + 1600);
  assert.ok(postBlock.includes('verifyPoliticalCrmRequester('), 'POST political-crm must verify JWT + tenant');
  assert.ok(patchBlock.includes('verifyPoliticalCrmRequester('), 'PATCH political-crm must verify JWT + tenant');
  assert.ok(deleteBlock.includes('verifyPoliticalCrmRequester('), 'DELETE political-crm must verify JWT + tenant');
  assert.ok(serverSrc.includes('/api/strategic/invoice-ocr'), 'server.ts must expose invoice-ocr route');
  assert.ok(serverSrc.includes('/api/strategic/survey-questions'), 'server.ts must expose survey-questions route');

  const workerStrategic = read('functions/api/strategic/[[path]].js');
  assert.ok(workerStrategic.includes('invoice-ocr'), 'Worker must expose invoice-ocr route');
  assert.ok(workerStrategic.includes('survey-questions'), 'Worker must expose survey-questions route');
});

test('Accessibility & reduced motion contracts across Gestión Administrativa views', () => {
  const files = [
    'src/components/views/ModuloAdministrativo.tsx',
    'src/components/views/PresupuestoContabilidad.tsx',
    'src/components/views/GestionConfiguracionCampana.tsx',
    'src/components/views/GestionTestigos.tsx',
    'src/components/views/GestionEncuestasSondeos.tsx',
  ];
  for (const rel of files) {
    const src = read(rel);
    const matches = src.match(/animate-(?:pulse|bounce|spin)/g) || [];
    for (const anim of matches) {
      // Every decorative animation in JSX should appear alongside motion-reduce support
      assert.ok(
        src.includes('motion-reduce:'),
        `${rel} uses ${anim} and must include motion-reduce accessibility utilities`
      );
    }
    // Check modal close buttons with literal '✕' or `<X` have aria-label
    assert.ok(src.includes('aria-label='), `${rel} must include aria-label on icon-only controls`);
  }
});

test('Shared adminModuleContracts: deterministic parsing, confrontation, Cochran, and response aggregation', async () => {
  const contracts = await import('../shared/adminModuleContracts.mjs');

  // 1. resolveClientAndCampaignIds never leaks campaignId into clientId
  const ids = contracts.resolveClientAndCampaignIds({
    profileClientId: null,
    profileCampaignId: '11111111-1111-4111-8111-111111111111',
    activeCampaignClientId: 'not-a-uuid',
    activeCampaignId: '11111111-1111-4111-8111-111111111111',
    rememberedCampaignId: 'global',
  });
  assert.equal(ids.clientId, null);
  assert.equal(ids.campaignId, '11111111-1111-4111-8111-111111111111');

  // 2. parseRegistraduriaResolutionText & confrontJurorsWithResolution only update matching CCs
  const parsedRes = contracts.parseRegistraduriaResolutionText(
    'CEDULA;PUESTO;MESA;ROL;RESOLUCION\n10203040;IE Santa Teresita;Mesa 03;Presidente de Mesa;Res. 0482-2026\n99887766;Colegio Central;Mesa 02;Vocal 1;Res. 0482-2026',
    'res_0482.csv'
  );
  assert.equal(parsedRes.records.length, 2);
  const jurors = [
    { id: '1', cc: '10.203.040', estadoSorteo: 'Postulado (Pendiente Sorteo)', puestoPreferente: 'Otro', puestoDesignado: 'Pendiente', mesaDesignada: 'Pendiente', rolDesignado: 'Vocal 1', resolucion: '' },
    { id: '2', cc: '55556666', estadoSorteo: 'Postulado (Pendiente Sorteo)', puestoPreferente: 'Puesto 2', puestoDesignado: 'Pendiente', mesaDesignada: 'Pendiente', rolDesignado: 'Vocal 1', resolucion: '' },
  ];
  const conf = contracts.confrontJurorsWithResolution(jurors, parsedRes);
  assert.equal(conf.status, 'ok');
  assert.equal(conf.matchedCount, 1);
  assert.equal(conf.changes.length, 1);
  assert.equal(conf.changes[0].id, '1');
  assert.equal(conf.changes[0].mesaDesignada, 'Mesa 03');
  assert.equal(conf.updatedJurors[1].estadoSorteo, 'Postulado (Pendiente Sorteo)');

  // 3. parseDianXmlInvoice extracts supplier, NIT, invoice number and amount
  const xmlSample = `<?xml version="1.0"?><Invoice><cbc:ID>FE-98421</cbc:ID><cac:AccountingSupplierParty><cac:Party><cac:PartyTaxScheme><cbc:RegistrationName>Imprenta Caribe S.A.S.</cbc:RegistrationName><cbc:CompanyID>900123456-7</cbc:CompanyID></cac:PartyTaxScheme></cac:Party></cac:AccountingSupplierParty><cac:LegalMonetaryTotal><cbc:PayableAmount currencyID="COP">4250000.00</cbc:PayableAmount></cac:LegalMonetaryTotal><cbc:Note>Impresion volantes campana</cbc:Note></Invoice>`;
  const parsedXml = contracts.parseDianXmlInvoice(xmlSample, 'factura.xml');
  assert.equal(parsedXml.status, 'ok');
  assert.equal(parsedXml.data.factura, 'FE-98421');
  assert.equal(parsedXml.data.tercero, 'Imprenta Caribe S.A.S.');
  assert.equal(parsedXml.data.nit, '900123456-7');
  assert.equal(parsedXml.data.monto, 4250000);

  // 4. safeProgressPct & computeCochranSampleSize
  assert.equal(contracts.safeProgressPct(10, 0), 0);
  assert.equal(contracts.safeProgressPct(0, 0), 0);
  assert.equal(contracts.safeProgressPct(50, 100), 50);
  assert.equal(contracts.safeProgressPct(250, 100), 100);
  assert.equal(contracts.computeCochranSampleSize(0, 95, 5), null);
  assert.ok((contracts.computeCochranSampleSize(15000, 95, 5) || 0) > 350);

  // 5. aggregateSurveyResponsesSummary computes real tallies
  const agg = contracts.aggregateSurveyResponsesSummary([
    { survey_id: 's1', answers: { principal: 'Candidato X', opinion: 'Buena' }, consent_confirmed: true },
    { survey_id: 's1', answers: { principal: 'Candidato X', opinion: 'Regular' }, consent_confirmed: true },
    { survey_id: 's1', answers: { principal: 'Indeciso', opinion: 'Buena' }, consent_confirmed: false },
  ]);
  assert.equal(agg.totalResponses, 3);
  assert.equal(agg.consentedCount, 2);
  assert.ok(agg.breakdown.some((b: any) => b.label === 'Candidato X' && b.count === 2));

  // 6. Real SHA-256 digest via Web Crypto
  const hex = await contracts.sha256Hex('test-ledger-payload');
  assert.equal(hex.length, 64);
  assert.match(hex, /^[0-9A-F]{64}$/);
});

test('ModuloAdministrativo scopes dashboard count queries by campaign_id without unfiltered fallbacks', () => {
  const src = read('src/components/views/ModuloAdministrativo.tsx');
  const dashStart = src.indexOf('const loadRealAdministrativeDashboard = async');
  const dashEnd = src.indexOf('const newStats = {', dashStart);
  assert.ok(dashStart > 0 && dashEnd > dashStart);
  const dashSlice = src.slice(dashStart, dashEnd);

  for (const table of ['leaders', 'voters', 'witnesses', 'jurors']) {
    assert.ok(
      dashSlice.includes(`from('${table}').select('id', { count: 'exact', head: true }).eq('campaign_id', activeCampaignId)`),
      `${table} dashboard query must scope by campaign_id when activeCampaignId is present`
    );
    assert.equal(
      dashSlice.includes(`: supabase.from('${table}').select('id', { count: 'exact', head: true });`),
      false,
      `${table} dashboard query must not execute an unfiltered table count when client/campaign IDs are absent`
    );
  }
});

test('GestionEncuestasSondeos KPIs compute real CNE and audit data without hardcoded strings', () => {
  const src = read('src/components/views/GestionEncuestasSondeos.tsx');
  assert.equal(src.includes('100% CNE'), false, 'Do not hardcode 100% CNE badge when pollsters may lack codes or be 0');
  assert.equal(src.includes('Sin auditoría real'), false, 'Audit KPI card must reflect live consent/geofence telemetry');
});

test('Gestion Administrativa buttons and action bars meet mobile, tablet, and desktop responsive standards', () => {
  const adminSrc = read('src/components/views/ModuloAdministrativo.tsx');
  const encuestasSrc = read('src/components/views/GestionEncuestasSondeos.tsx');
  const presupuestoSrc = read('src/components/views/PresupuestoContabilidad.tsx');
  const configSrc = read('src/components/views/GestionConfiguracionCampana.tsx');
  const equipoSrc = read('src/components/campana/EquipoCampanaSection.tsx');
  const testigosSrc = read('src/components/views/GestionTestigos.tsx');
  const typesSrc = read('src/types.ts');

  // Shared AuthUser contract includes campaignId
  assert.ok(typesSrc.includes('campaignId?: string'), 'AuthUser should expose optional campaignId');

  // ModuloAdministrativo responsive touch targets & aria-labels
  assert.ok(adminSrc.includes('aria-label={`Editar jurado ${j.nombre}`}'), 'Juror edit button needs accessible aria-label');
  assert.ok(adminSrc.includes('aria-label={`Eliminar jurado ${j.nombre}`}'), 'Juror delete button needs accessible aria-label');
  assert.ok(adminSrc.includes('aria-label={`Eliminar usuario ${usr.name}`}'), 'RBAC delete button needs accessible aria-label');
  assert.ok(adminSrc.includes('aria-label={`Eliminar votante ${voter.nombre}`}'), 'Voter delete button needs accessible aria-label');
  assert.ok(adminSrc.includes('aria-label={`Eliminar líder ${l.nombre}`}'), 'Leader delete button needs accessible aria-label');

  // Juror actions & filter selects must be responsive across mobile/tablet/desktop
  const jurorEditIdx = adminSrc.indexOf('aria-label={`Editar jurado ${j.nombre}`}');
  const jurorSlice = adminSrc.slice(Math.max(0, jurorEditIdx - 80), jurorEditIdx + 240);
  assert.ok(jurorSlice.includes('min-w-[44px]') && jurorSlice.includes('min-h-[44px]'), 'Juror icon action buttons need 44x44px touch targets');

  // GestionEncuestasSondeos responsive study card footer & question input bar
  const footerIdx = encuestasSrc.indexOf('{/* Footer Actions */}');
  const footerSlice = encuestasSrc.slice(footerIdx, footerIdx + 900);
  assert.ok(footerSlice.includes('flex-col sm:flex-row'), 'Survey card footer must stack cleanly on mobile');
  assert.ok(footerSlice.includes('flex-wrap'), 'Survey card buttons must wrap cleanly on tablet/mobile');
  assert.ok(footerSlice.includes('min-h-[44px]'), 'Survey card buttons must enforce 44px minimum height');

  const addQIdx = encuestasSrc.indexOf('{/* Add Custom Question Row */}');
  const addQSlice = encuestasSrc.slice(addQIdx, addQIdx + 700);
  assert.ok(addQSlice.includes('flex-col sm:flex-row'), 'Add-question input + button row must stack on mobile');

  // PresupuestoContabilidad responsive action bars & 44px icon controls
  const exportBtnIdx = presupuestoSrc.indexOf('onClick={handleExportCuentasClaras}');
  const exportSlice = presupuestoSrc.slice(Math.max(0, exportBtnIdx - 40), exportBtnIdx + 260);
  assert.ok(exportSlice.includes('min-h-[44px]') && exportSlice.includes('w-full sm:w-auto'), 'Budget Export CTA should be full-width min-h-44 on mobile');
  assert.ok(presupuestoSrc.includes('min-w-[44px] min-h-[44px] flex items-center justify-center bg-slate-800'), 'Budget edit icon button needs 44x44px target');

  // GestionConfiguracionCampana & EquipoCampanaSection responsive Save buttons
  for (const label of ['Guardar Sección 1', 'Guardar Sección 2', 'Guardar Sección 3', 'Guardar Sección 4', 'Guardar Sección 6']) {
    const idx = configSrc.indexOf(label);
    const btnStart = configSrc.lastIndexOf('<button', idx);
    const slice = configSrc.slice(btnStart, idx + label.length);
    assert.ok(slice.includes('w-full sm:w-auto') && slice.includes('min-h-[44px]'), `${label} must be full-width min-h-[44px] on mobile`);
  }
  assert.ok(equipoSrc.includes('w-full sm:w-auto') && equipoSrc.includes('min-h-[44px]'), 'EquipoCampanaSection Save button must be mobile responsive');

  // GestionTestigos responsive form buttons & close icons
  const formEndIdx = testigosSrc.indexOf("editingWitnessId ? 'Guardar Cambios' : 'Inscribir Testigo'");
  const formEndSlice = testigosSrc.slice(Math.max(0, formEndIdx - 1200), formEndIdx + 60);
  assert.ok(
    (formEndSlice.includes('flex-col sm:flex-row') || formEndSlice.includes('flex-col-reverse sm:flex-row')) &&
      formEndSlice.includes('min-h-[44px]'),
    'Witness form CTA buttons must stack and keep 44px height on mobile'
  );
});

/**
 * Shared pure domain contracts, parsers, harness envelopes, and math helpers
 * for the Gestión Administrativa module (browser UI + Express + Cloudflare Worker).
 */

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function normalizeUuid(value) {
  return isUuid(value) ? String(value).trim() : null;
}

/**
 * Resolves organization (`client_id`) and campaign (`campaign_id`) independently.
 * Never promotes a campaign UUID into `clientId`.
 */
export function resolveClientAndCampaignIds({
  profileClientId = null,
  profileCampaignId = null,
  activeCampaignClientId = null,
  activeCampaignId = null,
  rememberedCampaignId = null,
} = {}) {
  const clientId = normalizeUuid(activeCampaignClientId) || normalizeUuid(profileClientId) || null;
  const campaignId =
    normalizeUuid(activeCampaignId) ||
    normalizeUuid(profileCampaignId) ||
    normalizeUuid(rememberedCampaignId) ||
    null;
  return { clientId, campaignId };
}

export function normalizeCedulaDigits(value) {
  return String(value ?? '').replace(/\D+/g, '').trim();
}

export const CNE_RUBRO_MAP = {
  '101': { nombre: 'Aportes Propios del Candidato', centro: 'Administración & Sedes', tipo: 'Ingreso' },
  '102': { nombre: 'Créditos de Entidades Financieras', centro: 'Administración & Sedes', tipo: 'Ingreso' },
  '103': { nombre: 'Donaciones de Particulares', centro: 'Administración & Sedes', tipo: 'Ingreso' },
  '104': { nombre: 'Aportes de Partidos y Coaliciones', centro: 'Administración & Sedes', tipo: 'Ingreso' },
  '201': { nombre: 'Gastos de Administración', centro: 'Administración & Sedes', tipo: 'Gasto' },
  '202': { nombre: 'Propaganda Electoral y Publicidad', centro: 'Comunicaciones & Pauta', tipo: 'Gasto' },
  '203': { nombre: 'Actos Públicos y Eventos', centro: 'Eventos & Logística', tipo: 'Gasto' },
  '204': { nombre: 'Transporte y Movilización', centro: 'Operación Territorial', tipo: 'Gasto' },
  '205': { nombre: 'Capacitación Electoral y Testigos', centro: 'Operación Día E', tipo: 'Gasto' },
  '206': { nombre: 'Gastos de Financiamiento', centro: 'Administración & Sedes', tipo: 'Gasto' },
};

/**
 * Splits a delimited CSV/TSV/semicolon line while respecting quoted cells.
 */
export function splitDelimitedRow(line, delimiter = ';') {
  const out = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

/**
 * Parses uploaded CSV/TSV/TXT text from a Registraduría juror draw resolution.
 * Supports headers (`CEDULA`, `PUESTO`, `MESA`, `ROL`, `RESOLUCION`) or plain CC-per-line.
 */
export function parseRegistraduriaResolutionText(text, fileName = '') {
  const raw = String(text || '').replace(/^\uFEFF/, '').trim();
  const baseResMatch = String(fileName || '').match(/\d{3,}/);
  const fallbackResolutionNumber = baseResMatch
    ? `Res. Registraduría No. ${baseResMatch[0]}`
    : `Res. Registraduría (${fileName || 'Archivo Adjunto'})`;

  if (!raw) {
    return {
      status: 'empty_file',
      resolutionNumber: fallbackResolutionNumber,
      records: [],
      summary: 'El archivo adjunto no contiene texto legible.',
      next_actions: ['Exporte la resolución oficial a formato CSV o TXT con una columna CEDULA e inténtelo nuevamente.'],
    };
  }

  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      status: 'empty_file',
      resolutionNumber: fallbackResolutionNumber,
      records: [],
      summary: 'El archivo está vacío.',
      next_actions: ['Cargue un archivo con al menos una cédula o fila tabular.'],
    };
  }

  const first = lines[0];
  const delimiter = first.includes(';') ? ';' : first.includes('\t') ? '\t' : ',';
  const headerCells = splitDelimitedRow(first, delimiter).map((c) => c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));

  const hasHeader = headerCells.some((c) =>
    /cedula|documento|cc|identificacion|puesto|mesa|resolucion|rol|cargo/.test(c)
  );

  const findCol = (pattern) => headerCells.findIndex((c) => pattern.test(c));
  const ccIdx = hasHeader ? findCol(/^(cc|cedula|documento|identificacion|num_doc)$|cedula|documento/) : 0;
  const puestoIdx = hasHeader ? findCol(/puesto|recinto|lugar/) : 1;
  const mesaIdx = hasHeader ? findCol(/mesa/) : 2;
  const rolIdx = hasHeader ? findCol(/rol|cargo|funcion/) : 3;
  const resIdx = hasHeader ? findCol(/resolucion|acta/) : 4;

  const startIndex = hasHeader ? 1 : 0;
  const records = [];
  let detectedResolution = fallbackResolutionNumber;

  for (let i = startIndex; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.includes(delimiter)) {
      const cells = splitDelimitedRow(line, delimiter);
      const ccRaw = ccIdx >= 0 ? cells[ccIdx] : cells[0];
      const cc = normalizeCedulaDigits(ccRaw);
      if (cc.length < 5 || cc.length > 15) continue;
      const resVal = resIdx >= 0 && cells[resIdx] ? cells[resIdx] : detectedResolution;
      if (resIdx >= 0 && cells[resIdx]) detectedResolution = cells[resIdx];
      records.push({
        cc,
        puesto: (puestoIdx >= 0 && cells[puestoIdx]) ? cells[puestoIdx] : '',
        mesa: (mesaIdx >= 0 && cells[mesaIdx]) ? cells[mesaIdx] : '',
        rol: (rolIdx >= 0 && cells[rolIdx]) ? cells[rolIdx] : '',
        resolucion: resVal,
      });
    } else {
      const matches = line.match(/\b\d{6,12}\b/g) || [];
      for (const m of matches) {
        const cc = normalizeCedulaDigits(m);
        if (cc.length >= 6) {
          records.push({
            cc,
            puesto: '',
            mesa: '',
            rol: '',
            resolucion: detectedResolution,
          });
        }
      }
    }
  }

  if (records.length === 0) {
    return {
      status: 'invalid_format',
      resolutionNumber: detectedResolution,
      records: [],
      summary: 'No se detectaron números de cédula válidos en el archivo cargado.',
      next_actions: ['Verifique que el archivo CSV/TXT incluya la columna CEDULA con números de 6 a 12 dígitos.'],
    };
  }

  return {
    status: 'ok',
    resolutionNumber: detectedResolution,
    records,
    summary: `Se extrajeron ${records.length} cédulas verificables de ${fileName || 'la resolución'}.`,
    next_actions: ['Ejecutar confrontación determinística contra los jurados postulados.'],
  };
}

/**
 * Deterministically confronts campaign jurors against parsed Registraduría resolution records.
 * Only jurors whose normalized cédula exists in `parsedResolution.records` are updated.
 */
export function confrontJurorsWithResolution(jurors, parsedResolution) {
  const list = Array.isArray(jurors) ? jurors : [];
  const records = Array.isArray(parsedResolution?.records) ? parsedResolution.records : [];
  if (list.length === 0) {
    return {
      status: 'error',
      matchedCount: 0,
      unmatchedRecordsCount: records.length,
      changes: [],
      updatedJurors: [],
      summary: 'No hay jurados postulados en la campaña para confrontar.',
      next_actions: ['Registre o importe al menos un jurado postulado antes de ejecutar la confrontación.'],
    };
  }
  if (records.length === 0) {
    return {
      status: parsedResolution?.status || 'no_matches',
      matchedCount: 0,
      unmatchedRecordsCount: 0,
      changes: [],
      updatedJurors: list,
      summary: parsedResolution?.summary || 'La resolución no contiene registros con cédula para confrontar.',
      next_actions: parsedResolution?.next_actions || ['Cargue un archivo CSV/TXT con cédulas válidas.'],
    };
  }

  const byCc = new Map();
  for (const rec of records) {
    const key = normalizeCedulaDigits(rec.cc);
    if (key && !byCc.has(key)) byCc.set(key, rec);
  }

  const changes = [];
  const updatedJurors = list.map((juror) => {
    const key = normalizeCedulaDigits(juror.cc);
    const match = byCc.get(key);
    if (!match) return juror;

    const updated = {
      ...juror,
      estadoSorteo: 'Seleccionado en Resolución',
      resolucion: match.resolucion || parsedResolution.resolutionNumber || juror.resolucion,
      puestoDesignado: match.puesto || juror.puestoDesignado || juror.puestoPreferente,
      mesaDesignada: match.mesa || (juror.mesaDesignada && juror.mesaDesignada !== 'Pendiente' ? juror.mesaDesignada : 'Por asignar en acta'),
      rolDesignado: match.rol || juror.rolDesignado || 'Vocal 1',
    };
    changes.push(updated);
    return updated;
  });

  const unmatchedRecordsCount = Math.max(0, byCc.size - changes.length);
  if (changes.length === 0) {
    return {
      status: 'no_matches',
      matchedCount: 0,
      unmatchedRecordsCount,
      changes: [],
      updatedJurors: list,
      summary: `Confrontación completada: 0 coincidencias entre ${list.length} postulados y ${byCc.size} cédulas de la resolución.`,
      next_actions: ['Verifique que los números de cédula coincidan o mantenga los postulados en estado pendiente.'],
    };
  }

  return {
    status: 'ok',
    matchedCount: changes.length,
    unmatchedRecordsCount,
    changes,
    updatedJurors,
    summary: `Confrontación determinística completada: ${changes.length} de ${list.length} jurados coinciden exactamente por cédula con ${parsedResolution.resolutionNumber || 'la resolución'}.`,
    next_actions: ['Revisar puesto y mesa designados y notificar a los jurados seleccionados.'],
  };
}

/**
 * Deterministic DIAN UBL XML invoice parser (no random data, no LLM needed for XML).
 */
export function parseDianXmlInvoice(xmlText, fileName = '') {
  const xml = String(xmlText || '').trim();
  if (!xml || !xml.includes('<')) {
    return {
      status: 'invalid_xml',
      data: null,
      summary: 'El archivo XML está vacío o malformado.',
      next_actions: ['Suba una factura electrónica XML válida en estándar UBL DIAN o una imagen/PDF legible.'],
    };
  }

  const pickTag = (pattern, source = xml) => {
    const match = source.match(pattern);
    return match ? match[1].replace(/<[^>]+>/g, '').trim() : '';
  };

  const supplierBlock =
    xml.match(/<(?:\w+:)?AccountingSupplierParty[\s\S]*?<\/(?:\w+:)?AccountingSupplierParty>/i)?.[0] || xml;

  const factura =
    pickTag(/<(?:\w+:)?ID[^>]*>([A-Za-z0-9\-_.\/]+)<\/(?:\w+:)?ID>/i) ||
    fileName.replace(/\.xml$/i, '');

  const tercero =
    pickTag(/<(?:\w+:)?RegistrationName[^>]*>([^<]+)<\/(?:\w+:)?RegistrationName>/i, supplierBlock) ||
    pickTag(/<(?:\w+:)?Name[^>]*>([^<]+)<\/(?:\w+:)?Name>/i, supplierBlock);

  const nit = pickTag(/<(?:\w+:)?CompanyID[^>]*>([^<]+)<\/(?:\w+:)?CompanyID>/i, supplierBlock);

  const amountRaw =
    pickTag(/<(?:\w+:)?PayableAmount[^>]*>([\d.,]+)<\/(?:\w+:)?PayableAmount>/i) ||
    pickTag(/<(?:\w+:)?TaxInclusiveAmount[^>]*>([\d.,]+)<\/(?:\w+:)?TaxInclusiveAmount>/i) ||
    pickTag(/<(?:\w+:)?LineExtensionAmount[^>]*>([\d.,]+)<\/(?:\w+:)?LineExtensionAmount>/i);

  const normalizedAmount = Number(String(amountRaw || '0').replace(/,/g, '')) || 0;
  const note =
    pickTag(/<(?:\w+:)?Note[^>]*>([^<]+)<\/(?:\w+:)?Note>/i) ||
    pickTag(/<(?:\w+:)?Description[^>]*>([^<]+)<\/(?:\w+:)?Description>/i) ||
    `Soporte factura electrónica ${factura}`;

  if (!factura && !tercero && normalizedAmount <= 0) {
    return {
      status: 'unreadable_xml',
      data: null,
      summary: 'No se pudieron extraer NIT, número de factura ni monto del XML proporcionado.',
      next_actions: ['Verifique que el XML corresponda al UBL de Factura Electrónica DIAN o registre el movimiento manualmente.'],
    };
  }

  return {
    status: 'ok',
    data: normalizeInvoiceOcrPayload({
      tercero: tercero || 'Proveedor por confirmar',
      nit: nit || '',
      factura: factura || 'SIN-NUMERO',
      monto: normalizedAmount,
      rubroCod: '201',
      concepto: note,
    }),
    summary: `Factura XML DIAN "${factura}" leída de forma determinística (${tercero || 'sin razón social'}).`,
    next_actions: ['Verifique el rubro CNE sugerido antes de incorporarla al libro contable.'],
  };
}

export function normalizeInvoiceOcrPayload(parsed) {
  const rubroCod = CNE_RUBRO_MAP[String(parsed?.rubroCod || '')] ? String(parsed.rubroCod) : '201';
  const rubro = CNE_RUBRO_MAP[rubroCod];
  return {
    tercero: typeof parsed?.tercero === 'string' && parsed.tercero.trim() ? parsed.tercero.trim() : 'Proveedor por confirmar',
    nit: typeof parsed?.nit === 'string' ? parsed.nit.trim() : '',
    factura: typeof parsed?.factura === 'string' ? parsed.factura.trim() : '',
    monto: Math.max(0, Math.round(Number(parsed?.monto) || 0)),
    rubroCod,
    rubroNom: rubro.nombre,
    centro: typeof parsed?.centro === 'string' && parsed.centro.trim() ? parsed.centro.trim() : rubro.centro,
    concepto: typeof parsed?.concepto === 'string' && parsed.concepto.trim()
      ? parsed.concepto.trim()
      : `Comprobante ${parsed?.factura || 'CNE'}`.trim(),
  };
}

export function computeCanonicalCneLedgerPayload({
  campaignId = '',
  items = [],
  budgetLimit = 0,
  candidateName = '',
  accountantName = '',
  treasurerName = '',
}) {
  const sortedItems = [...(Array.isArray(items) ? items : [])]
    .map((item) => ({
      id: String(item?.id || ''),
      codigoRubro: String(item?.codigoRubro || ''),
      tipo: String(item?.tipo || ''),
      montoAsignado: Number(item?.montoAsignado) || 0,
      montoEjecutado: Number(item?.montoEjecutado) || 0,
      facturaNumero: String(item?.facturaNumero || ''),
      estado: String(item?.estado || ''),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  return JSON.stringify({
    campaignId: String(campaignId || ''),
    budgetLimit: Number(budgetLimit) || 0,
    candidateName: String(candidateName || '').trim(),
    accountantName: String(accountantName || '').trim(),
    treasurerName: String(treasurerName || '').trim(),
    itemCount: sortedItems.length,
    totalIngresos: sortedItems
      .filter((i) => i.tipo === 'Ingreso')
      .reduce((sum, i) => sum + i.montoEjecutado, 0),
    totalGastos: sortedItems
      .filter((i) => i.tipo === 'Gasto')
      .reduce((sum, i) => sum + i.montoEjecutado, 0),
    items: sortedItems,
  });
}

export async function sha256Hex(inputText) {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) {
    throw new Error('Web Crypto SHA-256 no está disponible en este entorno.');
  }
  const bytes = new TextEncoder().encode(String(inputText || ''));
  const digest = await cryptoObj.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function safeProgressPct(completed, target) {
  const c = Number(completed) || 0;
  const t = Number(target) || 0;
  if (t <= 0 || c <= 0) return 0;
  return Math.min(100, Math.round((c / t) * 100));
}

export function computeCochranSampleSize(universe, confidence, marginPercent) {
  const N = Number(universe);
  const conf = Number(confidence);
  const margin = Number(marginPercent);
  if (!Number.isFinite(N) || !Number.isFinite(conf) || !Number.isFinite(margin)) return null;
  if (N <= 0 || margin <= 0 || margin >= 100) return null;
  const Z = conf >= 99 ? 2.576 : conf <= 90 ? 1.645 : 1.96;
  const p = 0.5;
  const e = margin / 100;
  const n0 = (Z * Z * p * (1 - p)) / (e * e);
  const n = n0 / (1 + (n0 - 1) / N);
  return Number.isFinite(n) ? Math.max(1, Math.round(n)) : null;
}

/**
 * Aggregates real survey responses into consent/GPS metrics and primary-question tallies.
 */
export function aggregateSurveyResponsesSummary(responses = []) {
  const rows = Array.isArray(responses) ? responses : [];
  const totalResponses = rows.length;
  const consentedCount = rows.filter((r) => Boolean(r?.consent_confirmed)).length;
  const geolocatedCount = rows.filter(
    (r) => Number(r?.latitude) !== 0 && Number(r?.longitude) !== 0 && Number.isFinite(Number(r?.latitude))
  ).length;

  const counts = new Map();
  for (const row of rows) {
    const answers = row?.answers && typeof row.answers === 'object' ? row.answers : {};
    const firstKey = Object.keys(answers)[0];
    if (!firstKey) continue;
    const rawVal = answers[firstKey];
    const label = typeof rawVal === 'string' ? rawVal.trim() : String(rawVal ?? '').trim();
    if (!label) continue;
    counts.set(label, (counts.get(label) || 0) + 1);
  }

  const totalAnswers = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  const breakdown = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([label, count]) => ({
      label,
      count,
      pct: totalAnswers > 0 ? Number(((count / totalAnswers) * 100).toFixed(1)) : 0,
    }));

  return {
    totalResponses,
    consentedCount,
    geolocatedCount,
    breakdown,
  };
}

export function buildSurveyQuestionsPrompt({ title = '', studyType = '', methodology = '', location = '', objective = '', campaignContext = '' } = {}) {
  return [
    'Eres consultor estadístico electoral en Colombia (normativa CNE / Ley 1475).',
    'Diseña entre 4 y 6 preguntas metodológicamente neutrales (sin sesgos inductivos) para una encuesta electoral.',
    `Contexto de campaña: ${campaignContext || 'Campaña territorial Colombia'}`,
    `Título del estudio: ${title || 'Sondeo electoral'}`,
    `Tipo de investigación: ${studyType || 'Intención de Voto'}`,
    `Metodología: ${methodology || 'Presencial (CAPI)'}`,
    `Cobertura territorial: ${location || 'Municipio de campaña'}`,
    `Objetivo específico del cliente: ${objective || 'Medir prioridades ciudadanas e intención de voto neutral'}`,
    'Devuelve EXCLUSIVAMENTE un objeto JSON válido con la forma:',
    '{"questions":[{"text":"...","type":"multiple_choice|likert|candidate_matrix|open|demographic","options":["..."],"required":true}]}',
  ].join('\n');
}

export function buildInvoiceOcrPrompt(fileName = '') {
  return [
    'Eres auditor contable electoral del sistema Cuentas Claras CNE Colombia.',
    `Extrae únicamente los datos realmente visibles en este comprobante/factura (${fileName || 'documento'}).`,
    'NO inventes NIT, número de factura ni montos si no aparecen claramente.',
    'Clasifica el rubro CNE usando solo uno de estos códigos: 101, 102, 103, 104, 201, 202, 203, 204, 205, 206.',
    'Devuelve EXCLUSIVAMENTE un objeto JSON válido con la forma:',
    '{"tercero":"string","nit":"string","factura":"string","monto":number,"rubroCod":"string","concepto":"string"}',
  ].join('\n');
}

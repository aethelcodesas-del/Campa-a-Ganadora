/**
 * Shared pure contract & validation helpers for Strategic AI endpoints
 * across Express (server.ts) and Cloudflare Pages Functions.
 */

export const STRATEGIC_AI_MODEL = 'gemini-2.5-flash';

export const CV_STORAGE_BUCKETS = [
  'campaign-documents',
  'candidate-cvs',
  'documents',
];

/**
 * Encodes each path segment individually while preserving `/` delimiters.
 */
export function encodeStoragePath(storagePath) {
  return String(storagePath || '')
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

/**
 * Verifies that an authenticated user profile is authorized for the target campaign.
 */
export function isCampaignAuthorized(profile, campaign) {
  if (!profile || !campaign) return false;
  const sameCampaign =
    Boolean(profile.campaign_id) &&
    String(profile.campaign_id) === String(campaign.id || '');
  const sameClient =
    Boolean(profile.client_id) &&
    String(profile.client_id) === String(campaign.client_id || '');
  return sameCampaign || sameClient;
}

/**
 * Parses model output strictly as a JSON object, stripping optional markdown fences.
 * Throws an explicit Error if the output is empty or invalid JSON.
 */
export function parseStrictJsonResponse(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error('La respuesta del modelo IA estuvo vacía (JSON inválido).');
  }
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    throw new Error(
      `La respuesta del modelo IA no devolvió JSON válido: ${err?.message || 'Error de parseo'}`
    );
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('La respuesta JSON del modelo IA no tiene la estructura de objeto esperada.');
  }
  return parsed;
}

function sanitizeStringList(value, maxItems = 12) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxItems);
}

/**
 * Normalizes SWOT output without fabricating entries when evidence is absent.
 */
export function normalizeSwotPayload(parsed) {
  return {
    strengths: sanitizeStringList(parsed?.strengths, 6),
    weaknesses: sanitizeStringList(parsed?.weaknesses, 6),
    opportunities: sanitizeStringList(parsed?.opportunities, 6),
    threats: sanitizeStringList(parsed?.threats, 6),
  };
}

/**
 * Normalizes generated communication content into a strict string/array envelope.
 */
export function normalizeContentPayload(parsed) {
  return {
    hook: typeof parsed?.hook === 'string' ? parsed.hook.trim() : '',
    caption: typeof parsed?.caption === 'string' ? parsed.caption.trim() : '',
    videoScript: typeof parsed?.videoScript === 'string' ? parsed.videoScript.trim() : '',
    hashtags: sanitizeStringList(parsed?.hashtags, 15),
    callToAction: typeof parsed?.callToAction === 'string' ? parsed.callToAction.trim() : '',
  };
}

/**
 * Normalizes extracted CV fields while keeping official background checks blank.
 */
export function normalizeCvAnalysisPayload(parsed) {
  const decl = parsed?.financialDeclaration && typeof parsed.financialDeclaration === 'object'
    ? parsed.financialDeclaration
    : {};
  return {
    academicDegrees: Array.isArray(parsed?.academicDegrees) ? parsed.academicDegrees : [],
    experienceItems: Array.isArray(parsed?.experienceItems) ? parsed.experienceItems : [],
    financialDeclaration: {
      totalAssets: Number(decl.totalAssets) || 0,
      totalLiabilities: Number(decl.totalLiabilities) || 0,
      netWorth: Number(decl.netWorth) || 0,
      taxReturnYear: typeof decl.taxReturnYear === 'string' ? decl.taxReturnYear : '',
      declarationStatus: typeof decl.declarationStatus === 'string' ? decl.declarationStatus : '',
    },
    backgroundChecks: {
      procuraduria: '',
      contraloria: '',
      fiscalia: '',
      cneStatus: '',
      verifiedDate: '',
    },
  };
}

function compactValueForBudget(value, maxStringLen, maxArrayItems) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.length > maxStringLen ? `${value.slice(0, Math.max(0, maxStringLen - 1))}…` : value;
  }
  if (Array.isArray(value)) {
    return value
      .slice(0, maxArrayItems)
      .map((item) => compactValueForBudget(item, maxStringLen, maxArrayItems));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = compactValueForBudget(v, maxStringLen, maxArrayItems);
    }
    return out;
  }
  return value;
}

/**
 * Serializes evidence into valid JSON within maxChars without mid-string slicing.
 */
export function buildBoundedEvidenceJson(evidence, maxChars = 50000) {
  const initial = JSON.stringify(evidence ?? {});
  if (initial.length <= maxChars) return initial;

  const budgets = [
    [2000, 30],
    [800, 15],
    [300, 8],
    [120, 4],
    [40, 2],
  ];
  for (const [maxStr, maxArr] of budgets) {
    const candidate = JSON.stringify(compactValueForBudget(evidence ?? {}, maxStr, maxArr));
    if (candidate.length <= maxChars) return candidate;
  }

  return JSON.stringify({ truncated: true });
}

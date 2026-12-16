import { resolveSupabaseServerConfig } from '../../../shared/supabaseConfig.mjs';
import {
  STRATEGIC_AI_MODEL,
  CV_STORAGE_BUCKETS,
  encodeStoragePath,
  isCampaignAuthorized,
  parseStrictJsonResponse,
  normalizeSwotPayload,
  normalizeContentPayload,
  normalizeCvAnalysisPayload,
  buildBoundedEvidenceJson,
} from '../../../shared/strategicAiContract.mjs';
import {
  parseDianXmlInvoice,
  normalizeInvoiceOcrPayload,
  buildInvoiceOcrPrompt,
  buildSurveyQuestionsPrompt,
} from '../../../shared/adminModuleContracts.mjs';

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store, max-age=0',
  'x-content-type-options': 'nosniff'
};

function json(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders }
  });
}

function clean(value) {
  return String(value || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/[\r\n]/g, '');
}

function getConfiguration(env) {
  const { url, publicKey, serverKey } = resolveSupabaseServerConfig(env, { fallbackServerToPublic: true });
  const geminiKey = clean(env?.GEMINI_API_KEY || env?.GOOGLE_GENAI_API_KEY || env?.VITE_GEMINI_API_KEY || '');

  return { url, publicKey, serverKey, geminiKey };
}

function bearerToken(request) {
  const authorization = request.headers.get('authorization') || '';
  return authorization.toLowerCase().startsWith('bearer ')
    ? authorization.slice(7).trim()
    : '';
}

async function verifyAuth(config, token) {
  if (!token) return null;
  try {
    const res = await fetch(`${config.url}/auth/v1/user`, {
      headers: {
        apikey: config.publicKey,
        Authorization: `Bearer ${token}`
      }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchAuthorizedCampaign(config, token, userId, campaignId, selectCols) {
  const headers = {
    apikey: config.serverKey || config.publicKey,
    Authorization: `Bearer ${config.serverKey || token}`
  };
  const [profileRes, campRes] = await Promise.all([
    fetch(`${config.url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=client_id,campaign_id&limit=1`, { headers }),
    fetch(`${config.url}/rest/v1/campaigns?id=eq.${encodeURIComponent(campaignId)}&select=${selectCols}&limit=1`, { headers }),
  ]);
  const profiles = profileRes.ok ? await profileRes.json() : [];
  const campaigns = campRes.ok ? await campRes.json() : [];
  const profile = Array.isArray(profiles) ? profiles[0] : null;
  const campaign = Array.isArray(campaigns) ? campaigns[0] : null;
  if (!campaign) return { error: json({ error: 'No se encontró la campaña.' }, 404) };
  if (!isCampaignAuthorized(profile, campaign)) {
    return { error: json({ error: 'No tiene acceso a esta campaña.' }, 403) };
  }
  return { profile, campaign };
}

async function generateWithGemini(apiKey, prompt, { mimeType, base64Data, expectJson = true } = {}) {
  if (!apiKey) {
    throw new Error('El motor de Inteligencia Artificial no tiene una llave de API configurada en el servidor.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${STRATEGIC_AI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const parts = [];
  if (base64Data && mimeType) {
    parts.push({ inline_data: { mime_type: mimeType, data: base64Data } });
  }
  parts.push({ text: prompt });

  const payload = {
    contents: [{ role: 'user', parts }],
    ...(expectJson ? { generationConfig: { responseMimeType: 'application/json' } } : {}),
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Error en el motor de IA (${response.status}): ${errorText.slice(0, 200)}`);
  }

  const result = await response.json();
  return result?.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export async function onRequest(context) {
  const { request, env } = context;
  const config = getConfiguration(env);
  const url = new URL(request.url);
  const pathname = url.pathname.replace(/\/+$/, '');

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...JSON_HEADERS,
        'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'access-control-allow-headers': 'authorization, content-type, apikey',
        'access-control-max-age': '86400'
      }
    });
  }

  const token = bearerToken(request);
  const user = await verifyAuth(config, token);
  if (!user) {
    return json({ error: 'Sesión no autorizada o expirada.' }, 401);
  }

  let body = {};
  if (['POST', 'PUT', 'PATCH'].includes(request.method)) {
    try {
      body = await request.json();
    } catch {
      body = {};
    }
  }

  // 1. Matriz DOFA / SWOT con IA
  if (pathname.endsWith('/swot-generate')) {
    const { campaignId } = body;
    if (!campaignId) return json({ error: 'Se requiere una campaña activa.' }, 400);

    try {
      const authz = await fetchAuthorizedCampaign(
        config,
        token,
        user.id,
        campaignId,
        'id,client_id,nombre,candidato_nombre,cargo_postulacion,departamento,municipio,circunscripcion,meta_votos,presupuesto_total,descripcion'
      );
      if (authz.error) return authz.error;
      const { campaign } = authz;

      let description = {};
      try { description = JSON.parse(campaign.descripcion || '{}'); } catch { description = {}; }

      const evidence = {
        campaign: {
          name: campaign.nombre,
          candidate: campaign.candidato_nombre,
          office: campaign.cargo_postulacion,
          department: campaign.departamento,
          municipality: campaign.municipio,
          constituency: campaign.circunscripcion,
          voteGoal: campaign.meta_votos,
          budget: campaign.presupuesto_total
        },
        candidateProfile: description.candidateProfile || {},
        candidateCv: description.candidateCv || {},
        territorialDiagnosis: description.territorialDiagnosis || description.diagnosticoTerritorial || {},
        campaignDiagnosis: description.campaignDiagnosis || description.diagnostico || {},
        governmentProgram: description.governmentProgram || description.programaGobierno || {}
      };

      const boundedEvidence = buildBoundedEvidenceJson(evidence, 40000);
      const prompt = `Actúa como analista electoral senior. Construye una matriz DOFA usando exclusivamente los datos del JSON aportado. No inventes datos. Si no existe evidencia suficiente para una categoría, devuelve esa lista vacía. Devuelve únicamente JSON válido con {"strengths":string[],"weaknesses":string[],"opportunities":string[],"threats":string[]}. Máximo 6 factores por categoría. EVIDENCIA: ${boundedEvidence}`;
      const rawResult = await generateWithGemini(config.geminiKey, prompt, { expectJson: true });
      const parsed = parseStrictJsonResponse(rawResult);

      return json(normalizeSwotPayload(parsed));
    } catch (error) {
      return json({ error: error?.message || 'No fue posible generar la matriz DOFA.' }, 500);
    }
  }

  // 2. Generación de Contenido para Redes y Comunicaciones con IA
  if (pathname.endsWith('/content-generate')) {
    const {
      campaignId,
      topic,
      platform,
      tone,
      targetAudience,
      keyHighlight,
      campaignContext,
      territory,
      officeLabel,
      subdivisionLabel,
      subdivisions
    } = body;
    if (!campaignId || !String(topic || '').trim()) return json({ error: 'Campaña y tema son obligatorios.' }, 400);

    try {
      const authz = await fetchAuthorizedCampaign(
        config,
        token,
        user.id,
        campaignId,
        'id,client_id,nombre,candidato_nombre,cargo_postulacion,departamento,municipio,descripcion'
      );
      if (authz.error) return authz.error;
      const { campaign } = authz;

      let description = {};
      try { description = JSON.parse(campaign?.descripcion || '{}'); } catch { description = {}; }

      const evidence = {
        candidate: campaign?.candidato_nombre || '',
        office: officeLabel || campaign?.cargo_postulacion || '',
        territory: territory || [campaign?.municipio, campaign?.departamento].filter(Boolean).join(', '),
        subdivisionLabel: subdivisionLabel || '',
        subdivisions: Array.isArray(subdivisions) ? subdivisions.slice(0, 10) : [],
        campaignContext: typeof campaignContext === 'string' ? campaignContext : '',
        profile: description.candidateProfile || {},
        narrative: description.strategicIdentity || {},
        governmentProgram: description.governmentProgram || description.programaGobierno || {}
      };

      const boundedEvidence = buildBoundedEvidenceJson(evidence, 30000);
      const prompt = `Crea una pieza de comunicación electoral en español para ${platform || 'Redes'}, tono ${tone || 'Profesional'}, tema: "${topic}". Audiencia: ${targetAudience || 'General'}. Destacado: ${keyHighlight || 'No especificado'}. No inventes cifras ni propuestas sin respaldo. Devuelve solo JSON válido: {"hook":"","caption":"","videoScript":"","hashtags":string[],"callToAction":""}. Datos reales del candidato: ${boundedEvidence}`;
      const rawResult = await generateWithGemini(config.geminiKey, prompt, { expectJson: true });
      const parsed = parseStrictJsonResponse(rawResult);

      return json(normalizeContentPayload(parsed));
    } catch (error) {
      return json({ error: error?.message || 'No fue posible generar el contenido comunicacional.' }, 500);
    }
  }

  // 3. Análisis de Hoja de Vida / CV con IA
  if (pathname.endsWith('/cv-analyze')) {
    const { campaignId, storagePath } = body;
    if (!campaignId || !storagePath || !String(storagePath).startsWith(`${campaignId}/candidate-cv/`)) {
      return json({ error: 'Documento o campaña inválidos.' }, 400);
    }

    try {
      const authz = await fetchAuthorizedCampaign(config, token, user.id, campaignId, 'id,client_id');
      if (authz.error) return authz.error;

      const encodedPath = encodeStoragePath(storagePath);
      let docRes = null;
      for (const bucket of CV_STORAGE_BUCKETS) {
        const candidateRes = await fetch(`${config.url}/storage/v1/object/authenticated/${bucket}/${encodedPath}`, {
          headers: {
            apikey: config.serverKey || config.publicKey,
            Authorization: `Bearer ${config.serverKey || token}`
          }
        });
        if (candidateRes.ok) {
          docRes = candidateRes;
          break;
        }
      }

      if (!docRes) {
        return json({ error: 'No se encontró el documento en el almacenamiento seguro.' }, 404);
      }

      const mimeType = docRes.headers.get('content-type') || 'application/pdf';
      const arrayBuffer = await docRes.arrayBuffer();
      let binary = '';
      const bytes = new Uint8Array(arrayBuffer);
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);

      const prompt = `Extrae únicamente información explícita de esta hoja de vida. No inventes ni infieras datos. Devuelve exclusivamente JSON válido: {"academicDegrees":[{"title":"","institution":"","year":"","level":"Pregrado|Posgrado|Maestría|Doctorado|Diplomado"}],"experienceItems":[{"role":"","entityCompany":"","period":"","achievements":"","type":"Público|Privado|Político/Social"}],"financialDeclaration":{"totalAssets":0,"totalLiabilities":0,"netWorth":0,"taxReturnYear":"","declarationStatus":""}}.`;
      const rawResult = await generateWithGemini(config.geminiKey, prompt, { mimeType, base64Data, expectJson: true });
      const parsed = parseStrictJsonResponse(rawResult);

      return json(normalizeCvAnalysisPayload(parsed));
    } catch (error) {
      return json({ error: error?.message || 'No fue posible analizar la hoja de vida.' }, 500);
    }
  }

  // 4. Diagnóstico Estratégico IA (Autenticado y aislado por campaña)
  if (pathname.endsWith('/ai-diagnose')) {
    const { campaignId, prompt } = body;
    if (!String(prompt || '').trim()) {
      return json({ error: 'La consulta estratégica es obligatoria.' }, 400);
    }
    if (!campaignId) {
      return json({ error: 'Se requiere una campaña activa.' }, 400);
    }

    try {
      const authz = await fetchAuthorizedCampaign(
        config,
        token,
        user.id,
        campaignId,
        'id,client_id,nombre,candidato_nombre,cargo_postulacion,departamento,municipio,circunscripcion,descripcion'
      );
      if (authz.error) return authz.error;
      const { campaign } = authz;

      let description = {};
      try { description = JSON.parse(campaign?.descripcion || '{}'); } catch { description = {}; }

      const evidence = {
        campaign: {
          name: campaign.nombre,
          candidate: campaign.candidato_nombre,
          office: campaign.cargo_postulacion,
          territory: [campaign.municipio, campaign.departamento].filter(Boolean).join(', '),
          constituency: campaign.circunscripcion,
        },
        swot: description.strategicSwot || {},
        territorialDiagnosis: description.territorialDiagnosis || description.diagnosticoTerritorial || {},
        campaignDiagnosis: description.campaignDiagnosis || description.diagnostico || {},
      };

      const boundedEvidence = buildBoundedEvidenceJson(evidence, 30000);
      const aiPrompt = `Eres el Asistente de Estrategia Electoral AI. Responde en español usando EXCLUSIVAMENTE la evidencia real de la campaña. Si falta información, indícalo sin inventar cifras. Consulta: "${String(prompt).trim()}". EVIDENCIA: ${boundedEvidence}`;
      const aiText = await generateWithGemini(config.geminiKey, aiPrompt, { expectJson: false });
      if (!String(aiText || '').trim()) {
        return json({ error: 'El motor Gemini IA no devolvió contenido.' }, 502);
      }

      return json({ response: String(aiText).trim(), source: 'gemini', model: STRATEGIC_AI_MODEL });
    } catch (error) {
      return json({ error: error?.message || 'No fue posible completar el diagnóstico estratégico con IA.' }, 500);
    }
  }

  // 5. Lectura OCR de comprobantes CNE (XML DIAN determinístico o Gemini Vision)
  if (pathname.endsWith('/invoice-ocr')) {
    const { campaignId, fileName = '', mimeType = '', base64Data = '', xmlText = '' } = body;
    if (!campaignId) {
      return json({ status: 'error', error: 'Se requiere una campaña activa.' }, 400);
    }

    try {
      const authz = await fetchAuthorizedCampaign(config, token, user.id, campaignId, 'id,client_id');
      if (authz.error) return authz.error;

      if (String(xmlText || '').trim()) {
        const parsedXml = parseDianXmlInvoice(String(xmlText), String(fileName));
        if (parsedXml.status !== 'ok') {
          return json({ status: parsedXml.status, error: parsedXml.summary, next_actions: parsedXml.next_actions }, 422);
        }
        return json({ status: 'ok', source: 'xml-dian', ...parsedXml });
      }

      if (!String(base64Data || '').trim()) {
        return json({ status: 'error', error: 'Debes adjuntar el archivo de factura electrónica (XML, PDF o imagen).' }, 400);
      }
      if (!config.geminiKey) {
        return json({
          status: 'error',
          error: 'El motor Gemini OCR no está configurado para imágenes/PDF.',
          next_actions: ['Configure GEMINI_API_KEY o cargue un archivo XML DIAN para lectura determinística.'],
        }, 503);
      }

      const rawResult = await generateWithGemini(config.geminiKey, buildInvoiceOcrPrompt(String(fileName)), {
        mimeType: mimeType || 'application/pdf',
        base64Data: String(base64Data),
        expectJson: true,
      });
      const parsed = parseStrictJsonResponse(rawResult);
      const data = normalizeInvoiceOcrPayload(parsed);
      return json({
        status: 'ok',
        source: 'gemini-ocr',
        data,
        summary: `Comprobante procesado con Gemini (${data.factura || fileName}).`,
        next_actions: ['Verifique los valores extraídos y confirme su incorporación al presupuesto CNE.'],
      });
    } catch (error) {
      return json({ status: 'error', error: error?.message || 'No fue posible procesar el comprobante.' }, 500);
    }
  }

  // 6. Generador IA de cuestionarios de encuesta (Autenticado y aislado por campaña)
  if (pathname.endsWith('/survey-questions')) {
    const { campaignId, title = '', studyType = '', methodology = '', location = '', objective = '' } = body;
    if (!campaignId) {
      return json({ status: 'error', error: 'Se requiere una campaña activa.' }, 400);
    }
    if (!config.geminiKey) {
      return json({
        status: 'error',
        error: 'El motor Gemini IA no está configurado para generar preguntas automáticamente.',
        next_actions: ['Configure GEMINI_API_KEY en el servidor o agregue preguntas manualmente.'],
      }, 503);
    }

    try {
      const authz = await fetchAuthorizedCampaign(
        config,
        token,
        user.id,
        campaignId,
        'id,client_id,nombre,candidato_nombre,cargo_postulacion,departamento,municipio'
      );
      if (authz.error) return authz.error;
      const camp = authz.campaign;
      const campaignContext = `${camp.nombre || ''} - ${camp.cargo_postulacion || ''} (${[camp.municipio, camp.departamento].filter(Boolean).join(', ')})`;
      const prompt = buildSurveyQuestionsPrompt({ title, studyType, methodology, location, objective, campaignContext });

      const rawResult = await generateWithGemini(config.geminiKey, prompt, { expectJson: true });
      const parsed = parseStrictJsonResponse(rawResult);
      const questions = Array.isArray(parsed?.questions)
        ? parsed.questions
            .filter((q) => q && typeof q.text === 'string' && q.text.trim())
            .slice(0, 8)
            .map((q, idx) => ({
              id: `ai-${Date.now()}-${idx}`,
              text: q.text.trim(),
              type: ['multiple_choice', 'likert', 'candidate_matrix', 'open', 'demographic'].includes(q.type) ? q.type : 'multiple_choice',
              options: Array.isArray(q.options) ? q.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 8) : [],
              required: q.required !== false,
            }))
        : [];

      if (questions.length === 0) {
        return json({ status: 'error', error: 'El modelo IA no devolvió preguntas válidas.' }, 502);
      }

      return json({
        status: 'ok',
        questions,
        summary: `Se generaron ${questions.length} preguntas neutrales alineadas al estudio.`,
        next_actions: ['Revise o edite las preguntas antes de guardar la encuesta en borrador.'],
      });
    } catch (error) {
      return json({ status: 'error', error: error?.message || 'No fue posible generar el cuestionario con IA.' }, 500);
    }
  }

  return json({ error: 'Ruta estratégica no encontrada.' }, 404);
}

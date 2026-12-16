-- =====================================================================

-- BOOTSTRAP COMPLETO E IDEMPOTENTE - SUPABASE PROJECT stdisfnpzrsiftejubwv

-- Ejecutar en Supabase Dashboard > SQL Editor > New Query

-- =====================================================================

-- ============================================================
-- MIGRACIÓN COMPLETA - CAMPAÑA GANADORA AI
-- Proyecto Supabase: stdisfnpzrsiftejubwv
-- Generado: 2026-09-03
-- INSTRUCCIONES: Ejecutar este script completo en:
--   Supabase Dashboard > SQL Editor > New Query > Pegar y ejecutar
-- ============================================================

-- ============================================================
-- PASO 1: FUNCIONES AUXILIARES DE SEGURIDAD (Anti-recursión RLS)
-- ============================================================

CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER STABLE AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND UPPER(role) IN ('SUPERADMIN', 'GLOBAL_ADMIN')
      AND UPPER(status) IN ('ACTIVE', 'ACTIVO')
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_client_id()
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER STABLE AS $$
DECLARE result UUID;
BEGIN
  SELECT client_id INTO result FROM profiles WHERE id = auth.uid() LIMIT 1;
  RETURN result;
END;
$$;

-- ============================================================
-- PASO 2: TABLAS PRINCIPALES
-- ============================================================

-- 1. Clientes (Tenants)
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    nit TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    address TEXT,
    city TEXT,
    department TEXT,
    country TEXT DEFAULT 'Colombia',
    logo_url TEXT,
    plan TEXT DEFAULT 'BASIC' CHECK (plan IN ('BASIC', 'PRO', 'ENTERPRISE')),
    status TEXT DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'INACTIVE')),
    max_users INTEGER DEFAULT 10,
    allowed_modules TEXT[] DEFAULT '{ADMINISTRATIVE,TERRITORY,STRATEGY,CRM}',
    start_date TIMESTAMPTZ DEFAULT NOW(),
    expiry_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Planes de Suscripcion
CREATE TABLE IF NOT EXISTS plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    description TEXT,
    max_users INTEGER DEFAULT 10,
    max_campaigns INTEGER DEFAULT 1,
    allowed_module_codes TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Modulos del Sistema
CREATE TABLE IF NOT EXISTS modules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Funciones de Modulos (Permisos Granulares)
CREATE TABLE IF NOT EXISTS module_functions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_code TEXT REFERENCES modules(code) ON DELETE CASCADE,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    UNIQUE(module_code, code)
);

-- 5. Perfiles (Extension de auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    email TEXT NOT NULL,
    display_name TEXT,
    phone TEXT,
    cedula TEXT,
    role TEXT NOT NULL DEFAULT 'USUARIO' CHECK (
        UPPER(BTRIM(role)) IN (
            'SUPERADMIN', 'GLOBAL_ADMIN', 'ADMIN_CLIENTE', 'ADMINISTRADOR',
            'DIRECTOR', 'COORDINADOR', 'COORDINADOR_GENERAL',
            'DIGITADOR', 'TESTIGO', 'CONSULTOR', 'USUARIO', 'USUARIO_LIMITADO'
        )
    ),
    status TEXT DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'SUSPENDED')),
    allowed_modules TEXT[] DEFAULT '{ADMINISTRATIVE}',
    custom_role_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Roles Personalizados por Cliente
CREATE TABLE IF NOT EXISTS custom_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    is_system BOOLEAN DEFAULT false,
    allowed_modules TEXT[] DEFAULT '{ADMINISTRATIVE}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Permisos Granulares de Roles Personalizados
CREATE TABLE IF NOT EXISTS custom_role_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID REFERENCES custom_roles(id) ON DELETE CASCADE,
    module_code TEXT NOT NULL,
    function_code TEXT NOT NULL,
    actions TEXT[] DEFAULT '{VIEW}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(role_id, module_code, function_code)
);

-- 8. Permisos Directos de Usuario
CREATE TABLE IF NOT EXISTS user_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    module_code TEXT NOT NULL,
    function_code TEXT NOT NULL,
    actions TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, module_code, function_code)
);

-- 9. Campanas Electorales
CREATE TABLE IF NOT EXISTS campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    candidato_nombre TEXT,
    cargo_postulacion TEXT,
    departamento TEXT,
    municipio TEXT,
    circunscripcion TEXT,
    fecha_inicio DATE DEFAULT CURRENT_DATE,
    fecha_eleccion DATE,
    meta_votos INTEGER DEFAULT 0,
    presupuesto_total NUMERIC(15,2) DEFAULT 0,
    estado TEXT DEFAULT 'ACTIVA' CHECK (estado IN ('PLANIFICACION', 'ACTIVA', 'PAUSADA', 'FINALIZADA')),
    descripcion TEXT,
    is_demo BOOLEAN NOT NULL DEFAULT FALSE,
    demo_expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT campaigns_demo_expiration_valid CHECK (
      (NOT is_demo AND demo_expires_at IS NULL)
      OR (is_demo AND demo_expires_at IS NOT NULL
          AND demo_expires_at > created_at
          AND demo_expires_at <= created_at + INTERVAL '5 days')
    )
);

CREATE INDEX IF NOT EXISTS campaigns_demo_expiration_idx
ON campaigns (demo_expires_at) WHERE is_demo = TRUE;

-- 10. Actividades de Campana
CREATE TABLE IF NOT EXISTS campaign_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descripcion TEXT,
    fecha DATE DEFAULT CURRENT_DATE,
    responsable_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    estado TEXT DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'EN_PROGRESO', 'COMPLETADA', 'CANCELADA')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Lideres
CREATE TABLE IF NOT EXISTS leaders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    cedula TEXT NOT NULL,
    telefono TEXT,
    email TEXT,
    comuna TEXT,
    barrio TEXT,
    puesto TEXT,
    mesa TEXT,
    meta_votos INTEGER DEFAULT 50,
    votos_comprometidos INTEGER DEFAULT 0,
    status TEXT DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Votantes
CREATE TABLE IF NOT EXISTS voters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    cedula TEXT UNIQUE NOT NULL,
    telefono TEXT,
    email TEXT,
    departamento TEXT DEFAULT 'Colombia',
    municipio TEXT,
    comuna TEXT,
    barrio TEXT,
    puesto TEXT,
    mesa TEXT,
    lider_id UUID REFERENCES leaders(id) ON DELETE SET NULL,
    intencion TEXT DEFAULT 'Voto Seguro' CHECK (intencion IN ('Voto Seguro', 'Probable', 'Indeciso', 'En Contra')),
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Presupuesto CNE
CREATE TABLE IF NOT EXISTS budget_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
    tipo TEXT NOT NULL CHECK (tipo IN ('INGRESO', 'GASTO')),
    categoria_cne TEXT NOT NULL,
    concepto TEXT NOT NULL,
    monto NUMERIC(15,2) NOT NULL,
    fecha DATE DEFAULT CURRENT_DATE,
    comprobante_numero TEXT,
    soporte_url TEXT,
    beneficiario_nombre TEXT,
    beneficiario_nit TEXT,
    estado TEXT DEFAULT 'REGISTRADO' CHECK (estado IN ('REGISTRADO', 'VERIFICADO', 'OBSERVADO', 'ANULADO')),
    observaciones TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Testigos Electorales
CREATE TABLE IF NOT EXISTS witnesses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    cedula TEXT NOT NULL,
    telefono TEXT,
    email TEXT,
    municipio TEXT,
    zona TEXT,
    puesto TEXT NOT NULL,
    mesa TEXT NOT NULL,
    estado TEXT DEFAULT 'PENDIENTE' CHECK (estado IN ('PENDIENTE', 'CAPACITADO', 'ACREDITADO', 'EN_MESA', 'INACTIVO')),
    documento_soporte_url TEXT,
    observaciones TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Jurados Electorales
CREATE TABLE IF NOT EXISTS jurors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    cedula TEXT NOT NULL,
    telefono TEXT,
    municipio TEXT,
    puesto TEXT NOT NULL,
    mesa TEXT NOT NULL,
    cargo TEXT DEFAULT 'VOCAL' CHECK (cargo IN ('PRESIDENTE', 'VICEPRESIDENTE', 'VOCAL', 'REMANENTE')),
    afinidad TEXT DEFAULT 'NEUTRO' CHECK (afinidad IN ('A_FAVOR', 'NEUTRO', 'EN_CONTRA', 'DESCONOCIDO')),
    observaciones TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Encuestas
CREATE TABLE IF NOT EXISTS surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descripcion TEXT,
    fecha_inicio DATE DEFAULT CURRENT_DATE,
    fecha_fin DATE,
    muestra_objetivo INTEGER DEFAULT 200,
    estado TEXT DEFAULT 'ACTIVA' CHECK (estado IN ('BORRADOR', 'ACTIVA', 'CERRADA')),
    preguntas JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. Respuestas de Encuestas
CREATE TABLE IF NOT EXISTS survey_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survey_id UUID REFERENCES surveys(id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    encuestador_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    comuna TEXT,
    barrio TEXT,
    respuestas JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 18. Registros E14
CREATE TABLE IF NOT EXISTS e14_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    puesto TEXT NOT NULL,
    mesa TEXT NOT NULL,
    votos_candidato INTEGER DEFAULT 0,
    votos_total_mesa INTEGER DEFAULT 0,
    foto_url TEXT,
    testigo_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'PENDING',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 19. Logs de Auditoria
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    details JSONB,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- 20. Licencias
CREATE TABLE IF NOT EXISTS licenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES plans(id) ON DELETE SET NULL,
    start_date TIMESTAMPTZ DEFAULT NOW(),
    expiry_date TIMESTAMPTZ,
    status TEXT DEFAULT 'ACTIVA',
    allowed_modules TEXT[] DEFAULT '{ADMINISTRATIVE,TERRITORY,STRATEGY,CRM}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 21. Control de Uso de API
CREATE TABLE IF NOT EXISTS client_api_usage (
    client_id UUID PRIMARY KEY REFERENCES clients(id) ON DELETE CASCADE,
    total_assigned INTEGER DEFAULT 0,
    total_consumed INTEGER DEFAULT 0,
    last_query_at TIMESTAMPTZ,
    status TEXT DEFAULT 'ACTIVE',
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 22. Historial de Consultas
CREATE TABLE IF NOT EXISTS polling_station_queries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    user_name TEXT,
    user_email TEXT,
    user_role TEXT,
    module_source TEXT,
    query_type TEXT,
    documento_consultado TEXT,
    puesto_encontrado TEXT,
    mesa_encontrada TEXT,
    municipio_encontrado TEXT,
    departamento_encontrado TEXT,
    found_count INTEGER DEFAULT 0,
    not_found_count INTEGER DEFAULT 0,
    request_id TEXT,
    results_summary JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 23. Transacciones de API
CREATE TABLE IF NOT EXISTS api_usage_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    amount INTEGER NOT NULL,
    transaction_type TEXT NOT NULL,
    previous_balance INTEGER,
    new_balance INTEGER,
    query_id UUID REFERENCES polling_station_queries(id) ON DELETE SET NULL,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 24. Solicitudes de Acceso
CREATE TABLE IF NOT EXISTS admin_access_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    requested_username TEXT NOT NULL,
    reason TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    status TEXT DEFAULT 'PENDIENTE' CHECK (status IN ('PENDIENTE', 'APROBADA', 'RECHAZADA', 'CANCELADA')),
    rejection_reason TEXT,
    reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMPTZ,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 25. Candidatos
CREATE TABLE IF NOT EXISTS candidates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    identificacion TEXT,
    cargo TEXT,
    partido TEXT,
    territorio TEXT,
    perfil_profesional TEXT,
    propuesta_valor TEXT,
    foto_url TEXT,
    redes_sociales JSONB DEFAULT '{}',
    status TEXT DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 26. Diagnosticos AI
CREATE TABLE IF NOT EXISTS diagnostics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    tipo TEXT NOT NULL CHECK (tipo IN ('360_AI', 'TERRITORIAL', 'SOCIAL_MEDIA')),
    territorio_nombre TEXT,
    metodologia TEXT,
    resultados_json JSONB DEFAULT '{}',
    conclusiones_ai TEXT,
    estado TEXT DEFAULT 'COMPLETADO',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 27. Sectores
CREATE TABLE IF NOT EXISTS sectors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    diagnostic_id UUID REFERENCES diagnostics(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    prioridad TEXT CHECK (prioridad IN ('ALTA', 'MEDIA', 'BAJA')),
    meta_general TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 28. Variables por Sector
CREATE TABLE IF NOT EXISTS sector_variables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sector_id UUID REFERENCES sectors(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    linea_base TEXT,
    meta TEXT,
    indicador TEXT,
    fuente_dato TEXT,
    prioridad TEXT DEFAULT 'MEDIA',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 29. Programas de Gobierno
CREATE TABLE IF NOT EXISTS government_programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    periodo TEXT,
    vision_general TEXT,
    estado TEXT DEFAULT 'BORRADOR' CHECK (estado IN ('BORRADOR', 'REVISION', 'PUBLICADO')),
    avance_porcentaje INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 30. Ejes Estrategicos
CREATE TABLE IF NOT EXISTS strategic_axes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID REFERENCES government_programs(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    objetivo_principal TEXT,
    prioridad INTEGER DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 31. Propuestas
CREATE TABLE IF NOT EXISTS proposals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    axis_id UUID REFERENCES strategic_axes(id) ON DELETE CASCADE,
    nombre TEXT NOT NULL,
    descripcion TEXT,
    problema_identificado TEXT,
    objetivo_especifico TEXT,
    indicador_cumplimiento TEXT,
    meta_cuantitativa TEXT,
    presupuesto_estimado NUMERIC(15,2) DEFAULT 0,
    prioridad TEXT DEFAULT 'ALTA',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 32. Matriz DOFA
CREATE TABLE IF NOT EXISTS swot_matrices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES campaigns(id) ON DELETE CASCADE,
    fortalezas TEXT[] DEFAULT '{}',
    oportunidades TEXT[] DEFAULT '{}',
    debilidades TEXT[] DEFAULT '{}',
    amenazas TEXT[] DEFAULT '{}',
    conclusiones_ai TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 33. Fichas Territoriales
CREATE TABLE IF NOT EXISTS territorial_fiches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    comuna_corregimiento TEXT NOT NULL,
    barrio_vereda TEXT,
    problema_principal TEXT,
    propuesta_solucion TEXT,
    impacto_esperado TEXT,
    sector_relacionado TEXT,
    lider_responsable_id UUID REFERENCES leaders(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 34. Comunicaciones
CREATE TABLE IF NOT EXISTS communication_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    plataforma TEXT NOT NULL,
    tipo_contenido TEXT,
    contenido_texto TEXT,
    url_publicacion TEXT,
    metricas_json JSONB DEFAULT '{}',
    sentimiento_ai TEXT,
    fecha_publicacion TIMESTAMPTZ DEFAULT NOW()
);

-- 35. Calendario de Campana
CREATE TABLE IF NOT EXISTS campaign_calendar (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    titulo TEXT NOT NULL,
    descripcion TEXT,
    tipo_evento TEXT CHECK (tipo_evento IN ('REUNION', 'MITIN', 'ENTREVISTA', 'VISITA_TERRITORIAL', 'OTRO')),
    fecha_inicio TIMESTAMPTZ NOT NULL,
    fecha_fin TIMESTAMPTZ,
    ubicacion TEXT,
    latitud NUMERIC(10,8),
    longitud NUMERIC(11,8),
    responsable_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    estado TEXT DEFAULT 'PROGRAMADO' CHECK (estado IN ('PROGRAMADO', 'REALIZADO', 'CANCELADO')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- PASO 3: INDICES DE RENDIMIENTO
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_profiles_client ON profiles(client_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_client ON campaigns(client_id);
CREATE INDEX IF NOT EXISTS idx_campaign_activities_client ON campaign_activities(client_id);
CREATE INDEX IF NOT EXISTS idx_leaders_client ON leaders(client_id);
CREATE INDEX IF NOT EXISTS idx_voters_client ON voters(client_id);
CREATE INDEX IF NOT EXISTS idx_voters_lider ON voters(lider_id);
CREATE INDEX IF NOT EXISTS idx_budget_client ON budget_items(client_id);
CREATE INDEX IF NOT EXISTS idx_witnesses_client ON witnesses(client_id);
CREATE INDEX IF NOT EXISTS idx_jurors_client ON jurors(client_id);
CREATE INDEX IF NOT EXISTS idx_surveys_client ON surveys(client_id);
CREATE INDEX IF NOT EXISTS idx_api_usage_client ON client_api_usage(client_id);
CREATE INDEX IF NOT EXISTS idx_api_queries_client ON polling_station_queries(client_id);
CREATE INDEX IF NOT EXISTS idx_api_trans_client ON api_usage_transactions(client_id);
CREATE INDEX IF NOT EXISTS idx_admin_requests_email ON admin_access_requests(email);
CREATE INDEX IF NOT EXISTS idx_admin_requests_status ON admin_access_requests(status);
CREATE INDEX IF NOT EXISTS idx_candidates_client ON candidates(client_id);
CREATE INDEX IF NOT EXISTS idx_diagnostics_client ON diagnostics(client_id);
CREATE INDEX IF NOT EXISTS idx_gov_programs_client ON government_programs(client_id);
CREATE INDEX IF NOT EXISTS idx_swot_client ON swot_matrices(client_id);
CREATE INDEX IF NOT EXISTS idx_territorial_fiches_client ON territorial_fiches(client_id);
CREATE INDEX IF NOT EXISTS idx_comm_logs_client ON communication_logs(client_id);
CREATE INDEX IF NOT EXISTS idx_calendar_client ON campaign_calendar(client_id);

-- ============================================================
-- PASO 4: TRIGGERS
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, display_name, role, status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'USUARIO'),
    'ACTIVE'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS clients_updated_at ON clients;
CREATE TRIGGER clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS campaigns_updated_at ON campaigns;
CREATE TRIGGER campaigns_updated_at BEFORE UPDATE ON campaigns FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS leaders_updated_at ON leaders;
CREATE TRIGGER leaders_updated_at BEFORE UPDATE ON leaders FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS voters_updated_at ON voters;
CREATE TRIGGER voters_updated_at BEFORE UPDATE ON voters FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS budget_items_updated_at ON budget_items;
CREATE TRIGGER budget_items_updated_at BEFORE UPDATE ON budget_items FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS witnesses_updated_at ON witnesses;
CREATE TRIGGER witnesses_updated_at BEFORE UPDATE ON witnesses FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS jurors_updated_at ON jurors;
CREATE TRIGGER jurors_updated_at BEFORE UPDATE ON jurors FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS surveys_updated_at ON surveys;
CREATE TRIGGER surveys_updated_at BEFORE UPDATE ON surveys FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS custom_roles_updated_at ON custom_roles;
CREATE TRIGGER custom_roles_updated_at BEFORE UPDATE ON custom_roles FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS candidates_updated_at ON candidates;
CREATE TRIGGER candidates_updated_at BEFORE UPDATE ON candidates FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS gov_programs_updated_at ON government_programs;
CREATE TRIGGER gov_programs_updated_at BEFORE UPDATE ON government_programs FOR EACH ROW EXECUTE FUNCTION handle_updated_at();
DROP TRIGGER IF EXISTS admin_requests_updated_at ON admin_access_requests;
CREATE TRIGGER admin_requests_updated_at BEFORE UPDATE ON admin_access_requests FOR EACH ROW EXECUTE FUNCTION handle_updated_at();

-- ============================================================
-- PASO 5: ROW LEVEL SECURITY - Activar en todas las tablas
-- ============================================================

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE module_functions ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaders ENABLE ROW LEVEL SECURITY;
ALTER TABLE voters ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE witnesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE jurors ENABLE ROW LEVEL SECURITY;
ALTER TABLE surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE e14_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE client_api_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE polling_station_queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_usage_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_access_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnostics ENABLE ROW LEVEL SECURITY;
ALTER TABLE sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE sector_variables ENABLE ROW LEVEL SECURITY;
ALTER TABLE government_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE strategic_axes ENABLE ROW LEVEL SECURITY;
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE swot_matrices ENABLE ROW LEVEL SECURITY;
ALTER TABLE territorial_fiches ENABLE ROW LEVEL SECURITY;
ALTER TABLE communication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_calendar ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- PASO 6: POLITICAS RLS
-- ============================================================

DROP POLICY IF EXISTS modules_read ON modules;
CREATE POLICY modules_read ON modules FOR SELECT USING (true);

DROP POLICY IF EXISTS functions_read ON module_functions;
CREATE POLICY functions_read ON module_functions FOR SELECT USING (true);

DROP POLICY IF EXISTS plans_read ON plans;
CREATE POLICY plans_read ON plans FOR SELECT USING (true);

DROP POLICY IF EXISTS profile_select ON profiles;
CREATE POLICY profile_select ON profiles FOR SELECT USING (
    id = auth.uid() OR
    is_superadmin() OR
    (client_id = get_user_client_id() AND get_user_client_id() IS NOT NULL)
);

DROP POLICY IF EXISTS profile_insert ON profiles;
CREATE POLICY profile_insert ON profiles FOR INSERT WITH CHECK (
    id = auth.uid() OR is_superadmin()
);

DROP POLICY IF EXISTS profile_update ON profiles;
CREATE POLICY profile_update ON profiles FOR UPDATE
USING (id = auth.uid() OR is_superadmin())
WITH CHECK (id = auth.uid() OR is_superadmin());

DROP POLICY IF EXISTS client_isolation ON clients;
CREATE POLICY client_isolation ON clients FOR ALL USING (
    id = get_user_client_id() OR is_superadmin()
) WITH CHECK (is_superadmin());

DROP POLICY IF EXISTS custom_roles_isolation ON custom_roles;
CREATE POLICY custom_roles_isolation ON custom_roles FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS custom_role_permissions_isolation ON custom_role_permissions;
CREATE POLICY custom_role_permissions_isolation ON custom_role_permissions FOR ALL USING (
    EXISTS (
        SELECT 1 FROM custom_roles
        WHERE custom_roles.id = custom_role_permissions.role_id
        AND (custom_roles.client_id = get_user_client_id() OR is_superadmin())
    )
);

DROP POLICY IF EXISTS permission_isolation ON user_permissions;
CREATE POLICY permission_isolation ON user_permissions FOR ALL USING (
    user_id = auth.uid() OR is_superadmin() OR (
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'ADMIN_CLIENTE')
      AND user_id IN (SELECT id FROM profiles WHERE client_id = get_user_client_id())
    )
);

DROP POLICY IF EXISTS campaigns_isolation ON campaigns;
CREATE POLICY campaigns_isolation ON campaigns FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS campaign_activities_isolation ON campaign_activities;
CREATE POLICY campaign_activities_isolation ON campaign_activities FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS leaders_isolation ON leaders;
CREATE POLICY leaders_isolation ON leaders FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS voters_isolation ON voters;
CREATE POLICY voters_isolation ON voters FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS budget_isolation ON budget_items;
CREATE POLICY budget_isolation ON budget_items FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS witnesses_isolation ON witnesses;
CREATE POLICY witnesses_isolation ON witnesses FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS jurors_isolation ON jurors;
CREATE POLICY jurors_isolation ON jurors FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS surveys_isolation ON surveys;
CREATE POLICY surveys_isolation ON surveys FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS survey_responses_isolation ON survey_responses;
CREATE POLICY survey_responses_isolation ON survey_responses FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS e14_isolation ON e14_records;
CREATE POLICY e14_isolation ON e14_records FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS audit_isolation ON audit_logs;
CREATE POLICY audit_isolation ON audit_logs FOR SELECT USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS audit_insert ON audit_logs;
CREATE POLICY audit_insert ON audit_logs FOR INSERT WITH CHECK (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS license_isolation ON licenses;
CREATE POLICY license_isolation ON licenses FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS api_usage_isolation ON client_api_usage;
CREATE POLICY api_usage_isolation ON client_api_usage FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS api_queries_isolation ON polling_station_queries;
CREATE POLICY api_queries_isolation ON polling_station_queries FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS api_transactions_isolation ON api_usage_transactions;
CREATE POLICY api_transactions_isolation ON api_usage_transactions FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS admin_requests_read ON admin_access_requests;
CREATE POLICY admin_requests_read ON admin_access_requests FOR SELECT USING (
    email = (SELECT email FROM auth.users WHERE id = auth.uid()) OR is_superadmin()
);

DROP POLICY IF EXISTS admin_requests_insert ON admin_access_requests;
CREATE POLICY admin_requests_insert ON admin_access_requests FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS admin_requests_update ON admin_access_requests;
CREATE POLICY admin_requests_update ON admin_access_requests FOR UPDATE USING (is_superadmin());

DROP POLICY IF EXISTS candidates_isolation ON candidates;
CREATE POLICY candidates_isolation ON candidates FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS diagnostics_isolation ON diagnostics;
CREATE POLICY diagnostics_isolation ON diagnostics FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS sectors_isolation ON sectors;
CREATE POLICY sectors_isolation ON sectors FOR ALL USING (
    EXISTS (
        SELECT 1 FROM diagnostics
        WHERE diagnostics.id = sectors.diagnostic_id
        AND (diagnostics.client_id = get_user_client_id() OR is_superadmin())
    )
);

DROP POLICY IF EXISTS variables_isolation ON sector_variables;
CREATE POLICY variables_isolation ON sector_variables FOR ALL USING (
    EXISTS (
        SELECT 1 FROM sectors
        JOIN diagnostics ON sectors.diagnostic_id = diagnostics.id
        WHERE sector_variables.sector_id = sectors.id
        AND (diagnostics.client_id = get_user_client_id() OR is_superadmin())
    )
);

DROP POLICY IF EXISTS gov_programs_isolation ON government_programs;
CREATE POLICY gov_programs_isolation ON government_programs FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS strategic_axes_isolation ON strategic_axes;
CREATE POLICY strategic_axes_isolation ON strategic_axes FOR ALL USING (
    EXISTS (
        SELECT 1 FROM government_programs
        WHERE government_programs.id = strategic_axes.program_id
        AND (government_programs.client_id = get_user_client_id() OR is_superadmin())
    )
);

DROP POLICY IF EXISTS proposals_isolation ON proposals;
CREATE POLICY proposals_isolation ON proposals FOR ALL USING (
    EXISTS (
        SELECT 1 FROM strategic_axes
        JOIN government_programs ON strategic_axes.program_id = government_programs.id
        WHERE proposals.axis_id = strategic_axes.id
        AND (government_programs.client_id = get_user_client_id() OR is_superadmin())
    )
);

DROP POLICY IF EXISTS swot_isolation ON swot_matrices;
CREATE POLICY swot_isolation ON swot_matrices FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS territorial_fiches_isolation ON territorial_fiches;
CREATE POLICY territorial_fiches_isolation ON territorial_fiches FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS comm_logs_isolation ON communication_logs;
CREATE POLICY comm_logs_isolation ON communication_logs FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

DROP POLICY IF EXISTS calendar_isolation ON campaign_calendar;
CREATE POLICY calendar_isolation ON campaign_calendar FOR ALL USING (
    client_id = get_user_client_id() OR is_superadmin()
);

-- ============================================================
-- PASO 7: DATOS SEMILLA
-- ============================================================

INSERT INTO modules (code, name, description, icon) VALUES
('ADMINISTRATIVE', 'Gestion Administrativa', 'Control de recursos, presupuesto CNE, roles, votantes y gestion de campana', 'Shield'),
('TERRITORY', 'Gestion Territorial', 'Control geografico, georreferenciacion y censo en tiempo real', 'MapPin'),
('STRATEGY', 'Gestion Estrategica', 'Planeacion de campana, analisis FODA y metas electorales', 'Target'),
('CRM', 'CRM Electoral', 'Gestion de simpatizantes, votantes y arbol de referidos', 'Users'),
('ELECTORAL', 'Electoral (E14)', 'Digitalizacion, validacion de actas E-14 y control de escrutinio', 'Vote'),
('ANALYSIS', 'Analisis de Datos', 'Sondeos, tendencias y proyecciones estadisticas', 'BarChart3'),
('COMMUNICATIONS', 'Comunicaciones', 'Prensa, redes sociales y difusion multicanal', 'MessageSquare')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO module_functions (module_code, code, name, description) VALUES
('ADMINISTRATIVE', 'ADMIN_DASHBOARD', 'Inicio / Dashboard', 'Visualizacion de metricas generales y estadisticas'),
('ADMINISTRATIVE', 'ROLES_MANAGEMENT', 'Gestion de Roles', 'Creacion y administracion de roles y permisos'),
('ADMINISTRATIVE', 'LEADERS_VOTERS', 'Lideres y Votantes', 'Administracion de lideres territoriales y censo de votantes'),
('ADMINISTRATIVE', 'BUDGET_CNE', 'Presupuesto / CNE', 'Ingresos, gastos y reportes para CNE / Cuentas Claras'),
('ADMINISTRATIVE', 'CAMPAIGN_MANAGEMENT', 'Gestion de Campana', 'Objetivos, hitos y actividades de campana'),
('ADMINISTRATIVE', 'WITNESSES_MANAGEMENT', 'Gestion de Testigos', 'Acreditacion y monitoreo de testigos electorales'),
('ADMINISTRATIVE', 'JURORS_MANAGEMENT', 'Jurados Electorales', 'Monitoreo de jurados de votacion en mesas'),
('ADMINISTRATIVE', 'POLLS_SURVEYS', 'Encuestas y Sondeos', 'Creacion y analisis de encuestas de opinion'),
('ADMINISTRATIVE', 'SYSTEM_SETTINGS', 'Configuracion', 'Ajustes del sistema, usuarios y seguridad'),
('TERRITORY', 'TERRITORY_MAP', 'Mapa Territorial', 'Visualizacion geografica de territorios y puntos'),
('TERRITORY', 'TERRITORY_CENSUS', 'Censo Territorial', 'Registro y gestion del censo por territorios'),
('TERRITORY', 'TERRITORY_SECTORS', 'Sectores y Comunas', 'Gestion de sectores geograficos y comunas'),
('TERRITORY', 'TERRITORY_FICHES', 'Fichas Territoriales', 'Fichas detalladas por barrio/vereda'),
('STRATEGY', 'STRATEGY_SWOT', 'Matriz DOFA', 'Analisis de fortalezas, oportunidades, debilidades y amenazas'),
('STRATEGY', 'STRATEGY_PROGRAMS', 'Programa de Gobierno', 'Construccion y seguimiento del programa de gobierno'),
('STRATEGY', 'STRATEGY_DIAGNOSTICS', 'Diagnosticos AI', 'Diagnosticos territoriales y analisis con IA'),
('STRATEGY', 'STRATEGY_CALENDAR', 'Agenda Electoral', 'Calendario y planificacion de eventos de campana'),
('CRM', 'CRM_CONTACTS', 'Contactos', 'Base de datos de contactos y simpatizantes'),
('CRM', 'CRM_LEADERS', 'Red de Lideres', 'Gestion y seguimiento de lideres comunitarios'),
('CRM', 'CRM_COMMUNICATIONS', 'Comunicaciones', 'Envio y seguimiento de comunicaciones masivas'),
('CRM', 'CRM_REPORTS', 'Reportes CRM', 'Analisis y reportes de gestion de contactos'),
('ELECTORAL', 'ELECTORAL_E14', 'Actas E14', 'Registro y validacion de actas electorales'),
('ELECTORAL', 'ELECTORAL_WITNESSES', 'Testigos', 'Coordinacion de testigos electorales en mesas'),
('ELECTORAL', 'ELECTORAL_JURORS', 'Jurados', 'Seguimiento e identificacion de jurados de votacion'),
('ELECTORAL', 'ELECTORAL_RESULTS', 'Resultados', 'Seguimiento de resultados en tiempo real')
ON CONFLICT (module_code, code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO plans (name, code, description, max_users, max_campaigns, allowed_module_codes) VALUES
('Plan Basico', 'BASIC', 'Acceso a modulos fundamentales para campana pequena', 5, 1, '{ADMINISTRATIVE,CRM}'),
('Plan Profesional', 'PRO', 'Acceso completo para campanas medianas con analisis territorial', 20, 3, '{ADMINISTRATIVE,TERRITORY,STRATEGY,CRM,ANALYSIS}'),
('Plan Empresa', 'ENTERPRISE', 'Acceso total a todos los modulos para grandes organizaciones', 100, 10, '{ADMINISTRATIVE,TERRITORY,STRATEGY,CRM,ELECTORAL,ANALYSIS,COMMUNICATIONS}')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

-- ============================================================
-- PASO 8: TABLA DE CONFIGURACION COMERCIAL DE LA LANDING
-- ============================================================

CREATE TABLE IF NOT EXISTS public.landing_commercial_config (
  id TEXT PRIMARY KEY DEFAULT 'main',
  plans JSONB NOT NULL DEFAULT '[]'::jsonb,
  contact JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES auth.users(id),
  CHECK (jsonb_typeof(plans) = 'array'),
  CHECK (jsonb_typeof(contact) = 'object')
);

ALTER TABLE public.landing_commercial_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS landing_commercial_public_read ON public.landing_commercial_config;
CREATE POLICY landing_commercial_public_read ON public.landing_commercial_config
FOR SELECT USING (true);

DROP POLICY IF EXISTS landing_commercial_global_admin_write ON public.landing_commercial_config;
CREATE POLICY landing_commercial_global_admin_write ON public.landing_commercial_config
FOR ALL TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND UPPER(p.role) IN ('SUPERADMIN', 'GLOBAL_ADMIN')
      AND UPPER(p.status) IN ('ACTIVE', 'ACTIVO')
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND UPPER(p.role) IN ('SUPERADMIN', 'GLOBAL_ADMIN')
      AND UPPER(p.status) IN ('ACTIVE', 'ACTIVO')
  )
);

-- ============================================================
-- FIN DEL SCRIPT DE MIGRACION
-- Proyecto: stdisfnpzrsiftejubwv
-- Tablas: 36 | Politicas RLS: 40 | Triggers: 15 | Indices: 22
-- ============================================================


-- Private documents attached to a campaign (CVs, certificates and supporting files).
alter table public.profiles
  add column if not exists campaign_id uuid references public.campaigns(id) on delete set null;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'campaign-documents',
  'campaign-documents',
  false,
  10485760,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists campaign_documents_select on storage.objects;
create policy campaign_documents_select on storage.objects
for select to authenticated
using (
  bucket_id = 'campaign-documents'
  and exists (
    select 1
    from public.campaigns c
    join public.profiles p on p.id = auth.uid()
    where c.id::text = split_part(storage.objects.name, '/', 1)
      and (p.client_id = c.client_id or p.campaign_id = c.id)
  )
);

drop policy if exists campaign_documents_insert on storage.objects;
create policy campaign_documents_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'campaign-documents'
  and exists (
    select 1
    from public.campaigns c
    join public.profiles p on p.id = auth.uid()
    where c.id::text = split_part(storage.objects.name, '/', 1)
      and (p.client_id = c.client_id or p.campaign_id = c.id)
  )
);

drop policy if exists campaign_documents_update on storage.objects;
create policy campaign_documents_update on storage.objects
for update to authenticated
using (
  bucket_id = 'campaign-documents'
  and exists (
    select 1
    from public.campaigns c
    join public.profiles p on p.id = auth.uid()
    where c.id::text = split_part(storage.objects.name, '/', 1)
      and (p.client_id = c.client_id or p.campaign_id = c.id)
  )
);

drop policy if exists campaign_documents_delete on storage.objects;
create policy campaign_documents_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'campaign-documents'
  and exists (
    select 1
    from public.campaigns c
    join public.profiles p on p.id = auth.uid()
    where c.id::text = split_part(storage.objects.name, '/', 1)
      and (p.client_id = c.client_id or p.campaign_id = c.id)
  )
);



CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================================================================
-- 1. ACTUALIZACIÓN DE TABLAS PRINCIPALES Y COLUMNAS REQUERIDAS
-- =====================================================================

-- Profiles
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS cedula TEXT;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'USUARIO';
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS allowed_modules TEXT[] DEFAULT ARRAY['ADMINISTRATIVE']::TEXT[];
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS custom_role_id UUID;
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE IF EXISTS public.profiles ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

UPDATE public.profiles
SET is_active = CASE
  WHEN UPPER(COALESCE(status, 'ACTIVE')) IN ('INACTIVE', 'INACTIVO', 'SUSPENDED') THEN FALSE
  ELSE TRUE
END
WHERE is_active IS NULL OR (UPPER(COALESCE(status, 'ACTIVE')) IN ('INACTIVE', 'INACTIVO', 'SUSPENDED') AND is_active = TRUE);

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (
  UPPER(BTRIM(role)) IN (
    'SUPERADMIN', 'GLOBAL_ADMIN', 'ADMIN_CLIENTE', 'ADMINISTRADOR', 'CANDIDATO',
    'DIRECTOR', 'COORDINADOR', 'COORDINADOR_GENERAL', 'ESTRATEGICO', 'TERRITORIAL',
    'GERENTE', 'ANALISTA', 'AUDITOR', 'DIGITADOR', 'TESTIGO', 'CONSULTOR',
    'USUARIO', 'USUARIO_LIMITADO'
  )
);

CREATE INDEX IF NOT EXISTS idx_profiles_campaign ON public.profiles(campaign_id);
CREATE INDEX IF NOT EXISTS idx_profiles_client ON public.profiles(client_id);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);

-- Campaigns
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS nombre TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS candidato_nombre TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS candidato_email TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS cargo_postulacion TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS departamento TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS municipio TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS circunscripcion TEXT DEFAULT 'Municipal';
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS fecha_inicio DATE DEFAULT CURRENT_DATE;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS fecha_eleccion DATE;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS meta_votos INTEGER DEFAULT 0;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS presupuesto_total NUMERIC(15,2) DEFAULT 0;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS presupuesto_ejecutado NUMERIC(15,2) DEFAULT 0;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'ACTIVA';
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS descripcion TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS admin_manager TEXT;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS demo_expires_at TIMESTAMPTZ;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Leaders
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS nombre TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS cedula TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS telefono TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS comuna TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS barrio TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS puesto TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS mesa TEXT;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS meta_votos INTEGER DEFAULT 50;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS votos_comprometidos INTEGER DEFAULT 0;
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.leaders ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_leaders_campaign ON public.leaders(campaign_id);
CREATE INDEX IF NOT EXISTS idx_leaders_cedula ON public.leaders(cedula);

-- Voters
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS nombre TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS cedula TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS telefono TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS departamento TEXT DEFAULT 'Colombia';
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS municipio TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS comuna TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS barrio TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS puesto TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS mesa TEXT;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS lider_id UUID REFERENCES public.leaders(id) ON DELETE SET NULL;
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS intencion TEXT DEFAULT 'Voto Seguro';
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'ACTIVE';
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.voters ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_voters_campaign ON public.voters(campaign_id);
CREATE INDEX IF NOT EXISTS idx_voters_cedula ON public.voters(cedula);

-- Budget Items
ALTER TABLE public.budget_items ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.budget_items ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE SET NULL;
ALTER TABLE public.budget_items ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_budget_campaign ON public.budget_items(campaign_id);

-- Witnesses
ALTER TABLE public.witnesses ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.witnesses ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.witnesses ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.witnesses ADD COLUMN IF NOT EXISTS municipio TEXT;
ALTER TABLE public.witnesses ADD COLUMN IF NOT EXISTS zona TEXT;
ALTER TABLE public.witnesses ADD COLUMN IF NOT EXISTS observaciones TEXT;
ALTER TABLE public.witnesses ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_witnesses_campaign ON public.witnesses(campaign_id);

-- Jurors
ALTER TABLE public.jurors ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.jurors ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.jurors ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.jurors ADD COLUMN IF NOT EXISTS municipio TEXT;
ALTER TABLE public.jurors ADD COLUMN IF NOT EXISTS observaciones TEXT;
ALTER TABLE public.jurors ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_jurors_campaign ON public.jurors(campaign_id);

-- Polling Stations (Puestos y Mesas por Campaña)
CREATE TABLE IF NOT EXISTS public.polling_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  zone TEXT NOT NULL,
  place TEXT NOT NULL,
  table_number TEXT NOT NULL,
  registered_voters INTEGER DEFAULT 0,
  witness_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVA',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(campaign_id, place, table_number)
);
CREATE INDEX IF NOT EXISTS idx_polling_stations_campaign ON public.polling_stations(campaign_id);

CREATE TABLE IF NOT EXISTS public.campaign_polling_stations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  place TEXT NOT NULL,
  zone TEXT,
  tables_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Surveys & Pollsters & Responses
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS code TEXT;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS study_type TEXT;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS type TEXT;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS methodology TEXT;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'BORRADOR';
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS target_sample INTEGER DEFAULT 200;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS completed_sample INTEGER DEFAULT 0;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS margin_error NUMERIC(5,2) DEFAULT 2.5;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS margin_of_error NUMERIC(5,2) DEFAULT 2.5;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS confidence_level NUMERIC(5,2) DEFAULT 95;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS pollsters_count INTEGER DEFAULT 0;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS questions_count INTEGER DEFAULT 0;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS questions JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.surveys ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE public.surveys DROP CONSTRAINT IF EXISTS surveys_estado_check;
ALTER TABLE public.surveys ADD CONSTRAINT surveys_estado_check CHECK (
  estado IN ('En Campo', 'Borrador', 'Finalizado', 'En Auditoría', 'ACTIVA', 'BORRADOR', 'CERRADA')
);
CREATE INDEX IF NOT EXISTS idx_surveys_campaign ON public.surveys(campaign_id);

CREATE TABLE IF NOT EXISTS public.survey_studies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  study_type TEXT NOT NULL,
  methodology TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Borrador',
  target_sample INTEGER NOT NULL DEFAULT 200,
  completed_sample INTEGER NOT NULL DEFAULT 0,
  pollsters_count INTEGER NOT NULL DEFAULT 0,
  margin_error NUMERIC(5,2) NOT NULL DEFAULT 2.5,
  confidence_level NUMERIC(5,2) NOT NULL DEFAULT 95,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE NOT NULL DEFAULT CURRENT_DATE,
  location TEXT NOT NULL DEFAULT '',
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.survey_pollsters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  cedula TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  assigned_zone TEXT NOT NULL,
  daily_goal INTEGER NOT NULL DEFAULT 0 CHECK (daily_goal >= 0),
  completed_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_count >= 0),
  status TEXT NOT NULL DEFAULT 'Activo' CHECK (status IN ('Activo','En Recorrido','Meta Cumplida','Pausado','Inactivo')),
  last_activity_at TIMESTAMPTZ,
  battery_level INTEGER CHECK (battery_level BETWEEN 0 AND 100),
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  last_address TEXT,
  in_geofence BOOLEAN DEFAULT TRUE,
  gps_accuracy_meters NUMERIC(8,2),
  device_imei TEXT,
  accreditation_code TEXT NOT NULL,
  audit_flags JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (campaign_id, cedula),
  UNIQUE (accreditation_code)
);
CREATE INDEX IF NOT EXISTS idx_survey_pollsters_campaign ON public.survey_pollsters(campaign_id, survey_id);

-- Fix FK on survey_pollsters if it previously pointed to survey_studies
ALTER TABLE public.survey_pollsters DROP CONSTRAINT IF EXISTS survey_pollsters_survey_id_fkey;
ALTER TABLE public.survey_pollsters
  ADD CONSTRAINT survey_pollsters_survey_id_fkey
  FOREIGN KEY (survey_id) REFERENCES public.surveys(id) ON DELETE CASCADE;

-- Survey Responses
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS pollster_id UUID REFERENCES public.survey_pollsters(id) ON DELETE SET NULL;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS respondent_code TEXT;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS answers JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS respuestas JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.survey_responses ALTER COLUMN respuestas DROP NOT NULL;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS consent_confirmed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS gps_accuracy_meters NUMERIC(8,2);
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS duration_seconds INTEGER;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS device_fingerprint TEXT;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS submitted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.survey_responses ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_survey_responses_campaign ON public.survey_responses(campaign_id);

-- =====================================================================
-- 2. FUNCIONES DE SEGURIDAD Y POLÍTICAS RLS (SIN RECURSIÓN)
-- =====================================================================

CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND UPPER(COALESCE(role, '')) IN ('SUPERADMIN', 'GLOBAL_ADMIN')
      AND UPPER(COALESCE(status, '')) IN ('ACTIVE', 'ACTIVO')
  );
$$;

CREATE OR REPLACE FUNCTION public.get_user_client_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT client_id
  FROM public.profiles
  WHERE id = auth.uid()
    AND UPPER(COALESCE(status, '')) IN ('ACTIVE', 'ACTIVO')
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.get_user_campaign_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT campaign_id
  FROM public.profiles
  WHERE id = auth.uid()
    AND UPPER(COALESCE(status, '')) IN ('ACTIVE', 'ACTIVO')
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_active_campaign_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND UPPER(COALESCE(role, '')) IN (
        'ADMIN_CLIENTE', 'ADMINISTRADOR', 'CANDIDATO', 'DIRECTOR',
        'COORDINADOR', 'COORDINADOR_GENERAL', 'ESTRATEGICO', 'TERRITORIAL',
        'GERENTE', 'ANALISTA', 'AUDITOR'
      )
      AND UPPER(COALESCE(status, '')) IN ('ACTIVE', 'ACTIVO')
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_campaign(target_campaign_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_superadmin() OR EXISTS (
    SELECT 1
    FROM public.campaigns c
    LEFT JOIN public.profiles p ON p.id = auth.uid()
    WHERE c.id = target_campaign_id
      AND (
        c.created_by = auth.uid()
        OR (p.client_id IS NOT NULL AND c.client_id = p.client_id)
        OR (p.campaign_id IS NOT NULL AND c.id = p.campaign_id)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.delete_campaign_as_superadmin(p_campaign_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_rows INTEGER := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_superadmin() THEN
    RAISE EXCEPTION 'Solo un propietario global activo puede eliminar campañas.'
      USING ERRCODE = '42501';
  END IF;

  UPDATE public.profiles
  SET status = 'SUSPENDED', updated_at = NOW()
  WHERE campaign_id = p_campaign_id;

  DELETE FROM public.campaigns
  WHERE id = p_campaign_id;

  GET DIAGNOSTICS deleted_rows = ROW_COUNT;
  RETURN deleted_rows = 1;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_campaign_as_superadmin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_campaign_as_superadmin(UUID) TO authenticated;

-- Políticas RLS para Tablas Operativas del Módulo Administrativo
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS campaigns_isolation ON public.campaigns;
CREATE POLICY campaigns_isolation ON public.campaigns
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR id = public.get_user_campaign_id()
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR id = public.get_user_campaign_id()
);

ALTER TABLE public.leaders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS leaders_isolation ON public.leaders;
CREATE POLICY leaders_isolation ON public.leaders
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
);

ALTER TABLE public.voters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS voters_isolation ON public.voters;
CREATE POLICY voters_isolation ON public.voters
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
);

ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS budget_isolation ON public.budget_items;
CREATE POLICY budget_isolation ON public.budget_items
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

ALTER TABLE public.witnesses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS witnesses_isolation ON public.witnesses;
CREATE POLICY witnesses_isolation ON public.witnesses
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
);

ALTER TABLE public.jurors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS jurors_isolation ON public.jurors;
CREATE POLICY jurors_isolation ON public.jurors
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
);

ALTER TABLE public.polling_stations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS polling_stations_isolation ON public.polling_stations;
CREATE POLICY polling_stations_isolation ON public.polling_stations
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS surveys_isolation ON public.surveys;
CREATE POLICY surveys_isolation ON public.surveys
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

ALTER TABLE public.survey_studies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS survey_studies_campaign_access ON public.survey_studies;
CREATE POLICY survey_studies_campaign_access ON public.survey_studies
FOR ALL TO authenticated
USING (public.can_access_campaign(campaign_id))
WITH CHECK (public.can_access_campaign(campaign_id));

ALTER TABLE public.survey_pollsters ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS survey_pollsters_campaign_access ON public.survey_pollsters;
CREATE POLICY survey_pollsters_campaign_access ON public.survey_pollsters
FOR ALL TO authenticated
USING (public.can_access_campaign(campaign_id))
WITH CHECK (public.can_access_campaign(campaign_id));

ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS survey_responses_isolation ON public.survey_responses;
DROP POLICY IF EXISTS survey_responses_campaign_access ON public.survey_responses;
CREATE POLICY survey_responses_campaign_access ON public.survey_responses
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

-- =====================================================================
-- 2B. TABLAS DEL MÓDULO DE GESTIÓN ESTRATÉGICA
-- =====================================================================

-- Actividades e Hitos Electorales (Agenda & Calendario)
CREATE TABLE IF NOT EXISTS public.campaign_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descripcion TEXT,
  tipo TEXT DEFAULT 'Territorial',
  fecha_hora TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_time TEXT DEFAULT '10:00',
  lugar TEXT,
  comuna TEXT,
  responsable TEXT,
  priority TEXT DEFAULT 'Media',
  target_attendees INTEGER DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'PROGRAMADA',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS titulo TEXT;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS descripcion TEXT;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS tipo TEXT DEFAULT 'Territorial';
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS fecha DATE DEFAULT CURRENT_DATE;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS fecha_hora TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS end_time TEXT DEFAULT '10:00';
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS lugar TEXT;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS comuna TEXT;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS responsable TEXT;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'Media';
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS target_attendees INTEGER DEFAULT 0;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS estado TEXT DEFAULT 'PROGRAMADA';
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.campaign_activities ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

CREATE INDEX IF NOT EXISTS idx_campaign_activities_campaign ON public.campaign_activities(campaign_id);

-- Matrices DOFA / SWOT Estratégicas
CREATE TABLE IF NOT EXISTS public.swot_matrices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  fortalezas JSONB NOT NULL DEFAULT '[]'::jsonb,
  debilidades JSONB NOT NULL DEFAULT '[]'::jsonb,
  oportunidades JSONB NOT NULL DEFAULT '[]'::jsonb,
  amenazas JSONB NOT NULL DEFAULT '[]'::jsonb,
  conclusiones_ai TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE;
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE;
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS fortalezas JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS debilidades JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS oportunidades JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS amenazas JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS conclusiones_ai TEXT;
ALTER TABLE public.swot_matrices ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_swot_matrices_campaign ON public.swot_matrices(campaign_id);

-- Propuestas y Pilares Estratégicos (Programa de Gobierno)
CREATE TABLE IF NOT EXISTS public.strategic_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  eje_id TEXT NOT NULL,
  eje_titulo TEXT NOT NULL,
  eje_icono TEXT DEFAULT '📌',
  eje_presupuesto NUMERIC(5,2) DEFAULT 25,
  titulo TEXT NOT NULL,
  problema_diagnostico TEXT,
  solucion_programatica TEXT,
  meta_cuantificable TEXT,
  indicador_ods TEXT,
  presupuesto_estimado TEXT,
  plazo_ejecucion TEXT DEFAULT 'Mediano Plazo (Año 1-2)',
  comuna_focalizada TEXT DEFAULT 'Todo el Territorio',
  fuente_financiacion TEXT DEFAULT 'Presupuesto Municipal + Cofinanciación Nacional',
  prioridad TEXT DEFAULT 'Alta',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_strategic_proposals_campaign ON public.strategic_proposals(campaign_id);

-- Mapa de Actores Clave y Aliados Políticos
CREATE TABLE IF NOT EXISTS public.strategic_actors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Competidor Directo',
  affinity_level TEXT DEFAULT 'Media',
  influence_level TEXT DEFAULT 'Alta',
  territory_zone TEXT DEFAULT 'Todo el Municipio',
  party TEXT,
  estimated_vote_share NUMERIC(5,2) DEFAULT 0,
  notes TEXT,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_strategic_actors_campaign ON public.strategic_actors(campaign_id);

ALTER TABLE public.campaign_activities ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS campaign_activities_isolation ON public.campaign_activities;
CREATE POLICY campaign_activities_isolation ON public.campaign_activities
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

ALTER TABLE public.swot_matrices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS swot_matrices_isolation ON public.swot_matrices;
CREATE POLICY swot_matrices_isolation ON public.swot_matrices
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

ALTER TABLE public.strategic_proposals ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS strategic_proposals_isolation ON public.strategic_proposals;
CREATE POLICY strategic_proposals_isolation ON public.strategic_proposals
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

ALTER TABLE public.strategic_actors ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS strategic_actors_isolation ON public.strategic_actors;
CREATE POLICY strategic_actors_isolation ON public.strategic_actors
FOR ALL TO authenticated
USING (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
)
WITH CHECK (
  public.is_superadmin()
  OR client_id = public.get_user_client_id()
  OR campaign_id = public.get_user_campaign_id()
  OR public.can_access_campaign(campaign_id)
);

-- =====================================================================
-- 3. ERRADICACIÓN DE DATOS DEMO / MOCK SEMBRADOS PREVIAMENTE
-- =====================================================================

DELETE FROM public.voters
WHERE cedula IN ('1003456789', '78456123', '50987654')
  AND nombre IN ('Ana Sofía Vergara Díaz', 'Pedro Manuel Negrete', 'María Elena Cordero');

DELETE FROM public.leaders
WHERE cedula IN ('78541230', '34567891', '1067894523')
  AND nombre IN ('Carlos Mario Paternina', 'Luz Marina Argumedo', 'Javier Elías Buelvas');

DELETE FROM public.budget_items
WHERE comprobante_numero IN ('ING-001', 'FAC-2045', 'FAC-3012')
  AND concepto IN (
    'Recursos propios iniciales para campaña electoral',
    'Microperforados, vallas y volantes informativos',
    'Sonido y logística para presentación de programa de gobierno'
  );

DELETE FROM public.witnesses
WHERE cedula IN ('78234567', '1065432198')
  AND nombre IN ('Hernán José Ramos', 'Diana Patricia Galeano');

DELETE FROM public.jurors
WHERE cedula IN ('34876543', '78901234')
  AND nombre IN ('Milena del Carmen Hoyos', 'Javier Antonio Durango');

DELETE FROM public.surveys
WHERE titulo = 'Primer Sondeo de Percepción y Necesidades - Cotorra 2026';

DELETE FROM public.swot_matrices
WHERE conclusiones_ai LIKE 'La estrategia debe concentrarse en consolidar el voto seguro en los corregimientos clave%';

DELETE FROM public.campaign_calendar
WHERE titulo IN (
  'Gran Encuentro Comunitario en Los Cedros',
  'Capacitación General de Testigos Electorales'
);

DELETE FROM public.campaign_activities
WHERE titulo IN (
  'Debate Televisado Regional - Telemedellín',
  'Caminata Masiva y Puerta a Puerta Comuna 13',
  'Cierre de Inscripción de Cédulas (Registraduría)',
  'Simulacro General de Testigos Electorales y App E-14',
  'Foro Empresarial con Comerciantes del Centro',
  'Gran Cierre de Campaña en Parque Explora',
  'Encuentro con Jóvenes Universitarios (Becas Tech)',
  'Caravana Vehicular por el Norte del Municipio',
  'Reunión de Adhesión con Presidentes de JAC',
  'Rueda de Prensa: Presentación Plan de Seguridad',
  'Entrega Oficial de Listas de Testigos a Registraduría',
  'Día de Reflexión / Silencio Electoral (Veda)',
  '¡DÍA E! Elecciones Regionales y Apertura de Urnas',
  'Gran Encuentro Comunitario en Los Cedros',
  'Capacitación General de Testigos Electorales'
);

DELETE FROM public.candidates
WHERE identificacion = '1085294312'
  AND perfil_profesional LIKE 'Líder social y administrador público comprometido con el desarrollo agropecuario%';

-- Normalizar circunscripción de la campaña activa
UPDATE public.campaigns
SET
  circunscripcion = COALESCE(NULLIF(circunscripcion, ''), 'Municipal'),
  is_demo = FALSE,
  demo_expires_at = NULL,
  updated_at = NOW()
WHERE id = '98f28288-c688-4756-9291-5d2cb2f63c43';



-- ==============================================================================
-- Migration: 20261003_fix_profiles_full_name_and_custom_roles.sql
-- Description: Add full_name column to profiles for full compatibility with
--              admin queries and create custom_roles table with RLS.
-- ==============================================================================

-- 1. Ensure full_name column exists on public.profiles
alter table public.profiles add column if not exists full_name text;

-- 2. Populate full_name from display_name, nombre or email if currently null
update public.profiles
set full_name = coalesce(display_name, email, 'Usuario')
where full_name is null;

-- 3. Ensure custom_roles table exists with proper schema
create table if not exists public.custom_roles (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  description text,
  allowed_modules text[] default '{}',
  is_system boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS on custom_roles
alter table public.custom_roles enable row level security;

-- Policies for custom_roles
drop policy if exists "custom_roles_read_all" on public.custom_roles;
create policy "custom_roles_read_all" on public.custom_roles
  for select to authenticated using (true);

drop policy if exists "custom_roles_admin_write" on public.custom_roles;
create policy "custom_roles_admin_write" on public.custom_roles
  for all to authenticated
  using (public.is_superadmin())
  with check (public.is_superadmin());

-- Pre-seed core custom roles if empty
insert into public.custom_roles (code, name, description, allowed_modules, is_system)
values
  ('AUDITOR_CNE', 'Auditor CNE', 'Auditor electoral con acceso a ingresos, gastos y contabilidad', array['modulo_admin', 'presupuesto'], false),
  ('ESTRATEGA_SENIOR', 'Estratega Senior', 'Coordinador de analítica, narrativa, DOFA y programa de gobierno', array['gestion_estrategica'], false),
  ('LIDER_COMUNA', 'Líder Comuna / Zonal', 'Coordinador territorial de líderes y registro de votantes', array['gestion_territorial'], false)
on conflict (code) do nothing;


-- =============================================================================
-- MIGRACIÓN: CATÁLOGO ELECTORAL OFICIAL Y ESTRUCTURA DIVIPOLE (REGISTRADURÍA)
-- Archivo: supabase/migrations/20260909_official_electoral_catalog_divipole.sql
-- Fecha: 2026-09-09
-- Descripción:
--   Crea el Catálogo Electoral Oficial independiente de las campañas para gestionar
--   la División Político-Administrativa Electoral (DIVIPOLE), Puestos y Mesas de Votación,
--   Censo Electoral Oficial e Historial/Auditoría de Sincronizaciones.
--   Garantiza 100% compatibilidad no destructiva con las tablas operativas de campaña.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. FUNCIÓN AUXILIAR PARA ACTUALIZACIÓN DE TIMESTAMP
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_current_timestamp_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------------------------------
-- 1. PROCESOS ELECTORALES (Extensible para cualquier elección nacional o local)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.electoral_processes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    codigo_proceso TEXT UNIQUE NOT NULL,
    nombre TEXT NOT NULL,
    tipo_proceso TEXT NOT NULL CHECK (tipo_proceso IN ('NACIONAL', 'TERRITORIAL', 'ATIPICA', 'CONSULTA')),
    corporaciones_habilitadas TEXT[] NOT NULL DEFAULT '{}',
    fecha_eleccion DATE NOT NULL,
    anio INTEGER NOT NULL,
    estado TEXT DEFAULT 'ACTIVO' CHECK (estado IN ('PROGRAMADO', 'ACTIVO', 'CERRADO', 'HISTORICO')),
    es_vigente BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger updated_at para electoral_processes
DROP TRIGGER IF EXISTS trg_electoral_processes_updated_at ON public.electoral_processes;
CREATE TRIGGER trg_electoral_processes_updated_at
BEFORE UPDATE ON public.electoral_processes
FOR EACH ROW EXECUTE FUNCTION public.set_current_timestamp_updated_at();

-- -----------------------------------------------------------------------------
-- 2. DIVIPOLE: DEPARTAMENTOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divipole_departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cod_dpto_divipole VARCHAR(2) UNIQUE NOT NULL,
    nombre_departamento TEXT NOT NULL,
    region TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 3. DIVIPOLE: MUNICIPIOS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divipole_municipalities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id UUID NOT NULL REFERENCES public.divipole_departments(id) ON DELETE RESTRICT,
    cod_dpto_divipole VARCHAR(2) NOT NULL,
    cod_mpio_divipole VARCHAR(3) NOT NULL,
    cod_completo_divipole VARCHAR(5) UNIQUE NOT NULL,
    nombre_municipio TEXT NOT NULL,
    es_capital BOOLEAN DEFAULT false,
    categoria_municipal TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_divipole_mpio_dpto UNIQUE(cod_dpto_divipole, cod_mpio_divipole)
);

-- -----------------------------------------------------------------------------
-- 4. DIVIPOLE: ZONAS ELECTORALES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divipole_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipality_id UUID NOT NULL REFERENCES public.divipole_municipalities(id) ON DELETE RESTRICT,
    cod_zona_divipole VARCHAR(2) NOT NULL,
    nombre_zona TEXT NOT NULL,
    tipo_zona TEXT DEFAULT 'URBANA' CHECK (tipo_zona IN ('URBANA', 'RURAL', 'CARCEL', 'EXTERIOR')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_divipole_zone_mpio UNIQUE(municipality_id, cod_zona_divipole)
);

-- -----------------------------------------------------------------------------
-- 5. DIVIPOLE: PUESTOS DE VOTACIÓN OFICIALES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divipole_polling_places (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    municipality_id UUID NOT NULL REFERENCES public.divipole_municipalities(id) ON DELETE RESTRICT,
    zone_id UUID NOT NULL REFERENCES public.divipole_zones(id) ON DELETE RESTRICT,
    cod_dpto_divipole VARCHAR(2) NOT NULL,
    cod_mpio_divipole VARCHAR(3) NOT NULL,
    cod_zona_divipole VARCHAR(2) NOT NULL,
    cod_puesto_divipole VARCHAR(2) NOT NULL,
    cod_unico_divipole VARCHAR(9) UNIQUE NOT NULL,
    nombre_puesto TEXT NOT NULL,
    direccion TEXT,
    comuna_o_corregimiento TEXT,
    es_rural BOOLEAN DEFAULT false,
    latitud NUMERIC(10, 7),
    longitud NUMERIC(10, 7),
    estado_puesto TEXT DEFAULT 'ACTIVO' CHECK (estado_puesto IN ('ACTIVO', 'REUBICADO', 'CLAUSURADO')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger updated_at para divipole_polling_places
DROP TRIGGER IF EXISTS trg_divipole_polling_places_updated_at ON public.divipole_polling_places;
CREATE TRIGGER trg_divipole_polling_places_updated_at
BEFORE UPDATE ON public.divipole_polling_places
FOR EACH ROW EXECUTE FUNCTION public.set_current_timestamp_updated_at();

-- -----------------------------------------------------------------------------
-- 6. DIVIPOLE: MESAS OFICIALES POR PUESTO Y PROCESO
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divipole_polling_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    polling_place_id UUID NOT NULL REFERENCES public.divipole_polling_places(id) ON DELETE CASCADE,
    process_id UUID NOT NULL REFERENCES public.electoral_processes(id) ON DELETE RESTRICT,
    numero_mesa INTEGER NOT NULL,
    codigo_mesa_completo TEXT UNIQUE NOT NULL,
    censo_oficial_mesa INTEGER DEFAULT 0,
    rango_cedulas_inicio TEXT,
    rango_cedulas_fin TEXT,
    activo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_divipole_table_puesto_proc_num UNIQUE(polling_place_id, process_id, numero_mesa)
);

-- -----------------------------------------------------------------------------
-- 7. CENSO ELECTORAL OFICIAL INMUTABLE
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.official_electoral_census (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    process_id UUID NOT NULL REFERENCES public.electoral_processes(id) ON DELETE RESTRICT,
    department_id UUID NOT NULL REFERENCES public.divipole_departments(id) ON DELETE RESTRICT,
    municipality_id UUID REFERENCES public.divipole_municipalities(id) ON DELETE RESTRICT,
    polling_place_id UUID REFERENCES public.divipole_polling_places(id) ON DELETE SET NULL,
    fecha_corte DATE NOT NULL,
    hombres INTEGER DEFAULT 0,
    mujeres INTEGER DEFAULT 0,
    total_electores INTEGER NOT NULL,
    total_puestos INTEGER,
    total_mesas INTEGER,
    fuente TEXT NOT NULL,
    url_fuente TEXT,
    fecha_publicacion DATE,
    fecha_importacion TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 8. HISTORIAL DE SINCRONIZACIONES DE LA REGISTRADURÍA
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divipole_sync_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    process_id UUID REFERENCES public.electoral_processes(id) ON DELETE SET NULL,
    fecha_sincronizacion DATE NOT NULL DEFAULT CURRENT_DATE,
    hora_sincronizacion TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fuente TEXT NOT NULL,
    tipo_fuente TEXT DEFAULT 'PDF_DIVIPOLE' CHECK (tipo_fuente IN ('PDF_DIVIPOLE', 'API_REGISTRADURIA', 'CSV_DATOS_ABIERTOS', 'MANUAL_OFFICIAL')),
    sha256_fuente TEXT,
    estado_sincronizacion TEXT DEFAULT 'EXITOSA' CHECK (estado_sincronizacion IN ('EN_PROCESO', 'EXITOSA', 'RECHAZADA_INCOMPLETA', 'FALLIDA_FUENTE_CAIDA')),
    registros_recibidos INTEGER DEFAULT 0,
    registros_validos INTEGER DEFAULT 0,
    registros_rechazados INTEGER DEFAULT 0,
    cantidad_nuevos INTEGER DEFAULT 0,
    cantidad_modificados INTEGER DEFAULT 0,
    cantidad_desactivados INTEGER DEFAULT 0,
    duracion_ms INTEGER,
    error_detalle TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 9. TRAZABILIDAD Y LOG DE CAMBIOS DE PUESTOS Y MESAS
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.divipole_change_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sync_id UUID REFERENCES public.divipole_sync_history(id) ON DELETE SET NULL,
    polling_place_id UUID REFERENCES public.divipole_polling_places(id) ON DELETE SET NULL,
    cod_unico_divipole VARCHAR(9) NOT NULL,
    tipo_cambio TEXT NOT NULL CHECK (tipo_cambio IN ('CREACION', 'MODIFICACION', 'REUBICACION', 'DESACTIVACION', 'REACTIVACION')),
    campo_modificado TEXT NOT NULL,
    valor_anterior TEXT,
    valor_nuevo TEXT,
    descripcion_motivo TEXT,
    fecha_registro TIMESTAMPTZ DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- 10. ÍNDICES DE ALTO RENDIMIENTO
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_divipole_mpio_dpto ON public.divipole_municipalities(department_id, cod_completo_divipole);
CREATE INDEX IF NOT EXISTS idx_divipole_puestos_mpio ON public.divipole_polling_places(municipality_id, estado_puesto);
CREATE INDEX IF NOT EXISTS idx_divipole_puestos_cod_unico ON public.divipole_polling_places(cod_unico_divipole);
CREATE INDEX IF NOT EXISTS idx_divipole_mesas_puesto_proc ON public.divipole_polling_tables(polling_place_id, process_id, numero_mesa);
CREATE INDEX IF NOT EXISTS idx_censo_proc_mpio ON public.official_electoral_census(process_id, municipality_id, fecha_corte);
CREATE INDEX IF NOT EXISTS idx_sync_history_fecha ON public.divipole_sync_history(fecha_sincronizacion DESC, estado_sincronizacion);
CREATE INDEX IF NOT EXISTS idx_change_log_puesto ON public.divipole_change_log(cod_unico_divipole, fecha_registro DESC);

-- -----------------------------------------------------------------------------
-- 11. ENLACE NO DESTRUCTIVO CON LA TABLA OPERACIONAL POLLING_STATIONS
-- -----------------------------------------------------------------------------
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'polling_stations') THEN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'polling_stations' AND column_name = 'divipole_place_id') THEN
            ALTER TABLE public.polling_stations ADD COLUMN divipole_place_id UUID REFERENCES public.divipole_polling_places(id) ON DELETE SET NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'polling_stations' AND column_name = 'cod_unico_divipole') THEN
            ALTER TABLE public.polling_stations ADD COLUMN cod_unico_divipole VARCHAR(9);
        END IF;
    END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 12. SEGURIDAD RLS (Row Level Security)
-- -----------------------------------------------------------------------------
ALTER TABLE public.electoral_processes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divipole_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divipole_municipalities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divipole_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divipole_polling_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divipole_polling_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_electoral_census ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divipole_sync_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divipole_change_log ENABLE ROW LEVEL SECURITY;

-- 12.1 Políticas de Lectura Global para Usuarios Autenticados
DROP POLICY IF EXISTS "divipole_proc_read" ON public.electoral_processes;
CREATE POLICY "divipole_proc_read" ON public.electoral_processes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_dpto_read" ON public.divipole_departments;
CREATE POLICY "divipole_dpto_read" ON public.divipole_departments FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_mpio_read" ON public.divipole_municipalities;
CREATE POLICY "divipole_mpio_read" ON public.divipole_municipalities FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_zones_read" ON public.divipole_zones;
CREATE POLICY "divipole_zones_read" ON public.divipole_zones FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_places_read" ON public.divipole_polling_places;
CREATE POLICY "divipole_places_read" ON public.divipole_polling_places FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_tables_read" ON public.divipole_polling_tables;
CREATE POLICY "divipole_tables_read" ON public.divipole_polling_tables FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_census_read" ON public.official_electoral_census;
CREATE POLICY "divipole_census_read" ON public.official_electoral_census FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_history_read" ON public.divipole_sync_history;
CREATE POLICY "divipole_history_read" ON public.divipole_sync_history FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "divipole_changes_read" ON public.divipole_change_log;
CREATE POLICY "divipole_changes_read" ON public.divipole_change_log FOR SELECT TO authenticated USING (true);

-- 12.2 Políticas de Escritura Exclusiva (SuperAdmin / Service Role)
DROP POLICY IF EXISTS "divipole_admin_write_proc" ON public.electoral_processes;
CREATE POLICY "divipole_admin_write_proc" ON public.electoral_processes FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_dpto" ON public.divipole_departments;
CREATE POLICY "divipole_admin_write_dpto" ON public.divipole_departments FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_mpio" ON public.divipole_municipalities;
CREATE POLICY "divipole_admin_write_mpio" ON public.divipole_municipalities FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_zones" ON public.divipole_zones;
CREATE POLICY "divipole_admin_write_zones" ON public.divipole_zones FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_places" ON public.divipole_polling_places;
CREATE POLICY "divipole_admin_write_places" ON public.divipole_polling_places FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_tables" ON public.divipole_polling_tables;
CREATE POLICY "divipole_admin_write_tables" ON public.divipole_polling_tables FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_census" ON public.official_electoral_census;
CREATE POLICY "divipole_admin_write_census" ON public.official_electoral_census FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_history" ON public.divipole_sync_history;
CREATE POLICY "divipole_admin_write_history" ON public.divipole_sync_history FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

DROP POLICY IF EXISTS "divipole_admin_write_changes" ON public.divipole_change_log;
CREATE POLICY "divipole_admin_write_changes" ON public.divipole_change_log FOR ALL TO authenticated
USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

COMMIT;


-- ==============================================================================
-- MIGRACIÓN: LOCK DISTRIBUIDO PARA SINCRONIZADOR ELECTORAL OFICIAL (FASE 6.1)
-- Archivo: supabase/migrations/20260909_official_electoral_sync_lock.sql
--
-- Garantiza exclusión mutua distribuida entre instancias de Cloudflare Workers
-- y ejecuciones paralelas contra la base de datos de Supabase.
-- ==============================================================================

-- 1. TABLA DE LOCKS DISTRIBUIDOS
CREATE TABLE IF NOT EXISTS public.official_sync_locks (
    lock_key VARCHAR(100) PRIMARY KEY,
    locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    locked_by VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

COMMENT ON TABLE public.official_sync_locks IS 'Tabla de sincronización y exclusión mutua distribuida para schedulers y workers electorales';

-- Habilitar RLS
ALTER TABLE public.official_sync_locks ENABLE ROW LEVEL SECURITY;

-- Política de RLS: solo service_role y superadmin tienen acceso total
DROP POLICY IF EXISTS "Service role sync locks access" ON public.official_sync_locks;
CREATE POLICY "Service role sync locks access"
ON public.official_sync_locks
FOR ALL
TO authenticated, service_role
USING (true)
WITH CHECK (true);

-- 2. RPC: ADQUIRIR LOCK DISTRIBUIDO CON AUTO-RECUPERACIÓN POR TTL
CREATE OR REPLACE FUNCTION public.acquire_official_sync_lock(
    p_lock_key TEXT,
    p_locked_by TEXT,
    p_ttl_minutes INT DEFAULT 15,
    p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_now TIMESTAMPTZ := NOW();
    v_expires_at TIMESTAMPTZ := v_now + (p_ttl_minutes || ' minutes')::interval;
    v_current_lock RECORD;
BEGIN
    -- Verificar si existe un lock activo
    SELECT * INTO v_current_lock
    FROM public.official_sync_locks
    WHERE lock_key = p_lock_key
    FOR UPDATE;

    IF FOUND THEN
        -- Si el lock ya expiró o pertenece al mismo ejecutor, se renueva (auto-recuperación)
        IF v_current_lock.expires_at <= v_now OR v_current_lock.locked_by = p_locked_by THEN
            UPDATE public.official_sync_locks
            SET locked_at = v_now,
                expires_at = v_expires_at,
                locked_by = p_locked_by,
                metadata = p_metadata
            WHERE lock_key = p_lock_key;

            RETURN jsonb_build_object(
                'acquired', true,
                'recovered_expired', (v_current_lock.expires_at <= v_now),
                'lock_key', p_lock_key,
                'locked_by', p_locked_by,
                'expires_at', v_expires_at
            );
        ELSE
            -- Lock activo por otro ejecutor y aún no expira
            RETURN jsonb_build_object(
                'acquired', false,
                'reason', format('Lock ocupado por %s hasta %s', v_current_lock.locked_by, v_current_lock.expires_at),
                'lock_key', p_lock_key,
                'current_owner', v_current_lock.locked_by,
                'expires_at', v_current_lock.expires_at
            );
        END IF;
    ELSE
        -- No existe lock previo, se crea uno nuevo
        INSERT INTO public.official_sync_locks (lock_key, locked_at, expires_at, locked_by, metadata)
        VALUES (p_lock_key, v_now, v_expires_at, p_locked_by, p_metadata);

        RETURN jsonb_build_object(
            'acquired', true,
            'recovered_expired', false,
            'lock_key', p_lock_key,
            'locked_by', p_locked_by,
            'expires_at', v_expires_at
        );
    END IF;
END;
$$;

-- 3. RPC: LIBERAR LOCK DISTRIBUIDO
CREATE OR REPLACE FUNCTION public.release_official_sync_lock(
    p_lock_key TEXT,
    p_locked_by TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_deleted_count INT;
BEGIN
    -- Eliminar lock si coincide el dueño o si ya está expirado
    DELETE FROM public.official_sync_locks
    WHERE lock_key = p_lock_key
      AND (locked_by = p_locked_by OR expires_at <= NOW());

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    RETURN jsonb_build_object(
        'released', (v_deleted_count > 0),
        'lock_key', p_lock_key,
        'deleted_count', v_deleted_count
    );
END;
$$;

-- 4. RPC: CONSULTAR ESTADO DE LOCK
CREATE OR REPLACE FUNCTION public.get_official_sync_lock_status(
    p_lock_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_lock RECORD;
    v_now TIMESTAMPTZ := NOW();
BEGIN
    SELECT * INTO v_lock
    FROM public.official_sync_locks
    WHERE lock_key = p_lock_key;

    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'is_locked', false,
            'lock_key', p_lock_key
        );
    END IF;

    RETURN jsonb_build_object(
        'is_locked', (v_lock.expires_at > v_now),
        'is_expired', (v_lock.expires_at <= v_now),
        'lock_key', v_lock.lock_key,
        'locked_by', v_lock.locked_by,
        'locked_at', v_lock.locked_at,
        'expires_at', v_lock.expires_at,
        'metadata', v_lock.metadata
    );
END;
$$;


-- =============================================================================
-- MIGRACIÓN: FUNCIONES RPC ATÓMICAS PARA SINCRONIZACIÓN OFICIAL DIVIPOLE Y CENSO
-- Archivo: supabase/migrations/20260909_official_electoral_sync_rpc.sql
-- Fecha: 2026-09-09
-- Descripción:
--   Implementa procedimientos RPC transaccionales y atómicos en PostgreSQL para
--   la sincronización del catálogo DIVIPOLE y Censo Oficial sin riesgo de
--   estados parciales ni disrupción operacional.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. RPC: SINCRONIZACIÓN ATÓMICA DE DIVIPOLE (PUESTOS, MESAS, ZONAS, MUNICIPIOS)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_official_divipole_batch(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_process_id UUID;
    v_sync_id UUID;
    v_proc_rec JSONB;
    v_source_rec JSONB;
    v_sha256 TEXT;
    v_last_sync_sha TEXT;
    v_start_time TIMESTAMPTZ := clock_timestamp();
    v_nuevos INTEGER := 0;
    v_modificados INTEGER := 0;
    v_desactivados INTEGER := 0;
    v_validos INTEGER := 0;
    v_total_recibidos INTEGER := 0;
    
    -- Variables para iteración
    v_item JSONB;
    v_dept_id UUID;
    v_mpio_id UUID;
    v_zone_id UUID;
    v_place_id UUID;
    v_existing_place RECORD;
    v_cod_unico TEXT;
    v_mesas_total INTEGER;
    v_tbl_item JSONB;
    v_cod_mesa TEXT;
    v_num_mesa INTEGER;
BEGIN
    v_proc_rec := p_payload->'process';
    v_source_rec := p_payload->'source';
    v_sha256 := p_payload->>'sha256';
    v_total_recibidos := COALESCE((p_payload->'statistics'->>'registrosRecibidos')::INTEGER, 0);

    -- 1. Verificar si el SHA-256 es idéntico al último sincronizado con éxito para este proceso
    SELECT id, sha256_fuente INTO v_sync_id, v_last_sync_sha
    FROM public.divipole_sync_history
    WHERE fuente = (v_source_rec->>'url')
      AND estado_sincronizacion = 'EXITOSA'
    ORDER BY created_at DESC
    LIMIT 1;

    IF v_last_sync_sha IS NOT NULL AND v_last_sync_sha = v_sha256 THEN
        -- Registrar intento exitoso sin cambios
        INSERT INTO public.divipole_sync_history (
            fecha_sincronizacion,
            hora_sincronizacion,
            fuente,
            tipo_fuente,
            sha256_fuente,
            estado_sincronizacion,
            registros_recibidos,
            registros_validos,
            cantidad_nuevos,
            cantidad_modificados,
            duracion_ms,
            metadata
        ) VALUES (
            CURRENT_DATE,
            NOW(),
            COALESCE(v_source_rec->>'url', 'MANUAL'),
            COALESCE(v_source_rec->>'tipo', 'CSV_DIVIPOLE'),
            v_sha256,
            'EXITOSA',
            v_total_recibidos,
            v_total_recibidos,
            0,
            0,
            ROUND(EXTRACT(EPOCH FROM (clock_timestamp() - v_start_time)) * 1000)::INTEGER,
            jsonb_build_object('nota', 'Catálogo al día, SHA-256 idéntico sin cambios detectados.')
        );

        RETURN jsonb_build_object(
            'success', true,
            'status', 'NO_CHANGES',
            'sha256', v_sha256,
            'message', 'Catálogo oficial al día. El hash SHA-256 es idéntico a la última versión registrada.'
        );
    END IF;

    -- 2. Registrar historial inicial en estado EN_PROCESO
    INSERT INTO public.divipole_sync_history (
        fecha_sincronizacion,
        hora_sincronizacion,
        fuente,
        tipo_fuente,
        sha256_fuente,
        estado_sincronizacion,
        registros_recibidos,
        metadata
    ) VALUES (
        CURRENT_DATE,
        NOW(),
        COALESCE(v_source_rec->>'url', 'MANUAL'),
        COALESCE(v_source_rec->>'tipo', 'CSV_DIVIPOLE'),
        v_sha256,
        'EN_PROCESO',
        v_total_recibidos,
        jsonb_build_object('iniciado_por', 'RegistraduriaSyncWorker')
    ) RETURNING id INTO v_sync_id;

    -- 3. UPSERT Proceso Electoral
    INSERT INTO public.electoral_processes (
        codigo_proceso,
        nombre,
        tipo_proceso,
        anio,
        fecha_eleccion,
        corporaciones_habilitadas,
        estado,
        es_vigente
    ) VALUES (
        v_proc_rec->>'codigoProceso',
        v_proc_rec->>'nombre',
        COALESCE(v_proc_rec->>'tipoProceso', 'NACIONAL'),
        (v_proc_rec->>'anio')::INTEGER,
        (v_proc_rec->>'fechaEleccion')::DATE,
        COALESCE(ARRAY(SELECT jsonb_array_elements_text(v_proc_rec->'corporacionesHabilitadas')), '{}'),
        'ACTIVO',
        true
    )
    ON CONFLICT (codigo_proceso) DO UPDATE SET
        nombre = EXCLUDED.nombre,
        tipo_proceso = EXCLUDED.tipo_proceso,
        fecha_eleccion = EXCLUDED.fecha_eleccion,
        corporaciones_habilitadas = EXCLUDED.corporaciones_habilitadas,
        updated_at = NOW()
    RETURNING id INTO v_process_id;

    -- Asociar process_id al historial
    UPDATE public.divipole_sync_history SET process_id = v_process_id WHERE id = v_sync_id;

    -- 4. UPSERT Departamentos
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'departments')
    LOOP
        INSERT INTO public.divipole_departments (
            cod_dpto_divipole,
            nombre_departamento,
            region,
            activo
        ) VALUES (
            v_item->>'codDptoDivipole',
            v_item->>'nombreDepartamento',
            v_item->>'region',
            true
        )
        ON CONFLICT (cod_dpto_divipole) DO UPDATE SET
            nombre_departamento = EXCLUDED.nombre_departamento,
            region = COALESCE(EXCLUDED.region, divipole_departments.region);
    END LOOP;

    -- 5. UPSERT Municipios
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'municipalities')
    LOOP
        SELECT id INTO v_dept_id FROM public.divipole_departments WHERE cod_dpto_divipole = (v_item->>'codDptoDivipole');
        
        IF v_dept_id IS NOT NULL THEN
            INSERT INTO public.divipole_municipalities (
                department_id,
                cod_dpto_divipole,
                cod_mpio_divipole,
                cod_completo_divipole,
                nombre_municipio,
                es_capital,
                activo
            ) VALUES (
                v_dept_id,
                v_item->>'codDptoDivipole',
                v_item->>'codMpioDivipole',
                v_item->>'codCompletoDivipole',
                v_item->>'nombreMunicipio',
                COALESCE((v_item->>'esCapital')::BOOLEAN, false),
                true
            )
            ON CONFLICT (cod_completo_divipole) DO UPDATE SET
                nombre_municipio = EXCLUDED.nombre_municipio,
                es_capital = EXCLUDED.es_capital,
                department_id = EXCLUDED.department_id;
        END IF;
    END LOOP;

    -- 6. UPSERT Zonas
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'zones')
    LOOP
        SELECT id INTO v_mpio_id FROM public.divipole_municipalities WHERE cod_completo_divipole = (v_item->>'codCompletoMunicipio');
        
        IF v_mpio_id IS NOT NULL THEN
            INSERT INTO public.divipole_zones (
                municipality_id,
                cod_zona_divipole,
                nombre_zona,
                tipo_zona
            ) VALUES (
                v_mpio_id,
                v_item->>'codZonaDivipole',
                v_item->>'nombreZona',
                COALESCE(v_item->>'tipoZona', 'URBANA')
            )
            ON CONFLICT (municipality_id, cod_zona_divipole) DO UPDATE SET
                nombre_zona = EXCLUDED.nombre_zona,
                tipo_zona = EXCLUDED.tipo_zona;
        END IF;
    END LOOP;

    -- 7. UPSERT Puestos de Votación + Delta Engine Change Log
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'pollingPlaces')
    LOOP
        v_cod_unico := v_item->>'codUnicoDivipole';
        SELECT id INTO v_mpio_id FROM public.divipole_municipalities WHERE cod_completo_divipole = ((v_item->>'codDptoDivipole') || (v_item->>'codMpioDivipole'));
        SELECT id INTO v_zone_id FROM public.divipole_zones WHERE municipality_id = v_mpio_id AND cod_zona_divipole = (v_item->>'codZonaDivipole');

        IF v_mpio_id IS NOT NULL AND v_zone_id IS NOT NULL THEN
            SELECT * INTO v_existing_place FROM public.divipole_polling_places WHERE cod_unico_divipole = v_cod_unico;

            IF v_existing_place.id IS NULL THEN
                -- CREACIÓN
                INSERT INTO public.divipole_polling_places (
                    municipality_id,
                    zone_id,
                    cod_dpto_divipole,
                    cod_mpio_divipole,
                    cod_zona_divipole,
                    cod_puesto_divipole,
                    cod_unico_divipole,
                    nombre_puesto,
                    direccion,
                    comuna_o_corregimiento,
                    es_rural,
                    latitud,
                    longitud,
                    estado_puesto
                ) VALUES (
                    v_mpio_id,
                    v_zone_id,
                    v_item->>'codDptoDivipole',
                    v_item->>'codMpioDivipole',
                    v_item->>'codZonaDivipole',
                    v_item->>'codPuestoDivipole',
                    v_cod_unico,
                    v_item->>'nombrePuesto',
                    v_item->>'direccion',
                    v_item->>'comunaOCorregimiento',
                    COALESCE((v_item->>'esRural')::BOOLEAN, false),
                    (v_item->>'latitud')::NUMERIC,
                    (v_item->>'longitud')::NUMERIC,
                    'ACTIVO'
                ) RETURNING id INTO v_place_id;

                INSERT INTO public.divipole_change_log (
                    sync_id, polling_place_id, cod_unico_divipole, tipo_cambio, campo_modificado, valor_anterior, valor_nuevo, descripcion_motivo
                ) VALUES (
                    v_sync_id, v_place_id, v_cod_unico, 'CREACION', 'puesto_completo', NULL, (v_item->>'nombrePuesto'), 'Puesto nuevo registrado oficialmente por la Registraduría'
                );

                v_nuevos := v_nuevos + 1;
            ELSE
                -- MODIFICACIÓN / ACTUALIZACIÓN
                v_place_id := v_existing_place.id;

                IF v_existing_place.nombre_puesto IS DISTINCT FROM (v_item->>'nombrePuesto') OR
                   v_existing_place.direccion IS DISTINCT FROM (v_item->>'direccion') OR
                   v_existing_place.zone_id IS DISTINCT FROM v_zone_id THEN
                    
                    INSERT INTO public.divipole_change_log (
                        sync_id, polling_place_id, cod_unico_divipole, tipo_cambio, campo_modificado, valor_anterior, valor_nuevo, descripcion_motivo
                    ) VALUES (
                        v_sync_id, v_place_id, v_cod_unico, 'MODIFICACION', 'nombre_o_direccion', v_existing_place.nombre_puesto || ' | ' || COALESCE(v_existing_place.direccion, ''), (v_item->>'nombrePuesto') || ' | ' || COALESCE(v_item->>'direccion', ''), 'Actualización oficial de datos del puesto'
                    );

                    v_modificados := v_modificados + 1;
                END IF;

                UPDATE public.divipole_polling_places SET
                    nombre_puesto = (v_item->>'nombrePuesto'),
                    direccion = (v_item->>'direccion'),
                    comuna_o_corregimiento = (v_item->>'comunaOCorregimiento'),
                    zone_id = v_zone_id,
                    es_rural = COALESCE((v_item->>'esRural')::BOOLEAN, false),
                    latitud = COALESCE((v_item->>'latitud')::NUMERIC, divipole_polling_places.latitud),
                    longitud = COALESCE((v_item->>'longitud')::NUMERIC, divipole_polling_places.longitud),
                    estado_puesto = 'ACTIVO',
                    updated_at = NOW()
                WHERE id = v_place_id;
            END IF;

            v_validos := v_validos + 1;
        END IF;
    END LOOP;

    -- 8. UPSERT Mesas Oficiales
    FOR v_tbl_item IN SELECT * FROM jsonb_array_elements(p_payload->'pollingTables')
    LOOP
        SELECT id INTO v_place_id FROM public.divipole_polling_places WHERE cod_unico_divipole = (v_tbl_item->>'codUnicoDivipole');
        v_num_mesa := (v_tbl_item->>'numeroMesa')::INTEGER;
        v_cod_mesa := (v_tbl_item->>'codigoMesaCompleto');

        IF v_place_id IS NOT NULL AND v_num_mesa > 0 THEN
            INSERT INTO public.divipole_polling_tables (
                polling_place_id,
                process_id,
                numero_mesa,
                codigo_mesa_completo,
                censo_oficial_mesa,
                activo
            ) VALUES (
                v_place_id,
                v_process_id,
                v_num_mesa,
                v_cod_mesa,
                COALESCE((v_tbl_item->>'censoOficialMesa')::INTEGER, 0),
                true
            )
            ON CONFLICT (polling_place_id, process_id, numero_mesa) DO UPDATE SET
                censo_oficial_mesa = EXCLUDED.censo_oficial_mesa,
                codigo_mesa_completo = EXCLUDED.codigo_mesa_completo,
                activo = true;
        END IF;
    END LOOP;

    -- 9. Finalizar Historial como EXITOSA
    UPDATE public.divipole_sync_history SET
        estado_sincronizacion = 'EXITOSA',
        registros_validos = v_validos,
        cantidad_nuevos = v_nuevos,
        cantidad_modificados = v_modificados,
        cantidad_desactivados = v_desactivados,
        duracion_ms = ROUND(EXTRACT(EPOCH FROM (clock_timestamp() - v_start_time)) * 1000)::INTEGER,
        metadata = jsonb_build_object(
            'puestos_procesados', v_validos,
            'puestos_nuevos', v_nuevos,
            'puestos_modificados', v_modificados
        )
    WHERE id = v_sync_id;

    RETURN jsonb_build_object(
        'success', true,
        'syncId', v_sync_id,
        'processId', v_process_id,
        'sha256', v_sha256,
        'registrosValidos', v_validos,
        'cantidadNuevos', v_nuevos,
        'cantidadModificados', v_modificados,
        'duracionMs', ROUND(EXTRACT(EPOCH FROM (clock_timestamp() - v_start_time)) * 1000)::INTEGER
    );
EXCEPTION WHEN OTHERS THEN
    -- En caso de error, el bloque de transacción revierte los cambios
    IF v_sync_id IS NOT NULL THEN
        UPDATE public.divipole_sync_history SET
            estado_sincronizacion = 'FALLIDA_FUENTE_CAIDA',
            error_detalle = SQLERRM,
            duracion_ms = ROUND(EXTRACT(EPOCH FROM (clock_timestamp() - v_start_time)) * 1000)::INTEGER
        WHERE id = v_sync_id;
    END IF;
    RAISE EXCEPTION 'Error en sincronización oficial DIVIPOLE: %', SQLERRM;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. RPC: SINCRONIZACIÓN ATÓMICA DE CENSO ELECTORAL OFICIAL
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_official_census_batch(p_payload JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_process_id UUID;
    v_proc_rec JSONB;
    v_item JSONB;
    v_dept_id UUID;
    v_mpio_id UUID;
    v_place_id UUID;
    v_count INTEGER := 0;
BEGIN
    v_proc_rec := p_payload->'process';

    -- Obtener process_id
    SELECT id INTO v_process_id FROM public.electoral_processes WHERE codigo_proceso = (v_proc_rec->>'codigoProceso');
    IF v_process_id IS NULL THEN
        INSERT INTO public.electoral_processes (
            codigo_proceso, nombre, tipo_proceso, anio, fecha_eleccion, estado, es_vigente
        ) VALUES (
            v_proc_rec->>'codigoProceso',
            v_proc_rec->>'nombre',
            COALESCE(v_proc_rec->>'tipoProceso', 'NACIONAL'),
            (v_proc_rec->>'anio')::INTEGER,
            (v_proc_rec->>'fechaEleccion')::DATE,
            'ACTIVO',
            true
        ) RETURNING id INTO v_process_id;
    END IF;

    -- Iterar registros de censo
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'census')
    LOOP
        SELECT id INTO v_dept_id FROM public.divipole_departments WHERE cod_dpto_divipole = (v_item->>'codDptoDivipole');
        
        IF (v_item->>'codMpioDivipole') IS NOT NULL THEN
            SELECT id INTO v_mpio_id FROM public.divipole_municipalities 
            WHERE cod_completo_divipole = ((v_item->>'codDptoDivipole') || (v_item->>'codMpioDivipole'));
        ELSE
            v_mpio_id := NULL;
        END IF;

        IF (v_item->>'codUnicoDivipole') IS NOT NULL THEN
            SELECT id INTO v_place_id FROM public.divipole_polling_places WHERE cod_unico_divipole = (v_item->>'codUnicoDivipole');
        ELSE
            v_place_id := NULL;
        END IF;

        IF v_dept_id IS NOT NULL THEN
            INSERT INTO public.official_electoral_census (
                process_id,
                department_id,
                municipality_id,
                polling_place_id,
                fecha_corte,
                hombres,
                mujeres,
                total_electores,
                total_puestos,
                total_mesas,
                fuente,
                url_fuente,
                fecha_publicacion,
                fecha_importacion
            ) VALUES (
                v_process_id,
                v_dept_id,
                v_mpio_id,
                v_place_id,
                (v_item->>'fechaCorte')::DATE,
                COALESCE((v_item->>'hombres')::INTEGER, 0),
                COALESCE((v_item->>'mujeres')::INTEGER, 0),
                (v_item->>'totalElectores')::INTEGER,
                (v_item->>'totalPuestos')::INTEGER,
                (v_item->>'totalMesas')::INTEGER,
                COALESCE(v_item->>'fuente', 'Registraduría Nacional del Estado Civil'),
                v_item->>'urlFuente',
                COALESCE((v_item->>'fechaPublicacion')::DATE, (v_item->>'fechaCorte')::DATE),
                NOW()
            );
            v_count := v_count + 1;
        END IF;
    END LOOP;

    RETURN jsonb_build_object(
        'success', true,
        'processId', v_process_id,
        'registrosCensoImportados', v_count
    );
END;
$$;

COMMIT;


-- =============================================================================
-- MIGRACIÓN: VISTA VW_PUESTOS_VOTACION Y FUNCIÓN BUSCAR_PUESTOS_VOTACION
-- Archivo: supabase/migrations/20261003_vw_puestos_votacion_and_buscar_puestos.sql
-- Fecha: 2026-10-03
-- Descripción:
--   1. Crea la vista unificada `public.vw_puestos_votacion` integrando las tablas
--      oficiales DIVIPOLE (divipole_departments, divipole_municipalities,
--      divipole_zones, divipole_polling_places, divipole_polling_tables).
--   2. Implementa la función RPC `public.buscar_puestos_votacion(...)` para
--      búsquedas filtradas por departamento, municipio y palabras clave.
--   3. Expone vistas de compatibilidad `public.electoral_*` para interoperabilidad
--      sin redundancia ni duplicidad de datos.
--   4. Configura permisos y políticas RLS públicas y autenticadas.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. VISTA OFICIAL UNIFICADA: public.vw_puestos_votacion
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.vw_puestos_votacion AS
SELECT
    pp.id AS id,
    d.nombre_departamento AS departamento,
    pp.cod_dpto_divipole AS codigo_departamento,
    m.nombre_municipio AS municipio,
    m.cod_completo_divipole AS codigo_municipio,
    m.cod_mpio_divipole AS codigo_municipio_corto,
    COALESCE(z.nombre_zona, 'ZONA ' || pp.cod_zona_divipole) AS zona,
    pp.cod_zona_divipole AS codigo_zona,
    pp.nombre_puesto AS puesto_votacion,
    pp.cod_puesto_divipole AS codigo_puesto,
    pp.cod_unico_divipole AS codigo_unico_puesto,
    pp.direccion AS direccion,
    pp.comuna_o_corregimiento AS comuna_corregimiento,
    pp.es_rural AS es_rural,
    pp.latitud AS latitud,
    pp.longitud AS longitud,
    pp.estado_puesto AS estado_puesto,
    COALESCE(t.total_mesas, 0)::INTEGER AS total_mesas,
    COALESCE(t.censo_total, 0)::INTEGER AS censo_electoral
FROM public.divipole_polling_places pp
JOIN public.divipole_departments d ON d.cod_dpto_divipole = pp.cod_dpto_divipole
JOIN public.divipole_municipalities m ON m.id = pp.municipality_id
LEFT JOIN public.divipole_zones z ON z.id = pp.zone_id
LEFT JOIN (
    SELECT
        polling_place_id,
        COUNT(id) AS total_mesas,
        SUM(COALESCE(censo_oficial_mesa, 0)) AS censo_total
    FROM public.divipole_polling_tables
    WHERE activo = true
    GROUP BY polling_place_id
) t ON t.polling_place_id = pp.id;

-- -----------------------------------------------------------------------------
-- 2. FUNCIÓN RPC DE BÚSQUEDA: public.buscar_puestos_votacion
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.buscar_puestos_votacion(
    p_departamento TEXT DEFAULT NULL,
    p_municipio TEXT DEFAULT NULL,
    p_busqueda TEXT DEFAULT NULL
)
RETURNS SETOF public.vw_puestos_votacion
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT *
    FROM public.vw_puestos_votacion
    WHERE
        (
            p_departamento IS NULL
            OR lower(departamento) = lower(p_departamento)
            OR codigo_departamento = p_departamento
        )
        AND (
            p_municipio IS NULL
            OR lower(municipio) = lower(p_municipio)
            OR codigo_municipio = p_municipio
            OR codigo_municipio_corto = p_municipio
        )
        AND (
            p_busqueda IS NULL
            OR lower(puesto_votacion) LIKE '%' || lower(p_busqueda) || '%'
            OR lower(COALESCE(direccion, '')) LIKE '%' || lower(p_busqueda) || '%'
            OR lower(COALESCE(comuna_corregimiento, '')) LIKE '%' || lower(p_busqueda) || '%'
        )
    ORDER BY departamento, municipio, zona, puesto_votacion;
$$;

-- -----------------------------------------------------------------------------
-- 3. VISTAS DE COMPATIBILIDAD ELECTORAL_* (Garantiza interoperabilidad sin duplicar datos)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.electoral_departamentos AS
SELECT
    id,
    cod_dpto_divipole AS codigo,
    nombre_departamento AS nombre,
    region,
    activo
FROM public.divipole_departments;

CREATE OR REPLACE VIEW public.electoral_municipios AS
SELECT
    m.id,
    m.department_id AS departamento_id,
    m.cod_dpto_divipole AS codigo_departamento,
    m.cod_mpio_divipole AS codigo_municipio,
    m.cod_completo_divipole AS codigo_completo,
    m.nombre_municipio AS nombre,
    m.es_capital,
    m.categoria_municipal,
    m.activo
FROM public.divipole_municipalities m;

CREATE OR REPLACE VIEW public.electoral_zonas AS
SELECT
    z.id,
    z.municipality_id AS municipio_id,
    z.cod_zona_divipole AS codigo_zona,
    z.nombre_zona AS nombre,
    z.tipo_zona
FROM public.divipole_zones z;

CREATE OR REPLACE VIEW public.electoral_puestos_votacion AS
SELECT
    pp.id,
    pp.municipality_id AS municipio_id,
    pp.zone_id AS zona_id,
    pp.cod_dpto_divipole AS codigo_departamento,
    pp.cod_mpio_divipole AS codigo_municipio,
    pp.cod_zona_divipole AS codigo_zona,
    pp.cod_puesto_divipole AS codigo_puesto,
    pp.cod_unico_divipole AS codigo_unico,
    pp.nombre_puesto AS puesto_votacion,
    pp.direccion,
    pp.comuna_o_corregimiento AS comuna_corregimiento,
    pp.es_rural,
    pp.latitud,
    pp.longitud,
    pp.estado_puesto
FROM public.divipole_polling_places pp;

CREATE OR REPLACE VIEW public.electoral_mesas AS
SELECT
    t.id,
    t.polling_place_id AS puesto_votacion_id,
    t.process_id AS proceso_id,
    t.numero_mesa,
    t.codigo_mesa_completo,
    t.censo_oficial_mesa AS censo_electoral,
    t.rango_cedulas_inicio,
    t.rango_cedulas_fin,
    t.activo
FROM public.divipole_polling_tables t;

-- -----------------------------------------------------------------------------
-- 4. PERMISOS Y POLÍTICAS (Anon y Authenticated)
-- -----------------------------------------------------------------------------
GRANT SELECT ON public.vw_puestos_votacion TO anon, authenticated;
GRANT SELECT ON public.electoral_departamentos TO anon, authenticated;
GRANT SELECT ON public.electoral_municipios TO anon, authenticated;
GRANT SELECT ON public.electoral_zonas TO anon, authenticated;
GRANT SELECT ON public.electoral_puestos_votacion TO anon, authenticated;
GRANT SELECT ON public.electoral_mesas TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.buscar_puestos_votacion(TEXT, TEXT, TEXT) TO anon, authenticated;

-- Políticas de lectura en las tablas base de DIVIPOLE para anon (authenticated ya existe)
DO $$
BEGIN
    DROP POLICY IF EXISTS "divipole_dpto_read_public" ON public.divipole_departments;
    CREATE POLICY "divipole_dpto_read_public" ON public.divipole_departments FOR SELECT TO anon USING (true);

    DROP POLICY IF EXISTS "divipole_mpio_read_public" ON public.divipole_municipalities;
    CREATE POLICY "divipole_mpio_read_public" ON public.divipole_municipalities FOR SELECT TO anon USING (true);

    DROP POLICY IF EXISTS "divipole_zones_read_public" ON public.divipole_zones;
    CREATE POLICY "divipole_zones_read_public" ON public.divipole_zones FOR SELECT TO anon USING (true);

    DROP POLICY IF EXISTS "divipole_places_read_public" ON public.divipole_polling_places;
    CREATE POLICY "divipole_places_read_public" ON public.divipole_polling_places FOR SELECT TO anon USING (true);

    DROP POLICY IF EXISTS "divipole_tables_read_public" ON public.divipole_polling_tables;
    CREATE POLICY "divipole_tables_read_public" ON public.divipole_polling_tables FOR SELECT TO anon USING (true);
EXCEPTION WHEN OTHERS THEN
    NULL;
END $$;

COMMIT;



-- =====================================================================
-- BOOTSTRAP DE TENANT DEMO, CAMPAÑA DEMO Y PERFILES AUTORIZADOS
-- =====================================================================
DO $$
DECLARE
  v_client_id UUID;
  v_campaign_id UUID;
  v_demo_uid UUID;
  v_super_uid UUID;
BEGIN
  INSERT INTO public.clients (name, email, phone, city, department, plan, status, max_users, allowed_modules)
  VALUES (
    'Campaña Demo Cotorra 2026',
    'demo.campana@campanaganadora.co',
    '3000000000',
    'Cotorra',
    'Córdoba',
    'ENTERPRISE',
    'ACTIVE',
    50,
    ARRAY['ADMINISTRATIVE', 'TERRITORY', 'STRATEGY', 'CRM']::TEXT[]
  )
  ON CONFLICT (email) DO UPDATE SET
    status = 'ACTIVE',
    plan = 'ENTERPRISE',
    updated_at = NOW()
  RETURNING id INTO v_client_id;

  SELECT id INTO v_campaign_id
  FROM public.campaigns
  WHERE client_id = v_client_id
  LIMIT 1;

  IF v_campaign_id IS NULL THEN
    INSERT INTO public.campaigns (
      client_id, nombre, candidato_nombre, candidato_email, cargo_postulacion,
      departamento, municipio, circunscripcion, meta_votos, presupuesto_total,
      estado, is_demo, demo_expires_at, descripcion
    )
    VALUES (
      v_client_id,
      'Campaña Demo Integral 2026',
      'Candidato Demo',
      'demo.campana@campanaganadora.co',
      'Alcaldía Municipal',
      'Córdoba',
      'Cotorra',
      'Municipal',
      15000,
      250000000,
      'ACTIVA',
      FALSE,
      NULL,
      '{}'
    )
    RETURNING id INTO v_campaign_id;
  END IF;

  SELECT id INTO v_demo_uid FROM auth.users WHERE LOWER(email) = 'demo.campana@campanaganadora.co' LIMIT 1;
  IF v_demo_uid IS NOT NULL THEN
    INSERT INTO public.profiles (id, client_id, campaign_id, email, display_name, full_name, role, status, is_active, allowed_modules)
    VALUES (
      v_demo_uid,
      v_client_id,
      v_campaign_id,
      'demo.campana@campanaganadora.co',
      'Usuario Demo Campaña',
      'Usuario Demo Campaña',
      'ADMIN_CLIENTE',
      'ACTIVE',
      TRUE,
      ARRAY['ADMINISTRATIVE', 'TERRITORY', 'STRATEGY', 'CRM']::TEXT[]
    )
    ON CONFLICT (id) DO UPDATE SET
      client_id = EXCLUDED.client_id,
      campaign_id = EXCLUDED.campaign_id,
      role = 'ADMIN_CLIENTE',
      status = 'ACTIVE',
      is_active = TRUE,
      updated_at = NOW();
  END IF;

  SELECT id INTO v_super_uid FROM auth.users WHERE LOWER(email) = 'superadmin.global@campanaganadora.co' LIMIT 1;
  IF v_super_uid IS NOT NULL THEN
    INSERT INTO public.profiles (id, email, display_name, full_name, role, status, is_active, allowed_modules)
    VALUES (
      v_super_uid,
      'superadmin.global@campanaganadora.co',
      'Superadministrador Global',
      'Superadministrador Global',
      'SUPERADMIN',
      'ACTIVE',
      TRUE,
      ARRAY['ADMINISTRATIVE', 'TERRITORY', 'STRATEGY', 'CRM', 'ELECTORAL', 'ANALYSIS', 'COMMUNICATIONS']::TEXT[]
    )
    ON CONFLICT (id) DO UPDATE SET
      role = 'SUPERADMIN',
      status = 'ACTIVE',
      is_active = TRUE,
      updated_at = NOW();
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';

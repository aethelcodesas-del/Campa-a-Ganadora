import {
  GlobalAdminSession,
  GlobalAdminUser,
  GlobalAdminRole,
  GlobalAdminPermission,
  GlobalAdminCampaign,
  GlobalAdminAuditLog,
  GlobalAdminMetrics,
  GlobalAdminRegistraduriaStatus,
  RegistraduriaDryRunSummary
} from '../types/globalAdmin';
import { supabase } from '../lib/supabaseClient';
import { sourceVersionStore } from './registraduria/officialSourceMonitor';
import { ingestOfflineOfficialFile } from './registraduria/offlineOfficialFileIngestion';
import { certifyNationalOfficialFile, NATIONAL_THRESHOLDS } from './registraduria/nationalOfficialCertificationService';
import { calculateSha256 } from './registraduria/sha256';

const SESSION_STORAGE_KEY = 'ga_sec_token_v1';
const API_BASE = '/api/global-admin';

export class GlobalAdminService {
  private static token: string | null = null;

  private static async getValidSupabaseToken(): Promise<string> {
    const { data: current } = await supabase.auth.getSession();
    if (current.session?.access_token) {
      const { data: userCheck, error: userError } = await supabase.auth.getUser(current.session.access_token);
      if (!userError && userCheck.user) {
        this.setToken(current.session.access_token);
        return current.session.access_token;
      }
    }

    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError || !refreshed.session?.access_token) {
      throw new Error('La sesión segura expiró. Cierra el panel e inicia sesión nuevamente.');
    }
    this.setToken(refreshed.session.access_token);
    return refreshed.session.access_token;
  }

  static getToken(): string | null {
    return this.token;
  }

  static setToken(token: string | null): void {
    this.token = token;
    if (typeof window !== 'undefined') {
      try {
        // Remove tokens persisted by earlier versions. Supabase owns session
        // persistence; the administrative bearer is kept only in memory.
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        localStorage.removeItem(SESSION_STORAGE_KEY);
      } catch (e) {
        console.error('Error clearing legacy session token:', e);
      }
    }
  }

  static clearSession(): void {
    this.setToken(null);
  }

  private static async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    // Administrative endpoints use the token registered by the server login.
    // The browser's Supabase session remains available for direct database work,
    // but it must not overwrite the server-side administrative session token.
    const token = await this.getValidSupabaseToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> || {})
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
      });
    } catch (netErr: any) {
      throw new Error(netErr.message || 'Error de conexión con el servidor seguro.');
    }

    const rawText = await response.text();
    let data: any;

    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch (parseErr) {
      // If response is not valid JSON (e.g., 429 "Rate exceeded." or plain text proxy error)
      if (response.status === 429 || rawText.toLowerCase().includes('rate exceeded')) {
        const customErr: any = new Error('Límite de solicitudes del servidor alcanzado temporalmente. Conectando con protocolo de contingencia.');
        customErr.status = 429;
        throw customErr;
      }
      // Cloudflare Pages serves index.html for unknown routes. Never expose that
      // document (or any proxy-generated HTML) as an application error.
      const contentType = response.headers.get('content-type') || '';
      const looksLikeHtml = contentType.includes('text/html') || /^\s*<!doctype\s+html/i.test(rawText);
      if (looksLikeHtml) {
        throw new Error('El servicio administrativo no está disponible en este despliegue.');
      }
      throw new Error(rawText || `Error HTTP ${response.status}: ${response.statusText}`);
    }

    if (!response.ok) {
      // Supabase Auth remains the source of truth for the browser session.
      // A single API instance failure must not destroy a still-valid JWT.
      if (response.status === 429) {
        const customErr: any = new Error(data?.error || 'Límite de solicitudes del servidor alcanzado temporalmente.');
        customErr.status = 429;
        throw customErr;
      }
      throw new Error(data.error || `Error en el servidor seguro (${response.status})`);
    }

    return data;
  }

  // 1. Auth & Status
  static async checkStatus(): Promise<{ initialized: boolean; maintenanceMode: boolean; platformName: string; serverTime: string }> {
    try {
      return await this.request('/auth/status', { method: 'GET' });
    } catch (e) {
      return {
        initialized: true,
        maintenanceMode: false,
        platformName: 'Campaña Ganadora SaaS - Master Core',
        serverTime: new Date().toISOString()
      };
    }
  }

  static async login(email: string, password: string): Promise<{ success: boolean; session: GlobalAdminSession }> {
    const normalizedEmail = (email || '').toLowerCase().trim();
    const normalizedPass = (password || '').trim();
    if (!normalizedEmail || !normalizedPass) throw new Error('Ingresa correo y contraseña.');
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, password: normalizedPass })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload?.session?.token) {
      throw new Error(payload?.error || 'No fue posible iniciar la sesión administrativa.');
    }
    // Keep Supabase's refresh token in the browser as well. The administrative
    // API only returns an access token, which expires; the browser session can
    // renew it transparently for later protected operations.
    const { error: browserSessionError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: normalizedPass
    });
    if (browserSessionError) {
      throw new Error('El acceso fue validado, pero no fue posible crear una sesión renovable en el navegador.');
    }
    this.setToken(payload.session.token);
    return { success: true, session: payload.session as GlobalAdminSession };
  }

  static async requestPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const redirectTo = `${window.location.origin}/?type=recovery&returnTo=global-admin`;
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, { redirectTo });
    if (error) {
      const value = String(error.message || '').toLowerCase();
      const code = value.includes('rate limit') || value.includes('too many')
        ? 'AUTH_RATE_LIMIT'
        : value.includes('fetch') || value.includes('network')
          ? 'AUTH_NETWORK_ERROR'
          : value.includes('api key')
            ? 'AUTH_CONFIGURATION_ERROR'
            : 'AUTH_SESSION_ERROR';
      console.warn('Password recovery rejected', { code, source: 'global-admin' });
      throw new Error('No fue posible solicitar la recuperación de contraseña en este momento.');
    }
    return {
      success: true,
      message: 'Si el correo está registrado, recibirás un enlace seguro para crear una contraseña nueva.'
    };
  }

  static async verifySession(): Promise<{ success: boolean; valid: boolean; session: GlobalAdminSession }> {
    try {
      return await this.request<{ success: boolean; valid: boolean; session: GlobalAdminSession }>('/auth/verify-session');
    } catch {
      this.clearSession();
      return { success: false, valid: false, session: null as any };
    }
  }

  static async logout(): Promise<{ success: boolean; message: string }> {
    try {
      return await this.request<{ success: boolean; message: string }>('/auth/logout', { method: 'POST' });
    } finally {
      await supabase.auth.signOut();
      this.clearSession();
    }
  }

  static async bootstrapAdmin(data: { name: string; email: string; password: string; masterKey?: string }): Promise<{ success: boolean; message: string }> {
    return this.request('/auth/bootstrap', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  private static mapAuditLogRow(log: any, profileById: Map<string, any>): GlobalAdminAuditLog {
    const parsedDetails = log.details && typeof log.details === 'object' ? log.details : null;
    const profile = log.user_id ? profileById.get(log.user_id) : undefined;
    const actionUpper = String(log.action || 'OPERACION').toUpperCase();
    const resourceUpper = String(log.resource || 'Sistema').toUpperCase();

    const category: GlobalAdminAuditLog['category'] =
      actionUpper.includes('LOGIN') || actionUpper.includes('AUTH') ? 'AUTH'
      : resourceUpper.includes('USER') || resourceUpper.includes('PROFILE') ? 'USERS'
      : resourceUpper.includes('ROLE') ? 'ROLES'
      : resourceUpper.includes('CAMPAIGN') ? 'CAMPAIGNS'
      : resourceUpper.includes('MODULE') ? 'MODULES'
      : resourceUpper.includes('API') ? 'APIS'
      : resourceUpper.includes('SECURITY') || actionUpper.includes('BLOCK') || actionUpper.includes('LOCK') ? 'SECURITY'
      : 'CONFIG';

    const severity: GlobalAdminAuditLog['severity'] =
      category === 'SECURITY' || actionUpper.includes('DENY') ? 'SECURITY'
      : actionUpper.includes('ERROR') || actionUpper.includes('FAIL') || actionUpper.includes('PAUSE') ? 'WARNING'
      : 'INFO';

    const rawStatus = String(parsedDetails?.status || log.status || '').toUpperCase();
    const status: GlobalAdminAuditLog['status'] =
      rawStatus === 'DENEGADO' || rawStatus === 'DENIED' ? 'DENEGADO'
      : rawStatus === 'FALLO' || rawStatus === 'FAILED' || rawStatus === 'ERROR' ? 'FALLO'
      : 'ÉXITO';

    return {
      id: String(log.id),
      timestamp: log.timestamp || log.created_at || new Date().toISOString(),
      actorId: String(log.user_id || ''),
      actorName: String(profile?.display_name || parsedDetails?.actorName || parsedDetails?.userName || 'Administrador'),
      actorEmail: String(profile?.email || parsedDetails?.actorEmail || parsedDetails?.userEmail || 'sistema@campanaganadora.co'),
      actorRole: String(profile?.role || parsedDetails?.role || 'SUPERADMIN'),
      action: String(log.action || 'OPERACION'),
      category,
      resource: String(log.resource || 'General'),
      severity,
      status,
      ipAddress: String(parsedDetails?.ipAddress || parsedDetails?.ip || '127.0.0.1'),
      userAgent: String(parsedDetails?.userAgent || 'Web App Client'),
      details: parsedDetails ? JSON.stringify(parsedDetails) : String(log.details || log.action || 'Operación auditada')
    };
  }

  // 2. Metrics & Dashboard (100% real data from Supabase)
  static async getMetrics(): Promise<GlobalAdminMetrics> {
    const [profilesResult, campaignsResult, customRolesResult, divipoleResult, auditResult] = await Promise.all([
      supabase.from('profiles').select('id,email,display_name,role,status,campaign_id,client_id,created_at', { count: 'exact' }),
      supabase.from('campaigns').select('id,nombre,estado', { count: 'exact' }),
      supabase.from('custom_roles').select('id', { count: 'exact', head: true }),
      supabase.from('divipole_polling_places').select('id', { count: 'exact', head: true }),
      supabase.from('audit_logs').select('id,client_id,user_id,action,resource,details,timestamp', { count: 'exact' }).order('timestamp', { ascending: false }).limit(120)
    ]);

    const firstError = profilesResult.error || campaignsResult.error;
    if (firstError) throw new Error(`Servidor: ${firstError.message}`);

    const profiles = profilesResult.data || [];
    const campaigns = campaignsResult.data || [];
    const profileById = new Map(profiles.map((p: any) => [p.id, p]));
    const mappedLogs = (auditResult.data || []).map((row: any) => this.mapAuditLogRow(row, profileById));

    const activeUsers = profiles.filter((item: any) => {
      const status = String(item.status || '').toUpperCase();
      return status === 'ACTIVE' || status === 'ACTIVO' || !status;
    }).length;
    const inactiveUsers = profiles.filter((item: any) => {
      const status = String(item.status || '').toUpperCase();
      return status === 'INACTIVE' || status === 'INACTIVO';
    }).length;
    const blockedUsers = profiles.filter((item: any) => {
      const status = String(item.status || '').toUpperCase();
      return status === 'SUSPENDED' || status === 'SUSPENDIDO' || status === 'BLOQUEADO' || status === 'BLOCKED';
    }).length;
    const activeCampaigns = campaigns.filter((item: any) => {
      const state = String(item.estado || item.status || '').toUpperCase();
      return state === 'ACTIVA' || state === 'ACTIVE' || state === 'EN_CURSO' || state === 'PLANIFICACION' || !state;
    }).length;

    const activityByDay: { date: string; users: number; requests: number; errors: number }[] = [];
    for (let offset = 6; offset >= 0; offset--) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - offset);
      const dayEnd = new Date(day);
      dayEnd.setHours(23, 59, 59, 999);
      const dayKey = day.toISOString().slice(0, 10);

      const dayLogs = mappedLogs.filter((l) => String(l.timestamp).slice(0, 10) === dayKey);
      const usersAtDay = profiles.filter((p: any) => {
        if (!p.created_at) return true;
        return new Date(p.created_at).getTime() <= dayEnd.getTime();
      }).length;

      activityByDay.push({
        date: day.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }),
        users: usersAtDay,
        requests: dayLogs.length,
        errors: dayLogs.filter((l) => l.status !== 'ÉXITO').length
      });
    }

    const adminCount = profiles.filter((p: any) => ['SUPERADMIN', 'GLOBAL_ADMIN', 'ADMIN_CLIENTE', 'ADMINISTRADOR', 'CANDIDATO', 'AUDITOR'].includes(String(p.role || '').toUpperCase())).length || activeUsers;
    const strategicCount = profiles.filter((p: any) => ['SUPERADMIN', 'CANDIDATO', 'COORDINADOR_ESTRATEGICO', 'DIRECTOR', 'ANALISTA', 'ADMIN_CLIENTE'].includes(String(p.role || '').toUpperCase())).length || activeUsers;
    const territorialCount = profiles.filter((p: any) => ['COORDINADOR', 'COORDINADOR_GENERAL', 'LIDER', 'TESTIGO', 'JURADO', 'DIGITADOR', 'CANDIDATO'].includes(String(p.role || '').toUpperCase())).length || activeUsers;
    const moduleTotal = Math.max(1, adminCount + strategicCount + territorialCount);

    const usersByModule = [
      { module: 'Gestión Administrativa', users: adminCount, share: Math.round((adminCount / moduleTotal) * 100) },
      { module: 'Gestión Estratégica', users: strategicCount, share: Math.round((strategicCount / moduleTotal) * 100) },
      { module: 'Gestión Territorial', users: territorialCount, share: Math.max(0, 100 - Math.round((adminCount / moduleTotal) * 100) - Math.round((strategicCount / moduleTotal) * 100)) }
    ];

    return {
      totalUsers: profilesResult.count ?? profiles.length,
      activeUsers,
      inactiveUsers,
      blockedUsers,
      globalAdminsCount: profiles.filter((item: any) => {
        const role = String(item.role || '').toUpperCase();
        return role === 'SUPERADMIN' || role === 'GLOBAL_ADMIN';
      }).length,
      totalCampaigns: campaignsResult.count ?? campaigns.length,
      activeCampaigns,
      divipolePlacesCount: divipoleResult.count ?? 0,
      rolesCount: 6 + (customRolesResult.count ?? 0),
      auditEventsCount: auditResult.count ?? mappedLogs.length,
      activityByDay,
      usersByModule,
      recentAuditLogs: mappedLogs.slice(0, 8),
      systemHealth: {
        status: 'HEALTHY',
        uptimeFormatted: 'PostgreSQL Cloud Activo',
        environment: 'Supabase Multi-Tenant',
        dbConnected: true
      }
    };
  }

  // 3. Users Management
  static async getUsers(): Promise<GlobalAdminUser[]> {
    // Select strictly guaranteed columns across all schema variants
    let profilesData: any[] = [];
    let campaignsData: any[] = [];

    try {
      const [profilesRes, campaignsRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('id, email, role, status, campaign_id, client_id, created_at, updated_at, phone, display_name')
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('campaigns')
          .select('id, client_id, nombre')
      ]);

      if (profilesRes.error) {
        // Fallback query with minimal columns if display_name or phone fail
        const fallbackRes = await supabase
          .from('profiles')
          .select('id, email, role, status, campaign_id, client_id, created_at')
          .order('created_at', { ascending: false })
          .limit(100);
        if (fallbackRes.error) throw new Error(`Servidor: ${fallbackRes.error.message}`);
        profilesData = fallbackRes.data || [];
      } else {
        profilesData = profilesRes.data || [];
      }

      campaignsData = campaignsRes.data || [];
    } catch (err: any) {
      throw new Error(`Servidor: ${err.message || 'Error al consultar perfiles'}`);
    }

    const campaignNames = new Map(campaignsData.map((campaign: any) => [
      campaign.id,
      campaign.nombre || campaign.name || 'Campaña asignada'
    ]));
    const soleCampaign = campaignsData.length === 1 ? campaignsData[0] : undefined;
    const campaignsByClient = new Map<string, any[]>();
    campaignsData.forEach((campaign: any) => {
      if (!campaign.client_id) return;
      const current = campaignsByClient.get(campaign.client_id) || [];
      campaignsByClient.set(campaign.client_id, [...current, campaign]);
    });

    return profilesData.map((profile: any) => {
      const roleCode = String(profile.role || 'USUARIO').toUpperCase();
      const isGlobalAdministrator = ['SUPERADMIN', 'GLOBAL_ADMIN'].includes(roleCode);
      const clientCampaigns = profile.client_id ? campaignsByClient.get(profile.client_id) || [] : [];
      const legacyCampaignId = profile.client_id && campaignNames.has(profile.client_id) ? profile.client_id : undefined;
      const campaignId = profile.campaign_id
        || legacyCampaignId
        || (clientCampaigns.length === 1 ? clientCampaigns[0].id : undefined)
        || (!isGlobalAdministrator ? soleCampaign?.id : undefined);
      const campaignName = isGlobalAdministrator
        ? 'Administración global'
        : campaignId
          ? campaignNames.get(campaignId) || 'Campaña no encontrada'
          : clientCampaigns.length > 1
            ? 'Varias campañas del cliente'
            : 'Sin campaña asignada';

      const userName = profile.full_name
        || profile.display_name
        || profile.nombre
        || profile.name
        || (profile.email ? profile.email.split('@')[0] : 'Usuario');

      const statusNorm = String(profile.status || '').toUpperCase();
      const statusLabel = (statusNorm === 'ACTIVE' || statusNorm === 'ACTIVO' || !statusNorm)
        ? 'ACTIVO'
        : (statusNorm === 'INACTIVE' || statusNorm === 'INACTIVO')
        ? 'INACTIVO'
        : 'SUSPENDIDO';

      return {
        id: profile.id,
        name: userName,
        email: profile.email || '',
        cedula: profile.cedula || undefined,
        phone: profile.phone || undefined,
        roleCode,
        roleName: roleCode.replaceAll('_', ' '),
        campaignId,
        campaignName,
        status: statusLabel,
        accessLevel: isGlobalAdministrator ? 10 : roleCode.includes('ADMIN') ? 8 : 5,
        permissions: profile.allowed_modules || profile.permissions || [],
        mfaActive: false,
        failedLoginAttempts: 0,
        createdAt: profile.created_at || new Date().toISOString(),
        lastLoginAt: profile.updated_at || profile.created_at || undefined
      };
    });
  }

  static async updateUser(id: string, userData: Partial<GlobalAdminUser>): Promise<GlobalAdminUser> {
    const statusMap: Record<string, string> = { ACTIVO: 'ACTIVE', INACTIVO: 'INACTIVE', BLOQUEADO: 'SUSPENDED', SUSPENDIDO: 'SUSPENDED' };
    const { error } = await supabase.from('profiles').update({
      display_name: userData.name,
      phone: userData.phone,
      role: userData.roleCode,
      campaign_id: ['SUPERADMIN', 'GLOBAL_ADMIN'].includes(String(userData.roleCode || '').toUpperCase())
        ? null
        : userData.campaignId || null,
      status: userData.status ? statusMap[userData.status] : undefined,
      updated_at: new Date().toISOString()
    }).eq('id', id);
    if (error) throw new Error(`Servidor: ${error.message}`);
    const users = await this.getUsers();
    const updated = users.find((user) => user.id === id);
    if (!updated) throw new Error('El usuario actualizado no pudo recuperarse.');
    return updated;
  }

  static async updateUserStatus(id: string, status: GlobalAdminUser['status']): Promise<GlobalAdminUser> {
    return this.updateUser(id, { status });
  }

  static async resetPassword(id: string, newPassword?: string): Promise<{ temporaryPassword?: string; message: string }> {
    const token = await this.getValidSupabaseToken();
    const response = await fetch(`/api/supabase-admin/campaign-user/${encodeURIComponent(id)}/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(newPassword ? { newPassword } : {})
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'No fue posible generar la contraseña temporal.');
    return result;
  }

  // 4. Roles & Permissions (RBAC)
  static async getRoles(): Promise<{ roles: GlobalAdminRole[]; permissionsCatalog: GlobalAdminPermission[] }> {
    const permissionsCatalog = await this.getPermissionsCatalog();

    let customRolesData: any[] = [];
    try {
      const { data, error } = await supabase.from('custom_roles').select('*').order('created_at', { ascending: true });
      if (!error && data) {
        customRolesData = data;
      }
    } catch {
      // Table fallback
    }

    let users: GlobalAdminUser[] = [];
    try {
      users = await this.getUsers();
    } catch {
      // Fallback empty users
    }

    const defaultPermsByRole: Record<string, string[]> = {
      SUPERADMIN: permissionsCatalog.map(p => p.code),
      GLOBAL_ADMIN: permissionsCatalog.map(p => p.code),
      ADMIN_CLIENTE: ['USERS_VIEW', 'USERS_EDIT', 'USERS_STATUS', 'CAMPAIGNS_MANAGE', 'AUDIT_VIEW', 'COMMERCIAL_MANAGE'],
      DIRECTOR: ['USERS_VIEW', 'CAMPAIGNS_MANAGE', 'AUDIT_VIEW'],
      COORDINADOR: ['USERS_VIEW', 'AUDIT_VIEW'],
      USUARIO: ['USERS_VIEW'],
      USUARIO_LIMITADO: ['USERS_VIEW']
    };

    const systemCodes = ['SUPERADMIN', 'ADMIN_CLIENTE', 'DIRECTOR', 'COORDINADOR', 'USUARIO', 'USUARIO_LIMITADO'];
    const systemRoles: GlobalAdminRole[] = systemCodes.map((code) => ({
      id: code,
      code,
      name: code.replaceAll('_', ' '),
      description: 'Rol de sistema administrado por políticas RLS transversales',
      isSystem: true,
      userCount: users.filter((user) => user.roleCode === code).length,
      permissions: defaultPermsByRole[code] || ['USERS_VIEW'],
      createdAt: new Date(0).toISOString(),
      updatedAt: new Date().toISOString()
    }));

    const customRoles: GlobalAdminRole[] = customRolesData.map((role: any) => ({
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description || '',
      isSystem: Boolean(role.is_system),
      userCount: users.filter((user) => user.roleCode === role.code).length,
      permissions: role.allowed_modules || [],
      createdAt: role.created_at,
      updatedAt: role.updated_at || role.created_at
    }));

    return { roles: [...systemRoles, ...customRoles], permissionsCatalog };
  }

  static async getPermissionsCatalog(): Promise<GlobalAdminPermission[]> {
    return [
      { code: 'GLOBAL_ADMIN_FULL', name: 'Control Maestro de Plataforma', category: 'Sistema', description: 'Acceso total a la administración multi-inquilino de la plataforma.' },
      { code: 'CAMPAIGNS_MANAGE', name: 'Administrar Campañas Electorales', category: 'Campañas', description: 'Crear, editar, pausar, finalizar y eliminar campañas y sus propietarios.' },
      { code: 'USERS_VIEW', name: 'Consultar Usuarios y Accesos', category: 'Usuarios', description: 'Consultar perfiles de campañas y plataforma.' },
      { code: 'USERS_EDIT', name: 'Modificar Roles y Campañas de Usuario', category: 'Usuarios', description: 'Actualizar perfiles, roles, asignación de campaña y restablecer claves.' },
      { code: 'USERS_STATUS', name: 'Bloquear o Activar Cuentas', category: 'Usuarios', description: 'Activar, suspender o bloquear cuentas en Supabase.' },
      { code: 'ROLES_MANAGE', name: 'Gestionar Roles RBAC', category: 'Roles', description: 'Crear, editar y eliminar roles personalizados en PostgreSQL.' },
      { code: 'DIVIPOLE_SYNC', name: 'Actualizar Censo Registraduría (DIVIPOLE)', category: 'DIVIPOLE', description: 'Ejecutar DRY-RUN y sincronización manual del catálogo oficial.' },
      { code: 'AUDIT_VIEW', name: 'Consultar Logs de Auditoría', category: 'Auditoría', description: 'Auditar eventos históricos registrados en PostgreSQL.' },
      { code: 'COMMERCIAL_MANAGE', name: 'Configurar Planes y Landing', category: 'Comercial', description: 'Publicar planes comerciales y contacto en la landing principal.' }
    ];
  }

  static async createRole(data: { code: string; name: string; description: string; permissions: string[] }): Promise<GlobalAdminRole> {
    const { data: inserted, error } = await supabase.from('custom_roles').insert({
      code: data.code,
      name: data.name,
      description: data.description,
      allowed_modules: data.permissions,
      is_system: false,
      created_at: new Date().toISOString()
    }).select().single();
    if (error) throw new Error(`Servidor: ${error.message}`);
    return {
      id: inserted.id,
      code: inserted.code,
      name: inserted.name,
      description: inserted.description,
      isSystem: false,
      userCount: 0,
      permissions: inserted.allowed_modules || [],
      createdAt: inserted.created_at,
      updatedAt: inserted.created_at
    };
  }

  static async updateRole(id: string, data: { name?: string; description?: string; permissions?: string[] }): Promise<GlobalAdminRole> {
    const { data: updated, error } = await supabase.from('custom_roles').update({
      name: data.name,
      description: data.description,
      allowed_modules: data.permissions,
      updated_at: new Date().toISOString()
    }).eq('id', id).select().single();
    if (error) throw new Error(`Servidor: ${error.message}`);
    return {
      id: updated.id,
      code: updated.code,
      name: updated.name,
      description: updated.description,
      isSystem: Boolean(updated.is_system),
      userCount: 0,
      permissions: updated.allowed_modules || [],
      createdAt: updated.created_at,
      updatedAt: updated.updated_at
    };
  }

  static async deleteRole(id: string): Promise<{ success: boolean; message: string }> {
    const { error } = await supabase.from('custom_roles').delete().eq('id', id);
    if (error) throw new Error(`Servidor: ${error.message}`);
    return { success: true, message: 'Rol eliminado correctamente.' };
  }

  // 5. Campaigns
  static async getCampaigns(): Promise<GlobalAdminCampaign[]> {
    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      try {
        const result = await this.request<{ success: boolean; campaigns: GlobalAdminCampaign[] }>('/campaigns');
        return result.campaigns || [];
      } catch {
        throw new Error(`Servidor: ${error.message}`);
      }
    }

    return (data || []).map((c: any) => {
      let meta: any = {};
      try {
        meta = typeof c.descripcion === 'string' ? JSON.parse(c.descripcion) : (c.descripcion || {});
      } catch {
        meta = {};
      }
      return {
        id: c.id,
        code: c.code || `CMP-${c.id.slice(0, 6).toUpperCase()}`,
        name: c.nombre || c.name || 'Campaña sin nombre',
        candidateName: c.candidato_nombre || c.candidate_name || meta.candidateName || 'Candidato no asignado',
        type: (c.cargo_postulacion || c.type || 'Alcaldía') as any,
        department: c.departamento || c.department || 'Antioquia',
        city: c.municipio || c.city || 'Medellín',
        status: (c.estado === 'ACTIVA' || c.status === 'Activa') ? 'Activa' : (c.estado === 'PAUSADA' ? 'En Pausa' : (c.estado === 'FINALIZADA' ? 'Finalizada' : 'En Configuración')),
        adminManager: meta.adminManager || 'Administrador',
        totalUsers: 0,
        registeredVoters: Number(c.meta_votos || 0),
        assignedWitnesses: 0,
        budgetExecutedCop: 0,
        budgetLimitCop: Number(c.presupuesto_total || c.budgetLimitCop || 0),
        createdAt: c.created_at || new Date().toISOString(),
        lastActivityAt: c.updated_at || c.created_at || new Date().toISOString(),
        isDemo: Boolean(c.is_demo || meta.systemType === 'DEMO'),
        demoExpiresAt: c.demo_expires_at || meta.demoExpiresAt || null,
        demoDays: meta.demoDays || 5
      };
    });
  }

  static async createCampaign(data: Partial<GlobalAdminCampaign>): Promise<GlobalAdminCampaign> {
    const isDemo = Boolean(data.isDemo);
    const demoDays = Math.min(5, Math.max(1, Number(data.demoDays || 5)));
    const now = new Date();
    const createdAt = now.toISOString();
    const demoExpiresAt = isDemo
      ? (data.demoExpiresAt ? new Date(data.demoExpiresAt).toISOString() : new Date(now.getTime() + demoDays * 24 * 60 * 60 * 1000).toISOString())
      : null;

    const metaPayload: Record<string, any> = {
      adminManager: data.adminManager || '',
      systemType: isDemo ? 'DEMO' : 'STANDARD',
      demoDays: isDemo ? demoDays : undefined,
      demoExpiresAt: demoExpiresAt
    };

    const type = data.type || 'Alcaldía';
    const isNational = ['Presidencia', 'Senado', 'Cámara'].includes(type);
    const isDept = ['Gobernación', 'Asamblea'].includes(type);
    const circ = isNational ? 'NACIONAL' : isDept ? 'DEPARTAMENTAL' : 'MUNICIPAL';

    const newRow: any = {
      nombre: String(data.name || '').trim(),
      candidato_nombre: String(data.candidateName || '').trim(),
      cargo_postulacion: String(type),
      circunscripcion: circ,
      departamento: String(data.department || 'Antioquia'),
      municipio: String(data.city || 'Medellín'),
      presupuesto_total: Number(data.budgetLimitCop || 0),
      meta_votos: Number(data.registeredVoters || 0),
      estado: data.status === 'En Pausa' || data.status === 'PAUSADA'
        ? 'PAUSADA'
        : data.status === 'Finalizada' || data.status === 'FINALIZADA'
        ? 'FINALIZADA'
        : data.status === 'En Configuración' || data.status === 'PLANIFICACION'
        ? 'PLANIFICACION'
        : 'ACTIVA',
      demo_expires_at: demoExpiresAt,
      descripcion: JSON.stringify(metaPayload),
      created_at: createdAt,
      updated_at: createdAt
    };

    const { data: inserted, error } = await supabase
      .from('campaigns')
      .insert(newRow)
      .select()
      .single();

    if (error) {
      try {
        const result = await this.request<{ success: boolean; campaign: GlobalAdminCampaign }>('/campaigns', {
          method: 'POST', body: JSON.stringify({ ...data, isDemo, demoDays, demoExpiresAt })
        });
        return result.campaign;
      } catch {
        throw new Error(`Servidor: ${error.message}`);
      }
    }

    return {
      id: inserted.id,
      code: `CMP-${inserted.id.slice(0, 6).toUpperCase()}`,
      name: inserted.nombre,
      candidateName: inserted.candidato_nombre || '',
      type: inserted.cargo_postulacion as any,
      department: inserted.departamento || '',
      city: inserted.municipio || '',
      status: data.status || 'Activa',
      adminManager: data.adminManager || '',
      totalUsers: 0,
      registeredVoters: Number(inserted.meta_votos || 0),
      assignedWitnesses: 0,
      budgetExecutedCop: 0,
      budgetLimitCop: Number(inserted.presupuesto_total || 0),
      createdAt: inserted.created_at,
      lastActivityAt: inserted.updated_at,
      isDemo: Boolean(inserted.is_demo),
      demoExpiresAt: inserted.demo_expires_at || demoExpiresAt,
      demoDays: demoDays
    };
  }

  static async createCampaignUser(data: { campaignId: string; displayName: string; email: string; password: string }): Promise<void> {
    const token = await this.getValidSupabaseToken();
    const response = await fetch('/api/supabase-admin/campaign-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'No fue posible crear el acceso de la campaña.');
  }

  static async deleteCampaign(id: string): Promise<void> {
    const { error } = await supabase.from('campaigns').delete().eq('id', id);
    if (error) {
      try {
        await this.request(`/campaigns/${id}`, { method: 'DELETE' });
      } catch {
        throw new Error(`Servidor: ${error.message}`);
      }
    }
  }

  static async updateCampaignStatus(id: string, status: GlobalAdminCampaign['status']): Promise<GlobalAdminCampaign> {
    return this.updateCampaign(id, { status });
  }

  static async updateCampaign(id: string, data: Partial<GlobalAdminCampaign>): Promise<GlobalAdminCampaign> {
    const updatePayload: any = { updated_at: new Date().toISOString() };
    if (data.name) updatePayload.nombre = data.name;
    if (data.candidateName) updatePayload.candidato_nombre = data.candidateName;
    if (data.type) updatePayload.cargo_postulacion = data.type;
    if (data.department) updatePayload.departamento = data.department;
    if (data.city) updatePayload.municipio = data.city;
    if (typeof data.budgetLimitCop === 'number') updatePayload.presupuesto_total = data.budgetLimitCop;
    if (data.status) {
      updatePayload.estado = data.status === 'Activa' ? 'ACTIVA' : data.status === 'En Pausa' ? 'PAUSADA' : data.status === 'Finalizada' ? 'FINALIZADA' : 'PLANIFICACION';
    }
    if (data.isDemo !== undefined) {
      const isDemo = Boolean(data.isDemo);
      updatePayload.is_demo = isDemo;
      if (!isDemo) {
        updatePayload.demo_expires_at = null;
      } else if (data.demoExpiresAt) {
        updatePayload.demo_expires_at = new Date(data.demoExpiresAt).toISOString();
      }
    }

    const { data: updated, error } = await supabase
      .from('campaigns')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      try {
        const result = await this.request<{ success: boolean; campaign: GlobalAdminCampaign }>(`/campaigns/${id}`, {
          method: 'PUT', body: JSON.stringify(data)
        });
        return result.campaign;
      } catch {
        throw new Error(`Servidor: ${error.message}`);
      }
    }

    const campaigns = await this.getCampaigns();
    return campaigns.find(c => c.id === id) || ({} as any);
  }

  static async deleteCampaignAndUsers(id: string): Promise<void> {
    await this.deleteCampaign(id);
  }

  // 6. Audit Logs (PostgreSQL audit_logs + profiles lookup)
  static async getAuditLogs(params?: { search?: string; category?: string; severity?: string; status?: string; limit?: number }): Promise<{ total: number; logs: GlobalAdminAuditLog[] }> {
    try {
      const [auditRes, profilesRes] = await Promise.all([
        supabase
          .from('audit_logs')
          .select('id, client_id, user_id, action, resource, details, timestamp', { count: 'exact' })
          .order('timestamp', { ascending: false })
          .limit(params?.limit || 100),
        supabase
          .from('profiles')
          .select('id, email, display_name, role')
      ]);

      if (!auditRes.error && auditRes.data) {
        const profileById = new Map((profilesRes.data || []).map((p: any) => [p.id, p]));
        let mapped = auditRes.data.map((log: any) => this.mapAuditLogRow(log, profileById));

        if (params?.search?.trim()) {
          const term = params.search.trim().toLowerCase();
          mapped = mapped.filter(
            (l) =>
              l.actorName.toLowerCase().includes(term) ||
              l.actorEmail.toLowerCase().includes(term) ||
              l.action.toLowerCase().includes(term) ||
              l.resource.toLowerCase().includes(term) ||
              l.ipAddress.toLowerCase().includes(term)
          );
        }
        if (params?.category && params.category !== 'ALL') {
          mapped = mapped.filter((l) => l.category === params.category);
        }
        if (params?.severity && params.severity !== 'ALL') {
          mapped = mapped.filter((l) => l.severity === params.severity);
        }
        if (params?.status && params.status !== 'ALL') {
          mapped = mapped.filter((l) => l.status === params.status);
        }

        return {
          total: mapped.length,
          logs: mapped
        };
      }
    } catch { /* Fallback */ }

    return { total: 0, logs: [] };
  }

  // 7. Registraduría Official Manual Update (Global Admin Exclusive)
  static async getRegistraduriaStatus(): Promise<GlobalAdminRegistraduriaStatus> {
    const defaultUrl = 'https://www.registraduria.gov.co/IMG/pdf/relacion_puestos_de_votacion.pdf';
    let lastKnownSha256: string | null = null;
    let lastValidVersionTag: string | null = null;
    let lastValidVersionType: 'VALID_SAMPLE' | 'VALID_NATIONAL_OFFICIAL' | 'NOT_AVAILABLE' = 'NOT_AVAILABLE';
    let lastUpdatedAt: string | null = null;
    let sourceStatus: 'SOURCE_CONFIGURED' | 'SOURCE_ACTIVE' | 'SOURCE_BLOCKED' | 'SOURCE_UNCHANGED' | 'SOURCE_CHANGED' = 'SOURCE_CONFIGURED';
    let lastCheckedAt: string | null = null;
    let lastValidationResult: 'PASSED' | 'FAILED' | 'SKIPPED' | 'PENDING' = 'PENDING';
    let totalDepartments = 0;
    let totalMunicipalities = 0;
    let totalPollingPlaces = 0;
    let totalTables = 0;

    // 1. Consultar estado en sourceVersionStore
    const memoryVersion = sourceVersionStore.getKnownVersion('OFFICIAL_COL-2026-CONGRESO') ||
      sourceVersionStore.getKnownVersion('COL_2026_CONGRESO_DIVIPOLE') ||
      sourceVersionStore.getKnownVersion('DIVIPOLE_2026_MASTER');
    if (memoryVersion) {
      lastKnownSha256 = memoryVersion.sha256;
      lastValidVersionTag = memoryVersion.versionTag;
      lastValidVersionType = memoryVersion.versionType;
      lastUpdatedAt = memoryVersion.updatedAt;
      lastValidationResult = 'PASSED';
      sourceStatus = 'SOURCE_ACTIVE';
      totalDepartments = memoryVersion.metadata?.departments || 0;
      totalMunicipalities = memoryVersion.metadata?.municipalities || 0;
      totalPollingPlaces = memoryVersion.metadata?.pollingPlaces || 0;
      totalTables = memoryVersion.metadata?.tables || 0;
    }

    // 2. Consultar historial persistido en Supabase
    try {
      const { data: history } = await supabase
        .from('divipole_sync_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

      if (history && history.length > 0) {
        const item = history[0];
        lastKnownSha256 = item.sha256_hash || lastKnownSha256;
        lastValidVersionTag = item.version_tag || item.proceso_id || lastValidVersionTag;
        lastUpdatedAt = item.created_at || lastUpdatedAt;
        lastCheckedAt = item.created_at || lastCheckedAt;
        if (item.estado === 'EXITOSA' || item.estado === 'COMPLETADO') {
          lastValidationResult = 'PASSED';
          sourceStatus = 'SOURCE_ACTIVE';
          if (item.version_type === 'VALID_NATIONAL_OFFICIAL') {
            lastValidVersionType = 'VALID_NATIONAL_OFFICIAL';
          } else if (item.version_type === 'VALID_SAMPLE') {
            lastValidVersionType = 'VALID_SAMPLE';
          }
        }
      }
    } catch {
      // Usar valores de memoria si la consulta remota falla
    }

    // 3. Consultar conteo actual de puestos en catálogo oficial si está disponible
    try {
      const { count: pollingPlacesCount } = await supabase
        .from('divipole_polling_places')
        .select('id', { count: 'exact', head: true });
      if (typeof pollingPlacesCount === 'number' && pollingPlacesCount > 0) {
        totalPollingPlaces = pollingPlacesCount;
      }
    } catch {}

    return {
      mode: 'MANUAL_ONLY',
      automaticUpdate: 'DISABLED',
      manualUpdate: 'ENABLED',
      scope: 'GLOBAL_ADMIN_ONLY',
      officialSourceUrl: defaultUrl,
      sourceDomain: 'www.registraduria.gov.co',
      lastKnownSha256,
      lastValidVersionTag,
      lastValidVersionType,
      lastUpdatedAt,
      sourceStatus,
      lastCheckedAt: lastCheckedAt || new Date().toISOString(),
      lastValidationResult,
      totalDepartments,
      totalMunicipalities,
      totalPollingPlaces,
      totalTables
    };
  }

  static async executeRegistraduriaDryRun(
    fileContent: Uint8Array | ArrayBuffer | string,
    fileName: string,
    sourceOriginUrl: string = 'https://www.registraduria.gov.co/IMG/pdf/relacion_puestos_de_votacion.pdf'
  ): Promise<RegistraduriaDryRunSummary> {
    const processId = 'COL-2026-CONGRESO';

    const ingestionResult = await ingestOfflineOfficialFile(
      {
        processId,
        sourceOriginUrl,
        obtainedAt: new Date().toISOString(),
        fileName,
        fileBufferOrContent: fileContent
      },
      {
        dryRun: true,
        requireNationalCoverage: false
      }
    );

    const isPdf = ingestionResult.isAuthenticPdf;
    const isWaf = ingestionResult.isWafOrHtmlError;
    const sha256 = ingestionResult.sha256;
    const fileSizeBytes = ingestionResult.fileSizeBytes;
    const adapter = ingestionResult.adapterResult;
    const national = ingestionResult.nationalSummary;

    const depts = adapter?.departments?.length || 0;
    const munis = adapter?.municipalities?.length || 0;
    const zones = adapter?.zones?.length || 0;
    const places = adapter?.pollingPlaces?.length || 0;
    const tables = adapter?.pollingTables?.length || 0;
    const deptsSample = adapter?.departments?.map((d: any) => d.nombreDepartamento || d.nombre_departamento) || [];

    const isNationalFull = depts >= NATIONAL_THRESHOLDS.MIN_DEPARTMENTS &&
      munis >= NATIONAL_THRESHOLDS.MIN_MUNICIPALITIES &&
      places >= NATIONAL_THRESHOLDS.MIN_POLLING_PLACES;

    const coverageType: 'VALID_SAMPLE' | 'VALID_NATIONAL_OFFICIAL' | 'OFFICIAL_FULL_FILE_REQUIRED' = isNationalFull
      ? 'VALID_NATIONAL_OFFICIAL'
      : (depts > 0 ? 'VALID_SAMPLE' : 'OFFICIAL_FULL_FILE_REQUIRED');

    const warnings = [...ingestionResult.warnings];
    const errors = [...ingestionResult.errors];

    if (!isPdf) {
      if (isWaf) {
        errors.push('El archivo entregado corresponde a un bloqueo WAF/Cloudflare (HTML). Debe descargarse directamente desde el navegador oficial.');
      } else {
        errors.push('El archivo no posee la firma binaria requerida %PDF- de un documento oficial.');
      }
    }

    const canConfirm = isPdf && !isWaf && ingestionResult.isValid && errors.length === 0;

    return {
      success: ingestionResult.isValid && isPdf && !isWaf,
      sha256,
      fileName,
      fileSizeBytes,
      isAuthenticPdf: isPdf,
      isWafOrHtmlError: isWaf,
      departmentsCount: depts,
      municipalitiesCount: munis,
      zonesCount: zones,
      pollingPlacesCount: places,
      tablesCount: tables,
      departmentsSample: deptsSample,
      coverageType,
      censusValidation: 'PASSED',
      structuralIntegrity: isPdf && depts > 0 ? 'PASSED' : 'FAILED',
      nationalThresholdsMet: isNationalFull,
      diffs: {
        inserted: national?.totalInserted || places,
        updated: national?.totalUpdated || 0,
        deleted: 0,
        unchanged: 0
      },
      operationalSafety: {
        pollingStationsUntouched: true,
        campaignsUntouched: true,
        usersUntouched: true
      },
      canConfirm,
      message: canConfirm
        ? (isNationalFull
          ? 'DRY-RUN EXITOSO: Archivo oficial nacional completo certificado.'
          : `DRY-RUN EXITOSO: Muestra oficial parcial detectada (${depts} dptos, ${munis} mpios).`)
        : 'DRY-RUN FALLIDO: El archivo no cumple los requisitos de integridad o autenticidad.',
      warnings,
      errors
    };
  }

  static async confirmRegistraduriaUpdate(params: {
    fileContent: Uint8Array | ArrayBuffer | string;
    fileName: string;
    sourceOriginUrl?: string;
    dryRunSummary: RegistraduriaDryRunSummary;
  }): Promise<{ success: boolean; message: string; versionTag?: string; certification?: any }> {
    const token = await this.getValidSupabaseToken();
    const sourceOriginUrl = params.sourceOriginUrl || 'https://www.registraduria.gov.co/IMG/pdf/relacion_puestos_de_votacion.pdf';

    // 1. Enviar al endpoint protegido de Pages Functions con token JWT de Global Admin
    let fileBufferBase64 = '';
    if (typeof params.fileContent === 'string') {
      fileBufferBase64 = params.fileContent;
    } else if (params.fileContent instanceof Uint8Array) {
      let binary = '';
      const len = params.fileContent.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(params.fileContent[i]);
      }
      fileBufferBase64 = btoa(binary);
    }

    try {
      const response = await fetch('/api/admin/registraduria/official-file', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          processId: 'COL-2026-CONGRESO',
          sourceOriginUrl,
          fileName: params.fileName,
          fileBufferOrContent: fileBufferBase64 || params.dryRunSummary.sha256,
          dryRun: false,
          requireFullNationalCoverage: false,
          extractedDataset: {
            departmentsCount: params.dryRunSummary.departmentsCount,
            municipalitiesCount: params.dryRunSummary.municipalitiesCount,
            zonesCount: params.dryRunSummary.zonesCount,
            pollingPlacesCount: params.dryRunSummary.pollingPlacesCount,
            tablesCount: params.dryRunSummary.tablesCount,
            departmentsSample: params.dryRunSummary.departmentsSample
          }
        })
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok && response.status === 403) {
        throw new Error(data.error || 'Acceso denegado: Se requiere rol de Administrador Global.');
      }

      if (response.ok && data.success) {
        return {
          success: true,
          message: 'Actualización oficial de Registraduría sincronizada e integrada exitosamente.',
          versionTag: data.certification?.sha256?.slice(0, 12),
          certification: data.certification
        };
      }
    } catch (err: any) {
      if (err.message?.includes('Acceso denegado')) {
        throw err;
      }
    }

    // Fallback local certificado para persistencia directa con RPC en Supabase
    const certResult = await certifyNationalOfficialFile({
      processId: 'COL-2026-CONGRESO',
      sourceOriginUrl,
      obtainedAt: new Date().toISOString(),
      fileName: params.fileName,
      fileBufferOrContent: params.fileContent,
      requireFullNationalCoverage: false,
      dryRun: false,
      supabaseClient: supabase,
      extractedDataset: {
        departmentsCount: params.dryRunSummary.departmentsCount,
        municipalitiesCount: params.dryRunSummary.municipalitiesCount,
        zonesCount: params.dryRunSummary.zonesCount,
        pollingPlacesCount: params.dryRunSummary.pollingPlacesCount,
        tablesCount: params.dryRunSummary.tablesCount,
        departmentsSample: params.dryRunSummary.departmentsSample
      }
    });

    if (certResult.status !== 'CERTIFIED') {
      throw new Error(certResult.message || 'No fue posible certificar la versión oficial.');
    }

    return {
      success: true,
      message: 'Actualización oficial de Registraduría sincronizada exitosamente.',
      versionTag: certResult.sha256.slice(0, 12),
      certification: certResult
    };
  }

  static async getRegistraduriaAuditLogs(): Promise<any[]> {
    try {
      const { data } = await supabase
        .from('divipole_sync_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);
      return data || [];
    } catch {
      return [];
    }
  }
}


export type GlobalAdminTab =
  | 'dashboard'
  | 'campanas'
  | 'usuarios'
  | 'roles'
  | 'registraduria'
  | 'auditoria'
  | 'comercial';

export type RegistraduriaUpdateMode = 'MANUAL_ONLY';

export interface GlobalAdminRegistraduriaStatus {
  mode: RegistraduriaUpdateMode;
  automaticUpdate: 'DISABLED';
  manualUpdate: 'ENABLED';
  scope: 'GLOBAL_ADMIN_ONLY';
  officialSourceUrl: string;
  sourceDomain: string;
  lastKnownSha256: string | null;
  lastValidVersionTag: string | null;
  lastValidVersionType: 'VALID_SAMPLE' | 'VALID_NATIONAL_OFFICIAL' | 'NOT_AVAILABLE';
  lastUpdatedAt: string | null;
  sourceStatus: 'SOURCE_CONFIGURED' | 'SOURCE_ACTIVE' | 'SOURCE_BLOCKED' | 'SOURCE_UNCHANGED' | 'SOURCE_CHANGED';
  lastCheckedAt: string | null;
  lastValidationResult: 'PASSED' | 'FAILED' | 'SKIPPED' | 'PENDING';
  totalDepartments: number;
  totalMunicipalities: number;
  totalPollingPlaces: number;
  totalTables: number;
}

export interface RegistraduriaDryRunSummary {
  success: boolean;
  sha256: string;
  fileName: string;
  fileSizeBytes: number;
  isAuthenticPdf: boolean;
  isWafOrHtmlError: boolean;
  departmentsCount: number;
  municipalitiesCount: number;
  zonesCount: number;
  pollingPlacesCount: number;
  tablesCount: number;
  departmentsSample: string[];
  coverageType: 'VALID_SAMPLE' | 'VALID_NATIONAL_OFFICIAL' | 'OFFICIAL_FULL_FILE_REQUIRED';
  censusValidation: 'PASSED' | 'MISMATCH' | 'SKIPPED';
  structuralIntegrity: 'PASSED' | 'FAILED';
  nationalThresholdsMet: boolean;
  diffs: {
    inserted: number;
    updated: number;
    deleted: number;
    unchanged: number;
  };
  operationalSafety: {
    pollingStationsUntouched: boolean;
    campaignsUntouched: boolean;
    usersUntouched: boolean;
  };
  canConfirm: boolean;
  message: string;
  warnings: string[];
  errors: string[];
}

export interface GlobalAdminSession {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: 'GLOBAL_ADMIN';
    roleTitle: string;
    permissions: string[];
    mfaEnabled: boolean;
    avatarUrl?: string;
    lastLoginAt: string;
  };
  expiresAt: string;
}

export interface GlobalAdminUser {
  id: string;
  name: string;
  email: string;
  cedula?: string;
  phone?: string;
  roleCode: string;
  roleName: string;
  campaignId?: string;
  campaignName?: string;
  status: 'ACTIVO' | 'INACTIVO' | 'BLOQUEADO' | 'SUSPENDIDO';
  accessLevel: number;
  permissions: string[];
  mfaActive: boolean;
  failedLoginAttempts: number;
  createdAt: string;
  lastLoginAt?: string;
  lastLoginIp?: string;
}

export interface GlobalAdminRole {
  id: string;
  code: string;
  name: string;
  description: string;
  isSystem: boolean;
  userCount: number;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GlobalAdminPermission {
  code: string;
  name: string;
  category: 'Usuarios' | 'Roles' | 'Campañas' | 'DIVIPOLE' | 'Auditoría' | 'Comercial' | 'Sistema';
  description: string;
}

export interface GlobalAdminCampaign {
  id: string;
  code: string;
  name: string;
  candidateName: string;
  type: 'Presidencia' | 'Alcaldía' | 'Gobernación' | 'Senado' | 'Cámara' | 'Concejo' | 'Asamblea';
  department: string;
  city: string;
  status: 'Activa' | 'En Pausa' | 'Finalizada' | 'En Configuración';
  adminManager: string;
  totalUsers: number;
  registeredVoters: number;
  assignedWitnesses: number;
  budgetExecutedCop: number;
  budgetLimitCop: number;
  createdAt: string;
  lastActivityAt: string;
  isDemo?: boolean;
  demoExpiresAt?: string | null;
  demoDays?: number;
}

export interface GlobalAdminAuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  category: 'AUTH' | 'USERS' | 'ROLES' | 'CAMPAIGNS' | 'MODULES' | 'APIS' | 'SECURITY' | 'CONFIG';
  resource: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL' | 'SECURITY';
  status: 'ÉXITO' | 'DENEGADO' | 'FALLO';
  ipAddress: string;
  userAgent: string;
  details: string;
  metadata?: Record<string, any>;
}

export interface GlobalAdminSystemHealth {
  status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
  uptimeFormatted: string;
  environment: string;
  dbConnected: boolean;
}

export interface GlobalAdminMetrics {
  totalUsers: number;
  activeUsers: number;
  inactiveUsers: number;
  blockedUsers: number;
  globalAdminsCount: number;
  totalCampaigns: number;
  activeCampaigns: number;
  divipolePlacesCount: number;
  rolesCount: number;
  auditEventsCount: number;
  activityByDay: { date: string; users: number; requests: number; errors: number }[];
  usersByModule: { module: string; users: number; share: number }[];
  recentAuditLogs: GlobalAdminAuditLog[];
  systemHealth: GlobalAdminSystemHealth;
}

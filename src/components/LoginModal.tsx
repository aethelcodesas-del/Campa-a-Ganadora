import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldCheck, 
  X, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  AlertCircle,
  Brain,
  MapPin,
  DollarSign,
  Vote,
  Shield,
  Target,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sliders,
  ChevronDown,
  Sparkles,
  UserCheck,
  Layers
} from 'lucide-react';
import { AuthUser, UserRole, ViewMode } from '../types';
import { supabase } from '../lib/supabaseClient';

export const isGlobalAdminRole = (role?: string) =>
  ['GLOBAL_ADMIN', 'SUPERADMIN', 'superadmin', 'master'].includes(String(role || ''));

export interface AccessEnvironment {
  id: 'administrativa' | 'estrategica' | 'territorial' | 'estrategia' | 'territorio' | 'dia_e';
  title: string;
  category: string;
  badge: string;
  description: string;
  context: string;
  targetView: ViewMode;
  icon: any;
  colorScheme: {
    border: string;
    hoverBorder: string;
    bg: string;
    iconBg: string;
    iconText: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    glow: string;
    accentGradient: string;
  };
  allowedRoles: string[];
  defaultModuleTitle: string;
}

export const ACCESS_ENVIRONMENTS: AccessEnvironment[] = [
  {
    id: 'administrativa',
    title: 'Gestión Administrativa',
    category: 'Administración General / Finanzas CNE',
    badge: 'Administración & Control',
    description: 'Presupuesto de campaña, ingresos y gastos, rendición de cuentas CNE, contratos y auditoría documental.',
    context: 'Requiere credenciales de Administrador General, Tesorero o Auditor CNE.',
    targetView: 'modulo_admin',
    icon: Layers,
    colorScheme: {
      border: 'border-[#0A84FF]/28',
      hoverBorder: 'hover:border-[#64D2FF]/65',
      bg: 'from-[#0D1E3C]/85 via-[#091428]/92 to-[#060D1C]/96',
      iconBg: 'bg-[#0A84FF]/14 border-[#0A84FF]/35',
      iconText: 'text-[#64D2FF]',
      badgeBg: 'bg-[#0A84FF]/14',
      badgeText: 'text-[#64D2FF]',
      badgeBorder: 'border-[#0A84FF]/30',
      glow: 'shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] hover:shadow-[0_20px_44px_-14px_rgba(10,132,255,0.42)]',
      accentGradient: 'from-[#0A84FF] via-[#32ADE6] to-[#64D2FF]'
    },
    allowedRoles: [
      'administrador', 'ADMINISTRADOR', 'ADMIN_CLIENTE', 'admin', 
      'superadmin', 'GLOBAL_ADMIN', 'SUPERADMIN', 'AUDITOR', 'auditor', 
      'tesorero', 'TESORERO', 'contador', 'CONTADOR', 'DIRECTOR', 'candidato'
    ],
    defaultModuleTitle: 'Gestión Administrativa'
  },
  {
    id: 'estrategica',
    title: 'Gestión Estratégica',
    category: 'Candidato / Dirección de Campaña',
    badge: 'Estrategia & Dirección',
    description: 'Diagnóstico 360°, Programa de Gobierno, Matriz DOFA, Narrativa y Discurso, CV y Estrategia de Redes.',
    context: 'Requiere credenciales de Candidato, Director Político o Administrador de Campaña.',
    targetView: 'gestion_estrategica',
    icon: Target,
    colorScheme: {
      border: 'border-[#5E5CE6]/32',
      hoverBorder: 'hover:border-[#64D2FF]/65',
      bg: 'from-[#101B3B]/85 via-[#091327]/92 to-[#060D1C]/96',
      iconBg: 'bg-[#0A84FF]/14 border-[#0A84FF]/35',
      iconText: 'text-[#64D2FF]',
      badgeBg: 'bg-[#0A84FF]/14',
      badgeText: 'text-[#64D2FF]',
      badgeBorder: 'border-[#0A84FF]/30',
      glow: 'shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] hover:shadow-[0_20px_44px_-14px_rgba(94,92,230,0.42)]',
      accentGradient: 'from-[#5E5CE6] via-[#0A84FF] to-[#64D2FF]'
    },
    allowedRoles: [
      'candidato', 'administrador', 'superadmin', 'GLOBAL_ADMIN', 
      'SUPERADMIN', 'ADMIN_CLIENTE', 'ADMINISTRADOR', 'DIRECTOR', 
      'ESTRATEGICO', 'estrategico'
    ],
    defaultModuleTitle: 'Gestión Estratégica'
  },
  {
    id: 'territorial',
    title: 'Gestión Territorial',
    category: 'Coordinación de Campo & Día E',
    badge: 'Territorio & Operación',
    description: 'Registro de Votantes, Mapa & Cobertura, Control de Líderes, Encuestas, Testigos Electorales y Jurados en Mesa.',
    context: 'Requiere credenciales de Coordinador Territorial, Testigo o Jurado.',
    targetView: 'gestion_territorial',
    icon: MapPin,
    colorScheme: {
      border: 'border-[#32ADE6]/28',
      hoverBorder: 'hover:border-[#64D2FF]/65',
      bg: 'from-[#0A1F38]/85 via-[#081326]/92 to-[#060D1C]/96',
      iconBg: 'bg-[#0A84FF]/14 border-[#0A84FF]/35',
      iconText: 'text-[#64D2FF]',
      badgeBg: 'bg-[#0A84FF]/14',
      badgeText: 'text-[#64D2FF]',
      badgeBorder: 'border-[#0A84FF]/30',
      glow: 'shadow-[0_14px_34px_-14px_rgba(0,0,0,0.65)] hover:shadow-[0_20px_44px_-14px_rgba(50,173,230,0.42)]',
      accentGradient: 'from-[#32ADE6] via-[#0A84FF] to-[#5E5CE6]'
    },
    allowedRoles: [
      'coordinador_general_zona', 'territorial', 'lider', 'COORDINADOR', 
      'USUARIO', 'USUARIO_LIMITADO', 'TERRITORIAL', 'testigo_electoral', 
      'jurado_mesa', 'TESTIGO', 'JURADO', 'superadmin', 'GLOBAL_ADMIN', 
      'SUPERADMIN', 'administrador', 'candidato', 'ADMINISTRADOR', 'DIRECTOR'
    ],
    defaultModuleTitle: 'Gestión Territorial'
  }
];

export const PRESET_PERSONAS: Array<{
  id: string;
  name: string;
  cedula: string;
  email: string;
  role: UserRole;
  roleName: string;
  moduleName: string;
  badgeColor: string;
  icon: any;
  defaultView: ViewMode;
}> = [
  {
    id: 'USR-1000',
    name: 'Superadministrador Maestro (Tech & Governance)',
    cedula: '1020304050',
    email: 'superadmin.global@campanaganadora.co',
    role: 'superadmin',
    roleName: 'Superadministrador Global (Master)',
    moduleName: 'Panel Administrativo Global',
    badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    icon: ShieldCheck,
    defaultView: 'saas_admin'
  },
  {
    id: 'USR-1001',
    name: 'Dra. María Paula Restrepo',
    cedula: '1085294312',
    email: 'admin.general@campanaganadora.co',
    role: 'superadmin',
    roleName: 'Superadministradora / Candidata',
    moduleName: 'Gestión Administrativa',
    badgeColor: 'bg-[#0A84FF]/20 text-[#64D2FF] border-[#0A84FF]/35',
    icon: ShieldCheck,
    defaultView: 'modulo_admin'
  },
  {
    id: 'USR-1002',
    name: 'Ing. Carlos Alberto Mendoza',
    cedula: '1020784920',
    email: 'director.estrategico@campanaganadora.co',
    role: 'candidato',
    roleName: 'Director Político & Estratégico',
    moduleName: 'Gestión Estratégica',
    badgeColor: 'bg-[#5E5CE6]/20 text-[#93C5FD] border-[#5E5CE6]/35',
    icon: Brain,
    defaultView: 'gestion_estrategica'
  },
  {
    id: 'USR-1003',
    name: 'Capitán Fernando Torres',
    cedula: '1144028392',
    email: 'coordinador.territorial@campanaganadora.co',
    role: 'coordinador_general_zona',
    roleName: 'Coordinador Territorial & E-14',
    moduleName: 'Gestión Territorial',
    badgeColor: 'bg-[#32ADE6]/20 text-[#64D2FF] border-[#32ADE6]/35',
    icon: MapPin,
    defaultView: 'gestion_territorial'
  },
  {
    id: 'USR-1004',
    name: 'Dra. Elena Gómez Soler',
    cedula: '31894021',
    email: 'tesoreria@campanaganadora.co',
    role: 'administrador',
    roleName: 'Tesorera & Auditora CNE',
    moduleName: 'Gestión Administrativa',
    badgeColor: 'bg-[#0A84FF]/20 text-[#64D2FF] border-[#0A84FF]/35',
    icon: DollarSign,
    defaultView: 'modulo_admin'
  },
  {
    id: 'USR-1005',
    name: 'Santiago Pérez Jurado',
    cedula: '1098471203',
    email: 'testigo.mesa04@campanaganadora.co',
    role: 'testigo_electoral',
    roleName: 'Testigo Electoral de Mesa E-14',
    moduleName: 'Gestión Territorial',
    badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    icon: Vote,
    defaultView: 'testigo_campo'
  },
  {
    id: 'USR-1006',
    name: 'Andrés Felipe Morales',
    cedula: '1017283904',
    email: 'jurado.puesto12@campanaganadora.co',
    role: 'jurado_mesa',
    roleName: 'Jurado de Votación Día E',
    moduleName: 'Gestión Territorial',
    badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
    icon: Shield,
    defaultView: 'jurado_campo'
  }
];

export const getModuleContextLabel = (envId?: string) => {
  switch (envId) {
    case 'administrativa':
      return 'GESTIÓN ADMINISTRATIVA';
    case 'estrategica':
    case 'estrategia':
      return 'GESTIÓN ESTRATÉGICA';
    case 'territorial':
    case 'territorio':
    case 'dia_e':
      return 'GESTIÓN TERRITORIAL';
    default:
      return 'CONTROL ELECTORAL';
  }
};

export interface ModuleLoginTheme {
  id: string;
  leftBg: string;
  glowColor: string;
  glowColorHex: string;
  shieldGradient: string;
  shieldInnerBg: string;
  shieldGlow: string;
  brandAccentText: string;
  backBtn: string;
  securityIconText: string;
  recoveryLink: string;
  inputFocus: string;
  checkboxAccent: string;
  submitButton: string;
  ambientGlow: string;
}

const createSapphireLoginTheme = (
  id: string,
  overrides: Partial<ModuleLoginTheme> = {}
): ModuleLoginTheme => ({
  id,
  leftBg: 'bg-gradient-to-b from-[#0B1830] via-[#081122] to-[#050B18]',
  glowColor: 'rgba(10, 132, 255, 0.28)',
  glowColorHex: '#0A84FF',
  shieldGradient: 'from-[#64D2FF] via-[#0A84FF] to-[#5E5CE6]',
  shieldInnerBg: 'bg-[#071226]',
  shieldGlow: 'shadow-[0_10px_30px_rgba(10,132,255,0.45)]',
  brandAccentText: 'text-[#64D2FF]',
  backBtn: 'text-[#64D2FF] border-[#0A84FF]/35 hover:bg-[#0A84FF]/15 hover:border-[#64D2FF]/60',
  securityIconText: 'text-[#64D2FF]',
  recoveryLink: 'text-[#64D2FF] hover:text-white',
  inputFocus: 'focus-within:border-[#0A84FF] focus-within:ring-2 focus-within:ring-[#0A84FF]/25',
  checkboxAccent: 'accent-[#0A84FF] text-[#0A84FF] focus:ring-[#0A84FF]/30',
  submitButton: 'bg-gradient-to-r from-[#0A84FF] via-[#007AFF] to-[#5E5CE6] shadow-[0_10px_28px_rgba(10,132,255,0.42)]',
  ambientGlow: 'bg-[#0A84FF]/16',
  ...overrides,
});

export const MODULE_LOGIN_THEMES: Record<string, ModuleLoginTheme> = {
  administrativa: createSapphireLoginTheme('administrativa'),
  estrategica: createSapphireLoginTheme('estrategica', {
    glowColor: 'rgba(94, 92, 230, 0.28)',
    glowColorHex: '#5E5CE6',
  }),
  territorial: createSapphireLoginTheme('territorial', {
    glowColor: 'rgba(50, 173, 230, 0.28)',
    glowColorHex: '#32ADE6',
  }),
  // Backward compatibility aliases
  estrategia: createSapphireLoginTheme('estrategia', {
    glowColor: 'rgba(94, 92, 230, 0.28)',
    glowColorHex: '#5E5CE6',
  }),
  territorio: createSapphireLoginTheme('territorio', {
    glowColor: 'rgba(50, 173, 230, 0.28)',
    glowColorHex: '#32ADE6',
  }),
  dia_e: createSapphireLoginTheme('dia_e', {
    glowColor: 'rgba(50, 173, 230, 0.28)',
    glowColorHex: '#32ADE6',
  }),
};

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AuthUser, initialRoute?: ViewMode) => void;
  targetModule?: string;
  targetView?: ViewMode;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  targetModule,
  targetView
}) => {
  // Step 1: 'select_environment' | Step 2: 'credentials'
  const [step, setStep] = useState<'select_environment' | 'credentials'>('select_environment');
  const [selectedEnv, setSelectedEnv] = useState<AccessEnvironment | null>(null);

  // Active theme based on selected module
  const currentTheme: ModuleLoginTheme = (selectedEnv ? MODULE_LOGIN_THEMES[selectedEnv.id] : null) || MODULE_LOGIN_THEMES.administrativa || MODULE_LOGIN_THEMES.estrategica;

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecovering, setIsRecovering] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);

  // RBAC mismatch state
  const [rbacMismatch, setRbacMismatch] = useState<{
    user: AuthUser;
    suggestedRoute: ViewMode;
    suggestedModuleName: string;
    userRoleLabel: string;
  } | null>(null);

  // Initialize or reset flow upon opening
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setIsLoading(false);
      setIdentifier('');
      setPassword('');
      setRecoveryMessage(null);
      setRbacMismatch(null);

      // If a specific targetView was explicitly passed, match to its environment and go directly to credentials
      if (targetView) {
        const matched = ACCESS_ENVIRONMENTS.find(e => 
          e.targetView === targetView || 
          (targetView === 'modulo_admin' && e.id === 'administrativa') ||
          (targetView === 'gestion_estrategica' && e.id === 'estrategica') ||
          (targetView === 'gestion_territorial' && e.id === 'territorial') ||
          (targetView === 'encuestas' && e.id === 'territorial') ||
          (targetView === 'testigo_campo' && e.id === 'territorial') ||
          (targetView === 'jurado_campo' && e.id === 'territorial')
        );
        if (matched) {
          setSelectedEnv(matched);
          setStep('credentials');
          return;
        }
      }

      // Default: Step 1 (Module Gatekeeper Selector)
      setSelectedEnv(null);
      setStep('select_environment');
    }
  }, [isOpen, targetView, targetModule]);

  if (!isOpen) return null;

  const handleSelectEnvironment = (env: AccessEnvironment) => {
    setSelectedEnv(env);
    setErrorMsg(null);
    setRecoveryMessage(null);
    setRbacMismatch(null);
    setStep('credentials');
  };

  const handleBackToSelector = () => {
    setStep('select_environment');
    setErrorMsg(null);
    setRecoveryMessage(null);
    setRbacMismatch(null);
  };

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRbacMismatch(null);

    const email = identifier.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      setErrorMsg('Ingresa el correo electrónico registrado en el sistema.');
      return;
    }
    if (!password) {
      setErrorMsg('Ingresa tu contraseña.');
      return;
    }

    setIsLoading(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError || !authData.user) {
        const authMessage = String(authError?.message || '').toLowerCase();
        const code = authMessage.includes('invalid login credentials')
          ? 'AUTH_INVALID_CREDENTIALS'
          : authMessage.includes('email not confirmed')
            ? 'AUTH_EMAIL_NOT_CONFIRMED'
            : authMessage.includes('rate limit')
              ? 'AUTH_RATE_LIMIT'
              : authMessage.includes('fetch') || authMessage.includes('network')
                ? 'AUTH_NETWORK_ERROR'
                : 'AUTH_SESSION_ERROR';
        console.warn('Authentication rejected', { code, source: 'campaign-login' });
        if (code === 'AUTH_EMAIL_NOT_CONFIRMED') {
          throw new Error('Tu correo está pendiente de confirmación. Usa "¿Olvidaste tu contraseña?" para activar el acceso de forma segura.');
        }
        if (code === 'AUTH_RATE_LIMIT') {
          throw new Error('Demasiados intentos. Espera unos minutos antes de volver a intentar.');
        }
        if (code === 'AUTH_NETWORK_ERROR') {
          throw new Error('No fue posible conectar con el servicio de acceso. Intenta nuevamente.');
        }
        throw new Error('Correo o contraseña incorrectos.');
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id,email,display_name,role,status,client_id,campaign_id,allowed_modules')
        .eq('id', authData.user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        const rawErr = `${profileError?.code || ''} ${profileError?.message || ''}`.toLowerCase();
        if (rawErr.includes('pgrst205') || rawErr.includes('schema cache') || rawErr.includes('does not exist')) {
          throw new Error('La tabla public.profiles aún no está creada en Supabase. Ejecuta el script SQL de migración en tu proyecto Supabase.');
        }
        throw new Error('Tu cuenta no tiene un perfil autorizado en el sistema.');
      }
      if (!['ACTIVE', 'ACTIVO'].includes(String(profile.status || '').toUpperCase())) {
        await supabase.auth.signOut();
        throw new Error('Tu cuenta está inactiva o suspendida.');
      }

      if (profile.campaign_id) {
        const { data: campaign } = await supabase
          .from('campaigns')
          .select('id,estado')
          .eq('id', profile.campaign_id)
          .maybeSingle();

        if (campaign && ['SUSPENDIDA', 'CANCELADA'].includes(String(campaign.estado || '').toUpperCase())) {
          await supabase.auth.signOut();
          throw new Error('La campaña asociada a tu cuenta se encuentra temporalmente suspendida o inactiva.');
        }
      }

      const roleMap: Record<string, { role: UserRole; label: string; defaultRoute: ViewMode; defaultModule: string }> = {
        GLOBAL_ADMIN: { role: 'superadmin', label: 'Administrador Global', defaultRoute: 'global_admin', defaultModule: 'Gobernanza Global' },
        SUPERADMIN: { role: 'superadmin', label: 'Superadministrador', defaultRoute: 'global_admin', defaultModule: 'Gobernanza Global' },
        superadmin: { role: 'superadmin', label: 'Superadministrador', defaultRoute: 'global_admin', defaultModule: 'Gobernanza Global' },
        ADMIN_CLIENTE: { role: 'administrador', label: 'Administrador de campaña', defaultRoute: 'modulo_admin', defaultModule: 'Campaña & Estrategia' },
        ADMINISTRADOR: { role: 'administrador', label: 'Administrador General', defaultRoute: 'modulo_admin', defaultModule: 'Campaña & Estrategia' },
        administrador: { role: 'administrador', label: 'Administrador de campaña', defaultRoute: 'modulo_admin', defaultModule: 'Campaña & Estrategia' },
        DIRECTOR: { role: 'candidato', label: 'Director estratégico', defaultRoute: 'gestion_estrategica', defaultModule: 'Campaña & Estrategia' },
        candidato: { role: 'candidato', label: 'Candidato Oficial', defaultRoute: 'gestion_estrategica', defaultModule: 'Campaña & Estrategia' },
        COORDINADOR: { role: 'coordinador_general_zona', label: 'Coordinador territorial', defaultRoute: 'gestion_territorial', defaultModule: 'Operación Territorial' },
        coordinador_general_zona: { role: 'coordinador_general_zona', label: 'Coordinador territorial', defaultRoute: 'gestion_territorial', defaultModule: 'Operación Territorial' },
        USUARIO: { role: 'territorial', label: 'Usuario territorial', defaultRoute: 'gestion_territorial', defaultModule: 'Operación Territorial' },
        territorial: { role: 'territorial', label: 'Usuario territorial', defaultRoute: 'gestion_territorial', defaultModule: 'Operación Territorial' },
        USUARIO_LIMITADO: { role: 'lider', label: 'Líder barrial / comunal', defaultRoute: 'gestion_territorial', defaultModule: 'Operación Territorial' },
        lider: { role: 'lider', label: 'Líder barrial / comunal', defaultRoute: 'gestion_territorial', defaultModule: 'Operación Territorial' },
        TESTIGO: { role: 'testigo_electoral', label: 'Testigo Electoral', defaultRoute: 'testigo_campo', defaultModule: 'Día E & Testigos' },
        testigo_electoral: { role: 'testigo_electoral', label: 'Testigo Electoral', defaultRoute: 'testigo_campo', defaultModule: 'Día E & Testigos' },
        JURADO: { role: 'jurado_mesa', label: 'Jurado de Votación', defaultRoute: 'jurado_campo', defaultModule: 'Día E & Jurados' },
        jurado_mesa: { role: 'jurado_mesa', label: 'Jurado de Votación', defaultRoute: 'jurado_campo', defaultModule: 'Día E & Jurados' }
      };

      const mapped = roleMap[profile.role] || {
        role: 'territorial' as UserRole,
        label: 'Usuario Registrado',
        defaultRoute: 'gestion_territorial' as ViewMode,
        defaultModule: 'Operación Territorial'
      };

      const { data: permissionRows } = await supabase
        .from('user_permissions')
        .select('function_code,actions')
        .eq('user_id', profile.id);

      const permissions = (permissionRows || [])
        .filter((permission: any) => Array.isArray(permission.actions) && permission.actions.includes('ACCESS'))
        .map((permission: any) => String(permission.function_code));

      const isSuperadmin = isGlobalAdminRole(profile.role);

      const user: AuthUser = {
        id: profile.id,
        name: profile.display_name || email.split('@')[0],
        email: profile.email || email,
        role: mapped.role,
        roleName: mapped.label,
        moduleName: selectedEnv?.title || targetModule || 'Sistema Electoral',
        clientId: isSuperadmin ? undefined : (profile.client_id || undefined),
        clientName: isSuperadmin 
          ? 'Modo Exploración (Cero-Acceso)'
          : (profile.client_id || profile.campaign_id ? 'Campaña autorizada' : 'Administración Electoral'),
        campaignId: isSuperadmin ? undefined : (profile.campaign_id ? String(profile.campaign_id) : undefined),
        permissions
      };

      // RBAC CHECK: Validate if the user role matches the selected environment
      if (selectedEnv) {
        const isAllowedForEnv = isSuperadmin || 
          selectedEnv.allowedRoles.includes(profile.role) || 
          selectedEnv.allowedRoles.includes(mapped.role);

        if (!isAllowedForEnv) {
          // Deny access to selected module but offer direct redirection to their assigned module
          setRbacMismatch({
            user,
            suggestedRoute: mapped.defaultRoute,
            suggestedModuleName: mapped.defaultModule,
            userRoleLabel: mapped.label
          });
          return;
        }
      }

      // Successful matching login
      const destination = selectedEnv ? selectedEnv.targetView : targetView;
      onLoginSuccess(user, destination);
      onClose();
    } catch (error: any) {
      setErrorMsg(error?.message || 'No fue posible validar el acceso.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordRecovery = async () => {
    setErrorMsg(null);
    setRecoveryMessage(null);
    const email = identifier.trim().toLowerCase();
    if (!email || !email.includes('@')) {
      setErrorMsg('Ingresa primero el correo electrónico registrado.');
      return;
    }
    setIsRecovering(true);
    try {
      const redirectTo = `${window.location.origin}/?type=recovery&returnTo=campaign`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) {
        throw new Error('No fue posible solicitar la recuperación en este momento.');
      }
      setRecoveryMessage('Si el correo está registrado, recibirás un enlace seguro para crear una contraseña nueva.');
    } catch (error: any) {
      setErrorMsg(error?.message || 'No fue posible solicitar la recuperación.');
    } finally {
      setIsRecovering(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#020617]/85 backdrop-blur-md"
        />

        {/* Modal Container (Apple iOS Sheet) */}
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Acceso al sistema"
          layout
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className={`relative w-full mx-auto my-auto ios-sheet-modal backdrop-blur-2xl backdrop-saturate-[180%] z-10 text-slate-100 max-h-[calc(100dvh-1.5rem)] sm:max-h-[92dvh] overflow-y-auto overflow-x-hidden overscroll-contain box-border font-sans will-change-[transform,opacity] transform-gpu ${
            step === 'select_environment' ? 'max-w-5xl p-5 sm:p-7' : 'max-w-4xl p-0'
          }`}
        >
          {step === 'select_environment' && <div className="ios-sheet-grabber mb-4" />}
          {/* Ambient Lighting (Single Commercial Apple Sapphire Blue) */}
          <div className={`absolute -top-24 -left-24 w-72 h-72 rounded-full blur-3xl pointer-events-none transform-gpu transition-colors duration-500 ${step === 'credentials' ? currentTheme.ambientGlow : 'bg-[#0A84FF]/14'}`} />
          <div className={`absolute -bottom-24 -right-24 w-72 h-72 rounded-full blur-3xl pointer-events-none transform-gpu transition-colors duration-500 ${step === 'credentials' ? currentTheme.ambientGlow : 'bg-[#5E5CE6]/14'}`} />

          {/* Close button for Step 1 */}
          {step === 'select_environment' && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 min-h-[44px] min-w-[44px] p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-300 hover:text-white transition-all cursor-pointer z-20 flex items-center justify-center"
              aria-label="Cerrar modal"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* ======================================================== */}
          {/* STEP 1: SELECTOR DE ENTORNO / MÓDULO (MODULE GATEKEEPER) */}
          {/* ======================================================== */}
          {step === 'select_environment' && (
            <motion.div
              key="step-selector"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 will-change-[transform,opacity] transform-gpu"
            >
              {/* Header */}
              <div className="mb-6 pr-12">
                <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
                  <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#0A84FF]/15 text-[#64D2FF] border border-[#0A84FF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                    Control de Acceso • Paso 1 de 2
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    TLS 1.3
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight font-display">
                  ¿A qué módulo o entorno deseas ingresar?
                </h2>
                <p className="text-xs sm:text-sm text-slate-300/80 mt-1.5 leading-relaxed">
                  Selecciona tu área de operación para desplegar el formulario de autenticación contextual correspondiente.
                </p>
              </div>

              {/* 3 Cards Grid with GPU Stagger Cascade under 0.25s */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 my-4">
                {ACCESS_ENVIRONMENTS.map((env, index) => {
                  const Icon = env.icon;
                  return (
                    <motion.button
                      type="button"
                      key={env.id}
                      initial={{ opacity: 0, y: 14, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{
                        duration: 0.18,
                        delay: index * 0.035,
                        ease: [0.16, 1, 0.3, 1]
                      }}
                      onClick={() => handleSelectEnvironment(env)}
                      className={`group relative w-full text-left flex flex-col justify-between p-5 rounded-[22px] bg-gradient-to-b ${env.colorScheme.bg} border ${env.colorScheme.border} ${env.colorScheme.hoverBorder} ${env.colorScheme.glow} shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] hover:-translate-y-1 active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#64D2FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070E1D] transition-[transform,box-shadow,border-color,opacity] duration-[180ms] [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)] cursor-pointer overflow-hidden will-change-[transform,box-shadow] transform-gpu`}
                    >
                      {/* Top Specular Liquid Glass Hairline */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[#64D2FF]/50 to-transparent opacity-70 group-hover:opacity-100 transition-opacity"
                      />

                      <div className="w-full">
                        {/* Top Icon & Badge */}
                        <div className="flex items-center justify-between gap-2 mb-4">
                          <div className="ios-app-icon w-11 h-11 group-hover:scale-105 transition-transform duration-[180ms] shrink-0">
                            <Icon className="w-5 h-5 text-white" />
                          </div>
                          <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full ${env.colorScheme.badgeBg} ${env.colorScheme.badgeText} border ${env.colorScheme.badgeBorder} whitespace-nowrap`}>
                            {env.badge}
                          </span>
                        </div>

                        {/* Title & Category */}
                        <h3 className="text-[15px] font-bold text-white group-hover:text-white transition-colors duration-[160ms] font-display tracking-tight">
                          {env.title}
                        </h3>
                        <p className="text-[11px] font-medium text-[#64D2FF]/75 mt-0.5 font-sans">
                          {env.category}
                        </p>

                        {/* Description */}
                        <p className="text-xs text-slate-300/85 mt-2.5 leading-relaxed">
                          {env.description}
                        </p>
                      </div>

                      {/* Footer Action */}
                      <div className="w-full mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-300 group-hover:text-white transition-colors duration-[160ms]">
                          Ingresar aquí
                        </span>
                        <div className={`w-8 h-8 rounded-xl ${env.colorScheme.iconBg} border flex items-center justify-center ${env.colorScheme.iconText} group-hover:bg-[#0A84FF] group-hover:border-[#64D2FF]/70 group-hover:text-white group-hover:translate-x-0.5 transition-all duration-[180ms] [transition-timing-function:cubic-bezier(0.2,0.8,0.2,1)] will-change-transform transform-gpu`}>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Security Policy Badge */}
              <div className="mt-5 px-3.5 py-3 rounded-2xl bg-[#060E1F]/80 border border-[#0A84FF]/20 text-[11px] text-slate-300/85 flex items-center gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <ShieldCheck className="w-4 h-4 text-[#64D2FF] shrink-0" />
                <span>
                  Autenticación con protección Zero-Knowledge y validación estricta de privilegios RBAC por campaña.
                </span>
              </div>
            </motion.div>
          )}

          {/* ======================================================== */}
          {/* STEP 2: NUEVO DISEÑO SPLIT CARD GLASSMORPHISM 50/50     */}
          {/* ======================================================== */}
          {step === 'credentials' && selectedEnv && (
            <motion.div
              key="step-credentials"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="relative z-10 w-full grid grid-cols-1 md:grid-cols-2 min-h-[520px]"
            >
              {/* Botón de Cierre Superior Derecho para toda la tarjeta */}
              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 min-h-[44px] min-w-[44px] p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-slate-300 hover:text-white transition-all cursor-pointer z-30 flex items-center justify-center shadow-md"
                aria-label="Cerrar modal"
              >
                <X className="w-4 h-4" />
              </button>

              {/* ---------------------------------------------------- */}
              {/* COLUMNA IZQUIERDA: BRANDING & CONTEXTO DEL MÓDULO    */}
              {/* ---------------------------------------------------- */}
              <div className={`relative p-6 sm:p-8 md:p-10 flex flex-col justify-between items-center text-center overflow-hidden border-b md:border-b-0 md:border-r border-white/10 ${currentTheme.leftBg}`}>
                {/* Resplandor radial suave y difuso centrado detrás del imagotipo (sin líneas) */}
                <div
                  className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full blur-[85px] opacity-25 pointer-events-none transition-all duration-300"
                  style={{ backgroundColor: currentTheme.glowColorHex }}
                />

                {/* Spacer top */}
                <div className="hidden md:block w-full h-4" />

                {/* Brand & Isotipo Container */}
                <div className="relative z-10 flex flex-col items-center justify-center my-auto py-4 sm:py-6 w-full max-w-xs">
                  {/* Isotipo: Apple Squircle con resplandor dinámico */}
                  <div className="flex items-center gap-3.5 mb-6">
                    <div className={`ios-app-icon relative w-12 h-12 p-[2px] ${currentTheme.shieldGlow} shrink-0 flex items-center justify-center transition-all duration-300 ease-out`}>
                      <div className={`w-full h-full ${currentTheme.shieldInnerBg} rounded-[25%] flex items-center justify-center transition-colors duration-300`}>
                        <Shield className="w-6 h-6 text-white stroke-[2.2]" />
                      </div>
                    </div>
                    <div className="text-left">
                      <span className="block text-[9px] font-mono font-bold tracking-[0.24em] text-[#64D2FF]/80 uppercase">
                        PLATAFORMA OFICIAL
                      </span>
                      <span className="text-xl font-black tracking-tight font-display whitespace-nowrap">
                        <span className="text-white">Campaña </span>
                        <span className={`transition-colors duration-300 ${currentTheme.brandAccentText}`}>Ganadora</span>
                      </span>
                    </div>
                  </div>

                  {/* Separador: ACCESO AL SISTEMA */}
                  <div className="relative w-full my-4 flex items-center justify-center">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-800/90" />
                    </div>
                    <span className="relative px-3.5 bg-[#081122] text-[9.5px] uppercase font-mono font-semibold tracking-[0.22em] text-slate-400">
                      ACCESO AL SISTEMA
                    </span>
                  </div>

                  {/* Contexto Dinámico del Módulo Seleccionado */}
                  <div className="mt-2 text-center">
                    <h3 className="text-xs sm:text-sm font-bold tracking-[0.16em] text-slate-200 uppercase font-mono leading-relaxed">
                      {getModuleContextLabel(selectedEnv.id)}
                    </h3>
                  </div>

                  {/* Enlace o botón interactivo: Cambiar de módulo */}
                  <button
                    type="button"
                    onClick={handleBackToSelector}
                    className={`inline-flex items-center gap-1.5 mt-5 px-3.5 py-2 min-h-[40px] rounded-full bg-[#0B1730]/80 border text-xs font-medium transition-all duration-300 cursor-pointer group shadow-sm ${currentTheme.backBtn}`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
                    <span>Cambiar de módulo</span>
                  </button>
                </div>

                {/* Footer de seguridad */}
                <div className="relative z-10 w-full pt-3 flex items-center justify-center gap-1.5 text-[10px] font-mono text-slate-500">
                  <ShieldCheck className={`w-3.5 h-3.5 transition-colors duration-300 ${currentTheme.securityIconText}`} />
                  <span>Cifrado TLS 1.3 • Zero-Knowledge</span>
                </div>
              </div>

              {/* ---------------------------------------------------- */}
              {/* COLUMNA DERECHA: FORMULARIO DE CREDENCIALES          */}
              {/* ---------------------------------------------------- */}
              <div className="relative p-6 sm:p-8 md:p-10 pb-8 bg-[#090f1d] flex flex-col justify-center">
                {/* Cabecera */}
                <div className="mb-6 pr-8">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-display">
                    Bienvenido
                  </h2>
                  <p className="text-slate-400 text-xs sm:text-sm mt-1">
                    Ingresa tus credenciales oficiales para continuar.
                  </p>
                </div>

                {/* Alerta de Desajuste RBAC */}
                {rbacMismatch && (
                  <div className="p-3.5 mb-4 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="block text-amber-300 font-bold mb-0.5">
                          Acceso Restringido por Rol (RBAC)
                        </strong>
                        <p className="leading-relaxed text-[11px]">
                          Credenciales válidas, pero tu rol (<strong>{rbacMismatch.userRoleLabel}</strong>) no tiene acceso al módulo <strong>{selectedEnv.title}</strong>.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onLoginSuccess(rbacMismatch.user, rbacMismatch.suggestedRoute);
                        onClose();
                      }}
                      className="w-full mt-2.5 py-2 px-3 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 hover:brightness-110 active:scale-[0.98] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
                    >
                      <span>Ir a mi módulo ({rbacMismatch.suggestedModuleName})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Mensaje de Error */}
                {errorMsg && !rbacMismatch && (
                  <div className="p-3 mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span className="break-words min-w-0">{errorMsg}</span>
                  </div>
                )}

                {/* Mensaje de Recuperación */}
                {recoveryMessage && (
                  <div className="p-3 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span className="break-words min-w-0">{recoveryMessage}</span>
                  </div>
                )}

                {/* Formulario */}
                <form onSubmit={handleCredentialsSubmit} className="space-y-4 w-full">
                  {/* Campo 1: USUARIO / CORREO ELECTRÓNICO */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-semibold text-slate-300 tracking-wider uppercase"
                    >
                      USUARIO / CORREO ELECTRÓNICO
                    </label>
                    <div className={`relative flex items-center w-full bg-[#0a1120] border border-slate-700/80 rounded-xl px-3.5 py-2.5 transition-all duration-200 ${currentTheme.inputFocus}`}>
                      <span className="text-slate-500 text-sm font-mono mr-2.5 select-none shrink-0">
                        @
                      </span>
                      <input
                        type="email"
                        name="email"
                        id="login-email"
                        autoComplete="username email"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="usuario@campana.com"
                        className="login-decorated-input w-full bg-transparent border-none p-0 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-0 dark-autofill"
                        required
                      />
                    </div>
                  </div>

                  {/* Campo 2: CONTRASEÑA */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="login-password"
                        className="text-xs font-semibold text-slate-300 tracking-wider uppercase"
                      >
                        CONTRASEÑA
                      </label>
                      <button
                        type="button"
                        onClick={handlePasswordRecovery}
                        disabled={isRecovering || isLoading}
                        className={`text-xs font-medium transition-colors duration-200 cursor-pointer disabled:opacity-50 ${currentTheme.recoveryLink}`}
                      >
                        {isRecovering ? 'Enviando enlace…' : '¿Olvidaste tu contraseña?'}
                      </button>
                    </div>
                    <div className={`relative flex items-center w-full bg-[#0a1120] border border-slate-700/80 rounded-xl px-3.5 py-2.5 transition-all duration-200 ${currentTheme.inputFocus}`}>
                      <span className="text-slate-500 text-sm font-mono mr-2.5 select-none shrink-0">
                        #
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        name="password"
                        id="login-password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="login-decorated-input w-full bg-transparent border-none p-0 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:ring-0 dark-autofill"
                        required
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setShowPassword((prev) => !prev);
                        }}
                        title={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                        aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                        className="ml-2 text-slate-400 hover:text-slate-200 focus:outline-none transition-colors p-1 shrink-0 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Checkbox: Recordar este dispositivo */}
                  <div className="pt-0.5">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none text-slate-400 hover:text-slate-300 text-sm">
                      <input
                        type="checkbox"
                        checked={rememberDevice}
                        onChange={(e) => setRememberDevice(e.target.checked)}
                        className={`w-4 h-4 rounded border-slate-700 bg-[#0d1627] cursor-pointer transition-colors duration-300 ${currentTheme.checkboxAccent}`}
                      />
                      <span>Recordar este dispositivo</span>
                    </label>
                  </div>

                  {/* Botón Primario: Iniciar Sesión */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`w-full mt-2 py-3.5 px-4 rounded-xl ${currentTheme.submitButton} hover:brightness-110 hover:-translate-y-0.5 active:scale-[0.98] text-white font-bold text-sm transition-all duration-300 cursor-pointer flex items-center justify-center gap-2`}
                  >
                    {isLoading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Validando credenciales...</span>
                      </>
                    ) : (
                      <span>Iniciar Sesión</span>
                    )}
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

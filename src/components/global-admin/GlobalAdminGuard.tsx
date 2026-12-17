import React, { useState, useEffect } from 'react';
import { GlobalAdminService } from '../../services/globalAdminService';
import { GlobalAdminSession } from '../../types/globalAdmin';
import { GlobalAdminLayout } from './GlobalAdminLayout';
import { 
  ShieldAlert, 
  Lock, 
  KeyRound, 
  Eye, 
  EyeOff, 
  Loader2, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowLeft,
  Terminal,
  Cpu
} from 'lucide-react';

interface GlobalAdminGuardProps {
  onBackToApp?: () => void;
  onLogout?: () => void;
}

export const GlobalAdminGuard: React.FC<GlobalAdminGuardProps> = ({ onBackToApp, onLogout }) => {
  const [session, setSession] = useState<GlobalAdminSession | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [accessDenied, setAccessDenied] = useState<boolean>(false);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(null);

  // Check existing session on mount
  useEffect(() => {
    async function checkAuth() {
      try {
        setLoading(true);
        const res = await GlobalAdminService.verifySession();
        if (res.valid && res.session?.user?.role === 'GLOBAL_ADMIN') {
          setSession(res.session);
        } else {
          GlobalAdminService.clearSession();
        }
      } catch (err: any) {
        // Not authenticated or invalid token
        GlobalAdminService.clearSession();
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setAccessDenied(false);

    try {
      const res = await GlobalAdminService.login(email, password);
      if (res.session && res.session.user.role === 'GLOBAL_ADMIN') {
        setSession(res.session);
      } else {
        setAccessDenied(true);
        setError('El usuario no posee permisos de Administrador Global.');
      }
    } catch (err: any) {
      setError(err.message || 'Error al autenticar en el Panel Global.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await GlobalAdminService.logout();
    setSession(null);
    setPassword('');
    if (onLogout) {
      onLogout();
    } else {
      onBackToApp?.();
    }
  };

  const handleReturn = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof window !== 'undefined') {
      window.location.hash = '';
      window.history.replaceState(null, '', '/');
    }
    onBackToApp?.();
  };

  const handlePasswordRecovery = async () => {
    setError(null);
    setRecoveryMessage(null);
    if (!email.trim()) {
      setError('Ingresa primero el correo del administrador global.');
      return;
    }
    try {
      setSubmitting(true);
      const result = await GlobalAdminService.requestPasswordReset(email);
      setRecoveryMessage(result.message);
    } catch (err: any) {
      setError(err.message || 'No fue posible solicitar la recuperación.');
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Loading State
  if (loading) {
    return (
      <div className="global-admin-auth min-h-[100dvh] bg-[#040812] flex flex-col items-center justify-center p-4 text-slate-100">
        <div className="ios-liquid-glass flex items-center gap-3.5 rounded-full px-6 py-4 shadow-2xl">
          <Loader2 className="w-5 h-5 text-[#64D2FF] animate-spin" />
          <span className="text-sm font-medium text-slate-200">
            Verificando protocolo de seguridad global…
          </span>
        </div>
      </div>
    );
  }

  // 2. Authenticated -> Render Full Global Admin Layout
  if (session && session.user.role === 'GLOBAL_ADMIN') {
    return (
      <GlobalAdminLayout 
        session={session} 
        onLogout={handleLogout} 
        onExitToApp={onBackToApp} 
      />
    );
  }

  // 3. Login Gateway (Main Page Apple Sapphire Liquid Glass)
  return (
    <div className="global-admin-auth min-h-[100dvh] bg-[#040812] text-[#F5F5F7] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden selection:bg-[#0A84FF] selection:text-white">
      {/* Main-Page Sapphire Ambient Lighting */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(circle at 50% 0%, rgba(10,132,255,0.18) 0%, rgba(94,92,230,0.08) 42%, transparent 72%)' }}
      />

      {/* Main Security Glass Card */}
      <div className="ios-liquid-glass w-full max-w-[min(94vw,450px)] mx-auto rounded-[30px] p-6 sm:p-8 shadow-2xl relative z-10 box-border">
        {/* Security Badge Header */}
        <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-2.5 sm:gap-3 mb-6 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
            <div className="ios-app-icon w-11 h-11 shrink-0">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex flex-wrap items-center gap-1.5 sm:gap-2 font-display leading-snug">
                <span>Terminal <span className="text-apple-gradient">Global Admin</span></span>
                <span className="text-[10px] font-bold bg-[#0A84FF]/15 text-[#64D2FF] px-2 py-0.5 rounded-full border border-[#0A84FF]/35 shrink-0">L10</span>
              </h1>
              <p className="text-xs text-slate-400 font-sans leading-relaxed">Acceso Restringido · Master System</p>
            </div>
          </div>
          <div className="ios-liquid-pill flex items-center gap-1.5 px-2.5 py-1 rounded-full shrink-0 self-start sm:self-center">
            <span className="w-2 h-2 rounded-full bg-[#30D158]" />
            <span className="text-[11px] font-semibold text-[#30D158]">TLS 1.3</span>
          </div>
        </div>

        {/* Access Denied Banner if applicable */}
        {accessDenied && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs font-sans flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold block text-rose-200">403 Acceso Denegado</strong>
              Tu cuenta no cuenta con autorización de Administrador Global.
            </div>
          </div>
        )}

        {/* Error message */}
        {error && !accessDenied && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs font-sans flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span className="break-words min-w-0">{error}</span>
          </div>
        )}

        {recoveryMessage && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3.5 text-xs text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span className="break-words min-w-0">{recoveryMessage}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-sans font-semibold text-slate-200 mb-1.5">
              Correo de Administrador Global
            </label>
            <div className="relative">
              <input
                type="email"
                required
                autoComplete="username email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@campanaganadora.co"
                spellCheck={false}
                autoCapitalize="none"
                className="w-full bg-[#060E20]/85 border border-white/14 rounded-2xl px-4 py-2.5 text-base sm:text-sm font-medium text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45 focus:border-[#0A84FF] transition-all dark-autofill min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5 gap-2">
              <label className="block text-xs font-sans font-semibold text-slate-200">
                Clave de Acceso Maestra
              </label>
              <button
                type="button"
                onClick={handlePasswordRecovery}
                disabled={submitting}
                className="min-h-[36px] text-xs font-semibold text-[#64D2FF] hover:text-white disabled:opacity-50 cursor-pointer transition-colors"
              >
                Restablecer contraseña
              </button>
            </div>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••••••"
                className="w-full bg-[#060E20]/85 border border-white/14 rounded-2xl pl-4 pr-12 py-2.5 text-base sm:text-sm font-medium text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45 focus:border-[#0A84FF] transition-all dark-autofill min-h-[44px]"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setShowPassword((prev) => !prev);
                }}
                title={showPassword ? "Ocultar clave maestra" : "Mostrar clave maestra"}
                aria-label={showPassword ? "Ocultar clave maestra" : "Mostrar clave maestra"}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-xl text-slate-400 hover:text-[#64D2FF] hover:bg-white/10 active:scale-95 transition-all cursor-pointer z-20 focus:outline-none min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4 pointer-events-none" />
                ) : (
                  <Eye className="w-4 h-4 pointer-events-none" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="ios-btn-primary w-full min-h-[48px] mt-2 text-sm disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Desencriptando sesión…</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Autorizar Ingreso Global</span>
              </>
            )}
          </button>
        </form>

        {/* Back Button */}
        {onBackToApp && (
          <div className="mt-5 pt-5 border-t border-white/10">
            <button
              type="button"
              onClick={handleReturn}
              className="ios-btn-secondary w-full min-h-[46px] text-xs sm:text-sm"
            >
              <ArrowLeft className="w-4 h-4 shrink-0 text-[#64D2FF]" />
              <span>Volver a la interfaz principal</span>
            </button>
          </div>
        )}
      </div>

      {/* Security Footer Notice */}
      <div className="mt-6 text-center text-[11px] font-medium text-slate-400 max-w-sm">
        <p>Auditoría en tiempo real activa · Sesiones protegidas SHA-256 y RLS</p>
      </div>
    </div>
  );
};

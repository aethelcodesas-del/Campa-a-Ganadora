import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { GlobalAdminMetrics, GlobalAdminTab } from '../../../types/globalAdmin';
import { GlobalAdminService } from '../../../services/globalAdminService';
import { iosStaggerContainerVariants, iosStaggerCardVariants } from '../../../utils/appleMotion';
import {
  Users,
  ShieldCheck,
  Flag,
  Layers,
  Activity,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  RefreshCw,
  Lock,
  FileText,
  CheckCircle2,
  Globe,
  Server
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface GlobalAdminDashboardProps {
  onNavigateTab: (tab: GlobalAdminTab) => void;
}

export const GlobalAdminDashboard: React.FC<GlobalAdminDashboardProps> = ({ onNavigateTab }) => {
  const [metrics, setMetrics] = useState<GlobalAdminMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      const data = await GlobalAdminService.getMetrics();
      setMetrics(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error al cargar métricas del sistema');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMetrics();

    const handleDataChange = () => {
      fetchMetrics(true);
    };

    window.addEventListener('global-admin-users-changed', handleDataChange);
    window.addEventListener('platform-data-changed', handleDataChange);
    window.addEventListener('campaign-jurisdiction-changed', handleDataChange);
    window.addEventListener('permissions-updated', handleDataChange);
    window.addEventListener('focus', handleDataChange);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchMetrics(true);
      }
    }, 20000);

    return () => {
      window.removeEventListener('global-admin-users-changed', handleDataChange);
      window.removeEventListener('platform-data-changed', handleDataChange);
      window.removeEventListener('campaign-jurisdiction-changed', handleDataChange);
      window.removeEventListener('permissions-updated', handleDataChange);
      window.removeEventListener('focus', handleDataChange);
      clearInterval(interval);
    };
  }, []);

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-300">
        <div className="ios-liquid-glass flex items-center gap-3 rounded-full px-6 py-3.5">
          <RefreshCw className="w-4.5 h-4.5 text-[#64D2FF] animate-spin" />
          <span className="font-sans text-sm font-medium">Sincronizando telemetría global…</span>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={iosStaggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6 font-sans"
    >
      {/* Top Hero Banner with Apple iOS Liquid Glass Actions */}
      <motion.div
        variants={iosStaggerCardVariants}
        className="ios-liquid-glass flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[28px] p-5 sm:p-6"
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="ios-app-icon w-11 h-11 shrink-0">
            <Server className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg sm:text-xl font-extrabold text-white font-display tracking-tight">
                Sistema Operacional Central
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#30D158]/16 text-[#30D158] px-2.5 py-0.5 rounded-full border border-[#30D158]/35">
                <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
                En línea
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
              Supervisión global de seguridad, infraestructura multi-campaña, cuotas de APIs y bases de datos.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-start sm:justify-end shrink-0">
          <button
            type="button"
            onClick={() => fetchMetrics(true)}
            disabled={refreshing}
            className="ios-liquid-pill min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-full text-slate-200 hover:text-white text-xs font-semibold transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#64D2FF] ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Actualizando…' : 'Refrescar'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('registraduria')}
            className="ios-btn-primary min-h-[44px] !py-2 !px-4 text-xs"
          >
            <Globe className="w-4 h-4" />
            <span>Censo DIVIPOLE</span>
          </button>
        </div>
      </motion.div>

      {/* Zero-Knowledge Confidentiality Architecture Seal */}
      <motion.div
        variants={iosStaggerCardVariants}
        className="ios-liquid-glass relative overflow-hidden rounded-[26px] border-[#30D158]/28 bg-gradient-to-r from-emerald-950/35 via-[#0a162c]/78 to-cyan-950/35 p-5"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="ios-app-icon ios-icon-green w-10 h-10 shrink-0 mt-0.5">
              <Lock className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-[#30D158] font-display tracking-tight">
                  Arquitectura Multi-Tenant Zero-Knowledge
                </h3>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#30D158]/15 border border-[#30D158]/35 text-emerald-300">
                  Confidencialidad Activa
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed max-w-3xl">
                <strong className="text-white">Aislamiento Criptográfico Estricto:</strong> La información operativa, financiera, de censo de votantes, líderes y estrategia electoral pertenece exclusivamente a cada candidato. El Administrador Global opera únicamente sobre infraestructura, gobernanza de licencias y telemetría de cuotas con <strong className="text-white">Cero Acceso a Datos de Campaña</strong>.
              </p>
            </div>
          </div>
          <div className="ios-liquid-pill inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-emerald-300 text-xs font-semibold shrink-0 border-[#30D158]/30">
            <ShieldCheck className="w-4 h-4 text-[#30D158]" />
            <span>Sello Cero-Acceso Verificado</span>
          </div>
        </div>
      </motion.div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FF453A]/14 border border-[#FF453A]/35 text-rose-200 text-xs font-medium flex items-center gap-2.5 shadow-md">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF453A]" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards Grid (Apple Squircle Icons + Tabular SF Pro Display Numerals) */}
      <motion.div variants={iosStaggerCardVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigateTab('usuarios')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigateTab('usuarios'); }}
          className="ios-liquid-glass rounded-3xl p-5 cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300 font-display">Usuarios Totales</span>
            <div className="ios-app-icon ios-icon-blue w-9 h-9 group-hover:scale-105 transition-transform">
              <Users className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold font-display tabular-nums tracking-tight text-white">
              {metrics?.totalUsers || 0}
            </span>
            <span className="text-[11px] font-semibold text-[#30D158] flex items-center gap-1 bg-[#30D158]/14 px-2.5 py-0.5 rounded-full border border-[#30D158]/30 tabular-nums">
              <TrendingUp className="w-3 h-3" /> {metrics?.activeUsers || 0} Activos
            </span>
          </div>
          <div className="mt-2.5 text-xs text-slate-400 flex justify-between tabular-nums">
            <span>{metrics?.globalAdminsCount || 0} Admins Globales</span>
            <span className="text-slate-500">{metrics?.blockedUsers || 0} Bloqueados</span>
          </div>
        </div>

        {/* Total Campaigns */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigateTab('campanas')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigateTab('campanas'); }}
          className="ios-liquid-glass rounded-3xl p-5 cursor-pointer group"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300 font-display">Campañas Activas</span>
            <div className="ios-app-icon ios-icon-indigo w-9 h-9 group-hover:scale-105 transition-transform">
              <Flag className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold font-display tabular-nums tracking-tight text-white">
              {metrics?.activeCampaigns || 0}
            </span>
            <span className="text-[11px] font-semibold text-[#64D2FF] bg-[#0A84FF]/15 px-2.5 py-0.5 rounded-full border border-[#0A84FF]/30 tabular-nums">
              de {metrics?.totalCampaigns || 0} Registradas
            </span>
          </div>
          <div className="mt-2.5 text-xs text-slate-400">
            Aislamiento Multi-Tenant Activo
          </div>
        </div>

        {/* DIVIPOLE Official Electoral Catalog */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigateTab('registraduria')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigateTab('registraduria'); }}
          className="ios-liquid-glass rounded-3xl p-5 cursor-pointer group min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300 font-display">Censo DIVIPOLE</span>
            <div className="ios-app-icon ios-icon-green w-9 h-9 group-hover:scale-105 transition-transform">
              <Globe className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold font-display tabular-nums tracking-tight text-white">
              {(metrics?.divipolePlacesCount ?? 0).toLocaleString()}
            </span>
            <span className="text-[11px] font-semibold text-[#30D158] bg-[#30D158]/14 px-2.5 py-0.5 rounded-full border border-[#30D158]/30 tabular-nums">
              Solo Manual
            </span>
          </div>
          <div className="mt-2.5 text-xs text-slate-400">
            Puestos oficiales Registraduría
          </div>
        </div>

        {/* Audit & RBAC Governance */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onNavigateTab('auditoria')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onNavigateTab('auditoria'); }}
          className="ios-liquid-glass rounded-3xl p-5 cursor-pointer group min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300 font-display">Auditoría y RBAC</span>
            <div className="ios-app-icon ios-icon-amber w-9 h-9 group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-extrabold font-display tabular-nums tracking-tight text-white">
              {metrics?.auditEventsCount ?? 0}
            </span>
            <span className="text-[11px] font-semibold text-[#64D2FF] bg-[#0A84FF]/14 px-2.5 py-0.5 rounded-full border border-[#0A84FF]/30 tabular-nums">
              {metrics?.rolesCount ?? 6} Roles RBAC
            </span>
          </div>
          <div className="mt-2.5 text-xs text-slate-400">
            Eventos auditados en PostgreSQL
          </div>
        </div>
      </motion.div>

      {/* Main Charts & Activity Section */}
      <motion.div variants={iosStaggerCardVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Activity & Traffic Chart (2 Cols) */}
        <div className="lg:col-span-2 ios-liquid-glass min-w-0 rounded-[28px] p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="ios-app-icon ios-icon-blue w-9 h-9 shrink-0">
                <Activity className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white font-display">
                  Tráfico y Peticiones del Sistema (7 Días)
                </h3>
                <p className="text-xs text-slate-400">Consumo de APIs y usuarios concurrentes</p>
              </div>
            </div>
            <span className="ios-liquid-pill text-[11px] font-semibold text-[#64D2FF] px-3 py-1 rounded-full">
              Live Stream
            </span>
          </div>

          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height={256} minWidth={100}>
              <AreaChart data={metrics?.activityByDay || []}>
                <defs>
                  <linearGradient id="requestsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64D2FF" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#64D2FF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="usersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0A84FF" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#0A84FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="#9CA8BA" fontSize={12} />
                <YAxis stroke="#9CA8BA" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(10, 22, 44, 0.92)',
                    borderColor: 'rgba(255, 255, 255, 0.16)',
                    borderRadius: '1rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                    backdropFilter: 'blur(16px)',
                  }}
                />
                <Area type="monotone" dataKey="requests" name="Peticiones API" stroke="#64D2FF" strokeWidth={2} fillOpacity={1} fill="url(#requestsGrad)" />
                <Area type="monotone" dataKey="users" name="Usuarios Activos" stroke="#0A84FF" strokeWidth={2} fillOpacity={1} fill="url(#usersGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#64D2FF]" /> Peticiones API</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#0A84FF]" /> Usuarios Activos</span>
            </div>
            <span className="text-slate-400">Telemetría directa desde PostgreSQL / Supabase</span>
          </div>
        </div>

        {/* Module Distribution & Telemetry (1 Col) */}
        <div className="ios-liquid-glass min-w-0 rounded-[28px] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="ios-app-icon ios-icon-indigo w-8 h-8 shrink-0">
                  <Layers className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-sm font-bold text-white font-display">
                  Distribución por Módulo
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('roles')}
                className="min-h-[44px] px-3 rounded-full text-xs font-semibold text-[#64D2FF] hover:bg-white/8 transition-colors cursor-pointer shrink-0"
              >
                Matriz RBAC
              </button>
            </div>

            <div className="space-y-3 mt-4">
              {metrics?.usersByModule?.length ? (
                metrics.usersByModule.map((mod, idx) => (
                  <div key={idx} className="bg-[#060E20]/75 border border-white/10 rounded-2xl p-3.5">
                    <div className="flex flex-wrap justify-between gap-1.5 text-xs text-slate-200 mb-2 tabular-nums">
                      <span className="font-semibold">{mod.module}</span>
                      <span className="text-[#64D2FF] font-bold">{mod.share}% ({mod.users} usuarios)</span>
                    </div>
                    <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-apple-gradient rounded-full"
                        style={{ width: `${mod.share}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="bg-[#060E20]/75 border border-white/10 rounded-2xl p-4 text-xs text-slate-400">
                  Sin asignaciones de módulo registradas aún.
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10">
            <h4 className="text-xs font-bold font-display text-slate-300 mb-2.5">Estado de Plataforma Cloud</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs tabular-nums">
              <div className="bg-[#060E20]/75 p-3 rounded-2xl border border-white/10">
                <span className="text-slate-400 block text-[11px]">Base de Datos</span>
                <span className="text-[#30D158] font-bold text-sm">{metrics?.systemHealth?.dbConnected ? 'PostgreSQL RLS OK' : 'Verificando'}</span>
              </div>
              <div className="bg-[#060E20]/75 p-3 rounded-2xl border border-white/10">
                <span className="text-slate-400 block text-[11px]">Entorno</span>
                <span className="text-white font-bold text-sm">{metrics?.systemHealth?.environment || 'Supabase Multi-Tenant'}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Recent Immutable Audit Logs Stream */}
      <motion.div variants={iosStaggerCardVariants} className="ios-liquid-glass min-w-0 rounded-[28px] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="ios-app-icon ios-icon-blue w-9 h-9 shrink-0">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white font-display">
                Registro de Auditoría Reciente
              </h3>
              <p className="text-xs text-slate-400">Trazabilidad criptográfica de eventos administrativos y de seguridad</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('auditoria')}
            className="ios-liquid-pill min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold text-[#64D2FF] hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <span>Ver historial completo</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto w-full max-w-full">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="text-slate-400 border-b border-white/10 bg-[#060E20]/55">
                <th className="py-3 px-3.5 font-semibold">Hora</th>
                <th className="py-3 px-3.5 font-semibold">Actor</th>
                <th className="py-3 px-3.5 font-semibold">Acción</th>
                <th className="py-3 px-3.5 font-semibold">Recurso</th>
                <th className="py-3 px-3.5 font-semibold">Estado</th>
                <th className="py-3 px-3.5 font-semibold">IP / Origen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {!metrics?.recentAuditLogs?.length ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    Sin eventos recientes registrados en el flujo de auditoría.
                  </td>
                </tr>
              ) : (
                metrics.recentAuditLogs.slice(0, 5).map((log) => (
                  <tr key={log.id} className="hover:bg-white/4 transition-colors">
                    <td className="py-3 px-3.5 text-slate-400 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-3.5 text-white font-semibold whitespace-nowrap">
                      {log.actorName}
                    </td>
                    <td className="py-3 px-3.5">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        log.severity === 'SECURITY' ? 'bg-purple-500/18 text-purple-200 border border-purple-400/30' :
                        log.severity === 'WARNING' ? 'bg-amber-500/18 text-amber-200 border border-amber-400/30' :
                        'bg-white/8 text-slate-200 border border-white/10'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-slate-300 whitespace-nowrap">
                      {log.resource}
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        log.status === 'ÉXITO' ? 'text-[#30D158]' :
                        log.status === 'DENEGADO' ? 'text-[#FF453A]' : 'text-[#FF9F0A]'
                      }`}>
                        {log.status === 'ÉXITO' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-slate-400 whitespace-nowrap">
                      {log.ipAddress}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
};

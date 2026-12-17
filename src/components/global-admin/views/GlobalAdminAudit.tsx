import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { GlobalAdminAuditLog } from '../../../types/globalAdmin';
import { GlobalAdminService } from '../../../services/globalAdminService';
import {
  FileText,
  Search,
  Download,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Eye
} from 'lucide-react';

export const GlobalAdminAudit: React.FC = () => {
  const [logs, setLogs] = useState<GlobalAdminAuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [category, setCategory] = useState<string>('ALL');
  const [severity, setSeverity] = useState<string>('ALL');
  const [status, setStatus] = useState<string>('ALL');
  const [selectedLog, setSelectedLog] = useState<GlobalAdminAuditLog | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await GlobalAdminService.getAuditLogs({
        search: search || undefined,
        category: category !== 'ALL' ? category : undefined,
        severity: severity !== 'ALL' ? severity : undefined,
        status: status !== 'ALL' ? status : undefined,
        limit: 200
      });
      setLogs(res.logs);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error al cargar logs de auditoría');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [category, severity, status]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLogs();
  };

  const exportLogsAsJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `auditoria-global-electoral-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6 font-sans text-xs">
      {/* Header */}
      <div className="ios-liquid-glass flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="ios-app-icon ios-icon-indigo w-11 h-11 shrink-0">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white font-display tracking-tight">
              Registro de Auditoría Inmutable y Trazabilidad
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Historial criptográficamente ordenado de operaciones administrativas, cambios de roles y alertas de seguridad.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={fetchLogs}
            disabled={loading}
            className="ios-liquid-pill min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-full text-slate-200 hover:text-white font-semibold transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#64D2FF] ${loading ? 'animate-spin' : ''}`} />
            <span>Refrescar</span>
          </button>
          <button
            type="button"
            onClick={exportLogsAsJson}
            className="ios-btn-primary min-h-[44px] !py-2 !px-4 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar JSON</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FF453A]/14 border border-[#FF453A]/35 text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF453A]" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Bar */}
      <form onSubmit={handleSearchSubmit} className="ios-liquid-glass grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-3xl p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por actor, acción, IP..."
            className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/12 rounded-2xl pl-10 pr-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45 focus:border-[#0A84FF]"
          />
        </div>

        <div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/12 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45"
          >
            <option value="ALL">Todas las Categorías</option>
            <option value="AUTH">Autenticación (AUTH)</option>
            <option value="USERS">Usuarios (USERS)</option>
            <option value="ROLES">Roles (ROLES)</option>
            <option value="CAMPAIGNS">Campañas (CAMPAIGNS)</option>
            <option value="MODULES">Módulos (MODULES)</option>
            <option value="SECURITY">Seguridad (SECURITY)</option>
            <option value="CONFIG">Configuración (CONFIG)</option>
          </select>
        </div>

        <div>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/12 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45"
          >
            <option value="ALL">Toda Severidad</option>
            <option value="INFO">INFO</option>
            <option value="WARNING">WARNING</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="SECURITY">SECURITY</option>
          </select>
        </div>

        <div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/12 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="ÉXITO">ÉXITO</option>
            <option value="DENEGADO">DENEGADO</option>
            <option value="FALLO">FALLO</option>
          </select>
        </div>
      </form>

      {/* Logs Table */}
      <div className="ios-liquid-glass rounded-[28px] overflow-hidden">
        <div className="overflow-x-auto w-full max-w-full">
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr className="text-slate-400 border-b border-white/10 bg-[#060E20]/65">
                <th className="py-3.5 px-4 font-semibold">Fecha y hora</th>
                <th className="py-3.5 px-4 font-semibold">Actor / Rol</th>
                <th className="py-3.5 px-4 font-semibold">Acción y categoría</th>
                <th className="py-3.5 px-4 font-semibold">Recurso afectado</th>
                <th className="py-3.5 px-4 font-semibold">Estado</th>
                <th className="py-3.5 px-4 font-semibold">IP / Dispositivo</th>
                <th className="py-3.5 px-4 text-right font-semibold">Detalle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No se encontraron registros de auditoría que cumplan los criterios.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/4 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-white font-semibold block">{new Date(log.timestamp).toLocaleTimeString()}</span>
                      <span className="text-[11px] text-slate-400">{new Date(log.timestamp).toLocaleDateString()}</span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-white font-semibold block">{log.actorName}</span>
                      <span className="text-[11px] text-slate-400">{log.actorEmail}</span>
                    </td>

                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-block mb-1 ${
                        log.severity === 'SECURITY' ? 'bg-purple-500/20 text-purple-200 border border-purple-400/35' :
                        log.severity === 'WARNING' ? 'bg-amber-500/20 text-amber-200 border border-amber-400/35' :
                        'bg-white/8 text-slate-200 border border-white/10'
                      }`}>
                        {log.action}
                      </span>
                      <span className="text-[11px] text-slate-400 block">Cat: {log.category}</span>
                    </td>

                    <td className="py-3 px-4 text-slate-300 max-w-[200px] truncate">
                      {log.resource}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        log.status === 'ÉXITO' ? 'text-[#30D158]' :
                        log.status === 'DENEGADO' ? 'text-[#FF453A]' : 'text-[#FF9F0A]'
                      }`}>
                        {log.status === 'ÉXITO' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                        {log.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap text-slate-400 text-[11px]">
                      <span className="block text-slate-200">{log.ipAddress}</span>
                      <span className="text-[10px] text-slate-500 max-w-[140px] truncate block">
                        {log.userAgent}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedLog(log)}
                        aria-label="Ver detalle del evento"
                        className="min-h-[40px] min-w-[40px] p-2 rounded-xl ios-liquid-pill text-slate-200 hover:text-white transition-colors inline-flex items-center justify-center cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAIL MODAL */}
      {selectedLog && typeof document !== 'undefined' && createPortal(
        <div className="global-admin-shell fixed inset-0 z-[1200] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="ios-sheet-modal w-full max-w-lg p-6 shadow-2xl space-y-4 my-auto max-h-[88dvh] overflow-y-auto">
            <div className="ios-sheet-grabber opacity-70" />
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#64D2FF]" />
                Detalle de Evento de Auditoría
              </h3>
              <code className="text-xs text-slate-400">{selectedLog.id}</code>
            </div>

            <div className="space-y-3 bg-[#060E20]/80 p-4 rounded-2xl border border-white/10 tabular-nums">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-300 text-xs">
                <div><span className="text-slate-400 block text-[11px]">Fecha y hora</span> {new Date(selectedLog.timestamp).toLocaleString()}</div>
                <div><span className="text-slate-400 block text-[11px]">Severidad</span> {selectedLog.severity}</div>
                <div><span className="text-slate-400 block text-[11px]">Actor</span> {selectedLog.actorName}</div>
                <div><span className="text-slate-400 block text-[11px]">Rol</span> {selectedLog.actorRole}</div>
                <div><span className="text-slate-400 block text-[11px]">IP origen</span> {selectedLog.ipAddress}</div>
                <div><span className="text-slate-400 block text-[11px]">Estado</span> {selectedLog.status}</div>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px] mb-1">Detalles del evento</span>
                <p className="text-slate-100 bg-[#040812]/80 p-3 rounded-xl border border-white/10 text-xs leading-relaxed">
                  {selectedLog.details}
                </p>
              </div>

              <div>
                <span className="text-slate-400 block text-[11px] mb-0.5">User-Agent cliente</span>
                <code className="text-slate-400 text-[11px] break-all">
                  {selectedLog.userAgent}
                </code>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedLog(null)}
              className="ios-btn-secondary w-full min-h-[44px]"
            >
              Cerrar Detalle
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

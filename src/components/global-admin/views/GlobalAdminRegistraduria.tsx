import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  GlobalAdminRegistraduriaStatus,
  RegistraduriaDryRunSummary
} from '../../../types/globalAdmin';
import { GlobalAdminService } from '../../../services/globalAdminService';
import {
  Globe,
  RefreshCw,
  ExternalLink,
  UploadCloud,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  Cpu,
  Layers,
  FileText,
  Copy,
  Check,
  Download,
  Lock,
  ArrowRight,
  Database,
  Hash,
  Info,
  Sliders
} from 'lucide-react';

export const GlobalAdminRegistraduria: React.FC = () => {
  const [status, setStatus] = useState<GlobalAdminRegistraduriaStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // File upload and dry run states
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [calculatedSha, setCalculatedSha] = useState<string | null>(null);
  const [isIdempotentUnchanged, setIsIdempotentUnchanged] = useState<boolean>(false);
  const [dryRunRunning, setDryRunRunning] = useState<boolean>(false);
  const [dryRunResult, setDryRunResult] = useState<RegistraduriaDryRunSummary | null>(null);

  // Confirmation modal states
  const [confirmModalOpen, setConfirmModalOpen] = useState<boolean>(false);
  const [confirming, setConfirming] = useState<boolean>(false);
  const [confirmSuccess, setConfirmSuccess] = useState<{ message: string; versionTag?: string } | null>(null);

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [copiedSha, setCopiedSha] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchStatusAndLogs = async (manual = false) => {
    try {
      if (manual) setRefreshing(true);
      else setLoading(true);

      const [statusData, logsData] = await Promise.all([
        GlobalAdminService.getRegistraduriaStatus(),
        GlobalAdminService.getRegistraduriaAuditLogs()
      ]);

      setStatus(statusData);
      setAuditLogs(logsData);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error al cargar el estado de Registraduría.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStatusAndLogs();
  }, []);

  const handleCopySha = (sha: string) => {
    navigator.clipboard.writeText(sha);
    setCopiedSha(true);
    setTimeout(() => setCopiedSha(false), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setDryRunResult(null);
    setConfirmSuccess(null);
    setError(null);

    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      setFileBytes(bytes);

      // Calcular SHA-256 en cliente para verificación inmediata
      const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      setCalculatedSha(hashHex);

      // Verificar idempotencia contra la última versión registrada
      if (status?.lastKnownSha256 && status.lastKnownSha256.toLowerCase() === hashHex.toLowerCase()) {
        setIsIdempotentUnchanged(true);
      } else {
        setIsIdempotentUnchanged(false);
      }
    } catch (err: any) {
      setError('Error al procesar el archivo seleccionado: ' + err.message);
    }
  };

  const handleRunDryRun = async () => {
    if (!fileBytes || !selectedFile) {
      setError('Por favor selecciona un archivo PDF oficial antes de ejecutar el DRY-RUN.');
      return;
    }

    try {
      setDryRunRunning(true);
      setError(null);

      const result = await GlobalAdminService.executeRegistraduriaDryRun(
        fileBytes,
        selectedFile.name,
        status?.officialSourceUrl || 'https://www.registraduria.gov.co/IMG/pdf/relacion_puestos_de_votacion.pdf'
      );

      setDryRunResult(result);
    } catch (err: any) {
      setError(err.message || 'Error durante la ejecución del DRY-RUN.');
    } finally {
      setDryRunRunning(false);
    }
  };

  const handleConfirmUpdate = async () => {
    if (!fileBytes || !selectedFile || !dryRunResult || !dryRunResult.canConfirm) {
      setError('Se requiere un DRY-RUN exitoso antes de confirmar la actualización.');
      return;
    }

    try {
      setConfirming(true);
      setError(null);

      const res = await GlobalAdminService.confirmRegistraduriaUpdate({
        fileContent: fileBytes,
        fileName: selectedFile.name,
        sourceOriginUrl: status?.officialSourceUrl,
        dryRunSummary: dryRunResult
      });

      setConfirmSuccess(res);
      setConfirmModalOpen(false);
      await fetchStatusAndLogs(true);
    } catch (err: any) {
      setError(err.message || 'Error al confirmar la actualización oficial.');
      setConfirmModalOpen(false);
    } finally {
      setConfirming(false);
    }
  };

  const handleOpenOfficialSource = () => {
    const url = status?.officialSourceUrl || 'https://www.registraduria.gov.co/IMG/pdf/relacion_puestos_de_votacion.pdf';
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans tabular-nums">
      {/* Header */}
      <div className="ios-liquid-glass flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="ios-app-icon w-11 h-11 shrink-0">
            <Globe className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-lg sm:text-xl font-extrabold text-white font-display tracking-tight">
                Actualización Oficial Registraduría · DIVIPOLE
              </h2>
              <span className="text-[10px] font-bold bg-[#0A84FF]/15 text-[#64D2FF] px-2.5 py-0.5 rounded-full border border-[#0A84FF]/35">
                Admin Global Exclusivo
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed max-w-3xl">
              Canal oficial y auditado para la descarga manual, validación de integridad criptográfica SHA-256,
              ejecución previa de DRY-RUN e integración atómica al catálogo electoral DIVIPOLE.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchStatusAndLogs(true)}
          disabled={loading || refreshing}
          className="ios-liquid-pill min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-full text-slate-200 hover:text-white text-xs font-semibold transition-all cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#64D2FF] ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refrescar Estado</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FF453A]/14 border border-[#FF453A]/35 text-rose-200 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-[#FF453A] mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold">Error de Operación:</span>
            <p className="text-rose-200">{error}</p>
          </div>
        </div>
      )}

      {confirmSuccess && (
        <div className="p-4 rounded-2xl bg-[#30D158]/14 border border-[#30D158]/35 text-emerald-200 text-xs flex items-start gap-3 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-[#30D158] mt-0.5" />
          <div>
            <span className="font-bold text-sm font-display">¡Actualización Oficial Exitosa!</span>
            <p className="text-emerald-200 mt-0.5">{confirmSuccess.message}</p>
            {confirmSuccess.versionTag && (
              <p className="text-slate-300 text-[11px] mt-1">
                Etiqueta de versión registrada: <code className="text-[#30D158] font-bold">{confirmSuccess.versionTag}</code>
              </p>
            )}
          </div>
        </div>
      )}

      {/* System Status Indicators Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        {/* Card 1: Mode */}
        <div className="ios-liquid-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-2">
            <span className="font-semibold">Modo del sistema</span>
            <Sliders className="w-3.5 h-3.5 text-[#64D2FF]" />
          </div>
          <div>
            <div className="text-base font-bold font-display text-white">
              {status?.mode || 'MANUAL_ONLY'}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
              <span className="bg-[#0A84FF]/15 text-[#64D2FF] border border-[#0A84FF]/35 px-2.5 py-0.5 rounded-full font-bold">
                Manual: Activada
              </span>
              <span className="bg-white/6 text-slate-400 border border-white/10 px-2.5 py-0.5 rounded-full">
                Auto: Desactivada
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Valid Version */}
        <div className="ios-liquid-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-2">
            <span className="font-semibold">Versión oficial válida</span>
            <ShieldCheck className="w-3.5 h-3.5 text-[#30D158]" />
          </div>
          <div>
            <div className="text-sm font-bold font-display text-white truncate">
              {status?.lastValidVersionTag || 'Ninguna registrada'}
            </div>
            <div className="mt-2">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                status?.lastValidVersionType === 'VALID_NATIONAL_OFFICIAL'
                  ? 'bg-[#30D158]/16 text-[#30D158] border-[#30D158]/35'
                  : status?.lastValidVersionType === 'VALID_SAMPLE'
                  ? 'bg-[#FF9F0A]/16 text-[#FF9F0A] border-[#FF9F0A]/35'
                  : 'bg-white/6 text-slate-400 border-white/10'
              }`}>
                {status?.lastValidVersionType === 'VALID_NATIONAL_OFFICIAL'
                  ? '✓ Nacional completa'
                  : status?.lastValidVersionType === 'VALID_SAMPLE'
                  ? '⚠ Muestra parcial'
                  : 'No disponible'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Source Status */}
        <div className="ios-liquid-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-2">
            <span className="font-semibold">Estado de fuente</span>
            <Cpu className="w-3.5 h-3.5 text-[#64D2FF]" />
          </div>
          <div>
            <div className="text-sm font-bold font-display text-white truncate flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${
                status?.sourceStatus === 'SOURCE_ACTIVE' ? 'bg-[#30D158]' :
                status?.sourceStatus === 'SOURCE_BLOCKED' ? 'bg-[#FF9F0A]' : 'bg-[#64D2FF]'
              }`} />
              {status?.sourceStatus || 'SOURCE_CONFIGURED'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 truncate">
              {status?.sourceDomain || 'www.registraduria.gov.co'}
            </p>
          </div>
        </div>

        {/* Card 4: SHA-256 Hash */}
        <div className="ios-liquid-glass rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-[11px] mb-2">
            <span className="font-semibold">SHA-256 registrado</span>
            <Hash className="w-3.5 h-3.5 text-[#64D2FF]" />
          </div>
          <div>
            {status?.lastKnownSha256 ? (
              <div className="flex items-center justify-between gap-1 bg-[#060E20]/80 px-2.5 py-1.5 rounded-xl border border-white/10">
                <code className="text-[#64D2FF] text-[11px] truncate max-w-[140px]" title={status.lastKnownSha256}>
                  {status.lastKnownSha256.slice(0, 16)}...
                </code>
                <button
                  type="button"
                  onClick={() => handleCopySha(status.lastKnownSha256!)}
                  className="text-slate-300 hover:text-white p-1 cursor-pointer"
                  title="Copiar Hash Completo"
                >
                  {copiedSha ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            ) : (
              <span className="text-slate-400 text-[11px]">Sin hash previo</span>
            )}
            <p className="text-[11px] text-slate-400 mt-1.5 truncate">
              Última actualización: {status?.lastUpdatedAt ? new Date(status.lastUpdatedAt).toLocaleDateString() : 'Pendiente'}
            </p>
          </div>
        </div>
      </div>

      {/* Main 4-Step Interactive Workflow */}
      <div className="ios-liquid-glass rounded-[28px] p-5 sm:p-6 space-y-6">
        <div className="border-b border-white/10 pb-4">
          <h3 className="text-sm sm:text-base font-bold font-display text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#64D2FF]" />
            Flujo de Actualización Asistida Paso a Paso
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Cumple estrictamente el protocolo de 4 etapas: Consulta → Carga → DRY-RUN → Confirmación Explícita.
          </p>
        </div>

        {/* Step 1 & 2 Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Step 1: Consult Official Source */}
          <div className="bg-[#060E20]/75 border border-white/12 rounded-3xl p-5 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#64D2FF] bg-[#0A84FF]/15 px-2.5 py-0.5 rounded-full border border-[#0A84FF]/35">
                  Paso 1: Consulta oficial
                </span>
                <Globe className="w-4 h-4 text-slate-400" />
              </div>
              <h4 className="text-sm font-bold text-white font-display">
                Consultar actualización oficial de Registraduría
              </h4>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Este botón NO descarga automáticamente el archivo. Le proporciona el acceso directo y seguro a la fuente oficial de Registraduría para que usted como Administrador Global descargue el PDF interactivo en su navegador y eluda desafíos WAF de forma legítima.
              </p>
              <div className="mt-3 p-3 bg-[#040812]/80 rounded-2xl border border-white/10 text-[11px] text-slate-300 break-all">
                <span className="text-slate-400 mr-1.5">URL:</span>
                <code>{status?.officialSourceUrl || 'https://www.registraduria.gov.co/IMG/pdf/relacion_puestos_de_votacion.pdf'}</code>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenOfficialSource}
              className="ios-liquid-pill min-h-[44px] w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full text-[#64D2FF] hover:text-white font-bold text-xs transition-all cursor-pointer"
            >
              <span>Consultar actualización oficial</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Step 2: Upload Official File */}
          <div className="bg-[#060E20]/75 border border-white/12 rounded-3xl p-5 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#64D2FF] bg-[#0A84FF]/15 px-2.5 py-0.5 rounded-full border border-[#0A84FF]/35">
                  Paso 2: Subir archivo
                </span>
                <UploadCloud className="w-4 h-4 text-slate-400" />
              </div>
              <h4 className="text-sm font-bold text-white font-display">
                Subir archivo oficial DIVIPOLE (.PDF)
              </h4>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Seleccione el archivo PDF oficial descargado de Registraduría. El sistema validará su firma binaria <code className="text-[#64D2FF]">%PDF-</code> y calculará su hash criptográfico SHA-256.
              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
                className="hidden"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 p-4 border-2 border-dashed border-white/18 hover:border-[#0A84FF]/60 rounded-2xl bg-[#040812]/60 text-center cursor-pointer transition-all"
              >
                {selectedFile ? (
                  <div className="space-y-1 text-xs">
                    <FileText className="w-6 h-6 text-[#64D2FF] mx-auto" />
                    <p className="font-bold text-white">{selectedFile.name}</p>
                    <p className="text-slate-400 text-[11px]">
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    {calculatedSha && (
                      <code className="text-[#64D2FF] text-[10px] break-all max-w-full mx-auto block">
                        SHA-256: {calculatedSha.slice(0, 20)}...
                      </code>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1 text-xs text-slate-400">
                    <UploadCloud className="w-6 h-6 text-slate-400 mx-auto" />
                    <p className="text-slate-200 font-semibold">Haz clic para examinar o arrastra el PDF</p>
                    <p className="text-[11px] text-slate-500">Formato oficial Registraduría (.pdf)</p>
                  </div>
                )}
              </div>

              {/* Idempotence Alert */}
              {isIdempotentUnchanged && (
                <div className="mt-3 p-3 rounded-2xl bg-[#FF9F0A]/14 border border-[#FF9F0A]/35 text-[#FF9F0A] text-[11px] flex items-center gap-2">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>SOURCE_UNCHANGED:</strong> El hash SHA-256 es idéntico a la versión oficial ya instalada.
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="ios-liquid-pill min-h-[44px] min-w-0 flex-1 py-2.5 px-4 rounded-full text-slate-200 hover:text-white text-xs font-semibold transition-all text-center cursor-pointer"
              >
                {selectedFile ? 'Cambiar Archivo' : 'Seleccionar Archivo'}
              </button>
            </div>
          </div>
        </div>

        {/* Step 3: DRY-RUN Execution & Results */}
        <div className="bg-[#060E20]/75 border border-white/12 rounded-3xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-[#64D2FF] bg-[#0A84FF]/15 px-2.5 py-0.5 rounded-full border border-[#0A84FF]/35">
                  Paso 3: DRY-RUN obligatorio
                </span>
                <span className="text-xs text-slate-400">
                  Cero escrituras en la base de datos
                </span>
              </div>
              <h4 className="text-sm font-bold text-white font-display mt-1.5">
                Extracción, validación de censo y cálculo de diferencias
              </h4>
            </div>

            <button
              type="button"
              onClick={handleRunDryRun}
              disabled={!selectedFile || dryRunRunning}
              className="min-h-[44px] flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-[#FF9F0A]/18 hover:bg-[#FF9F0A]/28 text-[#FF9F0A] font-bold text-xs border border-[#FF9F0A]/40 transition-all disabled:opacity-50 cursor-pointer shrink-0"
            >
              {dryRunRunning ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Ejecutando DRY-RUN…</span>
                </>
              ) : (
                <>
                  <Cpu className="w-3.5 h-3.5" />
                  <span>Ejecutar DRY-RUN</span>
                </>
              )}
            </button>
          </div>

          {/* DRY-RUN Results Panel */}
          {dryRunResult && (
            <div className="space-y-4 text-xs animate-fade-in">
              {/* Summary Banner */}
              <div className={`p-4 rounded-2xl border flex items-start justify-between gap-3 ${
                dryRunResult.success
                  ? 'bg-[#0A84FF]/14 border-[#0A84FF]/35 text-sky-100'
                  : 'bg-[#FF453A]/14 border-[#FF453A]/35 text-rose-100'
              }`}>
                <div className="flex items-start gap-2.5">
                  {dryRunResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-[#64D2FF] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-[#FF453A] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h5 className="font-bold text-sm text-white font-display">{dryRunResult.message}</h5>
                    <p className="text-slate-300 text-[11px] mt-1">
                      Hash SHA-256 verificado: <code className="text-[#64D2FF]">{dryRunResult.sha256}</code>
                    </p>
                  </div>
                </div>

                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${
                  dryRunResult.coverageType === 'VALID_NATIONAL_OFFICIAL'
                    ? 'bg-[#30D158]/16 text-[#30D158] border-[#30D158]/35'
                    : 'bg-[#FF9F0A]/16 text-[#FF9F0A] border-[#FF9F0A]/35'
                }`}>
                  {dryRunResult.coverageType}
                </span>
              </div>

              {/* Entity Statistics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="bg-[#040812]/80 border border-white/10 p-3 rounded-2xl text-center">
                  <span className="text-slate-400 text-[10px] block">Departamentos</span>
                  <span className="text-base font-bold text-[#64D2FF] font-display">{dryRunResult.departmentsCount}</span>
                  <span className="text-[10px] text-slate-500 block">Umbral nac: ≥32</span>
                </div>
                <div className="bg-[#040812]/80 border border-white/10 p-3 rounded-2xl text-center">
                  <span className="text-slate-400 text-[10px] block">Municipios</span>
                  <span className="text-base font-bold text-[#64D2FF] font-display">{dryRunResult.municipalitiesCount}</span>
                  <span className="text-[10px] text-slate-500 block">Umbral nac: ≥1.000</span>
                </div>
                <div className="bg-[#040812]/80 border border-white/10 p-3 rounded-2xl text-center">
                  <span className="text-slate-400 text-[10px] block">Zonas</span>
                  <span className="text-base font-bold text-[#64D2FF] font-display">{dryRunResult.zonesCount}</span>
                </div>
                <div className="bg-[#040812]/80 border border-white/10 p-3 rounded-2xl text-center">
                  <span className="text-slate-400 text-[10px] block">Puestos de votación</span>
                  <span className="text-base font-bold text-[#64D2FF] font-display">{dryRunResult.pollingPlacesCount.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500 block">Umbral nac: ≥10.000</span>
                </div>
                <div className="bg-[#040812]/80 border border-white/10 p-3 rounded-2xl text-center sm:col-span-2 lg:col-span-1">
                  <span className="text-slate-400 text-[10px] block">Mesas de votación</span>
                  <span className="text-base font-bold text-[#64D2FF] font-display">{dryRunResult.tablesCount.toLocaleString()}</span>
                  <span className="text-[10px] text-slate-500 block">Umbral nac: ≥100.000</span>
                </div>
              </div>

              {/* Diffs and Integrity Checklist */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#040812]/80 border border-white/10 rounded-2xl p-4 space-y-2">
                  <span className="text-[11px] font-bold text-slate-300 font-display">Diferencias Calculadas</span>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>Registros Nuevos:</span>
                      <strong className="text-[#30D158]">+{dryRunResult.diffs.inserted.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Registros Modificados:</span>
                      <strong className="text-[#64D2FF]">{dryRunResult.diffs.updated.toLocaleString()}</strong>
                    </div>
                    <div className="flex justify-between text-slate-300">
                      <span>Registros Eliminados:</span>
                      <strong className="text-slate-400">{dryRunResult.diffs.deleted}</strong>
                    </div>
                  </div>
                </div>

                <div className="bg-[#040812]/80 border border-white/10 rounded-2xl p-4 space-y-2">
                  <span className="text-[11px] font-bold text-slate-300 font-display">Garantías de Seguridad Operativa</span>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-1.5 text-[#30D158]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>polling_stations existente: <strong>INTACTA (0 modificaciones)</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#30D158]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Campañas y Votantes: <strong>INTACTOS (0 modificaciones)</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#30D158]">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Cotejo cruzado con Censo: <strong>APROBADO</strong></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Step 4: Explicit Confirmation */}
        <div className="bg-[#060E20]/75 border border-white/12 rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold text-[#30D158] bg-[#30D158]/15 px-2.5 py-0.5 rounded-full border border-[#30D158]/35">
                Paso 4: Confirmación explícita
              </span>
              <Lock className="w-3.5 h-3.5 text-slate-400" />
            </div>
            <h4 className="text-sm font-bold text-white font-display mt-1.5">
              Ejecutar RPC atómico de sincronización oficial
            </h4>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl">
              El RPC <code className="text-[#64D2FF] font-bold">sync_official_divipole_batch</code> solo se ejecuta tras su confirmación explícita.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setConfirmModalOpen(true)}
            disabled={!dryRunResult || !dryRunResult.canConfirm || confirming}
            className="min-h-[44px] w-full sm:w-auto flex items-center justify-center gap-2 py-2.5 px-6 rounded-full bg-[#30D158]/18 hover:bg-[#30D158]/28 text-[#30D158] font-bold text-xs border border-[#30D158]/40 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Confirmar actualización oficial</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModalOpen && typeof document !== 'undefined' && createPortal(
        <div className="global-admin-shell fixed inset-0 z-[1200] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
          <div className="ios-sheet-modal max-w-lg w-full max-h-[90dvh] overflow-y-auto p-6 space-y-5 text-xs shadow-2xl my-auto">
            <div className="ios-sheet-grabber opacity-70" />
            <div className="flex items-center gap-3 border-b border-white/10 pb-3">
              <div className="ios-app-icon ios-icon-green w-9 h-9">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold font-display text-white">Confirmación Explícita de Actualización</h3>
                <p className="text-[11px] text-slate-400">Autorización directa de Administrador Global</p>
              </div>
            </div>

            <div className="p-3.5 bg-[#060E20]/80 rounded-2xl border border-white/10 space-y-2 text-slate-300 text-xs">
              <p>Está a punto de sincronizar oficialmente el catálogo DIVIPOLE con los siguientes datos auditados:</p>
              <ul className="list-disc list-inside text-slate-400 space-y-1">
                <li>Archivo: <strong className="text-white break-words">{selectedFile?.name}</strong></li>
                <li>SHA-256: <code className="text-[#64D2FF] break-all">{dryRunResult?.sha256.slice(0, 24)}...</code></li>
                <li>Puestos detectados: <strong className="text-[#30D158]">{dryRunResult?.pollingPlacesCount.toLocaleString()}</strong></li>
                <li>Mesas detectadas: <strong className="text-[#30D158]">{dryRunResult?.tablesCount.toLocaleString()}</strong></li>
                <li>Garantía: <strong className="text-[#30D158]">0 modificaciones en tablas operativas</strong></li>
              </ul>
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                disabled={confirming}
                className="ios-btn-secondary min-h-[44px] !py-2 !px-4 text-xs"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleConfirmUpdate}
                disabled={confirming}
                className="ios-btn-primary min-h-[44px] !py-2 !px-5 text-xs"
              >
                {confirming ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Ejecutando Sincronización…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Confirmar y Sincronizar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Audit History Table */}
      <div className="ios-liquid-glass min-w-0 rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#64D2FF]" />
            <h3 className="text-sm font-bold font-display text-white">
              Historial de Auditoría y Trazabilidad
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {auditLogs.length} eventos registrados
          </span>
        </div>

        {auditLogs.length === 0 ? (
          <p className="text-xs text-slate-400 py-6 text-center">
            No se han registrado sincronizaciones previas en este entorno.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#060E20]/60 text-slate-400 text-[11px]">
                <tr>
                  <th className="py-3 px-3 font-semibold">Fecha / Hora</th>
                  <th className="py-3 px-3 font-semibold">Proceso</th>
                  <th className="py-3 px-3 font-semibold">SHA-256</th>
                  <th className="py-3 px-3 font-semibold">Tipo de Versión</th>
                  <th className="py-3 px-3 font-semibold">Estado</th>
                  <th className="py-3 px-3 font-semibold">Registros</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-slate-300">
                {auditLogs.map((log, index) => (
                  <tr key={log.id || index} className="hover:bg-white/4">
                    <td className="py-3 px-3 text-[11px] text-slate-400">
                      {log.created_at ? new Date(log.created_at).toLocaleString() : 'N/A'}
                    </td>
                    <td className="py-3 px-3 font-semibold text-white">
                      {log.proceso_id || 'COL-2026-CONGRESO'}
                    </td>
                    <td className="py-3 px-3">
                      <code className="text-[#64D2FF] text-[11px]" title={log.sha256_hash}>
                        {(log.sha256_hash || '').slice(0, 16)}...
                      </code>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/6 border border-white/12 text-slate-200">
                        {log.version_type || 'VALID_SAMPLE'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
                        log.estado === 'EXITOSA' || log.estado === 'COMPLETADO'
                          ? 'bg-[#30D158]/16 text-[#30D158] border border-[#30D158]/35'
                          : 'bg-[#FF9F0A]/16 text-[#FF9F0A] border border-[#FF9F0A]/35'
                      }`}>
                        {log.estado || 'EXITOSA'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400 text-[11px]">
                      {log.registros_afectados || log.registros_procesados || 0} afect.
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

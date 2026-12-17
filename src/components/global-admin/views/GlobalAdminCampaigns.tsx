import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { GlobalAdminCampaign } from '../../../types/globalAdmin';
import { GlobalAdminService } from '../../../services/globalAdminService';
import { colombiaTerritorialData } from '../../../data/colombiaTerritorialData';
import {
  Flag,
  Plus,
  Search,
  Building,
  Users,
  DollarSign,
  Calendar,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  AlertTriangle,
  RefreshCw,
  MapPin,
  Vote,
  ShieldAlert,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Pencil,
  Trash2,
  LayoutList,
  LayoutGrid
} from 'lucide-react';

const NATIONAL_ELECTIONS: GlobalAdminCampaign['type'][] = ['Presidencia', 'Senado', 'Cámara'];
const DEPARTMENT_ELECTIONS: GlobalAdminCampaign['type'][] = ['Gobernación', 'Asamblea'];
const DEPARTMENTS = Object.keys(colombiaTerritorialData).sort((a, b) => a.localeCompare(b, 'es'));

const jurisdictionLevel = (type: GlobalAdminCampaign['type']) =>
  NATIONAL_ELECTIONS.includes(type) ? 'NACIONAL' : DEPARTMENT_ELECTIONS.includes(type) ? 'DEPARTAMENTAL' : 'MUNICIPAL';

const firstMunicipality = (department: string) => colombiaTerritorialData[department]?.[0] || '';

const formatCop = (value: number) => new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0
}).format(value || 0);

const territoryForType = (type: GlobalAdminCampaign['type'], department = 'Antioquia') => {
  const level = jurisdictionLevel(type);
  if (level === 'NACIONAL') return { department: 'Colombia', city: 'Cobertura nacional' };
  if (level === 'DEPARTAMENTAL') return { department, city: 'Todo el departamento' };
  return { department, city: firstMunicipality(department) };
};

export const GlobalAdminCampaigns: React.FC = () => {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [campaigns, setCampaigns] = useState<GlobalAdminCampaign[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showAccessPassword, setShowAccessPassword] = useState(false);
  const [creating, setCreating] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [editingCampaign, setEditingCampaign] = useState<GlobalAdminCampaign | null>(null);
  const [campaignToDelete, setCampaignToDelete] = useState<GlobalAdminCampaign | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    candidateName: '',
    type: 'Alcaldía' as GlobalAdminCampaign['type'],
    department: 'Antioquia',
    city: firstMunicipality('Antioquia'),
    budgetLimitCop: 0,
    adminManager: '',
    accessEmail: '',
    accessPassword: '',
    accessPasswordConfirm: '',
    isDemo: false,
    demoDays: 5
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await GlobalAdminService.getCampaigns();
      setCampaigns(data);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error al cargar campañas');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (campaignToDelete) {
          setCampaignToDelete(null);
          return;
        }
        if (showCreateModal && !creating) {
          setShowCreateModal(false);
          setEditingCampaign(null);
        }
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setShowCreateModal(false);
        searchInputRef.current?.focus();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        setEditingCampaign(null);
        setFormData({
          name: '', candidateName: '', type: 'Alcaldía', department: 'Antioquia',
          city: firstMunicipality('Antioquia'), budgetLimitCop: 0, adminManager: '',
          accessEmail: '', accessPassword: '', accessPasswordConfirm: '', isDemo: false, demoDays: 5
        });
        setShowCreateModal(true);
      }
    };
    window.addEventListener('keydown', handleKeyboard);
    return () => window.removeEventListener('keydown', handleKeyboard);
  }, [campaignToDelete, showCreateModal, creating]);

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCampaign) {
      try {
        setCreating(true);
        setError(null);
        await GlobalAdminService.updateCampaign(editingCampaign.id, formData);
        setShowCreateModal(false);
        setEditingCampaign(null);
        setSuccessMsg(`Campaña "${formData.name}" actualizada correctamente.`);
        await fetchData();
      } catch (err: any) {
        setError(err.message || 'Error al actualizar campaña');
      } finally {
        setCreating(false);
      }
      return;
    }
    if (formData.accessPassword.length < 10) {
      setError('La contraseña de acceso debe tener al menos 10 caracteres.');
      return;
    }
    if (formData.accessPassword !== formData.accessPasswordConfirm) {
      setError('Las contraseñas de acceso no coinciden.');
      return;
    }
    let createdCampaign: GlobalAdminCampaign | null = null;
    try {
      setCreating(true);
      setError(null);
      createdCampaign = await GlobalAdminService.createCampaign(formData);
      await GlobalAdminService.createCampaignUser({
        campaignId: createdCampaign.id,
        displayName: formData.candidateName,
        email: formData.accessEmail,
        password: formData.accessPassword
      });
      window.dispatchEvent(new CustomEvent('global-admin-users-changed', {
        detail: { campaignId: createdCampaign.id, email: formData.accessEmail }
      }));
      setShowCreateModal(false);
      setEditingCampaign(null);
      setShowAccessPassword(false);
      setFormData({
        name: '',
        candidateName: '',
        type: 'Alcaldía',
        department: 'Antioquia',
        city: firstMunicipality('Antioquia'),
        budgetLimitCop: 0,
        adminManager: '',
        accessEmail: '',
        accessPassword: '',
        accessPasswordConfirm: '',
        isDemo: false,
        demoDays: 5
      });
      setSuccessMsg(`Campaña "${formData.name}" y usuario ${formData.accessEmail} creados exitosamente.`);
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      if (createdCampaign) {
        try { await GlobalAdminService.deleteCampaign(createdCampaign.id); } catch { /* Mantener el error original. */ }
      }
      setError(err.message || 'Error al crear campaña');
    } finally {
      setCreating(false);
    }
  };

  const openEditCampaign = (campaign: GlobalAdminCampaign) => {
    setEditingCampaign(campaign);
    setFormData({
      name: campaign.name,
      candidateName: campaign.candidateName,
      type: campaign.type,
      department: campaign.department,
      city: campaign.city,
      budgetLimitCop: campaign.budgetLimitCop,
      adminManager: campaign.adminManager,
      accessEmail: '',
      accessPassword: '',
      accessPasswordConfirm: '',
      isDemo: Boolean(campaign.isDemo),
      demoDays: 5
    });
    setError(null);
    setShowCreateModal(true);
  };

  const handleDeleteCampaign = async () => {
    if (!campaignToDelete) return;
    try {
      setCreating(true);
      await GlobalAdminService.deleteCampaignAndUsers(campaignToDelete.id);
      setCampaignToDelete(null);
      setError(null);
      setSuccessMsg('La campaña y sus accesos fueron eliminados correctamente.');
      window.dispatchEvent(new Event('global-admin-users-changed'));
      window.dispatchEvent(new CustomEvent('platform-data-changed', {
        detail: { table: 'campaigns', eventType: 'DELETE' }
      }));
      await fetchData();
    } catch (err: any) {
      setError(err.message || 'Error al eliminar campaña');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (campaign: GlobalAdminCampaign, newStatus: GlobalAdminCampaign['status']) => {
    try {
      await GlobalAdminService.updateCampaignStatus(campaign.id, newStatus);
      setSuccessMsg(`Estado de "${campaign.name}" actualizado a ${newStatus}.`);
      window.dispatchEvent(new Event('global-admin-users-changed'));
      window.dispatchEvent(new CustomEvent('platform-data-changed', {
        detail: { table: 'campaigns', eventType: 'UPDATE' }
      }));
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al actualizar estado');
    }
  };

  const filteredCampaigns = campaigns.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.candidateName.toLowerCase().includes(search.toLowerCase()) ||
    c.city.toLowerCase().includes(search.toLowerCase()) ||
    c.department.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 font-sans tabular-nums">
      {/* Header */}
      <div className="ios-liquid-glass flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="ios-app-icon ios-icon-green w-11 h-11 shrink-0">
            <Flag className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white font-display tracking-tight">
              Administración de Campañas Electorales
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Supervisión multi-inquilino de campañas activas, techos presupuestales CNE y cobertura territorial.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="ios-liquid-pill min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-full text-slate-200 hover:text-white text-xs font-semibold transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#64D2FF] ${loading ? 'animate-spin' : ''}`} />
            <span>Refrescar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCampaign(null);
              setFormData({
                name: '',
                candidateName: '',
                type: 'Alcaldía',
                department: 'Antioquia',
                city: firstMunicipality('Antioquia'),
                budgetLimitCop: 0,
                adminManager: '',
                accessEmail: '',
                accessPassword: '',
                accessPasswordConfirm: '',
                isDemo: false,
                demoDays: 5
              });
              setShowAccessPassword(false);
              setShowCreateModal(true);
            }}
            className="ios-btn-primary min-h-[44px] !py-2 !px-4 text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Campaña</span>
            <kbd className="hidden rounded border border-white/25 bg-white/10 px-1.5 py-0.5 text-[9px] text-white lg:inline">Ctrl N</kbd>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-[#30D158]/14 border border-[#30D158]/35 text-emerald-200 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#30D158]" />
          <span>{successMsg}</span>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-2xl bg-[#FF453A]/14 border border-[#FF453A]/35 text-rose-200 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#FF453A]" />
          <span>{error}</span>
        </div>
      )}

      {/* Search Filter and View Mode Toggle */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="ios-liquid-glass relative flex-1 min-w-0 rounded-3xl p-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-5 top-1/2 -translate-y-1/2" />
          <input
            ref={searchInputRef}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar campaña por nombre, candidato, departamento o municipio..."
            className="w-full min-h-[44px] bg-[#060E20]/80 border border-white/12 rounded-2xl pl-10 pr-16 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45"
          />
          <kbd className="pointer-events-none absolute right-5 top-1/2 hidden -translate-y-1/2 rounded border border-white/15 bg-white/6 px-1.5 py-0.5 text-[9px] text-slate-400 sm:block">Ctrl K</kbd>
        </div>

        <div className="ios-segmented-control shrink-0 w-full sm:w-auto justify-center sm:justify-start">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            title="Vista en Lista"
            className={`min-h-[44px] flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'list'
                ? 'bg-apple-gradient text-white font-bold shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LayoutList className="w-3.5 h-3.5" />
            <span>Lista</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            title="Vista en Tarjetas"
            className={`min-h-[44px] flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-apple-gradient text-white font-bold shadow-md'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Tarjetas</span>
          </button>
        </div>
      </div>

      {/* Campaigns View (List or Grid) */}
      {viewMode === 'list' ? (
        <div className="ios-liquid-glass min-w-0 rounded-[28px] overflow-hidden">
          <div className="overflow-x-auto w-full max-w-full">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-white/10 bg-[#060E20]/60 text-[11px] font-semibold">
                  <th className="py-3.5 px-4 whitespace-nowrap">Campaña / Código</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Candidato y cargo</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Ubicación</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Presupuesto CNE</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Estado</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Creada</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap min-w-[340px]">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredCampaigns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-500 font-sans text-xs">
                      No se encontraron campañas que coincidan con la búsqueda.
                    </td>
                  </tr>
                ) : (
                  filteredCampaigns.map((camp) => (
                    <tr key={camp.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span className="text-white font-bold text-sm block tracking-tight">{camp.name}</span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] bg-white/8 text-[#64D2FF] font-semibold px-2.5 py-0.5 rounded-full border border-white/12">
                              {camp.code}
                            </span>
                            {camp.isDemo && (
                              <span className="rounded border border-violet-500/40 bg-violet-950/70 px-2 py-0.5 text-[10px] font-bold text-violet-300 whitespace-nowrap">
                                DEMO · vence {camp.demoExpiresAt ? new Date(camp.demoExpiresAt).toLocaleString('es-CO') : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div>
                          <span className="text-slate-200 font-semibold block">{camp.candidateName}</span>
                          <span className="text-slate-400 text-[11px] flex items-center gap-1 mt-0.5">
                            <Vote className="w-3 h-3 text-cyan-400" /> {camp.type}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-300">
                        <div className="flex items-center gap-1.5 whitespace-nowrap">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span>{camp.city}, {camp.department}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5 text-[11px] whitespace-nowrap">
                          <div className="text-slate-200 font-semibold flex items-center gap-1">
                            <DollarSign className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>${(camp.budgetLimitCop / 1000000).toFixed(0)}M COP</span>
                          </div>
                          <div className="text-slate-400 text-[10px]">
                            <span>Tope Oficial Ley 1475</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${
                          camp.status === 'Activa'
                            ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                            : camp.status === 'En Pausa'
                            ? 'bg-amber-950/80 text-amber-300 border border-amber-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}>
                          {camp.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                        {new Date(camp.createdAt).toLocaleDateString()}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5 flex-nowrap">
                          {camp.status === 'Activa' ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(camp, 'En Pausa')}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#FF9F0A]/35 bg-[#FF9F0A]/14 hover:bg-[#FF9F0A]/24 text-[#FF9F0A] text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                              title="Pausar campaña"
                            >
                              <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Pausar</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(camp, 'Activa')}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#30D158]/35 bg-[#30D158]/14 hover:bg-[#30D158]/24 text-[#30D158] text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                              title="Activar campaña"
                            >
                              <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>Activar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditCampaign(camp)}
                            className="ios-liquid-pill min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[#64D2FF] hover:text-white text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                            title="Modificar datos de la campaña"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" />
                            <span>Editar</span>
                          </button>
                          {camp.status !== 'Finalizada' && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(camp, 'Finalizada')}
                              className="ios-liquid-pill min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-slate-200 hover:text-white text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                              title="Finalizar campaña"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                              <span>Finalizar</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setCampaignToDelete(camp)}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#FF453A]/35 bg-[#FF453A]/14 hover:bg-[#FF453A]/24 text-[#FF6961] text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                            title="Eliminar campaña y accesos"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCampaigns.map((camp) => (
            <div
              key={camp.id}
              className="ios-liquid-glass min-w-0 rounded-[26px] p-5 flex flex-col justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                  <div className="flex flex-wrap gap-1.5 min-w-0">
                    <span className="text-[10px] bg-white/8 text-[#64D2FF] font-semibold px-2.5 py-0.5 rounded-full border border-white/12">{camp.code}</span>
                    {camp.isDemo && (
                      <span className="rounded border border-violet-500/40 bg-violet-950/70 px-2 py-0.5 text-[10px] font-bold text-violet-300">
                        DEMO · vence {camp.demoExpiresAt ? new Date(camp.demoExpiresAt).toLocaleString('es-CO') : ''}
                      </span>
                    )}
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                    camp.status === 'Activa'
                      ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                      : camp.status === 'En Pausa'
                      ? 'bg-amber-950/80 text-amber-300 border border-amber-500/30'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {camp.status}
                  </span>
                </div>

                <h3 className="text-base font-bold text-white mb-1 tracking-tight font-display break-words">{camp.name}</h3>
                <p className="text-xs text-slate-400 flex flex-wrap items-center gap-1 mb-3 font-sans">
                  <Vote className="w-3.5 h-3.5 text-[#64D2FF] shrink-0" />
                  <span>Candidato: <strong className="text-slate-200">{camp.candidateName}</strong> ({camp.type})</span>
                </p>

                <div className="p-3 bg-[#060E20]/75 rounded-2xl border border-white/10 space-y-2 text-xs mb-4 font-sans">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400 text-[11px]">
                    <span className="flex items-center gap-1 shrink-0"><MapPin className="w-3 h-3 text-slate-500" /> Ubicación</span>
                    <span className="text-slate-200 font-medium text-right break-words">{camp.city}, {camp.department}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400 text-[11px]">
                    <span className="flex items-center gap-1 shrink-0"><DollarSign className="w-3.5 h-3.5 text-[#30D158] shrink-0" /> Presupuesto / Tope CNE</span>
                    <span className="text-slate-200 font-semibold">${(camp.budgetLimitCop / 1000000).toFixed(0)}M COP</span>
                  </div>
                </div>
              </div>

              <div className="pt-3.5 border-t border-white/10 flex flex-col gap-2.5 font-sans">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Creada: {new Date(camp.createdAt).toLocaleDateString()}</span>
                  <span>{camp.status}</span>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {camp.status === 'Activa' ? (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(camp, 'En Pausa')}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#FF9F0A]/35 bg-[#FF9F0A]/14 hover:bg-[#FF9F0A]/24 text-[#FF9F0A] text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                      title="Pausar campaña"
                    >
                      <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Pausar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(camp, 'Activa')}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#30D158]/35 bg-[#30D158]/14 hover:bg-[#30D158]/24 text-[#30D158] text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                      title="Activar campaña"
                    >
                      <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Activar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditCampaign(camp)}
                    className="ios-liquid-pill min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[#64D2FF] hover:text-white text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                    title="Modificar datos de la campaña"
                  >
                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                    <span>Editar</span>
                  </button>
                  {camp.status !== 'Finalizada' && (
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(camp, 'Finalizada')}
                      className="ios-liquid-pill min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-slate-200 hover:text-white text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                      title="Finalizar campaña"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span>Finalizar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCampaignToDelete(camp)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#FF453A]/35 bg-[#FF453A]/14 hover:bg-[#FF453A]/24 text-[#FF6961] text-xs font-semibold whitespace-nowrap transition-all active:scale-95 cursor-pointer"
                    title="Eliminar campaña y accesos"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE MODAL */}
      {showCreateModal && typeof document !== 'undefined' && createPortal(
        <div className="global-admin-shell fixed inset-0 z-[1200] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="ios-sheet-modal w-full max-w-5xl max-h-[90dvh] my-auto overflow-y-auto p-5 sm:p-7 lg:p-8 shadow-2xl text-xs">
            <div className="ios-sheet-grabber mb-4 opacity-70" />
            <h3 className="text-base sm:text-lg font-bold font-display text-white mb-1 flex items-center gap-2">
              <Flag className="w-4 h-4 text-[#64D2FF]" />
              {editingCampaign ? 'Modificar Campaña Electoral' : 'Registrar Nueva Campaña Electoral'}
            </h3>
            <p className="text-slate-400 mb-4">
              {editingCampaign ? 'Actualiza los datos, la jurisdicción y el presupuesto de la campaña.' : 'Crea un espacio de campaña aislado con asignación de presupuesto y territorio.'}
            </p>

            <form onSubmit={handleCreateCampaign} className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
              <div>
                <label className="block text-slate-300 mb-1">Nombre de la Campaña</label>
                <input
                  type="text"
                  autoFocus
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ej: Campaña Municipal 2026"
                  className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              {!editingCampaign && <div className="rounded-2xl border border-[#0A84FF]/28 bg-[#060E20]/75 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="ios-app-icon w-9 h-9 shrink-0">
                    <KeyRound className="h-4 w-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-white font-display">Acceso del propietario de la campaña</h4>
                    <p className="text-[11px] leading-relaxed text-slate-400">Estas credenciales permitirán ingresar al software. La contraseña se almacena cifrada exclusivamente en el servidor de autenticación.</p>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Correo / usuario de acceso</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      autoComplete="username"
                      value={formData.accessEmail}
                      onChange={(e) => setFormData({ ...formData, accessEmail: e.target.value.trimStart().toLowerCase() })}
                      placeholder="propietario@campana.com"
                      className="w-full min-h-[44px] rounded-2xl border border-white/14 bg-[#060E20]/85 py-2.5 pl-10 pr-3.5 text-slate-100 outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Contraseña temporal</label>
                    <div className="relative">
                      <input
                        type={showAccessPassword ? 'text' : 'password'}
                        required
                        minLength={10}
                        autoComplete="new-password"
                        value={formData.accessPassword}
                        onChange={(e) => setFormData({ ...formData, accessPassword: e.target.value })}
                        placeholder="Mínimo 10 caracteres"
                        className="w-full min-h-[44px] rounded-2xl border border-white/14 bg-[#060E20]/85 px-3.5 py-2.5 pr-11 text-slate-100 outline-none focus:border-[#0A84FF]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAccessPassword((value) => !value)}
                        aria-label={showAccessPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-[#64D2FF] cursor-pointer"
                      >
                        {showAccessPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Confirmar contraseña</label>
                    <input
                      type={showAccessPassword ? 'text' : 'password'}
                      required
                      minLength={10}
                      autoComplete="new-password"
                      value={formData.accessPasswordConfirm}
                      onChange={(e) => setFormData({ ...formData, accessPasswordConfirm: e.target.value })}
                      placeholder="Repita la contraseña"
                      className="w-full min-h-[44px] rounded-2xl border border-white/14 bg-[#060E20]/85 px-3.5 py-2.5 text-slate-100 outline-none focus:border-[#0A84FF]"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-indigo-500/35 bg-indigo-950/25 p-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-indigo-200 min-h-[44px]">
                    <input
                      type="checkbox"
                      checked={formData.isDemo}
                      onChange={(e) => setFormData({ ...formData, isDemo: e.target.checked })}
                      className="h-4 w-4 accent-[#0A84FF]"
                    />
                    <span className="font-bold">Crear como cuenta demo temporal</span>
                  </label>
                  {formData.isDemo && (
                    <div className="mt-3">
                      <label className="mb-1 block text-slate-300 font-medium">Duración de la prueba (máximo 5 días)</label>
                      <select
                        value={formData.demoDays}
                        onChange={(e) => setFormData({ ...formData, demoDays: Math.min(5, Math.max(1, Number(e.target.value))) })}
                        className="w-full min-h-[44px] rounded-2xl border border-indigo-500/35 bg-[#060E20]/85 px-3.5 py-2 text-indigo-100 outline-none focus:border-[#0A84FF]"
                      >
                        {[1, 2, 3, 4, 5].map((days) => <option key={days} value={days}>{days} {days === 1 ? 'día' : 'días'}</option>)}
                      </select>
                      <p className="mt-2 text-[10px] leading-relaxed text-rose-300">
                        Al vencer se eliminarán automáticamente la campaña, el usuario y todos los datos relacionados. Esta acción no se puede deshacer.
                      </p>
                    </div>
                  )}
                </div>
              </div>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Nombre del Candidato</label>
                  <input
                    type="text"
                    required
                    value={formData.candidateName}
                    onChange={(e) => setFormData({ ...formData, candidateName: e.target.value })}
                    placeholder="Ej: Dr. Santiago Vallejo"
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Tipo de Elección</label>
                  <select
                    value={formData.type}
                    onChange={(e) => {
                      const type = e.target.value as GlobalAdminCampaign['type'];
                      setFormData({ ...formData, type, ...territoryForType(type) });
                    }}
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                  >
                    <option value="Alcaldía">Alcaldía</option>
                    <option value="Gobernación">Gobernación</option>
                    <option value="Concejo">Concejo</option>
                    <option value="Asamblea">Asamblea</option>
                    <option value="Senado">Senado</option>
                    <option value="Cámara">Cámara</option>
                    <option value="Presidencia">Presidencia</option>
                  </select>
                </div>
              </div>

              {jurisdictionLevel(formData.type) === 'NACIONAL' ? (
                <div>
                  <label className="block text-slate-300 mb-1">País / Jurisdicción</label>
                  <select
                    value="Colombia"
                    disabled
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-[#0A84FF]/40 rounded-2xl px-3.5 py-2 text-[#64D2FF] disabled:opacity-100"
                  >
                    <option value="Colombia">Colombia — Cobertura nacional</option>
                  </select>
                </div>
              ) : (
                <div className={`grid ${jurisdictionLevel(formData.type) === 'MUNICIPAL' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-3`}>
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Departamento</label>
                    <select
                      required
                      value={formData.department}
                      onChange={(e) => {
                        const department = e.target.value;
                        setFormData({
                          ...formData,
                          department,
                          city: jurisdictionLevel(formData.type) === 'MUNICIPAL'
                            ? firstMunicipality(department)
                            : 'Todo el departamento'
                        });
                      }}
                      className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                    >
                      {DEPARTMENTS.map((department) => (
                        <option key={department} value={department}>{department}</option>
                      ))}
                    </select>
                  </div>

                  {jurisdictionLevel(formData.type) === 'MUNICIPAL' && (
                    <div>
                      <label className="block text-slate-300 font-medium mb-1">Municipio / Ciudad</label>
                      <select
                        required
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                      >
                        {(colombiaTerritorialData[formData.department] || []).map((municipality) => (
                          <option key={municipality} value={municipality}>{municipality}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-[#0A84FF]/30 bg-[#0A84FF]/10 px-3.5 py-2.5 text-[#64D2FF]">
                <span className="font-bold">Jurisdicción que se aplicará al software: </span>
                {jurisdictionLevel(formData.type) === 'NACIONAL'
                  ? 'Colombia'
                  : jurisdictionLevel(formData.type) === 'DEPARTAMENTAL'
                    ? formData.department
                    : `${formData.city}, ${formData.department}`}
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Techo Presupuestal CNE (COP)</label>
                <div className="group relative overflow-hidden rounded-2xl border border-white/14 bg-[#060E20]/85 transition-all focus-within:border-[#0A84FF]">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-bold text-[#30D158]">$</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    aria-label="Techo presupuestal CNE en pesos colombianos"
                    value={formatCop(formData.budgetLimitCop)}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '');
                      const value = digits ? Number(digits) : 0;
                      setFormData({ ...formData, budgetLimitCop: Number.isSafeInteger(value) ? value : formData.budgetLimitCop });
                    }}
                    className="w-full min-h-[48px] bg-transparent py-3 pl-8 pr-16 text-base font-bold tracking-wide text-white outline-none placeholder:text-slate-600"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-[#0A84FF]/35 bg-[#0A84FF]/14 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#64D2FF]">
                    COP
                  </span>
                </div>
                <p className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Ingrese el límite autorizado por el CNE</span>
                  <span className="font-semibold text-slate-200">${formatCop(formData.budgetLimitCop)} COP</span>
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-4 border-t border-white/10 lg:col-span-2">
                <button
                  type="button"
                  onClick={() => { setShowCreateModal(false); setEditingCampaign(null); }}
                  className="ios-btn-secondary min-h-[44px] !py-2 !px-4 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="ios-btn-primary min-h-[44px] !py-2 !px-5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {creating
                    ? (editingCampaign ? 'Guardando cambios…' : 'Creando campaña y acceso…')
                    : (editingCampaign ? 'Guardar Cambios' : 'Guardar Campaña y Crear Acceso')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {campaignToDelete && typeof document !== 'undefined' && createPortal(
        <div className="global-admin-shell fixed inset-0 z-[1200] flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-md overflow-y-auto">
          <div className="ios-sheet-modal w-full max-w-md max-h-[90dvh] my-auto overflow-y-auto p-6 shadow-2xl">
            <div className="ios-sheet-grabber mb-4 opacity-70" />
            <div className="mb-4 flex items-center gap-3">
              <div className="ios-app-icon ios-icon-red w-11 h-11 shrink-0"><Trash2 className="h-5 w-5 text-white" /></div>
              <div className="min-w-0">
                <h3 className="font-bold font-display text-white">Eliminar campaña definitivamente</h3>
                <p className="text-xs text-slate-400">Esta acción requiere confirmación.</p>
              </div>
            </div>
            <p className="rounded-2xl border border-[#FF453A]/30 bg-[#FF453A]/12 p-3.5 text-sm text-rose-200 leading-relaxed">
              Se eliminará <strong>{campaignToDelete.name}</strong> y todos sus usuarios de acceso vinculados. Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button type="button" disabled={creating} onClick={() => setCampaignToDelete(null)} className="ios-btn-secondary min-h-[44px] !py-2 !px-4 text-xs">Cancelar</button>
              <button type="button" disabled={creating} onClick={handleDeleteCampaign} className="min-h-[44px] rounded-full bg-[#FF453A] hover:bg-[#FF6961] px-5 py-2 text-xs font-bold text-white cursor-pointer disabled:opacity-60">
                {creating ? 'Eliminando…' : 'Sí, eliminar campaña'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

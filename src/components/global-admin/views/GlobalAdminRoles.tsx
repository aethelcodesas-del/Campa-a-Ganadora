import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { GlobalAdminRole, GlobalAdminPermission } from '../../../types/globalAdmin';
import { GlobalAdminService } from '../../../services/globalAdminService';
import { confirmModal, showToast } from '../../common/ConfirmModal';
import {
  Shield,
  ShieldCheck,
  Plus,
  Edit2,
  Trash2,
  Lock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Layers,
  Users,
  CheckSquare,
  Square
} from 'lucide-react';

export const GlobalAdminRoles: React.FC = () => {
  const [roles, setRoles] = useState<GlobalAdminRole[]>([]);
  const [permissions, setPermissions] = useState<GlobalAdminPermission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedRole, setSelectedRole] = useState<GlobalAdminRole | null>(null);
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    description: '',
    permissions: [] as string[]
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await GlobalAdminService.getRoles();
      setRoles(data.roles || []);
      setPermissions(data.permissionsCatalog || []);
      if (!selectedRole && data.roles && data.roles.length > 0) {
        setSelectedRole(data.roles[0]);
      }
      setError(null);
    } catch {
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await GlobalAdminService.createRole(formData);
      setShowCreateModal(false);
      setSuccessMsg(`Rol ${formData.name} creado exitosamente.`);
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al crear rol');
    }
  };

  const handleUpdateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;
    try {
      await GlobalAdminService.updateRole(selectedRole.id, formData);
      setShowEditModal(false);
      setSuccessMsg(`Rol ${selectedRole.name} actualizado.`);
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al actualizar rol');
    }
  };

  const handleDeleteRole = async (role: GlobalAdminRole) => {
    if (role.isSystem) {
      setError('Los roles de sistema protegidos no pueden ser eliminados.');
      showToast('Los roles de sistema protegidos no pueden ser eliminados.', 'error');
      return;
    }
    await confirmModal({
      title: 'Eliminar rol del sistema',
      message: `¿Estás seguro de eliminar el rol "${role.name}"? Esta acción no se puede deshacer.`,
      confirmText: 'Sí, eliminar rol',
      cancelText: 'Cancelar',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await GlobalAdminService.deleteRole(role.id);
          setSuccessMsg(`Rol ${role.name} eliminado.`);
          showToast(`Rol ${role.name} eliminado.`, 'success');
          fetchData();
          setTimeout(() => setSuccessMsg(null), 4000);
        } catch (err: any) {
          setError(err.message || 'Error al eliminar rol');
          showToast(err.message || 'Error al eliminar rol', 'error');
        }
      }
    });
  };

  const togglePermissionInForm = (code: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(code)
        ? prev.permissions.filter(p => p !== code)
        : [...prev.permissions, code]
    }));
  };

  const openCreateModal = () => {
    setFormData({
      code: '',
      name: '',
      description: '',
      permissions: []
    });
    setShowCreateModal(true);
  };

  const openEditModal = (role: GlobalAdminRole) => {
    setSelectedRole(role);
    setFormData({
      code: role.code,
      name: role.name,
      description: role.description,
      permissions: [...role.permissions]
    });
    setShowEditModal(true);
  };

  // Group permissions by Category
  const categories = Array.from(new Set(permissions.map(p => p.category)));

  return (
    <div className="space-y-6 font-sans tabular-nums">
      {/* Header */}
      <div className="ios-liquid-glass flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="ios-app-icon ios-icon-indigo w-11 h-11 shrink-0">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white font-display tracking-tight">
              Control de Acceso y Matriz RBAC
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
              Gestión granular de roles del sistema, jerarquía de privilegios y políticas de autorización transversal.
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
            onClick={openCreateModal}
            className="ios-btn-primary min-h-[44px] !py-2 !px-4 text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo Rol RBAC</span>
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

      {/* Roles Master & Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Roles List (Left Col) */}
        <div className="ios-liquid-glass min-w-0 rounded-[28px] p-4 sm:p-5">
          <h3 className="text-xs font-bold text-slate-300 font-display mb-3 px-1">
            Roles Configurados ({roles.length})
          </h3>

          <div className="space-y-2.5">
            {roles.map((role) => (
              <div
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer text-xs ${
                  selectedRole?.id === role.id
                    ? 'bg-[#0A84FF]/16 border-[#0A84FF]/45 shadow-lg'
                    : 'bg-[#060E20]/70 border-white/10 hover:border-white/22'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    {role.code === 'GLOBAL_ADMIN' ? (
                      <Shield className="w-3.5 h-3.5 text-indigo-300" />
                    ) : (
                      <Shield className="w-3.5 h-3.5 text-[#64D2FF]" />
                    )}
                    {role.name}
                  </span>
                  {role.isSystem && (
                    <span className="text-[10px] bg-white/8 text-slate-300 px-2 py-0.5 rounded-full border border-white/12 flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" /> Sistema
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                  {role.description}
                </p>

                <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" /> {role.userCount || 0} Usuarios
                  </span>
                  <span className="text-[#64D2FF] font-semibold">
                    {role.permissions?.length || 0} Permisos
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Role Detail & Permissions Matrix (Right 2 Cols) */}
        <div className="lg:col-span-2 ios-liquid-glass min-w-0 rounded-[28px] p-5 sm:p-6">
          {selectedRole ? (
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-white/10 gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold font-display text-white">{selectedRole.name}</h3>
                    <code className="text-xs bg-white/6 text-[#64D2FF] px-2.5 py-0.5 rounded-full border border-white/12">
                      {selectedRole.code}
                    </code>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{selectedRole.description}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedRole)}
                    className="ios-liquid-pill min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[#64D2FF] hover:text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Edit2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Editar Matriz</span>
                  </button>
                  {!selectedRole.isSystem && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRole(selectedRole)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FF453A]/14 hover:bg-[#FF453A]/24 text-[#FF6961] text-xs font-semibold border border-[#FF453A]/35 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Eliminar</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Permissions Breakdown by Category */}
              <div className="mt-5 space-y-4">
                <h4 className="text-xs font-bold font-display text-slate-300">
                  Permisos Concedidos ({selectedRole.permissions?.length || 0} de {permissions.length})
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {categories.map((cat) => {
                    const catPerms = permissions.filter(p => p.category === cat);
                    return (
                      <div key={cat} className="bg-[#060E20]/75 border border-white/10 rounded-2xl p-3.5">
                        <span className="text-xs font-bold text-[#64D2FF] block mb-2 font-display">{cat}</span>
                        <div className="space-y-1.5">
                          {catPerms.map((perm) => {
                            const isGranted = selectedRole.permissions?.includes(perm.code);
                            return (
                              <div
                                key={perm.code}
                                className={`flex items-start gap-2 p-2 rounded-xl text-[11px] ${
                                  isGranted ? 'bg-[#0A84FF]/14 text-slate-100' : 'text-slate-500'
                                }`}
                              >
                                {isGranted ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-[#64D2FF] shrink-0 mt-0.5" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                                )}
                                <div>
                                  <span className="font-semibold block">{perm.name}</span>
                                  <span className="text-[10px] text-slate-400">{perm.description}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-slate-400 text-xs">
              Selecciona un rol de la lista para inspeccionar sus permisos.
            </div>
          )}
        </div>
      </div>

      {/* CREATE / EDIT ROLE MODAL */}
      {(showCreateModal || showEditModal) && typeof document !== 'undefined' && createPortal(
        <div className="global-admin-shell fixed inset-0 z-[1200] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="ios-sheet-modal w-full max-w-2xl max-h-[90dvh] my-auto overflow-y-auto p-6 shadow-2xl text-xs">
            <div className="ios-sheet-grabber mb-4 opacity-70" />
            <h3 className="text-base font-bold font-display text-white mb-1 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#64D2FF]" />
              {showCreateModal ? 'Crear Nuevo Rol RBAC' : `Modificar Rol: ${formData.name}`}
            </h3>
            <p className="text-slate-400 mb-4">
              Define los privilegios de acceso y ámbito de ejecución para este rol.
            </p>

            <form onSubmit={showCreateModal ? handleCreateRole : handleUpdateRole} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Nombre del Rol</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ej: Auditor Territorial"
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Código Identificador (Slug)</label>
                  <input
                    type="text"
                    required
                    disabled={showEditModal}
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="auditor_territorial"
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe las responsabilidades y alcance de este rol..."
                  className="w-full bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-2">
                  Matriz de Permisos ({formData.permissions.length} seleccionados)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-2.5 bg-[#060E20]/75 rounded-2xl border border-white/10">
                  {permissions.map((perm) => {
                    const isChecked = formData.permissions.includes(perm.code);
                    return (
                      <div
                        key={perm.code}
                        onClick={() => togglePermissionInForm(perm.code)}
                        className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-start gap-2 ${
                          isChecked ? 'bg-[#0A84FF]/16 border-[#0A84FF]/45 text-white' : 'bg-white/4 border-white/10 text-slate-400'
                        }`}
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-[#64D2FF] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <span className="font-semibold block text-[11px]">{perm.name}</span>
                          <span className="text-[10px] text-slate-500">{perm.category}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setShowEditModal(false);
                  }}
                  className="ios-btn-secondary min-h-[44px] !py-2 !px-4 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="ios-btn-primary min-h-[44px] !py-2 !px-5 text-xs"
                >
                  Guardar Rol RBAC
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

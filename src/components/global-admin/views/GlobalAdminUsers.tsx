import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { GlobalAdminUser, GlobalAdminRole, GlobalAdminCampaign } from '../../../types/globalAdmin';
import { GlobalAdminService } from '../../../services/globalAdminService';
import {
  Users,
  Search,
  Shield,
  Key,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Edit2,
  Copy,
  Check,
  Eye,
  Mail,
  Building
} from 'lucide-react';

export const GlobalAdminUsers: React.FC = () => {
  const [users, setUsers] = useState<GlobalAdminUser[]>([]);
  const [roles, setRoles] = useState<GlobalAdminRole[]>([]);
  const [campaigns, setCampaigns] = useState<GlobalAdminCampaign[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modals state
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [showResetModal, setShowResetModal] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<GlobalAdminUser | null>(null);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    cedula: '',
    phone: '',
    roleCode: 'administrador',
    campaignId: '',
    campaignName: 'Campaña Central',
    password: '',
    status: 'ACTIVO' as GlobalAdminUser['status']
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [usersData, rolesData, campaignsData] = await Promise.all([
        GlobalAdminService.getUsers().catch(() => []),
        GlobalAdminService.getRoles().catch(() => ({ roles: [], permissionsCatalog: [] })),
        GlobalAdminService.getCampaigns().catch(() => [])
      ]);
      setUsers(usersData || []);
      setRoles(rolesData?.roles || []);
      setCampaigns(campaignsData || []);
      setError(null);
    } catch {
      setError(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const syncUsers = () => fetchData();
    window.addEventListener('global-admin-users-changed', syncUsers);
    return () => window.removeEventListener('global-admin-users-changed', syncUsers);
  }, []);

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    try {
      await GlobalAdminService.updateUser(selectedUser.id, formData);
      setShowEditModal(false);
      setSuccessMsg(`Usuario ${selectedUser.name} actualizado con éxito.`);
      window.dispatchEvent(new Event('global-admin-users-changed'));
      window.dispatchEvent(new CustomEvent('platform-data-changed', {
        detail: { table: 'profiles', eventType: 'UPDATE' }
      }));
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al actualizar usuario');
    }
  };

  const handleToggleStatus = async (user: GlobalAdminUser, newStatus: GlobalAdminUser['status']) => {
    try {
      await GlobalAdminService.updateUserStatus(user.id, newStatus);
      setSuccessMsg(`Estado de ${user.name} cambiado a ${newStatus}.`);
      window.dispatchEvent(new Event('global-admin-users-changed'));
      window.dispatchEvent(new CustomEvent('platform-data-changed', {
        detail: { table: 'profiles', eventType: 'UPDATE' }
      }));
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Error al cambiar estado');
    }
  };

  const handleResetPassword = async (user: GlobalAdminUser) => {
    try {
      setSelectedUser(user);
      const res = await GlobalAdminService.resetPassword(user.id);
      if (!res.temporaryPassword) throw new Error('No se recibió la contraseña temporal.');
      setTempPassword(res.temporaryPassword);
      setShowResetModal(true);
      setSuccessMsg(null);
    } catch (err: any) {
      setError(err.message || 'Error al resetear contraseña');
    }
  };

  const openEditModal = (user: GlobalAdminUser) => {
    setSelectedUser(user);
    setFormData({
      name: user.name,
      email: user.email,
      cedula: user.cedula || '',
      phone: user.phone || '',
      roleCode: user.roleCode,
      campaignId: user.campaignId || '',
      campaignName: user.campaignName || 'Campaña Central',
      password: '',
      status: user.status
    });
    setShowEditModal(true);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Filtered Users
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.cedula && u.cedula.includes(search)) ||
      (u.campaignName && u.campaignName.toLowerCase().includes(search.toLowerCase()));

    const matchesRole = selectedRole === 'ALL' || u.roleCode === selectedRole;
    const matchesStatus = selectedStatus === 'ALL' || u.status === selectedStatus;

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="space-y-6 font-sans tabular-nums">
      {/* Header & Controls */}
      <div className="ios-liquid-glass flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-[28px] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="ios-app-icon w-11 h-11 shrink-0">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white font-display tracking-tight">
              Administración Global de Usuarios
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
              Control transversal de cuentas, roles RBAC, asignación de campaña y restablecimiento de accesos. Los nuevos propietarios de campaña se aprovisionan desde Gestión de Campañas.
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

      {/* Filter Bar */}
      <div className="ios-liquid-glass grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-3xl p-3.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, email, cédula o campaña..."
            className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/12 rounded-2xl pl-10 pr-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45"
          />
        </div>

        <div>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/12 rounded-2xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45"
          >
            <option value="ALL">Todos los Roles RBAC</option>
            {roles.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name} ({r.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/12 rounded-2xl px-3.5 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0A84FF]/45"
          >
            <option value="ALL">Todos los Estados</option>
            <option value="ACTIVO">ACTIVO</option>
            <option value="INACTIVO">INACTIVO</option>
            <option value="BLOQUEADO">BLOQUEADO</option>
            <option value="SUSPENDIDO">SUSPENDIDO</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="ios-liquid-glass min-w-0 rounded-[28px] overflow-hidden">
        <div className="overflow-x-auto w-full max-w-full">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400 border-b border-white/10 bg-[#060E20]/60 font-display text-[11px] font-semibold">
                <th className="py-3.5 px-4">Usuario / Identificación</th>
                <th className="py-3.5 px-4">Rol RBAC</th>
                <th className="py-3.5 px-4">Campaña Asignada</th>
                <th className="py-3.5 px-4">Estado</th>
                <th className="py-3.5 px-4">Último Acceso</th>
                <th className="py-3.5 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    No se encontraron usuarios que coincidan con los filtros de búsqueda.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4">
                      <div>
                        <span className="text-white font-bold block">{user.name}</span>
                        <span className="text-slate-400 text-[11px] flex items-center gap-1">
                          <Mail className="w-3 h-3 text-cyan-400" /> {user.email}
                        </span>
                        {user.cedula && (
                          <span className="text-slate-500 text-[10px] block mt-0.5">
                            CC: {user.cedula}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold ${
                        user.roleCode === 'GLOBAL_ADMIN'
                          ? 'bg-purple-950/80 text-purple-300 border border-purple-500/40'
                          : user.roleCode === 'superadmin' || user.roleCode === 'administrador'
                          ? 'bg-blue-950/80 text-blue-300 border border-blue-500/40'
                          : 'bg-slate-800 text-slate-300'
                      }`}>
                        <Shield className="w-3 h-3" />
                        {user.roleName}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <Building className="w-3 h-3 text-slate-500" />
                        {user.campaignName || 'Campaña General'}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                        user.status === 'ACTIVO'
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/30'
                          : user.status === 'BLOQUEADO'
                          ? 'bg-rose-950/80 text-rose-300 border border-rose-500/30'
                          : 'bg-amber-950/80 text-amber-300 border border-amber-500/30'
                      }`}>
                        {user.status === 'ACTIVO' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {user.status}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-slate-400">
                      {user.lastLoginAt ? (
                        <div>
                          <span className="block">{new Date(user.lastLoginAt).toLocaleDateString()}</span>
                          <span className="text-[10px] text-slate-500">{new Date(user.lastLoginAt).toLocaleTimeString()}</span>
                        </div>
                      ) : (
                        <span className="text-slate-500 text-[10px]">Sin ingresos</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(user)}
                          title="Editar usuario"
                          aria-label={`Editar usuario ${user.name}`}
                          className="min-h-[44px] min-w-[44px] p-2 rounded-2xl ios-liquid-pill text-slate-200 hover:text-white transition-colors inline-flex items-center justify-center cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetPassword(user)}
                          title="Ver acceso y generar contraseña temporal"
                          aria-label={`Ver acceso de ${user.name} y generar contraseña temporal`}
                          className="min-h-[44px] min-w-[44px] p-2 rounded-2xl bg-[#0A84FF]/15 hover:bg-[#0A84FF]/28 border border-[#0A84FF]/35 text-[#64D2FF] transition-colors inline-flex items-center justify-center cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {user.status === 'ACTIVO' ? (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user, 'BLOQUEADO')}
                            title="Bloquear cuenta"
                            aria-label={`Bloquear cuenta de ${user.name}`}
                            className="min-h-[44px] min-w-[44px] p-2 rounded-2xl bg-[#FF453A]/14 hover:bg-[#FF453A]/26 border border-[#FF453A]/35 text-[#FF6961] transition-colors inline-flex items-center justify-center cursor-pointer"
                          >
                            <Lock className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(user, 'ACTIVO')}
                            title="Desbloquear cuenta"
                            aria-label={`Desbloquear cuenta de ${user.name}`}
                            className="min-h-[44px] min-w-[44px] p-2 rounded-2xl bg-[#30D158]/14 hover:bg-[#30D158]/26 border border-[#30D158]/35 text-[#30D158] transition-colors inline-flex items-center justify-center cursor-pointer"
                          >
                            <Unlock className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT USER MODAL */}
      {showEditModal && selectedUser && typeof document !== 'undefined' && createPortal(
        <div className="global-admin-shell fixed inset-0 z-[1200] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="ios-sheet-modal w-full max-w-lg max-h-[90dvh] my-auto overflow-y-auto p-6 shadow-2xl">
            <div className="ios-sheet-grabber mb-4 opacity-70" />
            <h3 className="text-base font-bold font-display text-white mb-1 flex items-center gap-2">
              <Edit2 className="w-4 h-4 text-[#64D2FF]" />
              Modificar Usuario: {selectedUser.name}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Ajusta credenciales, rol RBAC o pertenencia de campaña.
            </p>

            <form onSubmit={handleEditUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Cédula</label>
                  <input
                    type="text"
                    value={formData.cedula}
                    onChange={(e) => setFormData({ ...formData, cedula: e.target.value })}
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Teléfono</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Rol RBAC</label>
                  <select
                    value={formData.roleCode}
                    onChange={(e) => setFormData({ ...formData, roleCode: e.target.value })}
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                  >
                    {roles.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Estado de Acceso</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF]"
                  >
                    <option value="ACTIVO">ACTIVO</option>
                    <option value="INACTIVO">INACTIVO</option>
                    <option value="BLOQUEADO">BLOQUEADO</option>
                    <option value="SUSPENDIDO">SUSPENDIDO</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Campaña a la que pertenece</label>
                <select
                  value={formData.campaignId}
                  onChange={(e) => {
                    const selectedCampaign = campaigns.find((campaign) => campaign.id === e.target.value);
                    setFormData({
                      ...formData,
                      campaignId: e.target.value,
                      campaignName: selectedCampaign?.name || 'Sin campaña asignada'
                    });
                  }}
                  disabled={['SUPERADMIN', 'GLOBAL_ADMIN'].includes(formData.roleCode.toUpperCase())}
                  className="w-full min-h-[44px] bg-[#060E20]/85 border border-white/14 rounded-2xl px-3.5 py-2 text-slate-100 focus:outline-none focus:border-[#0A84FF] disabled:opacity-50"
                >
                  <option value="">Sin campaña asignada</option>
                  {campaigns.map((campaign) => (
                    <option key={campaign.id} value={campaign.id}>{campaign.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-4 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="ios-btn-secondary min-h-[44px] !py-2 !px-4 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="ios-btn-primary min-h-[44px] !py-2 !px-5 text-xs"
                >
                  Actualizar Datos
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* PASSWORD RESET POPUP */}
      {showResetModal && selectedUser && typeof document !== 'undefined' && createPortal(
        <div className="global-admin-shell fixed inset-0 z-[1200] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="ios-sheet-modal w-full max-w-md max-h-[90dvh] my-auto overflow-y-auto p-6 shadow-2xl text-xs">
            <div className="ios-sheet-grabber mb-4 opacity-70" />
            <h3 className="text-base font-bold font-display text-white mb-2 flex items-center gap-2">
              <Key className="w-4 h-4 text-[#64D2FF]" />
              Contraseña Temporal Generada
            </h3>
            <p className="text-slate-400 mb-4 leading-relaxed">
              Por seguridad, la contraseña anterior no puede recuperarse. Se creó una nueva contraseña temporal para <strong className="text-white">{selectedUser.name}</strong> (<span className="break-all">{selectedUser.email}</span>).
            </p>

            <div className="p-3.5 bg-[#060E20]/85 border border-[#0A84FF]/40 rounded-2xl flex flex-wrap items-center justify-between gap-2.5 mb-4">
              <code className="text-[#64D2FF] font-bold text-sm break-all min-w-0">
                {tempPassword}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard(tempPassword || '')}
                className="ios-liquid-pill min-h-[44px] flex items-center gap-1.5 px-3.5 py-2 rounded-full text-slate-200 text-xs cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copiada' : 'Copiar'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 mb-4">
              Esta contraseña solo se muestra ahora. Cópiala y entrégala al usuario por un canal seguro.
            </p>

            <button
              type="button"
              onClick={() => setShowResetModal(false)}
              className="ios-btn-primary w-full min-h-[44px] text-xs"
            >
              Entendido y Cerrar
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { Check, Contact, Plus, Save, Trash2, BadgeDollarSign } from 'lucide-react';
import {
  LandingCommercialConfig,
  LandingCommercialConfigService,
  LandingPlan,
  DEFAULT_LANDING_COMMERCIAL_CONFIG,
} from '../../../services/landingCommercialConfigService';

const emptyPlan = (): LandingPlan => ({
  id: crypto.randomUUID(), name: '', description: '', monthlyPrice: 0, annualMonthlyPrice: 0,
  currency: 'USD', billingLabel: '/ mes', features: [], buttonLabel: 'Seleccionar plan',
  highlighted: false, badge: '', enabled: true, order: Date.now(),
});

export const GlobalAdminCommercial: React.FC = () => {
  const [config, setConfig] = useState<LandingCommercialConfig>(DEFAULT_LANDING_COMMERCIAL_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    LandingCommercialConfigService.get()
      .then(setConfig)
      .catch((error: any) => setMessage(error?.message || 'No fue posible cargar la configuración comercial.'))
      .finally(() => setLoading(false));
  }, []);

  const updatePlan = (id: string, patch: Partial<LandingPlan>) => {
    setConfig(prev => ({ ...prev, plans: prev.plans.map(plan => plan.id === id ? { ...plan, ...patch } : plan) }));
  };

  const save = async () => {
    setSaving(true); setMessage('');
    try {
      const normalized = { ...config, plans: config.plans.map((plan, index) => ({ ...plan, order: index })) };
      await LandingCommercialConfigService.save(normalized);
      setConfig(normalized); setMessage('Configuración publicada en la landing correctamente.');
    } catch (error: any) {
      setMessage(error?.message || 'No fue posible publicar los cambios.');
    } finally { setSaving(false); }
  };

  if (loading) return <div className="ios-liquid-glass rounded-3xl p-6 text-sm text-[#64D2FF]">Cargando configuración comercial…</div>;

  return (
    <div className="space-y-6 font-sans">
      <div className="ios-liquid-glass flex flex-col gap-4 rounded-[28px] p-5 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="ios-app-icon ios-icon-green w-11 h-11 shrink-0">
            <BadgeDollarSign className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-white font-display tracking-tight">Planes y contacto de la landing</h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-400">Administra lo que los visitantes verán públicamente.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="ios-btn-primary min-h-[44px] !py-2.5 !px-5 text-xs sm:text-sm disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Publicando…' : 'Publicar cambios'}
        </button>
      </div>

      {message && (
        <div className="rounded-2xl border border-[#0A84FF]/35 bg-[#0A84FF]/14 px-4 py-3 text-sm text-sky-100">
          {message}
        </div>
      )}

      <section className="ios-liquid-glass rounded-[28px] p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white font-display">Planes comerciales</h2>
            <p className="text-xs text-slate-400">Precios, beneficios y visibilidad.</p>
          </div>
          <button
            type="button"
            onClick={() => setConfig(prev => ({ ...prev, plans: [...prev.plans, emptyPlan()] }))}
            className="ios-liquid-pill min-h-[44px] flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-[#64D2FF] hover:text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />Agregar plan
          </button>
        </div>

        {config.plans.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-slate-400">
            No hay planes publicados.
          </div>
        )}

        <div className="grid gap-5 xl:grid-cols-2">
          {config.plans.map(plan => (
            <article key={plan.id} className="min-w-0 space-y-4 rounded-3xl border border-white/12 bg-[#060E20]/75 p-5">
              <div className="flex items-center justify-between gap-3">
                <input
                  value={plan.name}
                  onChange={e => updatePlan(plan.id, { name: e.target.value })}
                  placeholder="Nombre del plan"
                  className="min-w-0 min-h-[44px] flex-1 rounded-2xl border border-white/14 bg-[#040812]/80 px-3.5 py-2 font-bold text-white focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="button"
                  onClick={() => setConfig(prev => ({ ...prev, plans: prev.plans.filter(item => item.id !== plan.id) }))}
                  aria-label="Eliminar plan"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl text-[#FF6961] hover:bg-[#FF453A]/15 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                value={plan.description}
                onChange={e => updatePlan(plan.id, { description: e.target.value })}
                placeholder="Descripción"
                className="min-h-20 w-full rounded-2xl border border-white/14 bg-[#040812]/80 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#0A84FF]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                <label className="text-xs text-slate-300 font-medium">
                  Precio mensual
                  <input
                    type="number"
                    min="0"
                    value={plan.monthlyPrice}
                    onChange={e => updatePlan(plan.id, { monthlyPrice: Number(e.target.value) })}
                    className="mt-1 min-h-[44px] w-full rounded-2xl border border-white/14 bg-[#040812]/80 px-3.5 py-2 text-white"
                  />
                </label>
                <label className="text-xs text-slate-300 font-medium">
                  Mensualidad en plan anual
                  <input
                    type="number"
                    min="0"
                    value={plan.annualMonthlyPrice}
                    onChange={e => updatePlan(plan.id, { annualMonthlyPrice: Number(e.target.value) })}
                    className="mt-1 min-h-[44px] w-full rounded-2xl border border-white/14 bg-[#040812]/80 px-3.5 py-2 text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={plan.currency}
                  onChange={e => updatePlan(plan.id, { currency: e.target.value })}
                  placeholder="Moneda"
                  className="min-h-[44px] rounded-2xl border border-white/14 bg-[#040812]/80 px-3.5 py-2 text-sm text-white"
                />
                <input
                  value={plan.badge}
                  onChange={e => updatePlan(plan.id, { badge: e.target.value })}
                  placeholder="Etiqueta: Más popular"
                  className="min-h-[44px] rounded-2xl border border-white/14 bg-[#040812]/80 px-3.5 py-2 text-sm text-white"
                />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-300">Funciones incluidas</p>
                {plan.features.map((feature, index) => (
                  <div key={`${plan.id}-${index}`} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#30D158] shrink-0" />
                    <input
                      value={feature}
                      onChange={e => updatePlan(plan.id, { features: plan.features.map((item, i) => i === index ? e.target.value : item) })}
                      className="min-w-0 flex-1 min-h-[44px] rounded-2xl border border-white/14 bg-[#040812]/80 px-3.5 py-2 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => updatePlan(plan.id, { features: plan.features.filter((_, i) => i !== index) })}
                      aria-label="Quitar función"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl text-[#FF6961] hover:bg-[#FF453A]/15 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => updatePlan(plan.id, { features: [...plan.features, ''] })}
                  className="min-h-[44px] px-2.5 text-xs font-bold text-[#64D2FF] hover:text-white cursor-pointer"
                >
                  + Agregar función
                </button>
              </div>
              <div className="flex flex-wrap gap-5 text-xs pt-1">
                <label className="flex min-h-[44px] items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={plan.enabled} onChange={e => updatePlan(plan.id, { enabled: e.target.checked })} className="w-5 h-5" />
                  Visible en la landing
                </label>
                <label className="flex min-h-[44px] items-center gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={plan.highlighted} onChange={e => updatePlan(plan.id, { highlighted: e.target.checked })} className="w-5 h-5" />
                  Plan destacado
                </label>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="ios-liquid-glass rounded-[28px] p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="ios-app-icon w-9 h-9 shrink-0">
            <Contact className="h-4 w-4 text-white" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white font-display">Datos de contacto</h2>
            <p className="text-xs text-slate-400">Solo se mostrarán los campos que tengan contenido.</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {([['email','Correo electrónico'],['phone','Teléfono'],['whatsapp','WhatsApp'],['address','Dirección'],['city','Ciudad / País'],['schedule','Horario de atención']] as const).map(([key,label]) => (
            <label key={key} className="text-xs text-slate-300 font-medium">
              {label}
              <input
                value={config.contact[key]}
                onChange={e => setConfig(prev => ({ ...prev, contact: { ...prev.contact, [key]: e.target.value } }))}
                className="mt-1.5 min-h-[44px] w-full rounded-2xl border border-white/14 bg-[#060E20]/85 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#0A84FF]"
              />
            </label>
          ))}
        </div>
      </section>
    </div>
  );
};

import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  LayoutGrid,
  Activity,
  MapPin,
  CheckCircle2,
  LogIn
} from 'lucide-react';
import { ViewMode, AuthUser } from '../types';
import { useAppleTheme } from '../utils/appleTheme';

interface ModuleSelectPageProps {
  onBack: () => void;
  onSelectModule: (view: ViewMode, moduleTitle: string, defaultUser?: AuthUser) => void;
  onOpenLogin?: () => void;
}

interface ModuleDefinition {
  id: string;
  title: string;
  targetView: ViewMode;
  subtitle: string;
  icon: any;
  iconColor: string;
  cardBg: string;
  borderColor: string;
  glowColor: string;
  features: string[];
  buttonText: string;
  defaultUser: AuthUser;
}

const MODULES_LIST: ModuleDefinition[] = [
  {
    id: 'modulo_admin',
    title: 'Gestión Administrativa',
    targetView: 'modulo_admin',
    subtitle: 'Nómina, Presupuesto CNE, Auditoría, Roles y Seguridad',
    icon: LayoutGrid,
    iconColor: 'text-white',
    cardBg: 'from-[#0A84FF]/14 via-[#0B1730]/80 to-[#060D1E]/90',
    borderColor: 'border-[#0A84FF]/35 hover:border-[#0A84FF]',
    glowColor: 'shadow-[#0A84FF]/15 hover:shadow-[#0A84FF]/35',
    features: [
      'Gestión de Roles y privilegios de acceso RBAC',
      'Estructura piramidal de Líderes y CRM de votantes',
      'Presupuesto CNE, control de gastos, ingresos y topes',
      'Gestión Directiva de Campaña, Testigos y Jurados'
    ],
    buttonText: 'Iniciar Sesión - Gestión Administrativa',
    defaultUser: {
      id: 'USR-1001',
      name: 'Dra. María Paula Restrepo',
      email: 'admin.general@campanaganadora.co',
      cedula: '1085294312',
      role: 'superadmin',
      roleName: 'Superadministradora / Candidata',
      moduleName: 'Gestión Administrativa',
      clientId: 'CLI-2026-COL',
      clientName: 'Campaña María Paula Restrepo 2026'
    }
  },
  {
    id: 'gestion_estrategica',
    title: 'Gestión Estratégica',
    targetView: 'gestion_estrategica',
    subtitle: 'Diagnóstico 360° AI, Programa de Gobierno, DOFA, Narrativa y Discursos',
    icon: Activity,
    iconColor: 'text-white',
    cardBg: 'from-[#0A84FF]/14 via-[#0B1730]/80 to-[#060D1E]/90',
    borderColor: 'border-[#0A84FF]/35 hover:border-[#0A84FF]',
    glowColor: 'shadow-[#0A84FF]/15 hover:shadow-[#0A84FF]/35',
    features: [
      'Diagnóstico 360° AI y Diagnóstico Territorial',
      'Programa de Gobierno, Propuestas y Plan de Acción',
      'Matriz DOFA / SWOT AI y Perfil del Candidato',
      'Narrativa, Discurso, Comunicación y Análisis de Datos AI'
    ],
    buttonText: 'Iniciar Sesión - Gestión Estratégica',
    defaultUser: {
      id: 'USR-1003',
      name: 'Ing. Carlos Alberto Mendoza',
      email: 'director.estrategico@campanaganadora.co',
      cedula: '1020784920',
      role: 'candidato',
      roleName: 'Director Político & Estratégico',
      moduleName: 'Gestión Estratégica',
      clientId: 'CLI-2026-COL',
      clientName: 'Campaña María Paula Restrepo 2026'
    }
  },
  {
    id: 'gestion_territorial',
    title: 'Gestión Territorial',
    targetView: 'gestion_territorial',
    subtitle: 'Registro de Votantes, Mapa de Calor, Testigos en Campo, Encuestas y Jurados',
    icon: MapPin,
    iconColor: 'text-white',
    cardBg: 'from-[#0A84FF]/14 via-[#0B1730]/80 to-[#060D1E]/90',
    borderColor: 'border-[#0A84FF]/35 hover:border-[#0A84FF]',
    glowColor: 'shadow-[#0A84FF]/15 hover:shadow-[#0A84FF]/35',
    features: [
      'Registro y empadronamiento de votantes por comuna',
      'Gestión Territorial y mapa de votos & sectores',
      'Testigos en Campo para reportes del Día E y E-14',
      'Módulo de Encuestas y Control de Jurados en Mesa'
    ],
    buttonText: 'Iniciar Sesión - Gestión Territorial',
    defaultUser: {
      id: 'USR-1002',
      name: 'Carlos Gómez',
      email: 'territorial@campana.ai',
      cedula: '1144028392',
      role: 'coordinador_zona',
      roleName: 'Coordinador Territorial / Logística',
      moduleName: 'Gestión Territorial',
      clientId: 'CLI-2026-COL',
      clientName: 'Campaña María Paula Restrepo 2026'
    }
  }
];

export function ModuleSelectPage({ onBack, onSelectModule, onOpenLogin }: ModuleSelectPageProps) {
  const { theme: appleTheme } = useAppleTheme();
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const spotlightFrameRef = React.useRef<number>(0);

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const clientX = e.clientX;
    const clientY = e.clientY;
    if (spotlightFrameRef.current) return;
    spotlightFrameRef.current = window.requestAnimationFrame(() => {
      spotlightFrameRef.current = 0;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${clientX - rect.left}px`);
      target.style.setProperty('--my', `${clientY - rect.top}px`);
    });
  };

  const handleCardClick = (mod: ModuleDefinition) => {
    onSelectModule(mod.targetView, mod.title, mod.defaultUser);
  };

  return (
    <div className="min-h-screen w-full bg-[#040812] flex flex-col items-center justify-start sm:justify-center px-4 sm:px-6 lg:px-8 py-6 sm:py-10 md:py-14 relative overflow-x-hidden text-slate-100">
      {/* Background ambient lighting (Single Commercial Apple Sapphire Blue) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-[34rem] h-[34rem] rounded-full opacity-75" style={{ background: 'radial-gradient(circle, rgba(10,132,255,0.18) 0%, transparent 68%)' }} />
        <div className="absolute top-1/2 -right-32 w-[36rem] h-[36rem] rounded-full opacity-65" style={{ background: 'radial-gradient(circle, rgba(94,92,230,0.16) 0%, transparent 68%)' }} />
        <div className="absolute -bottom-32 left-1/3 w-[32rem] h-[32rem] rounded-full opacity-65" style={{ background: 'radial-gradient(circle, rgba(100,210,255,0.14) 0%, transparent 68%)' }} />
      </div>

      {/* Top Navigation Action Bar */}
      <div className="relative z-20 w-full max-w-7xl flex items-center justify-start gap-3 mb-6 sm:mb-8">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onBack();
          }}
          aria-label="Volver al Portal"
          className="flex items-center gap-2 px-4 py-2 sm:py-2.5 rounded-full border transition-all text-xs sm:text-sm font-semibold cursor-pointer min-h-[44px] shrink-0 backdrop-blur-xl bg-white/8 hover:bg-white/14 active:bg-white/20 border-white/15 text-slate-200 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Portal</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 w-full max-w-7xl flex flex-col items-center gap-6 sm:gap-8">
        {/* Header Section */}
        <div className="text-center flex flex-col items-center gap-3">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black leading-tight tracking-tight text-white">
            Seleccione el <span className="text-apple-gradient">Módulo de Operación</span>
          </h1>
          <p className="text-xs sm:text-sm md:text-base max-w-2xl mx-auto leading-relaxed text-slate-400">
            Haga clic en cualquiera de los módulos a continuación para acceder a las herramientas y funciones de su campaña.
          </p>
        </div>

        {/* 3 Great Modules Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
          {MODULES_LIST.map((mod) => {
            const Icon = mod.icon;
            const isHovered = hoveredCardId === mod.id;

            return (
              <div
                key={mod.id}
                onMouseEnter={() => setHoveredCardId(mod.id)}
                onMouseLeave={() => setHoveredCardId(null)}
                onMouseMove={handleCardMouseMove}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleCardClick(mod);
                }}
                className={`
                  relative rounded-[28px] p-6 sm:p-7 md:p-8 flex flex-col justify-between
                  transition-[transform,opacity,border-color,box-shadow] duration-200 group cursor-pointer overflow-hidden ios-liquid-glass
                  ${
                    isHovered
                      ? '-translate-y-1.5 scale-[1.01] z-20 border border-[#64D2FF]/60 shadow-[0_18px_46px_-12px_rgba(10,132,255,0.42)]'
                      : hoveredCardId
                      ? 'opacity-75 scale-[0.99]'
                      : 'hover:-translate-y-1'
                  }
                `}
              >
                {/* Dynamic Cursor Spotlight Effect (CSS var rAF, zero React re-renders or blur filter) */}
                {isHovered && (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-90 transition-opacity duration-150"
                    style={{
                      background: 'radial-gradient(320px circle at var(--mx, 50%) var(--my, 50%), rgba(10,132,255,0.22) 0%, rgba(94,92,230,0.12) 45%, transparent 72%)'
                    }}
                  />
                )}

                {/* Card Top & Body Content */}
                <div className="relative z-10">
                  {/* Icon & Title */}
                  <div className="flex items-center gap-3.5 mb-2">
                    <div className="ios-app-icon w-12 h-12 shrink-0">
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold transition-colors leading-tight text-white">
                      {mod.title}
                    </h2>
                  </div>

                  {/* Subtitle */}
                  <p className="text-xs sm:text-sm mt-2 leading-relaxed font-medium text-slate-300">
                    {mod.subtitle}
                  </p>

                  {/* Feature Bullet Points */}
                  <div className="space-y-3 mb-6 mt-6">
                    <span className="text-[11px] font-bold uppercase tracking-wider block mb-2.5 text-slate-400">
                      FUNCIONALIDADES PRINCIPALES:
                    </span>
                    {mod.features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs font-medium text-slate-200">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#0A84FF]" />
                        <span className="leading-snug">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Action Button */}
                <div className="relative z-10 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleCardClick(mod);
                    }}
                    style={{ background: appleTheme.buttonGradient }}
                    className="w-full min-h-[44px] py-3 sm:py-3.5 px-4 rounded-full font-black text-xs tracking-wide shadow-xl flex items-center justify-between transition-all cursor-pointer text-white hover:brightness-110 border border-white/25"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <LogIn className="w-4 h-4 shrink-0 text-white" />
                      <span className="truncate text-left">{mod.buttonText}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-1 text-white" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

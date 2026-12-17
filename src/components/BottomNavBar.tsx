import React, { memo, useMemo } from 'react';
import { motion, LayoutGroup } from 'motion/react';
import { Sparkles, MapPin, Building2, Menu } from 'lucide-react';
import { ViewMode } from '../types';
import { IOS_SPRING } from '../utils/appleMotion';

interface BottomNavBarProps {
  currentView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  onOpenSidebar: () => void;
  userRole?: string;
}

type DockId = 'estrategia' | 'territorio' | 'admin';

const DOCK_ITEMS: Array<{
  id: DockId;
  view: ViewMode;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  {
    id: 'estrategia',
    view: 'gestion_estrategica',
    label: 'Estrategia',
    icon: Sparkles,
  },
  {
    id: 'territorio',
    view: 'gestion_territorial',
    label: 'Territorio',
    icon: MapPin,
  },
  {
    id: 'admin',
    view: 'modulo_admin',
    label: 'Admin',
    icon: Building2,
  },
];

const resolveActiveDockId = (view: ViewMode): DockId | null => {
  if (view === 'gestion_estrategica') return 'estrategia';
  if (['gestion_territorial', 'testigo_campo', 'encuestas', 'jurado_campo'].includes(view)) {
    return 'territorio';
  }
  if (['modulo_admin', 'presupuesto', 'configuracion', 'primera_interfaz', 'pruebas_electorales'].includes(view)) {
    return 'admin';
  }
  return null;
};

export const BottomNavBar: React.FC<BottomNavBarProps> = memo(({
  currentView,
  onSelectView,
  onOpenSidebar,
}) => {
  const activeDockId = useMemo(() => resolveActiveDockId(currentView), [currentView]);

  const handleMenuPress = () => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      window.dispatchEvent(new CustomEvent('toggle-desktop-sidebar'));
      return;
    }
    onOpenSidebar();
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[460px] lg:absolute lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 lg:bottom-4 lg:w-[460px] z-40"
      style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="Navegación rápida de módulos"
        className="pointer-events-auto relative w-full rounded-full bg-[#071022]/84 border border-white/15 backdrop-blur-2xl backdrop-saturate-[190%] shadow-[0_20px_48px_-12px_rgba(0,0,0,0.75),0_0_26px_-10px_rgba(10,132,255,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] px-2 py-1.5 overflow-hidden"
      >
        {/* Reflejo especular superior discreto Liquid Glass */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        <LayoutGroup id="ios-liquid-bottom-dock">
          <div className="relative z-10 grid grid-cols-4 items-center gap-1">
            {DOCK_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeDockId === item.id;

              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  transition={IOS_SPRING.interactive}
                  onClick={() => {
                    onSelectView(item.view);
                    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className="group relative flex flex-col items-center justify-center min-h-[50px] min-w-[44px] w-full py-1.5 px-2 rounded-full cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#64D2FF]"
                >
                  {/* Cápsula activa deslizante con física spring iOS */}
                  {isActive && (
                    <motion.div
                      layoutId="ios-dock-active-pill"
                      transition={IOS_SPRING.pill}
                      className="absolute inset-0 rounded-full bg-gradient-to-b from-[#123A74]/90 to-[#0A2552]/95 border border-[#0A84FF]/55 shadow-[0_6px_20px_-4px_rgba(10,132,255,0.48),inset_0_1px_0_rgba(100,210,255,0.32)] pointer-events-none"
                    />
                  )}

                  <div className="relative z-10 flex flex-col items-center justify-center">
                    <div className="relative flex items-center justify-center">
                      <Icon
                        strokeWidth={isActive ? 2.1 : 1.75}
                        className={`w-[21px] h-[21px] transition-[color,transform,filter] duration-200 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] ${
                          isActive
                            ? 'text-[#64D2FF] scale-105 drop-shadow-[0_0_8px_rgba(100,210,255,0.5)]'
                            : 'text-slate-400/90 group-hover:text-slate-200'
                        }`}
                      />
                      {isActive && (
                        <motion.span
                          layoutId="ios-dock-active-dot"
                          transition={IOS_SPRING.pill}
                          className="absolute -top-0.5 -right-2 w-2 h-2 rounded-full bg-[#64D2FF] shadow-[0_0_10px_2px_rgba(100,210,255,0.85)] pointer-events-none"
                        />
                      )}
                    </div>
                    <span
                      className={`text-[11px] mt-0.5 tracking-tight leading-tight transition-colors duration-200 truncate max-w-full ${
                        isActive
                          ? 'text-[#64D2FF] font-semibold'
                          : 'text-slate-400/90 font-medium group-hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                </motion.button>
              );
            })}

            {/* 4ta opción: Menú */}
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={IOS_SPRING.interactive}
              onClick={handleMenuPress}
              aria-label="Abrir menú completo de navegación"
              className="group relative flex flex-col items-center justify-center min-h-[50px] min-w-[44px] w-full py-1.5 px-2 rounded-full text-slate-300 hover:text-white cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#64D2FF]"
            >
              <div className="ios-app-icon ios-icon-prism w-7 h-7 rounded-[9px] text-white shadow-[0_6px_16px_-4px_rgba(10,132,255,0.55),inset_0_1px_0_rgba(255,255,255,0.38)] group-hover:scale-105 transition-transform duration-200 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)]">
                <Menu className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <span className="text-[11px] mt-0.5 tracking-tight leading-tight font-medium text-slate-300 group-hover:text-white transition-colors duration-200">
                Menú
              </span>
            </motion.button>
          </div>
        </LayoutGroup>
      </nav>
    </div>
  );
});

BottomNavBar.displayName = 'BottomNavBar';

export default BottomNavBar;

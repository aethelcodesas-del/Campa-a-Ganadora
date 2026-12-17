import React from 'react';
import { ViewMode } from '../types';
import { 
  Sparkles, 
  MapPin, 
  Building2, 
  Menu
} from 'lucide-react';

interface BottomNavBarProps {
  currentView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  onOpenSidebar: () => void;
  userRole?: string;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  currentView,
  onSelectView,
  onOpenSidebar,
  userRole
}) => {
  const isGlobalAdmin = userRole === 'GLOBAL_ADMIN' || userRole === 'superadmin';

  const navItems = [
    {
      id: 'gestion_estrategica' as ViewMode,
      label: 'Estrategia',
      icon: Sparkles,
      activeColor: 'text-[#64D2FF]',
      activeBg: 'bg-[#0A84FF]/18 border border-[#0A84FF]/35',
      dotColor: 'bg-[#64D2FF]',
    },
    {
      id: 'gestion_territorial' as ViewMode,
      label: 'Territorio',
      icon: MapPin,
      activeColor: 'text-[#64D2FF]',
      activeBg: 'bg-[#0A84FF]/18 border border-[#0A84FF]/35',
      dotColor: 'bg-[#64D2FF]',
    },
    {
      id: 'modulo_admin' as ViewMode,
      label: 'Admin',
      icon: Building2,
      activeColor: 'text-[#64D2FF]',
      activeBg: 'bg-[#0A84FF]/18 border border-[#0A84FF]/35',
      dotColor: 'bg-[#64D2FF]',
    },
  ];

  return (
    <nav 
      aria-label="Navegación móvil"
      className="ios-bottom-dock lg:hidden fixed left-3 right-3 z-40 rounded-[26px] bg-[#0B1020]/82 border border-white/15 backdrop-blur-2xl backdrop-saturate-[185%] shadow-[0_16px_42px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.18)] transition-all duration-300 px-1.5 py-1.5"
      style={{ bottom: 'max(0.625rem, env(safe-area-inset-bottom))' }}
    >
      <div className="grid grid-cols-4 items-center justify-around gap-1 max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;

          return (
            <button
              key={item.id}
              onClick={() => {
                onSelectView(item.id);
                document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center min-h-[44px] min-w-[44px] w-full py-1.5 rounded-[20px] ios-interactive cursor-pointer ${
                isActive 
                  ? `${item.activeBg} ${item.activeColor} font-bold` 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform duration-200 [transition-timing-function:cubic-bezier(0.32,0.72,0,1)] ${isActive ? 'scale-110' : ''}`} />
                {isActive && (
                  <span className={`absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full ${item.dotColor} shadow-[0_0_8px_rgba(100,210,255,0.85)]`} />
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight leading-none truncate max-w-full px-0.5">
                {item.label}
              </span>
            </button>
          );
        })}

        {/* 4th Button: Open Full Drawer Menu */}
        <button
          onClick={onOpenSidebar}
          aria-label="Abrir menú completo de navegación"
          className="flex flex-col items-center justify-center min-h-[44px] min-w-[44px] w-full py-1.5 rounded-[20px] text-slate-400 hover:text-white active:scale-95 transition-all cursor-pointer"
        >
          <div className="ios-app-icon ios-icon-prism w-6 h-6 text-white">
            <Menu className="w-3.5 h-3.5" />
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight leading-none text-slate-300">
            Menú
          </span>
        </button>
      </div>
    </nav>
  );
};

export default BottomNavBar;

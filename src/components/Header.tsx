import React, { useState, useEffect, useRef } from 'react';
import { ViewMode, AuthUser } from '../types';
import {
  LayoutDashboard,
  Bell,
  Menu
} from 'lucide-react';
import { ColorModeToggle } from './common/ColorModeToggle';
import { useAppleTheme } from '../utils/appleTheme';

interface HeaderProps {
  currentView: ViewMode;
  onSelectView: (view: ViewMode) => void;
  unreadNotifications: number;
  onClearNotifications?: () => void;
  authUser?: AuthUser | null;
  onLogout?: () => void;
  onToggleSidebar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentView = 'modulo_admin',
  unreadNotifications,
  onClearNotifications,
  onToggleSidebar
}) => {
  const activeModuleId = (() => {
    if (currentView === 'modulo_admin') return 'gestion_administrativa';
    if (currentView === 'gestion_estrategica') return 'gestion_estrategica';
    if (['gestion_territorial', 'testigo_campo', 'encuestas', 'jurado_campo'].includes(currentView)) return 'gestion_territorial';
    if (currentView === 'global_admin') return 'global_admin';
    return 'gestion_administrativa';
  })();
  const { theme: appleTheme } = useAppleTheme();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Array<{ id: number; text: string; time: string; read: boolean }>>([]);

  const popoverRef = useRef<HTMLDivElement>(null);

  // Sync new notifications when unreadCount increases in parent
  useEffect(() => {
    const unreadLocal = notifications.filter(n => !n.read).length;
    if (unreadNotifications > unreadLocal) {
      const diff = unreadNotifications - unreadLocal;
      const newNotifs = Array.from({ length: diff }).map((_, i) => ({
        id: Date.now() + i,
        text: 'Nueva alerta del Centro de Comando IA: Se procesó un comando de análisis territorial.',
        time: 'Hace un momento',
        read: false
      }));
      setNotifications(prev => [...newNotifs, ...prev]);
    } else if (unreadNotifications === 0 && unreadLocal > 0) {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  }, [unreadNotifications]);

  // Click outside listener for notification popover
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    if (onClearNotifications) {
      onClearNotifications();
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-[#030d1d]/75 border-b border-white/10 text-white px-3 sm:px-6 py-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.36),inset_0_-0.5px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl backdrop-saturate-[180%] transition-all w-full">
      <div className="w-full max-w-7xl mx-auto flex items-center justify-between gap-4">

        {/* Left Side: Panel de Control */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              aria-label="Abrir menú de navegación"
              className="lg:hidden min-h-[44px] min-w-[44px] p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 active:bg-slate-600 border border-slate-700 text-slate-300 transition-colors cursor-pointer shrink-0 flex items-center justify-center"
              title="Abrir menú"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <div className="flex items-center gap-2.5">
            <div className="ios-app-icon w-8 h-8 shrink-0">
              <LayoutDashboard className="w-4 h-4 text-white" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-extrabold text-sm sm:text-base text-slate-100 tracking-tight whitespace-nowrap">
                Panel de Control
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#0A84FF]/15 text-[#64D2FF] border border-[#0A84FF]/30">
                <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" />
                En línea
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: Appearance Toggle & Notifications */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Visual Appearance Color Mode Toggle */}
          <ColorModeToggle moduleId={activeModuleId} />

          {/* Notifications */}
          <div className="relative" ref={popoverRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              aria-label="Notificaciones"
              className="relative min-h-[44px] min-w-[44px] p-2 rounded-full border transition-colors cursor-pointer flex items-center justify-center bg-white/8 hover:bg-white/14 active:bg-white/20 border-white/15 text-slate-200 hover:text-white"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-[#0A84FF] rounded-full ring-2 ring-[#030d1d]" />
              )}
            </button>

            {showNotifications && (
              <div
                className="fixed sm:absolute right-2 sm:right-0 top-14 sm:top-auto sm:mt-2 w-[calc(100vw-1rem)] sm:w-80 max-w-[340px] rounded-[26px] p-3.5 backdrop-blur-2xl backdrop-saturate-[190%] z-50 text-left space-y-3 dropdown-animate border bg-[#0A1428]/94 border-white/15 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.14)]"
              >
                <div className="ios-sheet-grabber opacity-60" />
                <div className="flex items-center justify-between border-b border-current/10 pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider">Notificaciones</h3>
                  {unreadNotifications > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      style={{ color: appleTheme.accent }}
                      className="min-h-[44px] px-2 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Marcar leídas
                    </button>
                  )}
                </div>
                <div className="max-h-60 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No hay notificaciones pendientes</p>
                  ) : (
                    notifications.map(notif => (
                      <div 
                        key={notif.id} 
                        className={`p-2.5 rounded-lg border transition-all ${
                          notif.read 
                            ? 'bg-slate-950/40 border-slate-800 text-slate-400' 
                            : 'bg-cyan-950/30 border-cyan-500/30 text-slate-200'
                        }`}
                      >
                        <p className="text-xs font-medium leading-relaxed">{notif.text}</p>
                        <span className="text-[9px] text-slate-500 mt-1 block font-mono">{notif.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

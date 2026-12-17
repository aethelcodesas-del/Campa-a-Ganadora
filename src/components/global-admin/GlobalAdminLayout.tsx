import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, LayoutGroup, MotionConfig } from 'motion/react';
import { GlobalAdminSession, GlobalAdminTab } from '../../types/globalAdmin';
import { GlobalAdminService } from '../../services/globalAdminService';
import { GlobalAdminDashboard } from './views/GlobalAdminDashboard';
import { GlobalAdminUsers } from './views/GlobalAdminUsers';
import { GlobalAdminRoles } from './views/GlobalAdminRoles';
import { GlobalAdminCampaigns } from './views/GlobalAdminCampaigns';
import { GlobalAdminAudit } from './views/GlobalAdminAudit';
import { GlobalAdminCommercial } from './views/GlobalAdminCommercial';
import { GlobalAdminRegistraduria } from './views/GlobalAdminRegistraduria';
import { ColorModeToggle } from '../common/ColorModeToggle';
import { useModuleColorMode } from '../../utils/themeColorMode';
import { iosBackdropVariants, iosPageVariants, IOS_SPRING } from '../../utils/appleMotion';
import {
  ShieldAlert,
  LayoutDashboard,
  Users,
  ShieldCheck,
  Flag,
  FileText,
  Lock,
  LogOut,
  ArrowLeft,
  Menu,
  X,
  Clock,
  ChevronLeft,
  ChevronRight,
  BadgeDollarSign,
  Globe
} from 'lucide-react';

interface GlobalAdminLayoutProps {
  session: GlobalAdminSession;
  onLogout: () => void;
  onExitToApp?: () => void;
}

export const GlobalAdminLayout: React.FC<GlobalAdminLayoutProps> = ({
  session,
  onLogout,
  onExitToApp
}) => {
  const [activeTab, setActiveTab] = useState<GlobalAdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('global_admin_sidebar_collapsed') === 'true';
    }
    return false;
  });
  const [sessionRemaining, setSessionRemaining] = useState<string>('59:59');
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number>(() => new Date(session.expiresAt).getTime());
  const touchStartX = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  // Keep the visual session and API authorization synchronized with Supabase's
  // automatic token rotation while the administrator remains authenticated.
  useEffect(() => {
    let cancelled = false;
    const renewSession = async () => {
      try {
        const result = await GlobalAdminService.verifySession();
        if (!cancelled && result.valid && result.session) {
          setSessionExpiresAt(new Date(result.session.expiresAt).getTime());
        } else if (!cancelled) {
          onLogout();
        }
      } catch {
        if (!cancelled) onLogout();
      }
    };

    const renewTimer = window.setInterval(renewSession, 45_000);
    return () => {
      cancelled = true;
      window.clearInterval(renewTimer);
    };
  }, [onLogout]);

  // Session countdown calculation
  useEffect(() => {
    const updateCountdown = () => {
      const now = Date.now();
      const diff = Math.max(0, Math.floor((sessionExpiresAt - now) / 1000));
      const mins = Math.floor(diff / 60);
      const secs = diff % 60;
      setSessionRemaining(`${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [sessionExpiresAt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) setMobileMenuOpen(false);
    };
    if (mobileMenuOpen && window.innerWidth < 1024) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [mobileMenuOpen]);

  const toggleDesktopCollapse = () => {
    setIsDesktopCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('global_admin_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  const selectTab = (tab: GlobalAdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{
    id: GlobalAdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    iconTone: string;
  }> = [
    { id: 'dashboard', label: 'Dashboard Central', icon: LayoutDashboard, iconTone: 'ios-icon-blue' },
    { id: 'campanas', label: 'Gestión Campañas', icon: Flag, iconTone: 'ios-icon-green' },
    { id: 'usuarios', label: 'Usuarios y Accesos', icon: Users, iconTone: 'ios-icon-blue' },
    { id: 'roles', label: 'Roles y Matriz RBAC', icon: ShieldCheck, iconTone: 'ios-icon-indigo' },
    { id: 'registraduria', label: 'Censo Registraduría', icon: Globe, iconTone: 'ios-icon-blue' },
    { id: 'auditoria', label: 'Logs de Auditoría', icon: FileText, iconTone: 'ios-icon-indigo' },
    { id: 'comercial', label: 'Planes y Landing', icon: BadgeDollarSign, iconTone: 'ios-icon-green' },
  ];

  const mobileDockItems: Array<{ id: GlobalAdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Central', icon: LayoutDashboard },
    { id: 'campanas', label: 'Campañas', icon: Flag },
    { id: 'usuarios', label: 'Usuarios', icon: Users },
    { id: 'registraduria', label: 'DIVIPOLE', icon: Globe },
  ];

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <GlobalAdminDashboard onNavigateTab={selectTab} />;
      case 'campanas':
        return <GlobalAdminCampaigns />;
      case 'usuarios':
        return <GlobalAdminUsers />;
      case 'roles':
        return <GlobalAdminRoles />;
      case 'registraduria':
        return <GlobalAdminRegistraduria />;
      case 'auditoria':
        return <GlobalAdminAudit />;
      case 'comercial':
        return <GlobalAdminCommercial />;
      default:
        return <GlobalAdminDashboard onNavigateTab={selectTab} />;
    }
  };

  const { isWhiteMode } = useModuleColorMode('global_admin');

  return (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.85 }}>
      <div
        className="module-theme-root global-admin-shell relative h-[100dvh] min-h-0 w-full min-w-0 bg-[#040812] text-[#F5F5F7] flex flex-col font-sans antialiased tracking-tight selection:bg-[#0A84FF] selection:text-white overflow-hidden transition-colors duration-200"
        data-module="global_admin"
        data-color-mode={isWhiteMode ? 'white' : 'established'}
      >
        {/* Main-Page Apple Sapphire Liquid Ambient Layer */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
          <div
            className="absolute top-[-16%] left-[14%] w-[48vw] h-[48vw] rounded-full opacity-55"
            style={{ background: 'radial-gradient(circle, rgba(10,132,255,0.16) 0%, rgba(100,210,255,0.06) 46%, transparent 72%)' }}
          />
          <div
            className="absolute bottom-[-12%] right-[-8%] w-[42vw] h-[42vw] rounded-full opacity-45"
            style={{ background: 'radial-gradient(circle, rgba(94,92,230,0.14) 0%, rgba(10,132,255,0.05) 44%, transparent 72%)' }}
          />
        </div>

        {/* Top Navbar (Apple iOS Liquid Glass Header matching Main Page) */}
        <header
          className="sticky top-0 z-40 shrink-0 backdrop-blur-2xl backdrop-saturate-[190%] bg-[#060C1A]/82 border-b border-white/12 shadow-[0_10px_34px_rgba(0,0,0,0.42),inset_0_-0.5px_0_rgba(255,255,255,0.12)] px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 min-w-0"
          style={{ paddingTop: 'max(0.625rem, env(safe-area-inset-top))' }}
        >
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
              className="lg:hidden min-h-[44px] min-w-[44px] p-2 rounded-2xl ios-liquid-pill text-slate-200 hover:text-white transition-all cursor-pointer flex items-center justify-center shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Logo & Apple Squircle Badge */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="ios-app-icon w-9 h-9 sm:w-10 sm:h-10 shrink-0">
                <ShieldAlert className="w-4.5 h-4.5 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-black text-sm sm:text-base tracking-tight text-white truncate">
                    Global <span className="text-apple-gradient">Admin</span>
                  </span>
                  <span className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0A84FF]/15 text-[#64D2FF] border border-[#0A84FF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] shrink-0">
                    Master Proxy
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-400 block -mt-0.5 truncate">
                  Terminal Privado Cifrado
                </span>
              </div>
            </div>
          </div>

          {/* Right Session & Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <ColorModeToggle moduleId="global_admin" />

            {/* Session Timer Pill */}
            <div className="hidden md:flex items-center gap-2 ios-liquid-pill rounded-full px-3 sm:px-3.5 py-2 text-xs min-h-[44px]">
              <Clock className="w-3.5 h-3.5 text-[#64D2FF]" />
              <span className="hidden xl:inline text-slate-400 font-medium">Expira en</span>
              <span className="text-[#64D2FF] font-bold tabular-nums">{sessionRemaining}</span>
            </div>

            {/* User badge */}
            <div className="hidden xl:flex items-center gap-2 ios-liquid-pill rounded-full px-3.5 py-2 text-xs min-h-[44px]">
              <span className="w-2 h-2 rounded-full bg-[#30D158] shadow-[0_0_8px_rgba(48,209,88,0.75)]" />
              <span className="text-slate-100 font-semibold truncate max-w-[150px]">
                {session.user.name}
              </span>
            </div>

            {/* Return to App Button */}
            {onExitToApp && (
              <button
                type="button"
                onClick={onExitToApp}
                title="Volver a la interfaz principal"
                aria-label="Salir al Sistema"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 px-3 lg:px-4 py-2 rounded-full ios-liquid-pill text-slate-200 hover:text-white text-xs font-semibold transition-all cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden lg:inline whitespace-nowrap">Salir al Sistema</span>
                <span className="hidden sm:inline lg:hidden whitespace-nowrap">Salir</span>
              </button>
            )}

            {/* Emergency Quick Lock Button */}
            <button
              type="button"
              onClick={onLogout}
              title="Bloquear terminal y cerrar sesión inmediatamente"
              aria-label="Bloquear Terminal"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center gap-1.5 px-3 lg:px-4 py-2 rounded-full bg-[#FF453A]/16 hover:bg-[#FF453A]/26 text-[#FF6961] hover:text-white text-xs font-bold border border-[#FF453A]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden lg:inline whitespace-nowrap">Bloquear Terminal</span>
              <span className="hidden sm:inline lg:hidden whitespace-nowrap">Bloquear</span>
            </button>
          </div>
        </header>

        {/* Main Layout Container */}
        <div className="relative z-10 flex-1 flex min-h-0 overflow-hidden">
          {/* Desktop Sidebar (Apple Frosted Glass + Sliding Spring Pill matching Main Sidebar) */}
          <aside
            className={`hidden lg:flex flex-col ${
              isDesktopCollapsed ? 'w-[84px]' : 'w-68'
            } bg-[#060E20]/78 backdrop-blur-2xl backdrop-saturate-[185%] border-r border-white/10 p-3.5 shrink-0 font-sans text-xs overflow-y-auto custom-scrollbar transition-[width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] select-none`}
          >
            <div className={`mb-3 flex items-center gap-2 ${isDesktopCollapsed ? 'justify-center' : 'justify-between px-2'}`}>
              {!isDesktopCollapsed && (
                <span className="min-w-0 truncate text-[11px] font-bold font-display text-slate-400 tracking-wide">
                  Núcleo de Administración
                </span>
              )}
              <button
                type="button"
                onClick={toggleDesktopCollapse}
                aria-label={isDesktopCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
                title={isDesktopCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
                className="shrink-0 w-11 h-11 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/6 hover:bg-white/12 border border-white/10 text-slate-300 hover:text-white cursor-pointer transition-all"
              >
                {isDesktopCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            </div>

            <LayoutGroup id="global-admin-nav">
              <nav className="space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      title={item.label}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        selectTab(item.id);
                      }}
                      className={`group relative w-full flex items-center ${
                        isDesktopCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3'
                      } min-h-[44px] py-2 rounded-2xl text-left font-semibold transition-all cursor-pointer select-none ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-300 hover:text-white hover:bg-white/6'
                      }`}
                    >
                      {isActive && (
                        <motion.div
                          layoutId="activeGlobalAdminPill"
                          transition={IOS_SPRING.pill}
                          className="absolute inset-0 rounded-2xl bg-apple-gradient shadow-[0_8px_22px_-4px_var(--apple-glow)] border border-white/25 z-0 pointer-events-none"
                        />
                      )}
                      <div className={`relative z-10 flex items-center ${isDesktopCollapsed ? 'justify-center' : 'gap-2.5'} w-full min-w-0`}>
                        <div className={`ios-app-icon ${item.iconTone} w-7 h-7 shrink-0 ${isActive ? 'ring-1 ring-white/40 scale-105' : 'opacity-90 group-hover:opacity-100'}`}>
                          <Icon className="w-3.5 h-3.5 text-white" />
                        </div>
                        {!isDesktopCollapsed && (
                          <span className={`text-xs truncate ${isActive ? 'font-bold text-white' : 'font-medium'}`}>
                            {item.label}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </nav>
            </LayoutGroup>

            {!isDesktopCollapsed && (
              <div className="mt-auto pt-4">
                <div className="ios-liquid-glass rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold font-display text-slate-300">Estado del Sistema</span>
                    <span className="text-[10px] font-bold text-[#30D158] flex items-center gap-1.5 bg-[#30D158]/14 px-2.5 py-0.5 rounded-full border border-[#30D158]/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#30D158]" /> 100% OK
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Protección contra intrusiones activa y trazabilidad firmada SHA-256.
                  </p>
                </div>
              </div>
            )}
          </aside>

          {/* Content View Body */}
          <main ref={mainRef} className="app-main min-w-0 flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6 lg:p-8 pb-28 sm:pb-32 lg:pb-8 custom-scrollbar">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                variants={iosPageVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="w-full min-w-0 max-w-7xl mx-auto"
              >
                {renderActiveView()}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Mobile & Tablet Liquid Glass Drawer (outside z-10 wrapper so z-[60] clears header & dock) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-[60] lg:hidden flex">
              <motion.div
                variants={iosBackdropVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="fixed inset-0 bg-[#020617]/78 backdrop-blur-md"
                onClick={() => setMobileMenuOpen(false)}
              />
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={IOS_SPRING.sheet}
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchStartX.current !== null && touchStartX.current - e.changedTouches[0].clientX > 45) {
                    setMobileMenuOpen(false);
                  }
                  touchStartX.current = null;
                }}
                className="relative w-[290px] max-w-[88vw] bg-[#060E20]/96 backdrop-blur-2xl backdrop-saturate-[190%] border-r border-white/14 p-4 font-sans text-xs flex flex-col z-10 overflow-y-auto h-[100dvh]"
                style={{
                  paddingTop: 'max(1rem, env(safe-area-inset-top))',
                  paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))'
                }}
              >
                <div className="flex items-center justify-between pb-3.5 mb-3.5 border-b border-white/10">
                  <div className="flex items-center gap-2.5">
                    <div className="ios-app-icon w-8 h-8">
                      <ShieldAlert className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold font-display text-white text-sm">Global Admin</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Cerrar menú"
                    className="min-h-[44px] min-w-[44px] rounded-2xl ios-liquid-pill text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <nav className="space-y-1.5 pb-4">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        type="button"
                        key={item.id}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          selectTab(item.id);
                        }}
                        className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-2xl text-left font-semibold transition-all cursor-pointer select-none ${
                          isActive
                            ? 'bg-apple-gradient text-white shadow-[0_8px_22px_-4px_var(--apple-glow)] border border-white/25'
                            : 'text-slate-300 hover:text-white hover:bg-white/6'
                        }`}
                      >
                        <div className={`ios-app-icon ${item.iconTone} w-7 h-7 shrink-0`}>
                          <Icon className="w-3.5 h-3.5 text-white" />
                        </div>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </nav>

                <div className="mt-auto pt-4 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full min-h-[44px] flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#FF453A]/16 text-[#FF6961] border border-[#FF453A]/35 font-bold cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Bloquear y Salir</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Mobile & Tablet Floating Apple Liquid Glass Capsule Dock (matching BottomNavBar) */}
        <div
          className="ios-bottom-dock lg:hidden pointer-events-none fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[460px] z-40"
          style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        >
          <nav
            aria-label="Navegación rápida Global Admin"
            className="pointer-events-auto relative w-full rounded-full bg-[#071022]/84 border border-white/15 backdrop-blur-2xl backdrop-saturate-[190%] shadow-[0_20px_48px_-12px_rgba(0,0,0,0.75),0_0_26px_-10px_rgba(10,132,255,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] px-2 py-1.5 overflow-hidden"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
            />
            <LayoutGroup id="global-admin-dock">
              <div className="relative z-10 grid grid-cols-5 items-center gap-1">
                {mobileDockItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <motion.button
                      type="button"
                      key={item.id}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.94 }}
                      transition={IOS_SPRING.interactive}
                      onClick={() => selectTab(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className="group relative flex flex-col items-center justify-center min-h-[48px] min-w-0 w-full py-1.5 px-1 rounded-full cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#64D2FF]"
                    >
                      {isActive && (
                        <motion.div
                          layoutId="global-admin-dock-active-pill"
                          transition={IOS_SPRING.pill}
                          className="absolute inset-0 rounded-full bg-gradient-to-b from-[#123A74]/90 to-[#0A2552]/95 border border-[#0A84FF]/55 shadow-[0_6px_20px_-4px_rgba(10,132,255,0.48),inset_0_1px_0_rgba(100,210,255,0.32)] pointer-events-none"
                        />
                      )}
                      <div className="relative z-10 flex flex-col items-center justify-center">
                        <div className="relative flex items-center justify-center">
                          <Icon
                            className={`w-[19px] h-[19px] transition-[color,transform,filter] duration-200 ${
                              isActive
                                ? 'text-[#64D2FF] scale-105 drop-shadow-[0_0_8px_rgba(100,210,255,0.5)]'
                                : 'text-slate-400/90 group-hover:text-slate-200'
                            }`}
                          />
                          {isActive && (
                            <span className="absolute -top-0.5 -right-2 w-1.5 h-1.5 rounded-full bg-[#64D2FF] shadow-[0_0_8px_2px_rgba(100,210,255,0.85)] pointer-events-none" />
                          )}
                        </div>
                        <span className={`text-[10px] mt-0.5 leading-tight truncate max-w-full ${isActive ? 'text-[#64D2FF] font-semibold' : 'text-slate-400/90 font-medium'}`}>
                          {item.label}
                        </span>
                      </div>
                    </motion.button>
                  );
                })}
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.94 }}
                  transition={IOS_SPRING.interactive}
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Abrir menú completo"
                  className="group relative flex flex-col items-center justify-center min-h-[48px] min-w-0 w-full py-1.5 px-1 rounded-full text-slate-300 hover:text-white cursor-pointer select-none"
                >
                  <div className="ios-app-icon ios-icon-prism w-6 h-6 text-white">
                    <Menu className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[10px] mt-0.5 leading-tight font-medium">Menú</span>
                </motion.button>
              </div>
            </LayoutGroup>
          </nav>
        </div>
      </div>
    </MotionConfig>
  );
};

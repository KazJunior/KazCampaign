import React, { useState, useRef, useEffect } from 'react';
import type { AuthUser } from '../../utils/api';
import {
  Menu,
  Coins,
  Sparkles,
  User as UserIcon,
  Settings,
  ChevronDown,
  LogOut,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

interface HubHeaderProps {
  gold: number;
  latestVersion: string;
  authUser?: AuthUser | null;
  onOpenMobileMenu: () => void;
  onOpenChangelog?: () => void;
  onOpenSettings?: () => void;
  onResetProgress: () => void;
  onLogout?: () => void;
}

export const HubHeader: React.FC<HubHeaderProps> = ({
  gold,
  latestVersion,
  authUser,
  onOpenMobileMenu,
  onOpenChangelog,
  onOpenSettings,
  onResetProgress,
  onLogout,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  const handleReset = () => {
    setMenuOpen(false);
    if (
      confirm(
        'Deseja reiniciar todo o progresso salvo no navegador? (Isso resetará o ouro, classes e histórico)'
      )
    ) {
      onResetProgress();
    }
  };

  const handleLogoutClick = () => {
    setMenuOpen(false);
    if (onLogout) onLogout();
  };

  const isOffline = !authUser || authUser.id === 0;
  const displayUsername = authUser?.username || 'Convidado';

  return (
    <header className="sticky top-0 z-30 h-16 bg-[#0D1018]/85 backdrop-blur-md border-b border-white/[0.07] px-3 sm:px-6 flex items-center justify-between gap-3">
      {/* Left: Mobile Trigger + Title */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[#D7DCE8] transition-colors cursor-pointer shrink-0"
          aria-label="Abrir menu de navegação"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-base sm:text-xl font-black tracking-tight text-white truncate">
              Centro de Expedição
            </h1>
            <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] bg-white/[0.04] text-[#9EA8BE] border border-white/[0.08]">
              RPG Tático • Campanha 50 Fases
            </span>
          </div>
          <p className="md:hidden text-[10px] font-semibold uppercase tracking-[0.1em] text-[#8E98B0] truncate">
            RPG Tático • Campanha 50 Fases
          </p>
        </div>
      </div>

      {/* Right: Aligned Status Cluster */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* 1. Gold Pill */}
        <div
          className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-[#D4AD65]/[0.09] border border-[#D4AD65]/30 text-[#F3F4F8] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          title="Ouro acumulado permanentemente"
        >
          <Coins size={15} className="text-[#F0B44D] shrink-0" />
          <span className="text-xs sm:text-sm font-black tracking-tight text-white tabular-nums">
            {gold.toLocaleString('pt-BR')}
          </span>
          <span className="hidden xl:inline text-[10px] font-bold uppercase tracking-wider text-[#D4AD65]/90">
            Ouro
          </span>
        </div>

        {/* 2. Single Updates / Changelog Button */}
        {onOpenChangelog && (
          <button
            id="open-changelog"
            type="button"
            onClick={onOpenChangelog}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-[#D4AD65]/40 text-[#D7DCE8] hover:text-white text-xs font-semibold transition-all duration-200 cursor-pointer"
            title="Abrir Log de Atualizações completo"
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <Sparkles size={13} className="hidden sm:block text-[#D4AD65] shrink-0" />
            <span className="hidden sm:inline">Novidades</span>
            <span className="text-[10px] font-extrabold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 rounded-md">
              {latestVersion}
            </span>
          </button>
        )}

        {/* 3. Player Profile + Settings Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className={`flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all duration-200 cursor-pointer ${
              menuOpen
                ? 'bg-white/[0.09] border-[#D4AD65]/45 text-white'
                : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08] text-[#E2E6F0]'
            }`}
            title="Perfil do jogador, configurações e conta"
          >
            <div className="w-6 h-6 rounded-lg bg-[#4C8DFF]/15 border border-[#4C8DFF]/30 flex items-center justify-center text-[#77A8FF] shrink-0">
              <UserIcon size={13} />
            </div>
            <span className="hidden sm:inline max-w-[110px] truncate font-bold">
              {displayUsername}
            </span>
            {isOffline && (
              <span className="hidden md:inline-flex text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-400/10 text-sky-300 border border-sky-400/25">
                Offline
              </span>
            )}
            <ChevronDown
              size={14}
              className={`text-[#8E98B0] transition-transform duration-200 ${menuOpen ? 'rotate-180 text-[#D4AD65]' : ''}`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#141824] border border-white/[0.10] shadow-2xl shadow-black/60 overflow-hidden z-50"
            >
              {/* Account Header */}
              <div className="px-4 py-3 border-b border-white/[0.07] bg-white/[0.02]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-white truncate">{displayUsername}</span>
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                      isOffline
                        ? 'bg-sky-400/10 text-sky-300 border-sky-400/25'
                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                    }`}
                  >
                    {isOffline ? 'Offline' : 'Online'}
                  </span>
                </div>
                <p className="text-[11px] text-[#8E98B0] mt-0.5">
                  {isOffline
                    ? 'Progresso salvo localmente no navegador'
                    : 'Progresso sincronizado na nuvem'}
                </p>
              </div>

              {/* Main Menu Actions */}
              <div className="p-1.5 space-y-0.5">
                {onOpenSettings && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSettings();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#D7DCE8] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Settings size={15} className="text-[#8E98B0]" />
                    <span>Configurações & Áudio</span>
                  </button>
                )}

                {onLogout && (
                  <button
                    id="logout"
                    type="button"
                    role="menuitem"
                    onClick={handleLogoutClick}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#D7DCE8] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <LogOut size={15} className="text-[#8E98B0]" />
                    <span>Sair</span>
                  </button>
                )}
              </div>

              {/* Danger Zone */}
              <div className="p-2 border-t border-white/[0.07] bg-rose-500/[0.04]">
                <div className="px-2 pb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-rose-400/90">
                  <ShieldAlert size={11} />
                  <span>Zona de Perigo</span>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleReset}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition-colors cursor-pointer"
                >
                  <RotateCcw size={14} className="shrink-0" />
                  <span className="truncate">Reiniciar Dados Locais Completos</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};


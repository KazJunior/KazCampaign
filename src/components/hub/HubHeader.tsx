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
  rainbowCoins: number;
  latestVersion: string;
  authUser?: AuthUser | null;
  onOpenMobileMenu: () => void;
  onOpenSkinShop?: () => void;
  onOpenChangelog?: () => void;
  onOpenSettings?: () => void;
  onResetProgress: () => void;
  onLogout?: () => void;
}

export const HubHeader: React.FC<HubHeaderProps> = ({
  gold,
  rainbowCoins,
  latestVersion,
  authUser,
  onOpenMobileMenu,
  onOpenSkinShop,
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
    <header className="sticky top-0 z-30 h-16 bg-[#0E121E]/85 backdrop-blur-md border-b border-white/[0.09] px-3 sm:px-6 flex items-center justify-between gap-3 relative">
      <div className="pointer-events-none absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-amber-400/25 via-violet-400/30 to-cyan-400/25" />
      {/* Left: Mobile Trigger + Title */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl bg-white/[0.05] hover:bg-amber-500/15 border border-white/[0.10] hover:border-amber-400/40 text-[#E2E6F0] transition-colors cursor-pointer shrink-0"
          aria-label="Abrir menu de navegação"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-base sm:text-xl font-black tracking-tight bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text text-transparent truncate">
              Centro de Expedição
            </h1>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] bg-gradient-to-r from-indigo-500/15 via-violet-500/15 to-cyan-500/15 text-indigo-200 border border-indigo-400/30">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />
              RPG Tático • Campanha 50 Fases
            </span>
          </div>
          <p className="md:hidden text-[10px] font-semibold uppercase tracking-[0.1em] text-indigo-300/80 truncate">
            RPG Tático • Campanha 50 Fases
          </p>
        </div>
      </div>

      {/* Right: Aligned Status Cluster */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* 1. Gold Pill */}
        <div
          className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-orange-500/15 border border-amber-400/45 text-[#F3F4F8] shadow-[0_0_20px_rgba(245,158,11,0.16),inset_0_1px_0_rgba(255,255,255,0.12)]"
          title="Ouro acumulado permanentemente"
        >
          <Coins size={15} className="text-amber-300 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)] shrink-0" />
          <span className="text-xs sm:text-sm font-black tracking-tight text-amber-50 tabular-nums">
            {gold.toLocaleString('pt-BR')}
          </span>
          <span className="hidden xl:inline text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
            Ouro
          </span>
        </div>

        {/* 1b. Rainbow Coins Pill (opens Skin Shop on click) */}
        <button
          type="button"
          onClick={onOpenSkinShop}
          className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-gradient-to-r from-rose-500/20 via-amber-400/18 via-emerald-400/15 to-cyan-500/20 hover:from-rose-500/30 hover:to-cyan-500/30 border border-fuchsia-400/45 hover:border-fuchsia-300/70 text-white shadow-[0_0_20px_rgba(232,121,249,0.18),inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-200 cursor-pointer"
          title="Moedas Arco-Íris (+5/dia na Fase Diária e +2 por Chefe) — Clique para abrir a Loja de Skins"
        >
          <Sparkles size={14} className="text-fuchsia-300 drop-shadow-[0_0_6px_rgba(232,121,249,0.65)] shrink-0" />
          <span className="text-xs sm:text-sm font-black tracking-tight bg-gradient-to-r from-rose-200 via-amber-100 to-cyan-200 bg-clip-text text-transparent tabular-nums">
            {rainbowCoins.toLocaleString('pt-BR')}
          </span>
          <span className="hidden xl:inline text-[10px] font-extrabold uppercase tracking-wider text-fuchsia-200/90">
            Arco-Íris
          </span>
        </button>

        {/* 2. Single Updates / Changelog Button */}
        {onOpenChangelog && (
          <button
            id="open-changelog"
            type="button"
            onClick={onOpenChangelog}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500/12 via-teal-500/10 to-cyan-500/10 hover:from-emerald-500/20 hover:to-cyan-500/20 border border-emerald-400/30 hover:border-emerald-300/55 text-emerald-100 hover:text-white text-xs font-semibold transition-all duration-200 cursor-pointer shadow-[0_0_16px_rgba(16,185,129,0.10)]"
            title="Abrir Log de Atualizações completo"
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <Sparkles size={13} className="hidden sm:block text-emerald-300 shrink-0" />
            <span className="hidden sm:inline">Novidades</span>
            <span className="text-[10px] font-extrabold text-emerald-200 bg-emerald-500/25 border border-emerald-400/40 px-1.5 py-0.5 rounded-md">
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
                ? 'bg-indigo-500/15 border-indigo-400/50 text-white'
                : 'bg-white/[0.04] hover:bg-indigo-500/12 border-white/[0.09] hover:border-indigo-400/35 text-[#E2E6F0]'
            }`}
            title="Perfil do jogador, configurações e conta"
          >
            <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-sky-400/30 to-indigo-500/30 border border-sky-400/40 flex items-center justify-center text-sky-200 shrink-0">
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


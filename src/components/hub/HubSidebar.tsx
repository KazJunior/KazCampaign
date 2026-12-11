import React, { useEffect } from 'react';
import type { PetDefinition } from '../../types/game';
import {
  Compass,
  Calendar,
  Target,
  Building2,
  Package,
  Egg,
  Palette,
  Flame,
  Trophy,
  Gift,
  BookOpen,
  Sparkles,
  History,
  X,
  Swords,
  CheckCircle2,
  ChevronRight,
  Shirt,
  ShoppingBag,
} from 'lucide-react';
import { PetIcon } from '../PetIcon';

export interface HubSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activeStageNum: number;
  hasActiveAdventure: boolean;
  isDailyCompletedToday: boolean;
  adventureInventoryCount: number;
  eggCount: number;
  discoveredMonstersCount: number;
  discoveredItemsCount: number;
  adventureHistoryCount: number;
  unlockedSkinsCount: number;
  totalUnlockedClassSkinsCount: number;
  dailyShopAvailableCount?: number;
  equippedPet?: PetDefinition | null;
  onSelectExpedition: () => void;
  onOpenDailyDungeon?: () => void;
  onOpenTrainingMode?: () => void;
  onOpenBaseUpgrades?: () => void;
  onOpenEquipment?: () => void;
  onOpenPets?: () => void;
  onOpenWardrobe?: () => void;
  onOpenSkinShop?: () => void;
  onOpenClassMissions?: () => void;
  onOpenClassUnlockQuests?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenCoupons?: () => void;
  onOpenBestiary: () => void;
  onOpenItemCatalog?: () => void;
  onOpenHistory: () => void;
}

interface NavItemConfig {
  id?: string;
  label: string;
  icon: React.ReactNode;
  iconChipClass: string;
  hoverAccentClass?: string;
  onClick?: () => void;
  active?: boolean;
  badge?: React.ReactNode;
  title?: string;
  hidden?: boolean;
}

interface NavSectionConfig {
  title: string;
  dotClass: string;
  titleColorClass: string;
  items: NavItemConfig[];
}

export const HubSidebar: React.FC<HubSidebarProps> = ({
  isOpen,
  onClose,
  activeStageNum,
  hasActiveAdventure,
  isDailyCompletedToday,
  adventureInventoryCount,
  eggCount,
  discoveredMonstersCount,
  discoveredItemsCount,
  adventureHistoryCount,
  unlockedSkinsCount,
  totalUnlockedClassSkinsCount,
  dailyShopAvailableCount,
  equippedPet,
  onSelectExpedition,
  onOpenDailyDungeon,
  onOpenTrainingMode,
  onOpenBaseUpgrades,
  onOpenEquipment,
  onOpenPets,
  onOpenWardrobe,
  onOpenSkinShop,
  onOpenClassMissions,
  onOpenClassUnlockQuests,
  onOpenLeaderboard,
  onOpenCoupons,
  onOpenBestiary,
  onOpenItemCatalog,
  onOpenHistory,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const handleAction = (fn?: () => void) => {
    if (fn) fn();
    onClose();
  };

  const sections: NavSectionConfig[] = [
    {
      title: 'Jogar',
      dotClass: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]',
      titleColorClass: 'text-amber-300/85',
      items: [
        {
          label: 'Expedição',
          icon: <Compass size={15} />,
          iconChipClass: 'bg-amber-500/20 text-amber-300 border-amber-400/40 shadow-[0_0_12px_rgba(245,158,11,0.22)]',
          onClick: onSelectExpedition,
          active: true,
          badge: hasActiveAdventure ? (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/25 text-amber-200 border border-amber-400/40 tabular-nums">
              F{activeStageNum}
            </span>
          ) : undefined,
          title: 'Visão principal do Centro de Expedição',
        },
        {
          label: 'Desafio Diário',
          icon: <Calendar size={15} />,
          iconChipClass: 'bg-orange-500/18 text-orange-300 border-orange-400/30 group-hover:bg-orange-500/28',
          hoverAccentClass: 'hover:bg-orange-500/[0.08] hover:border-orange-400/25',
          onClick: onOpenDailyDungeon,
          hidden: !onOpenDailyDungeon,
          badge: isDailyCompletedToday ? (
            <span className="inline-flex items-center text-emerald-400" title="Concluído hoje">
              <CheckCircle2 size={14} />
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold bg-gradient-to-r from-amber-500/25 to-orange-500/25 text-amber-200 border border-amber-400/35">
              +20k
            </span>
          ),
          title: 'Fase diária aleatória com recompensa de +20.000 Ouro',
        },
        {
          label: 'Modo Treino',
          icon: <Target size={15} />,
          iconChipClass: 'bg-sky-500/18 text-sky-300 border-sky-400/30 group-hover:bg-sky-500/28',
          hoverAccentClass: 'hover:bg-sky-500/[0.08] hover:border-sky-400/25',
          onClick: onOpenTrainingMode,
          hidden: !onOpenTrainingMode,
          title: 'Teste todas as classes livremente no campo de treinamento',
        },
      ],
    },
    {
      title: 'Progressão & Gestão',
      dotClass: 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.75)]',
      titleColorClass: 'text-cyan-300/85',
      items: [
        {
          label: 'Base & Upgrades',
          icon: <Building2 size={15} />,
          iconChipClass: 'bg-indigo-500/18 text-indigo-300 border-indigo-400/30 group-hover:bg-indigo-500/28',
          hoverAccentClass: 'hover:bg-indigo-500/[0.08] hover:border-indigo-400/25',
          onClick: onOpenBaseUpgrades,
          hidden: !onOpenBaseUpgrades,
          title: 'Upgrades permanentes de classe, melhorias gerais e forja',
        },
        {
          label: 'Equipamentos',
          icon: <Package size={15} />,
          iconChipClass: 'bg-cyan-500/18 text-cyan-300 border-cyan-400/30 group-hover:bg-cyan-500/28',
          hoverAccentClass: 'hover:bg-cyan-500/[0.08] hover:border-cyan-400/25',
          onClick: onOpenEquipment,
          hidden: !onOpenEquipment,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-cyan-500/15 text-cyan-200 border border-cyan-400/30 tabular-nums">
              {adventureInventoryCount}
            </span>
          ),
          title: 'Ver e equipar itens nos heróis da aventura',
        },
        {
          label: 'Pets & Ninho',
          icon: <Egg size={15} />,
          iconChipClass: 'bg-emerald-500/18 text-emerald-300 border-emerald-400/30 group-hover:bg-emerald-500/28',
          hoverAccentClass: 'hover:bg-emerald-500/[0.08] hover:border-emerald-400/25',
          onClick: onOpenPets,
          hidden: !onOpenPets,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-200 border border-emerald-400/30 tabular-nums">
              {eggCount}/20
            </span>
          ),
          title: 'Santuário de Pets: choque ovos e equipe companheiros',
        },
        {
          label: 'Guarda-Roupa 3D',
          icon: <Shirt size={15} />,
          iconChipClass: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/35 group-hover:bg-fuchsia-500/30 shadow-[0_0_10px_rgba(217,70,239,0.16)]',
          hoverAccentClass: 'hover:bg-fuchsia-500/[0.09] hover:border-fuchsia-400/30',
          onClick: onOpenWardrobe,
          hidden: !onOpenWardrobe,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-fuchsia-500/18 text-fuchsia-200 border border-fuchsia-400/35 tabular-nums">
              {unlockedSkinsCount}/{totalUnlockedClassSkinsCount}
            </span>
          ),
          title: 'Visualizador 3D de Skins & Modelos dos seus heróis desbloqueados',
        },
        {
          label: 'Loja de Skins',
          icon: <ShoppingBag size={15} />,
          iconChipClass: 'bg-gradient-to-br from-rose-500/25 via-amber-400/25 to-cyan-500/25 text-amber-200 border-fuchsia-400/45 shadow-[0_0_12px_rgba(232,121,249,0.22)]',
          hoverAccentClass: 'hover:bg-gradient-to-r hover:from-rose-500/[0.10] hover:via-amber-400/[0.08] hover:to-cyan-500/[0.10] hover:border-fuchsia-400/35',
          onClick: onOpenSkinShop,
          hidden: !onOpenSkinShop,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-black bg-gradient-to-r from-rose-500/25 via-amber-400/25 to-cyan-500/25 text-white border border-fuchsia-400/40 tabular-nums">
              {dailyShopAvailableCount !== undefined && dailyShopAvailableCount > 0
                ? `${dailyShopAvailableCount} hoje`
                : 'Diária'}
            </span>
          ),
          title: 'Loja diária com 3 skins de Ouro e 2 skins de Moedas Arco-Íris (atualiza às 00h)',
        },
      ],
    },
    {
      title: 'Objetivos & Recompensas',
      dotClass: 'bg-fuchsia-400 shadow-[0_0_8px_rgba(232,121,249,0.75)]',
      titleColorClass: 'text-fuchsia-300/85',
      items: [
        {
          label: 'Missões & Skins',
          icon: <Palette size={15} />,
          iconChipClass: 'bg-pink-500/18 text-pink-300 border-pink-400/30 group-hover:bg-pink-500/28',
          hoverAccentClass: 'hover:bg-pink-500/[0.08] hover:border-pink-400/25',
          onClick: onOpenClassMissions,
          hidden: !onOpenClassMissions,
          title: 'Missões de classe, habilidades especiais e guarda-roupa',
        },
        {
          label: 'Missões de Linhagem',
          icon: <Flame size={15} />,
          iconChipClass: 'bg-rose-500/18 text-rose-300 border-rose-400/30 group-hover:bg-rose-500/28',
          hoverAccentClass: 'hover:bg-rose-500/[0.08] hover:border-rose-400/25',
          onClick: onOpenClassUnlockQuests,
          hidden: !onOpenClassUnlockQuests,
          title: 'Missões de desbloqueio de Linhagens Ancestrais',
        },
        {
          id: 'open-leaderboard',
          label: 'Ranking',
          icon: <Trophy size={15} />,
          iconChipClass: 'bg-yellow-500/18 text-yellow-300 border-yellow-400/30 group-hover:bg-yellow-500/28',
          hoverAccentClass: 'hover:bg-yellow-500/[0.08] hover:border-yellow-400/25',
          onClick: onOpenLeaderboard,
          hidden: !onOpenLeaderboard,
          title: 'Ver classificação global de expedições',
        },
        {
          label: 'Cupons',
          icon: <Gift size={15} />,
          iconChipClass: 'bg-violet-500/18 text-violet-300 border-violet-400/30 group-hover:bg-violet-500/28',
          hoverAccentClass: 'hover:bg-violet-500/[0.08] hover:border-violet-400/25',
          onClick: onOpenCoupons,
          hidden: !onOpenCoupons,
          title: 'Resgatar cupom promocional ou código de recompensa',
        },
      ],
    },
    {
      title: 'Compêndio',
      dotClass: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.75)]',
      titleColorClass: 'text-emerald-300/85',
      items: [
        {
          label: 'Bestiário',
          icon: <BookOpen size={15} />,
          iconChipClass: 'bg-teal-500/18 text-teal-300 border-teal-400/30 group-hover:bg-teal-500/28',
          hoverAccentClass: 'hover:bg-teal-500/[0.08] hover:border-teal-400/25',
          onClick: onOpenBestiary,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-teal-500/15 text-teal-200 border border-teal-400/30 tabular-nums">
              {discoveredMonstersCount}
            </span>
          ),
          title: 'Ver monstros já encontrados na campanha',
        },
        {
          label: 'Catálogo de Itens',
          icon: <Sparkles size={15} />,
          iconChipClass: 'bg-purple-500/18 text-purple-300 border-purple-400/30 group-hover:bg-purple-500/28',
          hoverAccentClass: 'hover:bg-purple-500/[0.08] hover:border-purple-400/25',
          onClick: onOpenItemCatalog,
          hidden: !onOpenItemCatalog,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-500/15 text-purple-200 border border-purple-400/30 tabular-nums">
              {discoveredItemsCount}/60
            </span>
          ),
          title: 'Catálogo permanente de todos os itens descobertos',
        },
        {
          label: 'Histórico de Aventuras',
          icon: <History size={15} />,
          iconChipClass: 'bg-blue-500/18 text-blue-300 border-blue-400/30 group-hover:bg-blue-500/28',
          hoverAccentClass: 'hover:bg-blue-500/[0.08] hover:border-blue-400/25',
          onClick: onOpenHistory,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/15 text-blue-200 border border-blue-400/30 tabular-nums">
              {adventureHistoryCount}/10
            </span>
          ),
          title: 'Ver histórico das últimas 10 aventuras',
        },
      ],
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#101524] via-[#0C101B] to-[#0A0D16] text-[#F3F4F8] select-none relative">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08] shrink-0 bg-gradient-to-r from-amber-500/[0.07] via-transparent to-violet-500/[0.06]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400/30 via-orange-500/20 to-violet-500/20 border border-amber-400/45 flex items-center justify-center text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.25)] shrink-0">
            <Swords size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black tracking-tight bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text text-transparent truncate">
              KazCampaign
            </div>
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300/75 truncate">
              Command Hub
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-[#8E98B0] hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          aria-label="Fechar menu"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Navegação Principal">
        {sections.map((section) => {
          const visibleItems = section.items.filter((item) => !item.hidden);
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title} className="space-y-1">
              <div className="px-2.5 pb-1 flex items-center gap-2">
                <span className={`w-1.5 h-1.5 rounded-full ${section.dotClass}`} />
                <span className={`text-[10px] font-extrabold uppercase tracking-[0.14em] ${section.titleColorClass}`}>
                  {section.title}
                </span>
              </div>
              <div className="space-y-1">
                {visibleItems.map((item) => (
                  <button
                    key={item.label}
                    id={item.id}
                    type="button"
                    onClick={() => handleAction(item.onClick)}
                    title={item.title}
                    className={`group relative w-full flex items-center justify-between gap-2.5 px-2 py-1.5 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer text-left ${
                      item.active
                        ? 'bg-gradient-to-r from-amber-500/18 via-amber-500/10 to-transparent text-amber-100 font-semibold border border-amber-400/35 shadow-[0_0_18px_rgba(245,158,11,0.12),inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : `text-[#C5CDE0] hover:text-white border border-transparent ${item.hoverAccentClass || 'hover:bg-white/[0.05] hover:border-white/[0.08]'}`
                    }`}
                  >
                    {item.active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-gradient-to-b from-amber-300 to-orange-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
                    )}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-all duration-200 ${item.iconChipClass}`}
                      >
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && <span className="shrink-0">{item.badge}</span>}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Sidebar Footer: Equipped Pet Quick Link */}
      {onOpenPets && (
        <div className="p-3 border-t border-white/[0.08] shrink-0">
          <button
            type="button"
            onClick={() => handleAction(onOpenPets)}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border transition-all duration-200 cursor-pointer group ${
              equippedPet
                ? 'bg-gradient-to-r from-emerald-500/12 via-teal-500/10 to-cyan-500/10 hover:from-emerald-500/20 hover:to-cyan-500/18 border-emerald-400/30 hover:border-emerald-300/50 shadow-[0_0_18px_rgba(16,185,129,0.12)]'
                : 'bg-white/[0.03] hover:bg-emerald-500/[0.08] border-white/[0.08] hover:border-emerald-400/35'
            }`}
            title={
              equippedPet
                ? `Pet Equipado: ${equippedPet.name} (${equippedPet.species})`
                : 'Abrir Santuário de Pets para equipar um companheiro'
            }
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-400/25 to-teal-500/20 border border-emerald-400/35 flex items-center justify-center shrink-0">
                {equippedPet ? (
                  <PetIcon
                    iconName={equippedPet.iconName}
                    petId={equippedPet.id}
                    size={16}
                    className="text-emerald-300"
                  />
                ) : (
                  <Egg size={15} className="text-emerald-300/80" />
                )}
              </div>
              <div className="min-w-0 text-left">
                <div className="text-[10px] uppercase tracking-wider font-bold text-emerald-300/80">
                  Companheiro Ativo
                </div>
                <div className="text-xs font-bold text-white truncate">
                  {equippedPet ? equippedPet.name : 'Nenhum pet equipado'}
                </div>
              </div>
            </div>
            <ChevronRight
              size={14}
              className="text-emerald-300/70 group-hover:text-emerald-200 group-hover:translate-x-0.5 transition-all shrink-0"
            />
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Fixed/Sticky Sidebar */}
      <aside className="hidden lg:block lg:w-64 xl:w-[268px] shrink-0 border-r border-white/[0.07] sticky top-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-200 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!isOpen}
      >
        <div
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={onClose}
        />
        <aside
          className={`relative w-[280px] max-w-[85vw] h-full border-r border-white/[0.08] shadow-2xl transition-transform duration-200 ease-out ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {sidebarContent}
        </aside>
      </div>
    </>
  );
};

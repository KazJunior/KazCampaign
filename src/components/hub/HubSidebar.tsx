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
  equippedPet?: PetDefinition | null;
  onSelectExpedition: () => void;
  onOpenDailyDungeon?: () => void;
  onOpenTrainingMode?: () => void;
  onOpenBaseUpgrades?: () => void;
  onOpenEquipment?: () => void;
  onOpenPets?: () => void;
  onOpenWardrobe?: () => void;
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
  onClick?: () => void;
  active?: boolean;
  badge?: React.ReactNode;
  title?: string;
  hidden?: boolean;
}

interface NavSectionConfig {
  title: string;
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
  equippedPet,
  onSelectExpedition,
  onOpenDailyDungeon,
  onOpenTrainingMode,
  onOpenBaseUpgrades,
  onOpenEquipment,
  onOpenPets,
  onOpenWardrobe,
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
      items: [
        {
          label: 'Expedição',
          icon: <Compass size={16} />,
          onClick: onSelectExpedition,
          active: true,
          badge: hasActiveAdventure ? (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#D4AD65]/20 text-[#E5C27E] border border-[#D4AD65]/30 tabular-nums">
              F{activeStageNum}
            </span>
          ) : undefined,
          title: 'Visão principal do Centro de Expedição',
        },
        {
          label: 'Desafio Diário',
          icon: <Calendar size={16} />,
          onClick: onOpenDailyDungeon,
          hidden: !onOpenDailyDungeon,
          badge: isDailyCompletedToday ? (
            <span className="inline-flex items-center text-emerald-400" title="Concluído hoje">
              <CheckCircle2 size={14} />
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#D4AD65]/15 text-[#F0B44D] border border-[#D4AD65]/25">
              +20k
            </span>
          ),
          title: 'Fase diária aleatória com recompensa de +20.000 Ouro',
        },
        {
          label: 'Modo Treino',
          icon: <Target size={16} />,
          onClick: onOpenTrainingMode,
          hidden: !onOpenTrainingMode,
          title: 'Teste todas as classes livremente no campo de treinamento',
        },
      ],
    },
    {
      title: 'Progressão & Gestão',
      items: [
        {
          label: 'Base & Upgrades',
          icon: <Building2 size={16} />,
          onClick: onOpenBaseUpgrades,
          hidden: !onOpenBaseUpgrades,
          title: 'Upgrades permanentes de classe, melhorias gerais e forja',
        },
        {
          label: 'Equipamentos',
          icon: <Package size={16} />,
          onClick: onOpenEquipment,
          hidden: !onOpenEquipment,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-white/[0.06] text-[#A7B0C4] border border-white/[0.07] tabular-nums">
              {adventureInventoryCount}
            </span>
          ),
          title: 'Ver e equipar itens nos heróis da aventura',
        },
        {
          label: 'Pets & Ninho',
          icon: <Egg size={16} />,
          onClick: onOpenPets,
          hidden: !onOpenPets,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-white/[0.06] text-[#A7B0C4] border border-white/[0.07] tabular-nums">
              {eggCount}/20
            </span>
          ),
          title: 'Santuário de Pets: choque ovos e equipe companheiros',
        },
        {
          label: 'Guarda-Roupa 3D',
          icon: <Shirt size={16} />,
          onClick: onOpenWardrobe,
          hidden: !onOpenWardrobe,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#D4AD65]/15 text-[#F3D58D] border border-[#D4AD65]/30 tabular-nums">
              {unlockedSkinsCount}/{totalUnlockedClassSkinsCount}
            </span>
          ),
          title: 'Visualizador 3D de Skins & Modelos dos seus heróis desbloqueados',
        },
      ],
    },
    {
      title: 'Objetivos & Recompensas',
      items: [
        {
          label: 'Missões & Skins',
          icon: <Palette size={16} />,
          onClick: onOpenClassMissions,
          hidden: !onOpenClassMissions,
          title: 'Missões de classe, habilidades especiais e guarda-roupa',
        },
        {
          label: 'Missões de Linhagem',
          icon: <Flame size={16} />,
          onClick: onOpenClassUnlockQuests,
          hidden: !onOpenClassUnlockQuests,
          title: 'Missões de desbloqueio de Linhagens Ancestrais',
        },
        {
          id: 'open-leaderboard',
          label: 'Ranking',
          icon: <Trophy size={16} />,
          onClick: onOpenLeaderboard,
          hidden: !onOpenLeaderboard,
          title: 'Ver classificação global de expedições',
        },
        {
          label: 'Cupons',
          icon: <Gift size={16} />,
          onClick: onOpenCoupons,
          hidden: !onOpenCoupons,
          title: 'Resgatar cupom promocional ou código de recompensa',
        },
      ],
    },
    {
      title: 'Compêndio',
      items: [
        {
          label: 'Bestiário',
          icon: <BookOpen size={16} />,
          onClick: onOpenBestiary,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-white/[0.06] text-[#A7B0C4] border border-white/[0.07] tabular-nums">
              {discoveredMonstersCount}
            </span>
          ),
          title: 'Ver monstros já encontrados na campanha',
        },
        {
          label: 'Catálogo de Itens',
          icon: <Sparkles size={16} />,
          onClick: onOpenItemCatalog,
          hidden: !onOpenItemCatalog,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-white/[0.06] text-[#A7B0C4] border border-white/[0.07] tabular-nums">
              {discoveredItemsCount}/60
            </span>
          ),
          title: 'Catálogo permanente de todos os itens descobertos',
        },
        {
          label: 'Histórico de Aventuras',
          icon: <History size={16} />,
          onClick: onOpenHistory,
          badge: (
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-white/[0.06] text-[#A7B0C4] border border-white/[0.07] tabular-nums">
              {adventureHistoryCount}/10
            </span>
          ),
          title: 'Ver histórico das últimas 10 aventuras',
        },
      ],
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0C0F17] text-[#F3F4F8] select-none">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.07] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#D4AD65]/25 via-[#D4AD65]/10 to-transparent border border-[#D4AD65]/35 flex items-center justify-center text-[#E5C27E] shadow-[0_0_18px_rgba(212,173,101,0.12)] shrink-0">
            <Swords size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black tracking-tight text-white truncate">
              KazCampaign
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8E98B0] truncate">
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
              <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#6B7690]">
                {section.title}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => (
                  <button
                    key={item.label}
                    id={item.id}
                    type="button"
                    onClick={() => handleAction(item.onClick)}
                    title={item.title}
                    className={`group relative w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-medium transition-all duration-200 cursor-pointer text-left ${
                      item.active
                        ? 'bg-[#D4AD65]/[0.12] text-[#F7E3B5] font-semibold border border-[#D4AD65]/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                        : 'text-[#A7B0C4] hover:text-white hover:bg-white/[0.045] border border-transparent hover:border-white/[0.06]'
                    }`}
                  >
                    {item.active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#D4AD65]" />
                    )}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`shrink-0 transition-colors duration-200 ${
                          item.active
                            ? 'text-[#E5C27E]'
                            : 'text-[#77829E] group-hover:text-[#D4AD65]'
                        }`}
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
        <div className="p-3 border-t border-white/[0.07] shrink-0">
          <button
            type="button"
            onClick={() => handleAction(onOpenPets)}
            className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] hover:border-[#D4AD65]/35 transition-all duration-200 cursor-pointer group"
            title={
              equippedPet
                ? `Pet Equipado: ${equippedPet.name} (${equippedPet.species})`
                : 'Abrir Santuário de Pets para equipar um companheiro'
            }
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#D4AD65]/10 border border-[#D4AD65]/25 flex items-center justify-center shrink-0">
                {equippedPet ? (
                  <PetIcon
                    iconName={equippedPet.iconName}
                    petId={equippedPet.id}
                    size={16}
                    className="text-[#E5C27E]"
                  />
                ) : (
                  <Egg size={15} className="text-[#8E98B0]" />
                )}
              </div>
              <div className="min-w-0 text-left">
                <div className="text-[10px] uppercase tracking-wider font-semibold text-[#6B7690]">
                  Companheiro Ativo
                </div>
                <div className="text-xs font-bold text-[#F3F4F8] truncate">
                  {equippedPet ? equippedPet.name : 'Nenhum pet equipado'}
                </div>
              </div>
            </div>
            <ChevronRight
              size={14}
              className="text-[#6B7690] group-hover:text-[#D4AD65] group-hover:translate-x-0.5 transition-all shrink-0"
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

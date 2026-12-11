import React, { useState, useMemo, useEffect } from 'react';
import {
  CLASS_DEFINITIONS,
  CLASS_UNLOCK_CONDITIONS,
  CHALLENGE_CLASS_UNLOCK_CONDITIONS,
} from '../data/units';
import type { PlayerProgress } from '../types/game';
import { ClassUnlockQuestsModal } from './ClassUnlockQuestsModal';
import { getEquippedSkin } from '../data/classQuests';
import { LineageSelectionModal } from './LineageSelectionModal';
import { getLineageById, DEFAULT_CLASS_LINEAGES } from '../data/lineages';
import { soundManager } from '../utils/audio';
import { HeroClassCard } from './party/HeroClassCard';
import { PartyFooterDock } from './party/PartyFooterDock';
import {
  Sparkles,
  Coins,
  Flame,
  Palette,
  Lock,
  X,
  Search,
  Users,
  Shirt,
} from 'lucide-react';

interface PartySelectionModalProps {
  progress?: PlayerProgress;
  initialSelected: string[];
  unlockedClasses: string[];
  playerGold?: number;
  equippedClassSkins?: Record<string, string>;
  initialLineages?: Record<string, string>;
  isAdventureActive?: boolean;
  onBuyClass?: (className: string, cost: number) => void;
  onConfirmParty: (selectedClasses: string[], partyLineages: Record<string, string>) => void;
  onOpenClassMissions?: () => void;
  onOpenWardrobe?: (classKey?: string) => void;
  onClose?: () => void;
}

type PartyFilter = 'all' | 'unlocked' | 'purchasable' | 'locked' | 'secret';

export const PartySelectionModal: React.FC<PartySelectionModalProps> = ({
  initialSelected,
  unlockedClasses,
  playerGold = 0,
  equippedClassSkins,
  initialLineages,
  isAdventureActive: isAdventureActiveProp,
  progress,
  onBuyClass,
  onConfirmParty,
  onOpenClassMissions,
  onOpenWardrobe,
  onClose,
}) => {
  const isAdventureActive = Boolean(isAdventureActiveProp ?? progress?.activeAdventure);

  const [selected, setSelected] = useState<string[]>(
    initialSelected.length === 4
      ? initialSelected.filter((c) => unlockedClasses.includes(c))
      : ['guerreiro', 'arqueiro', 'mago', 'curandeiro']
  );

  const [partyLineages, setPartyLineages] = useState<Record<string, string>>(() => ({
    ...DEFAULT_CLASS_LINEAGES,
    ...(initialLineages || {}),
  }));

  const [lineageModalClass, setLineageModalClass] = useState<string | null>(null);
  const [showUnlockQuestsModal, setShowUnlockQuestsModal] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<PartyFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !lineageModalClass && !showUnlockQuestsModal && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lineageModalClass, showUnlockQuestsModal, onClose]);

  const allClasses = useMemo(() => Object.keys(CLASS_DEFINITIONS), []);

  const enrichedClasses = useMemo(() => {
    return allClasses.map((cKey) => {
      const classDef = CLASS_DEFINITIONS[cKey];
      const isUnlocked = unlockedClasses.includes(cKey);
      const challengeCondition = CHALLENGE_CLASS_UNLOCK_CONDITIONS[cKey];
      const unlockCondition = CLASS_UNLOCK_CONDITIONS[cKey] || challengeCondition;
      const isSecret = Boolean(classDef.isSecret);
      const goldCost = classDef.goldCost;
      const isPurchasable = typeof goldCost === 'number';
      const isDropOnly = Boolean(classDef.isDropOnly) || cKey === 'sniper';
      const isDailyReward = Boolean(classDef.isDailyReward) || cKey === 'cartomante';

      return {
        cKey,
        classDef,
        isUnlocked,
        isSecret,
        goldCost,
        isPurchasable,
        isDropOnly,
        isDailyReward,
        hasChallengeCondition: Boolean(challengeCondition),
        unlockDescription: unlockCondition?.description,
      };
    });
  }, [allClasses, unlockedClasses]);

  const filterCounts = useMemo(() => {
    let unlocked = 0;
    let purchasable = 0;
    let locked = 0;
    let secret = 0;

    for (const item of enrichedClasses) {
      if (item.isUnlocked) unlocked++;
      if (!item.isUnlocked && item.isPurchasable) purchasable++;
      if (!item.isUnlocked && !item.isPurchasable && !item.isSecret) locked++;
      if (item.isSecret) secret++;
    }

    return {
      all: enrichedClasses.length,
      unlocked,
      purchasable,
      locked,
      secret,
    };
  }, [enrichedClasses]);

  const filteredClasses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return enrichedClasses.filter((item) => {
      // Category filter
      if (activeFilter === 'unlocked' && !item.isUnlocked) return false;
      if (activeFilter === 'purchasable' && (item.isUnlocked || !item.isPurchasable)) return false;
      if (activeFilter === 'locked' && (item.isUnlocked || item.isPurchasable || item.isSecret)) {
        return false;
      }
      if (activeFilter === 'secret' && !item.isSecret) return false;

      // Search query (never leaks hidden secret class names)
      if (query) {
        if (!item.isUnlocked && item.isSecret) {
          return '??? oculta classe secreta'.includes(query);
        }
        const haystack = `${item.classDef.name} ${item.classDef.role}`.toLowerCase();
        return haystack.includes(query);
      }

      return true;
    });
  }, [enrichedClasses, activeFilter, searchQuery]);

  const toggleClass = (className: string) => {
    if (isAdventureActive) {
      soundManager.playError();
      return;
    }

    if (!unlockedClasses.includes(className)) return;

    if (selected.includes(className)) {
      setSelected(selected.filter((c) => c !== className));
    } else if (selected.length < 4) {
      setSelected([...selected, className]);
    }
  };

  const handleRemoveHero = (className: string) => {
    if (isAdventureActive) {
      soundManager.playError();
      return;
    }
    setSelected((prev) => prev.filter((c) => c !== className));
  };

  const handleOpenLineageModal = (className: string) => {
    if (isAdventureActive) {
      soundManager.playError();
      return;
    }
    setLineageModalClass(className);
  };

  const isComplete = selected.length === 4;

  const filterPills: { id: PartyFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Todas', count: filterCounts.all },
    { id: 'unlocked', label: 'Desbloqueadas', count: filterCounts.unlocked },
    { id: 'purchasable', label: 'Recrutáveis (Ouro)', count: filterCounts.purchasable },
    { id: 'locked', label: 'Bloqueadas / Missões', count: filterCounts.locked },
    { id: 'secret', label: 'Ocultas', count: filterCounts.secret },
  ];

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans"
        role="dialog"
        aria-modal="true"
        aria-label="Seleção da Equipe de Heróis & Recrutamento"
      >
        <div className="flex flex-col max-h-[92vh] w-full max-w-7xl overflow-hidden rounded-2xl sm:rounded-3xl bg-[#0D1018] border border-white/[0.11] shadow-2xl shadow-black/75 text-[#F3F4F8] relative">
          {/* Subtle top gold hairline */}
          <div className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#D4AD65]/55 to-transparent z-20" />

          {/* 1. FIXED HEADER */}
          <header className="shrink-0 bg-[#111521]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 py-4 space-y-3.5 relative z-10">
            {/* Top Row: Title + Compact Status/Shortcuts + Close */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
              <div className="flex items-start justify-between gap-3 min-w-0">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D4AD65]/12 border border-[#D4AD65]/30 text-[#E5C27E] text-[10px] font-bold uppercase tracking-[0.14em]">
                    <Sparkles size={12} />
                    <span>Seleção de Equipe & Recrutamento</span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white leading-tight">
                    {isAdventureActive
                      ? 'Equipe da Aventura em Andamento'
                      : 'Escolha 4 Heróis para a Campanha'}
                  </h2>
                  <p className="text-xs text-[#9EA8BE]">
                    {isAdventureActive
                      ? 'A composição e linhagens da equipe estão travadas durante a expedição ativa.'
                      : 'Monte sua formação tática ou recrute heróis lendários por 100.000 de Ouro cada.'}
                  </p>
                </div>

                {/* Mobile Close Button */}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="lg:hidden p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-[#9EA8BE] hover:text-white transition-all cursor-pointer shrink-0"
                    title="Fechar Seleção"
                    aria-label="Fechar Seleção"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {/* Status Cluster & Modal Shortcuts */}
              <div className="flex items-center gap-2 flex-wrap lg:justify-end shrink-0">
                <div
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D4AD65]/[0.09] border border-[#D4AD65]/30 text-xs font-black text-white tabular-nums"
                  title="Ouro disponível"
                >
                  <Coins size={14} className="text-[#F0B44D]" />
                  <span>{playerGold.toLocaleString('pt-BR')}</span>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-xs font-bold text-[#D7DCE8] tabular-nums">
                  <Users size={13} className="text-[#D4AD65]" />
                  <span>
                    {unlockedClasses.length}/{allClasses.length} Desbloqueadas
                  </span>
                </span>

                <button
                  type="button"
                  onClick={() => setShowUnlockQuestsModal(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-[#D4AD65]/15 border border-white/[0.09] hover:border-[#D4AD65]/40 text-xs font-bold text-[#E5E8F0] hover:text-[#F7E3B5] transition-all duration-200 cursor-pointer"
                  title="Abrir Missões de Desbloqueio de Linhagens Ancestrais"
                >
                  <Flame size={13} className="text-amber-400" />
                  <span>Missões de Linhagens</span>
                </button>

                {onOpenWardrobe && (
                  <button
                    type="button"
                    onClick={() => onOpenWardrobe(selected[0])}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D4AD65]/12 hover:bg-[#D4AD65]/22 border border-[#D4AD65]/35 hover:border-[#D4AD65]/60 text-xs font-bold text-[#F7E3B5] transition-all duration-200 cursor-pointer"
                    title="Abrir Guarda-Roupa 3D de Skins & Modelos"
                  >
                    <Shirt size={13} className="text-[#E5C27E]" />
                    <span>Guarda-Roupa 3D</span>
                  </button>
                )}

                {onOpenClassMissions && (
                  <button
                    type="button"
                    onClick={onOpenClassMissions}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-purple-500/15 border border-white/[0.09] hover:border-purple-400/40 text-xs font-bold text-[#E5E8F0] hover:text-purple-200 transition-all duration-200 cursor-pointer"
                    title="Abrir Missões de Classe & Guarda-Roupa"
                  >
                    <Palette size={13} className="text-purple-300" />
                    <span>Missões & Skins</span>
                  </button>
                )}

                {/* Desktop Close Button */}
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="hidden lg:inline-flex p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-white/[0.20] text-[#9EA8BE] hover:text-white transition-all duration-200 cursor-pointer ml-1"
                    title="Fechar Seleção"
                    aria-label="Fechar Seleção"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>
            </div>

            {/* Active Adventure Lock Banner */}
            {isAdventureActive && (
              <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2 font-semibold">
                <Lock size={14} className="text-amber-400 shrink-0" />
                <span>
                  Aventura ativa em andamento: a troca de classes e linhagens está bloqueada até o fim ou abandono da expedição (recrutamento com Ouro continua disponível).
                </span>
              </div>
            )}

            {/* Smart Filter Pills + Discreet Search */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090C12] border border-white/[0.07] overflow-x-auto no-scrollbar">
                {filterPills.map((pill) => {
                  const isActive = activeFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setActiveFilter(pill.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#D4AD65] text-[#0D1018] shadow-sm'
                          : 'text-[#9EA8BE] hover:text-white hover:bg-white/[0.05]'
                      }`}
                    >
                      <span className="whitespace-nowrap">{pill.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-md font-extrabold tabular-nums ${
                          isActive
                            ? 'bg-[#0D1018]/15 text-[#0D1018]'
                            : 'bg-white/[0.06] text-[#8E98B0]'
                        }`}
                      >
                        {pill.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Discreet Class Search Input */}
              <div className="relative md:w-56 lg:w-64 shrink-0">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7690]"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar classe..."
                  className="w-full pl-8 pr-8 py-2 rounded-xl bg-[#090C12] border border-white/[0.08] focus:border-[#D4AD65]/55 focus:outline-none text-xs text-[#F3F4F8] placeholder:text-[#6B7690] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7690] hover:text-white cursor-pointer"
                    aria-label="Limpar busca"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* 2. SCROLLABLE BODY */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 bg-[radial-gradient(ellipse_75%_35%_at_50%_0%,rgba(212,173,101,0.06),transparent_65%)]">
            {filteredClasses.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center text-center gap-2.5 text-[#8E98B0]">
                <p className="text-sm font-semibold text-[#D7DCE8]">
                  Nenhuma classe encontrada com os filtros atuais.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.10] border border-white/[0.09] text-xs font-bold text-[#E5C27E] transition-colors cursor-pointer"
                >
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3.5 items-stretch">
                {filteredClasses.map((item) => {
                  const isSelected = selected.includes(item.cKey);
                  const canAfford =
                    item.isPurchasable && typeof item.goldCost === 'number' && playerGold >= item.goldCost;
                  const equippedSkin = getEquippedSkin(item.cKey, equippedClassSkins);
                  const cardLineageId =
                    partyLineages[item.cKey] || DEFAULT_CLASS_LINEAGES[item.cKey] || 'humano';
                  const cardLineage = getLineageById(cardLineageId);

                  return (
                    <HeroClassCard
                      key={item.cKey}
                      classKey={item.cKey}
                      classDef={item.classDef}
                      isUnlocked={item.isUnlocked}
                      isSelected={isSelected}
                      isAdventureActive={isAdventureActive}
                      isPartyFull={selected.length >= 4}
                      isSecret={item.isSecret}
                      isPurchasable={item.isPurchasable}
                      goldCost={item.goldCost}
                      canAfford={canAfford}
                      isDropOnly={item.isDropOnly}
                      isDailyReward={item.isDailyReward}
                      hasChallengeCondition={item.hasChallengeCondition}
                      unlockDescription={item.unlockDescription}
                      equippedSkin={equippedSkin}
                      cardLineageId={cardLineageId}
                      cardLineage={cardLineage}
                      onToggleClass={toggleClass}
                      onOpenLineageModal={handleOpenLineageModal}
                      onOpenWardrobe={onOpenWardrobe}
                      onBuyClass={onBuyClass}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* 3. FIXED FOOTER DOCK */}
          <PartyFooterDock
            selected={selected}
            partyLineages={partyLineages}
            isAdventureActive={isAdventureActive}
            isComplete={isComplete}
            onRemoveHero={handleRemoveHero}
            onOpenLineageModal={handleOpenLineageModal}
            onConfirmParty={() => onConfirmParty(selected, partyLineages)}
            onClose={onClose}
          />
        </div>
      </div>

      {/* Sibling Sub-Modals (outside overflow-hidden container for clean layering) */}
      {showUnlockQuestsModal && (
        <ClassUnlockQuestsModal
          progress={progress || ({ unlockedClasses } as PlayerProgress)}
          onClose={() => setShowUnlockQuestsModal(false)}
        />
      )}

      {!isAdventureActive && lineageModalClass && (
        <LineageSelectionModal
          progress={progress}
          unlockedLineages={progress?.unlockedLineages}
          classNameKey={lineageModalClass}
          heroName={CLASS_DEFINITIONS[lineageModalClass]?.name}
          currentLineageId={
            partyLineages[lineageModalClass] || DEFAULT_CLASS_LINEAGES[lineageModalClass] || 'humano'
          }
          onSelectLineage={(cKey, linId) => {
            setPartyLineages((prev) => ({
              ...prev,
              [cKey]: linId,
            }));
          }}
          onClose={() => setLineageModalClass(null)}
        />
      )}
    </>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  BookOpen,
  Skull,
  Swords,
  Shield,
  ShieldCheck,
  Sparkles,
  Footprints,
  Crown,
  Flame,
  Zap,
  Hammer,
  Package,
  HardHat,
  Layers,
  Gem,
  Dice5,
  CheckCircle2,
  Target,
  Sun,
  Crosshair,
  Music,
  Search,
  Heart,
  Wand2,
  RotateCw,
  RefreshCw,
  Loader2,
  Play,
  Clock,
  Maximize2,
  MapPin,
} from 'lucide-react';
import { MONSTER_DEFINITIONS, STAGE_20_PLUS_BOSS_SKILL_POWERS } from '../data/monsters';
import type { MonsterDefinition } from '../data/monsters';
import { SKILLS } from '../data/skills';
import { getMonsterDropTable, RARITY_INFO, CATEGORY_INFO } from '../data/items';
import type { ItemCategory, Skill, StatusEffect } from '../types/game';
import { getAoELabel } from '../utils/pathfinding';
import { soundManager } from '../utils/audio';
import {
  MonsterModelStage3D,
  type MonsterAnimCapabilities,
  type MonsterAnimCommand,
} from './bestiary/MonsterModelStage3D';

interface BestiaryModalProps {
  discoveredMonsterIds: string[];
  discoveredItemIds?: string[];
  onClose: () => void;
}

type BestiaryFilter = 'all' | 'act1' | 'act2' | 'act3' | 'act4' | 'act5' | 'bosses';

const ACT_LABELS: Record<number, string> = {
  1: 'Ato I',
  2: 'Ato II',
  3: 'Ato III',
  4: 'Ato IV',
  5: 'Ato V',
};

function getRoleMeta(role?: MonsterDefinition['role']) {
  if (role === 'support') {
    return {
      label: 'Suporte',
      pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    };
  }
  if (role === 'tank') {
    return {
      label: 'Tanque',
      pillClass: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
    };
  }
  return {
    label: 'Atacante',
    pillClass: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  };
}

function getSkillTypeBadge(skill: Skill) {
  if (skill.damageType === 'healing') {
    return {
      label: 'Cura',
      className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    };
  }
  if (skill.category === 'support' && skill.power === 0) {
    return {
      label: 'Suporte',
      className: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    };
  }
  if (skill.damageType === 'magical') {
    return {
      label: 'Mágico',
      className: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
    };
  }
  return {
    label: 'Físico',
    className: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  };
}

function formatStatusEffectLabel(effect: StatusEffect): string {
  switch (effect.type) {
    case 'burn':
      return `Queimadura (-2% HP • ${effect.duration}T)`;
    case 'poison':
      return `Veneno (-2% HP • ${effect.duration}T)`;
    case 'bleed':
      return `Sangramento (${effect.duration}T)`;
    case 'stun':
      return `Atordoamento (${effect.duration}T)`;
    case 'slow':
      return `Lentidão (${effect.duration}T)`;
    case 'freezing':
      return `Congelando (-20% DEF/RES • ${effect.duration}T)`;
    case 'gale':
      return `Ventania (-1 MOV • ${effect.duration}T)`;
    case 'shield':
      return `Escudo (${effect.duration}T)`;
    case 'buff_atk':
      return `Fúria (+${effect.value}% ATK • ${effect.duration}T)`;
    case 'debuff_atk':
      return `Redução de Dano (-${effect.value}% • ${effect.duration}T)`;
    case 'debuff_def':
      return `Quebra de Defesa (${effect.duration}T)`;
    case 'silence':
      return `Silêncio (${effect.duration}T)`;
    case 'taunt':
      return `Provocação (${effect.duration}T)`;
    case 'electrified':
      return `Eletrificado (${effect.duration}T)`;
    default:
      return `${effect.type} (${effect.duration}T)`;
  }
}

export const BestiaryModal: React.FC<BestiaryModalProps> = ({
  discoveredMonsterIds,
  discoveredItemIds = [],
  onClose,
}) => {
  const totalMonstersCount = useMemo(() => Object.keys(MONSTER_DEFINITIONS).length, []);

  // Security & progression rule: strictly only monsters already encountered/discovered
  const discoveredMonsters = useMemo(() => {
    const discoveredSet = new Set(discoveredMonsterIds);
    return Object.values(MONSTER_DEFINITIONS).filter((m) => discoveredSet.has(m.typeId));
  }, [discoveredMonsterIds]);

  const [selectedMonsterId, setSelectedMonsterId] = useState<string | null>(
    () => discoveredMonsters[0]?.typeId || null
  );
  const [filter, setFilter] = useState<BestiaryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [resetCameraSignal, setResetCameraSignal] = useState<number>(0);
  const [isStageLoading, setIsStageLoading] = useState<boolean>(false);
  const [animCaps, setAnimCaps] = useState<MonsterAnimCapabilities>({
    hasIdle: false,
    hasAttack: false,
    hasSkill: false,
  });
  const [animCommand, setAnimCommand] = useState<MonsterAnimCommand | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const filterCounts = useMemo(() => {
    return {
      all: discoveredMonsters.length,
      act1: discoveredMonsters.filter((m) => m.act === 1).length,
      act2: discoveredMonsters.filter((m) => m.act === 2).length,
      act3: discoveredMonsters.filter((m) => m.act === 3).length,
      act4: discoveredMonsters.filter((m) => m.act === 4).length,
      act5: discoveredMonsters.filter((m) => m.act === 5).length,
      bosses: discoveredMonsters.filter((m) => m.isBoss || m.isMiniBoss).length,
    };
  }, [discoveredMonsters]);

  const filteredMonsters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return discoveredMonsters.filter((m) => {
      if (filter === 'act1' && m.act !== 1) return false;
      if (filter === 'act2' && m.act !== 2) return false;
      if (filter === 'act3' && m.act !== 3) return false;
      if (filter === 'act4' && m.act !== 4) return false;
      if (filter === 'act5' && m.act !== 5) return false;
      if (filter === 'bosses' && !m.isBoss && !m.isMiniBoss) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [discoveredMonsters, filter, searchQuery]);

  const selectedMonster = useMemo(() => {
    if (filteredMonsters.length === 0) return null;
    const match = filteredMonsters.find((m) => m.typeId === selectedMonsterId);
    return match || filteredMonsters[0];
  }, [filteredMonsters, selectedMonsterId]);

  const discoveryPercent =
    totalMonstersCount > 0
      ? Math.round((discoveredMonsters.length / totalMonstersCount) * 100)
      : 0;

  const isBossMonster = Boolean(selectedMonster?.isBoss || selectedMonster?.isMiniBoss);
  const monsterDrops = useMemo(
    () =>
      selectedMonster
        ? getMonsterDropTable(selectedMonster.typeId, isBossMonster)
        : [],
    [selectedMonster, isBossMonster]
  );
  const discoveredItemSet = useMemo(() => new Set(discoveredItemIds), [discoveredItemIds]);

  const filterTabs: { id: BestiaryFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Todos', count: filterCounts.all },
    { id: 'act1', label: 'Ato I', count: filterCounts.act1 },
    { id: 'act2', label: 'Ato II', count: filterCounts.act2 },
    { id: 'act3', label: 'Ato III', count: filterCounts.act3 },
    { id: 'act4', label: 'Ato IV', count: filterCounts.act4 },
    { id: 'act5', label: 'Ato V', count: filterCounts.act5 },
    { id: 'bosses', label: 'Chefes', count: filterCounts.bosses },
  ];

  const triggerAnimation = (state: 'idle' | 'attack' | 'skill') => {
    soundManager.playSelect();
    setAnimCommand((prev) => ({ state, nonce: (prev?.nonce || 0) + 1 }));
  };

  const stageAccent = selectedMonster
    ? selectedMonster.isBoss
      ? '#C084FC'
      : selectedMonster.isMiniBoss
      ? '#F59E0B'
      : selectedMonster.color || '#E65353'
    : '#D4AD65';

  const hasAnimButtons = animCaps.hasIdle || animCaps.hasAttack || animCaps.hasSkill;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Bestiário do Abismo"
    >
      <div
        className="flex flex-col max-h-[92vh] h-[92vh] w-full max-w-7xl overflow-hidden rounded-2xl sm:rounded-3xl bg-[#0B0E16] border border-white/[0.11] shadow-2xl shadow-black/80 text-[#F3F4F8] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle top gold hairline */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4AD65]/65 to-transparent z-20" />

        {/* A. FIXED HEADER */}
        <header className="shrink-0 bg-[#101420]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 py-3.5 space-y-3 z-10">
          {/* Top Row: Title + Progress Bar + Close */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-[#D4AD65]/15 border border-[#D4AD65]/35 text-[#E5C27E] flex items-center justify-center shrink-0">
                <BookOpen size={20} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-base sm:text-xl font-black tracking-tight text-white truncate">
                    Bestiário do Abismo
                  </h2>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-black bg-[#D4AD65]/12 text-[#F3D58D] border border-[#D4AD65]/35 tabular-nums shrink-0">
                    {discoveredMonsters.length} / {totalMonstersCount}
                  </span>
                </div>

                {/* Discreet Catalog Completion Bar */}
                <div className="mt-1.5 flex items-center gap-2.5 max-w-md">
                  <div className="flex-1 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#B88E43] via-[#D4AD65] to-[#F3D58D] transition-all duration-300"
                      style={{ width: `${Math.max(discoveredMonsters.length > 0 ? 3 : 0, discoveryPercent)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#8E98B0] tabular-nums shrink-0">
                    {discoveryPercent}% catalogado
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-white/[0.20] text-[#9EA8BE] hover:text-white transition-all cursor-pointer shrink-0"
              title="Fechar Bestiário"
              aria-label="Fechar Bestiário"
            >
              <X size={18} />
            </button>
          </div>

          {/* Filter Pills + Quick Search */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090C12] border border-white/[0.07] overflow-x-auto no-scrollbar">
              {filterTabs.map((tab) => {
                const isActive = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#D4AD65] text-[#0D1018] shadow-sm'
                        : 'text-[#9EA8BE] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="whitespace-nowrap">{tab.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-md font-extrabold tabular-nums ${
                        isActive
                          ? 'bg-[#0D1018]/15 text-[#0D1018]'
                          : 'bg-white/[0.06] text-[#8E98B0]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative md:w-56 lg:w-64 shrink-0">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7690]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar criatura..."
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

        {/* B & C. MAIN BODY */}
        {discoveredMonsters.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 sm:p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#6B7690] mb-4">
              <Skull size={32} />
            </div>
            <h3 className="font-black text-base sm:text-lg text-white">
              Nenhum monstro catalogado ainda
            </h3>
            <p className="text-xs sm:text-sm text-[#8E98B0] max-w-md mt-1.5 leading-relaxed">
              Inicie uma nova expedição! Conforme você enfrentar criaturas e chefes ao longo das 50 fases, seus modelos 3D, atributos, habilidades e drops aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* B. LEFT SIDEBAR — DISCOVERED CREATURES LIST */}
            <aside className="w-full lg:w-72 xl:w-80 shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.08] bg-[#0E121C] flex flex-col">
              <div className="hidden lg:flex items-center justify-between px-4 py-2.5 border-b border-white/[0.07]">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#8E98B0]">
                  Criaturas Descobertas
                </span>
                <span className="text-[10px] font-bold text-[#D7DCE8] bg-white/[0.05] border border-white/[0.08] px-2 py-0.5 rounded-md tabular-nums">
                  {filteredMonsters.length}
                </span>
              </div>

              {filteredMonsters.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#7D87A0] lg:flex-1 lg:flex lg:flex-col lg:items-center lg:justify-center">
                  Nenhuma criatura neste filtro.
                </div>
              ) : (
                <div className="flex lg:flex-col gap-2 p-2.5 sm:p-3 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto no-scrollbar lg:flex-1">
                  {filteredMonsters.map((monster) => {
                    const isSelected = selectedMonster?.typeId === monster.typeId;
                    const roleMeta = getRoleMeta(monster.role);

                    return (
                      <button
                        key={monster.typeId}
                        type="button"
                        onClick={() => {
                          soundManager.playSelect();
                          setSelectedMonsterId(monster.typeId);
                          setAnimCommand(null);
                        }}
                        className={`group shrink-0 lg:w-full p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-all duration-200 cursor-pointer ${
                          isSelected
                            ? 'bg-[#171D2E] border-[#D4AD65] text-white shadow-[0_0_20px_-6px_rgba(212,173,101,0.45)]'
                            : 'bg-white/[0.02] border-white/[0.06] hover:border-white/[0.16] hover:bg-white/[0.05] text-[#D7DCE8]'
                        }`}
                      >
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/15 relative shadow-sm"
                          style={{
                            backgroundColor: `${monster.color}28`,
                            borderColor: `${monster.color}65`,
                            color: monster.color,
                          }}
                        >
                          {getAvatarIcon(monster.avatarKey, 19)}
                          {monster.isBoss && (
                            <Crown
                              size={12}
                              className="absolute -top-1.5 -right-1.5 text-[#F3D58D] drop-shadow"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="font-bold text-xs text-white truncate leading-tight">
                            {monster.name}
                          </div>

                          <div className="flex items-center gap-1 flex-wrap">
                            {monster.isBoss ? (
                              <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-400/35">
                                Chefe
                              </span>
                            ) : monster.isMiniBoss ? (
                              <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-400/35">
                                Mini-Boss
                              </span>
                            ) : null}

                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${roleMeta.pillClass}`}
                            >
                              {roleMeta.label}
                            </span>

                            {monster.act && ACT_LABELS[monster.act] && (
                              <span className="hidden xl:inline text-[9px] font-semibold text-[#7D87A0]">
                                {ACT_LABELS[monster.act]}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* C. RIGHT MAIN AREA — 3D SHOWCASE + TACTICAL SHEET */}
            <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[radial-gradient(ellipse_75%_35%_at_50%_0%,rgba(212,173,101,0.05),transparent_65%)]">
              {!selectedMonster ? (
                <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center gap-3 p-6">
                  <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-[#7D87A0]">
                    <Skull size={28} />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h3 className="text-base font-black text-white">
                      {searchQuery.trim()
                        ? 'Nenhuma criatura corresponde à busca'
                        : 'Nenhuma criatura deste ato foi catalogada ainda'}
                    </h3>
                    <p className="text-xs text-[#8E98B0] leading-relaxed">
                      {searchQuery.trim()
                        ? 'Tente buscar por outro nome ou limpar os filtros ativos.'
                        : 'Avance na campanha para encontrar e catalogar as criaturas desta região.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-[#D4AD65]/15 border border-white/[0.10] hover:border-[#D4AD65]/45 text-xs font-bold text-[#F3D58D] transition-all cursor-pointer"
                  >
                    Ver todas as criaturas descobertas
                  </button>
                </div>
              ) : (
                <>
                  {/* SECTION 1: TOP 2-COLUMN SHOWCASE (3D STAGE + IDENTITY & ATTRIBUTES) */}
                  <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                    {/* 3D Interactive Stage */}
                    <div
                      className={`xl:col-span-6 relative min-h-[300px] sm:min-h-[350px] rounded-2xl border overflow-hidden flex flex-col justify-between shadow-xl ${
                        selectedMonster.isBoss
                          ? 'border-purple-400/35'
                          : selectedMonster.isMiniBoss
                          ? 'border-amber-400/35'
                          : 'border-white/[0.09]'
                      }`}
                      style={{
                        backgroundImage: `radial-gradient(ellipse 70% 60% at 50% 48%, ${stageAccent}24, rgba(11, 14, 22, 0.94) 72%), linear-gradient(180deg, #0E121E 0%, #090C13 100%)`,
                      }}
                    >
                      {/* Top subtle tier hairline */}
                      <div
                        className="pointer-events-none absolute top-0 inset-x-0 h-[2px] z-10"
                        style={{
                          background: `linear-gradient(90deg, transparent, ${stageAccent}, transparent)`,
                        }}
                      />

                      {/* 3D Canvas */}
                      <div className="absolute inset-0 z-0">
                        <MonsterModelStage3D
                          monster={selectedMonster}
                          autoRotate={autoRotate}
                          resetCameraSignal={resetCameraSignal}
                          animCommand={animCommand}
                          onLoadingChange={setIsStageLoading}
                          onAnimationsReady={setAnimCaps}
                        />
                      </div>

                      {/* Smooth Loading Pill */}
                      {isStageLoading && (
                        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#0B0E16]/35 backdrop-blur-[1px]">
                          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111522]/90 border border-[#D4AD65]/35 text-xs font-bold text-[#F3D58D] shadow-xl">
                            <Loader2 size={14} className="animate-spin text-[#D4AD65]" />
                            <span>Carregando modelo 3D...</span>
                          </div>
                        </div>
                      )}

                      {/* Top Stage Controls */}
                      <div className="pointer-events-none relative z-10 p-3 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0B0E16]/75 backdrop-blur-md border border-white/[0.09] text-[10px] font-bold uppercase tracking-wider text-[#B5BFD4]">
                          {selectedMonster.isBoss ? (
                            <>
                              <Crown size={11} className="text-purple-300" />
                              <span className="text-purple-200">Chefe de Campanha</span>
                            </>
                          ) : selectedMonster.isMiniBoss ? (
                            <>
                              <Flame size={11} className="text-amber-300" />
                              <span className="text-amber-200">Mini-Boss</span>
                            </>
                          ) : (
                            <span>Modelo 3D</span>
                          )}
                        </span>

                        <div className="pointer-events-auto flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setAutoRotate((prev) => !prev)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold backdrop-blur-md transition-all cursor-pointer ${
                              autoRotate
                                ? 'bg-[#D4AD65]/20 border-[#D4AD65]/50 text-[#F7E3B5]'
                                : 'bg-[#101420]/80 border-white/[0.10] text-[#A7B0C4] hover:text-white'
                            }`}
                            title="Alternar rotação automática"
                          >
                            <RotateCw size={12} className={autoRotate ? 'animate-spin-slow' : ''} />
                            <span>Girar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setResetCameraSignal((n) => n + 1)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#101420]/80 hover:bg-[#171D2E]/90 border border-white/[0.10] hover:border-white/[0.22] text-[#A7B0C4] hover:text-white text-[11px] font-bold backdrop-blur-md transition-all cursor-pointer"
                            title="Resetar câmera"
                          >
                            <RefreshCw size={12} />
                            <span>Resetar</span>
                          </button>
                        </div>
                      </div>

                      {/* Bottom Stage Controls: Animation Preview (if clips exist) + Drag Hint */}
                      <div className="pointer-events-none relative z-10 p-3 flex flex-wrap items-center justify-between gap-2">
                        {hasAnimButtons ? (
                          <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-xl bg-[#0B0E16]/85 backdrop-blur-md border border-white/[0.10]">
                            {animCaps.hasIdle && (
                              <button
                                type="button"
                                onClick={() => triggerAnimation('idle')}
                                className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-[#D7DCE8] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
                              >
                                Repouso
                              </button>
                            )}
                            {animCaps.hasAttack && (
                              <button
                                type="button"
                                onClick={() => triggerAnimation('attack')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#D4AD65]/15 hover:bg-[#D4AD65]/30 text-[#F7E3B5] border border-[#D4AD65]/35 transition-colors cursor-pointer"
                              >
                                <Play size={9} fill="currentColor" />
                                <span>Ataque</span>
                              </button>
                            )}
                            {animCaps.hasSkill && (
                              <button
                                type="button"
                                onClick={() => triggerAnimation('skill')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-purple-500/15 hover:bg-purple-500/30 text-purple-200 border border-purple-400/35 transition-colors cursor-pointer"
                              >
                                <Sparkles size={9} />
                                <span>Habilidade</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <div />
                        )}

                        <span className="text-[10px] font-medium text-[#8E98B0] bg-[#0B0E16]/75 backdrop-blur-sm px-2.5 py-1 rounded-full border border-white/[0.06]">
                          Arraste para girar 360° • Scroll para zoom
                        </span>
                      </div>
                    </div>

                    {/* Creature Identity & Base Attributes Card */}
                    <div className="xl:col-span-6 rounded-2xl border border-white/[0.09] bg-[#121622]/90 p-5 flex flex-col justify-between gap-5">
                      {/* Header & Lore */}
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              {selectedMonster.isBoss && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/40">
                                  <Crown size={11} /> Chefe
                                </span>
                              )}
                              {selectedMonster.isMiniBoss && !selectedMonster.isBoss && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40">
                                  <Flame size={11} /> Mini-Boss
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getRoleMeta(selectedMonster.role).pillClass}`}
                              >
                                {getRoleMeta(selectedMonster.role).label}
                              </span>
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-[#9EA8BE]">
                                <MapPin size={10} className="text-[#D4AD65]" />
                                {selectedMonster.act && ACT_LABELS[selectedMonster.act]
                                  ? ACT_LABELS[selectedMonster.act]
                                  : 'Região Especial'}
                              </span>
                            </div>

                            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                              {selectedMonster.name}
                            </h3>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-[#B5BFD4] leading-relaxed">
                          {selectedMonster.description}
                        </p>
                      </div>

                      {/* 3x2 Base Attributes Grid (consistent with StatChoiceModal semantics) */}
                      <div className="space-y-2.5 pt-4 border-t border-white/[0.08]">
                        <h4 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9EA8BE]">
                          Atributos Básicos
                        </h4>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8E98B0] block">
                                HP Base
                              </span>
                              <strong className="text-base font-black text-rose-400 tabular-nums">
                                {selectedMonster.maxHp}
                              </strong>
                            </div>
                            <Heart size={16} className="text-rose-400/80 shrink-0" />
                          </div>

                          <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8E98B0] block">
                                Ataque
                              </span>
                              <strong className="text-base font-black text-orange-400 tabular-nums">
                                {selectedMonster.atk}
                              </strong>
                            </div>
                            <Swords size={16} className="text-orange-400/80 shrink-0" />
                          </div>

                          <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8E98B0] block">
                                Magia
                              </span>
                              <strong className="text-base font-black text-purple-400 tabular-nums">
                                {selectedMonster.mag}
                              </strong>
                            </div>
                            <Wand2 size={16} className="text-purple-400/80 shrink-0" />
                          </div>

                          <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8E98B0] block">
                                Defesa
                              </span>
                              <strong className="text-base font-black text-blue-400 tabular-nums">
                                {selectedMonster.def}
                              </strong>
                            </div>
                            <Shield size={16} className="text-blue-400/80 shrink-0" />
                          </div>

                          <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8E98B0] block">
                                Resistência
                              </span>
                              <strong className="text-base font-black text-cyan-400 tabular-nums">
                                {selectedMonster.res}
                              </strong>
                            </div>
                            <ShieldCheck size={16} className="text-cyan-400/80 shrink-0" />
                          </div>

                          <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.07] px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8E98B0] block">
                                Mov / Alcance
                              </span>
                              <strong className="text-base font-black text-[#F3D58D] tabular-nums">
                                {selectedMonster.mov} / {selectedMonster.range}
                              </strong>
                            </div>
                            <Footprints size={16} className="text-[#D4AD65]/80 shrink-0" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* SECTION 2: CATALOGED SKILLS */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-black uppercase tracking-[0.12em] text-[#E5C27E] flex items-center gap-2">
                        <Zap size={14} className="text-[#D4AD65]" />
                        <span>Habilidades Catalogadas ({selectedMonster.skillIds.length})</span>
                      </h4>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                      {selectedMonster.skillIds.map((sId) => {
                        const skill = SKILLS[sId];
                        if (!skill) return null;

                        const bossPower =
                          STAGE_20_PLUS_BOSS_SKILL_POWERS[selectedMonster.typeId]?.[sId];
                        const effectivePower = bossPower ?? skill.power;
                        const effectiveDesc = bossPower
                          ? skill.description.replace(/\d+%/g, `${Math.round(bossPower * 100)}%`)
                          : skill.description;
                        const typeBadge = getSkillTypeBadge(skill);

                        return (
                          <article
                            key={sId}
                            className="rounded-2xl bg-[#121622]/90 border border-white/[0.08] p-4 flex flex-col justify-between gap-3.5 transition-colors hover:border-white/[0.16]"
                          >
                            <div className="space-y-2">
                              {/* Top Row: Name + Multiplier + Standardized Type Badge */}
                              <div className="flex items-start justify-between gap-2">
                                <h5 className="font-bold text-sm text-white leading-snug">
                                  {skill.name}
                                </h5>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {effectivePower > 0 && (
                                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30 tabular-nums whitespace-nowrap">
                                      {Math.round(effectivePower * 100)}%
                                    </span>
                                  )}
                                  <span
                                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border whitespace-nowrap ${typeBadge.className}`}
                                  >
                                    {typeBadge.label}
                                  </span>
                                </div>
                              </div>

                              {/* Full Description */}
                              <p className="text-xs text-[#B5BFD4] leading-relaxed">
                                {effectiveDesc}
                              </p>
                            </div>

                            {/* Technical Metadata Footer & Status Effect Highlights */}
                            <div className="space-y-2 pt-3 border-t border-white/[0.07]">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0A0D14]/90 border border-white/[0.07] text-[#C8D0E0] font-semibold tabular-nums">
                                  <Crosshair size={11} className="text-[#D4AD65]" />
                                  Alcance: {skill.rangeMin}-{skill.rangeMax}
                                </span>

                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0A0D14]/90 border border-white/[0.07] text-[#C8D0E0] font-semibold tabular-nums">
                                  <Clock size={11} className="text-[#F0B44D]" />
                                  Recarga: {skill.cooldownMax}T
                                </span>

                                {skill.aoeRadius > 0 && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold">
                                    <Maximize2 size={11} />
                                    {getAoELabel(skill)}
                                  </span>
                                )}
                              </div>

                              {(skill.statusEffect || skill.secondaryStatusEffect) && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {skill.statusEffect && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D4AD65]/10 border border-[#D4AD65]/30 text-[11px] font-semibold text-[#F3D58D]">
                                      <Sparkles size={11} className="text-[#D4AD65] shrink-0" />
                                      <span>{formatStatusEffectLabel(skill.statusEffect)}</span>
                                    </span>
                                  )}
                                  {skill.secondaryStatusEffect && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 border border-sky-400/30 text-[11px] font-semibold text-sky-300">
                                      <Sparkles size={11} className="text-sky-400 shrink-0" />
                                      <span>
                                        {formatStatusEffectLabel(skill.secondaryStatusEffect)}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>

                  {/* SECTION 3: POSSIBLE ITEM DROPS (CLEAN 2-ROW HEADER, ZERO OVERFLOW) */}
                  <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-black uppercase tracking-[0.12em] text-[#E5C27E] flex items-center gap-2">
                        <Package size={14} className="text-[#D4AD65]" />
                        <span>Possíveis Drops de Itens ({monsterDrops.length})</span>
                      </h4>
                      <span className="text-[11px] text-[#8E98B0] inline-flex items-center gap-1.5">
                        <Dice5 size={13} className="text-[#D4AD65]" />
                        <span>Chance de drop ponderada</span>
                      </span>
                    </div>

                    {monsterDrops.length === 0 ? (
                      <div className="p-5 rounded-2xl bg-[#121622]/85 border border-white/[0.08] text-center text-xs text-[#8E98B0]">
                        Nenhum item catalogado para esta criatura.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
                        {monsterDrops.map(({ item, chancePercent }) => {
                          const rarity = RARITY_INFO[item.rarity];
                          const category = CATEGORY_INFO[item.category];
                          const isDiscovered = discoveredItemSet.has(item.id);

                          return (
                            <article
                              key={item.id}
                              className="relative rounded-2xl bg-[#121622]/90 border border-white/[0.09] hover:border-[#D4AD65]/45 p-4 flex flex-col justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 overflow-hidden"
                            >
                              {/* Subtle rarity accent top line */}
                              <div
                                className="pointer-events-none absolute top-0 inset-x-0 h-[2px] opacity-75"
                                style={{
                                  background: `linear-gradient(90deg, transparent, ${rarity.color}, transparent)`,
                                }}
                              />

                              <div className="space-y-2.5">
                                {/* Row 1: Category (left) + Drop Chance % (right, never clipped) */}
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0A0D14]/90 border border-white/[0.08] text-[10px] font-bold text-[#B5BFD4] truncate">
                                    {getCategoryIcon(item.category, 11)}
                                    <span className="truncate">{category.label}</span>
                                  </span>

                                  <span
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black tabular-nums whitespace-nowrap shrink-0"
                                    style={{
                                      backgroundColor: `${rarity.color}1E`,
                                      color: rarity.color,
                                      border: `1px solid ${rarity.color}55`,
                                    }}
                                  >
                                    <Dice5 size={11} />
                                    <span>{chancePercent}%</span>
                                  </span>
                                </div>

                                {/* Row 2: Rarity-colored Item Name + Collection Status */}
                                <div className="space-y-1">
                                  <h5
                                    className="font-black text-sm leading-snug"
                                    style={{ color: rarity.color }}
                                  >
                                    {item.name}
                                  </h5>

                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span
                                      className="text-[10px] font-extrabold uppercase tracking-wider"
                                      style={{ color: rarity.color }}
                                    >
                                      {rarity.label}
                                    </span>
                                    <span className="text-white/20">•</span>
                                    {isDiscovered ? (
                                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                                        <CheckCircle2 size={11} /> Coletado
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-semibold text-[#7D87A0]">
                                        Não coletado
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Description with clean spacing */}
                                <p className="text-xs text-[#9EA8BE] leading-relaxed">
                                  {item.description}
                                </p>
                              </div>

                              {/* Item Stat Bonuses Footer */}
                              <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-white/[0.07] text-[10px] font-bold tabular-nums">
                                {item.stats.hp && (
                                  <span className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-300">
                                    +{item.stats.hp} HP
                                  </span>
                                )}
                                {item.stats.atk && (
                                  <span className="px-2 py-0.5 rounded-md bg-orange-500/10 border border-orange-500/25 text-orange-300">
                                    +{item.stats.atk} ATK
                                  </span>
                                )}
                                {item.stats.mag && (
                                  <span className="px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/25 text-purple-300">
                                    +{item.stats.mag} MAG
                                  </span>
                                )}
                                {item.stats.def && (
                                  <span className="px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/25 text-blue-300">
                                    +{item.stats.def} DEF
                                  </span>
                                )}
                                {item.stats.res && (
                                  <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/25 text-cyan-300">
                                    +{item.stats.res} RES
                                  </span>
                                )}
                                {item.stats.mov && (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
                                    +{item.stats.mov} MOV
                                  </span>
                                )}
                                {item.stats.range && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-300">
                                    +{item.stats.range} ALC
                                  </span>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
};

function getCategoryIcon(category: ItemCategory, size = 12) {
  switch (category) {
    case 'helmet':
      return <HardHat size={size} />;
    case 'chestplate':
      return <Shield size={size} />;
    case 'leggings':
      return <Layers size={size} />;
    case 'boots':
      return <Footprints size={size} />;
    case 'weapon':
      return <Swords size={size} />;
    case 'accessory':
      return <Gem size={size} />;
    default:
      return <Package size={size} />;
  }
}

function getAvatarIcon(key: string, size = 20) {
  switch (key) {
    case 'goblin':
    case 'abyssal_tentacle':
      return <Zap size={size} />;
    case 'orc':
    case 'cursed_blacksmith':
    case 'berserker_warrior':
    case 'war_bear':
      return <Hammer size={size} />;
    case 'spider':
    case 'mimic':
    case 'devourer_boss':
    case 'ash_specter':
    case 'lava_worm':
    case 'miasma_aberration':
    case 'living_nightmare':
    case 'doom_inquisitor':
      return <Skull size={size} />;
    case 'dark_mage':
    case 'volcanic_drake':
    case 'pyromancer':
    case 'ember_elemental':
    case 'cataclysm_avatar':
      return <Flame size={size} />;
    case 'spectral_wolf':
    case 'hell_hound':
    case 'thunder_wolf':
    case 'magma_lizard':
    case 'void_crawler':
      return <Footprints size={size} />;
    case 'basalt_golem':
    case 'steam_golem':
    case 'rune_construct':
    case 'iron_gargoyle':
    case 'megalith_guardian':
    case 'void_blob':
    case 'obsidian_colossus':
    case 'chaos_praetorian':
      return <Shield size={size} />;
    case 'thorn_witch':
    case 'storm_shaman':
    case 'cosmic_parasite':
    case 'glyph_weaver':
    case 'fate_scribe':
      return <Sparkles size={size} />;
    case 'fallen_knight':
    case 'rune_blade':
    case 'astral_stalker':
    case 'black_sun_templar':
    case 'twilight_reaper':
    case 'celestial_slayer':
      return <Swords size={size} />;
    case 'kobold_gunner':
    case 'steppe_hunter':
      return <Target size={size} />;
    case 'eclipse_herald':
    case 'madness_eye':
    case 'time_phantom_boss':
    case 'cosmic_time_worm_boss':
    case 'clockwork_guardian':
    case 'time_weaver':
    case 'gear_automaton':
    case 'temporal_hound':
    case 'cronos_cultist':
    case 'chronos_drake':
      return <Sun size={size} />;
    case 'dark_valkyrie':
    case 'fallen_seraph':
      return <Crosshair size={size} />;
    case 'abyssal_siren':
      return <Music size={size} />;
    case 'astaroth_boss':
    case 'malakor_final_boss':
    case 'glitch_kage_boss':
    case 'glitch_architect_boss':
      return <Crown size={size} />;
    case 'spectral_harbinger_boss':
    case 'void_leviathan_boss':
      return <Skull size={size} />;
    case 'forge_titan_boss':
      return <Flame size={size} />;
    case 'rune_master_boss':
    case 'glitch_pixel_wraith':
    case 'glitch_firewall_sentinel':
    case 'glitch_corrupt_drone':
    case 'glitch_binary_assassin':
    case 'glitch_error_weaver':
    case 'glitch_static_golem':
    case 'glitch_dead_pixel':
    case 'glitch_reboot_terminal':
    case 'orbe_era_abismo':
    case 'orbe_era_sangue':
    case 'orbe_era_vazio':
    case 'orbe_era_caos':
      return <Sparkles size={size} />;
    case 'valgar_butcher_boss':
      return <Hammer size={size} />;
    case 'venom_chimera_boss':
      return <Zap size={size} />;
    case 'quimera_leao':
      return <Flame size={size} />;
    case 'quimera_serpente':
      return <Zap size={size} />;
    case 'quimera_cabra':
      return <Shield size={size} />;
    case 'eclipse_knight_boss':
      return <Sun size={size} />;
    default:
      return <Skull size={size} />;
  }
}

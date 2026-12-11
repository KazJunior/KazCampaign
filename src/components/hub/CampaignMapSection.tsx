import React, { useState } from 'react';
import { LEVELS } from '../../data/levels';
import { CLASS_DEFINITIONS, CLASS_UNLOCK_CONDITIONS } from '../../data/units';
import type { ActiveAdventure } from '../../types/game';
import {
  Compass,
  Skull,
  Flame,
  CheckCircle2,
  Lock,
  Coins,
  Sparkles,
  Crown,
} from 'lucide-react';

interface CampaignMapSectionProps {
  activeAdventure?: ActiveAdventure | null;
  currentStageNum: number;
}

const ACT_TABS = [
  {
    id: 1 as const,
    label: 'Ato I (1-10)',
    shortLabel: 'Ato I',
    boss: 'Astaroth',
    range: [1, 10] as const,
    activeTabClass: 'bg-gradient-to-r from-emerald-500 to-teal-400 text-[#071310] shadow-md shadow-emerald-500/25',
    inactiveDotClass: 'bg-emerald-400',
    topLineClass: 'from-emerald-400/75 via-teal-400/60 to-transparent',
    barGradientClass: 'from-emerald-500 via-teal-400 to-cyan-300',
    accentTextClass: 'text-emerald-300',
    stageTintClass: 'bg-gradient-to-b from-emerald-950/45 via-[#141A29]/90 to-[#111522]/90 border-emerald-500/20 hover:border-emerald-400/45',
    subtitleTintClass: 'text-emerald-300/85',
  },
  {
    id: 2 as const,
    label: 'Ato II (11-20)',
    shortLabel: 'Ato II',
    boss: 'Vulcanus',
    range: [11, 20] as const,
    activeTabClass: 'bg-gradient-to-r from-orange-500 to-amber-400 text-[#190C05] shadow-md shadow-orange-500/25',
    inactiveDotClass: 'bg-orange-400',
    topLineClass: 'from-orange-500/75 via-amber-400/60 to-transparent',
    barGradientClass: 'from-orange-500 via-amber-400 to-yellow-300',
    accentTextClass: 'text-orange-300',
    stageTintClass: 'bg-gradient-to-b from-orange-950/40 via-[#171828]/90 to-[#121522]/90 border-orange-500/20 hover:border-orange-400/45',
    subtitleTintClass: 'text-orange-300/85',
  },
  {
    id: 3 as const,
    label: 'Ato III (21-30)',
    shortLabel: 'Ato III',
    boss: 'Valgar',
    range: [21, 30] as const,
    activeTabClass: 'bg-gradient-to-r from-sky-500 to-cyan-400 text-[#06131D] shadow-md shadow-sky-500/25',
    inactiveDotClass: 'bg-sky-400',
    topLineClass: 'from-sky-400/75 via-cyan-400/60 to-transparent',
    barGradientClass: 'from-sky-500 via-cyan-400 to-teal-300',
    accentTextClass: 'text-sky-300',
    stageTintClass: 'bg-gradient-to-b from-sky-950/45 via-[#13192B]/90 to-[#101522]/90 border-sky-500/20 hover:border-sky-400/45',
    subtitleTintClass: 'text-sky-300/85',
  },
  {
    id: 4 as const,
    label: 'Ato IV (31-40)',
    shortLabel: 'Ato IV',
    boss: 'Leviatã',
    range: [31, 40] as const,
    activeTabClass: 'bg-gradient-to-r from-indigo-500 to-blue-400 text-white shadow-md shadow-indigo-500/30',
    inactiveDotClass: 'bg-indigo-400',
    topLineClass: 'from-indigo-400/75 via-blue-400/60 to-transparent',
    barGradientClass: 'from-indigo-500 via-blue-400 to-cyan-300',
    accentTextClass: 'text-indigo-300',
    stageTintClass: 'bg-gradient-to-b from-indigo-950/50 via-[#14172C]/90 to-[#101422]/90 border-indigo-500/25 hover:border-indigo-400/50',
    subtitleTintClass: 'text-indigo-300/90',
  },
  {
    id: 5 as const,
    label: 'Ato V (41-50)',
    shortLabel: 'Ato V',
    boss: 'Malakor Supremo',
    range: [41, 50] as const,
    activeTabClass: 'bg-gradient-to-r from-purple-500 via-fuchsia-500 to-rose-500 text-white shadow-md shadow-fuchsia-500/30',
    inactiveDotClass: 'bg-fuchsia-400',
    topLineClass: 'from-purple-500/80 via-fuchsia-400/70 to-rose-500/60',
    barGradientClass: 'from-purple-500 via-fuchsia-400 to-rose-400',
    accentTextClass: 'text-fuchsia-300',
    stageTintClass: 'bg-gradient-to-b from-purple-950/50 via-[#18152C]/90 to-[#121322]/90 border-fuchsia-500/25 hover:border-fuchsia-400/50',
    subtitleTintClass: 'text-fuchsia-300/90',
  },
  {
    id: 'all' as const,
    label: 'Todas as Fases',
    shortLabel: 'Todas',
    boss: 'Campanha Completa',
    range: [1, 50] as const,
    activeTabClass: 'bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-[#120E05] shadow-md shadow-amber-500/25',
    inactiveDotClass: 'bg-amber-400',
    topLineClass: 'from-amber-400/75 via-violet-400/60 to-cyan-400/60',
    barGradientClass: 'from-amber-400 via-orange-400 to-emerald-400',
    accentTextClass: 'text-amber-300',
    stageTintClass: 'bg-gradient-to-b from-[#171C2E]/90 to-[#111522]/90 border-white/[0.10] hover:border-amber-400/35',
    subtitleTintClass: 'text-amber-300/85',
  },
];

function getActThemeForStage(stageId: number) {
  const actIdx = Math.min(4, Math.max(0, Math.ceil(stageId / 10) - 1));
  return ACT_TABS[actIdx];
}

export const CampaignMapSection: React.FC<CampaignMapSectionProps> = ({
  activeAdventure,
  currentStageNum,
}) => {
  const defaultAct =
    currentStageNum > 50 ? 1 : Math.min(5, Math.max(1, Math.ceil(currentStageNum / 10)));
  const [selectedAct, setSelectedAct] = useState<1 | 2 | 3 | 4 | 5 | 'all'>(
    defaultAct as 1 | 2 | 3 | 4 | 5
  );

  const selectedTab = ACT_TABS.find((t) => t.id === selectedAct) || ACT_TABS[0];

  const filteredLevels = LEVELS.filter((level) => {
    if (selectedAct === 'all') return true;
    return level.id >= selectedTab.range[0] && level.id <= selectedTab.range[1];
  });

  // Compute Act progress
  const totalInAct = filteredLevels.length;
  const completedInAct = activeAdventure
    ? filteredLevels.filter((lvl) => lvl.id < activeAdventure.currentLevelId).length
    : 0;
  const actProgressPct = totalInAct > 0 ? Math.round((completedInAct / totalInAct) * 100) : 0;

  return (
    <section aria-label="Mapa da Campanha" className="space-y-4">
      {/* Section Header + Act Progress Indicator */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-r from-[#141A2C]/90 via-[#141827]/90 to-[#16192C]/90 p-4 sm:p-5 space-y-4 shadow-xl shadow-black/30">
        <div className={`pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r ${selectedTab.topLineClass}`} />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass size={17} className={selectedTab.accentTextClass} />
              <h3 className="text-sm sm:text-base font-black uppercase tracking-[0.08em] text-white">
                Mapa da Campanha
              </h3>
              <span className="text-[11px] font-bold text-cyan-200 bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 rounded-md">
                50 Fases
              </span>
            </div>
            <p className="text-xs text-[#9EA8BE]">
              {selectedAct === 'all'
                ? 'Visão completa de todos os 5 atos da expedição.'
                : `${selectedTab.label} • Chefe do Ato: `}
              {selectedAct !== 'all' && (
                <span className={`font-bold ${selectedTab.accentTextClass}`}>{selectedTab.boss}</span>
              )}
            </p>
          </div>

          {/* Act Progress Bar */}
          <div className="w-full lg:w-72 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#A7B2C8]">
                {activeAdventure
                  ? `Progresso (${selectedTab.shortLabel})`
                  : 'Inicie a expedição para avançar'}
              </span>
              <span className={`font-extrabold tabular-nums ${selectedTab.accentTextClass}`}>
                {completedInAct}/{totalInAct} ({actProgressPct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#0A0D16] border border-white/[0.08] overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${selectedTab.barGradientClass} transition-all duration-300`}
                style={{ width: `${actProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Refined Biome-Colored Segmented Control / Act Tabs */}
        <div className="p-1 rounded-xl bg-[#0A0D16]/90 border border-white/[0.08] flex items-center gap-1 overflow-x-auto no-scrollbar">
          {ACT_TABS.map((tab) => {
            const isActive = selectedAct === tab.id;
            const isTabReached = tab.id === 'all' || tab.range[0] <= currentStageNum;

            return (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => setSelectedAct(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 shrink-0 flex-1 cursor-pointer ${
                  isActive
                    ? tab.activeTabClass
                    : isTabReached
                    ? 'text-[#C5CDE0] hover:text-white hover:bg-white/[0.06]'
                    : 'text-[#8490AC] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {!isActive && (
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${tab.inactiveDotClass}`} />
                )}
                {isActive && (tab.id === 5 ? <Skull size={13} /> : <Compass size={13} />)}
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Stage Cards Grid: 5 cols desktop, 2-3 tablet, 1-2 mobile */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {filteredLevels.map((level) => {
          const isPastStage = activeAdventure ? level.id < activeAdventure.currentLevelId : false;
          const isCurrentStage = activeAdventure
            ? level.id === activeAdventure.currentLevelId
            : level.id === 1;
          const isLocked = !isPastStage && !isCurrentStage;

          const unlockEntry = Object.entries(CLASS_UNLOCK_CONDITIONS).find(
            ([, cond]) => cond.requiredLevel === level.id
          );
          const unlockedClassName = unlockEntry
            ? CLASS_DEFINITIONS[unlockEntry[0]]?.name
            : null;

          const cleanStageName = level.name.includes('—')
            ? level.name.split('—')[1].trim()
            : level.name;

          const stageBiome = getActThemeForStage(level.id);

          // Determine distinct visual theme per stage state / tier + Act biome tint
          let cardStyle = `${stageBiome.stageTintClass} opacity-85 hover:opacity-100`;
          let topAccentClass = `bg-gradient-to-r ${stageBiome.topLineClass}`;

          if (isCurrentStage) {
            cardStyle =
              'bg-gradient-to-b from-[#2A263C] via-[#1C1F33] to-[#131726] border-amber-400 shadow-[0_0_28px_rgba(245,158,11,0.26)] ring-1 ring-amber-400/40 opacity-100';
            topAccentClass = 'bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400';
          } else if (isPastStage) {
            cardStyle =
              'bg-gradient-to-b from-emerald-950/60 via-[#121D24]/95 to-[#101622]/95 border-emerald-400/45 hover:border-emerald-300/70 opacity-95 hover:opacity-100';
            topAccentClass = 'bg-gradient-to-r from-emerald-400/80 via-teal-400/80 to-emerald-400/40';
          } else if (level.hasFinalBoss) {
            cardStyle =
              'bg-gradient-to-b from-[#2E163E]/95 via-[#1C152E]/95 to-[#131424]/95 border-fuchsia-500/55 hover:border-rose-400/75 shadow-lg shadow-purple-950/40 opacity-95 hover:opacity-100';
            topAccentClass = 'bg-gradient-to-r from-purple-500 via-fuchsia-400 to-rose-500';
          } else if (level.hasMiniBoss) {
            cardStyle =
              'bg-gradient-to-b from-[#2E1F14]/95 via-[#1C1826]/95 to-[#131522]/95 border-orange-400/50 hover:border-amber-300/75 shadow-md shadow-orange-950/30 opacity-95 hover:opacity-100';
            topAccentClass = 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-400';
          }

          return (
            <article
              key={level.id}
              className={`relative rounded-2xl border p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 overflow-hidden ${cardStyle}`}
            >
              {topAccentClass && (
                <div className={`pointer-events-none absolute top-0 inset-x-0 h-[2px] ${topAccentClass}`} />
              )}

              {/* Card Top & Content */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md border tabular-nums ${
                      isCurrentStage
                        ? 'bg-[#D4AD65]/20 text-[#F3D58D] border-[#D4AD65]/40'
                        : level.hasFinalBoss && isLocked
                        ? 'bg-purple-500/15 text-purple-200 border-purple-500/30'
                        : level.hasMiniBoss && isLocked
                        ? 'bg-amber-500/15 text-amber-200 border-amber-500/30'
                        : 'bg-[#0B0E16]/90 text-[#9EA8BE] border-white/[0.08]'
                    }`}
                  >
                    Fase {level.id}
                  </span>

                  {isPastStage ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/12 px-2 py-0.5 rounded-full border border-emerald-500/30">
                      <CheckCircle2 size={10} /> Concluída
                    </span>
                  ) : isCurrentStage ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#0D1018] bg-[#E5C27E] px-2 py-0.5 rounded-full shadow-sm">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0D1018] animate-pulse" />
                      Atual
                    </span>
                  ) : level.hasFinalBoss ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-rose-200 bg-gradient-to-r from-purple-600/30 to-rose-600/30 px-2 py-0.5 rounded-full border border-rose-400/40">
                      <Crown size={10} className="text-rose-300" /> BOSS
                    </span>
                  ) : level.hasMiniBoss ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/35">
                      <Flame size={10} /> MINI-BOSS
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#0B0E16]/80 border border-white/[0.06] text-[#6B7690]"
                      title={`Fase ${level.id} bloqueada`}
                    >
                      <Lock size={11} />
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <h4
                    className="font-bold text-[13px] text-[#F3F4F8] leading-snug line-clamp-1"
                    title={cleanStageName}
                  >
                    {cleanStageName}
                  </h4>
                  <p
                    className={`text-[11px] font-medium line-clamp-1 ${
                      level.hasFinalBoss
                        ? 'text-rose-300'
                        : level.hasMiniBoss
                        ? 'text-amber-300'
                        : isCurrentStage
                        ? 'text-amber-200'
                        : stageBiome.subtitleTintClass
                    }`}
                    title={level.subtitle}
                  >
                    {level.subtitle}
                  </p>
                </div>

                {unlockedClassName && (
                  <div className="inline-flex items-center gap-1.5 py-1 px-2 rounded-lg bg-gradient-to-r from-cyan-500/18 to-indigo-500/18 border border-cyan-400/40 text-[10px] font-bold text-cyan-200 max-w-full">
                    <Sparkles size={11} className="shrink-0 text-cyan-300" />
                    <span className="truncate">Libera {unlockedClassName}</span>
                  </div>
                )}
              </div>

              {/* Card Rewards Footer */}
              <div className="mt-4 pt-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2 text-[11px] font-semibold flex-wrap">
                <span className="inline-flex items-center gap-1 text-[#F0B44D] tabular-nums">
                  <Coins size={12} /> +{level.rewards.gold}
                </span>
                <span className="inline-flex items-center gap-1 text-[#C4A6FF] tabular-nums">
                  <Sparkles size={12} /> +{level.rewards.xpPerUnit} XP
                </span>
                {level.hasFinalBoss && (
                  <span
                    className="w-full inline-flex items-center justify-center gap-1 mt-1 py-0.5 px-2 rounded-md bg-gradient-to-r from-rose-500/20 via-amber-400/20 to-cyan-500/20 border border-fuchsia-400/35 text-[10px] font-black text-fuchsia-200"
                    title="Recompensa de Chefe: +2 Moedas Arco-Íris para a Loja de Skins"
                  >
                    <Sparkles size={10} className="text-amber-300" /> +2 Moedas Arco-Íris
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

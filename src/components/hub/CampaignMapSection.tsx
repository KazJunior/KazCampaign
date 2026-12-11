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
  { id: 1 as const, label: 'Ato I (1-10)', shortLabel: 'Ato I', boss: 'Astaroth', range: [1, 10] as const },
  { id: 2 as const, label: 'Ato II (11-20)', shortLabel: 'Ato II', boss: 'Vulcanus', range: [11, 20] as const },
  { id: 3 as const, label: 'Ato III (21-30)', shortLabel: 'Ato III', boss: 'Valgar', range: [21, 30] as const },
  { id: 4 as const, label: 'Ato IV (31-40)', shortLabel: 'Ato IV', boss: 'Leviatã', range: [31, 40] as const },
  { id: 5 as const, label: 'Ato V (41-50)', shortLabel: 'Ato V', boss: 'Malakor Supremo', range: [41, 50] as const },
  { id: 'all' as const, label: 'Todas as Fases', shortLabel: 'Todas', boss: 'Campanha Completa', range: [1, 50] as const },
];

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
      <div className="rounded-2xl border border-white/[0.08] bg-[#131723]/85 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Compass size={17} className="text-[#D4AD65]" />
              <h3 className="text-sm sm:text-base font-black uppercase tracking-[0.08em] text-white">
                Mapa da Campanha
              </h3>
              <span className="text-[11px] font-semibold text-[#8E98B0] bg-white/[0.04] border border-white/[0.07] px-2 py-0.5 rounded-md">
                50 Fases
              </span>
            </div>
            <p className="text-xs text-[#8E98B0]">
              {selectedAct === 'all'
                ? 'Visão completa de todos os 5 atos da expedição.'
                : `${selectedTab.label} • Chefe do Ato: `}
              {selectedAct !== 'all' && (
                <span className="text-[#E5C27E] font-semibold">{selectedTab.boss}</span>
              )}
            </p>
          </div>

          {/* Act Progress Bar */}
          <div className="w-full lg:w-72 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-[#9EA8BE]">
                {activeAdventure
                  ? `Progresso (${selectedTab.shortLabel})`
                  : 'Inicie a expedição para avançar'}
              </span>
              <span className="font-bold text-[#D4AD65] tabular-nums">
                {completedInAct}/{totalInAct} ({actProgressPct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#0B0E16] border border-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B88E43] via-[#D4AD65] to-[#F3D58D] transition-all duration-300"
                style={{ width: `${actProgressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Refined Segmented Control / Act Tabs */}
        <div className="p-1 rounded-xl bg-[#0B0E16]/90 border border-white/[0.07] flex items-center gap-1 overflow-x-auto no-scrollbar">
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
                    ? 'bg-[#D4AD65] text-[#0D1018] shadow-md shadow-[#D4AD65]/20'
                    : isTabReached
                    ? 'text-[#B5BFD4] hover:text-white hover:bg-white/[0.05]'
                    : 'text-[#6B7690] hover:text-[#A7B0C4] hover:bg-white/[0.03]'
                }`}
              >
                {tab.id === 5 ? <Skull size={13} /> : <Compass size={13} />}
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

          // Determine distinct visual theme per stage state / tier
          let cardStyle =
            'bg-[#131723]/80 border-white/[0.07] hover:border-white/[0.18] opacity-75 hover:opacity-100';
          let topAccentClass = '';

          if (isCurrentStage) {
            cardStyle =
              'bg-gradient-to-b from-[#21273A] to-[#151A28] border-[#D4AD65] shadow-[0_0_26px_rgba(212,173,101,0.18)] ring-1 ring-[#D4AD65]/30 opacity-100';
            topAccentClass = 'bg-gradient-to-r from-transparent via-[#E9C982] to-transparent';
          } else if (isPastStage) {
            cardStyle =
              'bg-[#131824]/90 border-emerald-500/35 hover:border-emerald-400/55 opacity-90 hover:opacity-100';
            topAccentClass = 'bg-gradient-to-r from-transparent via-emerald-400/60 to-transparent';
          } else if (level.hasFinalBoss) {
            cardStyle =
              'bg-gradient-to-b from-[#22162F]/95 via-[#181526]/95 to-[#121521]/95 border-purple-500/45 hover:border-rose-400/65 shadow-lg shadow-purple-950/30 opacity-95 hover:opacity-100';
            topAccentClass = 'bg-gradient-to-r from-purple-500/70 via-rose-500/80 to-purple-500/70';
          } else if (level.hasMiniBoss) {
            cardStyle =
              'bg-gradient-to-b from-[#231C18]/90 via-[#171925]/95 to-[#121622]/95 border-amber-500/40 hover:border-amber-400/65 opacity-90 hover:opacity-100';
            topAccentClass = 'bg-gradient-to-r from-transparent via-amber-400/75 to-transparent';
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
                        ? 'text-rose-300/90'
                        : level.hasMiniBoss
                        ? 'text-amber-300/90'
                        : 'text-[#D4AD65]/85'
                    }`}
                    title={level.subtitle}
                  >
                    {level.subtitle}
                  </p>
                </div>

                {unlockedClassName && (
                  <div className="inline-flex items-center gap-1.5 py-1 px-2 rounded-lg bg-[#D4AD65]/12 border border-[#D4AD65]/30 text-[10px] font-bold text-[#F3D58D] max-w-full">
                    <Sparkles size={11} className="shrink-0 text-[#D4AD65]" />
                    <span className="truncate">Libera {unlockedClassName}</span>
                  </div>
                )}
              </div>

              {/* Card Rewards Footer */}
              <div className="mt-4 pt-2.5 border-t border-white/[0.07] flex items-center justify-between gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 text-[#F0B44D] tabular-nums">
                  <Coins size={12} /> +{level.rewards.gold}
                </span>
                <span className="inline-flex items-center gap-1 text-[#C4A6FF] tabular-nums">
                  <Sparkles size={12} /> +{level.rewards.xpPerUnit} XP
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

import React from 'react';
import type { LevelConfig, PlayerProgress } from '../../types/game';
import { CLASS_DEFINITIONS } from '../../data/units';
import { getLineageById, DEFAULT_CLASS_LINEAGES } from '../../data/lineages';
import { ClassLineageAvatar } from '../ClassLineageAvatar';
import {
  Play,
  Shield,
  Users,
  Compass,
  Swords,
  Lock,
  Coins,
  Sparkles,
  Flame,
  AlertTriangle,
} from 'lucide-react';

interface HeroExpeditionCardProps {
  progress: PlayerProgress;
  currentStageNum: number;
  currentLevelInfo: LevelConfig;
  onStartAdventure: () => void;
  onContinueAdventure: () => void;
  onAbandonAdventure: () => void;
  onChangeParty: () => void;
}

export const HeroExpeditionCard: React.FC<HeroExpeditionCardProps> = ({
  progress,
  currentStageNum,
  currentLevelInfo,
  onStartAdventure,
  onContinueAdventure,
  onAbandonAdventure,
  onChangeParty,
}) => {
  const activeAdv = progress.activeAdventure;
  const partyClasses = activeAdv?.partyClasses || progress.selectedPartyClasses;
  const completedStages = activeAdv ? Math.max(0, activeAdv.currentLevelId - 1) : 0;
  const progressPercent = Math.min(100, Math.round((completedStages / 50) * 100));

  const handleAbandon = () => {
    if (
      confirm(
        `Deseja realmente abandonar a aventura atual na Fase ${currentStageNum}? O resultado será arquivado no Histórico e você poderá iniciar uma nova da Fase 1.`
      )
    ) {
      onAbandonAdventure();
    }
  };

  return (
    <section
      aria-label="Expedição Principal"
      className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-gradient-to-br from-[#181D2C]/95 via-[#131723]/95 to-[#0F131D]/95 p-5 sm:p-6 lg:p-7 shadow-2xl shadow-black/40 flex flex-col justify-between"
    >
      {/* Subtle Tactical Ambient Lighting */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#D4AD65]/[0.09] blur-3xl" />
      <div className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#D4AD65]/50 to-transparent" />

      {/* Top Hero Area */}
      <div className="relative z-10 space-y-5">
        {activeAdv ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AD65]/15 border border-[#D4AD65]/35 text-[#E5C27E] text-[11px] font-bold uppercase tracking-[0.1em]">
                <Swords size={13} />
                <span>
                  {activeAdv.battleState
                    ? `Batalha em Andamento • Turno ${activeAdv.battleState.turnNumber}`
                    : 'Expedição em Andamento'}
                </span>
              </div>

              <span className="text-xs font-bold text-[#9EA8BE] bg-white/[0.04] border border-white/[0.08] px-2.5 py-1 rounded-lg tabular-nums">
                Fase {currentStageNum} / 50
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                {activeAdv.battleState
                  ? `Retomar Batalha: Fase ${currentStageNum} de 50`
                  : `Próxima Batalha: Fase ${currentStageNum} de 50`}
              </h2>
              <p className="text-sm text-[#A7B0C4]">
                <span className="text-white/95 font-semibold">{currentLevelInfo.name}</span>
                <span className="mx-2 text-white/20">—</span>
                <span className="text-[#D4AD65] font-medium">{currentLevelInfo.subtitle}</span>
              </p>

              {/* Stage Meta & Progress Bar */}
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.07] text-[#F0B44D] font-bold tabular-nums">
                  <Coins size={13} /> +{currentLevelInfo.rewards.gold} Ouro
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.07] text-[#C4A6FF] font-bold tabular-nums">
                  <Sparkles size={13} /> +{currentLevelInfo.rewards.xpPerUnit} XP/herói
                </span>
                {currentLevelInfo.hasFinalBoss && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-300 font-bold uppercase text-[10px] tracking-wider">
                    <Flame size={12} /> Confronto com Boss
                  </span>
                )}
                {currentLevelInfo.hasMiniBoss && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 font-bold uppercase text-[10px] tracking-wider">
                    <Flame size={12} /> Mini-Boss
                  </span>
                )}
              </div>

              <div className="pt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#8E98B0]">
                  <span className="uppercase tracking-wider font-semibold">Avanço na Campanha</span>
                  <span className="font-bold text-[#D4AD65] tabular-nums">{progressPercent}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#B88E43] via-[#D4AD65] to-[#F3D58D] transition-all duration-300"
                    style={{ width: `${Math.max(4, progressPercent)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onContinueAdventure}
                className="flex-1 sm:flex-initial px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#E6C57E] via-[#D4AD65] to-[#B68B3C] hover:brightness-110 text-[#0D1018] font-black text-xs sm:text-sm uppercase tracking-[0.08em] flex items-center justify-center gap-2.5 shadow-[0_10px_28px_-6px_rgba(212,173,101,0.45)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <Play size={17} fill="currentColor" />
                <span>
                  {activeAdv.battleState
                    ? `Retomar Batalha (Fase ${currentStageNum})`
                    : `Continuar Aventura (Fase ${currentStageNum})`}
                </span>
              </button>

              <button
                type="button"
                onClick={handleAbandon}
                className="px-4 py-3.5 rounded-xl bg-white/[0.03] hover:bg-rose-500/10 border border-white/[0.08] hover:border-rose-500/40 text-[#9EA8BE] hover:text-rose-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
              >
                <AlertTriangle size={14} />
                <span>Abandonar</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4AD65]/12 border border-[#D4AD65]/30 text-[#E5C27E] text-[11px] font-bold uppercase tracking-[0.1em]">
                <Compass size={13} />
                <span>Modo Aventura Contínua</span>
              </div>
              <span className="text-[11px] font-semibold text-[#8E98B0]">
                Fase 1 → Fase 50 • Malakor Supremo
              </span>
            </div>

            <div className="space-y-2.5 max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                Pronto para Iniciar uma Nova Aventura?
              </h2>
              <p className="text-xs sm:text-sm text-[#A7B0C4] leading-relaxed">
                Conquiste as 50 fases em uma única expedição contínua. Se sua equipe cair, você reinicia na Fase 1 mantendo para sempre seu{' '}
                <span className="text-[#F0B44D] font-semibold">Ouro</span>,{' '}
                <span className="text-[#78A9FF] font-semibold">Classes Desbloqueadas</span>,{' '}
                <span className="text-[#E5C27E] font-semibold">Bestiário</span> e{' '}
                <span className="text-[#C4A6FF] font-semibold">Catálogo de Itens</span>.
              </p>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={onStartAdventure}
                className="w-full sm:w-auto px-7 py-4 rounded-xl bg-gradient-to-r from-[#E9C982] via-[#D4AD65] to-[#B68B3C] hover:brightness-110 text-[#0D1018] font-black text-xs sm:text-sm uppercase tracking-[0.09em] flex items-center justify-center gap-2.5 shadow-[0_12px_32px_-6px_rgba(212,173,101,0.48)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
              >
                <Play size={18} fill="currentColor" />
                <span>Iniciar Nova Aventura (Fase 1)</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Integrated Party Roster (4 Heroes) */}
      <div className="relative z-10 mt-6 pt-5 border-t border-white/[0.08] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#9EA8BE]">
              <Shield size={14} className="text-[#D4AD65]" />
              <span>{activeAdv ? 'Heróis Desta Expedição' : 'Equipe Selecionada (4 Heróis)'}</span>
            </span>

            {activeAdv && (
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#D4AD65]/90 bg-[#D4AD65]/10 border border-[#D4AD65]/25 px-2 py-0.5 rounded-full">
                <Lock size={10} /> Equipe travada
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onChangeParty}
            title={
              activeAdv
                ? 'Visualizar equipe e recrutar novas classes com ouro.'
                : 'Alterar composição da equipe de 4 heróis ou recrutar novas classes.'
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-[#D4AD65]/15 border border-white/[0.10] hover:border-[#D4AD65]/45 text-[#E5E8F0] hover:text-[#F7E3B5] text-xs font-bold transition-all duration-200 cursor-pointer"
          >
            <Users size={14} className="text-[#D4AD65]" />
            <span>{activeAdv ? 'Recrutar / Ver Equipe' : 'Alterar Equipe'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 min-[440px]:grid-cols-2 sm:grid-cols-4 gap-3">
          {partyClasses.map((cKey) => {
            const classDef = CLASS_DEFINITIONS[cKey];
            if (!classDef) return null;

            const uState = activeAdv
              ? activeAdv.unitsState[cKey] || progress.unitsState[cKey]
              : undefined;
            const linId =
              activeAdv?.partyLineages?.[cKey] ||
              progress.selectedPartyLineages?.[cKey] ||
              DEFAULT_CLASS_LINEAGES[cKey] ||
              'humano';
            const lin = getLineageById(linId);
            const displayLevel = activeAdv && uState ? uState.level : 1;

            return (
              <div
                key={cKey}
                className="group relative rounded-xl bg-[#0B0E16]/85 border border-white/[0.08] hover:border-[#D4AD65]/40 p-3 flex items-center gap-3 transition-all duration-200 hover:-translate-y-0.5 shadow-sm overflow-hidden"
              >
                <div
                  className="pointer-events-none absolute top-0 inset-x-0 h-[2px] opacity-65 group-hover:opacity-100 transition-opacity"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${classDef.color}, transparent)`,
                  }}
                />

                <div className="pl-1 py-0.5 shrink-0">
                  <ClassLineageAvatar
                    lineageId={linId}
                    classColor={classDef.color}
                    size="md"
                  >
                    <span className="text-[10px] font-black tracking-tight">Nv.{displayLevel}</span>
                  </ClassLineageAvatar>
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="font-bold text-xs text-[#F3F4F8] truncate" title={classDef.name}>
                    {classDef.name}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded border leading-none truncate max-w-full"
                      style={{
                        backgroundColor: `${lin.color}18`,
                        borderColor: `${lin.color}40`,
                        color: lin.color,
                      }}
                      title={`Linhagem ${lin.name}: ${lin.bonusDescription}`}
                    >
                      {lin.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#8E98B0] truncate">
                    {activeAdv && uState
                      ? `${uState.learnedSkillIds.length} Habilidades`
                      : 'Iniciará Nv. 1'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};


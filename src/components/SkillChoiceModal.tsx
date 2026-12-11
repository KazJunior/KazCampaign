import React, { useState, useEffect } from 'react';
import type { Skill, Unit } from '../types/game';
import {
  SKILLS,
  getEvolvedSkill,
  MAX_SKILL_LEVEL,
  getLearnableSkillsForClass,
  CLASS_MISSION_REWARD_SKILLS,
} from '../data/skills';
import { getAoELabel } from '../utils/pathfinding';
import { soundManager } from '../utils/audio';
import { LevelUpHeroHeader } from './levelup/LevelUpHeroHeader';
import {
  Sparkles,
  Swords,
  HeartPulse,
  Wand2,
  Target,
  Zap,
  Flame,
  Skull,
  RotateCcw,
  Footprints,
  ShieldCheck,
  Sun,
  TrendingUp,
  Rabbit,
  PawPrint,
  Clock,
  Crosshair,
  Maximize2,
  Droplet,
  ArrowRight,
} from 'lucide-react';

interface SkillChoiceModalProps {
  unit: Unit;
  unlockedClassSkillIds?: string[];
  onChooseSkill: (skill: Skill, isEvolution: boolean) => void;
  onSkip?: () => void;
  partyClasses?: string[];
  partyLineages?: Record<string, string>;
  equippedClassSkins?: Record<string, string>;
  queueRemaining?: number;
}

const CLICK_GUARD_MS = 320;

interface SemanticBadge {
  label: string;
  color: string;
  bg: string;
  border: string;
}

function getSkillSemanticBadge(skill: Skill): SemanticBadge {
  if (skill.damageType === 'healing') {
    return {
      label: 'Cura',
      color: '#34D399',
      bg: 'rgba(52, 211, 153, 0.14)',
      border: 'rgba(52, 211, 153, 0.35)',
    };
  }
  if (skill.category === 'defense') {
    return {
      label: 'Defesa',
      color: '#60A5FA',
      bg: 'rgba(96, 165, 250, 0.14)',
      border: 'rgba(96, 165, 250, 0.35)',
    };
  }
  if (skill.category === 'support' && skill.power === 0) {
    return {
      label: 'Suporte / Buff',
      color: '#38BDF8',
      bg: 'rgba(56, 189, 248, 0.14)',
      border: 'rgba(56, 189, 248, 0.35)',
    };
  }
  if (skill.damageType === 'magical') {
    return {
      label: 'Dano Mágico',
      color: '#C084FC',
      bg: 'rgba(192, 132, 252, 0.14)',
      border: 'rgba(192, 132, 252, 0.35)',
    };
  }
  return {
    label: 'Dano Físico',
    color: '#FB923C',
    bg: 'rgba(251, 146, 60, 0.14)',
    border: 'rgba(251, 146, 60, 0.35)',
  };
}

/**
 * Highlights numbers, multipliers, percentages and turn counts inside skill descriptions
 * so players can scan mechanical impact effortlessly.
 */
function renderHighlightedDescription(text: string): React.ReactNode {
  const regex = /(\+?-?\d+(?:[.,]\d+)?%|\bx\d+(?:[.,]\d+)?|\b\d+\s*(?:turnos?|casas?|alvos?|HP|ATK|MAG|DEF|RES)\b|\b\d+x\d+\b)/gi;
  const parts = text.split(regex);
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <span key={idx} className="font-bold text-[#F3D58D]">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function drawRandomSkills(unit: Unit, unlockedClassSkillIds: string[]): Skill[] {
  const currentSkills = unit.skills || [];
  if (currentSkills.length >= 5) return [];
  const learnedSet = new Set(currentSkills.map((s) => s.id));
  const classPoolIds = getLearnableSkillsForClass(unit.className, unlockedClassSkillIds);
  const available = classPoolIds
    .filter((id) => !learnedSet.has(id))
    .map((id) => SKILLS[id])
    .filter(Boolean);

  const shuffled = [...available];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 3);
}

export const SkillChoiceModal: React.FC<SkillChoiceModalProps> = ({
  unit,
  unlockedClassSkillIds = [],
  onChooseSkill,
  onSkip,
  partyClasses,
  partyLineages,
  equippedClassSkins,
  queueRemaining,
}) => {
  const currentSkills = unit.skills || [];
  const has5Skills = currentSkills.length >= 5;
  const transitionKey = `${unit.id}-skill-${unit.level}-${currentSkills.length}-${queueRemaining ?? 0}`;

  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);
  const [eligibleNewSkills] = useState<Skill[]>(() =>
    drawRandomSkills(unit, unlockedClassSkillIds)
  );
  const inputUnlocked = unlockedKey === transitionKey;

  // Brief safety guard (~320ms) on mount or hero/step change to prevent accidental double clicks
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setUnlockedKey(transitionKey);
    }, CLICK_GUARD_MS);
    return () => window.clearTimeout(timer);
  }, [transitionKey]);

  const handleChoose = (skill: Skill, isEvolution: boolean) => {
    if (!inputUnlocked) return;
    soundManager.playSelect();
    onChooseSkill(skill, isEvolution);
  };

  const isEvolutionMode = has5Skills || (eligibleNewSkills.length === 0 && currentSkills.length > 0);

  // 1. EVOLUTION MODE (5/5 skills or all learnable skills learned)
  if (isEvolutionMode) {
    const evolvableSkills = currentSkills.filter((s) => (s.level || 1) < MAX_SKILL_LEVEL);

    if (evolvableSkills.length === 0) {
      return (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-none font-sans"
          role="dialog"
          aria-modal="true"
        >
          <div
            key={transitionKey}
            className="animate-level-up-enter bg-[#0D1018] border border-white/[0.11] rounded-2xl sm:rounded-3xl p-5 sm:p-6 max-w-2xl w-full shadow-2xl text-[#F3F4F8] space-y-5"
          >
            <LevelUpHeroHeader
              unit={unit}
              stepNumber={2}
              stepLabel="Nível Máximo"
              partyClasses={partyClasses}
              partyLineages={partyLineages}
              equippedClassSkins={equippedClassSkins}
              queueRemaining={queueRemaining}
            />

            <div className="rounded-2xl bg-[#121622] border border-white/[0.08] p-6 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AD65]/15 border border-[#D4AD65]/35 text-[#F3D58D] text-xs font-bold uppercase tracking-wider">
                <Zap size={14} /> Maestria Completa
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white">
                Todas as habilidades de {unit.name} atingiram o Nv. {MAX_SKILL_LEVEL}!
              </h3>
              <p className="text-xs text-[#9EA8BE]">
                Não há mais evoluções de habilidade disponíveis para este herói.
              </p>
              <button
                id="skill-choice-skip"
                type="button"
                disabled={!inputUnlocked}
                onClick={() => {
                  if (!inputUnlocked) return;
                  onSkip?.();
                }}
                className="mt-2 px-8 py-2.5 rounded-xl bg-gradient-to-r from-[#E9C982] via-[#D4AD65] to-[#B68B3C] hover:brightness-110 text-[#0D1018] font-black text-xs uppercase tracking-wider cursor-pointer transition-all"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      );
    }

    const evolveGridCols =
      evolvableSkills.length === 1
        ? 'grid-cols-1 max-w-md mx-auto'
        : evolvableSkills.length === 2
        ? 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto'
        : evolvableSkills.length === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : evolvableSkills.length === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5';

    return (
      <div
        className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label={`Evolua 1 Habilidade de ${unit.name}`}
      >
        <div
          key={transitionKey}
          className="animate-level-up-enter bg-[#0D1018] border border-white/[0.11] rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-6xl w-full shadow-2xl shadow-black/80 text-[#F3F4F8] space-y-5 my-auto max-h-[92vh] overflow-y-auto"
        >
          {/* Shared Hero Spotlight Header */}
          <LevelUpHeroHeader
            unit={unit}
            stepNumber={2}
            stepLabel="Evolução de Habilidade (5/5)"
            subtitle="Seu herói atingiu o limite de 5 habilidades. Escolha uma para evoluir permanentemente."
            partyClasses={partyClasses}
            partyLineages={partyLineages}
            equippedClassSkins={equippedClassSkins}
            queueRemaining={queueRemaining}
          />

          {/* Evolvable Skills Grid */}
          <div
            className={`grid ${evolveGridCols} gap-3.5 sm:gap-4 items-stretch transition-opacity duration-200 ${
              inputUnlocked ? 'opacity-100' : 'opacity-85 pointer-events-none'
            }`}
          >
            {evolvableSkills.map((skill) => {
              const currentLvl = skill.level || 1;
              const nextLvl = currentLvl + 1;
              const evolved = getEvolvedSkill(skill, nextLvl);
              const semantic = getSkillSemanticBadge(skill);
              const isHeal = skill.damageType === 'healing';

              const isRestrictedCooldown =
                skill.damageType === 'healing' ||
                skill.id === 'cura' ||
                skill.id.includes('cura') ||
                skill.statusEffect?.type === 'shield' ||
                skill.statusEffect?.type === 'taunt' ||
                skill.secondaryStatusEffect?.type === 'taunt' ||
                skill.casterStatusEffect?.type === 'taunt' ||
                skill.statusEffect?.type === 'stun' ||
                skill.secondaryStatusEffect?.type === 'stun' ||
                skill.casterStatusEffect?.type === 'stun';

              const effectiveEvolvedCd = isRestrictedCooldown
                ? Math.max(skill.cooldownMax, evolved.cooldownMax)
                : evolved.cooldownMax;

              return (
                <article
                  key={skill.id}
                  className="group relative rounded-2xl border border-white/[0.09] hover:border-[#D4AD65]/65 bg-[#121622]/95 p-4 flex flex-col justify-between gap-4 transition-all duration-200 hover:-translate-y-1 shadow-xl overflow-hidden"
                >
                  <div
                    className="pointer-events-none absolute top-0 inset-x-0 h-[2px] opacity-55 group-hover:opacity-100 transition-opacity"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${semantic.color}, transparent)`,
                    }}
                  />

                  <div className="space-y-3">
                    {/* Header: Icon + Level Upgrade Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                        style={{
                          backgroundColor: semantic.bg,
                          borderColor: semantic.border,
                          color: semantic.color,
                        }}
                      >
                        {getSkillIcon(skill.iconName, 21)}
                      </div>

                      <div className="flex flex-col items-end gap-1">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-[#D4AD65]/15 border border-[#D4AD65]/40 text-[#F3D58D] tabular-nums">
                          <span>Nv.{currentLvl}</span>
                          <TrendingUp size={10} className="text-emerald-400" />
                          <span className="text-emerald-300">
                            Nv.{nextLvl}/{MAX_SKILL_LEVEL}
                          </span>
                        </span>
                        <span
                          className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border"
                          style={{
                            backgroundColor: semantic.bg,
                            borderColor: semantic.border,
                            color: semantic.color,
                          }}
                        >
                          {semantic.label}
                        </span>
                      </div>
                    </div>

                    {/* Title & Complete Evolved Description */}
                    <div className="space-y-1.5">
                      <h3 className="font-black text-sm text-white group-hover:text-[#F3D58D] transition-colors leading-snug">
                        {skill.name}
                      </h3>
                      <p className="text-xs text-[#B5BFD4] leading-relaxed">
                        {renderHighlightedDescription(evolved.description)}
                      </p>
                    </div>
                  </div>

                  {/* Evolution Diff + CTA */}
                  <div className="space-y-3 pt-3 border-t border-white/[0.08]">
                    <div className="space-y-1.5 text-[11px]">
                      {skill.power > 0 && (
                        <div className="rounded-lg bg-[#0A0D14]/90 border border-white/[0.06] px-2.5 py-1.5 flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[#8E98B0] font-semibold">Poder</span>
                          <span className="inline-flex items-center gap-1 font-bold">
                            <span className={isHeal ? 'text-emerald-400/80' : 'text-[#9EA8BE]'}>
                              x{skill.power}
                            </span>
                            <ArrowRight size={11} className="text-[#6B7690]" />
                            <strong className="text-emerald-300">x{evolved.power}</strong>
                          </span>
                        </div>
                      )}

                      {skill.alchemistMixture && (
                        <div className="rounded-lg bg-[#0A0D14]/90 border border-white/[0.06] px-2.5 py-1.5 flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[#8E98B0] font-semibold">Frasco</span>
                          <span className="inline-flex items-center gap-1 font-bold">
                            <span className="text-emerald-400/80">
                              +{skill.alchemistMixture.damageBonusPercent}%
                            </span>
                            <ArrowRight size={11} className="text-[#6B7690]" />
                            <strong className="text-emerald-300">
                              +{evolved.alchemistMixture?.damageBonusPercent}%
                            </strong>
                          </span>
                        </div>
                      )}

                      <div className="rounded-lg bg-[#0A0D14]/90 border border-white/[0.06] px-2.5 py-1.5 flex items-center justify-between gap-2 tabular-nums">
                        <span className="text-[#8E98B0] font-semibold">Recarga</span>
                        <span className="font-bold text-[#D7DCE8]">
                          {skill.cooldownMax}T
                          {effectiveEvolvedCd < skill.cooldownMax ? (
                            <strong className="text-emerald-300">
                              {' '}
                              → {effectiveEvolvedCd}T (-1T)
                            </strong>
                          ) : (
                            <span className="text-[#7D87A0] font-medium"> (igual)</span>
                          )}
                        </span>
                      </div>

                      {skill.statusEffect && (
                        <div className="rounded-lg bg-[#0A0D14]/90 border border-white/[0.06] px-2.5 py-1.5 flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[#8E98B0] font-semibold">Efeito</span>
                          <span className="inline-flex items-center gap-1 font-bold text-sky-300">
                            <span>+{skill.statusEffect.value}</span>
                            <ArrowRight size={11} className="text-[#6B7690]" />
                            <strong>+{evolved.statusEffect?.value}</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!inputUnlocked}
                      onClick={() => handleChoose(skill, true)}
                      className="w-full py-2.5 px-3 rounded-xl bg-[#D4AD65]/15 hover:bg-gradient-to-r hover:from-[#E9C982] hover:via-[#D4AD65] hover:to-[#B68B3C] border border-[#D4AD65]/50 hover:border-transparent text-[#F7E3B5] hover:text-[#0D1018] font-black text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer group-hover:shadow-[0_8px_22px_-6px_rgba(212,173,101,0.45)]"
                    >
                      <Zap size={14} />
                      <span>Evoluir Nv. {nextLvl}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Edge-case fallback
  if (eligibleNewSkills.length === 0) {
    return null;
  }

  // 2. LEARNING NEW SKILL MODE (< 5 skills)
  const learnGridCols =
    eligibleNewSkills.length === 1
      ? 'grid-cols-1 max-w-md mx-auto'
      : eligibleNewSkills.length === 2
      ? 'grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto'
      : 'grid-cols-1 md:grid-cols-3';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Escolha 1 Nova Habilidade para ${unit.name}`}
    >
      <div
        key={transitionKey}
        className="animate-level-up-enter bg-[#0D1018] border border-white/[0.11] rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-5xl w-full shadow-2xl shadow-black/80 text-[#F3F4F8] space-y-5 my-auto max-h-[92vh] overflow-y-auto"
      >
        {/* Shared Hero Spotlight Header */}
        <LevelUpHeroHeader
          unit={unit}
          stepNumber={2}
          stepLabel={`Nova Habilidade (Slot ${currentSkills.length + 1}/5)`}
          subtitle="Escolha 1 das opções sorteadas abaixo para adicionar permanentemente ao arsenal deste herói."
          partyClasses={partyClasses}
          partyLineages={partyLineages}
          equippedClassSkins={equippedClassSkins}
          queueRemaining={queueRemaining}
        />

        {/* Skill Cards Grid */}
        <div
          className={`grid ${learnGridCols} gap-4 sm:gap-5 items-stretch transition-opacity duration-200 ${
            inputUnlocked ? 'opacity-100' : 'opacity-85 pointer-events-none'
          }`}
        >
          {eligibleNewSkills.map((skill) => {
            const semantic = getSkillSemanticBadge(skill);
            const isPassive = skill.category === 'passive';
            const isMissionReward = Boolean(
              CLASS_MISSION_REWARD_SKILLS[unit.className]?.includes(skill.id)
            );
            const isHeal = skill.damageType === 'healing';

            return (
              <article
                key={skill.id}
                className="group relative rounded-2xl border border-white/[0.09] hover:border-[#D4AD65]/70 bg-[#121622]/95 p-5 flex flex-col justify-between gap-5 transition-all duration-200 hover:-translate-y-1 shadow-xl overflow-hidden"
              >
                {/* Semantic top hairline */}
                <div
                  className="pointer-events-none absolute top-0 inset-x-0 h-[2px] opacity-60 group-hover:opacity-100 transition-opacity"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${semantic.color}, transparent)`,
                  }}
                />

                <div className="space-y-4">
                  {/* 1. Card Header: Framed Icon + Title + Category/Type Badges */}
                  <div className="flex items-start gap-3.5">
                    <div
                      className="w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                      style={{
                        backgroundColor: semantic.bg,
                        borderColor: semantic.border,
                        color: semantic.color,
                      }}
                    >
                      {getSkillIcon(skill.iconName, 23)}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="font-black text-base text-white group-hover:text-[#F3D58D] transition-colors leading-snug">
                        {skill.name}
                      </h3>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.09] text-[#B5BFD4]">
                          {isPassive ? 'Passiva' : 'Ativa'}
                        </span>

                        <span
                          className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border"
                          style={{
                            backgroundColor: semantic.bg,
                            borderColor: semantic.border,
                            color: semantic.color,
                          }}
                        >
                          {semantic.label}
                        </span>

                        {isMissionReward && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-300 border border-amber-400/35">
                            <Sparkles size={10} /> Missão
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 2. Compact Technical Metadata Bar */}
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    {skill.power > 0 && (
                      <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.06] px-3 py-2 flex items-center justify-between gap-1.5">
                        <span className="text-[#8E98B0] font-semibold flex items-center gap-1">
                          <Zap size={11} style={{ color: semantic.color }} />
                          <span>Poder</span>
                        </span>
                        <strong
                          className="font-black tabular-nums"
                          style={{ color: isHeal ? '#34D399' : semantic.color }}
                        >
                          x{skill.power}
                        </strong>
                      </div>
                    )}

                    <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.06] px-3 py-2 flex items-center justify-between gap-1.5">
                      <span className="text-[#8E98B0] font-semibold flex items-center gap-1">
                        <Clock size={11} className="text-[#F0B44D]" />
                        <span>Recarga</span>
                      </span>
                      <strong className="font-black text-[#F3F4F8] tabular-nums">
                        {skill.cooldownMax === 0 ? '0T' : `${skill.cooldownMax}T`}
                      </strong>
                    </div>

                    <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.06] px-3 py-2 flex items-center justify-between gap-1.5">
                      <span className="text-[#8E98B0] font-semibold flex items-center gap-1">
                        <Crosshair size={11} className="text-[#D4AD65]" />
                        <span>Alcance</span>
                      </span>
                      <strong className="font-black text-[#F3F4F8] tabular-nums">
                        {skill.rangeMax === 0
                          ? 'Próprio'
                          : skill.rangeMax === 1
                          ? '1 casa'
                          : `${skill.rangeMax} casas`}
                      </strong>
                    </div>

                    <div className="rounded-xl bg-[#0A0D14]/90 border border-white/[0.06] px-3 py-2 flex items-center justify-between gap-1.5">
                      <span className="text-[#8E98B0] font-semibold flex items-center gap-1">
                        <Maximize2 size={11} className="text-sky-400" />
                        <span>Área</span>
                      </span>
                      <strong className="font-bold text-sky-300 truncate" title={getAoELabel(skill)}>
                        {getAoELabel(skill)}
                      </strong>
                    </div>

                    {typeof skill.hpCostPercent === 'number' && skill.hpCostPercent > 0 && (
                      <div className="col-span-2 rounded-xl bg-rose-500/[0.08] border border-rose-500/25 px-3 py-1.5 flex items-center justify-between gap-1.5">
                        <span className="text-rose-300 font-semibold flex items-center gap-1">
                          <Droplet size={11} />
                          <span>Custo de Vida</span>
                        </span>
                        <strong className="font-black text-rose-300 tabular-nums">
                          {skill.hpCostPercent}% HP atual
                        </strong>
                      </div>
                    )}
                  </div>

                  {/* 3. Full Description (No line-clamp cutoff) */}
                  <div className="rounded-xl bg-[#0B0E16]/70 border border-white/[0.05] p-3.5">
                    <p className="text-xs sm:text-[13px] text-[#CBD3E3] leading-relaxed">
                      {renderHighlightedDescription(skill.description)}
                    </p>
                  </div>
                </div>

                {/* 4. Footer CTA */}
                <div className="pt-2 border-t border-white/[0.07]">
                  <button
                    type="button"
                    disabled={!inputUnlocked}
                    onClick={() => handleChoose(skill, false)}
                    className="w-full py-3 px-4 rounded-xl bg-[#D4AD65]/15 hover:bg-gradient-to-r hover:from-[#E9C982] hover:via-[#D4AD65] hover:to-[#B68B3C] border border-[#D4AD65]/50 hover:border-transparent text-[#F7E3B5] hover:text-[#0D1018] font-black text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer group-hover:shadow-[0_10px_24px_-6px_rgba(212,173,101,0.45)] active:scale-[0.99]"
                  >
                    <Sparkles size={15} />
                    <span>Aprender Habilidade</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};

function getSkillIcon(iconName: string, size = 20) {
  switch (iconName) {
    case 'Sword':
    case 'Swords':
      return <Swords size={size} />;
    case 'Shield':
    case 'ShieldCheck':
      return <ShieldCheck size={size} />;
    case 'Target':
    case 'Crosshair':
      return <Target size={size} />;
    case 'Wand2':
      return <Wand2 size={size} />;
    case 'HeartPulse':
    case 'Heart':
      return <HeartPulse size={size} />;
    case 'Zap':
      return <Zap size={size} />;
    case 'Flame':
      return <Flame size={size} />;
    case 'Skull':
      return <Skull size={size} />;
    case 'RotateCcw':
      return <RotateCcw size={size} />;
    case 'Footprints':
      return <Footprints size={size} />;
    case 'Rabbit':
      return <Rabbit size={size} />;
    case 'PawPrint':
      return <PawPrint size={size} />;
    default:
      return <Sun size={size} />;
  }
}

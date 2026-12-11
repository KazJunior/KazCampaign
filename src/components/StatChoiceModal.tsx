import React, { useState, useEffect } from 'react';
import type { StatType, Unit } from '../types/game';
import { CLASS_DEFINITIONS } from '../data/units';
import {
  Heart,
  Swords,
  Wand2,
  Shield,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Star,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import { LevelUpHeroHeader } from './levelup/LevelUpHeroHeader';

interface StatChoiceModalProps {
  unit: Unit;
  newLevel: number;
  onChooseStat: (stat: StatType) => void;
  partyClasses?: string[];
  partyLineages?: Record<string, string>;
  equippedClassSkins?: Record<string, string>;
  queueRemaining?: number;
}

const CLICK_GUARD_MS = 320;

export const StatChoiceModal: React.FC<StatChoiceModalProps> = ({
  unit,
  newLevel,
  onChooseStat,
  partyClasses,
  partyLineages,
  equippedClassSkins,
  queueRemaining,
}) => {
  const transitionKey = `${unit.id}-stat-${newLevel}-${queueRemaining ?? 0}`;
  const [unlockedKey, setUnlockedKey] = useState<string | null>(null);
  const [hoveredStat, setHoveredStat] = useState<StatType | null>(null);
  const inputUnlocked = unlockedKey === transitionKey;

  // Brief safety guard (~320ms) on hero/step change to prevent accidental double-click picks
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setUnlockedKey(transitionKey);
    }, CLICK_GUARD_MS);
    return () => window.clearTimeout(timer);
  }, [transitionKey]);

  const isSkillMilestone = newLevel % 3 === 0;
  const classDef = CLASS_DEFINITIONS[unit.className];

  // Subtle non-blocking affinity cue to help prevent upgrading the wrong offensive stat
  const primaryAffinityStat: StatType | null = (() => {
    const atkScore = unit.atk + (classDef?.statGrowth.atk || 0) * 4;
    const magScore = unit.mag + (classDef?.statGrowth.mag || 0) * 4;
    if (atkScore >= magScore * 1.45) return 'atk';
    if (magScore >= atkScore * 1.45) return 'mag';
    if (classDef?.role.toLowerCase().includes('tanque')) return 'hp';
    return null;
  })();

  const handleSelect = (stat: StatType) => {
    if (!inputUnlocked) return;
    soundManager.playSelect();
    onChooseStat(stat);
  };

  const statOptions: {
    type: StatType;
    shortLabel: string;
    label: string;
    gainText: string;
    currentValue: number;
    newValue: number;
    description: string;
    icon: React.ReactNode;
    color: string;
  }[] = [
    {
      type: 'hp',
      shortLabel: 'HP',
      label: 'Vida Máxima',
      gainText: '+15 HP',
      currentValue: unit.maxHp,
      newValue: unit.maxHp + 15,
      description: 'Amplia sua vida máxima para resistir a mais ataques.',
      icon: <Heart size={20} />,
      color: '#F43F5E',
    },
    {
      type: 'atk',
      shortLabel: 'ATK',
      label: 'Ataque Físico',
      gainText: '+3 ATK',
      currentValue: unit.atk,
      newValue: unit.atk + 3,
      description: 'Aumenta o dano de ataques básicos e golpes físicos.',
      icon: <Swords size={20} />,
      color: '#F97316',
    },
    {
      type: 'mag',
      shortLabel: 'MAG',
      label: 'Poder Mágico',
      gainText: '+3 MAG',
      currentValue: unit.mag,
      newValue: unit.mag + 3,
      description: 'Amplifica o poder de magias, feitiços e curas arcanas.',
      icon: <Wand2 size={20} />,
      color: '#A855F7',
    },
    {
      type: 'def',
      shortLabel: 'DEF',
      label: 'Defesa Física',
      gainText: '+3 DEF',
      currentValue: unit.def,
      newValue: unit.def + 3,
      description: 'Reduz o dano recebido de ataques físicos e projéteis.',
      icon: <Shield size={20} />,
      color: '#3B82F6',
    },
    {
      type: 'res',
      shortLabel: 'RES',
      label: 'Resistência Mágica',
      gainText: '+3 RES',
      currentValue: unit.res,
      newValue: unit.res + 3,
      description: 'Reduz o dano recebido de magias, chamas e venenos.',
      icon: <ShieldCheck size={20} />,
      color: '#06B6D4',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Evolua um Atributo de ${unit.name}`}
    >
      <div
        key={transitionKey}
        className="animate-level-up-enter bg-[#0D1018] border border-white/[0.11] rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-5xl w-full shadow-2xl shadow-black/80 text-[#F3F4F8] space-y-4 sm:space-y-5 my-auto max-h-[92vh] overflow-y-auto relative"
      >
        {/* Shared Hero Spotlight Header */}
        <LevelUpHeroHeader
          unit={unit}
          stepNumber={1}
          stepLabel="Atributo"
          previousLevel={Math.max(1, newLevel - 1)}
          newLevel={newLevel}
          subtitle="Escolha qual atributo fortalecer permanentemente para este herói."
          partyClasses={partyClasses}
          partyLineages={partyLineages}
          equippedClassSkins={equippedClassSkins}
          queueRemaining={queueRemaining}
        />

        {/* Skill Milestone Notice (every 3 levels) */}
        {isSkillMilestone && (
          <div className="rounded-xl bg-purple-500/10 border border-purple-400/35 px-4 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-purple-200">
            <Sparkles size={14} className="text-purple-300 shrink-0" />
            <span>
              Marco de Habilidade atingido!{' '}
              {(unit.skills || []).length < 5
                ? 'Na Etapa 2, você escolherá 1 Nova Habilidade.'
                : 'Na Etapa 2, você poderá evoluir 1 Habilidade existente.'}
            </span>
          </div>
        )}

        {/* 5 Stat Cards Grid */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4 items-stretch transition-opacity duration-200 ${
            inputUnlocked ? 'opacity-100' : 'opacity-85 pointer-events-none'
          }`}
        >
          {statOptions.map((stat) => {
            const isAffinity = primaryAffinityStat === stat.type;
            const isHovered = hoveredStat === stat.type;

            return (
              <div
                key={stat.type}
                role="button"
                tabIndex={0}
                onClick={() => handleSelect(stat.type)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelect(stat.type);
                  }
                }}
                onMouseEnter={() => setHoveredStat(stat.type)}
                onMouseLeave={() => setHoveredStat((prev) => (prev === stat.type ? null : prev))}
                className="group relative rounded-2xl border bg-[#121622]/90 p-4 flex flex-col justify-between gap-4 transition-all duration-200 cursor-pointer hover:-translate-y-1 overflow-hidden focus:outline-none"
                style={{
                  borderColor: isHovered
                    ? `${stat.color}AA`
                    : isAffinity
                    ? `${stat.color}4A`
                    : 'rgba(255,255,255,0.08)',
                  boxShadow: isHovered
                    ? `0 14px 30px -12px ${stat.color}40`
                    : isAffinity
                    ? `0 0 18px -6px ${stat.color}25`
                    : undefined,
                }}
              >
                {/* Top subtle accent hairline */}
                <div
                  className="pointer-events-none absolute top-0 inset-x-0 h-[2px] transition-opacity duration-200"
                  style={{
                    opacity: isHovered ? 1 : isAffinity ? 0.7 : 0.25,
                    background: `linear-gradient(90deg, transparent, ${stat.color}, transparent)`,
                  }}
                />

                {/* Top: Icon + Gain Pill + Optional Affinity Tag */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                      style={{
                        backgroundColor: `${stat.color}16`,
                        borderColor: `${stat.color}38`,
                        color: stat.color,
                      }}
                    >
                      {stat.icon}
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span
                        className="text-[11px] font-black px-2.5 py-0.5 rounded-full border tabular-nums"
                        style={{
                          backgroundColor: `${stat.color}18`,
                          borderColor: `${stat.color}45`,
                          color: stat.color,
                        }}
                      >
                        {stat.gainText}
                      </span>

                      {isAffinity && (
                        <span
                          className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D4AD65]/15 border border-[#D4AD65]/35 text-[#F3D58D]"
                          title={`Atributo com forte afinidade natural para ${unit.name}`}
                        >
                          <Star size={9} fill="currentColor" />
                          <span>Afinidade</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Complete 2-line Description (no truncation) */}
                  <div className="space-y-1.5">
                    <h3 className="font-black text-sm text-white leading-tight flex items-center gap-1.5">
                      <span>{stat.label}</span>
                      <span className="text-[10px] font-bold text-[#7D87A0]">
                        ({stat.shortLabel})
                      </span>
                    </h3>
                    <p className="text-xs text-[#9EA8BE] leading-relaxed">
                      {stat.description}
                    </p>
                  </div>
                </div>

                {/* Bottom: Clean Single-Line Progression + Refined Action Button */}
                <div className="space-y-3 pt-3 border-t border-white/[0.07]">
                  <div className="flex items-center justify-center gap-2 rounded-xl bg-[#0A0D14]/90 border border-white/[0.06] py-2 px-3 tabular-nums">
                    <span className="text-sm font-bold text-[#8E98B0]">{stat.currentValue}</span>
                    <ArrowRight size={14} className="text-[#6B7690] shrink-0" />
                    <span
                      className="text-base font-black"
                      style={{ color: stat.color }}
                    >
                      {stat.newValue}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={!inputUnlocked}
                    className="w-full py-2.5 px-3 rounded-xl font-black text-xs uppercase tracking-[0.08em] border transition-all duration-200 cursor-pointer"
                    style={
                      isHovered
                        ? {
                            backgroundColor: stat.color,
                            borderColor: stat.color,
                            color: '#0B0E16',
                            boxShadow: `0 6px 20px -4px ${stat.color}70`,
                          }
                        : {
                            backgroundColor: `${stat.color}14`,
                            borderColor: `${stat.color}48`,
                            color: stat.color,
                          }
                    }
                  >
                    Evoluir
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

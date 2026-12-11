import React from 'react';
import type { Unit } from '../../types/game';
import { CLASS_DEFINITIONS } from '../../data/units';
import { getLineageById, DEFAULT_CLASS_LINEAGES } from '../../data/lineages';
import { getEquippedSkin } from '../../data/classQuests';
import { ClassLineageAvatar } from '../ClassLineageAvatar';
import { getClassIcon } from '../party/classIcons';
import {
  ArrowUpRight,
  ChevronUp,
  Sparkles,
  Heart,
  Swords,
  Wand2,
  Shield,
  ShieldCheck,
} from 'lucide-react';

export interface LevelUpHeroHeaderProps {
  unit: Unit;
  stepNumber: 1 | 2;
  stepLabel: string;
  previousLevel?: number;
  newLevel?: number;
  subtitle?: string;
  partyClasses?: string[];
  partyLineages?: Record<string, string>;
  equippedClassSkins?: Record<string, string>;
  queueRemaining?: number;
}

export const LevelUpHeroHeader: React.FC<LevelUpHeroHeaderProps> = ({
  unit,
  stepNumber,
  stepLabel,
  previousLevel,
  newLevel,
  subtitle,
  partyClasses,
  partyLineages,
  equippedClassSkins,
  queueRemaining,
}) => {
  const classDef = CLASS_DEFINITIONS[unit.className];
  const equippedSkin = getEquippedSkin(unit.className, equippedClassSkins);
  const themeColor = equippedSkin?.color || classDef?.color || unit.color || '#D4AD65';
  const lineageId =
    unit.lineageId ||
    partyLineages?.[unit.className] ||
    DEFAULT_CLASS_LINEAGES[unit.className] ||
    'humano';
  const lineage = getLineageById(lineageId);
  const avatarKey = classDef?.avatarKey || unit.avatarKey || 'warrior';
  const roleLabel = classDef?.role || '';

  const showLevelTransition = typeof newLevel === 'number';
  const fromLevel =
    typeof previousLevel === 'number'
      ? previousLevel
      : typeof newLevel === 'number'
      ? Math.max(1, newLevel - 1)
      : unit.level;

  const rosterClasses =
    partyClasses && partyClasses.length > 0 ? partyClasses : [unit.className];

  return (
    <header
      className="relative overflow-hidden rounded-2xl border border-white/[0.10] bg-[#111522] p-4 sm:p-5 shadow-xl"
      style={{
        backgroundImage: `radial-gradient(ellipse 65% 95% at 0% 50%, ${themeColor}22, transparent 65%), radial-gradient(ellipse 45% 80% at 100% 0%, rgba(212,173,101,0.08), transparent 60%)`,
      }}
    >
      {/* Top thematic accent line */}
      <div
        className="pointer-events-none absolute top-0 inset-x-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, ${themeColor}, ${themeColor}88 45%, rgba(212,173,101,0.45) 75%, transparent)`,
        }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* LEFT: Hero Spotlight */}
        <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
          {/* Large Framed Class Avatar */}
          <div className="relative shrink-0">
            <div
              className="w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-2xl flex items-center justify-center border-2 p-1.5 bg-[#0A0D14]/90"
              style={{
                borderColor: `${themeColor}90`,
                boxShadow: `0 0 28px ${themeColor}38, inset 0 0 14px ${themeColor}20`,
              }}
            >
              <ClassLineageAvatar
                lineageId={lineageId}
                classColor={themeColor}
                size="lg"
              >
                {getClassIcon(avatarKey, 26)}
              </ClassLineageAvatar>
            </div>
            <span
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-[#0D1018] shadow-md whitespace-nowrap"
              style={{ backgroundColor: themeColor }}
            >
              Nv.{showLevelTransition ? newLevel : unit.level}
            </span>
          </div>

          {/* Name, Level Transition, Identity Pills & Current Stats */}
          <div className="min-w-0 flex-1 space-y-2">
            {/* Step badge (mobile/compact) + Level Transition */}
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white leading-none truncate">
                <span style={{ color: themeColor }}>{unit.name}</span>
              </h2>

              {showLevelTransition ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D4AD65]/15 border border-[#D4AD65]/45 text-[#F3D58D] text-xs font-black tracking-wide tabular-nums shrink-0">
                  <ArrowUpRight size={13} className="text-[#E9C982]" />
                  <span>Nv. {fromLevel}</span>
                  <span className="text-[#D4AD65]/70">→</span>
                  <span className="text-white">Nv. {newLevel}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D4AD65]/15 border border-[#D4AD65]/45 text-[#F3D58D] text-xs font-black tracking-wide tabular-nums shrink-0">
                  <Sparkles size={12} />
                  <span>Nível {unit.level}</span>
                </span>
              )}
            </div>

            {/* Identity Pills: Role + Lineage + Skin */}
            <div className="flex flex-wrap items-center gap-1.5">
              {roleLabel && (
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold border"
                  style={{
                    backgroundColor: `${themeColor}14`,
                    borderColor: `${themeColor}3A`,
                    color: '#E5E8F0',
                  }}
                >
                  {roleLabel}
                </span>
              )}

              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold border"
                style={{
                  backgroundColor: `${lineage.color}14`,
                  borderColor: `${lineage.color}3D`,
                  color: lineage.color,
                }}
                title={`Linhagem ${lineage.name}: ${lineage.bonusDescription}`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: lineage.color }}
                />
                <span>Linhagem {lineage.name}</span>
              </span>

              {equippedSkin && (
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/[0.04] border border-white/[0.08] text-[#B5BFD4]">
                  {equippedSkin.name}
                </span>
              )}
            </div>

            {/* Compact Current Stats Bar (Anti-Error Reference) */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0A0D14]/90 border border-white/[0.07] text-[11px] font-bold text-[#E5E8F0] tabular-nums">
                <Heart size={11} className="text-rose-400" />
                <span className="text-[#8E98B0] font-semibold">HP</span>
                <span>{unit.maxHp}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0A0D14]/90 border border-white/[0.07] text-[11px] font-bold text-[#E5E8F0] tabular-nums">
                <Swords size={11} className="text-orange-400" />
                <span className="text-[#8E98B0] font-semibold">ATK</span>
                <span>{unit.atk}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0A0D14]/90 border border-white/[0.07] text-[11px] font-bold text-[#E5E8F0] tabular-nums">
                <Wand2 size={11} className="text-purple-400" />
                <span className="text-[#8E98B0] font-semibold">MAG</span>
                <span>{unit.mag}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0A0D14]/90 border border-white/[0.07] text-[11px] font-bold text-[#E5E8F0] tabular-nums">
                <Shield size={11} className="text-blue-400" />
                <span className="text-[#8E98B0] font-semibold">DEF</span>
                <span>{unit.def}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0A0D14]/90 border border-white/[0.07] text-[11px] font-bold text-[#E5E8F0] tabular-nums">
                <ShieldCheck size={11} className="text-cyan-400" />
                <span className="text-[#8E98B0] font-semibold">RES</span>
                <span>{unit.res}</span>
              </span>
            </div>

            {subtitle && (
              <p className="text-xs text-[#9EA8BE] leading-relaxed pt-0.5">{subtitle}</p>
            )}
          </div>
        </div>

        {/* RIGHT: Step Indicator + 4-Hero Party Flow Strip */}
        <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.07] shrink-0">
          {/* Step Indicator */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0A0D14]/90 border border-[#D4AD65]/35 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#E5C27E]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E5C27E] animate-pulse" />
              <span>
                Etapa {stepNumber}: {stepLabel}
              </span>
            </span>

            {typeof queueRemaining === 'number' && queueRemaining > 1 && (
              <span
                className="px-2 py-1 rounded-full bg-white/[0.05] border border-white/[0.08] text-[10px] font-bold text-[#9EA8BE] tabular-nums"
                title={`Restam ${queueRemaining} evoluções nesta fila`}
              >
                +{queueRemaining - 1} na fila
              </span>
            )}
          </div>

          {/* 4 Mini-Avatars Party Strip */}
          {rosterClasses.length > 1 && (
            <div className="flex items-center gap-2" aria-label="Equipe da Expedição">
              {rosterClasses.map((cKey) => {
                const cDef = CLASS_DEFINITIONS[cKey];
                if (!cDef) return null;
                const isCurrent = cKey === unit.className;
                const cSkin = getEquippedSkin(cKey, equippedClassSkins);
                const cColor = cSkin?.color || cDef.color;
                const cLinId =
                  (isCurrent ? lineageId : partyLineages?.[cKey]) ||
                  DEFAULT_CLASS_LINEAGES[cKey] ||
                  'humano';

                return (
                  <div
                    key={cKey}
                    className={`flex flex-col items-center transition-all duration-200 ${
                      isCurrent ? 'scale-105' : 'opacity-35 grayscale-[45%] scale-90'
                    }`}
                    title={isCurrent ? `${cDef.name} (Evoluindo agora)` : cDef.name}
                  >
                    <div
                      className={`rounded-xl p-0.5 transition-all ${
                        isCurrent ? 'ring-2 ring-offset-2 ring-offset-[#111522]' : ''
                      }`}
                      style={
                        isCurrent
                          ? {
                              boxShadow: `0 0 16px ${cColor}55`,
                              ['--tw-ring-color' as string]: cColor,
                            }
                          : undefined
                      }
                    >
                      <ClassLineageAvatar
                        lineageId={cLinId}
                        classColor={cColor}
                        size="sm"
                      >
                        {getClassIcon(cDef.avatarKey, 15)}
                      </ClassLineageAvatar>
                    </div>
                    {isCurrent ? (
                      <span
                        className="mt-1 inline-flex items-center gap-0.5 text-[9px] font-black uppercase tracking-wider"
                        style={{ color: cColor }}
                      >
                        <ChevronUp size={10} strokeWidth={3} />
                        <span>Evoluindo</span>
                      </span>
                    ) : (
                      <span className="mt-1 text-[9px] font-semibold text-[#7D87A0] max-w-[44px] truncate">
                        {cDef.name}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};


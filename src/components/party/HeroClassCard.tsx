import React from 'react';
import type { ClassDefinition } from '../../data/units';
import type { ClassSkin } from '../../types/game';
import type { LineageDefinition } from '../../data/lineages';
import { ClassLineageAvatar } from '../ClassLineageAvatar';
import { getClassIcon } from './classIcons';
import {
  Check,
  Coins,
  HelpCircle,
  Lock,
  Sparkles,
  Zap,
  RefreshCw,
  Shirt,
} from 'lucide-react';

interface HeroClassCardProps {
  classKey: string;
  classDef: ClassDefinition;
  isUnlocked: boolean;
  isSelected: boolean;
  isAdventureActive: boolean;
  isPartyFull: boolean;
  isSecret: boolean;
  isPurchasable: boolean;
  goldCost?: number;
  canAfford: boolean;
  isDropOnly: boolean;
  isDailyReward: boolean;
  hasChallengeCondition: boolean;
  unlockDescription?: string;
  equippedSkin?: ClassSkin | null;
  cardLineageId: string;
  cardLineage: LineageDefinition;
  onToggleClass: (classKey: string) => void;
  onOpenLineageModal: (classKey: string) => void;
  onOpenWardrobe?: (classKey: string) => void;
  onBuyClass?: (classKey: string, cost: number) => void;
}

export const HeroClassCard: React.FC<HeroClassCardProps> = ({
  classKey,
  classDef,
  isUnlocked,
  isSelected,
  isAdventureActive,
  isPartyFull,
  isSecret,
  isPurchasable,
  goldCost,
  canAfford,
  isDropOnly,
  isDailyReward,
  hasChallengeCondition,
  unlockDescription,
  equippedSkin,
  cardLineageId,
  cardLineage,
  onToggleClass,
  onOpenLineageModal,
  onOpenWardrobe,
  onBuyClass,
}) => {
  const canToggle = isUnlocked && !isAdventureActive && (isSelected || !isPartyFull);

  // Determine visual card state with unified Dark Tactical RPG polish
  let cardClasses = '';
  let topBarGradient = '';

  if (!isUnlocked) {
    if (isSecret) {
      cardClasses =
        'bg-gradient-to-b from-[#171026]/95 to-[#0F0C1A]/95 border-purple-500/30 opacity-85 cursor-not-allowed';
      topBarGradient = 'linear-gradient(90deg, transparent, rgba(168,85,247,0.55), transparent)';
    } else if (isPurchasable) {
      cardClasses =
        'bg-gradient-to-b from-[#181B28]/95 to-[#111420]/95 border-[#D4AD65]/30 hover:border-[#D4AD65]/55 transition-all';
      topBarGradient = 'linear-gradient(90deg, transparent, rgba(212,173,101,0.5), transparent)';
    } else {
      cardClasses =
        'bg-[#0E111B]/90 border-white/[0.06] opacity-75 hover:opacity-90 cursor-not-allowed';
    }
  } else if (isSelected) {
    if (isSecret) {
      cardClasses =
        'bg-gradient-to-b from-[#201633] to-[#131222] border-purple-400/90 ring-1 ring-purple-400/35 shadow-[0_0_24px_rgba(168,85,247,0.20)]';
      topBarGradient = 'linear-gradient(90deg, transparent, #C084FC, transparent)';
    } else {
      cardClasses =
        'bg-gradient-to-b from-[#1B2235] to-[#121725] border-[#D4AD65] ring-1 ring-[#D4AD65]/35 shadow-[0_0_24px_rgba(212,173,101,0.18)]';
      topBarGradient = 'linear-gradient(90deg, transparent, #F3D58D, transparent)';
    }
  } else if (isSecret) {
    cardClasses =
      'bg-gradient-to-b from-[#161124]/95 to-[#100E1B]/95 border-purple-500/35 hover:border-purple-400/70';
    topBarGradient = 'linear-gradient(90deg, transparent, rgba(168,85,247,0.45), transparent)';
  } else {
    cardClasses =
      'bg-[#131723]/90 border-white/[0.08] hover:border-[#D4AD65]/45 hover:bg-[#171C2B]';
    topBarGradient = `linear-gradient(90deg, transparent, ${classDef.color}70, transparent)`;
  }

  const interactiveClasses = !isUnlocked
    ? ''
    : isAdventureActive
    ? isSelected
      ? 'cursor-default'
      : 'cursor-not-allowed opacity-65'
    : canToggle
    ? 'cursor-pointer hover:-translate-y-0.5'
    : 'cursor-not-allowed opacity-75';

  return (
    <article
      onClick={() => onToggleClass(classKey)}
      title={
        isAdventureActive && isUnlocked
          ? 'A composição da equipe está travada durante a aventura.'
          : isUnlocked && !isSelected && isPartyFull
          ? 'Equipe completa (4/4). Remova um herói no rodapé ou clique em um selecionado para trocar.'
          : undefined
      }
      className={`group relative rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-all duration-200 overflow-hidden ${cardClasses} ${interactiveClasses}`}
    >
      {topBarGradient && (
        <div
          className="pointer-events-none absolute top-0 inset-x-0 h-[2px] opacity-80 group-hover:opacity-100 transition-opacity"
          style={{ background: topBarGradient }}
        />
      )}

      {/* Upper Block */}
      <div className="space-y-3">
        {/* Top Row: Status / Category Badge + Selected Check */}
        <div className="flex items-center justify-between gap-2 min-h-[22px]">
          <div className="min-w-0">
            {!isUnlocked ? (
              isSecret ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-purple-500/15 border border-purple-400/35 text-purple-300">
                  Oculta
                </span>
              ) : isDailyReward ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-violet-500/15 border border-violet-400/35 text-violet-300">
                  Diária • 10%
                </span>
              ) : isDropOnly ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-cyan-500/15 border border-cyan-400/35 text-cyan-300">
                  Drop Raro • 2%
                </span>
              ) : isPurchasable && typeof goldCost === 'number' ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-[#D4AD65]/15 border border-[#D4AD65]/35 text-[#F0B44D] tabular-nums">
                  <Coins size={10} /> {goldCost.toLocaleString('pt-BR')}
                </span>
              ) : hasChallengeCondition ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-500/15 border border-amber-400/35 text-amber-300">
                  Desafio
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-white/[0.05] border border-white/[0.10] text-[#9EA8BE]">
                  <Lock size={10} /> Bloqueada
                </span>
              )
            ) : isSecret ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-purple-500/15 border border-purple-400/35 text-purple-300">
                <Sparkles size={10} /> Secreta
              </span>
            ) : (
              <span className="inline-block text-[10px] font-bold uppercase tracking-[0.08em] text-[#8E98B0] truncate max-w-[155px]">
                {classDef.role.split('&')[0].trim()}
              </span>
            )}
          </div>

          {isSelected && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 shadow-sm ${
                isSecret
                  ? 'bg-purple-400 text-[#0D1018]'
                  : 'bg-[#E5C27E] text-[#0D1018]'
              }`}
              title="Herói selecionado na equipe"
            >
              <Check size={11} strokeWidth={3} />
              <span>Na Equipe</span>
            </span>
          )}
        </div>

        {/* Identity Row: Icon + Name + Role Subtitle */}
        <div className="flex items-center gap-3">
          {!isUnlocked ? (
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white border shrink-0 ${
                isSecret
                  ? 'bg-purple-950/70 border-purple-400/35 text-purple-300'
                  : isPurchasable
                  ? 'border-white/20 brightness-95'
                  : 'border-white/10 grayscale brightness-75'
              }`}
              style={{ backgroundColor: isSecret ? undefined : classDef.color }}
            >
              {isSecret ? <HelpCircle size={20} /> : getClassIcon(classDef.avatarKey, 20)}
            </div>
          ) : (
            <div className="pl-0.5 shrink-0">
              <ClassLineageAvatar
                lineageId={cardLineageId}
                classColor={equippedSkin ? equippedSkin.color : classDef.color}
                size="md"
              >
                {getClassIcon(classDef.avatarKey, 19)}
              </ClassLineageAvatar>
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3
              className="font-black text-sm text-white leading-tight truncate"
              title={!isUnlocked && isSecret ? 'Classe Secreta' : classDef.name}
            >
              {!isUnlocked && isSecret ? '??? — Oculta' : classDef.name}
            </h3>
            <p
              className={`text-[11px] font-semibold leading-tight mt-0.5 truncate ${
                isSecret
                  ? 'text-purple-300'
                  : isPurchasable && !isUnlocked
                  ? 'text-[#E5C27E]'
                  : 'text-[#9EA8BE]'
              }`}
              title={!isUnlocked && isSecret ? 'Classe Secreta' : classDef.role}
            >
              {!isUnlocked && isSecret ? 'Classe Secreta' : classDef.role}
            </p>
          </div>
        </div>

        {/* Unlocked: Active Lineage Control + Passive Preview + Optional Skin */}
        {isUnlocked && (
          <div className="space-y-2">
            <div
              className={`rounded-xl border p-2 transition-colors ${
                isSelected
                  ? 'bg-[#0B0E16]/90 border-[#D4AD65]/35'
                  : 'bg-[#0B0E16]/75 border-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cardLineage.color }}
                  />
                  <span className="text-[11px] font-bold text-[#F3F4F8] truncate">
                    {cardLineage.name}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenLineageModal(classKey);
                  }}
                  disabled={isAdventureActive}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border transition-all duration-150 shrink-0 ${
                    isAdventureActive
                      ? 'bg-white/[0.04] border-white/[0.08] text-[#7D87A0] cursor-not-allowed'
                      : isSelected
                      ? 'bg-[#D4AD65]/20 hover:bg-[#D4AD65]/35 border-[#D4AD65]/50 text-[#F7E3B5] cursor-pointer'
                      : 'bg-white/[0.05] hover:bg-[#D4AD65]/20 border-white/[0.10] hover:border-[#D4AD65]/45 text-[#D7DCE8] hover:text-[#F7E3B5] cursor-pointer'
                  }`}
                  title={
                    isAdventureActive
                      ? `Linhagem ${cardLineage.name} travada durante a aventura.`
                      : `Trocar linhagem de ${classDef.name} (${cardLineage.bonusDescription})`
                  }
                >
                  {isAdventureActive ? <Lock size={9} /> : <RefreshCw size={9} />}
                  <span>{isAdventureActive ? 'Travada' : 'Trocar'}</span>
                </button>
              </div>

              <div
                className="mt-1.5 flex items-center gap-1 text-[10px] text-[#9EA8BE] truncate"
                title={`${cardLineage.bonusTitle}: ${cardLineage.bonusDescription}`}
              >
                <Zap size={10} style={{ color: cardLineage.color }} className="shrink-0" />
                <span className="truncate font-medium">
                  <span className="text-[#D7DCE8]">{cardLineage.bonusTitle}</span>
                </span>
              </div>
            </div>

            {equippedSkin && (
              <div className="flex items-center justify-between gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0E16]/80 border border-white/[0.06] text-[10px]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="font-black tracking-wider uppercase px-1.5 py-0.2 rounded text-[8px] shrink-0"
                    style={{
                      backgroundColor: `${equippedSkin.color}20`,
                      color: equippedSkin.color,
                      border: `1px solid ${equippedSkin.color}45`,
                    }}
                  >
                    {equippedSkin.badge}
                  </span>
                  <span className="text-[#D7DCE8] truncate font-medium">{equippedSkin.name}</span>
                </div>

                {onOpenWardrobe && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenWardrobe(classKey);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.05] hover:bg-[#D4AD65]/20 border border-white/[0.09] hover:border-[#D4AD65]/45 text-[9px] font-bold text-[#B5BFD4] hover:text-[#F7E3B5] transition-colors cursor-pointer shrink-0"
                    title={`Abrir ${classDef.name} no Guarda-Roupa 3D`}
                  >
                    <Shirt size={10} />
                    <span>3D</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Description with clean 2-line clamp + full tooltip */}
        <p
          className="text-xs text-[#95A0B8] leading-relaxed line-clamp-2"
          title={
            !isUnlocked && isSecret
              ? 'Uma entidade envolta em mistério. Há rumores de um enigma nas profundezas do Abismo...'
              : classDef.description
          }
        >
          {!isUnlocked && isSecret
            ? 'Uma entidade envolta em mistério. Há rumores de um enigma nas profundezas do Abismo...'
            : classDef.description}
        </p>
      </div>

      {/* Lower Block: Unlock CTA / Hint + Fixed Uniform Stats Footer */}
      <div className="space-y-3">
        {!isUnlocked && (
          <div>
            {isPurchasable && typeof goldCost === 'number' ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (canAfford && onBuyClass) {
                    onBuyClass(classKey, goldCost);
                  }
                }}
                disabled={!canAfford}
                className={`w-full py-2.5 px-3 rounded-xl font-black text-[11px] uppercase tracking-[0.06em] flex items-center justify-center gap-1.5 transition-all duration-200 ${
                  canAfford
                    ? 'bg-gradient-to-r from-[#E9C982] via-[#D4AD65] to-[#B68B3C] hover:brightness-110 text-[#0D1018] shadow-md shadow-[#D4AD65]/25 cursor-pointer active:scale-[0.98]'
                    : 'bg-[#0B0E16] border border-white/[0.09] text-[#8E98B0] cursor-not-allowed'
                }`}
              >
                <Coins size={13} className={canAfford ? 'text-[#0D1018]' : 'text-[#D4AD65]/60'} />
                <span>
                  {canAfford
                    ? `Recrutar (${goldCost >= 1000 ? `${goldCost / 1000}k` : goldCost} Ouro)`
                    : `${goldCost.toLocaleString('pt-BR')} Ouro`}
                </span>
              </button>
            ) : isDailyReward ? (
              <div className="p-2.5 rounded-xl text-[11px] leading-snug bg-violet-950/35 border border-violet-500/30 text-violet-200">
                Missão Diária: 10% de chance ao concluir a Masmorra Diária.
              </div>
            ) : isDropOnly ? (
              <div className="p-2.5 rounded-xl text-[11px] leading-snug bg-cyan-950/35 border border-cyan-500/30 text-cyan-200">
                Drop Raro: 2% de chance ao vencer qualquer fase.
              </div>
            ) : (
              <div
                className={`p-2.5 rounded-xl text-[11px] leading-snug border ${
                  isSecret
                    ? 'bg-purple-950/35 border-purple-500/30 text-purple-200'
                    : hasChallengeCondition
                    ? 'bg-amber-950/25 border-amber-500/30 text-amber-200'
                    : 'bg-[#0A0D14]/90 border-white/[0.08] text-[#B5BFD4]'
                }`}
              >
                {isSecret
                  ? 'Condição de desbloqueio secreta.'
                  : unlockDescription
                  ? unlockDescription
                  : 'Desbloqueio especial na campanha.'}
              </div>
            )}
          </div>
        )}

        {/* Uniform 3-Column Stats Footer */}
        <div className="pt-2.5 border-t border-white/[0.07] grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-lg bg-[#0B0E16]/85 border border-white/[0.05] py-1.5 px-1">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-[#7D87A0]">
              HP
            </span>
            <strong className="text-xs font-extrabold text-rose-400 tabular-nums">
              {!isUnlocked && isSecret ? '???' : classDef.maxHp}
            </strong>
          </div>
          <div className="rounded-lg bg-[#0B0E16]/85 border border-white/[0.05] py-1.5 px-1">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-[#7D87A0]">
              ATQ/MAG
            </span>
            <strong className="text-xs font-extrabold text-amber-300 tabular-nums">
              {!isUnlocked && isSecret ? '???' : Math.max(classDef.atk, classDef.mag)}
            </strong>
          </div>
          <div className="rounded-lg bg-[#0B0E16]/85 border border-white/[0.05] py-1.5 px-1">
            <span className="block text-[9px] font-bold uppercase tracking-wider text-[#7D87A0]">
              MOV
            </span>
            <strong className="text-xs font-extrabold text-sky-400 tabular-nums">
              {!isUnlocked && isSecret ? '???' : classDef.mov}
            </strong>
          </div>
        </div>
      </div>
    </article>
  );
};


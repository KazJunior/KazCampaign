import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Sparkles,
  Check,
  Shield,
  Target,
  Swords,
  Footprints,
  Skull,
  Sun,
  Flame,
  Zap,
  Lock,
  MapPin,
  HeartPulse,
  Feather,
  TreePine,
} from 'lucide-react';
import { LINEAGES, getLineageById, type LineageDefinition } from '../data/lineages';
import type { PlayerProgress } from '../types/game';
import {
  getLineageUnlockQuest,
  getLineageQuestProgress,
  INITIAL_UNLOCKED_LINEAGES,
} from '../data/lineageQuests';
import { CLASS_DEFINITIONS } from '../data/units';
import { soundManager } from '../utils/audio';
import { ClassLineageAvatar } from './ClassLineageAvatar';
import { getUnitAvatar } from './SidePanel';

interface LineageSelectionModalProps {
  unlockedLineages?: string[];
  progress?: PlayerProgress;
  classNameKey: string;
  heroName?: string;
  currentLineageId?: string;
  onSelectLineage: (classNameKey: string, lineageId: string) => void;
  onClose: () => void;
}

type LineageFilter = 'all' | 'unlocked' | 'locked';

function getLineageIcon(iconName: string, size = 16) {
  switch (iconName) {
    case 'Footprints':
      return <Footprints size={size} />;
    case 'Target':
      return <Target size={size} />;
    case 'Shield':
      return <Shield size={size} />;
    case 'Swords':
      return <Swords size={size} />;
    case 'Skull':
      return <Skull size={size} />;
    case 'Sun':
      return <Sun size={size} />;
    case 'Flame':
      return <Flame size={size} />;
    case 'Zap':
      return <Zap size={size} />;
    case 'HeartPulse':
      return <HeartPulse size={size} />;
    case 'Feather':
      return <Feather size={size} />;
    case 'TreePine':
      return <TreePine size={size} />;
    case 'Sparkles':
    default:
      return <Sparkles size={size} />;
  }
}

function getLineageTags(lineage: LineageDefinition): { label: string; tone: string }[] {
  const tags: { label: string; tone: string }[] = [];

  if (lineage.stats.hp) {
    tags.push({ label: `+${lineage.stats.hp} HP`, tone: 'bg-rose-500/10 border-rose-500/25 text-rose-300' });
  }
  if (lineage.stats.atk) {
    tags.push({ label: `+${lineage.stats.atk} ATK`, tone: 'bg-red-500/10 border-red-500/25 text-red-300' });
  }
  if (lineage.stats.mag) {
    tags.push({ label: `+${lineage.stats.mag} MAG`, tone: 'bg-blue-500/10 border-blue-500/25 text-blue-300' });
  }
  if (lineage.stats.def) {
    tags.push({ label: `+${lineage.stats.def} DEF`, tone: 'bg-amber-500/10 border-amber-500/25 text-amber-300' });
  }
  if (lineage.stats.res) {
    tags.push({ label: `+${lineage.stats.res} RES`, tone: 'bg-purple-500/10 border-purple-500/25 text-purple-300' });
  }
  if (lineage.stats.mov) {
    tags.push({ label: `+${lineage.stats.mov} MOV`, tone: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300' });
  }
  if (lineage.stats.range) {
    tags.push({ label: `+${lineage.stats.range} Alcance`, tone: 'bg-sky-500/10 border-sky-500/25 text-sky-300' });
  }
  if (lineage.equipmentStatsBonusPercent) {
    tags.push({
      label: `+${lineage.equipmentStatsBonusPercent}% Status dos Equipamentos`,
      tone: 'bg-amber-500/10 border-amber-500/25 text-amber-200',
    });
  }
  if (lineage.goldBonusPercent) {
    tags.push({
      label: `+${lineage.goldBonusPercent}% Ouro (Não acumulável)`,
      tone: 'bg-yellow-500/10 border-yellow-500/25 text-yellow-200',
    });
  }
  if (lineage.standStillDamageBonusPercent) {
    tags.push({
      label: `+${lineage.standStillDamageBonusPercent}% Dano se não mover`,
      tone: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200',
    });
  }
  if (lineage.halfHpTrigger) {
    tags.push({
      label: '50% HP: Escudo 20% + 15% Dano (2T)',
      tone: 'bg-red-500/10 border-red-500/25 text-red-200',
    });
  }
  if (lineage.crowdControlImmunity) {
    tags.push({
      label: 'Imunidade CC / Veneno / Sangramento / Queimadura',
      tone: 'bg-white/[0.06] border-white/[0.12] text-slate-200',
    });
  }
  if (lineage.lifestealPercent) {
    tags.push({
      label: `${lineage.lifestealPercent}% Roubo de Vida Total`,
      tone: 'bg-purple-500/10 border-purple-500/25 text-purple-200',
    });
  }
  if (lineage.healShieldAlliesDamageBuff) {
    tags.push({
      label: `Cura/Escudo dá +${lineage.healShieldAlliesDamageBuff}% Dano a Aliados (2T)`,
      tone: 'bg-sky-500/10 border-sky-500/25 text-sky-200',
    });
  }
  if (lineage.severeBurn) {
    tags.push({
      label: 'Queimadura Severa (3%/turno) & Imune a Fogo',
      tone: 'bg-orange-500/10 border-orange-500/25 text-orange-200',
    });
  }
  if (lineage.shieldReflectRatio) {
    tags.push({
      label: `Escudos Refletem ${Math.round(lineage.shieldReflectRatio * 100)}% de Dano`,
      tone: 'bg-pink-500/10 border-pink-500/25 text-pink-200',
    });
  }
  if (lineage.healShieldFlatScalingBonus) {
    tags.push({
      label: `+${Math.round(lineage.healShieldFlatScalingBonus * 100)}% Escalonamento Curas/Escudos`,
      tone: 'bg-blue-500/10 border-blue-500/25 text-blue-200',
    });
  }
  if (lineage.ignoreDefenseExclusive) {
    tags.push({
      label: `Ignora ${lineage.ignoreDefenseExclusive}% DEF/RES`,
      tone: 'bg-rose-500/10 border-rose-500/25 text-rose-200',
    });
  }
  if (lineage.phoenixRevive1Hp) {
    tags.push({
      label: 'Sobrevive a Dano Letal com 1 HP',
      tone: 'bg-orange-500/10 border-orange-500/25 text-orange-200',
    });
  }
  if (lineage.extraAttackEveryTurn) {
    tags.push({
      label: '+1 Ataque Adicional por Turno',
      tone: 'bg-indigo-500/10 border-indigo-500/25 text-indigo-200',
    });
  }
  if (lineage.centaurCharge) {
    tags.push({
      label: '+5% Dano por casa movida no próximo golpe',
      tone: 'bg-amber-500/10 border-amber-500/25 text-amber-200',
    });
  }
  if (lineage.bleedBonusDamagePercent) {
    tags.push({
      label: `+${lineage.bleedBonusDamagePercent}% Dano contra Alvos Sangrando`,
      tone: 'bg-red-500/10 border-red-500/25 text-red-200',
    });
  }
  if (lineage.extraPushDistance) {
    tags.push({
      label: `+${lineage.extraPushDistance} Casa em Efeitos de Empurrão`,
      tone: 'bg-sky-500/10 border-sky-500/25 text-sky-200',
    });
  }
  if (lineage.eggDropRateMultiplier) {
    tags.push({
      label: `${lineage.eggDropRateMultiplier}x Chance de Dropar Ovos`,
      tone: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200',
    });
  }
  if (lineage.kitsuneFreeSkillReset) {
    tags.push({
      label: '1ª Habilidade em Combate tem Cooldown Restaurado',
      tone: 'bg-pink-500/10 border-pink-500/25 text-pink-200',
    });
  }
  if (lineage.physicalDamageReductionPercent) {
    tags.push({
      label: `-${lineage.physicalDamageReductionPercent}% Dano Físico Recebido`,
      tone: 'bg-purple-500/10 border-purple-500/25 text-purple-200',
    });
  }
  if (lineage.potentPoison) {
    tags.push({
      label: 'Veneno Potente (2% HP/T e -15% DEF)',
      tone: 'bg-lime-500/10 border-lime-500/25 text-lime-200',
    });
  }
  if (lineage.chainLightningPercent) {
    tags.push({
      label: `Arco Elétrico (${lineage.chainLightningPercent}% dano em 1 adjacente)`,
      tone: 'bg-yellow-500/10 border-yellow-500/25 text-yellow-200',
    });
  }
  if (lineage.magicalDamageReductionPercent) {
    tags.push({
      label: `-${lineage.magicalDamageReductionPercent}% Dano Mágico Recebido`,
      tone: 'bg-slate-400/10 border-slate-400/25 text-slate-200',
    });
  }
  if (lineage.startShieldPercent) {
    tags.push({
      label: `Inicia com Escudo de ${lineage.startShieldPercent}% HP Máx`,
      tone: 'bg-sky-500/10 border-sky-500/25 text-sky-200',
    });
  }
  if (lineage.hpRegenPercent) {
    tags.push({
      label: `Regenera ${lineage.hpRegenPercent}% HP/Turno (Sem Cura Excessiva)`,
      tone: 'bg-teal-500/10 border-teal-500/25 text-teal-200',
    });
  }
  if (lineage.isolatedTargetDamageBonusPercent) {
    tags.push({
      label: `+${lineage.isolatedTargetDamageBonusPercent}% Dano em Alvos Isolados`,
      tone: 'bg-orange-500/10 border-orange-500/25 text-orange-200',
    });
  }
  if (lineage.killCooldownReduction) {
    tags.push({
      label: `-${lineage.killCooldownReduction}T Cooldown ao Abater`,
      tone: 'bg-indigo-500/10 border-indigo-500/25 text-indigo-200',
    });
  }
  if (lineage.empowerSummonsFirstTurn) {
    tags.push({
      label: 'Invocações: Fortalecido (+20% Dano e 10% HP Escudo no 1ºT)',
      tone: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200',
    });
  }
  if (lineage.longRangeDamageBonus) {
    tags.push({
      label: `+${lineage.longRangeDamageBonus.bonusPercent}% Dano a ${lineage.longRangeDamageBonus.minDistance}+ Casas`,
      tone: 'bg-amber-500/10 border-amber-500/25 text-amber-200',
    });
  }

  return tags;
}

export const LineageSelectionModal: React.FC<LineageSelectionModalProps> = ({
  classNameKey,
  heroName,
  currentLineageId,
  unlockedLineages,
  progress,
  onSelectLineage,
  onClose,
}) => {
  const initialLineage = currentLineageId || 'humano';
  const [selectedId, setSelectedId] = useState<string>(initialLineage);
  const [filter, setFilter] = useState<LineageFilter>('all');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const classDef = CLASS_DEFINITIONS[classNameKey] || CLASS_DEFINITIONS['guerreiro'];
  const displayName = heroName || classDef.name;
  const previewLineage = getLineageById(selectedId);

  const enrichedLineages = useMemo(() => {
    const unlockedList = unlockedLineages || progress?.unlockedLineages || INITIAL_UNLOCKED_LINEAGES;
    return LINEAGES.map((lineage) => {
      const quest = getLineageUnlockQuest(lineage.id);
      const questStats =
        quest && progress
          ? getLineageQuestProgress(progress, quest)
          : { current: 0, target: quest?.targetCount || 1, percent: 0, isCompleted: false };
      const isUnlocked =
        INITIAL_UNLOCKED_LINEAGES.includes(lineage.id) ||
        unlockedList.includes(lineage.id) ||
        questStats.isCompleted;
      return {
        lineage,
        quest,
        questStats,
        isUnlocked,
      };
    });
  }, [unlockedLineages, progress]);

  const counts = useMemo(() => {
    const unlocked = enrichedLineages.filter((item) => item.isUnlocked).length;
    return {
      all: enrichedLineages.length,
      unlocked,
      locked: enrichedLineages.length - unlocked,
    };
  }, [enrichedLineages]);

  const filteredLineages = useMemo(() => {
    return enrichedLineages.filter((item) => {
      if (filter === 'unlocked') return item.isUnlocked;
      if (filter === 'locked') return !item.isUnlocked;
      return true;
    });
  }, [enrichedLineages, filter]);

  const handleConfirm = () => {
    soundManager.playUpgrade();
    onSelectLineage(classNameKey, selectedId);
    onClose();
  };

  const filterOptions: { id: LineageFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Todas', count: counts.all },
    { id: 'unlocked', label: 'Desbloqueadas', count: counts.unlocked },
    { id: 'locked', label: 'Bloqueadas', count: counts.locked },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans"
      role="dialog"
      aria-modal="true"
      aria-label={`Escolha a Linhagem de ${displayName}`}
    >
      <div className="flex flex-col max-h-[92vh] w-full max-w-6xl overflow-hidden rounded-2xl sm:rounded-3xl bg-[#0D1018] border border-white/[0.11] shadow-2xl shadow-black/75 text-[#F3F4F8] relative">
        {/* Top subtle golden edge line */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-[#D4AD65]/55 to-transparent z-20" />

        {/* 1. FIXED HEADER */}
        <header className="shrink-0 bg-[#111521]/95 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 py-4 space-y-3.5 relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D4AD65]/12 border border-[#D4AD65]/30 text-[#E5C27E] text-[10px] font-bold uppercase tracking-[0.14em]">
                <Sparkles size={12} />
                <span>Linhagens Ancestrais</span>
              </div>

              <h2 className="text-lg sm:text-2xl font-black tracking-tight text-white flex flex-wrap items-center gap-x-2">
                <span>Escolha a Linhagem de</span>
                <span style={{ color: classDef.color }}>{displayName}</span>
              </h2>

              <p className="text-xs text-[#9EA8BE] leading-relaxed">
                Transforma a aparência do herói (retrato e miniatura 3D) e concede uma passiva permanente única.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-white/[0.20] text-[#9EA8BE] hover:text-white transition-all duration-200 cursor-pointer shrink-0"
              title="Fechar"
              aria-label="Fechar seleção de linhagem"
            >
              <X size={18} />
            </button>
          </div>

          {/* Quick Filters Bar */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#090C12] border border-white/[0.07]">
              {filterOptions.map((opt) => {
                const isActive = filter === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFilter(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-[#D4AD65] text-[#0D1018] shadow-sm'
                        : 'text-[#9EA8BE] hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-md font-extrabold tabular-nums ${
                        isActive
                          ? 'bg-[#0D1018]/15 text-[#0D1018]'
                          : 'bg-white/[0.06] text-[#8E98B0]'
                      }`}
                    >
                      {opt.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-[11px] text-[#8E98B0]">
              <span>Clique em uma linhagem desbloqueada para pré-selecionar</span>
            </div>
          </div>
        </header>

        {/* 2. SCROLLABLE BODY */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 bg-[radial-gradient(ellipse_70%_35%_at_50%_0%,rgba(212,173,101,0.06),transparent_65%)]">
          {filteredLineages.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center gap-2 text-[#8E98B0]">
              <p className="text-sm font-semibold text-[#D7DCE8]">
                Nenhuma linhagem encontrada neste filtro.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="text-xs font-bold text-[#D4AD65] hover:underline cursor-pointer"
              >
                Mostrar todas as linhagens
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {filteredLineages.map(({ lineage, quest, questStats, isUnlocked }) => {
                const isSelected = selectedId === lineage.id;
                const isCurrentlyEquipped = initialLineage === lineage.id;
                const tags = getLineageTags(lineage);

                return (
                  <article
                    key={lineage.id}
                    onClick={() => {
                      if (!isUnlocked) {
                        soundManager.playError();
                        return;
                      }
                      soundManager.playSelect();
                      setSelectedId(lineage.id);
                    }}
                    className={`group relative rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all duration-200 overflow-hidden ${
                      !isUnlocked
                        ? 'bg-[#0F131D]/85 border-white/[0.07] opacity-80 cursor-not-allowed'
                        : isSelected
                        ? 'bg-gradient-to-b from-[#1C2234] to-[#131826] border-[#D4AD65] ring-1 ring-[#D4AD65]/35 shadow-[0_0_26px_rgba(212,173,101,0.16)] cursor-pointer'
                        : 'bg-[#131723]/90 border-white/[0.08] hover:border-[#D4AD65]/45 hover:-translate-y-0.5 hover:bg-[#171C2B] cursor-pointer'
                    }`}
                  >
                    {/* Top subtle color indicator */}
                    <div
                      className="pointer-events-none absolute top-0 inset-x-0 h-[2px] transition-opacity duration-200"
                      style={{
                        opacity: isSelected ? 1 : isUnlocked ? 0.45 : 0.2,
                        background: isSelected
                          ? 'linear-gradient(90deg, transparent, #F3D58D, transparent)'
                          : `linear-gradient(90deg, transparent, ${lineage.color}, transparent)`,
                      }}
                    />

                    {/* Top Content: Header + Passive + Optional Compact Quest */}
                    <div className="space-y-3.5">
                      {/* 1. Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="pl-1 py-0.5 shrink-0">
                            <ClassLineageAvatar
                              lineageId={lineage.id}
                              classColor={classDef.color}
                              size="md"
                            >
                              {getUnitAvatar(classDef.avatarKey, 20)}
                            </ClassLineageAvatar>
                          </div>

                          <div className="min-w-0">
                            <h3
                              className="font-black text-base leading-tight flex items-center gap-1.5 truncate"
                              style={{ color: lineage.color }}
                            >
                              <span className="shrink-0">{getLineageIcon(lineage.iconName, 15)}</span>
                              <span className="truncate">{lineage.name}</span>
                            </h3>
                            <p className="text-xs text-[#9EA8BE] mt-0.5 truncate">{lineage.title}</p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="shrink-0">
                          {!isUnlocked ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/[0.05] border border-white/[0.10] text-[#9EA8BE]">
                              <Lock size={10} /> Bloqueada
                            </span>
                          ) : isSelected && !isCurrentlyEquipped ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E5C27E] text-[#0D1018] shadow-sm">
                              <Check size={11} strokeWidth={3} /> Pré-selecionada
                            </span>
                          ) : isSelected && isCurrentlyEquipped ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#E5C27E] text-[#0D1018] shadow-sm">
                              <Check size={11} strokeWidth={3} /> Equipada
                            </span>
                          ) : isCurrentlyEquipped ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
                              <Check size={10} /> Equipada
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/[0.04] border border-white/[0.08] text-[#9EA8BE] group-hover:text-[#E5C27E] group-hover:border-[#D4AD65]/30 transition-colors">
                              Disponível
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 2. Passive / Unique Bonus Block */}
                      <div
                        className="rounded-xl p-3 border space-y-1"
                        style={{
                          backgroundColor: `${lineage.color}0D`,
                          borderColor: `${lineage.color}30`,
                        }}
                      >
                        <div
                          className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em]"
                          style={{ color: lineage.color }}
                        >
                          <Zap size={13} className="shrink-0" />
                          <span>{lineage.bonusTitle}</span>
                        </div>
                        <p className="text-xs text-[#E5E8F0] leading-relaxed font-medium">
                          {lineage.bonusDescription}
                        </p>
                      </div>

                      {/* 3. Compact Unlock Quest Block (only when locked) */}
                      {!isUnlocked && quest && (
                        <div className="rounded-xl bg-[#0A0D14]/90 border border-amber-500/25 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-amber-300 truncate">
                              {quest.title}
                            </span>
                            <span className="font-bold text-[#F3F4F8] bg-white/[0.06] border border-white/[0.08] px-2 py-0.5 rounded-md text-[10px] tabular-nums shrink-0">
                              {questStats.current.toLocaleString('pt-BR')} / {questStats.target.toLocaleString('pt-BR')}
                            </span>
                          </div>

                          <p className="text-[11px] text-[#9EA8BE] leading-snug">
                            {quest.description}
                          </p>

                          <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-[#F3D58D] transition-all duration-300"
                              style={{ width: `${Math.max(questStats.percent > 0 ? 4 : 0, questStats.percent)}%` }}
                            />
                          </div>

                          <div className="flex items-center gap-1.5 text-[10px] text-[#8E98B0]">
                            <MapPin size={11} className="text-[#D4AD65] shrink-0" />
                            <span className="truncate">
                              Como cumprir: <strong className="text-[#D7DCE8] font-semibold">{quest.hintLevel}</strong>
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4. Card Footer: Subtle Lore + Clean Attribute/Effect Tags */}
                    <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                      <p className="text-[11px] text-[#848FA8] leading-relaxed line-clamp-2" title={lineage.description}>
                        {lineage.description}
                      </p>

                      {tags.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {tags.map((tag, idx) => (
                            <span
                              key={idx}
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold ${tag.tone}`}
                            >
                              {tag.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. FIXED FOOTER DOCK */}
        <footer className="shrink-0 bg-[#0B0E16]/92 backdrop-blur-md border-t border-white/[0.09] px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 z-10">
          {/* Left: Compact Live Preview of Class + Selected Lineage */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="pl-1 shrink-0">
              <ClassLineageAvatar
                lineageId={selectedId}
                classColor={classDef.color}
                size="md"
              >
                {getUnitAvatar(classDef.avatarKey, 20)}
              </ClassLineageAvatar>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-black text-white truncate">
                  {displayName}
                </span>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full border leading-none"
                  style={{
                    backgroundColor: `${previewLineage.color}1A`,
                    borderColor: `${previewLineage.color}55`,
                    color: previewLineage.color,
                  }}
                >
                  {previewLineage.name}
                </span>
                {selectedId !== initialLineage && (
                  <span className="hidden md:inline-flex text-[10px] font-bold text-[#E5C27E]">
                    (Nova escolha)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#9EA8BE] truncate mt-0.5" title={previewLineage.bonusDescription}>
                {previewLineage.bonusDescription}
              </p>
            </div>
          </div>

          {/* Right: Cancel + Confirm Lineage CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-[#B5BFD4] hover:text-white font-bold text-xs uppercase tracking-wider transition-all duration-200 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#E9C982] via-[#D4AD65] to-[#B68B3C] hover:brightness-110 text-[#0D1018] font-black text-xs uppercase tracking-[0.08em] shadow-[0_8px_24px_-6px_rgba(212,173,101,0.45)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Check size={15} strokeWidth={3} />
              <span>Confirmar Linhagem</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

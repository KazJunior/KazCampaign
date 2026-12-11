import type { AlchemistMixture, DamagePreview, DamageType, Skill, StatusEffect, Unit } from '../types/game';
import { evaluateOmnimagoReaction } from './elementalReactions';
import { getCavalryMomentumPercent } from './cavalry';
import { getShinobiGlitchState } from './shinobiGlitch';

export const ALCHEMIST_MIXTURE_DEFAULT_ATTACKS = 2;

export function consumeAlchemistMixturesAttack(mixtures?: AlchemistMixture[]): AlchemistMixture[] {
  if (!mixtures || mixtures.length === 0) return [];
  return mixtures
    .map((m) => ({
      ...m,
      remainingAttacks: (m.remainingAttacks ?? 1) - 1,
    }))
    .filter((m) => (m.remainingAttacks ?? 0) > 0);
}

export interface AlchemistMixtureSummary {
  count: number;
  mixtures: AlchemistMixture[];
  damageBonusPercent: number;
  aoeRadius: number;
  lifestealPercent: number;
  rangeBonus: number;
  ignoresShield: boolean;
  statusEffects: StatusEffect[];
  maxRemainingAttacks: number;
}

export function getAlchemistMixtureSummary(unit: Unit): AlchemistMixtureSummary {
  const mixtures = (unit.alchemistMixtures || []).filter((m) => (m.remainingAttacks ?? 1) > 0);
  let damageBonusPercent = 0;
  let aoeRadius = 0;
  let lifestealPercent = 0;
  let rangeBonus = 0;
  let ignoresShield = false;
  let maxRemainingAttacks = 0;
  const statusByType = new Map<StatusEffect['type'], StatusEffect>();

  const registerStatus = (eff?: StatusEffect) => {
    if (!eff) return;
    const existing = statusByType.get(eff.type);
    if (!existing) {
      statusByType.set(eff.type, { ...eff });
    } else {
      statusByType.set(eff.type, {
        ...existing,
        duration: Math.max(existing.duration, eff.duration),
        value: Math.max(existing.value, eff.value),
      });
    }
  };

  for (const mix of mixtures) {
    damageBonusPercent += mix.damageBonusPercent || 0;
    if (mix.aoeRadius && mix.aoeRadius > aoeRadius) aoeRadius = mix.aoeRadius;
    if (mix.lifestealPercent && mix.lifestealPercent > 0) {
      lifestealPercent = Math.min(100, lifestealPercent + mix.lifestealPercent);
    }
    if (mix.rangeBonus && mix.rangeBonus > 0) rangeBonus += mix.rangeBonus;
    if (mix.ignoresShield) ignoresShield = true;
    const rem = mix.remainingAttacks ?? 1;
    if (rem > maxRemainingAttacks) maxRemainingAttacks = rem;
    registerStatus(mix.statusEffect);
    registerStatus(mix.secondaryStatusEffect);
  }

  return {
    count: mixtures.length,
    mixtures,
    damageBonusPercent,
    aoeRadius,
    lifestealPercent,
    rangeBonus,
    ignoresShield,
    statusEffects: Array.from(statusByType.values()),
    maxRemainingAttacks,
  };
}

export interface CalculatedDamage {
  rawDamage: number;
  finalDamage: number;
  isKill: boolean;
  damageType: DamageType;
}

/**
 * Retorna se a unidade pertence a uma classe mágica ou tem afinidade mágica dominante.
 */
export function isMagicalClass(unit: Unit): boolean {
  const magicalArchetypes = [
    'mago',
    'mage',
    'curandeiro',
    'cleric',
    'necromante',
    'necromancer',
    'mago_runico',
    'rune_mage',
    'dark_mage',
    'thorn_witch',
    'summon_lobo_astral',
    'lobo astral',
    'summon_guardiao_rocha',
    'guardião de rocha',
    'summon_espirito_chamas',
    'espírito de chamas',
    'astral_rabbit',
    'coelho lunar',
    'summon_tita_behemoth',
    'titã behemoth',
  ];
  const className = (unit.className || '').toLowerCase();
  const avatarKey = (unit.avatarKey || '').toLowerCase();

  return (
    magicalArchetypes.some((k) => className.includes(k) || avatarKey.includes(k)) ||
    unit.mag > unit.atk * 1.15
  );
}

export function isTargetIsolated(target: Unit, allUnits?: Unit[]): boolean {
  if (!allUnits || allUnits.length === 0) return false;
  return !allUnits.some(
    (u) =>
      u.id !== target.id &&
      !u.isDead &&
      u.faction === target.faction &&
      Math.abs(u.x - target.x) + Math.abs(u.y - target.y) === 1
  );
}

export function calculateBaseDamage(
  attacker: Unit,
  target: Unit,
  skill?: Skill,
  allUnits?: Unit[]
): { base: number; damageType: DamageType } {
  const isSkill = !!skill;

  if (isSkill) {
    if (skill.isSummonSkill) {
      return { base: 0, damageType: 'healing' };
    }
    const damageType: DamageType = skill.damageType;

    if (damageType === 'healing') {
      let healAmount = 0;
      let power = skill.power ?? 0;
      if (attacker.lineageHealShieldFlatScalingBonus) {
        power += attacker.lineageHealShieldFlatScalingBonus;
      }
      if (skill.id === 'resistencia_suprema' || skill.id === 'infusao_revigorante') {
        const defaultRatio = skill.id === 'infusao_revigorante' ? 0.4 : 0.5;
        const ratio = skill.power ? Math.min(1.0, power) : defaultRatio;
        healAmount = Math.max(1, Math.round(attacker.maxHp * ratio));
      } else if (skill.healsWithAtk) {
        healAmount = Math.round(attacker.atk * power);
      } else {
        healAmount = Math.round(attacker.mag * power);
      }

      // Bônus do Curandeiro: todas as curas curam além do valor já estabelecido, +10% da vida perdida do alvo
      const isCurandeiro =
        (attacker.className || '').toLowerCase().includes('curandeiro') ||
        (attacker.avatarKey || '').toLowerCase().includes('cleric');
      if (isCurandeiro && (healAmount > 0 || (skill.power && skill.power > 0))) {
        const lostHp = Math.max(0, target.maxHp - target.currentHp);
        healAmount += Math.round(lostHp * 0.10);
      }

      // Excess Heal Debuff: heals only half (50%) if healed within duration
      const hasExcessHeal = target.statusEffects?.some(
        (e) => e.type === 'excess_heal' && e.duration > 0
      );
      if (hasExcessHeal) {
        healAmount = Math.max(1, Math.round(healAmount * 0.5));
      }

      if (attacker.lineageHealShieldBonusPercent && attacker.lineageHealShieldBonusPercent > 0) {
        healAmount = Math.round(healAmount * (1 + attacker.lineageHealShieldBonusPercent / 100));
      }

      return { base: healAmount, damageType: 'healing' };
    }

    // Checagem de imunidade total (Boss da Fase 45 com cristais) e imunidade física/mágica
    const isTotallyImmune = target.crystalsAlive || target.statusEffects?.some((e) => e.type === 'immune' && e.duration > 0);
    if (isTotallyImmune) {
      return { base: 0, damageType };
    }

    const isPhysImmune = target.statusEffects?.some((e) => e.type === 'immune_physical' && e.duration > 0);
    const isMagImmune = target.statusEffects?.some((e) => e.type === 'immune_magical' && e.duration > 0);
    if ((damageType === 'physical' && isPhysImmune) || (damageType === 'magical' && isMagImmune)) {
      return { base: 0, damageType };
    }

    let attackStat = damageType === 'physical' ? attacker.atk : attacker.mag;
    if (skill.scalesWithDefRes || skill.id === 'impacto_blindado' || skill.id === 'provocacao') {
      attackStat = Math.round(attacker.def * 0.75 + attacker.res * 0.75);
    }
    const atkBuff = attacker.statusEffects?.find((e) => e.type === 'buff_atk' && e.duration > 0);
    if (atkBuff) {
      attackStat = Math.round(attackStat * (1 + atkBuff.value / 100));
    }
    const fortalecidoBuff = attacker.statusEffects?.find((e) => e.type === 'fortalecido' && e.duration > 0);
    if (fortalecidoBuff) {
      attackStat = Math.round(attackStat * (1 + (fortalecidoBuff.value || 20) / 100));
    }
    if (attacker.malakorOrbBonusDamagePercent && attacker.malakorOrbBonusDamagePercent > 0) {
      attackStat = Math.round(attackStat * (1 + attacker.malakorOrbBonusDamagePercent / 100));
    }
    const atkDebuff = attacker.statusEffects?.find((e) => e.type === 'debuff_atk' && e.duration > 0);
    if (atkDebuff) {
      attackStat = Math.round(attackStat * Math.max(0.1, 1 - (atkDebuff.value || 30) / 100));
    }
    const invisBuff = attacker.statusEffects?.find((e) => e.type === 'invisible' && e.duration > 0);
    if (invisBuff) {
      attackStat = Math.round(attackStat * (1 + invisBuff.value / 100));
    }

    // Special scaling for Contra-Ataque Furioso (deals more damage the lower the warrior's HP)
    if (skill.id === 'contra_ataque_furioso') {
      const lostHpRatio = Math.max(0, 1 - attacker.currentHp / attacker.maxHp);
      attackStat = Math.round(attackStat * (1 + lostHpRatio * 1.0));
    }
    // Sentença de Morte: causa 210% de dano contra inimigos com menos de 40% de vida (base: 180%)
    if (skill.id === 'sentenca_final' && target.maxHp > 0 && target.currentHp / target.maxHp < 0.4) {
      attackStat = Math.round(attackStat * (2.1 / 1.8));
    }
    if (attacker.lineageMissingHpDamageScaling && attacker.maxHp > 0) {
      const lostHpRatio = Math.max(0, 1 - attacker.currentHp / attacker.maxHp);
      attackStat = Math.round(attackStat * (1 + lostHpRatio * 0.35));
    }

    attackStat *= skill.power;

    if (attacker.lineageMissingHpDamageScaling && attacker.maxHp > 0) {
      const lostHpRatio = Math.max(0, 1 - attacker.currentHp / attacker.maxHp);
      attackStat = Math.round(attackStat * (1 + lostHpRatio * 0.35));
    }

    if (attacker.lineageCentaurCharge && attacker.centaurMovedTilesThisTurn && attacker.centaurMovedTilesThisTurn > 0) {
      attackStat = Math.round(attackStat * (1 + (attacker.centaurMovedTilesThisTurn * 5) / 100));
    }

    const cavalryMomentumPct = getCavalryMomentumPercent(attacker);
    if (cavalryMomentumPct > 0) {
      attackStat = Math.round(attackStat * (1 + cavalryMomentumPct / 100));
    }

    const shinobiGlitch = getShinobiGlitchState(attacker);
    if (shinobiGlitch.damageBonusPercent > 0) {
      attackStat = Math.round(attackStat * (1 + shinobiGlitch.damageBonusPercent / 100));
    }
    if (shinobiGlitch.isAwakened && skill.id === 'execucao_404' && target.maxHp > 0 && target.currentHp / target.maxHp <= 0.5) {
      attackStat = Math.round(attackStat * 1.25);
    }
    if (shinobiGlitch.isAwakened && skill.id === 'substituicao_dimensional') {
      const targetHasShield = target.statusEffects?.some((e) => e.type === 'shield' && e.value > 0);
      if (!targetHasShield) {
        attackStat = Math.round(attackStat * 1.20);
      }
    }

    const isTargetBleeding = target.statusEffects?.some(
      (e) => (e.type === 'burn' || e.type === 'bleed') && e.duration > 0
    );
    if (attacker.lineageBleedBonusDamagePercent && isTargetBleeding) {
      attackStat = Math.round(attackStat * (1 + attacker.lineageBleedBonusDamagePercent / 100));
    }
    if (attacker.lineageIsolatedTargetDamageBonusPercent && isTargetIsolated(target, allUnits)) {
      attackStat = Math.round(attackStat * (1 + attacker.lineageIsolatedTargetDamageBonusPercent / 100));
    }
    if (attacker.lineageLongRangeDamageBonus) {
      const attackDist = Math.abs(attacker.x - target.x) + Math.abs(attacker.y - target.y);
      if (attackDist >= attacker.lineageLongRangeDamageBonus.minDistance) {
        attackStat = Math.round(attackStat * (1 + attacker.lineageLongRangeDamageBonus.bonusPercent / 100));
      }
    }

    const elementalReaction = evaluateOmnimagoReaction(attacker, target, skill);
    if (elementalReaction && elementalReaction.damageBonusPercent > 0) {
      attackStat = Math.round(attackStat * (1 + elementalReaction.damageBonusPercent / 100));
    }

    let targetDef = damageType === 'physical' ? target.def : target.res;
    const defDebuff = target.statusEffects?.find((e) => e.type === 'debuff_def' && e.duration > 0);
    if (defDebuff) {
      targetDef = Math.round(targetDef * (1 - defDebuff.value / 100));
    }
    const freezingDebuff = target.statusEffects?.find((e) => e.type === 'freezing' && e.duration > 0);
    if (freezingDebuff) {
      targetDef = Math.round(targetDef * (1 - (freezingDebuff.value || 20) / 100));
    }
    if (target.malakorFinalEraVulnerable) {
      targetDef = Math.round(targetDef * 0.80);
    }

    const effectiveIgnoreRatio = Math.max(
      skill.defenseIgnoreRatio || 0,
      shinobiGlitch.defenseIgnoreRatio || 0
    );
    if (effectiveIgnoreRatio > 0) {
      const effectiveRatio = Math.min(0.35, effectiveIgnoreRatio);
      targetDef = Math.round(targetDef * (1 - effectiveRatio));
    } else if (attacker.lineageIgnoreDefenseExclusive && attacker.lineageIgnoreDefenseExclusive > 0) {
      targetDef = Math.round(targetDef * (1 - attacker.lineageIgnoreDefenseExclusive / 100));
    }

    let base = Math.max(1, Math.round(attackStat - targetDef));
    if (damageType === 'physical' && target.lineagePhysicalDamageReductionPercent) {
      base = Math.max(1, Math.round(base * (1 - target.lineagePhysicalDamageReductionPercent / 100)));
    }
    if (damageType === 'magical' && target.lineageMagicalDamageReductionPercent) {
      base = Math.max(1, Math.round(base * (1 - target.lineageMagicalDamageReductionPercent / 100)));
    }
    return { base, damageType };
  }

  // --- Ataque Básico Normal (Sem Habilidade) ---
  const isMagical = isMagicalClass(attacker);
  const damageType: DamageType = isMagical ? 'magical' : 'physical';

  const isTotallyImmune = target.crystalsAlive || target.statusEffects?.some((e) => e.type === 'immune' && e.duration > 0);
  if (isTotallyImmune) {
    return { base: 0, damageType };
  }

  const isPhysImmune = target.statusEffects?.some((e) => e.type === 'immune_physical' && e.duration > 0);
  const isMagImmune = target.statusEffects?.some((e) => e.type === 'immune_magical' && e.duration > 0);
  if ((damageType === 'physical' && isPhysImmune) || (damageType === 'magical' && isMagImmune)) {
    return { base: 0, damageType };
  }

  const invocadorSummonKeys = [
    'summon_lobo_astral',
    'summon_guardiao_rocha',
    'summon_espirito_chamas',
    'astral_rabbit',
    'summon_tita_behemoth',
  ];
  const invocadorSummonNames = [
    'lobo astral',
    'guardião de rocha',
    'espírito de chamas',
    'coelho lunar',
    'titã behemoth',
  ];
  const attackerAvatarKey = (attacker.avatarKey || '').toLowerCase();
  const attackerClassName = (attacker.className || '').toLowerCase();
  const isInvocadorSummon =
    invocadorSummonKeys.includes(attackerAvatarKey) ||
    invocadorSummonNames.some((name) => attackerClassName.includes(name));
  let attackStat = isInvocadorSummon
    ? attacker.mag
    : isMagical
      ? Math.max(attacker.atk, Math.round(attacker.mag * 0.7))
      : attacker.atk;

  const atkBuff = attacker.statusEffects?.find((e) => e.type === 'buff_atk' && e.duration > 0);
  if (atkBuff) {
    attackStat = Math.round(attackStat * (1 + atkBuff.value / 100));
  }
  const fortalecidoBuff = attacker.statusEffects?.find((e) => e.type === 'fortalecido' && e.duration > 0);
  if (fortalecidoBuff) {
    attackStat = Math.round(attackStat * (1 + (fortalecidoBuff.value || 20) / 100));
  }
  if (attacker.malakorOrbBonusDamagePercent && attacker.malakorOrbBonusDamagePercent > 0) {
    attackStat = Math.round(attackStat * (1 + attacker.malakorOrbBonusDamagePercent / 100));
  }
  const atkDebuff = attacker.statusEffects?.find((e) => e.type === 'debuff_atk' && e.duration > 0);
  if (atkDebuff) {
    attackStat = Math.round(attackStat * Math.max(0.1, 1 - (atkDebuff.value || 30) / 100));
  }
  const invisBuff = attacker.statusEffects?.find((e) => e.type === 'invisible' && e.duration > 0);
  if (invisBuff) {
    attackStat = Math.round(attackStat * (1 + invisBuff.value / 100));
  }

  // Misturas cumulativas do Alquimista aplicadas ao Ataque Normal antes da defesa (como multiplicador de poder)
  const alchemistSummary = getAlchemistMixtureSummary(attacker);
  if (alchemistSummary.damageBonusPercent > 0) {
    attackStat = Math.round(attackStat * (1 + alchemistSummary.damageBonusPercent / 100));
  }

  if (attacker.lineageCentaurCharge && attacker.centaurMovedTilesThisTurn && attacker.centaurMovedTilesThisTurn > 0) {
    attackStat = Math.round(attackStat * (1 + (attacker.centaurMovedTilesThisTurn * 5) / 100));
  }

  const cavalryMomentumBasicPct = getCavalryMomentumPercent(attacker);
  if (cavalryMomentumBasicPct > 0) {
    attackStat = Math.round(attackStat * (1 + cavalryMomentumBasicPct / 100));
  }

  const shinobiBasicGlitch = getShinobiGlitchState(attacker);
  if (shinobiBasicGlitch.damageBonusPercent > 0) {
    attackStat = Math.round(attackStat * (1 + shinobiBasicGlitch.damageBonusPercent / 100));
  }

  const isTargetBleeding = target.statusEffects?.some(
    (e) => (e.type === 'burn' || e.type === 'bleed') && e.duration > 0
  );
  if (attacker.lineageBleedBonusDamagePercent && isTargetBleeding) {
    attackStat = Math.round(attackStat * (1 + attacker.lineageBleedBonusDamagePercent / 100));
  }
  if (attacker.lineageIsolatedTargetDamageBonusPercent && isTargetIsolated(target, allUnits)) {
    attackStat = Math.round(attackStat * (1 + attacker.lineageIsolatedTargetDamageBonusPercent / 100));
  }
  if (attacker.lineageLongRangeDamageBonus) {
    const attackDist = Math.abs(attacker.x - target.x) + Math.abs(attacker.y - target.y);
    if (attackDist >= attacker.lineageLongRangeDamageBonus.minDistance) {
      attackStat = Math.round(attackStat * (1 + attacker.lineageLongRangeDamageBonus.bonusPercent / 100));
    }
  }

  let targetDef = damageType === 'physical' ? target.def : target.res;
  const defDebuff = target.statusEffects?.find((e) => e.type === 'debuff_def' && e.duration > 0);
  if (defDebuff) {
    targetDef = Math.round(targetDef * (1 - defDebuff.value / 100));
  }
  const freezingDebuff = target.statusEffects?.find((e) => e.type === 'freezing' && e.duration > 0);
  if (freezingDebuff) {
    targetDef = Math.round(targetDef * (1 - (freezingDebuff.value || 20) / 100));
  }
  if (target.malakorFinalEraVulnerable) {
    targetDef = Math.round(targetDef * 0.80);
  }
  if (shinobiBasicGlitch.defenseIgnoreRatio > 0) {
    targetDef = Math.round(targetDef * (1 - Math.min(0.35, shinobiBasicGlitch.defenseIgnoreRatio)));
  } else if (attacker.lineageIgnoreDefenseExclusive && attacker.lineageIgnoreDefenseExclusive > 0) {
    targetDef = Math.round(targetDef * (1 - attacker.lineageIgnoreDefenseExclusive / 100));
  }

  let base = Math.max(1, Math.round(attackStat - targetDef));

  // Contra bosses e mini bosses, ataques normais (sem habilidade) causam dano mínimo:
  // 2% contra os 2 primeiros bosses (até a fase 10) e 1% para os bosses seguintes
  const minBossDmg = getBossMinimumDamage(target);
  if (minBossDmg > 0) {
    base = Math.max(base, minBossDmg);
  }

  if (damageType === 'physical' && target.lineagePhysicalDamageReductionPercent) {
    base = Math.max(1, Math.round(base * (1 - target.lineagePhysicalDamageReductionPercent / 100)));
  }
  if (damageType === 'magical' && target.lineageMagicalDamageReductionPercent) {
    base = Math.max(1, Math.round(base * (1 - target.lineageMagicalDamageReductionPercent / 100)));
  }

  return { base, damageType };
}

/**
 * Retorna o piso de dano mínimo para ataques normais contra chefes e mini-chefes:
 * - 2% da vida máxima contra os 2 primeiros bosses (até a fase 10: Devorador e Astaroth)
 * - 1% da vida máxima para todos os chefes subsequentes (fase 15 em diante)
 */
export function getBossMinimumDamage(target: Unit): number {
  if (!target.isBoss && !target.isMiniBoss) return 0;
  const isEarlyBoss = (target.level <= 10) || target.avatarKey === 'devorador' || target.avatarKey === 'astaroth';
  const minRatio = isEarlyBoss ? 0.02 : 0.01;
  return Math.max(1, Math.round(target.maxHp * minRatio));
}

export function getDamagePreview(
  attacker: Unit,
  target: Unit,
  skill?: Skill,
  allUnits?: Unit[]
): DamagePreview {
  const { base, damageType } = calculateBaseDamage(attacker, target, skill, allUnits);

  if (damageType === 'healing') {
    return {
      attacker,
      target,
      skill,
      minDamage: base,
      maxDamage: base,
      avgDamage: base,
      targetCurrentHp: target.currentHp,
      targetHpAfterMin: Math.min(target.maxHp, target.currentHp + base),
      targetHpAfterMax: Math.min(target.maxHp, target.currentHp + base),
      isKillLikely: false,
      damageType: 'healing',
    };
  }

  if (base === 0) {
    return {
      attacker,
      target,
      skill,
      minDamage: 0,
      maxDamage: 0,
      avgDamage: 0,
      targetCurrentHp: target.currentHp,
      targetHpAfterMin: target.currentHp,
      targetHpAfterMax: target.currentHp,
      isKillLikely: false,
      damageType,
    };
  }

  const minBossDmg = !skill ? getBossMinimumDamage(target) : 0;
  const minFloor = minBossDmg > 0 ? minBossDmg : 1;

  const minDamage = Math.max(minFloor, Math.floor(base * 0.9));
  const maxDamage = Math.max(minDamage, Math.ceil(base * 1.1));
  const avgDamage = Math.round((minDamage + maxDamage) / 2);

  // Consider active shields when previewing target HP after hit (unless skill, alchemist mixture or reaction ignores shields)
  const previewReaction = evaluateOmnimagoReaction(attacker, target, skill);
  const alchemistSummary = !skill ? getAlchemistMixtureSummary(attacker) : null;
  const targetShield = skill?.ignoresShield || alchemistSummary?.ignoresShield || previewReaction?.ignoresShield
    ? 0
    : (target.statusEffects
      ?.filter((e) => e.type === 'shield' && e.value > 0)
      .reduce((sum, e) => sum + e.value, 0) || 0);

  const effectiveMaxDamage = Math.max(0, maxDamage - targetShield);
  const effectiveMinDamage = Math.max(0, minDamage - targetShield);
  const effectiveAvgDamage = Math.max(0, avgDamage - targetShield);

  const targetHpAfterMax = Math.max(0, target.currentHp - effectiveMaxDamage);
  const targetHpAfterMin = Math.max(0, target.currentHp - effectiveMinDamage);

  return {
    attacker,
    target,
    skill,
    minDamage,
    maxDamage,
    avgDamage,
    targetCurrentHp: target.currentHp,
    targetHpAfterMin,
    targetHpAfterMax,
    isKillLikely: target.currentHp <= effectiveAvgDamage,
    damageType,
  };
}

export function rollActualDamage(
  attacker: Unit,
  target: Unit,
  skill?: Skill,
  allUnits?: Unit[]
): CalculatedDamage {
  const { base, damageType } = calculateBaseDamage(attacker, target, skill, allUnits);

  if (damageType === 'healing') {
    return {
      rawDamage: base,
      finalDamage: base,
      isKill: false,
      damageType: 'healing',
    };
  }

  if (base === 0) {
    return {
      rawDamage: 0,
      finalDamage: 0,
      isKill: false,
      damageType,
    };
  }

  const minBossDmg = !skill ? getBossMinimumDamage(target) : 0;
  const minFloor = minBossDmg > 0 ? minBossDmg : 1;

  const factor = 0.9 + Math.random() * 0.2;
  const finalDamage = Math.max(minFloor, Math.round(base * factor));
  const isKill = target.currentHp - finalDamage <= 0;

  return {
    rawDamage: base,
    finalDamage,
    isKill,
    damageType,
  };
}

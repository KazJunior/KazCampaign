import type { Skill, Unit } from '../types/game';

export interface ShinobiGlitchState {
  isShinobi: boolean;
  meter: number; // 0..100
  fps: 60 | 30 | 15 | 0;
  tier: 0 | 1 | 2 | 3;
  tierLabel: string;
  shortLabel: string;
  damageBonusPercent: number;
  defenseIgnoreRatio: number;
  ignoresShield: boolean;
  isAwakened: boolean;
  isOverclockActive: boolean;
  overclockActionsLeft: number;
  accentColor: string;
}

export const SHINOBI_MOVE_GLITCH_PER_TILE = 6;
export const SHINOBI_BASIC_ATTACK_GLITCH_GAIN = 15;

export const SHINOBI_SKILL_GLITCH_GAIN: Record<string, number> = {
  kunai_corrompida: 15,
  passo_dessincronizado: 25,
  corte_de_frame: 20,
  shuriken_ricochete_glitch: 20,
  jutsu_clone_estatico: 25,
  lamina_do_bug: 20,
  corte_em_x_corrompido: 20,
  espelhamento_fantasma: 25,
  vortice_de_dados: 20,
  execucao_404: 20,
  substituicao_dimensional: 25,
  apocalipse_do_codigo: 25,
  tela_azul_fatal: 100,
};

export const SHINOBI_AWAKENED_EFFECTS: Record<string, string> = {
  kunai_corrompida: 'Ricocheteia em +2 alvos próximos e aplica Eletrificado (2T) + -20% DEF/RES (2T)!',
  passo_dessincronizado: 'Reduz todas as recargas em -1T e aumenta o buff para +20% ATK (2T)!',
  corte_de_frame: 'Aplica Silêncio (1T) e Quebra de Defesa (-20% DEF/RES, 2T)!',
  shuriken_ricochete_glitch: 'Aumenta os saltos para até 4 inimigos e aplica Queimadura Digital (2T)!',
  jutsu_clone_estatico: 'Aumenta o Escudo para 70% ATK e concede +2 MOV (2T)!',
  lamina_do_bug: 'Remove buffs do alvo e detona Escudo ativo causando 50% do valor como Dano Verdadeiro!',
  corte_em_x_corrompido: 'Aplica também Lentidão (-1 MOV, 2T) e -20% DEF/RES (2T) em todo o X!',
  espelhamento_fantasma: 'Concede também Invisibilidade (1T) e +20% ATK (2T)!',
  vortice_de_dados: 'Aplica também Silêncio (1T) e Eletrificado (2T) em todos os puxados!',
  execucao_404: '+25% Dano extra abaixo de 50% HP e devolve +30% de Glitch ao abater!',
  substituicao_dimensional: 'Aplica Atordoamento (1T) se roubar escudo ou +20% Dano extra!',
  apocalipse_do_codigo: 'Restaura +25% no Medidor de Glitch por inimigo abatido!',
  tela_azul_fatal: 'Força 0 FPS por 2 ações extras consecutivas e detona todo dano do combo (+25% + 5%/golpe em Verdadeiro + Stun/Silêncio)!',
};

export function isShinobiRuptura(unit?: Pick<Unit, 'className' | 'avatarKey'> | null): boolean {
  if (!unit) return false;
  return unit.className === 'shinobi_ruptura' || unit.avatarKey === 'shinobi_ruptura';
}

export function getShinobiSkillGlitchGain(skill?: Skill | null): number {
  if (!skill) return SHINOBI_BASIC_ATTACK_GLITCH_GAIN;
  return SHINOBI_SKILL_GLITCH_GAIN[skill.id] ?? 20;
}

export function getShinobiGlitchState(unit?: Unit | null): ShinobiGlitchState {
  if (!isShinobiRuptura(unit) || !unit) {
    return {
      isShinobi: false,
      meter: 0,
      fps: 60,
      tier: 0,
      tierLabel: '60 FPS',
      shortLabel: '60 FPS',
      damageBonusPercent: 0,
      defenseIgnoreRatio: 0,
      ignoresShield: false,
      isAwakened: false,
      isOverclockActive: false,
      overclockActionsLeft: 0,
      accentColor: '#94A3B8',
    };
  }

  const overclockActionsLeft = Math.max(0, unit.overclockActionsLeft || 0);
  const isOverclockActive = overclockActionsLeft > 0;
  const meter = Math.max(0, Math.min(100, Math.round(unit.glitchMeter || 0)));

  if (isOverclockActive || meter >= 100) {
    return {
      isShinobi: true,
      meter: isOverclockActive ? 100 : meter,
      fps: 0,
      tier: 3,
      tierLabel: isOverclockActive
        ? `0 FPS — OVERCLOCK (${overclockActionsLeft} ${overclockActionsLeft === 1 ? 'ação' : 'ações'})`
        : '0 FPS — AWAKENED!',
      shortLabel: '0 FPS',
      damageBonusPercent: 20,
      defenseIgnoreRatio: 0.25,
      ignoresShield: true,
      isAwakened: true,
      isOverclockActive,
      overclockActionsLeft,
      accentColor: '#EC4899',
    };
  }

  if (meter >= 70) {
    return {
      isShinobi: true,
      meter,
      fps: 15,
      tier: 2,
      tierLabel: '15 FPS — Packet Loss',
      shortLabel: '15 FPS',
      damageBonusPercent: 12,
      defenseIgnoreRatio: 0.20,
      ignoresShield: false,
      isAwakened: false,
      isOverclockActive: false,
      overclockActionsLeft: 0,
      accentColor: '#22D3EE',
    };
  }

  if (meter >= 40) {
    return {
      isShinobi: true,
      meter,
      fps: 30,
      tier: 1,
      tierLabel: '30 FPS — Desync Leve',
      shortLabel: '30 FPS',
      damageBonusPercent: 5,
      defenseIgnoreRatio: 0.10,
      ignoresShield: false,
      isAwakened: false,
      isOverclockActive: false,
      overclockActionsLeft: 0,
      accentColor: '#38BDF8',
    };
  }

  return {
    isShinobi: true,
    meter,
    fps: 60,
    tier: 0,
    tierLabel: '60 FPS — Estável',
    shortLabel: '60 FPS',
    damageBonusPercent: 0,
    defenseIgnoreRatio: 0,
    ignoresShield: false,
    isAwakened: false,
    isOverclockActive: false,
    overclockActionsLeft: 0,
    accentColor: '#94A3B8',
  };
}

export function addShinobiGlitch(
  currentMeter: number,
  delta: number
): { nextMeter: number; hitZeroFps: boolean } {
  const prev = Math.max(0, Math.min(100, Math.round(currentMeter || 0)));
  const nextMeter = Math.max(0, Math.min(100, prev + Math.round(delta)));
  return {
    nextMeter,
    hitZeroFps: prev < 100 && nextMeter >= 100,
  };
}


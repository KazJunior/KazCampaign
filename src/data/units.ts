import type { Unit, ClassSkin } from '../types/game';
import { SKILLS, getEvolvedSkill } from './skills';
import { getItemById } from './items';
import { getItemEffectiveStats } from './baseUpgrades';
import { getLineageById, DEFAULT_CLASS_LINEAGES } from './lineages';

export interface StatGrowth {
  hp: number;
  atk: number;
  mag: number;
  def: number;
  res: number;
}

export interface ClassDefinition {
  className: string;
  name: string;
  role: string;
  maxHp: number;
  atk: number;
  mag: number;
  def: number;
  res: number;
  mov: number;
  range: number;
  color: string;
  avatarKey: string;
  baseSkillId: string;
  description: string;
  statGrowth: StatGrowth;
  isSecret?: boolean;
  goldCost?: number;
  isDropOnly?: boolean;
  isDailyReward?: boolean;
}

export const CLASS_DEFINITIONS: Record<string, ClassDefinition> = {
  guerreiro: {
    className: 'guerreiro',
    name: 'Guerreiro',
    role: 'Tanque de Controle & Linha de Frente',
    maxHp: 125,
    atk: 25,
    mag: 5,
    def: 13,
    res: 7,
    mov: 3,
    range: 1,
    color: '#4C8DFF',
    avatarKey: 'warrior',
    baseSkillId: 'golpe_poderoso',
    description: 'Tanque de controle de linha de frente com foco em retenção de ameaças (provocação), absorção direta de dano com escudos maciços e quebra de postura corpo a corpo.',
    statGrowth: { hp: 16, atk: 3, mag: 1, def: 3, res: 2 },
  },
  arqueiro: {
    className: 'arqueiro',
    name: 'Arqueiro',
    role: 'Atirador de Precisão a Longa Distância',
    maxHp: 75,
    atk: 24,
    mag: 8,
    def: 5,
    res: 5,
    mov: 3,
    range: 4,
    color: '#43C878',
    avatarKey: 'archer',
    baseSkillId: 'flecha_perfurante',
    description: 'Atirador de precisão a longa distância com foco em dano físico perfurante, destruição de armaduras e eliminação segura sem retaliação.',
    statGrowth: { hp: 10, atk: 4, mag: 1, def: 2, res: 2 },
  },
  mago: {
    className: 'mago',
    name: 'Mago de Fogo',
    role: 'Dano Mágico em Área & Queimadura',
    maxHp: 65,
    atk: 10,
    mag: 30,
    def: 4,
    res: 12,
    mov: 2,
    range: 3,
    color: '#FF5722',
    avatarKey: 'mage',
    baseSkillId: 'bola_de_fogo',
    description: 'Causador de dano mágico devastador com foco em bombardeios de área no solo e aplicação contínua de queimaduras persistentes.',
    statGrowth: { hp: 8, atk: 1, mag: 5, def: 1, res: 3 },
  },
  curandeiro: {
    className: 'curandeiro',
    name: 'Curandeiro',
    role: 'Suporte de Sustentação Vital',
    maxHp: 85,
    atk: 12,
    mag: 25,
    def: 7,
    res: 11,
    mov: 3,
    range: 3,
    color: '#56E59A',
    avatarKey: 'cleric',
    baseSkillId: 'cura',
    description: 'Suporte de sustentação vital com foco em regeneração direta de vida (todas as suas curas curam +10% da vida perdida do alvo além do valor base), remoção completa de penalidades e concessão de escudos protetores.',
    statGrowth: { hp: 11, atk: 1, mag: 3, def: 2, res: 3 },
  },
  assassino: {
    className: 'assassino',
    name: 'Assassino',
    role: 'Mestre da Infiltração & Execução',
    maxHp: 100,
    atk: 32,
    mag: 6,
    def: 5,
    res: 4,
    mov: 4,
    range: 1,
    color: '#E65353',
    avatarKey: 'assassin',
    baseSkillId: 'golpe_sombrio',
    description: 'Mestre da infiltração e eliminação rápida: utiliza teleporte nas sombras, arremesso de adagas, bombas de fumaça, venenos e execuções em cadeia.',
    statGrowth: { hp: 9, atk: 5, mag: 1, def: 1, res: 1 },
  },
  cavaleiro_arcano: {
    className: 'cavaleiro_arcano',
    name: 'Cavaleiro Mágico',
    role: 'Combatente Mágico de Espada de Luz',
    maxHp: 105,
    atk: 22,
    mag: 22,
    def: 9,
    res: 8,
    mov: 3,
    range: 2,
    color: '#00BCD4',
    avatarKey: 'arcane_knight',
    baseSkillId: 'lamina_runica',
    description: 'Combatente híbrido versátil com foco em ataques de média distância com sua espada de aura (alcance 1-2), alternando entre marcialidade física e feitiços mágicos.',
    statGrowth: { hp: 13, atk: 3, mag: 3, def: 2, res: 2 },
  },
  necromante: {
    className: 'necromante',
    name: 'Necromante',
    role: 'Conjurador de Desgaste & Drenagem',
    maxHp: 70,
    atk: 8,
    mag: 28,
    def: 6,
    res: 14,
    mov: 2,
    range: 3,
    color: '#8B008B',
    avatarKey: 'necromancer',
    baseSkillId: 'dreno_de_vida',
    description: 'Conjurador de desgaste com foco em drenagem contínua de vida para si mesmo e aplicação de debuffs debilitantes de veneno, redução de defesa e lentidão.',
    statGrowth: { hp: 9, atk: 1, mag: 4, def: 1, res: 3 },
  },
  druida: {
    className: 'druida',
    name: 'Druída',
    role: 'Controle de Área & Suporte Vital',
    maxHp: 85,
    atk: 14,
    mag: 24,
    def: 9,
    res: 10,
    mov: 3,
    range: 3,
    color: '#10B981',
    avatarKey: 'druid',
    baseSkillId: 'raizes_vinculantes',
    description: 'Especialista em controle de área com raízes e vinhas de espinhos, misturado com habilidades de suporte geral como curas revitalizantes, bênçãos de matilha e escudos de casca de ferro.',
    statGrowth: { hp: 12, atk: 2, mag: 4, def: 2, res: 2 },
  },
  mago_runico: {
    className: 'mago_runico',
    name: 'Mago Rúnico',
    role: 'Atacante Mágico de Alvo Único',
    maxHp: 75,
    atk: 12,
    mag: 28,
    def: 8,
    res: 12,
    mov: 2,
    range: 4,
    color: '#4169E1',
    avatarKey: 'rune_mage',
    baseSkillId: 'runa_de_choque',
    description: 'Atacante mágico de precisão com foco em dano concentrado em alvo único, disparando lanças de éter com penetração e selos de vulnerabilidade.',
    statGrowth: { hp: 10, atk: 2, mag: 4, def: 2, res: 3 },
  },
  berserker: {
    className: 'berserker',
    name: 'Berserker',
    role: 'Combatente Corpo a Corpo de Alto Risco',
    maxHp: 135,
    atk: 34,
    mag: 2,
    def: 8,
    res: 4,
    mov: 4,
    range: 1,
    color: '#8B0000',
    avatarKey: 'berserker',
    baseSkillId: 'golpe_selvagem',
    description: 'Combatente corpo a corpo de alto risco que sacrifica vida própria para desferir golpes devastadores, enquanto sobrevive através de roubo de vida maciço.',
    statGrowth: { hp: 15, atk: 5, mag: 1, def: 2, res: 1 },
  },
  carrasco_vazio: {
    className: 'carrasco_vazio',
    name: 'Samurai do Vazio',
    role: 'Samurai Dimensional & Mestre da Katana',
    maxHp: 95,
    atk: 32,
    mag: 12,
    def: 8,
    res: 8,
    mov: 4,
    range: 1,
    color: '#9D4EDD',
    avatarKey: 'void_executioner',
    baseSkillId: 'corte_do_vazio',
    description: 'Guerreiro samurai com domínio absoluto sobre o espaço e o vácuo. Desfere cortes multidimensionais em cone, contra-ataques impecáveis ao desembainhar, fendas gravitacionais que puxam inimigos e a lendária técnica suprema Lágrimas Rubras.',
    statGrowth: { hp: 12, atk: 5, mag: 2, def: 2, res: 2 },
    isSecret: true,
  },
  paladino: {
    className: 'paladino',
    name: 'Paladino',
    role: 'Tanque Sagrado & Auras',
    maxHp: 120,
    atk: 22,
    mag: 18,
    def: 12,
    res: 10,
    mov: 3,
    range: 1,
    color: '#F59E0B',
    avatarKey: 'paladin',
    baseSkillId: 'golpe_sagrado',
    description: 'Tanque sagrado com foco em auras de mitigação de dano, atração de ameaças (provocação), curas emergenciais e proteção inquebrantável para a equipe.',
    statGrowth: { hp: 14, atk: 3, mag: 2, def: 3, res: 2 },
    goldCost: 100000,
  },
  lanceiro: {
    className: 'lanceiro',
    name: 'Lanceiro',
    role: 'Duelista de Alcance Intermediário',
    maxHp: 95,
    atk: 27,
    mag: 8,
    def: 8,
    res: 6,
    mov: 4,
    range: 2,
    color: '#0EA5E9',
    avatarKey: 'lancer',
    baseSkillId: 'estocada_perfurante',
    description: 'Duelista de alcance intermediário (2 casas) com foco em ataques perfurantes em linha reta, controle de recuo tático e penalização severa da movimentação inimiga.',
    statGrowth: { hp: 11, atk: 4, mag: 1, def: 2, res: 2 },
    goldCost: 100000,
  },
  bardo: {
    className: 'bardo',
    name: 'Bardo',
    role: 'Suporte Utilitário de Ritmo & Aceleração',
    maxHp: 75,
    atk: 14,
    mag: 24,
    def: 6,
    res: 9,
    mov: 3,
    range: 3,
    color: '#EC4899',
    avatarKey: 'bard',
    baseSkillId: 'cancao_da_bravura',
    description: 'Suporte utilitário de ritmo com foco em manipulação da ordem de turnos, concessão de pontos de ação e turnos adicionais a aliados e amplificação global do grupo.',
    statGrowth: { hp: 9, atk: 2, mag: 4, def: 2, res: 2 },
    goldCost: 100000,
  },
  mago_gelo: {
    className: 'mago_gelo',
    name: 'Mago de Gelo',
    role: 'Criomancia & Controle de Tabuleiro',
    maxHp: 70,
    atk: 8,
    mag: 32,
    def: 5,
    res: 14,
    mov: 2,
    range: 3,
    color: '#06B6D4',
    avatarKey: 'ice_mage',
    baseSkillId: 'raio_congelante',
    description: 'Conjurador de controle de grupo com foco em congelamento de ladrilhos, desaceleração severa de inimigos e criação de barreiras sólidas intransponíveis no tabuleiro.',
    statGrowth: { hp: 8, atk: 1, mag: 5, def: 1, res: 4 },
    goldCost: 100000,
  },
  sniper: {
    className: 'sniper',
    name: 'Sniper',
    role: 'Franco-Atirador de Elite & Dano Letal à Distância',
    maxHp: 70,
    atk: 32,
    mag: 5,
    def: 5,
    res: 5,
    mov: 1,
    range: 5,
    color: '#059669',
    avatarKey: 'sniper',
    baseSkillId: 'tiro_de_elite',
    description: 'Especialista em tiro de precisão extrema a distâncias colossais. Possui mobilidade mínima (apenas 1 de movimento), compensada por alcance extraordinário (5 casas), aniquilação cirúrgica de alvos únicos e disparos perfurantes de altíssimo calibre.',
    statGrowth: { hp: 9, atk: 5, mag: 1, def: 2, res: 2 },
    isDropOnly: true,
  },
  mago_eletrico: {
    className: 'mago_eletrico',
    name: 'Mago Elétrico',
    role: 'Eletromancia, Dano em Cadeia & Paralisia',
    maxHp: 68,
    atk: 8,
    mag: 31,
    def: 5,
    res: 13,
    mov: 2,
    range: 3,
    color: '#EAB308',
    avatarKey: 'electric_mage',
    baseSkillId: 'centelha_eletrica',
    description: 'Mestre dos arcos voltaicos e correntes de alta voltagem. Causa dano elétrico em cadeia que salta entre múltiplos inimigos próximos e aplica atordoamento e paralisia incapacitante.',
    statGrowth: { hp: 8, atk: 1, mag: 5, def: 1, res: 3 },
    goldCost: 100000,
  },
  mago_vento: {
    className: 'mago_vento',
    name: 'Mago de Vento',
    role: 'Aeromancia, Repulsão Tática & Aceleração',
    maxHp: 72,
    atk: 9,
    mag: 28,
    def: 6,
    res: 12,
    mov: 3,
    range: 3,
    color: '#14B8A6',
    avatarKey: 'wind_mage',
    baseSkillId: 'rajada_de_vento',
    description: 'Controlador das correntes aéreas e vendavais repulsores. Especialista em empurrar inimigos contra obstáculos, reposicionar aliados no tabuleiro e conceder bônus maciços de movimentação.',
    statGrowth: { hp: 9, atk: 1, mag: 4, def: 2, res: 3 },
    goldCost: 100000,
  },
  omnimago: {
    className: 'omnimago',
    name: 'Omnimago',
    role: 'Mestre Supremo dos Quatro Elementos',
    maxHp: 90,
    atk: 10,
    mag: 34,
    def: 6,
    res: 12,
    mov: 3,
    range: 3,
    color: '#D946EF',
    avatarKey: 'omnimage',
    baseSkillId: 'disparo_elemental',
    description: 'Conjurador lendário que transcendeu a especialização elemental para comandar Fogo, Gelo, Vento e Raio simultaneamente. Funde as quatro forças da natureza para aniquilar qualquer adversário com cataclismos prismáticos.',
    statGrowth: { hp: 10, atk: 1, mag: 6, def: 1, res: 3 },
    isSecret: true,
  },
  cartomante: {
    className: 'cartomante',
    name: 'Cartomante',
    role: 'Manipulação do Destino & Arcanos Maiores',
    maxHp: 80,
    atk: 12,
    mag: 30,
    def: 6,
    res: 12,
    mov: 3,
    range: 3,
    color: '#8B5CF6',
    avatarKey: 'cartomante',
    baseSkillId: 'arcano_o_louco',
    description: "Mística que canaliza o poder transcendental das cartas de Tarot. Suas habilidades conjuram Arcanos Maiores com múltiplos efeitos distintos: da destruição catastrófica d'A Torre e ceifa d'A Morte, às bênçãos d'A Estrela e giros do destino com A Roda da Fortuna.",
    statGrowth: { hp: 10, atk: 2, mag: 5, def: 2, res: 3 },
    isDailyReward: true,
  },
  ceifador: {
    className: 'ceifador',
    name: 'Ceifador',
    role: 'Ceifador de Almas & Caçador de Recompensas',
    maxHp: 110,
    atk: 30,
    mag: 15,
    def: 9,
    res: 8,
    mov: 4,
    range: 1,
    color: '#475569',
    avatarKey: 'ceifador',
    baseSkillId: 'corte_ceifador',
    description: 'Combatente sombrio empunhando uma foice espectral que colhe as almas dos inimigos tombados. Cada abate concede recompensas únicas: ouro maciço imediato, escudos de névoa escura, invisibilidade e maior chance de capturar ovos raros de companheiros.',
    statGrowth: { hp: 13, atk: 5, mag: 2, def: 2, res: 2 },
    goldCost: 100000,
  },
  invocador: {
    className: 'invocador',
    name: 'Invocador',
    role: 'Comandante de Feras & Invocador Místico',
    maxHp: 85,
    atk: 14,
    mag: 28,
    def: 7,
    res: 11,
    mov: 3,
    range: 3,
    color: '#10B981',
    avatarKey: 'invocador',
    baseSkillId: 'invocar_lobo_astral',
    description: 'Mestre das artes de invocação que traz feras astrais, golias de rocha e espíritos de chamas para lutar no tabuleiro. Coordena investidas da matilha, funde energias vitais e detona invocações em explosões de choque espiritual.',
    statGrowth: { hp: 11, atk: 2, mag: 5, def: 2, res: 3 },
    goldCost: 100000,
  },
  alquimista: {
    className: 'alquimista',
    name: 'Alquimista',
    role: 'Misturas Químicas & Ataque Potencializado',
    maxHp: 85,
    atk: 24,
    mag: 20,
    def: 8,
    res: 8,
    mov: 3,
    range: 3,
    color: '#D97706',
    avatarKey: 'alquimista',
    baseSkillId: 'reagente_explosivo',
    description: 'Cientista engenhoso que prepara reagentes cumulativos em seu frasco (+dano, lentidão, dano em área, veneno, corrosão, roubo de vida). Suas misturas se acumulam e são detonadas juntas quando o Alquimista dispara seu ataque normal!',
    statGrowth: { hp: 11, atk: 4, mag: 3, def: 2, res: 2 },
    goldCost: 100000,
  },
  dancarina_tempo: {
    className: 'dancarina_tempo',
    name: 'Dançarina do Tempo',
    role: 'Dança das Lâminas Temporais & Floretes Gêmeos',
    maxHp: 95,
    atk: 30,
    mag: 25,
    def: 7,
    res: 9,
    mov: 4,
    range: 2,
    color: '#DC2626',
    avatarKey: 'dancarina_tempo',
    baseSkillId: 'estocada_dupla_alfa',
    description: 'Bailarina lendária que domina o fluxo do tempo brandindo dois floretes gêmeos: o vermelho, que corta o Futuro com aceleração incisiva, e o preto, que comanda o Passado através de reversão e ecos atemporais.',
    statGrowth: { hp: 12, atk: 4, mag: 4, def: 2, res: 2 },
    isSecret: true,
  },
  xama: {
    className: 'xama',
    name: 'Xamã',
    role: 'Totens Espirituais, Cura & Maldições Ancestrais',
    maxHp: 82,
    atk: 12,
    mag: 25,
    def: 7,
    res: 11,
    mov: 3,
    range: 3,
    color: '#0D9488',
    avatarKey: 'xama',
    baseSkillId: 'raio_espiritual',
    description: 'Místico espiritual que invoca totens sagrados de cura, trovão e proteção no campo de batalha, combinando bênçãos ancestrais, maldições tribais e fúria elemental dos espíritos.',
    statGrowth: { hp: 11, atk: 2, mag: 4, def: 2, res: 2 },
  },
  artifice: {
    className: 'artifice',
    name: 'Artífice',
    role: 'Torretas Mecânicas, Drones & Engenharia Arcana',
    maxHp: 82,
    atk: 22,
    mag: 20,
    def: 8,
    res: 7,
    mov: 3,
    range: 3,
    color: '#0284C7',
    avatarKey: 'artifice',
    baseSkillId: 'disparo_arcano_mecanico',
    description: 'Engenheiro arcano-mecânico que domina o campo montando torretas balistas, bobinas voltaicas e drones reparadores, além de disparar lasers perfurantes, ganchos e granadas táticas.',
    statGrowth: { hp: 10, atk: 3, mag: 3, def: 2, res: 2 },
  },
  cavaleiro: {
    className: 'cavaleiro',
    name: 'Cavaleiro',
    role: 'Cavalaria Pesada Montada & Cargas de Impacto',
    maxHp: 115,
    atk: 25,
    mag: 6,
    def: 11,
    res: 6,
    mov: 4,
    range: 1,
    color: '#2563EB',
    avatarKey: 'cavaleiro',
    baseSkillId: 'investida_de_lanca',
    description: 'Cavalaria pesada de elite movida por Ímpeto de Galope (+6% dano por casa percorrida no turno, máx. +24%) e Canto (mover após atacar). Atropela formações em linha reta, arrasta inimigos na ponta da lança e resgata aliados na garupa do corcel.',
    statGrowth: { hp: 14, atk: 3, mag: 1, def: 3, res: 1 },
  },
  canhoneiro: {
    className: 'canhoneiro',
    name: 'Canhoneiro',
    role: 'Mestre dos Barris, Reações em Cadeia & Artilharia',
    maxHp: 78,
    atk: 27,
    mag: 6,
    def: 6,
    res: 5,
    mov: 2,
    range: 4,
    color: '#B91C1C',
    avatarKey: 'canhoneiro',
    baseSkillId: 'tiro_de_canhao',
    description: 'Mestre da pólvora que espalha Barris Explosivos, de Estilhaços e Gravitacionais pelo campo de batalha. Chuta, ricocheteia e detona barris em Reações em Cadeia devastadoras de longo alcance.',
    statGrowth: { hp: 9, atk: 4, mag: 1, def: 2, res: 1 },
  },
  shinobi_ruptura: {
    className: 'shinobi_ruptura',
    name: 'Shinobi da Ruptura',
    role: 'Medidor de 0 FPS, Desync & Combos Awakened',
    isSecret: true,
    maxHp: 84,
    atk: 31,
    mag: 16,
    def: 6,
    res: 7,
    mov: 4,
    range: 2,
    color: '#EC4899',
    avatarKey: 'shinobi_ruptura',
    baseSkillId: 'kunai_corrompida',
    description: 'Assassino das sombras que derruba a própria taxa de quadros do combate! Move-se e usa habilidades para carregar o Medidor de 0 FPS (60 → 30 → 15 → 0 FPS): ganha penetração, ignora escudos e, ao bater 100% (0 FPS), ganha +1 Ação Extra imediata, Esquiva de Frame e libera versões AWAKENED de todas as suas habilidades!',
    statGrowth: { hp: 10, atk: 4, mag: 2, def: 1, res: 2 },
  },
};

export const INITIAL_CLASSES: string[] = ['guerreiro', 'arqueiro', 'mago', 'curandeiro'];

export interface ClassUnlockInfo {
  requiredLevel: number;
  bossName: string;
  isBoss: boolean; // true = Boss, false = Mini Boss
  description: string;
}

export const CLASS_UNLOCK_CONDITIONS: Record<string, ClassUnlockInfo> = {
  assassino: {
    requiredLevel: 5,
    bossName: 'Devorador das Profundezas (Fase 5)',
    isBoss: false,
    description: 'Derrote o Mini Boss Devorador na Fase 5 para desbloquear o Assassino.',
  },
  cavaleiro_arcano: {
    requiredLevel: 10,
    bossName: 'Astaroth, Soberano do Abismo (Fase 10)',
    isBoss: true,
    description: 'Derrote o Boss Poderoso Astaroth na Fase 10 para desbloquear o Cavaleiro Arcano.',
  },
  necromante: {
    requiredLevel: 15,
    bossName: 'Arauto dos Espectros (Fase 15)',
    isBoss: false,
    description: 'Derrote o Mini Boss Arauto dos Espectros na Fase 15 para desbloquear o Necromante.',
  },
  druida: {
    requiredLevel: 20,
    bossName: 'Vulcanus, Titã das Forjas (Fase 20)',
    isBoss: true,
    description: 'Derrote o Boss Poderoso Vulcanus na Fase 20 para desbloquear o Druída.',
  },
  mago_runico: {
    requiredLevel: 25,
    bossName: 'Arquimago das Runas (Fase 25)',
    isBoss: false,
    description: 'Derrote o Mini Boss Arquimago das Runas na Fase 25 para desbloquear o Mago Rúnico.',
  },
  berserker: {
    requiredLevel: 30,
    bossName: 'A Quimera Ancestral (Fase 30)',
    isBoss: true,
    description: 'Derrote a Quimera Ancestral na Fase 30 para desbloquear o Berserker.',
  },
};

export interface ChallengeClassUnlockInfo {
  requiredLevel: number;
  requiredClasses?: string[];
  requiredClassLineage?: {
    className: string;
    lineageId: string;
  };
  description: string;
}

export const CHALLENGE_CLASS_UNLOCK_CONDITIONS: Record<string, ChallengeClassUnlockInfo> = {
  cavaleiro: {
    requiredLevel: 10,
    requiredClassLineage: { className: 'guerreiro', lineageId: 'centauro' },
    description: 'Vença a Fase 10 com um Guerreiro de linhagem Centauro na equipe.',
  },
  xama: {
    requiredLevel: 15,
    requiredClasses: ['necromante', 'curandeiro'],
    description: 'Vença a Fase 15 utilizando Necromante e Curandeiro no mesmo time.',
  },
  canhoneiro: {
    requiredLevel: 20,
    requiredClasses: ['arqueiro', 'sniper'],
    description: 'Vença a Fase 20 utilizando Arqueiro e Sniper no time.',
  },
  artifice: {
    requiredLevel: 20,
    requiredClasses: ['invocador', 'necromante', 'mago_runico'],
    description: 'Vença a Fase 20 utilizando Invocador, Necromante e Mago Rúnico no mesmo time.',
  },
};

export function checkChallengeClassUnlocks(
  levelId: number,
  partyClasses: string[],
  partyLineages: Record<string, string> = {},
  alreadyUnlocked: string[] = []
): string[] {
  const normalizedParty = partyClasses.map(normalizeClassId);
  const unlocked: string[] = [];

  Object.entries(CHALLENGE_CLASS_UNLOCK_CONDITIONS).forEach(([classKey, cond]) => {
    if (alreadyUnlocked.includes(classKey)) return;
    if (levelId !== cond.requiredLevel) return;

    if (cond.requiredClasses && cond.requiredClasses.length > 0) {
      const hasAllRequired = cond.requiredClasses.every((reqClass) =>
        normalizedParty.includes(reqClass)
      );
      if (!hasAllRequired) return;
    }

    if (cond.requiredClassLineage) {
      const { className, lineageId } = cond.requiredClassLineage;
      const hasHero = normalizedParty.includes(className);
      const heroLineage = partyLineages[className] || DEFAULT_CLASS_LINEAGES[className] || 'humano';
      if (!hasHero || heroLineage !== lineageId) return;
    }

    unlocked.push(classKey);
  });

  return unlocked;
}

export interface SecretClassUnlockInfo {
  title: string;
  description: string;
  riddle: string;
}

export const SECRET_CLASS_UNLOCK_CONDITIONS: Record<string, SecretClassUnlockInfo> = {
  carrasco_vazio: {
    title: 'Samurai do Vazio',
    description: 'Derrote Astaroth (Fase 10) utilizando apenas classes de combate corpo a corpo (Alcance 1, Cavaleiro Arcano, Lanceiro ou Dançarina do Tempo).',
    riddle: `Nas sombras mais profundas do Trono, onde a luz jamais alcançou... O Samurai do Vazio observa os tolos que ousam invadir o domínio de Astaroth.

Se desejas empunhar a lâmina proibida que rasga o espaço, abandone a covardia do refúgio gerado por métodos fúteis e inferiores de combate.

Desça ao abismo com coragem e encare Astaroth de frente. Façam o Soberano tombar sentindo o peso do aço em sua carne...`,
  },
  omnimago: {
    title: 'Omnimago',
    description: 'Derrote o Arquimago das Runas (Fase 25) utilizando uma equipe composta exclusivamente por Magos.',
    riddle: `Aquele que outrora caminhou entre nós cometeu o mais vil dos sacrilégios: o Mago Rúnico corrompeu os pilares sagrados do arcano, roubando os segredos proibidos da magia pura para desafiar o destino e forjar sua falsa imortalidade.

Preso entre as runas roubadas, o traidor zomba da morte terrena. O aço vulgar de espadas e flechas jamais romperá o elo eterno que o sustenta — sua heresia só pode ser expurgada na própria fonte.

Para que ele morra de verdade e seus pecados sejam purificados, o traidor deve ser subjugado pela retribuição dos magos originais. Formem uma irmandade tecida apenas pelo arcano e restaurem a harmonia que ele violou.`,
  },
  dancarina_tempo: {
    title: 'Dançarina do Tempo',
    description: 'Na Fase 1, passe 5 turnos sem se mover, atacar ou realizar qualquer ação para abrir a Ruptura no Tempo. Entre no Portal Vermelho e vença as 10 Fases Secretas do Tempo, derrotando o Verme Cósmico Devorador do Tempo na 10ª fase.',
    riddle: `No primeiro passo da jornada, onde os precipitados sacam suas armas, apenas aquele que permanece imóvel diante do fluxo do tempo ouvirá o bater do grande relógio...

Deixe cinco voltas da ampulheta passarem em absoluto silêncio, sem dar um único passo ou erguer a lâmina. Uma ruptura carmesim se abrirá no coração da clareira.

Atravesse o portal proibido, supere o Fantasma do Tempo e abata o Verme Cósmico que devora a eternidade para despertar a Dançarina do Tempo.`,
  },
  shinobi_ruptura: {
    title: 'Shinobi da Ruptura',
    description: 'Na Fase 5 (Covil do Devorador), encontre o pixel corrompido piscando fora do mapa no canto superior direito. Aproxime um herói da borda e clique para andar para fora do mapa em direção ao glitch. Vença as 10 Fases Secretas da Ruptura do Código, derrotando o Núcleo Null-0 na 10ª fase.',
    riddle: `Além da borda onde o mundo deveria terminar, um erro pisca no vazio do Covil do Devorador...

Não aceite os limites impostos pelo tabuleiro: leve um herói até o canto superior direito e dê um passo para fora da própria realidade em direção ao pixel corrompido.

Sobreviva aos dez setores do código quebrado, derrote o Kage Corrompido e destrua o Núcleo Null-0 para despertar o Shinobi da Ruptura.`,
  },
};

export function isMeleeClassForSecretUnlock(className: string): boolean {
  const cDef = CLASS_DEFINITIONS[className];
  if (!cDef) return false;
  return (
    cDef.range === 1 ||
    className === 'cavaleiro_arcano' ||
    className === 'lanceiro' ||
    className === 'dancarina_tempo' ||
    className === 'shinobi_ruptura'
  );
}

export function isMageClassForSecretUnlock(className: string): boolean {
  const mageClasses = [
    'mago',           // Mago de Fogo
    'mago_gelo',      // Mago de Gelo
    'mago_eletrico',  // Mago Elétrico
    'mago_vento',     // Mago de Vento
    'mago_runico',    // Mago Rúnico
    'necromante',     // Necromante
    'omnimago',       // Omnimago
  ];
  return mageClasses.includes(className);
}

export function getMaxCompletedLevel(progress: {
  activeAdventure?: { currentLevelId: number } | null;
  adventureHistory?: { farthestLevel: number; result: string }[] | null;
  completedLevels?: number[] | null;
  leaderboardHighestLevel?: number | null;
}): number {
  let max = 0;
  if (typeof progress.leaderboardHighestLevel === 'number') {
    max = Math.max(max, progress.leaderboardHighestLevel);
  }
  if (progress.activeAdventure && progress.activeAdventure.currentLevelId > 1 && progress.activeAdventure.currentLevelId <= 50) {
    max = Math.max(max, progress.activeAdventure.currentLevelId - 1);
  }
  if (Array.isArray(progress.adventureHistory)) {
    for (const rec of progress.adventureHistory) {
      if (rec.result === 'victory') {
        max = Math.max(max, 50);
      } else if (rec.farthestLevel && rec.farthestLevel > 1 && rec.farthestLevel <= 50) {
        max = Math.max(max, rec.farthestLevel - 1);
      }
    }
  }
  if (Array.isArray(progress.completedLevels) && progress.completedLevels.length > 0) {
    const campaignCompleted = progress.completedLevels.filter((lvl) => lvl <= 50);
    if (campaignCompleted.length > 0) {
      max = Math.max(max, ...campaignCompleted);
    }
  }
  return max;
}

export const PURCHASABLE_CLASSES: Record<string, { goldCost: number; name: string; description: string }> = {
  paladino: {
    goldCost: 100000,
    name: 'Paladino',
    description: 'Compre o Paladino por 100.000 moedas de ouro.',
  },
  lanceiro: {
    goldCost: 100000,
    name: 'Lanceiro',
    description: 'Compre o Lanceiro por 100.000 moedas de ouro.',
  },
  bardo: {
    goldCost: 100000,
    name: 'Bardo',
    description: 'Compre o Bardo por 100.000 moedas de ouro.',
  },
  mago_gelo: {
    goldCost: 100000,
    name: 'Mago de Gelo',
    description: 'Compre o Mago de Gelo por 100.000 moedas de ouro.',
  },
  mago_eletrico: {
    goldCost: 100000,
    name: 'Mago Elétrico',
    description: 'Compre o Mago Elétrico por 100.000 moedas de ouro.',
  },
  mago_vento: {
    goldCost: 100000,
    name: 'Mago de Vento',
    description: 'Compre o Mago de Vento por 100.000 moedas de ouro.',
  },
  ceifador: {
    goldCost: 100000,
    name: 'Ceifador',
    description: 'Compre o Ceifador por 100.000 moedas de ouro.',
  },
  invocador: {
    goldCost: 100000,
    name: 'Invocador',
    description: 'Compre o Invocador por 100.000 moedas de ouro.',
  },
  alquimista: {
    goldCost: 100000,
    name: 'Alquimista',
    description: 'Compre o Alquimista por 100.000 moedas de ouro.',
  },
};

export function normalizeClassId(c: string): string {
  if (c === 'engenheiro') return 'druida';
  if (c === 'pistoleiro_tempo') return 'dancarina_tempo';
  return c;
}

export function sanitizeUnlockedClasses(
  rawUnlocked: string[] | undefined,
  maxLevelCompleted: number = 0,
  completedLevels: number[] = []
): string[] {
  const allowed = new Set<string>(INITIAL_CLASSES);

  // 1. Preserve all valid classes already present in rawUnlocked (including shop, secret, and admin-granted unlocks)
  if (Array.isArray(rawUnlocked)) {
    for (const rawC of rawUnlocked) {
      const c = normalizeClassId(rawC);
      if (typeof c === 'string' && CLASS_DEFINITIONS[c]) {
        allowed.add(c);
      }
    }
  }

  // 2. Automatically grant any boss unlocks earned by level progression or completed levels
  Object.entries(CLASS_UNLOCK_CONDITIONS).forEach(([cName, cond]) => {
    if (maxLevelCompleted >= cond.requiredLevel || completedLevels.includes(cond.requiredLevel)) {
      const canonicalName = normalizeClassId(cName);
      allowed.add(canonicalName);
    }
  });

  // 3. Automatically restore secret stage classes for players who defeated Stage 110 / Stage 210
  if (completedLevels.includes(110)) {
    allowed.add('dancarina_tempo');
  }
  if (completedLevels.includes(210)) {
    allowed.add('shinobi_ruptura');
  }

  return Array.from(allowed);
}

export function sanitizePartyClasses(party: string[] | undefined, unlockedClasses: string[]): string[] {
  const validUnlocked = new Set(unlockedClasses.map(normalizeClassId));
  const result: string[] = [];
  if (Array.isArray(party)) {
    for (const rawC of party) {
      const c = normalizeClassId(rawC);
      if (typeof c === 'string' && validUnlocked.has(c) && !result.includes(c)) {
        result.push(c);
      }
    }
  }
  for (const c of INITIAL_CLASSES) {
    if (result.length >= 4) break;
    if (!result.includes(c)) {
      result.push(c);
    }
  }
  return result.slice(0, 4);
}

/**
 * Sanitizes an active adventure's party without replacing valid playable classes
 * with 'guerreiro' mid-adventure if unlockedClasses hasn't synced yet.
 */
export function sanitizeAdventurePartyClasses(party: string[] | undefined): string[] {
  return sanitizePartyClasses(party, Object.keys(CLASS_DEFINITIONS));
}

export function createPlayerUnit(
  className: keyof typeof CLASS_DEFINITIONS,
  id: string,
  x: number,
  y: number,
  level = 1,
  xp = 0,
  bonusHp = 0,
  bonusAtk = 0,
  bonusDef = 0,
  bonusMag = 0,
  bonusRes = 0,
  learnedSkillIds: string[] = [],
  skillLevels: Record<string, number> = {},
  equippedItemIds: string[] = [],
  itemUpgrades?: Record<string, number>,
  classUpgradeBonus?: { hp?: number; atk?: number; mag?: number; def?: number; res?: number },
  globalBonus?: { hp?: number; atk?: number; mag?: number; def?: number; res?: number; mov?: number; range?: number },
  skin?: ClassSkin | null,
  lineageId?: string | null
): Unit {
  const targetClassKey = normalizeClassId(className);
  const def = CLASS_DEFINITIONS[targetClassKey] || CLASS_DEFINITIONS[className] || CLASS_DEFINITIONS['guerreiro'];
  const growth = def.statGrowth || { hp: 12, atk: 3, mag: 3, def: 2, res: 1 };
  const levelOffsets = Math.max(0, level - 1);

  // Somatório dos atributos concedidos pelos itens equipados (com bônus de aprimoramento se houver)
  let itemHp = 0;
  let itemAtk = 0;
  let itemMag = 0;
  let itemDef = 0;
  let itemRes = 0;
  let itemMov = 0;
  let itemRange = 0;

  for (const itemId of equippedItemIds) {
    const item = getItemById(itemId);
    if (item && item.stats) {
      const upgradeLvl = itemUpgrades?.[itemId] || 0;
      const effectiveStats = getItemEffectiveStats(item.stats, upgradeLvl);
      itemHp += effectiveStats.hp || 0;
      itemAtk += effectiveStats.atk || 0;
      itemMag += effectiveStats.mag || 0;
      itemDef += effectiveStats.def || 0;
      itemRes += effectiveStats.res || 0;
      itemMov += effectiveStats.mov || 0;
      itemRange += effectiveStats.range || 0;
    }
  }

  const lineage = getLineageById(lineageId || DEFAULT_CLASS_LINEAGES[className] || 'humano');

  // Bônus de status de equipamentos da Linhagem Anão (+20%)
  const equipBonusMult = 1 + (lineage.equipmentStatsBonusPercent || 0) / 100;
  itemHp = Math.round(itemHp * equipBonusMult);
  itemAtk = Math.round(itemAtk * equipBonusMult);
  itemMag = Math.round(itemMag * equipBonusMult);
  itemDef = Math.round(itemDef * equipBonusMult);
  itemRes = Math.round(itemRes * equipBonusMult);
  itemMov = Math.round(itemMov * equipBonusMult);
  itemRange = Math.round(itemRange * equipBonusMult);

  const lStats = lineage.stats || {};
  const lHp = lStats.hp || 0;
  const lAtk = lStats.atk || 0;
  const lMag = lStats.mag || 0;
  const lDef = lStats.def || 0;
  const lRes = lStats.res || 0;
  const lMov = lStats.mov || 0;
  const lRange = lStats.range || 0;

  const cBonus = classUpgradeBonus || { hp: 0, atk: 0, mag: 0, def: 0, res: 0 };
  const gHp = globalBonus?.hp || 0;
  const gAtk = globalBonus?.atk || 0;
  const gMag = globalBonus?.mag || 0;
  const gDef = globalBonus?.def || 0;
  const gRes = globalBonus?.res || 0;
  const gMov = globalBonus?.mov || 0;
  const gRange = globalBonus?.range || 0;

  const hpBonus = levelOffsets * growth.hp + bonusHp + itemHp + (cBonus.hp || 0) + gHp + lHp;
  const maxHp = def.maxHp + hpBonus;
  const atk = def.atk + levelOffsets * growth.atk + bonusAtk + itemAtk + (cBonus.atk || 0) + gAtk + lAtk;
  const mag = def.mag + levelOffsets * growth.mag + bonusMag + itemMag + (cBonus.mag || 0) + gMag + lMag;
  const unitDef = def.def + levelOffsets * growth.def + bonusDef + itemDef + (cBonus.def || 0) + gDef + lDef;
  const res = def.res + levelOffsets * growth.res + bonusRes + itemRes + (cBonus.res || 0) + gRes + lRes;
  const mov = Math.min(5, def.mov + itemMov + gMov + lMov);
  const range = def.range + itemRange + gRange + lRange;

  // Max 5 skills total: baseSkill + up to 4 learnedSkillIds
  const skillListIds = Array.from(new Set([def.baseSkillId, ...learnedSkillIds])).slice(0, 5);
  const skills = skillListIds
    .map((skId) => SKILLS[skId])
    .filter(Boolean)
    .map((sk) => {
      const skLevel = skillLevels[sk.id] || 1;
      const evolved = getEvolvedSkill(sk, skLevel);
      if (
        evolved.damageType === 'healing' ||
        evolved.statusEffect?.type === 'shield' ||
        evolved.id === 'cura' ||
        evolved.id.includes('cura') ||
        (evolved.lifestealPercent && evolved.lifestealPercent > 0) ||
        evolved.id === 'dreno_de_vida' ||
        evolved.id === 'dreno_de_seiva' ||
        evolved.id === 'sedenta_de_runas'
      ) {
        evolved.cooldownMax = Math.max(4, evolved.cooldownMax);
      }
      if (
        evolved.statusEffect?.type === 'taunt' ||
        evolved.secondaryStatusEffect?.type === 'taunt' ||
        evolved.casterStatusEffect?.type === 'taunt'
      ) {
        evolved.cooldownMax = Math.max(4, evolved.cooldownMax);
      }
      if (
        evolved.statusEffect?.type === 'stun' ||
        evolved.secondaryStatusEffect?.type === 'stun' ||
        evolved.casterStatusEffect?.type === 'stun'
      ) {
        evolved.cooldownMax = Math.max(4, evolved.cooldownMax);
      }
      if (
        evolved.statusEffect?.type === 'slow' ||
        evolved.secondaryStatusEffect?.type === 'slow' ||
        evolved.statusEffect?.type === 'buff_atk' ||
        evolved.secondaryStatusEffect?.type === 'buff_atk' ||
        evolved.statusEffect?.type === 'debuff_def' ||
        evolved.secondaryStatusEffect?.type === 'debuff_def' ||
        evolved.statusEffect?.type === 'burn' ||
        evolved.secondaryStatusEffect?.type === 'burn' ||
        evolved.statusEffect?.type === 'poison' ||
        evolved.secondaryStatusEffect?.type === 'poison'
      ) {
        evolved.cooldownMax = Math.max(4, evolved.cooldownMax);
      }
      if (evolved.statusEffect?.type === 'burn' || evolved.statusEffect?.type === 'poison') {
        evolved.statusEffect = { ...evolved.statusEffect, duration: Math.min(2, evolved.statusEffect.duration), value: 2 };
      }
      if (evolved.secondaryStatusEffect?.type === 'burn' || evolved.secondaryStatusEffect?.type === 'poison') {
        evolved.secondaryStatusEffect = { ...evolved.secondaryStatusEffect, duration: Math.min(2, evolved.secondaryStatusEffect.duration), value: 2 };
      }
      if (evolved.statusEffect?.type === 'slow') {
        evolved.statusEffect = { ...evolved.statusEffect, duration: Math.min(2, evolved.statusEffect.duration), value: 1 };
      }
      if (evolved.secondaryStatusEffect?.type === 'slow') {
        evolved.secondaryStatusEffect = { ...evolved.secondaryStatusEffect, duration: Math.min(2, evolved.secondaryStatusEffect.duration), value: 1 };
      }
      if (evolved.requiredSkillUses && evolved.requiredSkillUses > 0) {
        evolved.cooldownMax = evolved.requiredSkillUses;
        evolved.currentCooldown = evolved.requiredSkillUses;
      }
      return evolved;
    });

  return {
    id,
    name: def.name,
    className: def.className,
    faction: 'player',
    level,
    xp,
    maxXp: level * 100,
    maxHp,
    currentHp: maxHp,
    atk,
    mag,
    def: unitDef,
    res,
    mov,
    range,
    x,
    y,
    hasMoved: false,
    hasAttacked: false,
    isDead: false,
    color: skin?.color || def.color,
    avatarKey: skin?.avatarKey || def.avatarKey,
    skinId: skin?.id,
    skinName: skin?.name,
    skinBadge: skin?.badge,
    skills,
    learnedSkillIds: skillListIds.filter((id) => id !== def.baseSkillId),
    skillLevels,
    equippedItemIds,
    statusEffects: lineage.startShieldPercent && lineage.startShieldPercent > 0
      ? [{ type: 'shield', duration: 4, value: Math.round(maxHp * (lineage.startShieldPercent / 100)) }]
      : [],
    damageDealt: 0,
    kills: 0,
    skillUsesCount: 0,
    lineageId: lineage.id,
    lineageName: lineage.name,
    lineageIcon: lineage.iconName,
    lineageBonusTitle: lineage.bonusTitle,
    lineageBonusDescription: lineage.bonusDescription,
    lineageColor: lineage.color,
    lineageLifestealPercent: lineage.lifestealPercent,
    lineageHpRegenPercent: lineage.hpRegenPercent,
    lineageHealShieldBonusPercent: lineage.healShieldBonusPercent,
    lineageAppliesBurn: lineage.appliesBurn,
    lineageStartShieldPercent: lineage.startShieldPercent,
    lineageGoldBonusPercent: lineage.goldBonusPercent,
    lineageMissingHpDamageScaling: lineage.missingHpDamageScaling,
    lineageDefenseIgnorePercent: lineage.defenseIgnorePercent,
    lineagePhoenixRevive: lineage.phoenixRevive,
    lineageEquipmentStatsBonusPercent: lineage.equipmentStatsBonusPercent,
    lineageStandStillDamageBonusPercent: lineage.standStillDamageBonusPercent,
    lineageOrcHalfHpTrigger: Boolean(lineage.halfHpTrigger),
    hasUsedOrcHalfHpTrigger: false,
    lineageCrowdControlImmunity: lineage.crowdControlImmunity,
    lineageHealShieldAlliesDamageBuff: lineage.healShieldAlliesDamageBuff,
    lineageSevereBurn: lineage.severeBurn,
    lineageBurnImmune: lineage.burnImmune,
    lineageShieldReflectRatio: lineage.shieldReflectRatio,
    lineageHealShieldFlatScalingBonus: lineage.healShieldFlatScalingBonus,
    lineageIgnoreDefenseExclusive: lineage.ignoreDefenseExclusive,
    lineagePhoenixRevive1Hp: lineage.phoenixRevive1Hp,
    lineageExtraAttackEveryTurn: lineage.extraAttackEveryTurn,
    nefalimExtraAttackUsed: false,
    nefalimSkillUsedThisTurn: false,
    lineageCentaurCharge: Boolean(lineage.centaurCharge),
    centaurMovedTilesThisTurn: 0,
    lineageBleedBonusDamagePercent: lineage.bleedBonusDamagePercent,
    lineageExtraPushDistance: lineage.extraPushDistance,
    lineageEggDropRateMultiplier: lineage.eggDropRateMultiplier,
    lineageKitsuneFreeSkillReset: Boolean(lineage.kitsuneFreeSkillReset),
    hasUsedKitsuneReset: false,
    lineagePhysicalDamageReductionPercent: lineage.physicalDamageReductionPercent,
    lineagePotentPoison: Boolean(lineage.potentPoison),
    lineageChainLightningPercent: lineage.chainLightningPercent,
    lineageMagicalDamageReductionPercent: lineage.magicalDamageReductionPercent,
    lineageIsolatedTargetDamageBonusPercent: lineage.isolatedTargetDamageBonusPercent,
    lineageKillCooldownReduction: lineage.killCooldownReduction,
    lineageEmpowerSummonsFirstTurn: Boolean(lineage.empowerSummonsFirstTurn),
    lineageLongRangeDamageBonus: lineage.longRangeDamageBonus,
  };
}

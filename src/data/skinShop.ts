import type { ClassSkin, ShopSkinAccessory, SkinGlbPalette } from '../types/game';
import { getTodayDateString } from '../utils/dailyDungeon';

interface ShopSkinBlueprint {
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  badge: string;
  iconName: string;
  color: string;
  accentGlow: string;
  palette: SkinGlbPalette;
}

interface ClassShopPack {
  className: string;
  avatarKey: string;
  gold: [ShopSkinBlueprint, ShopSkinBlueprint];
  rainbow: [ShopSkinBlueprint, ShopSkinBlueprint];
}

export const GOLD_SKIN_PRICE_TIER1 = 100000;
export const GOLD_SKIN_PRICE_TIER2 = 100000;
export const RAINBOW_SKIN_PRICE_TIER1 = 100;
export const RAINBOW_SKIN_PRICE_TIER2 = 100;

// ============================================================================
// 29 CLASSES × 4 SKINS DE LOJA = 116 NOVAS SKINS EXCLUSIVAS
// (2 Skins de Ouro + 2 Skins de Moedas Arco-Íris por personagem)
// ============================================================================
const CLASS_SHOP_PACKS: ClassShopPack[] = [
  // 1. GUERREIRO
  {
    className: 'guerreiro',
    avatarKey: 'warrior',
    gold: [
      {
        slug: 'cobalto_real',
        name: 'Sentinela Cobalto',
        subtitle: 'Aço Temperado da Guarda Azul',
        description: 'Armadura forjada em liga cobalto-prata usada pelos campeões que defendem os portões da cidadela.',
        badge: 'COBALTO',
        iconName: 'Shield',
        color: '#2563EB',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x1d4ed8, clothSub: 0x0f172a, armor: 0x94a3b8, trim: 0x38bdf8, weapon: 0xe2e8f0, glow: 0x38bdf8, accessories: ['orbit_shards'] },
      },
      {
        slug: 'forja_brasa',
        name: 'Titã da Forja Ardente',
        subtitle: 'Placas de Bronze e Magma Vivo',
        description: 'Couraça pesada de bronze escuro com fissuras incandescentes alimentadas pelas forjas subterrâneas.',
        badge: 'FORJA',
        iconName: 'Flame',
        color: '#EA580C',
        accentGlow: '#FB923C',
        palette: { clothMain: 0x9a3412, clothSub: 0x1c1917, armor: 0x57534e, trim: 0xf59e0b, weapon: 0xf97316, glow: 0xfb923c, accessories: ['spiked_pauldrons', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'prisma_soberano',
        name: 'Soberano Prismático',
        subtitle: 'Armadura de Cristal Arco-Íris',
        description: 'Placas translúcidas que refratam a luz em sete espectros radiantes a cada impacto de espada.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Crown',
        color: '#EC4899',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x7c3aed, clothSub: 0xec4899, armor: 0xf8fafc, trim: 0xfde047, weapon: 0x38bdf8, glow: 0xf472b6, glow2: 0x22d3ee, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'valquiria_aurora',
        name: 'Paladino da Aurora Boreal',
        subtitle: 'Asas do Horizonte Iridescente',
        description: 'Armadura etérea abençoada pelas luzes polares, deixando um rastro multicolorido no campo de batalha.',
        badge: 'AURORA',
        iconName: 'Sparkles',
        color: '#22D3EE',
        accentGlow: '#A855F7',
        palette: { clothMain: 0x0891b2, clothSub: 0x312e81, armor: 0xe0f2fe, trim: 0xc084fc, weapon: 0x67e8f9, glow: 0x34d399, glow2: 0xc084fc, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 2. ARQUEIRO
  {
    className: 'arqueiro',
    avatarKey: 'archer',
    gold: [
      {
        slug: 'outono_rubro',
        name: 'Batedor do Outono',
        subtitle: 'Manto das Folhas Escarlate',
        description: 'Capa tingida em carmesim outonal e arco de bordo envernizado para emboscadas silenciosas ao pôr do sol.',
        badge: 'OUTONO',
        iconName: 'Target',
        color: '#DC2626',
        accentGlow: '#F97316',
        palette: { clothMain: 0xb91c1c, clothSub: 0x451a03, armor: 0x78716c, trim: 0xf59e0b, weapon: 0x9a3412, glow: 0xfb923c, accessories: ['orbit_shards'] },
      },
      {
        slug: 'tundra_alvor',
        name: 'Caçador da Tundra',
        subtitle: 'Peles Árticas e Flechas de Gelo',
        description: 'Traje branco-glacial que se mistura às nevascas, equipado com arco reforçado de cristal ártico.',
        badge: 'TUNDRA',
        iconName: 'Snowflake',
        color: '#0284C7',
        accentGlow: '#7DD3FC',
        palette: { clothMain: 0xe0f2fe, clothSub: 0x0c4a6e, armor: 0x94a3b8, trim: 0x38bdf8, weapon: 0x7dd3fc, glow: 0x38bdf8, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'nebulosa_astral',
        name: 'Arqueiro da Nebulosa',
        subtitle: 'Flechas de Luz Espectral',
        description: 'Cada disparo desenha um arco iridescente de poeira estelar que atravessa o ar como um cometa.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#A855F7',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0x6d28d9, clothSub: 0x0e7490, armor: 0xf1f5f9, trim: 0xf472b6, weapon: 0x22d3ee, glow: 0xe879f9, glow2: 0x38bdf8, hair: 0xf5d0fe, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'serafim_arco',
        name: 'Serafim do Arco-Íris',
        subtitle: 'Asas Celestes do Espectro Pleno',
        description: 'Vestes alvas com reflexos prismáticos e asas luminosas capazes de guiar flechas até o horizonte.',
        badge: 'PRISMA',
        iconName: 'Sun',
        color: '#F472B6',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xfef3c7, clothSub: 0xdb2777, armor: 0xf8fafc, trim: 0xfacc15, weapon: 0xf472b6, glow: 0xfde047, glow2: 0x34d399, hair: 0xfef08a, rainbowShimmer: true, accessories: ['wings', 'prism_orbs'] },
      },
    ],
  },

  // 3. MAGO
  {
    className: 'mago',
    avatarKey: 'mage',
    gold: [
      {
        slug: 'safira_arcana',
        name: 'Arquimago da Safira',
        subtitle: 'Manto da Torre Real',
        description: 'Túnica azul-cobalto bordada com fios prateados, símbolo dos grandes acadêmicos da alta magia.',
        badge: 'SAFIRA',
        iconName: 'Sparkles',
        color: '#2563EB',
        accentGlow: '#60A5FA',
        palette: { clothMain: 0x1d4ed8, clothSub: 0x1e1b4b, armor: 0xcbd5e1, trim: 0xf59e0b, weapon: 0x60a5fa, glow: 0x38bdf8, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'alquimia_jade',
        name: 'Piromante Esmeralda',
        subtitle: 'Chamas Verdes do Fogo Fátuo',
        description: 'Domina chamas alquímicas de jade que queimam com brilho sobrenatural e calor concentrado.',
        badge: 'JADE',
        iconName: 'Flame',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0x065f46, clothSub: 0x111827, armor: 0xd97706, trim: 0x34d399, weapon: 0x10b981, glow: 0x34d399, accessories: ['back_ring', 'orbit_shards'] },
      },
    ],
    rainbow: [
      {
        slug: 'prisma_fogo',
        name: 'Conjurador do Prisma',
        subtitle: 'Chama das Sete Cores',
        description: 'Funde todos os comprimentos de luz em labaredas arco-íris que distorcem a própria realidade.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x9333ea, clothSub: 0xec4899, armor: 0xfef3c7, trim: 0xfacc15, weapon: 0xf472b6, glow: 0xfde047, glow2: 0x22d3ee, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'supernova_cosmica',
        name: 'Avatar da Supernova',
        subtitle: 'Núcleo Estelar Iridescente',
        description: 'Envolto por anéis cósmicos e asas de plasma solar que cintilam em cores infinitas.',
        badge: 'COSMOS',
        iconName: 'Sun',
        color: '#38BDF8',
        accentGlow: '#F472B6',
        palette: { clothMain: 0x0f172a, clothSub: 0x0284c7, armor: 0xf8fafc, trim: 0x38bdf8, weapon: 0xe879f9, glow: 0x38bdf8, glow2: 0xf43f5e, rainbowShimmer: true, accessories: ['wings', 'prism_halo', 'ground_aura'] },
      },
    ],
  },

  // 4. CURANDEIRO
  {
    className: 'curandeiro',
    avatarKey: 'cleric',
    gold: [
      {
        slug: 'rosa_santuario',
        name: 'Clérigo da Rosa Sagrada',
        subtitle: 'Vestes do Jardim Carmesim',
        description: 'Batina marfim com estola rosa-rubi e detalhes em ouro rosé, trazendo conforto e vitalidade à linha de frente.',
        badge: 'ROSA',
        iconName: 'HeartPulse',
        color: '#EC4899',
        accentGlow: '#F472B6',
        palette: { clothMain: 0xfff1f2, clothSub: 0xdb2777, armor: 0xf59e0b, trim: 0xf472b6, weapon: 0xf9a8d4, glow: 0xf472b6, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'oraculo_ametista',
        name: 'Oráculo de Ametista',
        subtitle: 'Sacerdote do Crepúsculo Sereno',
        description: 'Vestes cerimoniais lavanda e violeta profundo, consagradas para proteger os aliados na escuridão.',
        badge: 'AMETISTA',
        iconName: 'Sparkles',
        color: '#8B5CF6',
        accentGlow: '#C084FC',
        palette: { clothMain: 0xf5f3ff, clothSub: 0x6d28d9, armor: 0xcbd5e1, trim: 0xc084fc, weapon: 0xa855f7, glow: 0xc084fc, accessories: ['halo', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'bencao_arco_iris',
        name: 'Arauto da Bênção Prismática',
        subtitle: 'Luz Curativa das Sete Cores',
        description: 'Canaliza a luz pura do arco-íris em bênçãos cristalinas que revitalizam corpo e espírito.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sun',
        color: '#F472B6',
        accentGlow: '#34D399',
        palette: { clothMain: 0xffffff, clothSub: 0xec4899, armor: 0xfde047, trim: 0x38bdf8, weapon: 0x34d399, glow: 0x34d399, glow2: 0xf472b6, hair: 0xfef08a, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'arcanjo_opalino',
        name: 'Arcanjo Opalino',
        subtitle: 'Asas de Opala Celestial',
        description: 'Traje translúcido com asas de opala multicolorida e coroa etérea de brilho divino.',
        badge: 'OPALA',
        iconName: 'Crown',
        color: '#22D3EE',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xf0fdfa, clothSub: 0x06b6d4, armor: 0xfef9c3, trim: 0xfacc15, weapon: 0x67e8f9, glow: 0x22d3ee, glow2: 0xc084fc, hair: 0xe0f2fe, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 5. ASSASSINO
  {
    className: 'assassino',
    avatarKey: 'assassin',
    gold: [
      {
        slug: 'loto_carmesim',
        name: 'Sombra do Lótus Rubro',
        subtitle: 'Lâminas da Guilda Escarlate',
        description: 'Traje escuro com faixas vermelhas afiadas e adagas banhadas em aço sangrento.',
        badge: 'RUBRO',
        iconName: 'Swords',
        color: '#E11D48',
        accentGlow: '#FB7185',
        palette: { clothMain: 0x18181b, clothSub: 0xbe123c, armor: 0x52525b, trim: 0xfb7185, weapon: 0xf43f5e, glow: 0xf43f5e, accessories: ['orbit_shards'] },
      },
      {
        slug: 'serpente_dourada',
        name: 'Víbora das Dunas',
        subtitle: 'Agilidade do Deserto Dourado',
        description: 'Tecidos leves cor de areia e ônix com lâminas curvas douradas temperadas em veneno.',
        badge: 'DUNAS',
        iconName: 'Zap',
        color: '#D97706',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0x292524, clothSub: 0xb45309, armor: 0xf59e0b, trim: 0xfbbf24, weapon: 0xfde047, glow: 0xf59e0b, accessories: ['spiked_pauldrons', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'miragem_prismatica',
        name: 'Miragem Prismática',
        subtitle: 'Reflexos que Enganam a Visão',
        description: 'Seu manto reflete espectros neon que criam pós-imagens arco-íris impossíveis de rastrear.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#22D3EE',
        accentGlow: '#EC4899',
        palette: { clothMain: 0x0f172a, clothSub: 0x06b6d4, armor: 0xe2e8f0, trim: 0xf472b6, weapon: 0x22d3ee, glow: 0x22d3ee, glow2: 0xec4899, rainbowShimmer: true, accessories: ['prism_orbs', 'back_ring'] },
      },
      {
        slug: 'espectro_aurora',
        name: 'Lâmina da Aurora Astral',
        subtitle: 'Vulto das Asas Iridescentes',
        description: 'Move-se como um raio de luz refratada, portando adagas cristalinas de brilho cósmico.',
        badge: 'ASTRAL',
        iconName: 'Zap',
        color: '#A855F7',
        accentGlow: '#34D399',
        palette: { clothMain: 0x1e1b4b, clothSub: 0x7c3aed, armor: 0xcbd5e1, trim: 0x34d399, weapon: 0xc084fc, glow: 0x34d399, glow2: 0xa855f7, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 6. CAVALEIRO ARCANO
  {
    className: 'cavaleiro_arcano',
    avatarKey: 'arcane_knight',
    gold: [
      {
        slug: 'rubi_runico',
        name: 'Lâmina Rubi Arcana',
        subtitle: 'Placas Carmesim e Runas Vivas',
        description: 'Armadura de aço escuro com entalhes de rubi que amplificam cortes energéticos.',
        badge: 'RUBI',
        iconName: 'Swords',
        color: '#E11D48',
        accentGlow: '#F43F5E',
        palette: { clothMain: 0x9f1239, clothSub: 0x1e293b, armor: 0x475569, trim: 0xf59e0b, weapon: 0xfb7185, glow: 0xf43f5e, accessories: ['orbit_shards'] },
      },
      {
        slug: 'esmeralda_eterna',
        name: 'Guardião de Esmeralda',
        subtitle: 'Vanguarda da Floresta Mística',
        description: 'Couraça prateada com núcleo de esmeralda pura e espada que irradia vigor arcano.',
        badge: 'ESMERALDA',
        iconName: 'Shield',
        color: '#059669',
        accentGlow: '#34D399',
        palette: { clothMain: 0x047857, clothSub: 0x0f172a, armor: 0xe2e8f0, trim: 0x34d399, weapon: 0x34d399, glow: 0x10b981, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'cavaleiro_prisma',
        name: 'Cavaleiro do Prisma Eterno',
        subtitle: 'Espada de Luz Refratada',
        description: 'Sua lâmina de energia alterna todas as cores do espectro mágico em golpes deslumbrantes.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#38BDF8',
        accentGlow: '#F472B6',
        palette: { clothMain: 0x4338ca, clothSub: 0x0ea5e9, armor: 0xf8fafc, trim: 0xfacc15, weapon: 0x38bdf8, glow: 0xf472b6, glow2: 0x38bdf8, hair: 0xe0f2fe, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'soberano_galaxia',
        name: 'Soberano da Via Láctea',
        subtitle: 'Asas Estelares e Couraça Cósmica',
        description: 'Armadura forjada no coração de uma estrela em colapso, irradiando auroras celestiais.',
        badge: 'GALÁXIA',
        iconName: 'Crown',
        color: '#C084FC',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0x3b0764, clothSub: 0x0f172a, armor: 0xc084fc, trim: 0x22d3ee, weapon: 0xf0abfc, glow: 0x22d3ee, glow2: 0xfacc15, hair: 0xf5d0fe, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 7. NECROMANTE
  {
    className: 'necromante',
    avatarKey: 'necromancer',
    gold: [
      {
        slug: 'farao_ossos',
        name: 'Faraó das Dunas Eternas',
        subtitle: 'Ouro Fúnebre e Lápis-Lazúli',
        description: 'Vestes reais das pirâmides antigas com ornamentos dourados e energia turquesa ancestral.',
        badge: 'FARAÓ',
        iconName: 'Crown',
        color: '#D97706',
        accentGlow: '#2DD4BF',
        palette: { clothMain: 0x1e3a8a, clothSub: 0x18181b, armor: 0xf59e0b, trim: 0xfbbf24, weapon: 0x2dd4bf, glow: 0x2dd4bf, accessories: ['crown'] },
      },
      {
        slug: 'sangue_lunar',
        name: 'Senhor da Lua Carmesim',
        subtitle: 'Ritualista do Eclipse Rubro',
        description: 'Manto negro com bordados cor de sangue que canaliza espíritos sob o eclipse vermelho.',
        badge: 'ECLIPSE',
        iconName: 'Skull',
        color: '#DC2626',
        accentGlow: '#FB7185',
        palette: { clothMain: 0x18181b, clothSub: 0x991b1b, armor: 0x52525b, trim: 0xef4444, weapon: 0xf43f5e, glow: 0xef4444, accessories: ['back_ring', 'orbit_orbs'] },
      },
    ],
    rainbow: [
      {
        slug: 'almas_prismaticas',
        name: 'Pastor das Almas Prismáticas',
        subtitle: 'Espectros de Luz Multicolorida',
        description: 'Invoca espíritos translúcidos em tons de aurora, transformando a necromancia em arte etérea.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#A855F7',
        accentGlow: '#34D399',
        palette: { clothMain: 0x1e1b4b, clothSub: 0x06b6d4, armor: 0xe2e8f0, trim: 0xe879f9, weapon: 0x34d399, glow: 0xe879f9, glow2: 0x34d399, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'lich_opala',
        name: 'Monarca de Opala Espectral',
        subtitle: 'Asas Fantasmagóricas do Infinito',
        description: 'Coroado com cristais iridescentes, comanda energias além da vida e da morte.',
        badge: 'OPALA',
        iconName: 'Crown',
        color: '#22D3EE',
        accentGlow: '#EC4899',
        palette: { clothMain: 0x0f172a, clothSub: 0x701a75, armor: 0xf8fafc, trim: 0x22d3ee, weapon: 0xf472b6, glow: 0x22d3ee, glow2: 0xf472b6, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 8. DRUIDA
  {
    className: 'druida',
    avatarKey: 'druid',
    gold: [
      {
        slug: 'outono_dourado',
        name: 'Guardião do Outono',
        subtitle: 'Folhas Âmbar da Colheita',
        description: 'Manto nas cores do bosque outonal com chifres adornados em folhas douradas e cobre.',
        badge: 'OUTONO',
        iconName: 'TreePine',
        color: '#EA580C',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0xc2410c, clothSub: 0x713f12, armor: 0xd97706, trim: 0xfbbf24, weapon: 0xf59e0b, glow: 0xfbbf24, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'bosque_invernal',
        name: 'Sábio do Bosque Nevado',
        subtitle: 'Espírito da Geada Silenciosa',
        description: 'Vestes azul-gelo e neve fresca, protegendo as raízes adormecidas sob o inverno rigoroso.',
        badge: 'INVERNO',
        iconName: 'Snowflake',
        color: '#0EA5E9',
        accentGlow: '#BAE6FD',
        palette: { clothMain: 0x0369a1, clothSub: 0xf0f9ff, armor: 0xcbd5e1, trim: 0x7dd3fc, weapon: 0x38bdf8, glow: 0x7dd3fc, accessories: ['ground_aura', 'orbit_shards'] },
      },
    ],
    rainbow: [
      {
        slug: 'floresta_encantada',
        name: 'Espírito da Floresta Arco-Íris',
        subtitle: 'Flora Bioluminescente Mítica',
        description: 'Faz desabrochar esporos e pétalas luminescentes em todas as cores da natureza mágica.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#34D399',
        accentGlow: '#F472B6',
        palette: { clothMain: 0x10b981, clothSub: 0xec4899, armor: 0xfef3c7, trim: 0xfde047, weapon: 0x38bdf8, glow: 0x34d399, glow2: 0xf472b6, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'avatar_gaia',
        name: 'Avatar Prismático de Gaia',
        subtitle: 'Asas da Criação Elemental',
        description: 'A própria essência viva da terra em forma radiante, cercada por luzes boreais e vida pura.',
        badge: 'GAIA',
        iconName: 'Sun',
        color: '#22D3EE',
        accentGlow: '#A3E635',
        palette: { clothMain: 0x0d9488, clothSub: 0x7c3aed, armor: 0xfef08a, trim: 0xa3e635, weapon: 0x22d3ee, glow: 0xa3e635, glow2: 0xc084fc, rainbowShimmer: true, accessories: ['wings', 'ground_aura', 'prism_halo'] },
      },
    ],
  },

  // 9. MAGO RÚNICO
  {
    className: 'mago_runico',
    avatarKey: 'rune_mage',
    gold: [
      {
        slug: 'carmesim_selado',
        name: 'Sábio dos Selos Rubros',
        subtitle: 'Escrita Proibida em Ouro',
        description: 'Túnica bordô com tábuas douradas gravadas com glifos antigos de poder absoluto.',
        badge: 'SELOS',
        iconName: 'BookOpen',
        color: '#BE123C',
        accentGlow: '#F59E0B',
        palette: { clothMain: 0x9f1239, clothSub: 0x1c1917, armor: 0xf59e0b, trim: 0xfbbf24, weapon: 0xf59e0b, glow: 0xfb7185, accessories: ['orbit_shards'] },
      },
      {
        slug: 'jade_ancestral',
        name: 'Arquivista de Jade',
        subtitle: 'Runas Esculpidas na Pedra Verde',
        description: 'Vestes esmeralda e bronze polido com glifos que brilham com sabedoria milenar.',
        badge: 'JADE',
        iconName: 'Sparkles',
        color: '#059669',
        accentGlow: '#34D399',
        palette: { clothMain: 0x065f46, clothSub: 0xfef3c7, armor: 0xd97706, trim: 0x34d399, weapon: 0x10b981, glow: 0x34d399, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'runa_espectral',
        name: 'Mestre das Runas Arco-Íris',
        subtitle: 'Alfabeto da Luz Primordial',
        description: 'Seus grimórios flutuam em energia prismática, escrevendo feitiços multicoloridos no ar.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#8B5CF6',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x4f46e5, clothSub: 0xec4899, armor: 0xf8fafc, trim: 0xfde047, weapon: 0x38bdf8, glow: 0x38bdf8, glow2: 0xf472b6, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'arquimago_infinito',
        name: 'Oráculo do Espectro Infinito',
        subtitle: 'Mitra Cristalina Multidimensional',
        description: 'Decifra a linguagem secreta do universo através de anéis e asas de luz pura.',
        badge: 'INFINITO',
        iconName: 'Crown',
        color: '#EC4899',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0xf8fafc, clothSub: 0x6d28d9, armor: 0xfacc15, trim: 0x22d3ee, weapon: 0xe879f9, glow: 0xe879f9, glow2: 0xfde047, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 10. BERSERKER
  {
    className: 'berserker',
    avatarKey: 'berserker',
    gold: [
      {
        slug: 'lobo_gelo',
        name: 'Fúria do Norte Gelado',
        subtitle: 'Peles Árticas e Machados de Gelo',
        description: 'Guerreiro das geleiras com aço azulado que parte escudos em estilhaços congelantes.',
        badge: 'GLACIAL',
        iconName: 'Snowflake',
        color: '#0284C7',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x0c4a6e, clothSub: 0xe2e8f0, armor: 0x94a3b8, trim: 0x38bdf8, weapon: 0x7dd3fc, glow: 0x38bdf8, accessories: ['spiked_pauldrons'] },
      },
      {
        slug: 'rei_barbaro',
        name: 'Rei Bárbaro Dourado',
        subtitle: 'Campeão Invicto das Arenas',
        description: 'Armadura de ouro martelado e peles negras, ostentando cicatrizes e troféus de cem batalhas.',
        badge: 'CAMPEÃO',
        iconName: 'Crown',
        color: '#D97706',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x1c1917, clothSub: 0xb45309, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfacc15, accessories: ['crown', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'furia_prismatica',
        name: 'Fúria Prismática',
        subtitle: 'Tempestade de Energia Multicolorida',
        description: 'Sua ira canaliza raios arco-íris que explodem em ondas cromáticas a cada golpe.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Flame',
        color: '#F43F5E',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0xbe123c, clothSub: 0x312e81, armor: 0xf8fafc, trim: 0x22d3ee, weapon: 0xf472b6, glow: 0xf43f5e, glow2: 0x22d3ee, rainbowShimmer: true, accessories: ['spiked_pauldrons', 'prism_orbs'] },
      },
      {
        slug: 'dragao_aurora',
        name: 'Berserker Dragão-Aurora',
        subtitle: 'Asas Dracônicas do Espectro',
        description: 'Desperta asas dracônicas iridescentes e poder titânico forjado na luz das estrelas.',
        badge: 'DRACÔNICO',
        iconName: 'Sparkles',
        color: '#A855F7',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x581c87, clothSub: 0x0f172a, armor: 0xfde047, trim: 0xc084fc, weapon: 0x38bdf8, glow: 0xc084fc, glow2: 0xfde047, rainbowShimmer: true, accessories: ['dragon_wings', 'prism_halo'] },
      },
    ],
  },

  // 11. CARRASCO DO VAZIO
  {
    className: 'carrasco_vazio',
    avatarKey: 'void_executioner',
    gold: [
      {
        slug: 'shogun_carmesim',
        name: 'Shogun Carmesim',
        subtitle: 'Armadura Laqueada Vermelha',
        description: 'Placas de laca carmesim com amarrações douradas e katana forjada em fogo imperial.',
        badge: 'SHOGUN',
        iconName: 'Swords',
        color: '#DC2626',
        accentGlow: '#F59E0B',
        palette: { clothMain: 0x991b1b, clothSub: 0x18181b, armor: 0x7f1d1d, trim: 0xf59e0b, weapon: 0xfca5a5, glow: 0xef4444, accessories: ['orbit_shards'] },
      },
      {
        slug: 'ronin_jade',
        name: 'Ronin de Jade Negro',
        subtitle: 'Lâmina da Lua Esmeralda',
        description: 'Armadura grafite e seda esmeralda com corte espectral de jade luminoso.',
        badge: 'RONIN',
        iconName: 'Swords',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0x065f46, clothSub: 0x111827, armor: 0x334155, trim: 0x34d399, weapon: 0x34d399, glow: 0x10b981, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'corte_prismatico',
        name: 'Carrasco do Corte Prismático',
        subtitle: 'Katana que Divide a Luz',
        description: 'Cada golpe de sua lâmina cristalina abre fendas arco-íris no espaço-tempo.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x1e1b4b, clothSub: 0xbe185d, armor: 0xf8fafc, trim: 0x38bdf8, weapon: 0xf472b6, glow: 0xec4899, glow2: 0x38bdf8, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'soberano_eclipse_prisma',
        name: 'Soberano do Eclipse Arco-Íris',
        subtitle: 'Asas do Vazio Luminescente',
        description: 'Domina a dualidade entre o vazio profundo e o espectro completo de luz celestial.',
        badge: 'ECLIPSE',
        iconName: 'Crown',
        color: '#8B5CF6',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x0f172a, clothSub: 0x6d28d9, armor: 0xfef3c7, trim: 0xfacc15, weapon: 0x22d3ee, glow: 0xa855f7, glow2: 0xfacc15, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 12. PALADINO
  {
    className: 'paladino',
    avatarKey: 'paladin',
    gold: [
      {
        slug: 'templario_esmeralda',
        name: 'Templário da Esperança',
        subtitle: 'Escudo da Ordem Verdejante',
        description: 'Armadura branca-prateada com tabardo esmeralda e escudo consagrado à proteção da vida.',
        badge: 'ORDEM',
        iconName: 'Shield',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0x059669, clothSub: 0xf8fafc, armor: 0xe2e8f0, trim: 0xf59e0b, weapon: 0x34d399, glow: 0x34d399, accessories: ['halo'] },
      },
      {
        slug: 'bastiao_rubro',
        name: 'Cruzado Rubro',
        subtitle: 'Voto Inquebrável da Chama',
        description: 'Couraça de ferro negro e manto escarlate com brasão dourado incandescente.',
        badge: 'CRUZADO',
        iconName: 'Flame',
        color: '#DC2626',
        accentGlow: '#FB923C',
        palette: { clothMain: 0xb91c1c, clothSub: 0x18181b, armor: 0x3f3f46, trim: 0xf59e0b, weapon: 0xfb923c, glow: 0xf97316, accessories: ['spiked_pauldrons', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'egide_arco_iris',
        name: 'Égide do Arco-Íris',
        subtitle: 'Escudo da Aliança Celeste',
        description: 'Seu escudo projeta uma barreira prismática que reflete a luz divina em sete cores.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Shield',
        color: '#38BDF8',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xffffff, clothSub: 0x0ea5e9, armor: 0xfef08a, trim: 0xf472b6, weapon: 0x38bdf8, glow: 0xfde047, glow2: 0x38bdf8, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'serafim_supremo',
        name: 'Serafim Prismático Supremo',
        subtitle: 'Asas Divinas do Amanhecer Eterno',
        description: 'Envolto por glória celestial multicolorida, é o símbolo máximo de fé e invencibilidade.',
        badge: 'SERAFIM',
        iconName: 'Crown',
        color: '#F472B6',
        accentGlow: '#34D399',
        palette: { clothMain: 0xfdf2f8, clothSub: 0x7c3aed, armor: 0xf8fafc, trim: 0x34d399, weapon: 0xfde047, glow: 0xf472b6, glow2: 0x34d399, rainbowShimmer: true, accessories: ['wings', 'prism_halo', 'ground_aura'] },
      },
    ],
  },

  // 13. LANCEIRO
  {
    className: 'lanceiro',
    avatarKey: 'lancer',
    gold: [
      {
        slug: 'guarda_jade',
        name: 'Lanceiro Imperial de Jade',
        subtitle: 'Lança do Dragão Verde',
        description: 'Armadura dourada e túnica verde-imperial inspirada nos generais das dinastias orientais.',
        badge: 'JADE',
        iconName: 'Swords',
        color: '#059669',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0x047857, clothSub: 0x1c1917, armor: 0xd97706, trim: 0xfbbf24, weapon: 0x34d399, glow: 0x34d399, accessories: ['orbit_shards'] },
      },
      {
        slug: 'valquiria_gelo',
        name: 'Lança da Geada Real',
        subtitle: 'Aço Glacial de Alta Perfuração',
        description: 'Placas prateadas e manto safira com ponta de lança forjada em gelo eterno.',
        badge: 'GEADA',
        iconName: 'Snowflake',
        color: '#0284C7',
        accentGlow: '#7DD3FC',
        palette: { clothMain: 0x0369a1, clothSub: 0x0f172a, armor: 0xe2e8f0, trim: 0x7dd3fc, weapon: 0x38bdf8, glow: 0x38bdf8, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'cometa_prisma',
        name: 'Lanceiro do Cometa',
        subtitle: 'Estocada de Luz Multicolorida',
        description: 'Cada investida deixa um rastro luminoso de arco-íris como um meteoro cruzando o céu.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#22D3EE',
        accentGlow: '#F472B6',
        palette: { clothMain: 0x0e7490, clothSub: 0x701a75, armor: 0xf8fafc, trim: 0xf472b6, weapon: 0x22d3ee, glow: 0x22d3ee, glow2: 0xf472b6, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'dragao_arco_iris',
        name: 'Dragão Celeste Arco-Íris',
        subtitle: 'Asas Iridescentes do Céu',
        description: 'Armadura alada que brilha como um dragão de cristal atravessando as nuvens.',
        badge: 'CELESTE',
        iconName: 'Crown',
        color: '#A855F7',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x6d28d9, clothSub: 0xec4899, armor: 0xfef9c3, trim: 0xfacc15, weapon: 0xe879f9, glow: 0xfde047, glow2: 0x38bdf8, rainbowShimmer: true, accessories: ['dragon_wings', 'prism_halo'] },
      },
    ],
  },

  // 14. BARDO
  {
    className: 'bardo',
    avatarKey: 'bard',
    gold: [
      {
        slug: 'trovador_esmeralda',
        name: 'Trovador da Taverna Real',
        subtitle: 'Veludo Verde e Alaúde de Ouro',
        description: 'Casaco verde-esmeralda com bordados dourados para celebrar grandes vitórias com música viva.',
        badge: 'TROVADOR',
        iconName: 'Music',
        color: '#10B981',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0x059669, clothSub: 0xfef3c7, armor: 0xf59e0b, trim: 0xfbbf24, weapon: 0xd97706, glow: 0x34d399, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'fantasma_opera',
        name: 'Virtuoso Escarlate',
        subtitle: 'Sinfonia da Gala Carmesim',
        description: 'Traje de gala vermelho-rubi e negro com detalhes prateados para concertos inesquecíveis.',
        badge: 'GALA',
        iconName: 'Music',
        color: '#E11D48',
        accentGlow: '#FB7185',
        palette: { clothMain: 0xbe123c, clothSub: 0x18181b, armor: 0xe2e8f0, trim: 0xf59e0b, weapon: 0xf43f5e, glow: 0xfb7185, accessories: ['halo', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'sinfonia_cores',
        name: 'Maestro das Sete Notas',
        subtitle: 'Acordes de Luz Arco-Íris',
        description: 'Cada nota de seu alaúde cristalino libera partículas vibrantes que pintam o campo de batalha.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Music',
        color: '#EC4899',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0xdb2777, clothSub: 0x38bdf8, armor: 0xfef08a, trim: 0xfacc15, weapon: 0x38bdf8, glow: 0xf472b6, glow2: 0x22d3ee, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'estrela_pop_astral',
        name: 'Ídolo da Aurora Estelar',
        subtitle: 'Asas Musicais Holográficas',
        description: 'Brilha como um concerto celestial inteiro, envolvendo aliados em harmonias iridescentes.',
        badge: 'ESTELAR',
        iconName: 'Sparkles',
        color: '#A855F7',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x7c3aed, clothSub: 0xf8fafc, armor: 0xf472b6, trim: 0x22d3ee, weapon: 0xfde047, glow: 0xfde047, glow2: 0xc084fc, rainbowShimmer: true, accessories: ['wings', 'prism_orbs'] },
      },
    ],
  },

  // 15. MAGO DE GELO
  {
    className: 'mago_gelo',
    avatarKey: 'ice_mage',
    gold: [
      {
        slug: 'cristal_rosa',
        name: 'Conjurador do Quartzo Rosa',
        subtitle: 'Gelo Rosado das Montanhas Altas',
        description: 'Manto branco-rosado com cristais de quartzo congelado que cintilam sob a luz da manhã.',
        badge: 'QUARTZO',
        iconName: 'Snowflake',
        color: '#EC4899',
        accentGlow: '#F9A8D4',
        palette: { clothMain: 0xfdf2f8, clothSub: 0xbe185d, armor: 0xe2e8f0, trim: 0xf472b6, weapon: 0xf9a8d4, glow: 0xf472b6, accessories: ['orbit_shards'] },
      },
      {
        slug: 'geada_abissal',
        name: 'Lorde da Geada Profunda',
        subtitle: 'Gelo Negro dos Mares Polares',
        description: 'Vestes azul-abissal e prata escurecida, congelando inimigos com frio absoluto.',
        badge: 'ABISSAL',
        iconName: 'Snowflake',
        color: '#1D4ED8',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x0f172a, clothSub: 0x1d4ed8, armor: 0x64748b, trim: 0x38bdf8, weapon: 0x60a5fa, glow: 0x38bdf8, accessories: ['crown', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'prisma_gelo',
        name: 'Imperador do Gelo Prismático',
        subtitle: 'Refração Cristalina Arco-Íris',
        description: 'Seus cristais de gelo atuam como prismas vivos, espalhando feixes arco-íris congelantes.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#38BDF8',
        accentGlow: '#E879F9',
        palette: { clothMain: 0xe0f2fe, clothSub: 0x7c3aed, armor: 0xf8fafc, trim: 0x38bdf8, weapon: 0xe879f9, glow: 0x38bdf8, glow2: 0xe879f9, hair: 0xffffff, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'aurora_polar',
        name: 'Soberano da Aurora Polar',
        subtitle: 'Asas de Cristal Boreal',
        description: 'Canaliza as auroras do polo celeste em tempestades de neve iridescentes.',
        badge: 'BOREAL',
        iconName: 'Crown',
        color: '#2DD4BF',
        accentGlow: '#A855F7',
        palette: { clothMain: 0x0f172a, clothSub: 0x14b8a6, armor: 0xcffafe, trim: 0xa855f7, weapon: 0x2dd4bf, glow: 0x2dd4bf, glow2: 0xc084fc, hair: 0xccfbf1, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 16. SNIPER
  {
    className: 'sniper',
    avatarKey: 'sniper',
    gold: [
      {
        slug: 'fantasma_neve',
        name: 'Atirador Ártico',
        subtitle: 'Camuflagem Branca de Alta Altitude',
        description: 'Uniforme branco-neve com rifle de precisão cromado e mira térmica azul-gelo.',
        badge: 'ÁRTICO',
        iconName: 'Crosshair',
        color: '#0EA5E9',
        accentGlow: '#7DD3FC',
        palette: { clothMain: 0xf1f5f9, clothSub: 0x334155, armor: 0x94a3b8, trim: 0x38bdf8, weapon: 0xcbd5e1, glow: 0x38bdf8, accessories: ['orbit_shards'] },
      },
      {
        slug: 'escorpiao_areia',
        name: 'Olho de Falcão Dourado',
        subtitle: 'Operações Especiais do Deserto',
        description: 'Equipamento ocre e grafite com mira laser âmbar calibrada para tiros a longa distância.',
        badge: 'DESERTO',
        iconName: 'Target',
        color: '#D97706',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0x92400e, clothSub: 0x1c1917, armor: 0x78716c, trim: 0xfbbf24, weapon: 0x44403c, glow: 0xf59e0b, accessories: ['ground_aura', 'back_ring'] },
      },
    ],
    rainbow: [
      {
        slug: 'laser_espectral',
        name: 'Atirador Laser Arco-Íris',
        subtitle: 'Rifle de Feixe Multiespectral',
        description: 'Traje futurista branco-obsidiana com mira holográfica prismática que corta a arena em luz.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#22D3EE',
        accentGlow: '#EC4899',
        palette: { clothMain: 0x0f172a, clothSub: 0xec4899, armor: 0xf8fafc, trim: 0x22d3ee, weapon: 0x38bdf8, glow: 0x22d3ee, glow2: 0xec4899, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'horizonte_eventos',
        name: 'Vigia do Horizonte Prismático',
        subtitle: 'Asas Fotônicas de Precisão',
        description: 'Equipado com propulsores luminosos e ótica quântica capaz de acertar alvos entre dimensões.',
        badge: 'QUÂNTICO',
        iconName: 'Zap',
        color: '#A855F7',
        accentGlow: '#34D399',
        palette: { clothMain: 0x312e81, clothSub: 0x065f46, armor: 0xe2e8f0, trim: 0x34d399, weapon: 0xc084fc, glow: 0x34d399, glow2: 0xc084fc, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 17. MAGO ELÉTRICO
  {
    className: 'mago_eletrico',
    avatarKey: 'electric_mage',
    gold: [
      {
        slug: 'trovao_carmesim',
        name: 'Tempestade Rubra',
        subtitle: 'Relâmpagos de Alta Tensão',
        description: 'Manto carmesim-escuro com bobinas de cobre que disparam descargas vermelhas fulminantes.',
        badge: 'ALTA TENSÃO',
        iconName: 'Zap',
        color: '#EF4444',
        accentGlow: '#FB7185',
        palette: { clothMain: 0x991b1b, clothSub: 0x18181b, armor: 0xb45309, trim: 0xf87171, weapon: 0xef4444, glow: 0xf43f5e, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'volt_esmeralda',
        name: 'Condutor Esmeralda',
        subtitle: 'Energia Bioelétrica Pura',
        description: 'Vestes verde-escuro e latão que conduzem relâmpagos esmeralda em cadeia.',
        badge: 'BIOVOLT',
        iconName: 'Zap',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0x064e3b, clothSub: 0x0f172a, armor: 0x94a3b8, trim: 0x34d399, weapon: 0x10b981, glow: 0x34d399, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'raio_arco_iris',
        name: 'Senhor dos Raios Arco-Íris',
        subtitle: 'Descargas Cromáticas Puras',
        description: 'Cada relâmpago salta entre inimigos alternando cores neon com brilho eletrizante.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Zap',
        color: '#FACC15',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x1e1b4b, clothSub: 0x0284c7, armor: 0xfef08a, trim: 0xf472b6, weapon: 0xfde047, glow: 0x22d3ee, glow2: 0xf472b6, hair: 0xfef08a, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'deus_tempestade_prisma',
        name: 'Divindade da Tempestade Prismática',
        subtitle: 'Asas de Plasma Multicolorido',
        description: 'Planando em correntes elétricas iridescentes, ilumina todo o céu com trovões cromáticos.',
        badge: 'PLASMA',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0xf8fafc, clothSub: 0x7c3aed, armor: 0x38bdf8, trim: 0xfacc15, weapon: 0xec4899, glow: 0xfacc15, glow2: 0x22d3ee, hair: 0xe0f2fe, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 18. OMNIMAGO
  {
    className: 'omnimago',
    avatarKey: 'omnimage',
    gold: [
      {
        slug: 'mestre_obsidiana',
        name: 'Arquimago de Ônix',
        subtitle: 'Equilíbrio no Abismo Dourado',
        description: 'Vestes negras como a noite estrelada com coroa dourada e cristais incandescentes.',
        badge: 'ÔNIX',
        iconName: 'Crown',
        color: '#F59E0B',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0x18181b, clothSub: 0x27272a, armor: 0xf59e0b, trim: 0xfbbf24, weapon: 0xf59e0b, glow: 0xfbbf24, accessories: ['crown'] },
      },
      {
        slug: 'sabio_escarlate',
        name: 'Sábio da Chama Real',
        subtitle: 'Manto Imperial dos Quatro Elementos',
        description: 'Túnica carmesim e marfim que harmoniza fogo, gelo, vento e raio sob domínio real.',
        badge: 'IMPERIAL',
        iconName: 'Flame',
        color: '#E11D48',
        accentGlow: '#FB7185',
        palette: { clothMain: 0xbe123c, clothSub: 0xfef3c7, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfb7185, glow: 0xf43f5e, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'prisma_absoluto',
        name: 'Omnimago do Prisma Absoluto',
        subtitle: 'Convergência de Todas as Cores',
        description: 'A forma mais pura da magia elemental, fundindo luz branca em um caleidoscópio vivo.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0xffffff, clothSub: 0x7c3aed, armor: 0x38bdf8, trim: 0xfacc15, weapon: 0xf472b6, glow: 0x22d3ee, glow2: 0xf472b6, hair: 0xfef08a, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'entidade_arco_iris',
        name: 'Entidade do Espectro Infinito',
        subtitle: 'Asas Cósmicas da Criação',
        description: 'Transcende os elementos clássicos, flutuando com asas prismáticas e aura de pura criação.',
        badge: 'MÍTICO',
        iconName: 'Crown',
        color: '#38BDF8',
        accentGlow: '#A855F7',
        palette: { clothMain: 0x1e1b4b, clothSub: 0xec4899, armor: 0xf8fafc, trim: 0x34d399, weapon: 0xfde047, glow: 0xa855f7, glow2: 0x34d399, hair: 0xf5d0fe, rainbowShimmer: true, accessories: ['wings', 'prism_halo', 'ground_aura'] },
      },
    ],
  },

  // 19. MAGO DE VENTO
  {
    className: 'mago_vento',
    avatarKey: 'wind_mage',
    gold: [
      {
        slug: 'brisa_cerejeira',
        name: 'Brisa de Sakura',
        subtitle: 'Ventos da Primavera Rosada',
        description: 'Manto rosa-suave e marfim que espalha pétalas em redemoinhos leves e velozes.',
        badge: 'SAKURA',
        iconName: 'Wind',
        color: '#EC4899',
        accentGlow: '#F9A8D4',
        palette: { clothMain: 0xfdf2f8, clothSub: 0xdb2777, armor: 0xf59e0b, trim: 0xf9a8d4, weapon: 0xf472b6, glow: 0xf472b6, hair: 0xfbcfe8, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'vendaval_dourado',
        name: 'Ciclone do Deserto',
        subtitle: 'Tempestade de Areia e Ouro',
        description: 'Vestes âmbar e bronze que invocam redemoinhos escaldantes pelas dunas.',
        badge: 'CICLONE',
        iconName: 'Wind',
        color: '#D97706',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0xb45309, clothSub: 0xfef3c7, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xf59e0b, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'zephyro_arco_iris',
        name: 'Zéfiro do Arco-Íris',
        subtitle: 'Correntes de Ar Iridescentes',
        description: 'Transforma rajadas de vento em fitas luminosas de sete cores que dançam pelo campo.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Wind',
        color: '#22D3EE',
        accentGlow: '#A3E635',
        palette: { clothMain: 0x06b6d4, clothSub: 0xfef3c7, armor: 0xf8fafc, trim: 0xf472b6, weapon: 0x34d399, glow: 0x22d3ee, glow2: 0xf472b6, hair: 0xcffafe, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'silfide_celeste',
        name: 'Sílfide da Aurora Celeste',
        subtitle: 'Asas Etéreas do Firmamento',
        description: 'Alça voo envolta em asas prismáticas que espalham ventos perfumados de luz estelar.',
        badge: 'SÍLFIDE',
        iconName: 'Sparkles',
        color: '#A855F7',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0xf5f3ff, clothSub: 0x7c3aed, armor: 0x38bdf8, trim: 0xfde047, weapon: 0xc084fc, glow: 0x38bdf8, glow2: 0xc084fc, hair: 0xe9d5ff, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 20. CARTOMANTE
  {
    className: 'cartomante',
    avatarKey: 'cartomante',
    gold: [
      {
        slug: 'dama_copas',
        name: 'Rainha de Copas Escarlate',
        subtitle: 'Baralho da Corte Real',
        description: 'Vestido vermelho-veludo com detalhes brancos e dourados dignos da realeza dos jogos.',
        badge: 'COPAS',
        iconName: 'Sparkles',
        color: '#E11D48',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0xbe123c, clothSub: 0xf8fafc, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xf43f5e, glow: 0xfb7185, accessories: ['crown'] },
      },
      {
        slug: 'oraculo_esmeralda',
        name: 'Vidente da Fortuna Verde',
        subtitle: 'Cartas do Destino Próspero',
        description: 'Manto verde-esmeralda com bordados de ouro antigo, atraindo sorte em cada jogada.',
        badge: 'FORTUNA',
        iconName: 'Sparkles',
        color: '#059669',
        accentGlow: '#34D399',
        palette: { clothMain: 0x065f46, clothSub: 0x0f172a, armor: 0xd97706, trim: 0x34d399, weapon: 0x10b981, glow: 0x34d399, accessories: ['orbit_orbs', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'baralho_holografico',
        name: 'Mestra do Baralho Holográfico',
        subtitle: 'Cartas Foil Arco-Íris',
        description: 'Cada carta lançada brilha como uma relíquia holográfica rara, distorcendo o destino em cores.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0x7c3aed, clothSub: 0xec4899, armor: 0xf8fafc, trim: 0x22d3ee, weapon: 0xfde047, glow: 0x22d3ee, glow2: 0xf472b6, hair: 0xf5d0fe, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'imperatriz_tarot',
        name: 'Imperatriz do Tarô Astral',
        subtitle: 'Asas Estelares do Destino',
        description: 'Guardiã dos arcanos maiores, cercada por asas luminosas e constelações prismáticas.',
        badge: 'ARCANO',
        iconName: 'Crown',
        color: '#38BDF8',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x1e1b4b, clothSub: 0xfef3c7, armor: 0xfacc15, trim: 0x38bdf8, weapon: 0xe879f9, glow: 0xfde047, glow2: 0x38bdf8, hair: 0xe0f2fe, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 21. CEIFADOR
  {
    className: 'ceifador',
    avatarKey: 'ceifador',
    gold: [
      {
        slug: 'ceifador_gelo',
        name: 'Ceifador do Inverno Eterno',
        subtitle: 'Foice de Gelo Sombrio',
        description: 'Manto azul-glacial e aço congelado que colhe o calor vital de todos ao redor.',
        badge: 'GLACIAL',
        iconName: 'Snowflake',
        color: '#0284C7',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x0f172a, clothSub: 0x0369a1, armor: 0x94a3b8, trim: 0x38bdf8, weapon: 0x7dd3fc, glow: 0x38bdf8, accessories: ['orbit_shards'] },
      },
      {
        slug: 'ceifador_dourado',
        name: 'Anjo da Colheita Dourada',
        subtitle: 'Manto Marfim e Foice Solar',
        description: 'Vestes cerimoniais brancas com ornamentos dourados e lâmina reluzente de julgamento.',
        badge: 'SOLAR',
        iconName: 'Sun',
        color: '#D97706',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xfef3c7, clothSub: 0x451a03, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfacc15, accessories: ['halo', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'foice_nebulosa',
        name: 'Ceifador da Nebulosa',
        subtitle: 'Foice de Cristal Cósmico',
        description: 'Sua foice brilha em espectros neon, ceifando sombras com cortes de luz pura.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#A855F7',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0x18181b, clothSub: 0x7c3aed, armor: 0xe2e8f0, trim: 0x22d3ee, weapon: 0xe879f9, glow: 0x22d3ee, glow2: 0xec4899, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'arcanjo_fim_prisma',
        name: 'Soberano do Véu Prismático',
        subtitle: 'Asas Etéreas do Além',
        description: 'Desdobra asas translúcidas multicoloridas enquanto conduz almas através do horizonte arco-íris.',
        badge: 'VÉU',
        iconName: 'Crown',
        color: '#F43F5E',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x0f172a, clothSub: 0xbe123c, armor: 0xf8fafc, trim: 0xfde047, weapon: 0x38bdf8, glow: 0xf43f5e, glow2: 0x38bdf8, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 22. INVOCADOR
  {
    className: 'invocador',
    avatarKey: 'invocador',
    gold: [
      {
        slug: 'mestre_cinzas',
        name: 'Invocador das Brasas',
        subtitle: 'Pacto com Feras Ígneas',
        description: 'Manto marrom-vulcânico e detalhes incandescentes para comandar espíritos de fogo.',
        badge: 'BRASAS',
        iconName: 'Flame',
        color: '#EA580C',
        accentGlow: '#FB923C',
        palette: { clothMain: 0x7c2d12, clothSub: 0x1c1917, armor: 0xf59e0b, trim: 0xfb923c, weapon: 0xf97316, glow: 0xfb923c, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'guardiao_safira',
        name: 'Conjurador da Lua Azul',
        subtitle: 'Portais do Reino Safira',
        description: 'Vestes azul-noite com bordados prateados que abrem portais luminosos de cristal.',
        badge: 'SAFIRA',
        iconName: 'Sparkles',
        color: '#2563EB',
        accentGlow: '#60A5FA',
        palette: { clothMain: 0x1e3a8a, clothSub: 0xf1f5f9, armor: 0xcbd5e1, trim: 0x60a5fa, weapon: 0x38bdf8, glow: 0x60a5fa, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'portal_arco_iris',
        name: 'Tecelão dos Portais Arco-Íris',
        subtitle: 'Chamado Multidimensional',
        description: 'Abre fendas prismáticas por onde criaturas astrais surgem banhadas em sete cores.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#22D3EE',
        accentGlow: '#E879F9',
        palette: { clothMain: 0x4f46e5, clothSub: 0x06b6d4, armor: 0xf8fafc, trim: 0xf472b6, weapon: 0x22d3ee, glow: 0xe879f9, glow2: 0x22d3ee, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'monarca_astral',
        name: 'Monarca das Feras Celestes',
        subtitle: 'Asas da Constelação Viva',
        description: 'Traje real iridescente que une o invocador às constelações vivas do firmamento.',
        badge: 'CELESTE',
        iconName: 'Crown',
        color: '#F472B6',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xfef3c7, clothSub: 0x7c3aed, armor: 0xfacc15, trim: 0xf472b6, weapon: 0xfde047, glow: 0xfde047, glow2: 0x34d399, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 23. ALQUIMISTA
  {
    className: 'alquimista',
    avatarKey: 'alquimista',
    gold: [
      {
        slug: 'botanico_real',
        name: 'Botânico Real',
        subtitle: 'Elixires de Ouro e Ervas Raras',
        description: 'Jaleco creme com colete esmeralda e frascos de latão polido repletos de essências puras.',
        badge: 'BOTÂNICO',
        iconName: 'FlaskConical',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0xfefce8, clothSub: 0x065f46, armor: 0xd97706, trim: 0xfbbf24, weapon: 0x34d399, glow: 0x34d399, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'mestre_cobalto',
        name: 'Químico Cobalto',
        subtitle: 'Reagentes de Nitrogênio Azul',
        description: 'Traje de laboratório azul-safira com tanques pressurizados de vapor criogênico.',
        badge: 'CRIO',
        iconName: 'FlaskConical',
        color: '#0284C7',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x1e3a8a, clothSub: 0xe2e8f0, armor: 0x94a3b8, trim: 0x38bdf8, weapon: 0x38bdf8, glow: 0x38bdf8, accessories: ['ground_aura', 'orbit_shards'] },
      },
    ],
    rainbow: [
      {
        slug: 'elixir_arco_iris',
        name: 'Mestre do Elixir Arco-Íris',
        subtitle: 'Fórmula da Panaceia Cromática',
        description: 'Seus frascos borbulham com líquidos fluorescentes em todas as cores do espectro alquímico.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#A855F7',
        accentGlow: '#34D399',
        palette: { clothMain: 0xf8fafc, clothSub: 0x9333ea, armor: 0xfacc15, trim: 0x22d3ee, weapon: 0x34d399, glow: 0xec4899, glow2: 0x34d399, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'transmutador_cosmico',
        name: 'Transmutador da Pedra Astral',
        subtitle: 'Asas da Grande Obra Prismática',
        description: 'Alcançou a transmutação perfeita, irradiando energia estelar multicolorida em cada mistura.',
        badge: 'ASTRAL',
        iconName: 'Crown',
        color: '#22D3EE',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x1e1b4b, clothSub: 0x06b6d4, armor: 0xfef08a, trim: 0xf472b6, weapon: 0xfde047, glow: 0x22d3ee, glow2: 0xfde047, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 24. DANÇARINA DO TEMPO
  {
    className: 'dancarina_tempo',
    avatarKey: 'dancarina_tempo',
    gold: [
      {
        slug: 'cisne_prata',
        name: 'Cisne de Prata Lunar',
        subtitle: 'Balé sob a Luz da Lua Cheia',
        description: 'Tutu branco-lunar com corpete azul-prateado e floretes que refletem o luar.',
        badge: 'LUNAR',
        iconName: 'Sparkles',
        color: '#38BDF8',
        accentGlow: '#BAE6FD',
        palette: { clothMain: 0xf8fafc, clothSub: 0x1e40af, armor: 0xe2e8f0, trim: 0x7dd3fc, weapon: 0xbae6fd, glow: 0x38bdf8, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'valsa_dourada',
        name: 'Valsa da Ampulheta Real',
        subtitle: 'Seda Dourada do Palácio do Tempo',
        description: 'Traje de gala em ouro e esmeralda que marca o compasso dos séculos com elegância.',
        badge: 'VALSA',
        iconName: 'Clock',
        color: '#F59E0B',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x065f46, clothSub: 0xfef3c7, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfacc15, accessories: ['crown', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'danca_aurora',
        name: 'Bailarina da Aurora',
        subtitle: 'Pirueta nas Sete Cores do Tempo',
        description: 'Cada giro desenha fitas arco-íris no ar, mesclando passado e futuro em pura luz.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#22D3EE',
        palette: { clothMain: 0xfdf2f8, clothSub: 0xec4899, armor: 0x38bdf8, trim: 0xfde047, weapon: 0x22d3ee, glow: 0xf472b6, glow2: 0x22d3ee, hair: 0xf5d0fe, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'musa_eterna',
        name: 'Musa do Espectro Eterno',
        subtitle: 'Asas de Borboleta Temporal',
        description: 'Desliza pelo tempo com asas prismáticas translúcidas e floretes de cristal estrelado.',
        badge: 'ETERNA',
        iconName: 'Crown',
        color: '#A855F7',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x4c1d95, clothSub: 0x06b6d4, armor: 0xfef9c3, trim: 0xf472b6, weapon: 0xfde047, glow: 0xc084fc, glow2: 0x34d399, hair: 0xe0f2fe, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 25. XAMÃ
  {
    className: 'xama',
    avatarKey: 'xama',
    gold: [
      {
        slug: 'chama_tribal',
        name: 'Xamã da Chama Sagrada',
        subtitle: 'Totens de Fogo da Montanha',
        description: 'Vestes carmesim e ocre com pintura ritual incandescente e cajado em brasa.',
        badge: 'CHAMA',
        iconName: 'Flame',
        color: '#EA580C',
        accentGlow: '#FB923C',
        palette: { clothMain: 0xb91c1c, clothSub: 0x451a03, armor: 0xf59e0b, trim: 0xfb923c, weapon: 0xf97316, glow: 0xfb923c, accessories: ['orbit_orbs'] },
      },
      {
        slug: 'nevoa_esmeralda',
        name: 'Espírito da Selva Profunda',
        subtitle: 'Máscara de Jade e Musgo Vivo',
        description: 'Traje verde-selva com adornos de osso e esmeralda que evocam os guardiões da mata.',
        badge: 'SELVA',
        iconName: 'TreePine',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0x065f46, clothSub: 0x1c1917, armor: 0xd97706, trim: 0x34d399, weapon: 0x10b981, glow: 0x34d399, accessories: ['ground_aura', 'back_ring'] },
      },
    ],
    rainbow: [
      {
        slug: 'totem_arco_iris',
        name: 'Xamã dos Espíritos Arco-Íris',
        subtitle: 'Harmonia dos Sete Elementos',
        description: 'Sua máscara brilha com cores vibrantes, conectando seus totens à luz do arco-íris.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#22D3EE',
        accentGlow: '#F472B6',
        palette: { clothMain: 0x0e7490, clothSub: 0xdb2777, armor: 0xfde047, trim: 0x34d399, weapon: 0x38bdf8, glow: 0xf472b6, glow2: 0x34d399, rainbowShimmer: true, accessories: ['prism_halo', 'prism_orbs'] },
      },
      {
        slug: 'oraculo_aurora',
        name: 'Oráculo da Aurora Ancestral',
        subtitle: 'Asas Espirituais Multicoloridas',
        description: 'Canaliza a voz dos ancestrais cósmicos envolto em asas brilhantes de energia pura.',
        badge: 'ANCESTRAL',
        iconName: 'Sun',
        color: '#A855F7',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x581c87, clothSub: 0xfef3c7, armor: 0xfacc15, trim: 0x22d3ee, weapon: 0xe879f9, glow: 0xfacc15, glow2: 0x22d3ee, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 26. ARTÍFICE
  {
    className: 'artifice',
    avatarKey: 'artifice',
    gold: [
      {
        slug: 'steampunk_rubro',
        name: 'Engenheiro Rubro a Vapor',
        subtitle: 'Latão Polido e Caldeira Escarlate',
        description: 'Avental vermelho-engenharia com engrenagens de cobre e carabina de pressão térmica.',
        badge: 'VAPOR',
        iconName: 'Wrench',
        color: '#DC2626',
        accentGlow: '#F59E0B',
        palette: { clothMain: 0x991b1b, clothSub: 0x292524, armor: 0xd97706, trim: 0xfbbf24, weapon: 0xb45309, glow: 0xf97316, accessories: ['orbit_shards'] },
      },
      {
        slug: 'forja_cobalto',
        name: 'Mestre da Forja Cobalto',
        subtitle: 'Liga de Titânio e Núcleo Azul',
        description: 'Exoesqueleto aço-azul com reator ciano de alta eficiência para torretas e drones.',
        badge: 'TITÂNIO',
        iconName: 'Zap',
        color: '#0284C7',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x0f172a, clothSub: 0x0369a1, armor: 0xcbd5e1, trim: 0x38bdf8, weapon: 0x60a5fa, glow: 0x38bdf8, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'cyber_prisma',
        name: 'Artífice RGB Quântico',
        subtitle: 'Engenharia Fotônica Multicolorida',
        description: 'Equipamento de última geração com circuitos luminosos que alternam cores prismáticas.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#22D3EE',
        accentGlow: '#EC4899',
        palette: { clothMain: 0x0f172a, clothSub: 0x7c3aed, armor: 0xf8fafc, trim: 0x22d3ee, weapon: 0xec4899, glow: 0x22d3ee, glow2: 0xec4899, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'arquiteto_estelar',
        name: 'Arquiteto das Estrelas',
        subtitle: 'Asas Mecânicas de Luz Pura',
        description: 'Placas brancas e douradas com propulsores holográficos que constroem maravilhas cósmicas.',
        badge: 'ESTELAR',
        iconName: 'Crown',
        color: '#F59E0B',
        accentGlow: '#34D399',
        palette: { clothMain: 0xf8fafc, clothSub: 0x0284c7, armor: 0xfacc15, trim: 0x34d399, weapon: 0x38bdf8, glow: 0x34d399, glow2: 0xfacc15, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 27. CAVALEIRO
  {
    className: 'cavaleiro',
    avatarKey: 'cavaleiro',
    gold: [
      {
        slug: 'cavalaria_esmeralda',
        name: 'Cavaleiro da Guarda Verde',
        subtitle: 'Corcel Real dos Bosques',
        description: 'Barda esmeralda com bordas douradas e lança polida para cargas gloriosas.',
        badge: 'GUARDA',
        iconName: 'Shield',
        color: '#059669',
        accentGlow: '#34D399',
        palette: { clothMain: 0x047857, clothSub: 0xfef3c7, armor: 0xe2e8f0, trim: 0xf59e0b, weapon: 0x34d399, glow: 0x34d399, accessories: ['orbit_shards'] },
      },
      {
        slug: 'corcel_tempestade',
        name: 'Cavaleiro da Tempestade',
        subtitle: 'Armadura Safira e Lança Trovão',
        description: 'Couraça azul-tempestade que rasga a linha inimiga com a velocidade de um relâmpago.',
        badge: 'TROVÃO',
        iconName: 'Zap',
        color: '#2563EB',
        accentGlow: '#60A5FA',
        palette: { clothMain: 0x1d4ed8, clothSub: 0x0f172a, armor: 0x94a3b8, trim: 0x38bdf8, weapon: 0x60a5fa, glow: 0x38bdf8, accessories: ['spiked_pauldrons', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'pegaso_arco_iris',
        name: 'Cavaleiro do Pégaso Arco-Íris',
        subtitle: 'Galope sobre a Ponte de Luz',
        description: 'Montaria reluzente envolta em brilho prismático, deixando pegadas coloridas pelo campo.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0xfdf2f8, clothSub: 0x7c3aed, armor: 0xfef08a, trim: 0x38bdf8, weapon: 0xf472b6, glow: 0x38bdf8, glow2: 0xf472b6, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
      {
        slug: 'paladino_cometa',
        name: 'Campeão da Constelação',
        subtitle: 'Lança Estelar Iridescente',
        description: 'Armadura celeste com asas luminosas e orbes astrais acompanhando cada investida.',
        badge: 'ASTRAL',
        iconName: 'Crown',
        color: '#22D3EE',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x1e1b4b, clothSub: 0x06b6d4, armor: 0xf8fafc, trim: 0xfacc15, weapon: 0xfde047, glow: 0xfde047, glow2: 0xc084fc, rainbowShimmer: true, accessories: ['wings', 'prism_orbs'] },
      },
    ],
  },

  // 28. CANHONEIRO
  {
    className: 'canhoneiro',
    avatarKey: 'canhoneiro',
    gold: [
      {
        slug: 'almirante_safira',
        name: 'Almirante dos Sete Mares',
        subtitle: 'Uniforme Naval Azul e Ouro',
        description: 'Casaco de almirante azul-marinho com dragonas douradas e canhão de bronze naval.',
        badge: 'ALMIRANTE',
        iconName: 'Flame',
        color: '#1D4ED8',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0x1e3a8a, clothSub: 0xf8fafc, armor: 0xf59e0b, trim: 0xfbbf24, weapon: 0xb45309, glow: 0x38bdf8, accessories: ['crown'] },
      },
      {
        slug: 'artilheiro_vulcao',
        name: 'Artilheiro Vulcânico',
        subtitle: 'Pólvora de Magma Puro',
        description: 'Traje reforçado em ferro escuro com barris incandescentes que explodem em lava viva.',
        badge: 'MAGMA',
        iconName: 'Flame',
        color: '#EA580C',
        accentGlow: '#FB923C',
        palette: { clothMain: 0x292524, clothSub: 0x9a3412, armor: 0x57534e, trim: 0xf97316, weapon: 0xea580c, glow: 0xfb923c, accessories: ['spiked_pauldrons', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'fogos_artificio',
        name: 'Mestre dos Fogos Arco-Íris',
        subtitle: 'Canhão de Explosões Cromáticas',
        description: 'Cada disparo explode em um espetáculo pirotécnico multicolorido de pura celebração.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Sparkles',
        color: '#EC4899',
        accentGlow: '#FACC15',
        palette: { clothMain: 0xbe185d, clothSub: 0x1e1b4b, armor: 0xfef08a, trim: 0x22d3ee, weapon: 0xf472b6, glow: 0xfacc15, glow2: 0x22d3ee, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'capitao_galaxia',
        name: 'Capitão da Frota Prismática',
        subtitle: 'Canhão Estelar de Antimatéria',
        description: 'Navega pelos céus cósmicos disparando rajadas iridescentes com asas de energia estelar.',
        badge: 'CÓSMICO',
        iconName: 'Crown',
        color: '#38BDF8',
        accentGlow: '#C084FC',
        palette: { clothMain: 0xf8fafc, clothSub: 0x6d28d9, armor: 0x38bdf8, trim: 0xfacc15, weapon: 0xc084fc, glow: 0x38bdf8, glow2: 0xf472b6, rainbowShimmer: true, accessories: ['wings', 'prism_halo'] },
      },
    ],
  },

  // 29. SHINOBI DA RUPTURA
  {
    className: 'shinobi_ruptura',
    avatarKey: 'shinobi_ruptura',
    gold: [
      {
        slug: 'protocolo_carmesim',
        name: 'Protocolo Carmesim',
        subtitle: 'Firewall Quebrado em Vermelho',
        description: 'Traje tático negro com alertas neon vermelhos e kunais de sobreclock extremo.',
        badge: 'ALERTA',
        iconName: 'Zap',
        color: '#EF4444',
        accentGlow: '#FB7185',
        palette: { clothMain: 0x18181b, clothSub: 0x991b1b, armor: 0x3f3f46, trim: 0xef4444, weapon: 0xf43f5e, glow: 0xef4444, accessories: ['orbit_shards'] },
      },
      {
        slug: 'ouro_binario',
        name: 'Shinobi Ouro Binário',
        subtitle: 'Código Dourado de Alta Prioridade',
        description: 'Armadura branca-grafite com circuitos dourados que executam cortes em microssegundos.',
        badge: 'BINÁRIO',
        iconName: 'Sparkles',
        color: '#F59E0B',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x1e293b, clothSub: 0xb45309, armor: 0xf8fafc, trim: 0xfacc15, weapon: 0xfde047, glow: 0xfacc15, accessories: ['back_ring', 'ground_aura'] },
      },
    ],
    rainbow: [
      {
        slug: 'glitch_rgb',
        name: 'Shinobi Glitch RGB',
        subtitle: 'Distorção Cromática Total',
        description: 'Vibra em canais RGB simultâneos, fatiando inimigos com rastros digitais arco-íris.',
        badge: 'ARCO-ÍRIS',
        iconName: 'Zap',
        color: '#22D3EE',
        accentGlow: '#F472B6',
        palette: { clothMain: 0x0f172a, clothSub: 0x06b6d4, armor: 0xf8fafc, trim: 0xf472b6, weapon: 0x34d399, glow: 0x22d3ee, glow2: 0xec4899, rainbowShimmer: true, accessories: ['prism_orbs', 'prism_halo'] },
      },
      {
        slug: 'singularidade_prisma',
        name: 'Singularidade Prismática',
        subtitle: 'Asas Holográficas do Código-Fonte',
        description: 'Reescreve a realidade em pura luz holográfica, unindo velocidade absoluta e beleza cósmica.',
        badge: 'HOLOGRÁFICO',
        iconName: 'Crown',
        color: '#A855F7',
        accentGlow: '#34D399',
        palette: { clothMain: 0x1e1b4b, clothSub: 0xec4899, armor: 0xe0f2fe, trim: 0x34d399, weapon: 0xfde047, glow: 0xa855f7, glow2: 0x34d399, rainbowShimmer: true, accessories: ['wings', 'prism_halo', 'ground_aura'] },
      },
    ],
  },
];

function buildClassShopSkins(pack: ClassShopPack): ClassSkin[] {
  const goldSkins: ClassSkin[] = pack.gold.map((bp, idx) => ({
    id: `${pack.className}_shop_gold_${bp.slug}`,
    className: pack.className,
    name: bp.name,
    subtitle: bp.subtitle,
    description: bp.description,
    rarity: idx === 0 ? 'rare' : 'epic',
    color: bp.color,
    avatarKey: pack.avatarKey,
    iconName: bp.iconName,
    accentGlow: bp.accentGlow,
    badge: bp.badge,
    source: 'gold_shop',
    shopCurrency: 'gold',
    shopPrice: idx === 0 ? GOLD_SKIN_PRICE_TIER1 : GOLD_SKIN_PRICE_TIER2,
    glbPalette: bp.palette,
  }));

  const rainbowSkins: ClassSkin[] = pack.rainbow.map((bp, idx) => ({
    id: `${pack.className}_shop_rainbow_${bp.slug}`,
    className: pack.className,
    name: bp.name,
    subtitle: bp.subtitle,
    description: bp.description,
    rarity: 'legendary',
    color: bp.color,
    avatarKey: pack.avatarKey,
    iconName: bp.iconName,
    accentGlow: bp.accentGlow,
    badge: bp.badge,
    source: 'rainbow_shop',
    shopCurrency: 'rainbow',
    shopPrice: idx === 0 ? RAINBOW_SKIN_PRICE_TIER1 : RAINBOW_SKIN_PRICE_TIER2,
    glbPalette: bp.palette,
  }));

  return [...goldSkins, ...rainbowSkins];
}

export const SHOP_SKINS_BY_CLASS: Record<string, ClassSkin[]> = Object.fromEntries(
  CLASS_SHOP_PACKS.map((pack) => [pack.className, buildClassShopSkins(pack)])
);

export const ALL_SHOP_SKINS: ClassSkin[] = Object.values(SHOP_SKINS_BY_CLASS).flat();
export const GOLD_SHOP_SKINS: ClassSkin[] = ALL_SHOP_SKINS.filter((s) => s.shopCurrency === 'gold');
export const RAINBOW_SHOP_SKINS: ClassSkin[] = ALL_SHOP_SKINS.filter((s) => s.shopCurrency === 'rainbow');

// ============================================================================
// ROTAÇÃO DIÁRIA DA LOJA DE SKINS (ATUALIZA ÀS 00H JUNTO DA FASE DIÁRIA)
// 3 Skins de Ouro + 2 Skins de Moedas Arco-Íris aleatórias (classes distintas)
// ============================================================================
function createSeededRng(seedStr: string): () => number {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (Math.imul(31, hash) + seedStr.charCodeAt(i)) | 0;
  }
  return () => {
    let t = (hash += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface DailySkinShopSelection {
  dateKey: string;
  goldOffers: ClassSkin[];
  rainbowOffers: ClassSkin[];
}

export function getDailySkinShopSelection(dateKey: string = getTodayDateString()): DailySkinShopSelection {
  const rng = createSeededRng(`kazcampaign_skin_shop_v1:${dateKey}`);
  const shuffledGold = seededShuffle(GOLD_SHOP_SKINS, rng);
  const shuffledRainbow = seededShuffle(RAINBOW_SHOP_SKINS, rng);

  const usedClasses = new Set<string>();
  const goldOffers: ClassSkin[] = [];
  for (const skin of shuffledGold) {
    if (goldOffers.length >= 3) break;
    if (usedClasses.has(skin.className)) continue;
    usedClasses.add(skin.className);
    goldOffers.push(skin);
  }

  const rainbowOffers: ClassSkin[] = [];
  for (const skin of shuffledRainbow) {
    if (rainbowOffers.length >= 2) break;
    if (usedClasses.has(skin.className)) continue;
    usedClasses.add(skin.className);
    rainbowOffers.push(skin);
  }

  // Fallback safety if pool ever changes
  if (rainbowOffers.length < 2) {
    for (const skin of shuffledRainbow) {
      if (rainbowOffers.length >= 2) break;
      if (!rainbowOffers.some((s) => s.id === skin.id)) {
        rainbowOffers.push(skin);
      }
    }
  }

  return {
    dateKey,
    goldOffers,
    rainbowOffers,
  };
}

export type { ShopSkinAccessory };

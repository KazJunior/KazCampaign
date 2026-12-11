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
        slug: 'monarca_alvorecer',
        name: 'Soberano do Alvorecer',
        subtitle: 'Armadura Alabastro e Ouro Solar',
        description: 'Couraça alva banhada em ouro solar com lâminas consagradas que orbitam seu portador como guardiãs.',
        badge: 'SOLAR',
        iconName: 'Crown',
        color: '#F59E0B',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xfef3c7, clothSub: 0x92400e, armor: 0xf8fafc, trim: 0xf59e0b, weapon: 0xfde047, glow: 0xfbbf24, glow2: 0xf59e0b, metalness: 0.9, roughness: 0.2, premiumSheen: true, accessories: ['royal_crown', 'floating_blades', 'double_aura'] },
      },
      {
        slug: 'vanguarda_dragao_rubro',
        name: 'Vanguarda do Dragão Rubro',
        subtitle: 'Placas de Obsidiana e Asas Dracônicas',
        description: 'Forjada nas escamas de um dragão ancestral, ostenta asas dracônicas ardentes e ombreiras impenetráveis.',
        badge: 'DRACÔNICO',
        iconName: 'Flame',
        color: '#DC2626',
        accentGlow: '#F97316',
        palette: { clothMain: 0x7f1d1d, clothSub: 0x18181b, armor: 0x27272a, trim: 0xf59e0b, weapon: 0xef4444, glow: 0xef4444, glow2: 0xf97316, metalness: 0.88, roughness: 0.24, premiumSheen: true, accessories: ['dragon_wings', 'spiked_pauldrons', 'double_aura'] },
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
        slug: 'sentinela_luar_prata',
        name: 'Arqueiro do Luar de Prata',
        subtitle: 'Manto Meia-Noite e Runas Lunares',
        description: 'Abençoado pela lua cheia, dispara flechas prateadas guiadas por runas celestes de precisão absoluta.',
        badge: 'LUNAR',
        iconName: 'Moon',
        color: '#6366F1',
        accentGlow: '#BAE6FD',
        palette: { clothMain: 0x1e1b4b, clothSub: 0x312e81, armor: 0xe2e8f0, trim: 0x93c5fd, weapon: 0xe0f2fe, glow: 0x60a5fa, glow2: 0xc7d2fe, hair: 0xe2e8f0, premiumSheen: true, accessories: ['runic_halo', 'back_crest', 'orbit_shards'] },
      },
      {
        slug: 'flecha_fenix_dourada',
        name: 'Flecha da Fênix Dourada',
        subtitle: 'Asas Flamejantes do Sol Poente',
        description: 'Traje real carmesim e dourado envolto por asas de fênix que incendeiam o rastro de cada disparo.',
        badge: 'FÊNIX',
        iconName: 'Sun',
        color: '#EA580C',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x9a3412, clothSub: 0x451a03, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfb923c, glow: 0xf59e0b, glow2: 0xef4444, hair: 0xfef08a, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'double_aura'] },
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
        slug: 'arquimago_eclipse_solar',
        name: 'Arquimago do Eclipse Solar',
        subtitle: 'Chama Negra e Coroa do Sol',
        description: 'Túnica de obsidiana bordada a ouro líquido que invoca labaredas solares durante o auge do eclipse.',
        badge: 'ECLIPSE',
        iconName: 'Sun',
        color: '#F59E0B',
        accentGlow: '#F97316',
        palette: { clothMain: 0x18181b, clothSub: 0x7c2d12, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xf97316, glow: 0xf59e0b, glow2: 0xef4444, premiumSheen: true, accessories: ['sun_halo', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'imperador_galaxia_profunda',
        name: 'Imperador da Galáxia Profunda',
        subtitle: 'Asas Astrais do Firmamento',
        description: 'Manto azul-cósmico salpicado de platina que canaliza o poder gravitacional de estrelas distantes.',
        badge: 'CÓSMICO',
        iconName: 'Sparkles',
        color: '#3B82F6',
        accentGlow: '#818CF8',
        palette: { clothMain: 0x0f172a, clothSub: 0x1e3a8a, armor: 0xe2e8f0, trim: 0x60a5fa, weapon: 0x818cf8, glow: 0x38bdf8, glow2: 0x818cf8, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'orbit_orbs'] },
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
        slug: 'serafim_sol_nascente',
        name: 'Serafim do Sol Nascente',
        subtitle: 'Asas Douradas da Graça Eterna',
        description: 'Vestes marfim consagradas com asas imperiais radiantes que derramam bênçãos de luz curativa.',
        badge: 'SERAFIM',
        iconName: 'Sun',
        color: '#F59E0B',
        accentGlow: '#FEF08A',
        palette: { clothMain: 0xfffbeb, clothSub: 0xb45309, armor: 0xfef3c7, trim: 0xf59e0b, weapon: 0xfde047, glow: 0xfde047, glow2: 0xf59e0b, hair: 0xfef08a, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'double_aura'] },
      },
      {
        slug: 'guardiao_lotus_jade',
        name: 'Guardião do Lótus de Jade',
        subtitle: 'Santuário Imperial da Vitalidade',
        description: 'Batina pérola e seda verde-jade adornada com brasão sagrado que renova o sopro de vida dos aliados.',
        badge: 'LÓTUS',
        iconName: 'Crown',
        color: '#10B981',
        accentGlow: '#6EE7B7',
        palette: { clothMain: 0xecfdf5, clothSub: 0x065f46, armor: 0xf59e0b, trim: 0x34d399, weapon: 0x6ee7b7, glow: 0x10b981, glow2: 0xfde047, hair: 0xd1fae5, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'orbit_orbs'] },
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
        slug: 'execucao_lua_sangue',
        name: 'Executor da Lua de Sangue',
        subtitle: 'Lâminas Flutuantes do Pacto Rubro',
        description: 'Traje de ébano e carmesim cercado por adagas espirituais que avançam em silêncio mortal.',
        badge: 'SANGUE',
        iconName: 'Swords',
        color: '#E11D48',
        accentGlow: '#FDA4AF',
        palette: { clothMain: 0x09090b, clothSub: 0x9f1239, armor: 0x27272a, trim: 0xe11d48, weapon: 0xfb7185, glow: 0xf43f5e, glow2: 0xfda4af, premiumSheen: true, accessories: ['floating_blades', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'predador_asas_onix',
        name: 'Predador das Asas de Ônix',
        subtitle: 'Veneno Esmeralda da Noite Profunda',
        description: 'Plana nas sombras com asas dracônicas negras e lâminas embebidas em essência esmeralda letal.',
        badge: 'ÔNIX',
        iconName: 'Zap',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0x111827, clothSub: 0x064e3b, armor: 0x1f2937, trim: 0x10b981, weapon: 0x34d399, glow: 0x10b981, glow2: 0x6ee7b7, premiumSheen: true, accessories: ['dragon_wings', 'floating_blades', 'spiked_pauldrons'] },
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
        slug: 'soberano_laminas_runicas',
        name: 'Soberano das Lâminas Rúnicas',
        subtitle: 'Aço Safira e Arsenal Telecinético',
        description: 'Armadura azul-real coroada em prata com quatro espadas rúnicas que golpeiam ao comando de sua vontade.',
        badge: 'SOBERANO',
        iconName: 'Crown',
        color: '#2563EB',
        accentGlow: '#60A5FA',
        palette: { clothMain: 0x1e3a8a, clothSub: 0x0f172a, armor: 0xe2e8f0, trim: 0x38bdf8, weapon: 0x60a5fa, glow: 0x38bdf8, glow2: 0x818cf8, hair: 0xe0f2fe, premiumSheen: true, accessories: ['royal_crown', 'floating_blades', 'double_aura'] },
      },
      {
        slug: 'valquiria_chama_branca',
        name: 'Valquíria da Chama Branca',
        subtitle: 'Platina Pura e Ouro Rosé',
        description: 'Couraça de platina polida com asas imperiais reluzentes que combinam magia nobre e maestria marcial.',
        badge: 'VALQUÍRIA',
        iconName: 'Sparkles',
        color: '#F43F5E',
        accentGlow: '#FDE68A',
        palette: { clothMain: 0xfff1f2, clothSub: 0x881337, armor: 0xf8fafc, trim: 0xfbbf24, weapon: 0xfda4af, glow: 0xfb7185, glow2: 0xfde047, hair: 0xfef3c7, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'double_aura'] },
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
        slug: 'rei_lich_glacial',
        name: 'Rei Lich do Abismo Glacial',
        subtitle: 'Coroa Congelada das Almas Antigas',
        description: 'Governante das criptas árticas, envolto em aço gelado e chamas espectrais de frio eterno.',
        badge: 'REILICH',
        iconName: 'Crown',
        color: '#0EA5E9',
        accentGlow: '#67E8F9',
        palette: { clothMain: 0x0f172a, clothSub: 0x164e63, armor: 0x94a3b8, trim: 0x22d3ee, weapon: 0x67e8f9, glow: 0x22d3ee, glow2: 0x38bdf8, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'senhor_draconico_almas',
        name: 'Senhor Dracônico das Almas',
        subtitle: 'Asas Sombrias de Obsidiana e Ametista',
        description: 'Ergue asas de dragão espectral forjadas em obsidiana, comandando espíritos sob um selo violeta.',
        badge: 'DRACÔNICO',
        iconName: 'Skull',
        color: '#9333EA',
        accentGlow: '#C084FC',
        palette: { clothMain: 0x18181b, clothSub: 0x4c1d95, armor: 0x3f3f46, trim: 0xd97706, weapon: 0xc084fc, glow: 0xa855f7, glow2: 0xf59e0b, premiumSheen: true, accessories: ['dragon_wings', 'runic_halo', 'orbit_orbs'] },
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
        slug: 'monarca_arvore_mundo',
        name: 'Monarca da Árvore do Mundo',
        subtitle: 'Coroa Viva de Ouro e Esmeralda',
        description: 'Manto verde-imperial entrelaçado com raízes douradas que desperta a bênção primordial da terra.',
        badge: 'YGGDRASIL',
        iconName: 'Crown',
        color: '#10B981',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x064e3b, clothSub: 0x14532d, armor: 0xd97706, trim: 0xfacc15, weapon: 0x34d399, glow: 0x34d399, glow2: 0xfacc15, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'espirito_bosque_lunar',
        name: 'Espírito do Bosque Lunar',
        subtitle: 'Asas Bioluminescentes de Turquesa',
        description: 'Cercado por esporos turquesa e asas etéreas, protege os santuários noturnos onde florescem luzes vivas.',
        badge: 'NOTURNO',
        iconName: 'Sparkles',
        color: '#14B8A6',
        accentGlow: '#5EEAD4',
        palette: { clothMain: 0x0f172a, clothSub: 0x115e59, armor: 0xcbd5e1, trim: 0x2dd4bf, weapon: 0x5eead4, glow: 0x2dd4bf, glow2: 0x99f6e4, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'orbit_orbs'] },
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
        slug: 'mestre_sol_negro',
        name: 'Mestre dos Selos do Sol Negro',
        subtitle: 'Escrita Proibida em Ouro Incandescente',
        description: 'Vestes negras como eclipse com brasão dorsal dourado que reescreve as leis da magia arcana.',
        badge: 'SOL NEGRO',
        iconName: 'Sun',
        color: '#F59E0B',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x09090b, clothSub: 0x292524, armor: 0xd97706, trim: 0xfacc15, weapon: 0xf59e0b, glow: 0xfbbf24, glow2: 0xf97316, premiumSheen: true, accessories: ['sun_halo', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'soberano_runas_imperiais',
        name: 'Soberano das Runas Imperiais',
        subtitle: 'Asas de Safira e Grimório de Platina',
        description: 'Túnica azul-imperial com asas luminosas e halo rúnico giratório gravado em platina pura.',
        badge: 'IMPERIAL',
        iconName: 'Crown',
        color: '#2563EB',
        accentGlow: '#7DD3FC',
        palette: { clothMain: 0x1e3a8a, clothSub: 0xf8fafc, armor: 0xe2e8f0, trim: 0x38bdf8, weapon: 0x60a5fa, glow: 0x38bdf8, glow2: 0x93c5fd, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'orbit_shards'] },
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
        slug: 'senhor_guerra_draconico',
        name: 'Senhor da Guerra Dracônico',
        subtitle: 'Asas de Ferro Negro e Fogo Sangrento',
        description: 'Desperta a fúria dos dragões antigos com asas negras incandescentes e ombreiras de aço brutal.',
        badge: 'DRACÔNICO',
        iconName: 'Flame',
        color: '#DC2626',
        accentGlow: '#FB923C',
        palette: { clothMain: 0x1c1917, clothSub: 0x7f1d1d, armor: 0x27272a, trim: 0xd97706, weapon: 0xef4444, glow: 0xef4444, glow2: 0xf97316, premiumSheen: true, accessories: ['dragon_wings', 'spiked_pauldrons', 'double_aura'] },
      },
      {
        slug: 'tita_tempestade_nordica',
        name: 'Titã da Tempestade Nórdica',
        subtitle: 'Coroa de Aço e Lâminas do Trovão',
        description: 'Guerreiro lendário dos fiordes coroado em aço prateado, cercado por lâminas carregadas de relâmpago.',
        badge: 'TEMPESTADE',
        iconName: 'Zap',
        color: '#0284C7',
        accentGlow: '#7DD3FC',
        palette: { clothMain: 0x0f172a, clothSub: 0x1e3a8a, armor: 0xcbd5e1, trim: 0x38bdf8, weapon: 0x7dd3fc, glow: 0x38bdf8, glow2: 0x93c5fd, premiumSheen: true, accessories: ['royal_crown', 'spiked_pauldrons', 'floating_blades'] },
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
        slug: 'imperador_oni_crepusculo',
        name: 'Imperador Oni do Crepúsculo',
        subtitle: 'Laca Negra, Ouro Imperial e Lâminas Fantasmas',
        description: 'Armadura samuraica de laca negra e ouro polido, escoltada por katanas espectrais em chamas rubras.',
        badge: 'ONI',
        iconName: 'Crown',
        color: '#DC2626',
        accentGlow: '#F59E0B',
        palette: { clothMain: 0x09090b, clothSub: 0x7f1d1d, armor: 0x18181b, trim: 0xf59e0b, weapon: 0xef4444, glow: 0xef4444, glow2: 0xf59e0b, premiumSheen: true, accessories: ['royal_crown', 'floating_blades', 'back_crest'] },
      },
      {
        slug: 'kensei_asas_abissais',
        name: 'Kensei das Asas Abissais',
        subtitle: 'Platina Sombria e Fenda Violeta',
        description: 'Mestre lendário das fendas que abre asas dracônicas etéreas para cortar o espaço em silêncio absoluto.',
        badge: 'ABISSAL',
        iconName: 'Swords',
        color: '#7C3AED',
        accentGlow: '#C4B5FD',
        palette: { clothMain: 0x1e1b4b, clothSub: 0x0f172a, armor: 0xe2e8f0, trim: 0xa855f7, weapon: 0xc4b5fd, glow: 0x8b5cf6, glow2: 0xc4b5fd, premiumSheen: true, accessories: ['dragon_wings', 'runic_halo', 'double_aura'] },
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
        slug: 'arcanjo_catedral_dourada',
        name: 'Arcanjo da Catedral Dourada',
        subtitle: 'Alabastro Sagrado e Asas Imperiais',
        description: 'Armadura branca-alabastro banhada em ouro celeste, erguendo asas radiantes sob o brilho do sol eterno.',
        badge: 'ARCANJO',
        iconName: 'Sun',
        color: '#F59E0B',
        accentGlow: '#FEF08A',
        palette: { clothMain: 0xfffbeb, clothSub: 0x78350f, armor: 0xf8fafc, trim: 0xf59e0b, weapon: 0xfde047, glow: 0xfbbf24, glow2: 0xfef08a, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'double_aura'] },
      },
      {
        slug: 'monarca_egide_real',
        name: 'Monarca da Égide Real',
        subtitle: 'Cobalto Nobre e Lâminas da Justiça',
        description: 'Coroado como protetor supremo do reino, combina placas de safira e prata com espadas guardiãs.',
        badge: 'MONARCA',
        iconName: 'Crown',
        color: '#2563EB',
        accentGlow: '#93C5FD',
        palette: { clothMain: 0x1d4ed8, clothSub: 0x0f172a, armor: 0xf1f5f9, trim: 0xf59e0b, weapon: 0x93c5fd, glow: 0x3b82f6, glow2: 0xfbbf24, premiumSheen: true, accessories: ['royal_crown', 'floating_blades', 'back_crest'] },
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
        slug: 'dragao_dourado_dinastia',
        name: 'Dragão Dourado da Dinastia',
        subtitle: 'Carmesim Imperial e Asas Dracônicas',
        description: 'Armadura lendária dos imperadores do oriente, forjada em ouro puro com asas dracônicas ardentes.',
        badge: 'DINASTIA',
        iconName: 'Crown',
        color: '#DC2626',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x991b1b, clothSub: 0x1c1917, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xf59e0b, glow2: 0xef4444, premiumSheen: true, accessories: ['dragon_wings', 'royal_crown', 'double_aura'] },
      },
      {
        slug: 'valquiria_zenite_celeste',
        name: 'Valquíria do Zênite Celeste',
        subtitle: 'Prata Divina e Lâminas de Safira',
        description: 'Alça voo nos céus com asas imperiais de prata e lança consagrada no azul mais puro do firmamento.',
        badge: 'ZÊNITE',
        iconName: 'Sparkles',
        color: '#0284C7',
        accentGlow: '#7DD3FC',
        palette: { clothMain: 0xf8fafc, clothSub: 0x0c4a6e, armor: 0xe2e8f0, trim: 0x38bdf8, weapon: 0x7dd3fc, glow: 0x38bdf8, glow2: 0xe0f2fe, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'floating_blades'] },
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
        slug: 'maestro_corte_imperial',
        name: 'Maestro da Corte Imperial',
        subtitle: 'Veludo Real e Sinfonia de Ouro',
        description: 'Traje barroco azul-marinho bordado em fios de ouro real, regendo harmonias dignas de coroas eternas.',
        badge: 'IMPERIAL',
        iconName: 'Crown',
        color: '#2563EB',
        accentGlow: '#FACC15',
        palette: { clothMain: 0x1e3a8a, clothSub: 0x0f172a, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfacc15, glow2: 0x60a5fa, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'serafim_harpa_marfim',
        name: 'Serafim da Harpa de Marfim',
        subtitle: 'Asas Pérola e Acordes Rosé',
        description: 'Envolto por asas imperiais peroladas e detalhes em ouro rosé que encantam todo o campo de batalha.',
        badge: 'SERAFIM',
        iconName: 'Music',
        color: '#F43F5E',
        accentGlow: '#FDE68A',
        palette: { clothMain: 0xfff1f2, clothSub: 0x9f1239, armor: 0xfef3c7, trim: 0xf59e0b, weapon: 0xfda4af, glow: 0xfb7185, glow2: 0xfde047, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'orbit_orbs'] },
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
        slug: 'monarca_coroa_glacial',
        name: 'Monarca da Coroa Glacial',
        subtitle: 'Diamante Ártico e Prata Real',
        description: 'Vestes branco-diamante coroadas com cristais de gelo eterno que congelam o ar ao seu redor.',
        badge: 'MONARCA',
        iconName: 'Crown',
        color: '#0EA5E9',
        accentGlow: '#BAE6FD',
        palette: { clothMain: 0xf0f9ff, clothSub: 0x0c4a6e, armor: 0xe2e8f0, trim: 0x38bdf8, weapon: 0xbae6fd, glow: 0x38bdf8, glow2: 0x7dd3fc, hair: 0xffffff, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'arauto_dragao_gelo',
        name: 'Arauto do Dragão de Gelo',
        subtitle: 'Asas Glaciais das Geleiras Antigas',
        description: 'Invoca a majestade dos dragões polares com asas de gelo abissal e runas de geada cortante.',
        badge: 'DRACÔNICO',
        iconName: 'Snowflake',
        color: '#0284C7',
        accentGlow: '#67E8F9',
        palette: { clothMain: 0x0f172a, clothSub: 0x0369a1, armor: 0xcffafe, trim: 0x22d3ee, weapon: 0x67e8f9, glow: 0x06b6d4, glow2: 0xbae6fd, hair: 0xe0f2fe, premiumSheen: true, accessories: ['dragon_wings', 'runic_halo', 'orbit_shards'] },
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
        slug: 'sentinela_orbital_dourada',
        name: 'Sentinela Orbital Dourada',
        subtitle: 'Cerâmica Branca e Propulsores Áureos',
        description: 'Exotraje branco-cerâmica de alta órbita com asas estabilizadoras douradas e mira de precisão solar.',
        badge: 'ORBITAL',
        iconName: 'Crosshair',
        color: '#F59E0B',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xf8fafc, clothSub: 0x1e293b, armor: 0xe2e8f0, trim: 0xf59e0b, weapon: 0xfbbf24, glow: 0xf59e0b, glow2: 0xfde047, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'double_aura'] },
      },
      {
        slug: 'espectro_esmeralda_tatico',
        name: 'Espectro de Esmeralda Tática',
        subtitle: 'Grafite Furtivo e Mira Laser Verde',
        description: 'Equipamento furtivo em carbono escuro com sensores rúnicos e lâminas-drone de energia esmeralda.',
        badge: 'FURTIVO',
        iconName: 'Target',
        color: '#10B981',
        accentGlow: '#34D399',
        palette: { clothMain: 0x0f172a, clothSub: 0x064e3b, armor: 0x334155, trim: 0x10b981, weapon: 0x34d399, glow: 0x10b981, glow2: 0x6ee7b7, premiumSheen: true, accessories: ['runic_halo', 'floating_blades', 'double_aura'] },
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
        slug: 'imperador_raijin_ceus',
        name: 'Imperador Raijin dos Céus',
        subtitle: 'Tambores do Trovão e Ouro Tempestuoso',
        description: 'Vestes azul-tempestade coroadas por um anel dorsal eletromagnético que comanda o trovão imperial.',
        badge: 'RAIJIN',
        iconName: 'Zap',
        color: '#F59E0B',
        accentGlow: '#38BDF8',
        palette: { clothMain: 0x0f172a, clothSub: 0x1e3a8a, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfacc15, glow: 0xfacc15, glow2: 0x38bdf8, hair: 0xfef08a, premiumSheen: true, accessories: ['back_crest', 'sun_halo', 'double_aura'] },
      },
      {
        slug: 'arcanjo_trovao_prateado',
        name: 'Arcanjo do Trovão Prateado',
        subtitle: 'Asas Voltaicas de Platina',
        description: 'Flutua em correntes de platina e azul elétrico, desferindo relâmpagos de precisão celestial.',
        badge: 'VOLTAICO',
        iconName: 'Sparkles',
        color: '#0284C7',
        accentGlow: '#7DD3FC',
        palette: { clothMain: 0xf8fafc, clothSub: 0x0c4a6e, armor: 0xe2e8f0, trim: 0x38bdf8, weapon: 0x7dd3fc, glow: 0x38bdf8, glow2: 0xbae6fd, hair: 0xe0f2fe, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'orbit_orbs'] },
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
        slug: 'soberano_convergencia_real',
        name: 'Soberano da Convergência Real',
        subtitle: 'Marfim, Ouro e Safira Elemental',
        description: 'Coroado como mestre supremo da alta magia, une os quatro elementos em um brasão real de ouro e safira.',
        badge: 'SOBERANO',
        iconName: 'Crown',
        color: '#2563EB',
        accentGlow: '#FACC15',
        palette: { clothMain: 0xf8fafc, clothSub: 0x1e3a8a, armor: 0xf59e0b, trim: 0xfde047, weapon: 0x60a5fa, glow: 0x38bdf8, glow2: 0xfacc15, hair: 0xfef3c7, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'serafim_quatro_ventos',
        name: 'Serafim do Firmamento Eterno',
        subtitle: 'Noite Estrelada e Asas de Âmbar',
        description: 'Túnica azul-noite adornada em platina e âmbar flamejante, planando com asas de pura energia arcana.',
        badge: 'ETERNO',
        iconName: 'Sparkles',
        color: '#D97706',
        accentGlow: '#FBBF24',
        palette: { clothMain: 0x0f172a, clothSub: 0x312e81, armor: 0xe2e8f0, trim: 0xf59e0b, weapon: 0xfbbf24, glow: 0xf59e0b, glow2: 0x818cf8, hair: 0xe2e8f0, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'orbit_shards'] },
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
        slug: 'monarca_nuvens_douradas',
        name: 'Monarca das Nuvens Douradas',
        subtitle: 'Alvorada Celeste e Asas de Brisa',
        description: 'Manto branco-nuvem com bordados dourados e asas imperiais que domam os ventos acima dos picos.',
        badge: 'CELESTE',
        iconName: 'Wind',
        color: '#0EA5E9',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xf8fafc, clothSub: 0x0284c7, armor: 0xf59e0b, trim: 0xfde047, weapon: 0x7dd3fc, glow: 0x38bdf8, glow2: 0xfde047, hair: 0xe0f2fe, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'double_aura'] },
      },
      {
        slug: 'senhor_dragao_jade',
        name: 'Senhor do Dragão de Jade',
        subtitle: 'Tufão Esmeralda das Montanhas',
        description: 'Invoca vendavais cortantes com asas dracônicas de jade luminoso e runas ancestrais do ar.',
        badge: 'DRACÔNICO',
        iconName: 'Sparkles',
        color: '#10B981',
        accentGlow: '#6EE7B7',
        palette: { clothMain: 0x064e3b, clothSub: 0x0f172a, armor: 0xcbd5e1, trim: 0x34d399, weapon: 0x6ee7b7, glow: 0x10b981, glow2: 0x6ee7b7, hair: 0xd1fae5, premiumSheen: true, accessories: ['dragon_wings', 'runic_halo', 'orbit_orbs'] },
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
        slug: 'imperatriz_taro_imperial',
        name: 'Imperatriz do Tarô Imperial',
        subtitle: 'Veludo Negro, Ouro Régio e Carmesim',
        description: 'Vestido de gala em preto-veludo e ouro real, coroada como soberana absoluta dos arcanos maiores.',
        badge: 'IMPERATRIZ',
        iconName: 'Crown',
        color: '#D97706',
        accentGlow: '#F43F5E',
        palette: { clothMain: 0x18181b, clothSub: 0x9f1239, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xf59e0b, glow2: 0xf43f5e, hair: 0xfef3c7, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'soberana_cartas_estelares',
        name: 'Soberana das Cartas Estelares',
        subtitle: 'Noite Safira e Lâminas do Destino',
        description: 'Manto azul-meia-noite com asas prateadas e cartas afiadas como lâminas que selam o destino.',
        badge: 'ESTELAR',
        iconName: 'Sparkles',
        color: '#3B82F6',
        accentGlow: '#93C5FD',
        palette: { clothMain: 0x0f172a, clothSub: 0x1e3a8a, armor: 0xe2e8f0, trim: 0x60a5fa, weapon: 0x93c5fd, glow: 0x38bdf8, glow2: 0x818cf8, hair: 0xe0f2fe, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'floating_blades'] },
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
        slug: 'arcanjo_caido_carmesim',
        name: 'Arcanjo Caído Carmesim',
        subtitle: 'Asas Dracônicas de Sangue e Ébano',
        description: 'Manto negro dilacerado com asas sombrias em brasa rubra que anunciam o fim inevitável.',
        badge: 'CAÍDO',
        iconName: 'Flame',
        color: '#DC2626',
        accentGlow: '#FB7185',
        palette: { clothMain: 0x09090b, clothSub: 0x881337, armor: 0x27272a, trim: 0xe11d48, weapon: 0xf43f5e, glow: 0xe11d48, glow2: 0xfb7185, premiumSheen: true, accessories: ['dragon_wings', 'spiked_pauldrons', 'double_aura'] },
      },
      {
        slug: 'soberano_veu_lunar',
        name: 'Soberano do Véu Lunar',
        subtitle: 'Prata Espectral e Lâminas Silenciosas',
        description: 'Coroado em prata fria, comanda lâminas flutuantes espectrais sob o brilho pálido do eclipse.',
        badge: 'LUNAR',
        iconName: 'Crown',
        color: '#6366F1',
        accentGlow: '#BAE6FD',
        palette: { clothMain: 0x0f172a, clothSub: 0x334155, armor: 0xe2e8f0, trim: 0x93c5fd, weapon: 0xcbd5e1, glow: 0x60a5fa, glow2: 0xc7d2fe, premiumSheen: true, accessories: ['royal_crown', 'floating_blades', 'back_crest'] },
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
        slug: 'conjurador_pacto_draconico',
        name: 'Conjurador do Pacto Dracônico',
        subtitle: 'Púrpura Real e Asas dos Anciões',
        description: 'Vestes reais púrpura e ouro seladas por um pacto antigo que concede asas e autoridade sobre dragões.',
        badge: 'PACTO',
        iconName: 'Crown',
        color: '#7C3AED',
        accentGlow: '#F59E0B',
        palette: { clothMain: 0x3b0764, clothSub: 0x18181b, armor: 0xf59e0b, trim: 0xfbbf24, weapon: 0xc084fc, glow: 0xa855f7, glow2: 0xf59e0b, premiumSheen: true, accessories: ['dragon_wings', 'royal_crown', 'double_aura'] },
      },
      {
        slug: 'arauto_espiritos_solares',
        name: 'Arauto dos Espíritos Solares',
        subtitle: 'Alabastro e Halo do Meio-Dia',
        description: 'Invoca guardiões luminosos sob o esplendor de asas imperiais douradas e orbes de fogo solar.',
        badge: 'SOLAR',
        iconName: 'Sun',
        color: '#F59E0B',
        accentGlow: '#FEF08A',
        palette: { clothMain: 0xfffbeb, clothSub: 0x92400e, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfbbf24, glow2: 0xf97316, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'orbit_orbs'] },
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
        slug: 'grao_mestre_obra_dourada',
        name: 'Grão-Mestre da Obra Dourada',
        subtitle: 'Alquimia Suprema de Ouro e Rubi',
        description: 'Jaleco alabastro com insígnias de ouro hermético e essência rubi que sintetiza o ápice da alquimia.',
        badge: 'HERMÉTICO',
        iconName: 'Sun',
        color: '#F59E0B',
        accentGlow: '#FB7185',
        palette: { clothMain: 0xfffbeb, clothSub: 0x881337, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xf43f5e, glow: 0xfbbf24, glow2: 0xf43f5e, premiumSheen: true, accessories: ['sun_halo', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'sabio_eter_safira',
        name: 'Sábio do Éter Safira',
        subtitle: 'Destilação Astral e Asas de Cristal',
        description: 'Domina reações de éter azul-safira, cercado por orbes luminescentes e asas cristalinas.',
        badge: 'ÉTER',
        iconName: 'FlaskConical',
        color: '#0284C7',
        accentGlow: '#67E8F9',
        palette: { clothMain: 0x0f172a, clothSub: 0x1e3a8a, armor: 0xe2e8f0, trim: 0x38bdf8, weapon: 0x67e8f9, glow: 0x38bdf8, glow2: 0x67e8f9, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'orbit_orbs'] },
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
        slug: 'imperatriz_relogio_dourado',
        name: 'Imperatriz do Relógio Dourado',
        subtitle: 'Bordô Imperial e Ponteiros de Ouro',
        description: 'Vestes reais bordô e marfim adornadas por um mostrador dorsal de ouro que controla cada segundo.',
        badge: 'CRONOS',
        iconName: 'Crown',
        color: '#BE123C',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x881337, clothSub: 0xfef3c7, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfacc15, glow2: 0xfb7185, hair: 0xfef3c7, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'serafim_valsa_eterna',
        name: 'Serafim da Valsa Eterna',
        subtitle: 'Pérola Celeste e Floretes Orbitantes',
        description: 'Desliza pelo tempo com asas de prata-safira e floretes etéreos que dançam em sincronia perfeita.',
        badge: 'ETERNA',
        iconName: 'Sparkles',
        color: '#2563EB',
        accentGlow: '#93C5FD',
        palette: { clothMain: 0xf8fafc, clothSub: 0x1e3a8a, armor: 0xe2e8f0, trim: 0x60a5fa, weapon: 0x93c5fd, glow: 0x38bdf8, glow2: 0x818cf8, hair: 0xe0f2fe, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'floating_blades'] },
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
        slug: 'oraculo_sol_ouro',
        name: 'Oráculo do Sol de Ouro',
        subtitle: 'Turquesa Sagrada e Brasão Solar',
        description: 'Ornamentos de ouro puro e turquesa cerimonial que invocam a bênção radiante do sol ancestral.',
        badge: 'SOLAR',
        iconName: 'Sun',
        color: '#F59E0B',
        accentGlow: '#2DD4BF',
        palette: { clothMain: 0x0f766e, clothSub: 0x451a03, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfacc15, glow2: 0x2dd4bf, premiumSheen: true, accessories: ['sun_halo', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'xama_dragao_espiritual',
        name: 'Xamã do Dragão Espiritual',
        subtitle: 'Asas de Jade e Totens Noturnos',
        description: 'Canaliza a alma de um dragão guardião com asas espirituais esmeralda e runas cintilantes.',
        badge: 'ESPIRITUAL',
        iconName: 'Sparkles',
        color: '#10B981',
        accentGlow: '#6EE7B7',
        palette: { clothMain: 0x0f172a, clothSub: 0x065f46, armor: 0xcbd5e1, trim: 0x34d399, weapon: 0x6ee7b7, glow: 0x10b981, glow2: 0x6ee7b7, premiumSheen: true, accessories: ['dragon_wings', 'runic_halo', 'orbit_orbs'] },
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
        slug: 'arquiteto_cidadela_dourada',
        name: 'Arquiteto da Cidadela Dourada',
        subtitle: 'Marfim, Latão Solar e Propulsores Áureos',
        description: 'Exoesqueleto cerimonial em branco e ouro-latão com asas mecânicas alimentadas por núcleo solar.',
        badge: 'ARQUITETO',
        iconName: 'Crown',
        color: '#F59E0B',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xf8fafc, clothSub: 0x78350f, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfbbf24, glow2: 0xf59e0b, premiumSheen: true, accessories: ['imperial_wings', 'sun_halo', 'double_aura'] },
      },
      {
        slug: 'engenheiro_nucleo_carmesim',
        name: 'Engenheiro do Núcleo Carmesim',
        subtitle: 'Titânio Negro e Drones-Lâmina Rubi',
        description: 'Armadura de titânio escuro equipada com reator rubi de alta potência e lâminas autônomas orbitantes.',
        badge: 'NÚCLEO',
        iconName: 'Wrench',
        color: '#DC2626',
        accentGlow: '#FB7185',
        palette: { clothMain: 0x18181b, clothSub: 0x7f1d1d, armor: 0x3f3f46, trim: 0xef4444, weapon: 0xf43f5e, glow: 0xef4444, glow2: 0xfb7185, premiumSheen: true, accessories: ['floating_blades', 'spiked_pauldrons', 'back_crest'] },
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
        slug: 'cavaleiro_pegaso_real',
        name: 'Cavaleiro do Pégaso Real',
        subtitle: 'Mármore Alvo, Ouro e Asas Celestes',
        description: 'Montaria nobre em armadura branca e dourada com asas imperiais que rasgam o horizonte em galope.',
        badge: 'PÉGASO',
        iconName: 'Crown',
        color: '#0EA5E9',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xf8fafc, clothSub: 0x1e40af, armor: 0xf59e0b, trim: 0xfde047, weapon: 0x7dd3fc, glow: 0x38bdf8, glow2: 0xfde047, premiumSheen: true, accessories: ['imperial_wings', 'royal_crown', 'double_aura'] },
      },
      {
        slug: 'lorde_corcel_draconico',
        name: 'Lorde do Corcel Dracônico',
        subtitle: 'Aço de Ébano e Chamas de Rubi',
        description: 'Cavalaria sombria forjada em ferro negro com asas dracônicas flamejantes que incendeiam a vanguarda.',
        badge: 'DRACÔNICO',
        iconName: 'Flame',
        color: '#DC2626',
        accentGlow: '#F97316',
        palette: { clothMain: 0x18181b, clothSub: 0x7f1d1d, armor: 0x27272a, trim: 0xef4444, weapon: 0xf97316, glow: 0xef4444, glow2: 0xf97316, premiumSheen: true, accessories: ['dragon_wings', 'spiked_pauldrons', 'double_aura'] },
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
        slug: 'comodoro_armada_dourada',
        name: 'Comodoro da Armada Dourada',
        subtitle: 'Gala Branca, Safira e Canhão de Ouro',
        description: 'Uniforme de alta gala naval branco e ouro real com aura imperial para liderar salvas avassaladoras.',
        badge: 'ARMADA',
        iconName: 'Crown',
        color: '#2563EB',
        accentGlow: '#FDE047',
        palette: { clothMain: 0xf8fafc, clothSub: 0x1e3a8a, armor: 0xf59e0b, trim: 0xfde047, weapon: 0xfbbf24, glow: 0xfacc15, glow2: 0x38bdf8, premiumSheen: true, accessories: ['royal_crown', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'dragao_artilharia_pesada',
        name: 'Dragão da Artilharia Pesada',
        subtitle: 'Obsidiana, Cobre Rubro e Asas de Fogo',
        description: 'Armadura blindada em ferro vulcânico com asas dracônicas incandescentes e poder de fogo titânico.',
        badge: 'DRACÔNICO',
        iconName: 'Flame',
        color: '#EA580C',
        accentGlow: '#FB923C',
        palette: { clothMain: 0x1c1917, clothSub: 0x9a3412, armor: 0x292524, trim: 0xd97706, weapon: 0xf97316, glow: 0xf97316, glow2: 0xef4444, premiumSheen: true, accessories: ['dragon_wings', 'spiked_pauldrons', 'double_aura'] },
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
        slug: 'shinobi_lamina_dourada',
        name: 'Shinobi da Lâmina Dourada',
        subtitle: 'Carbono Negro e Arsenal Áureo',
        description: 'Traje tático de fibra negra com circuitos em ouro-titânio e quatro lâminas cibernéticas orbitantes.',
        badge: 'KAGE',
        iconName: 'Swords',
        color: '#F59E0B',
        accentGlow: '#FDE047',
        palette: { clothMain: 0x09090b, clothSub: 0x27272a, armor: 0x18181b, trim: 0xf59e0b, weapon: 0xfde047, glow: 0xfbbf24, glow2: 0xf59e0b, premiumSheen: true, accessories: ['floating_blades', 'back_crest', 'double_aura'] },
      },
      {
        slug: 'valquiria_codigo_celeste',
        name: 'Valquíria do Código Celeste',
        subtitle: 'Cerâmica Branca e Asas Cibernéticas',
        description: 'Blindagem branca de última geração com asas energéticas safira e runas digitais de velocidade pura.',
        badge: 'CELESTE',
        iconName: 'Zap',
        color: '#0EA5E9',
        accentGlow: '#67E8F9',
        palette: { clothMain: 0xf8fafc, clothSub: 0x0f172a, armor: 0xe2e8f0, trim: 0x38bdf8, weapon: 0x67e8f9, glow: 0x38bdf8, glow2: 0x818cf8, premiumSheen: true, accessories: ['imperial_wings', 'runic_halo', 'floating_blades'] },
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

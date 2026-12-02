import type { Point, TileData, Unit } from '../types/game';

export type MalakorEra = 1 | 2 | 3 | 4;
export type MalakorOrbTypeId =
  | 'orbe_era_abismo'
  | 'orbe_era_sangue'
  | 'orbe_era_vazio'
  | 'orbe_era_caos';

export const MALAKOR_ORB_EXPLOSION_DAMAGE = 300;
export const MALAKOR_MAX_ACTIVE_ORBS = 3;

export const MALAKOR_ORB_TYPE_IDS: readonly MalakorOrbTypeId[] = [
  'orbe_era_abismo',
  'orbe_era_sangue',
  'orbe_era_vazio',
  'orbe_era_caos',
] as const;

export interface MalakorEraConfig {
  era: MalakorEra;
  title: string;
  shortLabel: string;
  subtitle: string;
  quote: string;
  orbTypeId: MalakorOrbTypeId;
  orbName: string;
  accentColor: string;
  secondaryColor: string;
  absorbHeal: number;
  absorbShield: number;
  absorbDamageBonusPct: number;
  absorbBurnNearbyHeroes?: boolean;
  absorbSilenceNearestHero?: boolean;
  destroyHealPartyPct?: number;
  destroyPartyAtkBuffPct?: number;
  destroyReduceAllPartyCooldowns?: boolean;
  destroyRewardLabel: string;
  absorbPenaltyLabel: string;
}

export const MALAKOR_ERAS: Record<MalakorEra, MalakorEraConfig> = {
  1: {
    era: 1,
    title: 'ERA I — ABISMO & FORJA',
    shortLabel: 'Era I: Abismo',
    subtitle: 'Ecos dos Atos I e II (Astaroth & Vulcanus)',
    quote: 'AS CHAMAS DO ABISMO E DA FORJA ABREM O FIM DOS TEMPOS!',
    orbTypeId: 'orbe_era_abismo',
    orbName: 'Orbe das Chamas Abissais',
    accentColor: '#F97316',
    secondaryColor: '#9333EA',
    absorbHeal: 2000,
    absorbShield: 350,
    absorbDamageBonusPct: 8,
    destroyRewardLabel: '300 Dano Verdadeiro fixo em Malakor + -1T recarga no abatedor',
    absorbPenaltyLabel: '+2.000 HP, +350 Escudo e +8% Dano permanente em Malakor',
  },
  2: {
    era: 2,
    title: 'ERA II — SANGUE & QUIMERA',
    shortLabel: 'Era II: Sangue',
    subtitle: 'Ecos do Ato III (Quimera Ancestral & Valgar)',
    quote: 'O SANGUE DOS ANTIGOS DESPERTA... QUE A CAÇADA RECOMECE!',
    orbTypeId: 'orbe_era_sangue',
    orbName: 'Orbe da Sede de Sangue',
    accentColor: '#DC2626',
    secondaryColor: '#84CC16',
    absorbHeal: 2500,
    absorbShield: 0,
    absorbDamageBonusPct: 10,
    absorbBurnNearbyHeroes: true,
    destroyHealPartyPct: 0.15,
    destroyRewardLabel: '300 Dano Verdadeiro fixo em Malakor + Cura 15% HP na equipe + -1T recarga',
    absorbPenaltyLabel: '+2.500 HP, +10% Dano permanente e Queimadura nos heróis próximos',
  },
  3: {
    era: 3,
    title: 'ERA III — VAZIO & ECLIPSE',
    shortLabel: 'Era III: Vazio',
    subtitle: 'Ecos dos Atos IV e V (Leviatã & Cavaleiro do Eclipse)',
    quote: 'LUZ E TREVAS SE APAGAM NO VAZIO... NENHUMA ERA SOBREVIVERÁ!',
    orbTypeId: 'orbe_era_vazio',
    orbName: 'Orbe do Vazio Eclipsado',
    accentColor: '#A855F7',
    secondaryColor: '#FACC15',
    absorbHeal: 2500,
    absorbShield: 500,
    absorbDamageBonusPct: 10,
    absorbSilenceNearestHero: true,
    destroyPartyAtkBuffPct: 15,
    destroyRewardLabel: '300 Dano Verdadeiro fixo em Malakor + +15% Dano (2T) na equipe + -1T recarga',
    absorbPenaltyLabel: '+2.500 HP, +500 Escudo, +10% Dano permanente e Silêncio (1T)',
  },
  4: {
    era: 4,
    title: 'ERA IV — O FIM DE TODAS AS ERAS',
    shortLabel: 'Era IV: Caos Final',
    subtitle: 'Forma Verdadeira de Malakor (-20% DEF/RES • +15% Dano)',
    quote: 'EU SOU O FIM DE TODAS AS ERAS... CONVERJAM, ORBES DO CAOS!',
    orbTypeId: 'orbe_era_caos',
    orbName: 'Orbe do Caos Primordial',
    accentColor: '#EF4444',
    secondaryColor: '#FDE047',
    absorbHeal: 3000,
    absorbShield: 0,
    absorbDamageBonusPct: 12,
    destroyReduceAllPartyCooldowns: true,
    destroyRewardLabel: '300 Dano Verdadeiro fixo em Malakor + -1T recarga em TODA a equipe',
    absorbPenaltyLabel: '+3.000 HP e +12% Dano permanente em Malakor',
  },
};

export function isMalakorBoss(unit?: Pick<Unit, 'monsterTypeId' | 'name' | 'avatarKey'> | null): boolean {
  if (!unit) return false;
  return (
    unit.monsterTypeId === 'cronos_abissal' ||
    unit.avatarKey === 'malakor_final_boss' ||
    (unit.name || '').toLowerCase().includes('malakor')
  );
}

export function isMalakorEraOrb(unit?: Pick<Unit, 'monsterTypeId'> | null): boolean {
  if (!unit?.monsterTypeId) return false;
  return (MALAKOR_ORB_TYPE_IDS as readonly string[]).includes(unit.monsterTypeId);
}

export function getMalakorEraForOrbType(orbTypeId?: string): MalakorEra {
  switch (orbTypeId) {
    case 'orbe_era_sangue':
      return 2;
    case 'orbe_era_vazio':
      return 3;
    case 'orbe_era_caos':
      return 4;
    case 'orbe_era_abismo':
    default:
      return 1;
  }
}

export function getMalakorEraFromHp(currentHp: number, maxHp: number): MalakorEra {
  if (maxHp <= 0) return 1;
  const ratio = currentHp / maxHp;
  if (ratio <= 0.25) return 4;
  if (ratio <= 0.50) return 3;
  if (ratio <= 0.75) return 2;
  return 1;
}

export function getMalakorCurrentEra(unit?: Unit | null): MalakorEra {
  if (!unit) return 1;
  const fromHp = getMalakorEraFromHp(unit.currentHp, unit.maxHp);
  const stored = unit.malakorEra || 1;
  return Math.max(stored, fromHp) as MalakorEra;
}

export function findMalakorOrbSpawnTiles(
  grid: TileData[][],
  units: Unit[],
  malakor: Unit,
  count: number
): Point[] {
  if (!grid.length || !grid[0]?.length || count <= 0) return [];
  const height = grid.length;
  const width = grid[0].length;

  const occupied = new Set(
    units.filter((u) => !u.isDead).map((u) => `${u.x},${u.y}`)
  );

  const candidates: { x: number; y: number; score: number }[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!grid[y][x].isWalkable) continue;
      if (occupied.has(`${x},${y}`)) continue;
      const distBoss = Math.abs(x - malakor.x) + Math.abs(y - malakor.y);
      if (distBoss < 3) continue;
      const isEdge = x === 0 || x === width - 1 || y === 0 || y === height - 1;
      const score = distBoss * 2 + (isEdge ? 4 : 0) + Math.random() * 1.5;
      candidates.push({ x, y, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const chosen: Point[] = [];
  for (const cand of candidates) {
    if (chosen.length >= count) break;
    const tooCloseToOtherOrb = chosen.some((pt) => Math.abs(pt.x - cand.x) + Math.abs(pt.y - cand.y) < 3);
    if (tooCloseToOtherOrb && candidates.length > count * 2) continue;
    chosen.push({ x: cand.x, y: cand.y });
  }

  if (chosen.length < count) {
    for (const cand of candidates) {
      if (chosen.length >= count) break;
      if (!chosen.some((pt) => pt.x === cand.x && pt.y === cand.y)) {
        chosen.push({ x: cand.x, y: cand.y });
      }
    }
  }

  return chosen;
}

/**
 * Calcula até `maxSteps` passos pelo menor caminho (BFS) para o Orbe avançar em direção a Malakor.
 */
export function computeOrbMoveTowardMalakor(
  grid: TileData[][],
  units: Unit[],
  orb: Unit,
  malakor: Unit,
  maxSteps: number = 2
): Point {
  if (!grid.length || !grid[0]?.length) return { x: orb.x, y: orb.y };
  const height = grid.length;
  const width = grid[0].length;

  const isAdjacentToMalakor = (px: number, py: number) =>
    Math.abs(px - malakor.x) + Math.abs(py - malakor.y) <= 1;

  if (isAdjacentToMalakor(orb.x, orb.y)) {
    return { x: orb.x, y: orb.y };
  }

  const blocked = new Set(
    units
      .filter((u) => !u.isDead && u.id !== orb.id && u.id !== malakor.id)
      .map((u) => `${u.x},${u.y}`)
  );

  const queue: { x: number; y: number; path: Point[] }[] = [{ x: orb.x, y: orb.y, path: [] }];
  const visited = new Set<string>([`${orb.x},${orb.y}`]);
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let bestPath: Point[] | null = null;
  let closestFallback: { pt: Point; dist: number; path: Point[] } = {
    pt: { x: orb.x, y: orb.y },
    dist: Math.abs(orb.x - malakor.x) + Math.abs(orb.y - malakor.y),
    path: [],
  };

  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (isAdjacentToMalakor(curr.x, curr.y)) {
      bestPath = curr.path;
      break;
    }

    for (const [dx, dy] of dirs) {
      const nx = curr.x + dx;
      const ny = curr.y + dy;
      const key = `${nx},${ny}`;
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      if (visited.has(key)) continue;
      if (!grid[ny][nx].isWalkable) continue;
      if (blocked.has(key)) continue;
      if (nx === malakor.x && ny === malakor.y) continue;

      visited.add(key);
      const nextPath = [...curr.path, { x: nx, y: ny }];
      const d = Math.abs(nx - malakor.x) + Math.abs(ny - malakor.y);
      if (d < closestFallback.dist) {
        closestFallback = { pt: { x: nx, y: ny }, dist: d, path: nextPath };
      }
      queue.push({ x: nx, y: ny, path: nextPath });
    }
  }

  const chosenPath = bestPath ?? closestFallback.path;
  if (!chosenPath || chosenPath.length === 0) {
    return { x: orb.x, y: orb.y };
  }

  const stepIdx = Math.min(maxSteps, chosenPath.length) - 1;
  return chosenPath[stepIdx];
}

/**
 * Supernova do Fim (Cobertura de Linha de Visão):
 * Calcula quais casas caminháveis estão protegidas na sombra atrás de Pilares/Altares em relação a Malakor.
 */
export function computeSupernovaLineOfSight(
  grid: TileData[][],
  malakorPos: Point
): { safeKeys: Set<string>; dangerKeys: Set<string> } {
  const safeKeys = new Set<string>();
  const dangerKeys = new Set<string>();
  if (!grid.length || !grid[0]?.length) return { safeKeys, dangerKeys };

  const height = grid.length;
  const width = grid[0].length;
  const coverObstacles = new Set(['pillar', 'shrine', 'wall', 'ruins', 'ice_pillar', 'rock']);

  const isCoverTile = (tx: number, ty: number) => {
    const cell = grid[ty]?.[tx];
    if (!cell) return false;
    return !cell.isWalkable && (cell.blocksVision || coverObstacles.has(cell.obstacle));
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!grid[y][x].isWalkable) continue;
      if (x === malakorPos.x && y === malakorPos.y) continue;

      // Raycast contínuo de alta precisão do centro de Malakor até o centro da casa alvo
      const dx = x - malakorPos.x;
      const dy = y - malakorPos.y;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(8, Math.ceil(dist * 6));
      let shielded = false;

      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const rx = malakorPos.x + 0.5 + dx * t;
        const ry = malakorPos.y + 0.5 + dy * t;
        const cx = Math.floor(rx);
        const cy = Math.floor(ry);
        if ((cx === malakorPos.x && cy === malakorPos.y) || (cx === x && cy === y)) continue;
        if (isCoverTile(cx, cy)) {
          shielded = true;
          break;
        }
      }

      if (shielded) {
        safeKeys.add(`${x},${y}`);
      } else {
        dangerKeys.add(`${x},${y}`);
      }
    }
  }

  return { safeKeys, dangerKeys };
}

/**
 * Ressonância dos Orbes (Lasers Geométricos):
 * Retorna todas as casas percorridas pelos feixes ligando Malakor até cada alvo (Orbes vivos ou Altares).
 */
export function computeResonanceLaserTiles(
  grid: TileData[][],
  malakorPos: Point,
  targets: Point[]
): Point[] {
  if (!grid.length || !grid[0]?.length || targets.length === 0) return [];
  const height = grid.length;
  const width = grid[0].length;
  const tileMap = new Map<string, Point>();

  for (const tgt of targets) {
    let x0 = malakorPos.x;
    let y0 = malakorPos.y;
    const x1 = tgt.x;
    const y1 = tgt.y;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    let guard = 0;
    while (guard++ < 40) {
      if (!(x0 === malakorPos.x && y0 === malakorPos.y)) {
        if (x0 >= 0 && x0 < width && y0 >= 0 && y0 < height) {
          tileMap.set(`${x0},${y0}`, { x: x0, y: y0 });
        }
      }
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  return Array.from(tileMap.values());
}

/**
 * Xadrez do Caos:
 * Retorna as chaves (`x,y`) de todas as casas caminháveis com paridade `(x + y) % 2 === parity`.
 */
export function computeChaosCheckerboardTiles(
  grid: TileData[][],
  parity: 0 | 1
): Set<string> {
  const keys = new Set<string>();
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < (grid[y]?.length || 0); x++) {
      if (grid[y][x].isWalkable && (x + y) % 2 === parity) {
        keys.add(`${x},${y}`);
      }
    }
  }
  return keys;
}

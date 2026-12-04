import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ObstacleType, TerrainType, TileData, Unit } from '../types/game';

// Singleton loader instance
const gltfLoader = new GLTFLoader();

// In-memory cache for parsed GLTF root groups
const modelCache = new Map<string, THREE.Group>();
const pendingLoads = new Map<string, Promise<THREE.Group | null>>();
const missingModels = new Set<string>();

// Environment (board tiles, obstacles, diorama props) cache
const envModelCache = new Map<string, THREE.Group>();
const pendingEnvLoads = new Map<string, Promise<THREE.Group | null>>();
const missingEnvModels = new Set<string>();

export const AVAILABLE_ENV_TILES = new Set<TerrainType>([
  'grass',
  'stone',
  'sand',
  'dirt',
  'water',
  'swamp',
  'void',
  'glitch',
]);

export const AVAILABLE_ENV_OBSTACLES = new Set<ObstacleType>([
  'tree',
  'rock',
  'ruins',
  'shrine',
  'wall',
  'pillar',
  'ice_pillar',
  'thorns',
  'tombstone',
  'note',
  'crystal_fire',
  'crystal_ice',
  'crystal_wind',
  'crystal_lightning',
  'time_portal',
  'glitch_pillar',
]);

/**
 * Whitelist of unit models currently present in /public/models.
 * Checking this upfront prevents spurious 404 network requests in the browser console.
 */
export const AVAILABLE_GLB_MODELS = new Set<string>([
  // 29 Hero Classes
  'alquimista',
  'arcane_knight',
  'archer',
  'artifice',
  'assassin',
  'bard',
  'berserker',
  'canhoneiro',
  'cartomante',
  'cavaleiro',
  'ceifador',
  'cleric',
  'dancarina_tempo',
  'druid',
  'electric_mage',
  'ice_mage',
  'invocador',
  'lancer',
  'mage',
  'necromancer',
  'omnimage',
  'paladin',
  'rune_mage',
  'shinobi_ruptura',
  'sniper',
  'void_executioner',
  'warrior',
  'wind_mage',
  'xama',
  // 90 Monsters & Bosses
  'abyssal_siren',
  'abyssal_tentacle',
  'ash_specter',
  'astaroth_boss',
  'astral_stalker',
  'basalt_golem',
  'berserker_warrior',
  'black_sun_templar',
  'cataclysm_avatar',
  'celestial_slayer',
  'chaos_praetorian',
  'chronos_drake',
  'clockwork_guardian',
  'cosmic_parasite',
  'cosmic_time_worm_boss',
  'cristal_luz',
  'cristal_trevas',
  'cronos_cultist',
  'cursed_blacksmith',
  'dark_mage',
  'dark_valkyrie',
  'devourer_boss',
  'doom_inquisitor',
  'eclipse_herald',
  'eclipse_knight_boss',
  'ember_elemental',
  'fallen_knight',
  'fallen_seraph',
  'fate_scribe',
  'forge_titan_boss',
  'gear_automaton',
  'glitch_architect_boss',
  'glitch_binary_assassin',
  'glitch_corrupt_drone',
  'glitch_dead_pixel',
  'glitch_error_weaver',
  'glitch_firewall_sentinel',
  'glitch_kage_boss',
  'glitch_pixel_wraith',
  'glitch_reboot_terminal',
  'glitch_static_golem',
  'glyph_weaver',
  'goblin',
  'hell_hound',
  'iron_gargoyle',
  'kobold_gunner',
  'lava_worm',
  'living_nightmare',
  'madness_eye',
  'magma_lizard',
  'malakor_final_boss',
  'megalith_guardian',
  'miasma_aberration',
  'mimic',
  'obsidian_colossus',
  'orbe_era_abismo',
  'orbe_era_caos',
  'orbe_era_sangue',
  'orbe_era_vazio',
  'orc',
  'pyromancer',
  'quimera_cabra',
  'quimera_leao',
  'quimera_serpente',
  'rune_blade',
  'rune_construct',
  'rune_master_boss',
  'spectral_harbinger_boss',
  'spectral_wolf',
  'spider',
  'steam_golem',
  'steppe_hunter',
  'storm_shaman',
  'temporal_hound',
  'thorn_witch',
  'thunder_wolf',
  'time_phantom_boss',
  'time_weaver',
  'training_dummy',
  'training_dummy_armored',
  'training_dummy_mystic',
  'twilight_reaper',
  'valgar_butcher_boss',
  'venom_chimera_boss',
  'void_blob',
  'void_crawler',
  'void_cultist',
  'void_leviathan_boss',
  'volcanic_drake',
  'war_bear',
]);

function sanitizeClonedMaterial(mat: THREE.Material): THREE.Material {
  const cloned = mat.clone();
  // Guard against FBX->glTF alpha inversion (alphaMode MASK with opacity 0)
  // which otherwise causes Three.js to discard 100% of fragments.
  if (cloned.opacity <= 0.05 && cloned.alphaTest > 0) {
    cloned.opacity = 1;
    cloned.alphaTest = 0;
    cloned.transparent = false;
    cloned.needsUpdate = true;
  }
  return cloned;
}

/**
 * Deep clones a model hierarchy and duplicates its materials so
 * transparency / status effect shaders do not bleed across different units.
 */
function deepCloneModel(source: THREE.Group): THREE.Group {
  const cloned = source.clone(true);
  cloned.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => sanitizeClonedMaterial(m));
      } else if (child.material) {
        child.material = sanitizeClonedMaterial(child.material);
      }
    }
  });
  return cloned;
}

/**
 * Normalizes model bounds to fit properly on the miniature pedestal
 * without overflowing its tile footprint (critical for wide/long creatures like spiders & salamanders).
 */
function normalizeModel(modelGroup: THREE.Group, targetHeight = 0.72, maxFootprint = 0.92): THREE.Group {
  // Ensure matrices are up to date
  modelGroup.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(modelGroup);
  const size = new THREE.Vector3();
  box.getSize(size);

  const center = new THREE.Vector3();
  box.getCenter(center);

  // Scale model to fit both target height AND horizontal tile footprint
  const currentHeight = size.y > 0.001 ? size.y : 1;
  const currentHoriz = Math.max(size.x, size.z, 0.001);
  const scale = Math.min(targetHeight / currentHeight, maxFootprint / currentHoriz);
  modelGroup.scale.setScalar(scale);

  // Re-compute bounding box after scale to anchor feet right on top of pedestal (y = 0.075)
  modelGroup.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(modelGroup);

  modelGroup.position.x = -center.x * scale;
  modelGroup.position.z = -center.z * scale;
  modelGroup.position.y = 0.075 - scaledBox.min.y;

  modelGroup.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return modelGroup;
}

/**
 * Asynchronously loads a .glb model for a given avatar key from /models/{avatarKey}.glb.
 * Returns null if the file does not exist, enabling seamless procedural fallback.
 */
export async function loadUnitModel(avatarKey: string, isBoss = false): Promise<THREE.Group | null> {
  if (!AVAILABLE_GLB_MODELS.has(avatarKey) || missingModels.has(avatarKey)) {
    return null;
  }

  const cached = modelCache.get(avatarKey);
  if (cached) {
    return deepCloneModel(cached);
  }

  if (pendingLoads.has(avatarKey)) {
    const loaded = await pendingLoads.get(avatarKey)!;
    return loaded ? deepCloneModel(loaded) : null;
  }

  const targetHeight = isBoss ? 1.55 : avatarKey === 'goblin' ? 0.85 : 1.05;
  const maxFootprint = isBoss ? 1.65 : 0.92;
  const modelUrl = `/models/${avatarKey}.glb?v=28`;

  const loadPromise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      modelUrl,
      (gltf) => {
        const root = gltf.scene || gltf.scenes[0];
        if (!root) {
          missingModels.add(avatarKey);
          resolve(null);
          return;
        }

        const normalized = normalizeModel(root, targetHeight, maxFootprint);
        modelCache.set(avatarKey, normalized);
        resolve(normalized);
      },
      undefined,
      () => {
        // Silently mark as missing so procedural fallback is used
        missingModels.add(avatarKey);
        resolve(null);
      }
    );
  });

  pendingLoads.set(avatarKey, loadPromise);
  const result = await loadPromise;
  pendingLoads.delete(avatarKey);

  return result ? deepCloneModel(result) : null;
}

/**
 * Synchronously checks if a model is already in memory cache.
 */
export function getCachedUnitModel(avatarKey: string): THREE.Group | null {
  const cached = modelCache.get(avatarKey);
  return cached ? deepCloneModel(cached) : null;
}

/**
 * Pre-fetches .glb models for a list of units to avoid pop-in on battle start.
 */
export async function preloadUnitModels(units: Unit[]): Promise<void> {
  const keys = Array.from(new Set(units.map((u) => u.avatarKey))).filter((k) => AVAILABLE_GLB_MODELS.has(k));
  await Promise.all(
    keys.map((key) => {
      const isBoss = units.some((u) => u.avatarKey === key && (u.isBoss || u.isMiniBoss));
      return loadUnitModel(key, isBoss);
    })
  );
}

/**
 * Attaches or upgrades a unit figure with its dedicated 3D .glb model.
 * If the model exists, it smoothly replaces the procedural 'miniatureChar' mesh.
 */
export function apply3DModelToMiniature(
  unitFigure: THREE.Group,
  unit: Unit,
  onModelApplied?: () => void
): void {
  // Se o jogador equipou uma skin customizada (épica ou lendária),
  // preservamos a miniatura procedural que exibe as cores, armaduras e adornos 3D da skin!
  if (unit.faction === 'player' && unit.skinId && !unit.skinId.endsWith('_default')) {
    return;
  }

  const isBoss = Boolean(unit.isBoss || unit.isMiniBoss);

  // 1. Try immediate synchronous cache
  const cachedModel = getCachedUnitModel(unit.avatarKey);
  if (cachedModel) {
    swapMiniatureChar(unitFigure, cachedModel, unit);
    onModelApplied?.();
    return;
  }

  // 2. Otherwise load asynchronously with procedural fallback in place
  loadUnitModel(unit.avatarKey, isBoss).then((loadedModel) => {
    if (!loadedModel) return; // Fallback remains active
    swapMiniatureChar(unitFigure, loadedModel, unit);
    onModelApplied?.();
  });
}

/**
 * Swaps the 'miniatureChar' child in the unit figure group with the new 3D model.
 */
function swapMiniatureChar(unitFigure: THREE.Group, newModel: THREE.Group, unit: Unit): void {
  const existingChar = unitFigure.getObjectByName('miniatureChar');
  if (existingChar) {
    unitFigure.remove(existingChar);
    existingChar.traverse((c) => {
      if (c instanceof THREE.Mesh) {
        c.geometry.dispose();
        if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
        else c.material?.dispose();
      }
    });
  }

  newModel.name = 'miniatureChar';

  // Apply lineage physical proportions (Dwarf, Orc, Minotaur, Elf, Centaur, Werewolf, etc.)
  if (unit.faction === 'player' && unit.lineageId) {
    const lin = unit.lineageId;
    if (lin === 'anao') {
      newModel.scale.multiply(new THREE.Vector3(1.16, 0.85, 1.16));
    } else if (lin === 'orc') {
      newModel.scale.multiply(new THREE.Vector3(1.12, 1.06, 1.12));
    } else if (lin === 'minotauro') {
      newModel.scale.multiply(new THREE.Vector3(1.16, 1.09, 1.16));
    } else if (lin === 'elfo') {
      newModel.scale.multiply(new THREE.Vector3(0.95, 1.05, 0.95));
    } else if (lin === 'feerico') {
      newModel.scale.multiply(new THREE.Vector3(0.92, 0.96, 0.92));
    } else if (lin === 'centauro') {
      newModel.scale.multiply(new THREE.Vector3(1.10, 1.05, 1.14));
    } else if (lin === 'lobisomem') {
      newModel.scale.multiply(new THREE.Vector3(1.12, 1.07, 1.12));
    } else if (lin === 'zephyros') {
      newModel.scale.multiply(new THREE.Vector3(0.95, 1.06, 0.95));
    } else if (lin === 'lagomorfo') {
      newModel.scale.multiply(new THREE.Vector3(0.96, 1.03, 0.96));
    } else if (lin === 'kitsune') {
      newModel.scale.multiply(new THREE.Vector3(0.96, 1.03, 0.96));
    } else if (lin === 'espectro') {
      newModel.scale.multiply(new THREE.Vector3(0.96, 1.06, 0.96));
    } else if (lin === 'murideo') {
      newModel.scale.multiply(new THREE.Vector3(0.94, 0.94, 0.98));
    }
  }

  // Apply stealth / invisibility transparency if unit is currently invisible
  const isInvisible = unit.statusEffects?.some((e) => e.type === 'invisible' && e.duration > 0);
  if (isInvisible) {
    newModel.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => {
            m.transparent = true;
            m.opacity = 0.35;
          });
        } else {
          child.material.transparent = true;
          child.material.opacity = 0.35;
        }
      }
    });
  }

  // Tag meshes with unit userData for reliable raycasting after async swap
  newModel.traverse((child) => {
    child.userData = { ...child.userData, unitId: unit.id, unitX: unit.x, unitY: unit.y };
  });

  unitFigure.add(newModel);
}

// ============================================================================
// ENVIRONMENT & BOARD BLENDER (.GLB) LOADER
// ============================================================================

function cloneEnvModel(source: THREE.Group, cloneMaterials = false): THREE.Group {
  const cloned = source.clone(true);
  cloned.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (cloneMaterials) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => m.clone());
        } else if (child.material) {
          child.material = child.material.clone();
        }
      }
    }
  });
  return cloned;
}

export async function loadEnvModel(envKey: string): Promise<THREE.Group | null> {
  if (missingEnvModels.has(envKey)) return null;

  const cached = envModelCache.get(envKey);
  if (cached) return cloneEnvModel(cached);

  if (pendingEnvLoads.has(envKey)) {
    const loaded = await pendingEnvLoads.get(envKey)!;
    return loaded ? cloneEnvModel(loaded) : null;
  }

  const url = `/models/env/${envKey}.glb?v=6`;
  const loadPromise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene || gltf.scenes[0];
        if (!root) {
          missingEnvModels.add(envKey);
          resolve(null);
          return;
        }
        root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        envModelCache.set(envKey, root);
        resolve(root);
      },
      undefined,
      () => {
        missingEnvModels.add(envKey);
        resolve(null);
      }
    );
  });

  pendingEnvLoads.set(envKey, loadPromise);
  const result = await loadPromise;
  pendingEnvLoads.delete(envKey);
  return result ? cloneEnvModel(result) : null;
}

export async function preloadEnvironmentModels(grid: TileData[][]): Promise<void> {
  const keys = new Set<string>(['board_corner']);
  for (const row of grid) {
    for (const tile of row) {
      if (AVAILABLE_ENV_TILES.has(tile.terrain)) {
        keys.add(`tile_${tile.terrain}`);
      }
      if (tile.obstacle !== 'none' && AVAILABLE_ENV_OBSTACLES.has(tile.obstacle)) {
        keys.add(`obs_${tile.obstacle}`);
      }
    }
  }
  await Promise.all(Array.from(keys).map((k) => loadEnvModel(k)));
}

function clearGroupChildren(group: THREE.Group): void {
  while (group.children.length > 0) {
    const child = group.children.pop()!;
    child.traverse((c) => {
      if (c instanceof THREE.Mesh) {
        c.geometry.dispose();
      }
    });
  }
}

export function apply3DModelToTile(
  tileGroup: THREE.Group,
  terrain: TerrainType,
  x: number,
  y: number,
  isCancelled?: () => boolean
): void {
  if (!AVAILABLE_ENV_TILES.has(terrain)) return;
  const key = `tile_${terrain}`;
  const isAlt = (x + y) % 2 === 1;
  const rotQuarter = ((x * 7 + y * 13) & 3) * (Math.PI / 2);

  const attach = (model: THREE.Group) => {
    if (isCancelled?.()) return;
    clearGroupChildren(tileGroup);
    if (terrain !== 'water') {
      model.rotation.y = rotQuarter;
    }
    if (isAlt) {
      model.traverse((child) => {
        if (child instanceof THREE.Mesh && child.name === 'surface' && child.material) {
          const mat = (child.material as THREE.MeshStandardMaterial).clone();
          if (mat.color) mat.color.multiplyScalar(0.88);
          child.material = mat;
        }
      });
    }
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = false;
        child.receiveShadow = true;
      }
    });
    tileGroup.add(model);
  };

  const cached = envModelCache.get(key);
  if (cached) {
    attach(cloneEnvModel(cached, false));
    return;
  }

  loadEnvModel(key).then((loaded) => {
    if (loaded) attach(loaded);
  });
}

export function apply3DModelToObstacle(
  obsGroup: THREE.Group,
  obstacle: ObstacleType,
  x: number,
  y: number,
  isCancelled?: () => boolean
): void {
  if (obstacle === 'none' || !AVAILABLE_ENV_OBSTACLES.has(obstacle)) return;
  const key = `obs_${obstacle}`;
  const hash = (((x * 374761393 + y * 668265263) ^ 0x5bf03635) >>> 0) / 4294967296;

  const attach = (model: THREE.Group) => {
    if (isCancelled?.()) return;
    clearGroupChildren(obsGroup);

    // Fit every obstacle cleanly inside a single 1x1 tile with strong visual presence (anchored at y=0.04)
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxHoriz = Math.max(size.x, size.z, 0.001);
    const maxH = Math.max(size.y, 0.001);
    const targetHoriz = obstacle === 'wall' ? 0.96 : 0.88;
    const targetMaxH = obstacle === 'wall' ? 1.15 : 1.28;
    const fitScale = Math.min(targetHoriz / maxHoriz, targetMaxH / maxH);
    model.scale.multiplyScalar(fitScale);
    model.updateMatrixWorld(true);
    const fittedBox = new THREE.Box3().setFromObject(model);
    const fittedCenter = new THREE.Vector3();
    fittedBox.getCenter(fittedCenter);
    model.position.x -= fittedCenter.x;
    model.position.z -= fittedCenter.z;
    model.position.y += 0.04 - fittedBox.min.y;

    // Keep walls/portals/notes aligned; rotate organic props for natural variety
    if (obstacle === 'tree' || obstacle === 'rock' || obstacle === 'thorns' || obstacle.startsWith('crystal_') || obstacle === 'ice_pillar') {
      model.rotation.y = hash * Math.PI * 2;
    } else if (obstacle === 'ruins' || obstacle === 'tombstone') {
      model.rotation.y = (hash - 0.5) * 0.35;
    }
    if (obstacle === 'tree') {
      model.name = 'windSway';
    }
    obsGroup.add(model);
  };

  const cached = envModelCache.get(key);
  if (cached) {
    attach(cloneEnvModel(cached, false));
    return;
  }

  loadEnvModel(key).then((loaded) => {
    if (loaded) attach(loaded);
  });
}

export function apply3DModelToBoardCorners(
  dioramaGroup: THREE.Group,
  gridWidth: number,
  gridHeight: number,
  isCancelled?: () => boolean
): void {
  const corners: [number, number][] = [
    [-0.22, -0.22],
    [gridWidth + 0.22, -0.22],
    [-0.22, gridHeight + 0.22],
    [gridWidth + 0.22, gridHeight + 0.22],
  ];

  const attach = (source: THREE.Group) => {
    if (isCancelled?.()) return;
    for (const [cx, cz] of corners) {
      const cornerModel = cloneEnvModel(source, false);
      cornerModel.position.set(cx, 0, cz);
      dioramaGroup.add(cornerModel);
    }
  };

  const cached = envModelCache.get('board_corner');
  if (cached) {
    attach(cached);
    return;
  }

  loadEnvModel('board_corner').then((loaded) => {
    if (loaded) attach(loaded);
  });
}

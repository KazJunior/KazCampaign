import * as THREE from 'three';
import type { Unit } from '../types/game';

export interface LineageAnchors3D {
  headTopY: number;
  crownMountY: number;
  haloY: number;
  headCenterY: number;
  headCenterZ: number;
  earY: number;
  faceLowerY: number;
  foreheadY: number;
  headHalfX: number;
  headFrontZ: number;
  backY: number;
  backZ: number;
  shoulderY: number;
  shoulderHalfX: number;
  hipsY: number;
  hipsBackZ: number;
  orbitRadius: number;
  orbitY: number;
  featureScale: number;
}

export const DEFAULT_LINEAGE_ANCHORS_3D: LineageAnchors3D = {
  headTopY: 0.78,
  crownMountY: 0.76,
  haloY: 0.89,
  headCenterY: 0.68,
  headCenterZ: 0,
  earY: 0.67,
  faceLowerY: 0.60,
  foreheadY: 0.74,
  headHalfX: 0.16,
  headFrontZ: 0.13,
  backY: 0.48,
  backZ: -0.15,
  shoulderY: 0.56,
  shoulderHalfX: 0.25,
  hipsY: 0.24,
  hipsBackZ: -0.18,
  orbitRadius: 0.35,
  orbitY: 0.48,
  featureScale: 1.0,
};

const WEAPON_OR_DECOR_SKIP = [
  'sw_', 'sword', 'blade', 'light_blade', 'sun_sword', 'void_katana', 'katana', 'dagger',
  'tanto', 'kunai', 'shuriken', 'staff', 'st_wing', 'st_skull', 'st_seye', 'tst_', 'sst_',
  'rst_', 'ost_', 'ist_', 'wst_', 'wwing_', 't_orb', 'tcoil_', 'spear', 'lance', 'joust_lance',
  'axe', 'scythe', 'wand', 'gun', 'rifle', 'r_stock', 'r_body', 'r_barrel', 'r_muzzle',
  'r_scope', 'r_slens', 'cannon', 'cband', 'cmuzzle', 'blaster', 'shield', 'holy_shield',
  'cav_shield', 'bow', 'arrow', 'lute', 'tome', 'book', 'rbook', 's_book', 's_seal', 'card',
  'tcard', 'flask', 'vial', 'wrench', 'keg', 'rap_', 'arcane_sigil', 'sigil_core', 'fireball',
  'fb_tongue', 'soul_orb', 'soul_wisp', 'prism_orb', 'hand_bolt', 'hand_ice', 'hand_gale',
  'mini_totem', 'mini_drone', 'drone_', 'wolf_', 'gpx_', 'gslice_', 'el_crys_', 'rtab_',
  'sk_shard', 'sk_orb', 'sk_el_orb', 'sk_ground_aura', 'sk_halo', 'sk_sun_ray', 'sk_top_prism',
  'sk_gyro_ring', 'sk_wing', 'sk_dwing', 'sk_back_halo', 'sk_sun_ring', 'sk_raijin', 'sk_drum',
  'sk_scythe_arc', 'wind_vortex', 'icosphere', 'pedestal',
];

const HEAD_CORE_NAMES = new Set([
  'head', 'head_base', 'rhead', 'face', 'tac_mask', 'spirit_mask', 'menpo_mask',
  'helm_dome', 'rhelm', 'bhelm', 'dhelm', 'ehelm', 'kabuto_dome', 'ninja_cowl',
]);

const HEADWEAR_PREFIXES = [
  'hair', 'bang', 'wbang', 'bob_lock', 'lav_lock', 'lock_', 'helm', 'bhelm', 'dhelm', 'ehelm',
  'rhelm', 'hat', 'what_', 'cav_hat', 'tricorne', 'mitre', 'hood', 'ranger_hood', 'assassin_hood',
  'reaper_hood', 'necro_hood', 'sniper_hood', 'sum_hood', 'crown', 'omni_crown', 'circlet',
  'veil_band', 'ice_band', 'v_band', 'wood_wreath', 'kabuto', 'headband', 'ninja_cowl',
  'sk_crown', 'sk_ice_', 'sk_crest', 'sk_kabuto', 'sk_horn', 'sk_antler', 'sk_w_ear',
];

const SHOULDER_PREFIXES = [
  'arm_l', 'arm_r', 'rarm_l', 'rarm_r', 'pauld', 'rpauld', 'bpauld', 'sode', 'sh_guard',
  'cuirass', 'rider_cuirass', 'tunic', 'robe', 'coat', 'doublet', 'jacket', 'bodice',
  'capelet', 'mantle', 'fur_mantle', 'torso',
];

function baseMeshName(raw: string): string {
  const lower = raw.toLowerCase();
  const dot = lower.lastIndexOf('.');
  if (dot > 0 && /^\d+$/.test(lower.slice(dot + 1))) {
    return lower.slice(0, dot);
  }
  return lower;
}

function isWeaponOrFloatingDecor(name: string): boolean {
  return WEAPON_OR_DECOR_SKIP.some((p) => name.startsWith(p) || name.includes(p));
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Mede âncoras anatômicas exatas (topo da cabeça/chapéu, centro do rosto, frente da face,
 * largura das têmporas, costas do tronco/capa, quadril e raio livre de órbita) diretamente
 * no modelo 3D `.glb` já escalado pela linhagem e ancorado no pedestal.
 */
export function measureModelLineageAnchors(model: THREE.Group): LineageAnchors3D {
  if (model.parent) {
    model.parent.updateMatrixWorld(true);
  } else {
    model.updateMatrixWorld(true);
  }
  model.traverse((c) => {
    if (c instanceof THREE.SkinnedMesh && c.skeleton) {
      c.skeleton.update();
    }
  });

  const invParent = new THREE.Matrix4();
  if (model.parent) {
    invParent.copy(model.parent.matrixWorld).invert();
  }

  const fullBox = new THREE.Box3();
  const headCoreBox = new THREE.Box3();
  let headTopY = -Infinity;
  let backZ = Infinity;
  let hipsBackZ = Infinity;
  let shoulderHalfX = 0;
  let shoulderYMax = -Infinity;

  const tempBox = new THREE.Box3();

  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const name = baseMeshName(child.name || '');
    if (name.startsWith('icosphere') || name.startsWith('sk_ground_aura') || name === 'wind_vortex') {
      return;
    }

    tempBox.setFromObject(child);
    if (tempBox.isEmpty()) return;
    if (model.parent) {
      tempBox.applyMatrix4(invParent);
    }

    fullBox.union(tempBox);

    if (HEAD_CORE_NAMES.has(name)) {
      headCoreBox.union(tempBox);
    }

    const isHalo = name.includes('halo') || name === 'sk_top_prism' || name.startsWith('sray_');
    const isWeapon = isWeaponOrFloatingDecor(name);

    if (!isHalo && !isWeapon) {
      if (
        HEAD_CORE_NAMES.has(name) ||
        HEADWEAR_PREFIXES.some((p) => name.startsWith(p)) ||
        name.includes('_hood') ||
        name.includes('_hat') ||
        name.includes('_helm')
      ) {
        if (tempBox.max.y > headTopY) {
          headTopY = tempBox.max.y;
        }
      }

      if (SHOULDER_PREFIXES.some((p) => name.startsWith(p))) {
        const mx = Math.max(Math.abs(tempBox.min.x), Math.abs(tempBox.max.x));
        if (mx < 0.42) {
          shoulderHalfX = Math.max(shoulderHalfX, mx);
        }
        if (tempBox.max.y < (headCoreBox.isEmpty() ? 0.72 : headCoreBox.min.y + 0.08)) {
          shoulderYMax = Math.max(shoulderYMax, tempBox.max.y);
        }
      }
    }
  });

  if (fullBox.isEmpty()) {
    return { ...DEFAULT_LINEAGE_ANCHORS_3D };
  }

  const feetY = fullBox.min.y;
  const fullH = Math.max(0.55, fullBox.max.y - feetY);

  // Second pass: measure true torso back (-Z) and hips back (-Z) ignoring weapons & floating props
  const torsoLo = feetY + fullH * 0.28;
  const torsoHi = feetY + fullH * 0.64;
  const hipsLo = feetY + fullH * 0.12;
  const hipsHi = feetY + fullH * 0.42;

  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const name = baseMeshName(child.name || '');
    if (isWeaponOrFloatingDecor(name) || name.includes('halo') || name.includes('plume') || name.includes('tail')) {
      return;
    }
    tempBox.setFromObject(child);
    if (tempBox.isEmpty()) return;
    if (model.parent) {
      tempBox.applyMatrix4(invParent);
    }

    if (tempBox.max.y > torsoLo && tempBox.min.y < torsoHi && tempBox.min.z > -0.45) {
      backZ = Math.min(backZ, tempBox.min.z);
    }
    if (tempBox.max.y > hipsLo && tempBox.min.y < hipsHi && tempBox.min.z > -0.45) {
      hipsBackZ = Math.min(hipsBackZ, tempBox.min.z);
    }
  });

  // Derive clean anatomical anchors from headCoreBox (with safe fallback if unnamed single-mesh)
  const hasHeadCore = !headCoreBox.isEmpty();
  const headMinY = hasHeadCore ? headCoreBox.min.y : feetY + fullH * 0.52;
  const headMaxY = hasHeadCore ? headCoreBox.max.y : feetY + fullH * 0.88;
  const headH = Math.max(0.18, headMaxY - headMinY);
  const headCenterY = (headMinY + headMaxY) * 0.5;
  const headCenterZ = hasHeadCore ? (headCoreBox.min.z + headCoreBox.max.z) * 0.5 : 0;

  const rawHeadHalfX = hasHeadCore
    ? Math.max(Math.abs(headCoreBox.min.x), Math.abs(headCoreBox.max.x))
    : 0.22;
  const headHalfX = clamp(rawHeadHalfX, 0.17, 0.29);
  const headFrontZ = hasHeadCore ? clamp(headCoreBox.max.z, 0.14, 0.30) : 0.21;

  const effectiveHeadTopY = Number.isFinite(headTopY)
    ? Math.max(headMaxY, Math.min(headTopY, fullBox.max.y))
    : headMaxY;

  // Horns & animal ears anchor cleanly on the upper dome/crown rather than floating at the tip of tall pointy hats
  const crownMountY = Math.min(effectiveHeadTopY, headMaxY + 0.05);
  const haloY = effectiveHeadTopY + 0.095;
  const earY = headMinY + headH * 0.52;
  const faceLowerY = headMinY + headH * 0.28;
  const foreheadY = headMinY + headH * 0.78;

  const safeBackZ = Number.isFinite(backZ) ? clamp(backZ, -0.36, -0.18) : -0.22;
  const safeHipsBackZ = Number.isFinite(hipsBackZ) ? clamp(hipsBackZ, -0.36, -0.18) : safeBackZ;
  const safeShoulderHalfX = clamp(shoulderHalfX || 0.26, 0.22, 0.34);
  const safeShoulderY = Number.isFinite(shoulderYMax)
    ? clamp(shoulderYMax, feetY + fullH * 0.42, headMinY + 0.02)
    : feetY + fullH * 0.48;

  const backY = feetY + fullH * 0.47;
  const hipsY = feetY + fullH * 0.24;
  const orbitRadius = clamp(Math.max(safeShoulderHalfX + 0.16, Math.abs(safeBackZ) + 0.16, 0.44), 0.44, 0.54);
  const orbitY = feetY + fullH * 0.48;
  const featureScale = clamp(fullH / 1.05, 0.86, 1.12);

  return {
    headTopY: effectiveHeadTopY,
    crownMountY,
    haloY,
    headCenterY,
    headCenterZ,
    earY,
    faceLowerY,
    foreheadY,
    headHalfX,
    headFrontZ,
    backY,
    backZ: safeBackZ,
    shoulderY: safeShoulderY,
    shoulderHalfX: safeShoulderHalfX,
    hipsY,
    hipsBackZ: safeHipsBackZ,
    orbitRadius,
    orbitY,
    featureScale,
  };
}

/**
 * Remove e recria o grupo `lineageVisualGroup` de uma miniatura usando as âncoras reais
 * medidas no modelo `.glb` atual (garantindo encaixe limpo sem atravessar roupas/cabeça).
 */
export function refreshLineageVisualsForModel(
  unitFigure: THREE.Group,
  charModel: THREE.Group,
  unit: Unit
): void {
  const existing = unitFigure.getObjectByName('lineageVisualGroup');
  if (existing) {
    unitFigure.remove(existing);
    existing.traverse((c) => {
      if (c instanceof THREE.Mesh) {
        c.geometry.dispose();
        if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
        else c.material?.dispose();
      }
    });
  }

  if (unit.faction !== 'player' || !unit.lineageId) return;

  const anchors = measureModelLineageAnchors(charModel);
  unitFigure.add(createLineageVisualFeatures3D(unit, anchors));
}

/**
 * Cria os traços visuais 3D exclusivos de cada uma das 20 Linhagens Ancestrais
 * (Asas articuladas, Chifres, Auréolas, Orelhas, Presas, Caudas, Garupas e Orbes),
 * ancorados dinamicamente à geometria real do modelo 3D da classe/skin.
 */
export function createLineageVisualFeatures3D(
  unit: Unit,
  anchors: LineageAnchors3D = DEFAULT_LINEAGE_ANCHORS_3D
): THREE.Group {
  const linGroup = new THREE.Group();
  linGroup.name = 'lineageVisualGroup';
  const lin = unit.lineageId || 'humano';
  const a = anchors;
  const fs = a.featureScale;
  const wingZ = a.backZ - 0.025;

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.2,
  });

  if (lin === 'humano') {
    // Coroa Imperial Dourada posicionada acima do topo real da cabeça/elmo/chapéu
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, a.headTopY + 0.02, a.headCenterZ);
    crownGroup.scale.setScalar(fs);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 8, 20), goldMat);
    band.rotation.x = Math.PI / 2;
    crownGroup.add(band);

    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 5), goldMat);
      spike.position.set(Math.cos(angle) * 0.11, 0.035, Math.sin(angle) * 0.11);
      crownGroup.add(spike);
    }
    linGroup.add(crownGroup);
  } else if (lin === 'elfo') {
    // Longas Orelhas Élficas Pontiagudas nas laterais externas da cabeça + Cristais Esmeralda Orbitantes
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    const earGeo = new THREE.ConeGeometry(0.036 * fs, 0.18 * fs, 6);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-(a.headHalfX + 0.035), a.earY, a.headCenterZ - 0.01);
    earL.rotation.set(-0.2, 0, Math.PI * 0.42);

    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(a.headHalfX + 0.035, a.earY, a.headCenterZ - 0.01);
    earR.rotation.set(-0.2, 0, -Math.PI * 0.42);
    linGroup.add(earL, earR);

    // Diadema com gema esmeralda na superfície da testa
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034 * fs, 0), emeraldMat);
    gem.position.set(0, a.foreheadY, a.headFrontZ + 0.018);
    linGroup.add(gem);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 2; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.035 * fs, 0), emeraldMat);
      crystal.position.set(i === 0 ? -a.orbitRadius : a.orbitRadius, 0.06, 0);
      orbit.add(crystal);
    }
    linGroup.add(orbit);
  } else if (lin === 'anao') {
    // Chifres de Forja em Bronze nas laterais superiores da cabeça + Escudo Rúnico atrás das costas
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.85,
      roughness: 0.25,
    });
    const hornGeo = new THREE.ConeGeometry(0.040 * fs, 0.16 * fs, 8);
    const hornL = new THREE.Mesh(hornGeo, bronzeMat);
    hornL.position.set(-(a.headHalfX + 0.02), a.crownMountY - 0.01, a.headCenterZ + 0.01);
    hornL.rotation.set(0.22, 0, Math.PI * 0.30);

    const hornR = new THREE.Mesh(hornGeo, bronzeMat);
    hornR.position.set(a.headHalfX + 0.02, a.crownMountY - 0.01, a.headCenterZ + 0.01);
    hornR.rotation.set(0.22, 0, -Math.PI * 0.30);
    linGroup.add(hornL, hornR);

    // Escudo Rúnico de Montanha limpo atrás das costas
    const backShield = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * fs, 0.15 * fs, 0.036, 8), bronzeMat);
    backShield.rotation.x = Math.PI / 2;
    backShield.position.set(0, a.backY, a.backZ - 0.035);
    linGroup.add(backShield);
  } else if (lin === 'orc') {
    // Presas Inferiores de Marfim na face + Ombreiras de Espinhos nas extremidades externas dos ombros
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.3 });
    const redIronMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.35,
    });

    const tuskGeo = new THREE.ConeGeometry(0.024 * fs, 0.095 * fs, 6);
    const tuskL = new THREE.Mesh(tuskGeo, ivoryMat);
    tuskL.position.set(-0.062 * fs, a.faceLowerY, a.headFrontZ + 0.022);
    tuskL.rotation.set(-0.22, 0, 0.12);
    const tuskR = new THREE.Mesh(tuskGeo, ivoryMat);
    tuskR.position.set(0.062 * fs, a.faceLowerY, a.headFrontZ + 0.022);
    tuskR.rotation.set(-0.22, 0, -0.12);
    linGroup.add(tuskL, tuskR);

    for (const side of [-1, 1]) {
      const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.036 * fs, 0.14 * fs, 6), redIronMat);
      spike1.position.set(side * (a.shoulderHalfX + 0.025), a.shoulderY + 0.035, -0.01);
      spike1.rotation.z = -side * 0.52;
      linGroup.add(spike1);
    }
  } else if (lin === 'vampiro') {
    const batMat = new THREE.MeshStandardMaterial({
      color: 0x450a0a,
      emissive: 0x991b1b,
      emissiveIntensity: 0.45,
      roughness: 0.4,
      side: THREE.DoubleSide,
    });
    const bloodOrbMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
    });

    const buildBatWing = (isLeft: boolean) => {
      const wGroup = new THREE.Group();
      wGroup.name = isLeft ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(isLeft ? -0.09 : 0.09, a.backY, wingZ);
      const sign = isLeft ? -1 : 1;
      wGroup.rotation.y = sign * 0.28;

      const mainBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28 * fs, 0.18 * fs, 0.02), batMat);
      mainBlade.position.set(sign * 0.15 * fs, 0.04 * fs, -0.02);
      mainBlade.rotation.z = -sign * 0.28;
      wGroup.add(mainBlade);

      const tipSpike = new THREE.Mesh(new THREE.ConeGeometry(0.038 * fs, 0.16 * fs, 5), bloodOrbMat);
      tipSpike.position.set(sign * 0.27 * fs, 0.14 * fs, -0.02);
      tipSpike.rotation.z = -sign * 0.5;
      wGroup.add(tipSpike);
      return wGroup;
    };

    linGroup.add(buildBatWing(true), buildBatWing(false));

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (const side of [-1, 1]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.035 * fs, 8, 8), bloodOrbMat);
      orb.position.set(side * a.orbitRadius, 0.05, 0);
      orbit.add(orb);
    }
    linGroup.add(orbit);
  } else if (lin === 'celestial') {
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.16 * fs, 0.019 * fs, 10, 28), haloMat);
    halo.name = 'lineageHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, a.haloY, a.headCenterZ);
    linGroup.add(halo);

    const starGroup = new THREE.Group();
    starGroup.name = 'lineageOrbit';
    starGroup.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.036 * fs, 0), haloMat);
      star.position.set(Math.cos(ang) * a.orbitRadius, 0.05, Math.sin(ang) * a.orbitRadius);
      starGroup.add(star);
    }
    linGroup.add(starGroup);
  } else if (lin === 'dragonoide') {
    const scaleMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      emissive: 0x9a3412,
      emissiveIntensity: 0.5,
      roughness: 0.35,
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xf97316,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036 * fs, 0.22 * fs, 7), hornMat);
      horn.position.set(side * (a.headHalfX * 0.72), a.crownMountY + 0.04, a.headCenterZ - 0.02);
      horn.rotation.set(-0.35, 0, -side * 0.42);
      linGroup.add(horn);

      const wing = new THREE.Group();
      wing.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wing.position.set(side * 0.09, a.backY, wingZ);
      wing.rotation.y = side * 0.28;

      const membrane = new THREE.Mesh(new THREE.BoxGeometry(0.30 * fs, 0.22 * fs, 0.024), scaleMat);
      membrane.position.set(side * 0.16 * fs, 0.06 * fs, -0.02);
      membrane.rotation.z = -side * 0.32;
      wing.add(membrane);

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03 * fs, 0.14 * fs, 5), hornMat);
      claw.position.set(side * 0.29 * fs, 0.18 * fs, -0.02);
      claw.rotation.z = -side * 0.45;
      wing.add(claw);
      linGroup.add(wing);
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.044 * fs, 0.28 * fs, 7), scaleMat);
    tail.position.set(0, a.hipsY, a.hipsBackZ - 0.07);
    tail.rotation.x = -Math.PI * 0.35;
    linGroup.add(tail);
  } else if (lin === 'feerico') {
    const pinkWingMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xec4899,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.82,
      roughness: 0.15,
    });
    const cyanWingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.75,
      transparent: true,
      opacity: 0.82,
      roughness: 0.15,
    });

    for (const side of [-1, 1]) {
      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.08, a.backY, wingZ);
      wGroup.rotation.y = side * 0.28;

      const upperWing = new THREE.Mesh(new THREE.SphereGeometry(0.14 * fs, 10, 10), pinkWingMat);
      upperWing.scale.set(1.3, 0.85, 0.15);
      upperWing.position.set(side * 0.16 * fs, 0.10 * fs, -0.01);
      upperWing.rotation.z = -side * 0.35;

      const lowerWing = new THREE.Mesh(new THREE.SphereGeometry(0.10 * fs, 10, 10), cyanWingMat);
      lowerWing.scale.set(1.2, 0.75, 0.15);
      lowerWing.position.set(side * 0.14 * fs, -0.06 * fs, -0.01);
      lowerWing.rotation.z = side * 0.25;

      wGroup.add(upperWing, lowerWing);
      linGroup.add(wGroup);
    }
  } else if (lin === 'minotauro') {
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });

    for (const side of [-1, 1]) {
      const baseHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.030 * fs, 0.044 * fs, 0.16 * fs, 8), hornMat);
      baseHorn.position.set(side * (a.headHalfX + 0.025), a.earY + 0.05, a.headCenterZ + 0.01);
      baseHorn.rotation.z = -side * (Math.PI * 0.40);

      const tipHorn = new THREE.Mesh(new THREE.ConeGeometry(0.032 * fs, 0.17 * fs, 8), goldMat);
      tipHorn.position.set(side * (a.headHalfX + 0.105), a.earY + 0.11, a.headCenterZ + 0.075);
      tipHorn.rotation.set(0.55, 0, -side * 0.22);

      linGroup.add(baseHorn, tipHorn);
    }

    const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.038 * fs, 0.010 * fs, 8, 16), goldMat);
    noseRing.position.set(0, a.faceLowerY, a.headFrontZ + 0.028);
    linGroup.add(noseRing);
  } else if (lin === 'anjo') {
    const featherMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 0.55,
      roughness: 0.2,
    });
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.1,
      roughness: 0.1,
    });

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.17 * fs, 0.020 * fs, 10, 28), haloMat);
    halo.name = 'lineageHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, a.haloY, a.headCenterZ);
    linGroup.add(halo);

    for (const side of [-1, 1]) {
      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.09, a.backY, wingZ);
      wGroup.rotation.y = side * 0.28;

      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(
          new THREE.CapsuleGeometry((0.040 - f * 0.006) * fs, (0.24 - f * 0.04) * fs, 6, 8),
          f === 0 ? goldMat : featherMat
        );
        feather.position.set(side * (0.15 + f * 0.07) * fs, (0.10 - f * 0.06) * fs, -0.02);
        feather.rotation.z = -side * (0.45 + f * 0.18);
        wGroup.add(feather);
      }
      linGroup.add(wGroup);
    }
  } else if (lin === 'demonio') {
    const darkHornMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      emissive: 0xdc2626,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
    const demonWingMat = new THREE.MeshStandardMaterial({
      color: 0x7f1d1d,
      emissive: 0xdc2626,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    });

    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.038 * fs, 0.23 * fs, 8), darkHornMat);
      horn.position.set(side * (a.headHalfX * 0.72), a.crownMountY + 0.04, a.headCenterZ + 0.01);
      horn.rotation.set(0.2, 0, -side * 0.38);
      linGroup.add(horn);

      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.09, a.backY, wingZ);
      wGroup.rotation.y = side * 0.28;

      const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32 * fs, 0.24 * fs, 0.024), demonWingMat);
      wingBlade.position.set(side * 0.17 * fs, 0.08 * fs, -0.02);
      wingBlade.rotation.z = -side * 0.35;
      wGroup.add(wingBlade);

      const wingSpike = new THREE.Mesh(new THREE.ConeGeometry(0.034 * fs, 0.16 * fs, 6), darkHornMat);
      wingSpike.position.set(side * 0.30 * fs, 0.20 * fs, -0.02);
      wingSpike.rotation.z = -side * 0.45;
      wGroup.add(wingSpike);
      linGroup.add(wGroup);
    }
  } else if (lin === 'nefalim') {
    const angelMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    });
    const demonMat = new THREE.MeshStandardMaterial({
      color: 0x581c87,
      emissive: 0xc084fc,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    });

    const wingL = new THREE.Group();
    wingL.name = 'lineageWingL';
    wingL.position.set(-0.09, a.backY, wingZ);
    wingL.rotation.y = -0.28;
    for (let f = 0; f < 3; f++) {
      const feather = new THREE.Mesh(
        new THREE.CapsuleGeometry((0.038 - f * 0.005) * fs, (0.24 - f * 0.04) * fs, 6, 8),
        f === 0 ? goldMat : angelMat
      );
      feather.position.set(-(0.15 + f * 0.07) * fs, (0.10 - f * 0.06) * fs, -0.02);
      feather.rotation.z = 0.45 + f * 0.18;
      wingL.add(feather);
    }
    linGroup.add(wingL);

    const wingR = new THREE.Group();
    wingR.name = 'lineageWingR';
    wingR.position.set(0.09, a.backY, wingZ);
    wingR.rotation.y = 0.28;
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32 * fs, 0.24 * fs, 0.024), demonMat);
    wingBlade.position.set(0.17 * fs, 0.08 * fs, -0.02);
    wingBlade.rotation.z = -0.35;
    wingR.add(wingBlade);
    linGroup.add(wingR);

    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.038 * fs, 0.22 * fs, 8), demonMat);
    hornR.position.set(a.headHalfX * 0.72, a.crownMountY + 0.04, a.headCenterZ + 0.01);
    hornR.rotation.set(0.2, 0, -0.38);
    linGroup.add(hornR);

    const halfHalo = new THREE.Mesh(new THREE.TorusGeometry(0.135 * fs, 0.018 * fs, 8, 20), goldMat);
    halfHalo.name = 'lineageHalo';
    halfHalo.rotation.set(Math.PI / 2, 0.22, 0);
    halfHalo.position.set(-0.05, a.haloY, a.headCenterZ);
    linGroup.add(halfHalo);
  } else if (lin === 'fenix') {
    const flameOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const flameGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfde047,
      emissive: 0xfacc15,
      emissiveIntensity: 1.1,
      roughness: 0.15,
    });

    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.050 * fs, 0.20 * fs, 6), flameGoldMat);
    crest.position.set(0, a.headTopY + 0.05, a.headCenterZ - 0.01);
    crest.rotation.x = -0.25;
    linGroup.add(crest);

    for (const side of [-1, 1]) {
      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.09, a.backY, wingZ);
      wGroup.rotation.y = side * 0.28;

      for (let f = 0; f < 3; f++) {
        const plume = new THREE.Mesh(
          new THREE.ConeGeometry((0.052 - f * 0.008) * fs, (0.31 - f * 0.04) * fs, 6),
          f % 2 === 0 ? flameGoldMat : flameOrangeMat
        );
        plume.position.set(side * (0.16 + f * 0.07) * fs, (0.12 - f * 0.05) * fs, -0.02);
        plume.rotation.z = -side * (0.55 + f * 0.18);
        wGroup.add(plume);
      }
      linGroup.add(wGroup);
    }
  } else if (lin === 'centauro') {
    const coatMat = new THREE.MeshStandardMaterial({
      color: 0x92400e,
      roughness: 0.45,
      metalness: 0.1,
    });
    const maneMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028 * fs, 0.11 * fs, 6), coatMat);
      ear.position.set(side * (a.headHalfX * 0.65), a.crownMountY + 0.03, a.headCenterZ);
      ear.rotation.set(0.15, 0, -side * 0.28);
      linGroup.add(ear);
    }
    const maneCrest = new THREE.Mesh(new THREE.BoxGeometry(0.042 * fs, 0.14 * fs, 0.16 * fs), goldMat);
    maneCrest.position.set(0, a.headTopY + 0.03, a.headCenterZ - 0.04);
    maneCrest.rotation.x = -0.25;
    linGroup.add(maneCrest);

    const hindGroup = new THREE.Group();
    const hindY = 0.28;
    hindGroup.position.set(0, hindY, a.hipsBackZ - 0.05);

    const equineBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.115 * fs, 0.16 * fs, 8, 12), coatMat);
    equineBody.rotation.x = Math.PI / 2;
    hindGroup.add(equineBody);

    const saddleTrim = new THREE.Mesh(new THREE.TorusGeometry(0.118 * fs, 0.016 * fs, 8, 16), goldMat);
    saddleTrim.position.set(0, 0.02, 0.02);
    hindGroup.add(saddleTrim);

    for (const side of [-1, 1]) {
      const hindLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.030, 0.18, 8), coatMat);
      hindLeg.position.set(side * 0.085, -0.09, -0.04);
      hindGroup.add(hindLeg);

      const goldenHoof = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.045, 8), goldMat);
      goldenHoof.position.set(side * 0.085, -(hindY - 0.075 - 0.0225), -0.04);
      hindGroup.add(goldenHoof);
    }

    const horseTail = new THREE.Mesh(new THREE.ConeGeometry(0.052 * fs, 0.26 * fs, 8), maneMat);
    horseTail.position.set(0, 0.02, -0.17);
    horseTail.rotation.x = -Math.PI * 0.68;
    hindGroup.add(horseTail);

    linGroup.add(hindGroup);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, Math.max(0.32, a.hipsY + 0.06), 0);
    for (const side of [-1, 1]) {
      const windHoof = new THREE.Mesh(new THREE.TorusGeometry(0.042 * fs, 0.011 * fs, 6, 12, Math.PI * 1.4), goldMat);
      windHoof.position.set(side * a.orbitRadius, 0, 0);
      windHoof.rotation.x = Math.PI / 2;
      orbit.add(windHoof);
    }
    linGroup.add(orbit);
  } else if (lin === 'lobisomem') {
    const wolfFurMat = new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.6,
    });
    const bloodRedMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x991b1b,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const fangMat = new THREE.MeshStandardMaterial({
      color: 0xfef2f2,
      roughness: 0.2,
    });

    for (const side of [-1, 1]) {
      const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.044 * fs, 0.16 * fs, 5), wolfFurMat);
      earOuter.position.set(side * (a.headHalfX * 0.68), a.crownMountY + 0.035, a.headCenterZ);
      earOuter.rotation.set(0.1, 0, -side * 0.26);
      linGroup.add(earOuter);

      const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.024 * fs, 0.11 * fs, 5), bloodRedMat);
      earInner.position.set(side * (a.headHalfX * 0.68), a.crownMountY + 0.025, a.headCenterZ + 0.02);
      earInner.rotation.set(0.1, 0, -side * 0.26);
      linGroup.add(earInner);

      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.020 * fs, 0.08 * fs, 5), fangMat);
      fang.position.set(side * 0.052 * fs, a.faceLowerY, a.headFrontZ + 0.020);
      fang.rotation.x = -0.2;
      linGroup.add(fang);

      const shoulderFur = new THREE.Mesh(new THREE.ConeGeometry(0.048 * fs, 0.14 * fs, 6), wolfFurMat);
      shoulderFur.position.set(side * (a.shoulderHalfX + 0.02), a.shoulderY + 0.02, -0.02);
      shoulderFur.rotation.z = -side * 0.55;
      linGroup.add(shoulderFur);
    }

    const wolfTail = new THREE.Mesh(new THREE.ConeGeometry(0.060 * fs, 0.28 * fs, 8), wolfFurMat);
    wolfTail.position.set(0, a.hipsY, a.hipsBackZ - 0.07);
    wolfTail.rotation.x = -Math.PI * 0.62;
    linGroup.add(wolfTail);

    const bloodHalo = new THREE.Mesh(new THREE.TorusGeometry(0.145 * fs, 0.019 * fs, 8, 24), bloodRedMat);
    bloodHalo.name = 'lineageHalo';
    bloodHalo.rotation.x = Math.PI / 2;
    bloodHalo.position.set(0, a.haloY, a.headCenterZ);
    linGroup.add(bloodHalo);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (const side of [-1, 1]) {
      const clawMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.036 * fs, 0), bloodRedMat);
      clawMark.scale.set(0.6, 1.8, 0.6);
      clawMark.position.set(side * a.orbitRadius, 0.04, 0);
      orbit.add(clawMark);
    }
    linGroup.add(orbit);
  } else if (lin === 'zephyros') {
    const skyWingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const whitePlumeMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.75,
      roughness: 0.15,
    });

    for (let i = -1; i <= 1; i++) {
      const crestPlume = new THREE.Mesh(
        new THREE.ConeGeometry(0.030 * fs, (i === 0 ? 0.21 : 0.16) * fs, 6),
        i === 0 ? whitePlumeMat : skyWingMat
      );
      crestPlume.position.set(i * 0.062 * fs, a.headTopY + 0.04, a.headCenterZ - 0.02);
      crestPlume.rotation.set(-0.45, 0, -i * 0.35);
      linGroup.add(crestPlume);
    }

    for (const side of [-1, 1]) {
      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.09, a.backY, wingZ);
      wGroup.rotation.y = side * 0.28;

      for (let f = 0; f < 4; f++) {
        const feather = new THREE.Mesh(
          new THREE.CapsuleGeometry((0.036 - f * 0.005) * fs, (0.25 - f * 0.035) * fs, 6, 8),
          f % 2 === 0 ? whitePlumeMat : skyWingMat
        );
        feather.position.set(side * (0.15 + f * 0.065) * fs, (0.12 - f * 0.055) * fs, -0.02);
        feather.rotation.z = -side * (0.50 + f * 0.16);
        wGroup.add(feather);
      }
      linGroup.add(wGroup);
    }

    const tailFan = new THREE.Mesh(new THREE.BoxGeometry(0.16 * fs, 0.02, 0.18 * fs), skyWingMat);
    tailFan.position.set(0, a.hipsY, a.hipsBackZ - 0.06);
    tailFan.rotation.x = -0.35;
    linGroup.add(tailFan);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const windShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.034 * fs, 0), whitePlumeMat);
      windShard.scale.set(1.5, 0.5, 0.5);
      windShard.position.set(Math.cos(ang) * a.orbitRadius, 0.04, Math.sin(ang) * a.orbitRadius);
      orbit.add(windShard);
    }
    linGroup.add(orbit);
  } else if (lin === 'lagomorfo') {
    const whiteFurMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
    });
    const pinkEarMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const springGreenMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });

    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * (a.headHalfX * 0.48), a.headTopY + 0.06, a.headCenterZ);
      earGroup.rotation.set(-0.1, 0, -side * 0.20);
      earGroup.scale.setScalar(fs);

      const outerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.20, 6, 10), whiteFurMat);
      outerEar.scale.set(1.0, 1.0, 0.55);
      earGroup.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.14, 6, 8), pinkEarMat);
      innerEar.scale.set(1.0, 1.0, 0.4);
      innerEar.position.z = 0.015;
      earGroup.add(innerEar);

      const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), springGreenMat);
      earTip.position.y = 0.11;
      earGroup.add(earTip);

      linGroup.add(earGroup);
    }

    const cottonTail = new THREE.Mesh(new THREE.SphereGeometry(0.075 * fs, 10, 10), whiteFurMat);
    cottonTail.position.set(0, a.hipsY, a.hipsBackZ - 0.045);
    linGroup.add(cottonTail);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    const eggMats = [goldMat, springGreenMat, pinkEarMat];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.036 * fs, 10, 10), eggMats[i]);
      egg.scale.set(0.85, 1.25, 0.85);
      egg.position.set(Math.cos(ang) * a.orbitRadius, 0.04, Math.sin(ang) * a.orbitRadius);
      orbit.add(egg);
    }
    linGroup.add(orbit);
  } else if (lin === 'kitsune') {
    const foxPinkMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const foxTipMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    const kitsunebiMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0xec4899,
      emissiveIntensity: 1.0,
      roughness: 0.1,
    });

    for (const side of [-1, 1]) {
      const foxEar = new THREE.Mesh(new THREE.ConeGeometry(0.045 * fs, 0.16 * fs, 5), foxPinkMat);
      foxEar.position.set(side * (a.headHalfX * 0.68), a.crownMountY + 0.035, a.headCenterZ + 0.01);
      foxEar.rotation.set(0.1, 0, -side * 0.28);
      linGroup.add(foxEar);

      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.024 * fs, 0.065 * fs, 5), foxTipMat);
      earTip.position.set(side * (a.headHalfX * 0.68 + 0.022), a.crownMountY + 0.095, a.headCenterZ + 0.015);
      earTip.rotation.set(0.1, 0, -side * 0.28);
      linGroup.add(earTip);
    }

    const foreheadGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034 * fs, 0), foxTipMat);
    foreheadGem.position.set(0, a.foreheadY, a.headFrontZ + 0.018);
    linGroup.add(foreheadGem);

    const tailBaseZ = a.hipsBackZ - 0.04;
    for (const side of [-1, 1]) {
      const tailFanGroup = new THREE.Group();
      tailFanGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      tailFanGroup.position.set(side * 0.07, a.hipsY + 0.05, tailBaseZ);
      tailFanGroup.rotation.y = side * 0.28;

      for (let t = 0; t < 4; t++) {
        const singleTail = new THREE.Group();
        const angleZ = -side * (0.28 + t * 0.28);
        singleTail.rotation.z = angleZ;
        singleTail.rotation.x = -0.38;

        const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.034 * fs, 0.17 * fs, 6, 8), foxPinkMat);
        bodyMesh.position.y = 0.12 * fs;
        singleTail.add(bodyMesh);

        const tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.036 * fs, 0.095 * fs, 6), foxTipMat);
        tipMesh.position.y = 0.23 * fs;
        singleTail.add(tipMesh);

        tailFanGroup.add(singleTail);
      }
      linGroup.add(tailFanGroup);
    }

    const centerTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.038 * fs, 0.20 * fs, 6, 8), foxTipMat);
    centerTail.position.set(0, a.hipsY + 0.18, tailBaseZ - 0.05);
    centerTail.rotation.x = -0.35;
    linGroup.add(centerTail);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.036 * fs, 0), i % 2 === 0 ? foxPinkMat : kitsunebiMat);
      wisp.position.set(Math.cos(ang) * a.orbitRadius, 0.05, Math.sin(ang) * a.orbitRadius);
      orbit.add(wisp);
    }
    linGroup.add(orbit);
  } else if (lin === 'espectro') {
    const spectralVioletMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0x7e22ce,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.78,
      roughness: 0.15,
    });
    const spectralCyanMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.85,
      roughness: 0.1,
    });

    const ghostHalo = new THREE.Mesh(new THREE.TorusGeometry(0.155 * fs, 0.018 * fs, 8, 24), spectralCyanMat);
    ghostHalo.name = 'lineageHalo';
    ghostHalo.rotation.x = Math.PI / 2;
    ghostHalo.position.set(0, a.haloY, a.headCenterZ);
    linGroup.add(ghostHalo);

    for (const side of [-1, 1]) {
      const shroudGroup = new THREE.Group();
      shroudGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      shroudGroup.position.set(side * 0.09, a.backY, wingZ);
      shroudGroup.rotation.y = side * 0.28;

      for (let s = 0; s < 3; s++) {
        const wispTendril = new THREE.Mesh(
          new THREE.ConeGeometry((0.046 - s * 0.008) * fs, (0.27 - s * 0.03) * fs, 6),
          s === 1 ? spectralCyanMat : spectralVioletMat
        );
        wispTendril.position.set(side * (0.15 + s * 0.06) * fs, (0.08 - s * 0.07) * fs, -0.02);
        wispTendril.rotation.z = -side * (0.45 + s * 0.22);
        shroudGroup.add(wispTendril);
      }
      linGroup.add(shroudGroup);
    }

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const soulOrb = new THREE.Mesh(new THREE.SphereGeometry(0.038 * fs, 8, 8), i === 0 ? spectralCyanMat : spectralVioletMat);
      soulOrb.position.set(Math.cos(ang) * a.orbitRadius, 0.05, Math.sin(ang) * a.orbitRadius);
      orbit.add(soulOrb);
    }
    linGroup.add(orbit);
  } else if (lin === 'murideo') {
    const ratFurMat = new THREE.MeshStandardMaterial({
      color: 0x374151,
      roughness: 0.55,
    });
    const ratPinkMat = new THREE.MeshStandardMaterial({
      color: 0xfda4af,
      roughness: 0.45,
    });
    const toxicLimeMat = new THREE.MeshStandardMaterial({
      color: 0x84cc16,
      emissive: 0x4d7c0f,
      emissiveIntensity: 0.95,
      roughness: 0.15,
    });
    const toothMat = new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      roughness: 0.25,
    });

    for (const side of [-1, 1]) {
      const earOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * fs, 0.072 * fs, 0.022, 14), ratFurMat);
      earOuter.rotation.x = Math.PI / 2;
      earOuter.rotation.z = -side * 0.25;
      earOuter.position.set(side * (a.headHalfX + 0.022), a.crownMountY - 0.01, a.headCenterZ);
      linGroup.add(earOuter);

      const earInner = new THREE.Mesh(new THREE.CylinderGeometry(0.046 * fs, 0.046 * fs, 0.026, 12), ratPinkMat);
      earInner.rotation.x = Math.PI / 2;
      earInner.rotation.z = -side * 0.25;
      earInner.position.set(side * (a.headHalfX + 0.022), a.crownMountY - 0.01, a.headCenterZ + 0.005);
      linGroup.add(earInner);

      const incisor = new THREE.Mesh(new THREE.BoxGeometry(0.020 * fs, 0.050 * fs, 0.016), toothMat);
      incisor.position.set(side * 0.018 * fs, a.faceLowerY, a.headFrontZ + 0.020);
      linGroup.add(incisor);
    }

    const plagueVial = new THREE.Mesh(new THREE.CapsuleGeometry(0.048 * fs, 0.11 * fs, 6, 10), toxicLimeMat);
    plagueVial.position.set(0, a.backY - 0.02, a.backZ - 0.045);
    plagueVial.rotation.z = 0.35;
    linGroup.add(plagueVial);

    const ratTail = new THREE.Mesh(new THREE.ConeGeometry(0.030 * fs, 0.32 * fs, 8), ratPinkMat);
    ratTail.position.set(0, a.hipsY - 0.02, a.hipsBackZ - 0.07);
    ratTail.rotation.x = -Math.PI * 0.42;
    ratTail.rotation.z = 0.25;
    linGroup.add(ratTail);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const poisonGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.036 * fs, 8, 8), toxicLimeMat);
      poisonGlobe.position.set(Math.cos(ang) * a.orbitRadius, 0.04, Math.sin(ang) * a.orbitRadius);
      orbit.add(poisonGlobe);
    }
    linGroup.add(orbit);
  } else if (lin === 'raiju') {
    const thunderGoldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });
    const voltCyanMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.0,
      roughness: 0.12,
    });
    const darkFurMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
    });

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045 * fs, 0.14 * fs, 5), darkFurMat);
      ear.position.set(side * (a.headHalfX * 0.72), a.crownMountY + 0.045, a.headCenterZ);
      ear.rotation.z = -side * 0.32;
      linGroup.add(ear);

      const earSpark = new THREE.Mesh(new THREE.ConeGeometry(0.024 * fs, 0.10 * fs, 4), thunderGoldMat);
      earSpark.position.set(side * (a.headHalfX * 0.72), a.crownMountY + 0.045, a.headCenterZ + 0.012);
      earSpark.rotation.z = -side * 0.32;
      linGroup.add(earSpark);
    }

    const lightningTail = new THREE.Mesh(new THREE.ConeGeometry(0.042 * fs, 0.30 * fs, 4), thunderGoldMat);
    lightningTail.position.set(0, a.hipsY + 0.03, a.hipsBackZ - 0.08);
    lightningTail.rotation.x = -Math.PI * 0.36;
    lightningTail.rotation.z = 0.22;
    linGroup.add(lightningTail);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.036 * fs, 0), i % 2 === 0 ? thunderGoldMat : voltCyanMat);
      bolt.scale.set(0.65, 1.55, 0.65);
      bolt.position.set(Math.cos(ang) * a.orbitRadius, 0.06, Math.sin(ang) * a.orbitRadius);
      orbit.add(bolt);
    }
    linGroup.add(orbit);
  } else if (lin === 'golem') {
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.72,
      metalness: 0.25,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });

    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.11 * fs, 0.10 * fs, 0.11 * fs), stoneMat);
      pauldron.position.set(side * (a.shoulderHalfX + 0.035), a.shoulderY + 0.02, 0);
      pauldron.rotation.z = -side * 0.25;
      linGroup.add(pauldron);

      const runeInset = new THREE.Mesh(new THREE.OctahedronGeometry(0.030 * fs, 0), runeMat);
      runeInset.position.set(side * (a.shoulderHalfX + 0.045), a.shoulderY + 0.03, 0.04);
      linGroup.add(runeInset);
    }

    const backCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.075 * fs, 0), runeMat);
    backCore.position.set(0, a.backY + 0.02, a.backZ - 0.055);
    linGroup.add(backCore);

    const runeHalo = new THREE.Mesh(new THREE.TorusGeometry(0.16 * fs, 0.016 * fs, 6, 6), runeMat);
    runeHalo.name = 'lineageHalo';
    runeHalo.rotation.x = Math.PI / 2;
    runeHalo.position.set(0, a.haloY, a.headCenterZ);
    linGroup.add(runeHalo);
  } else if (lin === 'hidra') {
    const scaleMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.35,
      metalness: 0.3,
    });
    const regenGlowMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.95,
      roughness: 0.15,
    });

    for (const side of [-1, 1]) {
      const frill = new THREE.Mesh(new THREE.ConeGeometry(0.042 * fs, 0.15 * fs, 5), scaleMat);
      frill.position.set(side * (a.headHalfX + 0.015), a.crownMountY + 0.01, a.headCenterZ - 0.02);
      frill.rotation.z = -side * 0.65;
      frill.rotation.x = -0.25;
      linGroup.add(frill);

      const finTip = new THREE.Mesh(new THREE.ConeGeometry(0.022 * fs, 0.09 * fs, 4), regenGlowMat);
      finTip.position.set(side * (a.headHalfX + 0.035), a.crownMountY + 0.04, a.headCenterZ - 0.03);
      finTip.rotation.z = -side * 0.55;
      linGroup.add(finTip);
    }

    for (let s = 0; s < 3; s++) {
      const spine = new THREE.Mesh(new THREE.ConeGeometry(0.030 * fs, 0.085 * fs, 5), s === 1 ? regenGlowMat : scaleMat);
      spine.position.set(0, a.backY + (0.06 - s * 0.065) * fs, a.backZ - 0.05);
      spine.rotation.x = -Math.PI * 0.45;
      linGroup.add(spine);
    }

    const regenAura = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.014, 8, 24), regenGlowMat);
    regenAura.rotation.x = Math.PI / 2;
    regenAura.position.set(0, 0.09, 0);
    linGroup.add(regenAura);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.032 * fs, 8, 8), regenGlowMat);
      orb.position.set(Math.cos(ang) * a.orbitRadius, 0.03, Math.sin(ang) * a.orbitRadius);
      orbit.add(orb);
    }
    linGroup.add(orbit);
  } else if (lin === 'felino') {
    const amberFurMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      roughness: 0.52,
    });
    const earInnerMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.45,
    });
    const goldManeMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.45,
      metalness: 0.15,
    });

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.050 * fs, 0.12 * fs, 4), amberFurMat);
      ear.position.set(side * (a.headHalfX * 0.72), a.crownMountY + 0.035, a.headCenterZ);
      ear.rotation.z = -side * 0.28;
      linGroup.add(ear);

      const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.028 * fs, 0.075 * fs, 4), earInnerMat);
      earIn.position.set(side * (a.headHalfX * 0.72), a.crownMountY + 0.032, a.headCenterZ + 0.014);
      earIn.rotation.z = -side * 0.28;
      linGroup.add(earIn);
    }

    const maneCollar = new THREE.Mesh(new THREE.TorusGeometry(0.115 * fs, 0.026 * fs, 8, 16), goldManeMat);
    maneCollar.rotation.x = Math.PI / 2;
    maneCollar.position.set(0, a.shoulderY + 0.03, 0);
    linGroup.add(maneCollar);

    const catTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.024 * fs, 0.26 * fs, 6, 8), amberFurMat);
    catTail.position.set(0, a.hipsY + 0.02, a.hipsBackZ - 0.08);
    catTail.rotation.x = -Math.PI * 0.35;
    catTail.rotation.z = 0.25;
    linGroup.add(catTail);
  } else if (lin === 'corvideo') {
    const ravenBlackMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.38,
      metalness: 0.25,
    });
    const indigoSheenMat = new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      emissive: 0x4338ca,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    for (const side of [-1, 1]) {
      const wingGroup = new THREE.Group();
      wingGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wingGroup.position.set(side * 0.09, a.backY + 0.02, wingZ);
      wingGroup.rotation.y = side * 0.30;

      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(
          new THREE.CapsuleGeometry((0.034 - f * 0.004) * fs, (0.25 - f * 0.035) * fs, 6, 8),
          f === 1 ? indigoSheenMat : ravenBlackMat
        );
        feather.position.set(side * (0.15 + f * 0.06) * fs, (0.11 - f * 0.055) * fs, -0.02);
        feather.rotation.z = -side * (0.48 + f * 0.18);
        wingGroup.add(feather);
      }
      linGroup.add(wingGroup);
    }

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY + 0.04, 0);
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.024 * fs, 0.10 * fs, 4), i === 0 ? indigoSheenMat : ravenBlackMat);
      plume.position.set(Math.cos(ang) * a.orbitRadius, 0.04, Math.sin(ang) * a.orbitRadius);
      plume.rotation.z = 0.4;
      orbit.add(plume);
    }
    linGroup.add(orbit);
  } else if (lin === 'driade') {
    const barkMat = new THREE.MeshStandardMaterial({
      color: 0x713f12,
      roughness: 0.7,
    });
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const blossomMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });

    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.13 * fs, 0.016 * fs, 6, 20), barkMat);
    wreath.rotation.x = Math.PI / 2;
    wreath.position.set(0, a.crownMountY + 0.01, a.headCenterZ);
    linGroup.add(wreath);

    for (const side of [-1, 1]) {
      const branch = new THREE.Mesh(new THREE.ConeGeometry(0.024 * fs, 0.17 * fs, 5), barkMat);
      branch.position.set(side * (a.headHalfX * 0.65), a.crownMountY + 0.07, a.headCenterZ);
      branch.rotation.z = -side * 0.45;
      linGroup.add(branch);

      const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.032 * fs, 0), blossomMat);
      flower.position.set(side * (a.headHalfX * 0.92), a.crownMountY + 0.12, a.headCenterZ + 0.01);
      linGroup.add(flower);
    }

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, a.orbitY, 0);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.034 * fs, 0), i % 2 === 0 ? leafMat : blossomMat);
      leaf.scale.set(1.2, 0.55, 0.8);
      leaf.position.set(Math.cos(ang) * a.orbitRadius, 0.05, Math.sin(ang) * a.orbitRadius);
      orbit.add(leaf);
    }
    linGroup.add(orbit);
  } else if (lin === 'kobold') {
    const koboldScaleMat = new THREE.MeshStandardMaterial({
      color: 0xc2410c,
      roughness: 0.48,
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.35,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xea580c,
      emissiveIntensity: 0.95,
      roughness: 0.15,
    });

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.042 * fs, 0.16 * fs, 5), koboldScaleMat);
      ear.position.set(side * (a.headHalfX + 0.05), a.crownMountY - 0.01, a.headCenterZ);
      ear.rotation.z = -side * 1.15;
      linGroup.add(ear);

      const smallHorn = new THREE.Mesh(new THREE.ConeGeometry(0.020 * fs, 0.08 * fs, 5), hornMat);
      smallHorn.position.set(side * (a.headHalfX * 0.45), a.crownMountY + 0.04, a.headCenterZ + 0.02);
      smallHorn.rotation.z = -side * 0.25;
      linGroup.add(smallHorn);
    }

    const relicCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.068 * fs, 0), gemMat);
    relicCrystal.scale.set(0.85, 1.3, 0.85);
    relicCrystal.position.set(0, a.backY + 0.02, a.backZ - 0.055);
    linGroup.add(relicCrystal);

    const lizardTail = new THREE.Mesh(new THREE.ConeGeometry(0.034 * fs, 0.30 * fs, 6), koboldScaleMat);
    lizardTail.position.set(0, a.hipsY - 0.01, a.hipsBackZ - 0.075);
    lizardTail.rotation.x = -Math.PI * 0.40;
    linGroup.add(lizardTail);
  }

  return linGroup;
}


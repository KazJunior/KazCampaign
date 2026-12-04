import * as THREE from 'three';
import type { Unit } from '../types/game';
import { getCachedSkinModel, getCachedUnitModel, getSkinModelKey } from './ModelLoader3D';
import { NORMAL_MONSTER_BUILDERS } from './NormalMonsterBuilders';
import {
  applySkinThemeToMiniature,
  createSkinPedestalAccent,
  createSkinVisualFeatures3D,
} from './SkinVisuals3D';

/**
 * Creates the organic 3D tabletop miniature model (Option 1)
 * with rounded anatomies, limbs, articulated weapons, and glowing accents.
 * Checks for a loaded 3D GLB model first, falling back to procedural mesh.
 */
export function createOrganicMiniatureModel(
  unit: Unit,
  createHpBar: (unit: Unit) => THREE.Group,
  createAuras: (unit: Unit) => THREE.Group,
  forceProcedural = false
): THREE.Group {
  const group = new THREE.Group();

  // 1. Tabletop Pedestal Base
  group.add(createMiniaturePedestal(unit));

  // 2. Character / Monster Miniature Mesh (3D GLB Model with procedural fallback)
  const hasCustomSkin = Boolean(unit.faction === 'player' && unit.skinId && !unit.skinId.endsWith('_default'));
  const skinGlbKey = getSkinModelKey(unit);
  const cachedSkinModel = !forceProcedural && skinGlbKey ? getCachedSkinModel(skinGlbKey) : null;
  const cachedBaseModel = !forceProcedural && !hasCustomSkin ? getCachedUnitModel(unit.avatarKey) : null;
  const usingSkinGlb = Boolean(cachedSkinModel);
  const charMesh = cachedSkinModel || cachedBaseModel || buildCharacterMesh(unit);
  charMesh.name = 'miniatureChar';
  applyLineageBodyScale(charMesh, unit);
  if (!usingSkinGlb) {
    applySkinThemeToMiniature(charMesh, unit);
  }
  group.add(charMesh);

  // 2b. 3D Lineage Visual Features (Wings, Horns, Halos, Ears, Tusks, Tails, Runes)
  if (unit.faction === 'player' && unit.lineageId) {
    group.add(createLineageVisualFeatures3D(unit));
  }

  // 2c. 3D Skin Visual Features (only for procedural fallback; skin GLBs have sculpted 3D accessories baked in)
  if (unit.faction === 'player' && unit.skinId && !usingSkinGlb) {
    const skinVisuals = createSkinVisualFeatures3D(unit);
    if (skinVisuals) group.add(skinVisuals);
  }

  // 3. Floating HP Bar & Status Auras
  group.add(createHpBar(unit));
  group.add(createAuras(unit));

  return group;
}

// ============================================================================
// PEDESTAL BASE (Glossy plastic token with glowing faction rim)
// ============================================================================
function createMiniaturePedestal(unit: Unit): THREE.Group {
  const baseGroup = new THREE.Group();
  const isPlayer = unit.faction === 'player';
  const isBoss = unit.isBoss || unit.isMiniBoss;
  const radiusTop = isBoss ? 0.58 : 0.38;
  const radiusBottom = isBoss ? 0.64 : 0.42;
  const height = 0.075;

  // Base platform
  const discGeo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 24);
  const discColor = isBoss ? 0x2e1065 : isPlayer ? 0x1e3a8a : 0x7f1d1d;
  const discMat = new THREE.MeshStandardMaterial({
    color: discColor,
    roughness: 0.35,
    metalness: 0.25,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.y = height / 2;
  disc.receiveShadow = true;
  baseGroup.add(disc);

  // Outer glowing faction ring
  const playerRingColor = unit.color ? new THREE.Color(unit.color).getHex() : 0x3b82f6;
  const ringColor = isBoss ? 0xd4ad65 : isPlayer ? playerRingColor : 0xef4444;
  const ringGeo = new THREE.TorusGeometry(radiusTop, 0.024, 8, 24);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: ringColor,
    emissive: ringColor,
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = height;
  baseGroup.add(ring);

  // Inner glowing lineage ring on pedestal for player units
  if (isPlayer && unit.lineageColor) {
    const linColorHex = new THREE.Color(unit.lineageColor).getHex();
    const innerRingGeo = new THREE.TorusGeometry(radiusTop * 0.76, 0.016, 8, 24);
    innerRingGeo.rotateX(Math.PI / 2);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: linColorHex,
      emissive: linColorHex,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.position.y = height + 0.005;
    baseGroup.add(innerRing);
  }

  // Adorno luminoso no pedestal para skins customizadas
  if (isPlayer && unit.skinId) {
    const skinAccent = createSkinPedestalAccent(unit);
    if (skinAccent) baseGroup.add(skinAccent);
  }

  return baseGroup;
}

/**
 * Ajusta a proporção física e coloração sutil da miniatura 3D de acordo com a Linhagem.
 */
export function applyLineageBodyScale(charMesh: THREE.Group, unit: Unit): void {
  if (unit.faction !== 'player' || !unit.lineageId) return;
  const lin = unit.lineageId;
  if (lin === 'anao') {
    charMesh.scale.multiply(new THREE.Vector3(1.16, 0.85, 1.16));
  } else if (lin === 'orc') {
    charMesh.scale.multiply(new THREE.Vector3(1.12, 1.06, 1.12));
  } else if (lin === 'minotauro') {
    charMesh.scale.multiply(new THREE.Vector3(1.16, 1.09, 1.16));
  } else if (lin === 'elfo') {
    charMesh.scale.multiply(new THREE.Vector3(0.95, 1.05, 0.95));
  } else if (lin === 'feerico') {
    charMesh.scale.multiply(new THREE.Vector3(0.92, 0.96, 0.92));
  } else if (lin === 'centauro') {
    charMesh.scale.multiply(new THREE.Vector3(1.10, 1.05, 1.14));
  } else if (lin === 'lobisomem') {
    charMesh.scale.multiply(new THREE.Vector3(1.12, 1.07, 1.12));
  } else if (lin === 'zephyros') {
    charMesh.scale.multiply(new THREE.Vector3(0.95, 1.06, 0.95));
  } else if (lin === 'lagomorfo') {
    charMesh.scale.multiply(new THREE.Vector3(0.96, 1.03, 0.96));
  } else if (lin === 'kitsune') {
    charMesh.scale.multiply(new THREE.Vector3(0.96, 1.03, 0.96));
  } else if (lin === 'espectro') {
    charMesh.scale.multiply(new THREE.Vector3(0.96, 1.06, 0.96));
  } else if (lin === 'murideo') {
    charMesh.scale.multiply(new THREE.Vector3(0.94, 0.94, 0.98));
  }
}

/**
 * Cria os traços visuais 3D exclusivos de cada uma das 20 Linhagens Ancestrais
 * (Asas articuladas, Chifres, Auréolas, Orelhas, Presas, Caudas, Garupas e Orbes).
 */
function createLineageVisualFeatures3D(unit: Unit): THREE.Group {
  const linGroup = new THREE.Group();
  linGroup.name = 'lineageVisualGroup';
  const lin = unit.lineageId || 'humano';

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.2,
  });

  if (lin === 'humano') {
    // Coroa Imperial Dourada na cabeça
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 0.78, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 20), goldMat);
    band.rotation.x = Math.PI / 2;
    crownGroup.add(band);

    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 5), goldMat);
      spike.position.set(Math.cos(angle) * 0.105, 0.035, Math.sin(angle) * 0.105);
      crownGroup.add(spike);
    }
    linGroup.add(crownGroup);
  } else if (lin === 'elfo') {
    // Longas Orelhas Élficas Pontiagudas + Cristais Esmeralda Orbitantes
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });

    const earGeo = new THREE.ConeGeometry(0.036, 0.18, 6);
    const earL = new THREE.Mesh(earGeo, skinMat);
    earL.position.set(-0.17, 0.66, -0.01);
    earL.rotation.set(-0.2, 0, Math.PI * 0.38);

    const earR = new THREE.Mesh(earGeo, skinMat);
    earR.position.set(0.17, 0.66, -0.01);
    earR.rotation.set(-0.2, 0, -Math.PI * 0.38);
    linGroup.add(earL, earR);

    // Diadema com gema esmeralda na testa
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), emeraldMat);
    gem.position.set(0, 0.75, 0.13);
    linGroup.add(gem);

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.52, 0);
    for (let i = 0; i < 2; i++) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), emeraldMat);
      crystal.position.set(i === 0 ? -0.32 : 0.32, 0.08, 0);
      orbit.add(crystal);
    }
    linGroup.add(orbit);
  } else if (lin === 'anao') {
    // Chifres de Forja em Bronze no Elmo + Escudo Rúnico nas Costas
    const bronzeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.85,
      roughness: 0.25,
    });
    const hornGeo = new THREE.ConeGeometry(0.042, 0.16, 8);
    const hornL = new THREE.Mesh(hornGeo, bronzeMat);
    hornL.position.set(-0.16, 0.64, 0.02);
    hornL.rotation.set(0.25, 0, Math.PI * 0.28);

    const hornR = new THREE.Mesh(hornGeo, bronzeMat);
    hornR.position.set(0.16, 0.64, 0.02);
    hornR.rotation.set(0.25, 0, -Math.PI * 0.28);
    linGroup.add(hornL, hornR);

    // Escudo Rúnico de Montanha nas costas
    const backShield = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 8), bronzeMat);
    backShield.rotation.x = Math.PI / 2;
    backShield.position.set(0, 0.38, -0.17);
    linGroup.add(backShield);
  } else if (lin === 'orc') {
    // Presas Inferiores de Marfim + Ombreiras de Espinhos Brutais
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.3 });
    const redIronMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.35,
    });

    const tuskGeo = new THREE.ConeGeometry(0.028, 0.11, 6);
    const tuskL = new THREE.Mesh(tuskGeo, ivoryMat);
    tuskL.position.set(-0.065, 0.60, 0.15);
    tuskL.rotation.x = -0.25;
    const tuskR = new THREE.Mesh(tuskGeo, ivoryMat);
    tuskR.position.set(0.065, 0.60, 0.15);
    tuskR.rotation.x = -0.25;
    linGroup.add(tuskL, tuskR);

    // Espinhos nos ombros
    for (const side of [-1, 1]) {
      const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 6), redIronMat);
      spike1.position.set(side * 0.27, 0.56, 0);
      spike1.rotation.z = -side * 0.45;
      linGroup.add(spike1);
    }
  } else if (lin === 'vampiro') {
    // Asas de Morcego Noturnas + Orbes Sanguíneos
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
      wGroup.position.set(isLeft ? -0.08 : 0.08, 0.46, -0.14);
      const sign = isLeft ? -1 : 1;

      const mainBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.02), batMat);
      mainBlade.position.set(sign * 0.14, 0.04, -0.02);
      mainBlade.rotation.z = -sign * 0.28;
      wGroup.add(mainBlade);

      const tipSpike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), bloodOrbMat);
      tipSpike.position.set(sign * 0.26, 0.14, -0.02);
      tipSpike.rotation.z = -sign * 0.5;
      wGroup.add(tipSpike);
      return wGroup;
    };

    linGroup.add(buildBatWing(true), buildBatWing(false));

    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.48, 0);
    for (const side of [-1, 1]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), bloodOrbMat);
      orb.position.set(side * 0.34, 0.06, 0);
      orbit.add(orb);
    }
    linGroup.add(orbit);
  } else if (lin === 'celestial') {
    // Auréola Sagrada Luminosa + Estrela Empírea
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.15,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 10, 28), haloMat);
    halo.name = 'lineageHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.88, 0);
    linGroup.add(halo);

    const starGroup = new THREE.Group();
    starGroup.name = 'lineageOrbit';
    starGroup.position.set(0, 0.52, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), haloMat);
      star.position.set(Math.cos(a) * 0.34, 0.05, Math.sin(a) * 0.34);
      starGroup.add(star);
    }
    linGroup.add(starGroup);
  } else if (lin === 'dragonoide') {
    // Chifres Dracônicos + Asas de Dragão Escamosas + Cauda Dracônica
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
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.22, 7), hornMat);
      horn.position.set(side * 0.12, 0.78, -0.02);
      horn.rotation.set(-0.35, 0, -side * 0.38);
      linGroup.add(horn);

      const wing = new THREE.Group();
      wing.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wing.position.set(side * 0.08, 0.46, -0.14);

      const membrane = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 0.025), scaleMat);
      membrane.position.set(side * 0.16, 0.06, -0.02);
      membrane.rotation.z = -side * 0.32;
      wing.add(membrane);

      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 5), hornMat);
      claw.position.set(side * 0.28, 0.18, -0.02);
      claw.rotation.z = -side * 0.45;
      wing.add(claw);
      linGroup.add(wing);
    }

    // Cauda Dracônica com chama na ponta
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 7), scaleMat);
    tail.position.set(0, 0.20, -0.22);
    tail.rotation.x = -Math.PI * 0.35;
    linGroup.add(tail);
  } else if (lin === 'feerico') {
    // 4 Asas de Fada Translúcidas e Brilhantes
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
      wGroup.position.set(side * 0.07, 0.44, -0.13);

      const upperWing = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), pinkWingMat);
      upperWing.scale.set(1.3, 0.85, 0.15);
      upperWing.position.set(side * 0.15, 0.10, 0);
      upperWing.rotation.z = -side * 0.35;

      const lowerWing = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), cyanWingMat);
      lowerWing.scale.set(1.2, 0.75, 0.15);
      lowerWing.position.set(side * 0.13, -0.06, 0);
      lowerWing.rotation.z = side * 0.25;

      wGroup.add(upperWing, lowerWing);
      linGroup.add(wGroup);
    }
  } else if (lin === 'minotauro') {
    // Grandes Chifres de Touro Curvados para Frente + Argola Dourada
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x78350f,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });

    for (const side of [-1, 1]) {
      const baseHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.16, 8), hornMat);
      baseHorn.position.set(side * 0.16, 0.70, 0.02);
      baseHorn.rotation.z = -side * (Math.PI * 0.38);

      const tipHorn = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.18, 8), goldMat);
      tipHorn.position.set(side * 0.24, 0.76, 0.09);
      tipHorn.rotation.set(0.55, 0, -side * 0.22);

      linGroup.add(baseHorn, tipHorn);
    }

    // Argola de Ouro Frontal
    const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 16), goldMat);
    noseRing.position.set(0, 0.58, 0.16);
    linGroup.add(noseRing);
  } else if (lin === 'anjo') {
    // Grandes Asas Angelicais Brancas/Douradas em camadas + Auréola Dupla Radiante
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

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 28), haloMat);
    halo.name = 'lineageHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.90, 0);
    linGroup.add(halo);

    for (const side of [-1, 1]) {
      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.08, 0.48, -0.14);

      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.042 - f * 0.006, 0.24 - f * 0.04, 6, 8),
          f === 0 ? goldMat : featherMat
        );
        feather.position.set(side * (0.14 + f * 0.07), 0.10 - f * 0.06, -0.02);
        feather.rotation.z = -side * (0.45 + f * 0.18);
        wGroup.add(feather);
      }
      linGroup.add(wGroup);
    }
  } else if (lin === 'demonio') {
    // Chifres Abissais + Asas Demoníacas Carmesim/Negras + Cauda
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
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 8), darkHornMat);
      horn.position.set(side * 0.12, 0.79, 0.02);
      horn.rotation.set(0.2, 0, -side * 0.35);
      linGroup.add(horn);

      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.08, 0.48, -0.14);

      const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.025), demonWingMat);
      wingBlade.position.set(side * 0.17, 0.08, -0.02);
      wingBlade.rotation.z = -side * 0.35;
      wGroup.add(wingBlade);

      const wingSpike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 6), darkHornMat);
      wingSpike.position.set(side * 0.30, 0.20, -0.02);
      wingSpike.rotation.z = -side * 0.45;
      wGroup.add(wingSpike);
      linGroup.add(wGroup);
    }
  } else if (lin === 'nefalim') {
    // HÍBRIDO ANJO + DEMÔNIO: Asa Esquerda Branca/Dourada + Asa Direita Rubra/Púrpura + Meia Auréola & Chifre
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

    // Asa Esquerda Angelical
    const wingL = new THREE.Group();
    wingL.name = 'lineageWingL';
    wingL.position.set(-0.08, 0.48, -0.14);
    for (let f = 0; f < 3; f++) {
      const feather = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.04 - f * 0.005, 0.24 - f * 0.04, 6, 8),
        f === 0 ? goldMat : angelMat
      );
      feather.position.set(-(0.14 + f * 0.07), 0.10 - f * 0.06, -0.02);
      feather.rotation.z = 0.45 + f * 0.18;
      wingL.add(feather);
    }
    linGroup.add(wingL);

    // Asa Direita Demoníaca
    const wingR = new THREE.Group();
    wingR.name = 'lineageWingR';
    wingR.position.set(0.08, 0.48, -0.14);
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.025), demonMat);
    wingBlade.position.set(0.17, 0.08, -0.02);
    wingBlade.rotation.z = -0.35;
    wingR.add(wingBlade);
    linGroup.add(wingR);

    // Chifre Direito Abissal + Auréola Dourada Inclinada na Esquerda
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.23, 8), demonMat);
    hornR.position.set(0.12, 0.79, 0.02);
    hornR.rotation.set(0.2, 0, -0.35);
    linGroup.add(hornR);

    const halfHalo = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 20), goldMat);
    halfHalo.name = 'lineageHalo';
    halfHalo.rotation.set(Math.PI / 2, 0.25, 0);
    halfHalo.position.set(-0.05, 0.88, 0);
    linGroup.add(halfHalo);
  } else if (lin === 'fenix') {
    // Grandes Asas de Chamas Solares + Crista de Fogo + Auréola Incandescente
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

    // Crista de Fênix na cabeça
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), flameGoldMat);
    crest.position.set(0, 0.82, 0.02);
    crest.rotation.x = -0.25;
    linGroup.add(crest);

    for (const side of [-1, 1]) {
      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.08, 0.48, -0.14);

      for (let f = 0; f < 3; f++) {
        const plume = new THREE.Mesh(
          new THREE.ConeGeometry(0.055 - f * 0.008, 0.32 - f * 0.04, 6),
          f % 2 === 0 ? flameGoldMat : flameOrangeMat
        );
        plume.position.set(side * (0.15 + f * 0.07), 0.12 - f * 0.05, -0.02);
        plume.rotation.z = -side * (0.55 + f * 0.18);
        wGroup.add(plume);
      }
      linGroup.add(wGroup);
    }
  } else if (lin === 'centauro') {
    // CENTAURO: Garupa Equina Traseira com Patas & Cascos Dourados + Crina Real + Cauda Equina + Rastro de Carga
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

    // Orelhas Equinas e Penacho Dourado na Cabeça
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.11, 6), coatMat);
      ear.position.set(side * 0.11, 0.78, 0.01);
      ear.rotation.set(0.15, 0, -side * 0.25);
      linGroup.add(ear);
    }
    const maneCrest = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.18), goldMat);
    maneCrest.position.set(0, 0.80, -0.04);
    maneCrest.rotation.x = -0.25;
    linGroup.add(maneCrest);

    // Garupa Equina Traseira compacta com manta dourada e 2 patas traseiras com cascos de ouro
    const hindGroup = new THREE.Group();
    hindGroup.position.set(0, 0.26, -0.17);

    const equineBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.16, 8, 12), coatMat);
    equineBody.rotation.x = Math.PI / 2;
    hindGroup.add(equineBody);

    const saddleTrim = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.018, 8, 16), goldMat);
    saddleTrim.position.set(0, 0.02, 0.02);
    hindGroup.add(saddleTrim);

    for (const side of [-1, 1]) {
      const hindLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.20, 8), coatMat);
      hindLeg.position.set(side * 0.085, -0.10, -0.04);
      hindGroup.add(hindLeg);

      const goldenHoof = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.05, 8), goldMat);
      goldenHoof.position.set(side * 0.085, -0.18, -0.04);
      hindGroup.add(goldenHoof);
    }

    // Longa Cauda Equina Esvoaçante
    const horseTail = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.28, 8), maneMat);
    horseTail.position.set(0, 0.02, -0.18);
    horseTail.rotation.x = -Math.PI * 0.68;
    hindGroup.add(horseTail);

    linGroup.add(hindGroup);

    // Cristais/Ferraduras de Ímpeto Cinético orbitando
    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.32, 0);
    for (const side of [-1, 1]) {
      const windHoof = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12, Math.PI * 1.4), goldMat);
      windHoof.position.set(side * 0.34, 0, 0);
      windHoof.rotation.x = Math.PI / 2;
      orbit.add(windHoof);
    }
    linGroup.add(orbit);
  } else if (lin === 'lobisomem') {
    // LOBISOMEM: Orelhas de Lobo Peludas + Presas e Garras Sanguinárias + Cauda de Lobo + Lua Sangrenta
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

    // Orelhas de Lobo Pontiagudas no Topo da Cabeça
    for (const side of [-1, 1]) {
      const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 5), wolfFurMat);
      earOuter.position.set(side * 0.12, 0.80, 0.0);
      earOuter.rotation.set(0.1, 0, -side * 0.22);
      linGroup.add(earOuter);

      const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 5), bloodRedMat);
      earInner.position.set(side * 0.12, 0.79, 0.02);
      earInner.rotation.set(0.1, 0, -side * 0.22);
      linGroup.add(earInner);

      // Presas Lupinas frontais
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 5), fangMat);
      fang.position.set(side * 0.055, 0.61, 0.15);
      fang.rotation.x = -0.2;
      linGroup.add(fang);

      // Pelagem eriçada e garras carmesim nos ombros
      const shoulderFur = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 6), wolfFurMat);
      shoulderFur.position.set(side * 0.26, 0.56, -0.02);
      shoulderFur.rotation.z = -side * 0.55;
      linGroup.add(shoulderFur);
    }

    // Cauda de Lobo Espessa e Selvagem
    const wolfTail = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.30, 8), wolfFurMat);
    wolfTail.position.set(0, 0.24, -0.22);
    wolfTail.rotation.x = -Math.PI * 0.62;
    linGroup.add(wolfTail);

    // Lua Sangrenta Carmesim pairando acima
    const bloodHalo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 24), bloodRedMat);
    bloodHalo.name = 'lineageHalo';
    bloodHalo.rotation.x = Math.PI / 2;
    bloodHalo.position.set(0, 0.90, 0);
    linGroup.add(bloodHalo);

    // Orbes de Sangue Orbitantes
    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.48, 0);
    for (const side of [-1, 1]) {
      const clawMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), bloodRedMat);
      clawMark.scale.set(0.6, 1.8, 0.6);
      clawMark.position.set(side * 0.34, 0.04, 0);
      orbit.add(clawMark);
    }
    linGroup.add(orbit);
  } else if (lin === 'zephyros') {
    // ZEPHYROS: Grandes Asas de Falcão dos Ventos + Crista Real de Plumas Celestes + Correntes Ciclônicas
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

    // Crista de 3 Plumas Aerodinâmicas na Cabeça
    for (let i = -1; i <= 1; i++) {
      const crestPlume = new THREE.Mesh(
        new THREE.ConeGeometry(0.032, i === 0 ? 0.22 : 0.17, 6),
        i === 0 ? whitePlumeMat : skyWingMat
      );
      crestPlume.position.set(i * 0.06, 0.81, -0.02);
      crestPlume.rotation.set(-0.45, 0, -i * 0.35);
      linGroup.add(crestPlume);
    }

    // Grandes Asas Emplumadas de Ave dos Ventos (animadas por lineageWingL / lineageWingR)
    for (const side of [-1, 1]) {
      const wGroup = new THREE.Group();
      wGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      wGroup.position.set(side * 0.08, 0.48, -0.14);

      for (let f = 0; f < 4; f++) {
        const feather = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.038 - f * 0.005, 0.26 - f * 0.035, 6, 8),
          f % 2 === 0 ? whitePlumeMat : skyWingMat
        );
        feather.position.set(side * (0.14 + f * 0.065), 0.12 - f * 0.055, -0.02);
        feather.rotation.z = -side * (0.50 + f * 0.16);
        wGroup.add(feather);
      }
      linGroup.add(wGroup);
    }

    // Cauda de Penas de Falcão
    const tailFan = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.18), skyWingMat);
    tailFan.position.set(0, 0.20, -0.20);
    tailFan.rotation.x = -0.35;
    linGroup.add(tailFan);

    // Redemoinho Ciclônico Orbitante
    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.46, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const windShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), whitePlumeMat);
      windShard.scale.set(1.5, 0.5, 0.5);
      windShard.position.set(Math.cos(a) * 0.36, 0.04, Math.sin(a) * 0.36);
      orbit.add(windShard);
    }
    linGroup.add(orbit);
  } else if (lin === 'lagomorfo') {
    // LAGOMORFO: Longas Orelhas de Coelho Erguidas + Cauda Pompom Felpuda + Ovos Dourados/Esmeralda da Fortuna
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

    // Longas Orelhas de Coelho no Topo da Cabeça
    for (const side of [-1, 1]) {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.085, 0.84, 0.0);
      earGroup.rotation.set(-0.1, 0, -side * 0.18);

      const outerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 6, 10), whiteFurMat);
      outerEar.scale.set(1.0, 1.0, 0.55);
      earGroup.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 6, 8), pinkEarMat);
      innerEar.scale.set(1.0, 1.0, 0.4);
      innerEar.position.z = 0.015;
      earGroup.add(innerEar);

      const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), springGreenMat);
      earTip.position.y = 0.12;
      earGroup.add(earTip);

      linGroup.add(earGroup);
    }

    // Cauda Pompom Redonda e Felpuda nas Costas
    const cottonTail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), whiteFurMat);
    cottonTail.position.set(0, 0.22, -0.18);
    linGroup.add(cottonTail);

    // Ovos da Fortuna Místicos Orbitantes
    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.46, 0);
    const eggMats = [goldMat, springGreenMat, pinkEarMat];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), eggMats[i]);
      egg.scale.set(0.85, 1.25, 0.85);
      egg.position.set(Math.cos(a) * 0.34, 0.04, Math.sin(a) * 0.34);
      orbit.add(egg);
    }
    linGroup.add(orbit);
  } else if (lin === 'kitsune') {
    // KITSUNE: Orelhas de Raposa + Leque Majestoso das Nove Caudas Místicas + Chamas Kitsunebi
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

    // Orelhas de Raposa com pontas douradas + Joia Solar na testa
    for (const side of [-1, 1]) {
      const foxEar = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.17, 5), foxPinkMat);
      foxEar.position.set(side * 0.12, 0.80, 0.01);
      foxEar.rotation.set(0.1, 0, -side * 0.26);
      linGroup.add(foxEar);

      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.07, 5), foxTipMat);
      earTip.position.set(side * 0.14, 0.86, 0.015);
      earTip.rotation.set(0.1, 0, -side * 0.26);
      linGroup.add(earTip);
    }

    const foreheadGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), foxTipMat);
    foreheadGem.position.set(0, 0.75, 0.13);
    linGroup.add(foreheadGem);

    // Leque das Nove Caudas (4 na esquerda em lineageWingL, 4 na direita em lineageWingR, + 1 central)
    for (const side of [-1, 1]) {
      const tailFanGroup = new THREE.Group();
      tailFanGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      tailFanGroup.position.set(side * 0.06, 0.30, -0.15);

      for (let t = 0; t < 4; t++) {
        const singleTail = new THREE.Group();
        const angleZ = -side * (0.28 + t * 0.28);
        singleTail.rotation.z = angleZ;
        singleTail.rotation.x = -0.35;

        const bodyMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 6, 8), foxPinkMat);
        bodyMesh.position.y = 0.12;
        singleTail.add(bodyMesh);

        const tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.10, 6), foxTipMat);
        tipMesh.position.y = 0.24;
        singleTail.add(tipMesh);

        tailFanGroup.add(singleTail);
      }
      linGroup.add(tailFanGroup);
    }

    // Nona Cauda Central Imperial
    const centerTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.22, 6, 8), foxTipMat);
    centerTail.position.set(0, 0.44, -0.20);
    centerTail.rotation.x = -0.3;
    linGroup.add(centerTail);

    // Fogos-Fátuos (Kitsunebi) Orbitantes
    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.52, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const wisp = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), i % 2 === 0 ? foxPinkMat : kitsunebiMat);
      wisp.position.set(Math.cos(a) * 0.35, 0.05, Math.sin(a) * 0.35);
      orbit.add(wisp);
    }
    linGroup.add(orbit);
  } else if (lin === 'espectro') {
    // ESPECTRO: Mortalha Etérea Translúcida + Coroa Fantasmagórica + Almas do Além Orbitantes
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

    // Halo/Coroa Espectral de Almas
    const ghostHalo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 24), spectralCyanMat);
    ghostHalo.name = 'lineageHalo';
    ghostHalo.rotation.x = Math.PI / 2;
    ghostHalo.position.set(0, 0.89, 0);
    linGroup.add(ghostHalo);

    // Mortalhas/Asas Fantasmagóricas Flutuantes nas Costas
    for (const side of [-1, 1]) {
      const shroudGroup = new THREE.Group();
      shroudGroup.name = side < 0 ? 'lineageWingL' : 'lineageWingR';
      shroudGroup.position.set(side * 0.08, 0.48, -0.14);

      for (let s = 0; s < 3; s++) {
        const wispTendril = new THREE.Mesh(
          new THREE.ConeGeometry(0.048 - s * 0.008, 0.28 - s * 0.03, 6),
          s === 1 ? spectralCyanMat : spectralVioletMat
        );
        wispTendril.position.set(side * (0.14 + s * 0.06), 0.08 - s * 0.07, -0.02);
        wispTendril.rotation.z = -side * (0.45 + s * 0.22);
        shroudGroup.add(wispTendril);
      }
      linGroup.add(shroudGroup);
    }

    // Orbes de Alma / Fogos-Fátuos do Véu Etéreo
    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.46, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const soulOrb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), i === 0 ? spectralCyanMat : spectralVioletMat);
      soulOrb.position.set(Math.cos(a) * 0.35, 0.05, Math.sin(a) * 0.35);
      orbit.add(soulOrb);
    }
    linGroup.add(orbit);
  } else if (lin === 'murideo') {
    // MURÍDEO: Grandes Orelhas Redondas de Rato + Incisivos + Longa Cauda Sinuosa + Orbes de Veneno Potente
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

    // Grandes Orelhas Redondas nas Laterais da Cabeça
    for (const side of [-1, 1]) {
      const earOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.022, 14), ratFurMat);
      earOuter.rotation.x = Math.PI / 2;
      earOuter.rotation.z = -side * 0.25;
      earOuter.position.set(side * 0.16, 0.76, 0.0);
      linGroup.add(earOuter);

      const earInner = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.026, 12), ratPinkMat);
      earInner.rotation.x = Math.PI / 2;
      earInner.rotation.z = -side * 0.25;
      earInner.position.set(side * 0.16, 0.76, 0.005);
      linGroup.add(earInner);

      // Dentes Incisivos de Roedor
      const incisor = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.018), toothMat);
      incisor.position.set(side * 0.018, 0.59, 0.155);
      linGroup.add(incisor);
    }

    // Frasco de Pestilência nas Costas
    const plagueVial = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 6, 10), toxicLimeMat);
    plagueVial.position.set(0, 0.42, -0.17);
    plagueVial.rotation.z = 0.35;
    linGroup.add(plagueVial);

    // Longa Cauda Sinuosa de Rato
    const ratTail = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.34, 8), ratPinkMat);
    ratTail.position.set(0, 0.18, -0.22);
    ratTail.rotation.x = -Math.PI * 0.42;
    ratTail.rotation.z = 0.25;
    linGroup.add(ratTail);

    // Gotas/Esferas de Veneno Potente Orbitantes
    const orbit = new THREE.Group();
    orbit.name = 'lineageOrbit';
    orbit.position.set(0, 0.46, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const poisonGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), toxicLimeMat);
      poisonGlobe.position.set(Math.cos(a) * 0.34, 0.04, Math.sin(a) * 0.34);
      orbit.add(poisonGlobe);
    }
    linGroup.add(orbit);
  }

  return linGroup;
}

// ============================================================================
// CHARACTER MESH BUILDER
// ============================================================================
function buildCharacterMesh(unit: Unit): THREE.Group {
  const char = new THREE.Group();
  char.name = 'miniatureChar';
  const isDancerUnit =
    unit.avatarKey === 'dancarina_tempo' ||
    unit.className === 'dancarina_tempo' ||
    unit.name === 'Dançarina do Tempo' ||
    unit.skills?.some((s) => s.id === 'estocada_dupla_alfa' || s.id === 'estocada_clone_eco');
  const key = isDancerUnit ? 'dancarina_tempo' : unit.avatarKey;

  // 1. Monstro normal dedicado dos Atos II a V (Fases 11 a 50)
  const normalMonsterBuilder = NORMAL_MONSTER_BUILDERS[key];
  if (normalMonsterBuilder) {
    normalMonsterBuilder(char);
    return char;
  }

  // 2. Classes de jogadores, monstros do Ato I e chefes
  switch (key) {
    case 'warrior':
      buildWarriorMini(char);
      break;
    case 'archer':
      buildArcherMini(char);
      break;
    case 'mage':
      buildMageMini(char);
      break;
    case 'cleric':
      buildClericMini(char);
      break;
    case 'assassin':
      buildAssassinMini(char);
      break;
    case 'arcane_knight':
      buildArcaneKnightMini(char);
      break;
    case 'necromancer':
      buildNecromancerMini(char);
      break;
    case 'druid':
    case 'engineer':
      buildDruidMini(char);
      break;
    case 'rune_mage':
      buildRuneMageMini(char);
      break;
    case 'berserker':
      buildBerserkerMini(char);
      break;
    case 'void_executioner':
      buildVoidExecutionerMini(char);
      break;
    case 'paladin':
      buildPaladinMini(char);
      break;
    case 'lancer':
      buildLancerMini(char);
      break;
    case 'bard':
      buildBardMini(char);
      break;
    case 'ice_mage':
      buildIceMageMini(char);
      break;
    case 'sniper':
      buildSniperMini(char);
      break;
    case 'electric_mage':
      buildElectricMageMini(char);
      break;
    case 'wind_mage':
      buildWindMageMini(char);
      break;
    case 'omnimage':
    case 'omnimago':
      buildOmnimageMini(char);
      break;
    case 'cartomante':
      buildCartomanteMini(char);
      break;
    case 'ceifador':
      buildCeifadorMini(char);
      break;
    case 'invocador':
      buildInvocadorMini(char);
      break;
    case 'alquimista':
      buildAlquimistaMini(char);
      break;
    case 'dancarina_tempo':
      buildDancarinaTempoMini(char);
      break;
    case 'xama':
      buildXamaMini(char);
      break;
    case 'artifice':
      buildArtificeMini(char);
      break;
    case 'cavaleiro':
      buildCavaleiroMini(char);
      break;
    case 'canhoneiro':
      buildCanhoneiroMini(char);
      break;
    case 'barril_polvora':
      buildBarrilPolvoraMini(char, 'standard');
      break;
    case 'barril_polvora_shrapnel':
      buildBarrilPolvoraMini(char, 'shrapnel');
      break;
    case 'barril_polvora_gravity':
      buildBarrilPolvoraMini(char, 'gravity');
      break;
    case 'shinobi_ruptura':
      buildShinobiRupturaMini(char);
      break;
    case 'glitch_pixel_wraith':
      buildGlitchMonsterMini(char, 'wraith');
      break;
    case 'glitch_firewall_sentinel':
      buildGlitchMonsterMini(char, 'sentinel');
      break;
    case 'glitch_corrupt_drone':
      buildGlitchMonsterMini(char, 'drone');
      break;
    case 'glitch_binary_assassin':
      buildGlitchMonsterMini(char, 'assassin');
      break;
    case 'glitch_error_weaver':
      buildGlitchMonsterMini(char, 'weaver');
      break;
    case 'glitch_static_golem':
      buildGlitchMonsterMini(char, 'golem');
      break;
    case 'glitch_kage_boss':
      buildGlitchKageBossMini(char);
      break;
    case 'glitch_architect_boss':
      buildGlitchArchitectBossMini(char);
      break;
    case 'glitch_dead_pixel':
      buildDeadPixelMini(char);
      break;
    case 'glitch_reboot_terminal':
      buildRebootTerminalMini(char);
      break;
    case 'orbe_era_abismo':
      buildMalakorEraOrbMini(char, 0xf97316, 0x9333ea);
      break;
    case 'orbe_era_sangue':
      buildMalakorEraOrbMini(char, 0xdc2626, 0x84cc16);
      break;
    case 'orbe_era_vazio':
      buildMalakorEraOrbMini(char, 0xa855f7, 0xfacc15);
      break;
    case 'orbe_era_caos':
      buildMalakorEraOrbMini(char, 0xef4444, 0xfde047);
      break;
    case 'totem_cura':
      buildTotemMini(char, 0x10b981);
      break;
    case 'totem_trovao':
      buildTotemMini(char, 0xfacc15);
      break;
    case 'totem_pedra':
      buildTotemMini(char, 0x78716c);
      break;
    case 'torreta_balista':
      buildTorretaMini(char, false);
      break;
    case 'bobina_tesla':
      buildTorretaMini(char, true);
      break;
    case 'drone_medico':
      buildDroneMini(char);
      break;

    case 'goblin':
      buildGoblinMini(char);
      break;
    case 'orc':
      buildOrcMini(char);
      break;
    case 'spider':
      buildSpiderMini(char);
      break;
    case 'dark_mage':
      buildDarkMageMini(char);
      break;
    case 'spectral_wolf':
      buildSpectralWolfMini(char);
      break;
    case 'basalt_golem':
      buildBasaltGolemMini(char);
      break;
    case 'thorn_witch':
      buildThornWitchMini(char);
      break;
    case 'fallen_knight':
      buildFallenKnightMini(char);
      break;
    case 'mimic':
      buildMimicMini(char);
      break;
    case 'volcanic_drake':
      buildVolcanicDrakeMini(char);
      break;
    case 'devourer_boss':
      buildDevourerBossMini(char);
      break;
    case 'astaroth_boss':
      buildAstarothBossMini(char);
      break;
    case 'spectral_harbinger_boss':
      buildSpectralHarbingerBossMini(char);
      break;
    case 'forge_titan_boss':
      buildForgeTitanBossMini(char);
      break;
    case 'rune_master_boss':
      buildRuneMasterBossMini(char);
      break;
    case 'valgar_butcher_boss':
      buildValgarButcherBossMini(char);
      break;
    case 'venom_chimera_boss':
      buildVenomChimeraBossMini(char);
      break;
    case 'quimera_leao':
      buildChimeraLionMini(char);
      break;
    case 'quimera_serpente':
      buildChimeraSnakeMini(char);
      break;
    case 'quimera_cabra':
      buildChimeraGoatMini(char);
      break;
    case 'void_leviathan_boss':
      buildVoidLeviathanBossMini(char);
      break;
    case 'eclipse_knight_boss':
      buildEclipseKnightBossMini(char, 'neutral');
      break;
    case 'eclipse_knight_dark':
      buildEclipseKnightBossMini(char, 'dark');
      break;
    case 'eclipse_knight_light':
      buildEclipseKnightBossMini(char, 'light');
      break;
    case 'cristal_luz':
      buildCrystalMini(char, 'light');
      break;
    case 'cristal_trevas':
      buildCrystalMini(char, 'dark');
      break;
    case 'malakor_final_boss':
      buildMalakorFinalBossMini(char);
      break;
    case 'training_dummy':
      buildTrainingDummyMini(char, 'standard');
      break;
    case 'training_dummy_armored':
      buildTrainingDummyMini(char, 'armored');
      break;
    case 'training_dummy_mystic':
      buildTrainingDummyMini(char, 'mystic');
      break;
    case 'skeleton':
      buildSkeletonMini(char);
      break;
    case 'astral_rabbit':
      buildAstralRabbitMini(char);
      break;
    case 'time_phantom_boss':
      buildTimePhantomBossMini(char);
      break;
    case 'cosmic_time_worm_boss':
      buildCosmicTimeWormBossMini(char);
      break;
    case 'clockwork_guardian':
      buildClockworkGuardianMini(char);
      break;
    case 'time_weaver':
      buildTimeWeaverMini(char);
      break;
    case 'gear_automaton':
      buildGearAutomatonMini(char);
      break;
    case 'temporal_hound':
      buildTemporalHoundMini(char);
      break;
    case 'cronos_cultist':
      buildCronosCultistMini(char);
      break;
    case 'chronos_drake':
      buildChronosDrakeMini(char);
      break;
    default:
      buildFallbackMini(char, unit);
      break;
  }

  return char;
}

// -------------------------------------------------------------
// 1. WARRIOR (Full Plate Armor, Domed Greathelm, Sword & Shield)
// -------------------------------------------------------------
function buildWarriorMini(group: THREE.Group) {
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.6, roughness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

  // Legs & Boots
  const legGeo = new THREE.CapsuleGeometry(0.065, 0.18, 6, 8);
  const legL = new THREE.Mesh(legGeo, armorMat);
  legL.position.set(-0.11, 0.16, 0);
  const legR = new THREE.Mesh(legGeo, armorMat);
  legR.position.set(0.11, 0.16, 0);
  legL.castShadow = true;
  legR.castShadow = true;
  group.add(legL, legR);

  // Boots
  const bootGeo = new THREE.BoxGeometry(0.09, 0.08, 0.14);
  const bootL = new THREE.Mesh(bootGeo, leatherMat);
  bootL.position.set(-0.11, 0.09, 0.02);
  const bootR = new THREE.Mesh(bootGeo, leatherMat);
  bootR.position.set(0.11, 0.09, 0.02);
  group.add(bootL, bootR);

  // Tapered Breastplate Torso
  const torsoGeo = new THREE.CylinderGeometry(0.19, 0.14, 0.32, 12);
  const torso = new THREE.Mesh(torsoGeo, blueMat);
  torso.position.y = 0.38;
  torso.castShadow = true;
  group.add(torso);

  // Gold Chest Crest
  const crestGeo = new THREE.BoxGeometry(0.1, 0.18, 0.04);
  const crest = new THREE.Mesh(crestGeo, goldMat);
  crest.position.set(0, 0.4, 0.14);
  group.add(crest);

  // Belt
  const beltGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.04, 12);
  const belt = new THREE.Mesh(beltGeo, leatherMat);
  belt.position.y = 0.24;
  group.add(belt);

  // Rounded Domed Greathelm
  const helmGeo = new THREE.SphereGeometry(0.14, 12, 12);
  helmGeo.scale(1, 1.15, 1);
  const helm = new THREE.Mesh(helmGeo, armorMat);
  helm.position.y = 0.66;
  helm.castShadow = true;
  group.add(helm);

  // Glowing Cyan Visor Slit
  const visorGeo = new THREE.BoxGeometry(0.16, 0.035, 0.04);
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
  });
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 0.65, 0.13);
  group.add(visor);

  // Helmet Top Fin
  const finGeo = new THREE.BoxGeometry(0.03, 0.1, 0.18);
  const fin = new THREE.Mesh(finGeo, blueMat);
  fin.position.set(0, 0.78, -0.02);
  group.add(fin);

  // Rounded Spherical Pauldrons (Shoulders)
  const pauldronGeo = new THREE.SphereGeometry(0.095, 8, 8);
  const pL = new THREE.Mesh(pauldronGeo, armorMat);
  pL.position.set(-0.24, 0.48, 0);
  const pR = new THREE.Mesh(pauldronGeo, armorMat);
  pR.position.set(0.24, 0.48, 0);
  group.add(pL, pR);

  // Curved Kite Shield (Left Arm)
  const shieldGeo = new THREE.CylinderGeometry(0.18, 0.1, 0.44, 8, 1, false, 0, Math.PI);
  shieldGeo.rotateY(Math.PI / 2);
  const shield = new THREE.Mesh(shieldGeo, blueMat);
  shield.position.set(-0.26, 0.38, 0.1);
  shield.castShadow = true;
  group.add(shield);

  // Shield Golden Boss & Rim
  const shieldBoss = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), goldMat);
  shieldBoss.position.set(-0.26, 0.38, 0.2);
  group.add(shieldBoss);

  // Steel Longsword (Right Arm)
  const swordBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.58, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.1 })
  );
  swordBlade.position.set(0.26, 0.44, 0.08);
  swordBlade.castShadow = true;
  group.add(swordBlade);

  // Sword Crossguard & Pommel
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.22), goldMat);
  guard.position.set(0.26, 0.22, 0.08);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), goldMat);
  pommel.position.set(0.26, 0.12, 0.08);
  group.add(guard, pommel);
}

// -------------------------------------------------------------
// 2. ARCHER (Green Hood, Leather Tunic, Recurve Bow & Quiver)
// -------------------------------------------------------------
function buildArcherMini(group: THREE.Group) {
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.75 });
  const darkGreen = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.7 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 });

  // Legs & Leather Boots
  const legGeo = new THREE.CapsuleGeometry(0.055, 0.18, 6, 8);
  const legL = new THREE.Mesh(legGeo, leatherMat);
  legL.position.set(-0.09, 0.16, 0);
  const legR = new THREE.Mesh(legGeo, leatherMat);
  legR.position.set(0.09, 0.16, 0);
  group.add(legL, legR);

  // Tunic Torso
  const torsoGeo = new THREE.CylinderGeometry(0.16, 0.13, 0.3, 10);
  const torso = new THREE.Mesh(torsoGeo, greenMat);
  torso.position.y = 0.36;
  torso.castShadow = true;
  group.add(torso);

  // Leather Chest Vest
  const vestGeo = new THREE.CylinderGeometry(0.17, 0.14, 0.18, 10);
  const vest = new THREE.Mesh(vestGeo, leatherMat);
  vest.position.y = 0.38;
  group.add(vest);

  // Head with Face
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
  face.position.set(0, 0.62, 0.03);
  group.add(face);

  // Green Archer Hood (Pointed Peak)
  const hoodCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 8), darkGreen);
  hoodCone.position.set(0, 0.74, -0.04);
  hoodCone.rotation.x = -Math.PI / 14;
  hoodCone.castShadow = true;
  group.add(hoodCone);

  // Quiver on Back with Arrows
  const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 8), leatherMat);
  quiver.position.set(0.08, 0.44, -0.15);
  quiver.rotation.z = Math.PI / 8;
  group.add(quiver);

  // Golden arrow fletchings
  const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), new THREE.MeshStandardMaterial({ color: 0xfef08a }));
  fletch.position.set(0.13, 0.62, -0.15);
  group.add(fletch);

  // Recurve Longbow (Left Hand)
  const bowGeo = new THREE.TorusGeometry(0.26, 0.022, 6, 16, Math.PI * 0.95);
  const bow = new THREE.Mesh(bowGeo, woodMat);
  bow.position.set(-0.24, 0.4, 0.08);
  bow.rotation.z = Math.PI / 4;
  bow.castShadow = true;
  group.add(bow);

  // Drawn Bowstring
  const stringGeo = new THREE.CylinderGeometry(0.005, 0.005, 0.48);
  const stringMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const bString = new THREE.Mesh(stringGeo, stringMat);
  bString.position.set(-0.24, 0.4, 0.08);
  group.add(bString);
}

// -------------------------------------------------------------
// 3. MAGO DE FOGO (Pointed Fiery Hat, Crimson Robe, Fire Staff & Blazing Orb)
// -------------------------------------------------------------
function buildMageMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.5 });
  const darkRobe = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8 });
  const beardMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });

  // Flowing Cone Robe Base
  const robeGeo = new THREE.ConeGeometry(0.26, 0.58, 12);
  const robe = new THREE.Mesh(robeGeo, robeMat);
  robe.position.y = 0.32;
  robe.castShadow = true;
  group.add(robe);

  // Gold Trim Bottom Hem
  const hemGeo = new THREE.TorusGeometry(0.24, 0.02, 6, 16);
  hemGeo.rotateX(Math.PI / 2);
  const hem = new THREE.Mesh(hemGeo, goldMat);
  hem.position.y = 0.06;
  group.add(hem);

  // Head & White Beard
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfed7aa }));
  head.position.y = 0.58;
  group.add(head);

  const beardGeo = new THREE.ConeGeometry(0.1, 0.22, 6);
  beardGeo.rotateX(Math.PI);
  const beard = new THREE.Mesh(beardGeo, beardMat);
  beard.position.set(0, 0.48, 0.08);
  group.add(beard);

  // Pointed Wizard Hat (Wide Brim + Tilted Cone)
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.025, 16), darkRobe);
  hatBrim.position.y = 0.68;
  group.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 10), darkRobe);
  hatCone.position.set(0.02, 0.86, -0.04);
  hatCone.rotation.x = -Math.PI / 12;
  hatCone.rotation.z = Math.PI / 16;
  hatCone.castShadow = true;
  group.add(hatCone);

  // Gold Buckle on Hat
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), goldMat);
  buckle.position.set(0, 0.7, 0.16);
  group.add(buckle);

  // Gnarled Wooden Staff (Right Hand)
  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.028, 0.9, 8),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
  );
  staff.position.set(0.26, 0.48, 0.08);
  staff.castShadow = true;
  group.add(staff);

  // Floating Glowing Blazing Fire Crystal Orb
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 12, 12),
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xef4444,
      emissiveIntensity: 1.5,
      roughness: 0.1,
    })
  );
  orb.position.set(0.26, 0.96, 0.08);
  orb.name = 'spinningOrb';
  group.add(orb);
}

// -------------------------------------------------------------
// 4. CLERIC (Radiant Robes, Angel Wings, Golden Halo & Scepter)
// -------------------------------------------------------------
function buildClericMini(group: THREE.Group) {
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 });

  // White Robe Torso
  const robeGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.54, 12);
  const robe = new THREE.Mesh(robeGeo, whiteMat);
  robe.position.y = 0.32;
  robe.castShadow = true;
  group.add(robe);

  // Golden Mantle / Stole
  const stoleGeo = new THREE.BoxGeometry(0.14, 0.4, 0.26);
  const stole = new THREE.Mesh(stoleGeo, goldMat);
  stole.position.set(0, 0.36, 0);
  group.add(stole);

  // Angelic Feathered Wings spread behind back
  const wingGeo = new THREE.ConeGeometry(0.12, 0.48, 4);
  const wL = new THREE.Mesh(wingGeo, whiteMat);
  wL.position.set(-0.24, 0.48, -0.1);
  wL.rotation.z = Math.PI / 3;
  wL.rotation.y = -Math.PI / 8;
  const wR = new THREE.Mesh(wingGeo, whiteMat);
  wR.position.set(0.24, 0.48, -0.1);
  wR.rotation.z = -Math.PI / 3;
  wR.rotation.y = Math.PI / 8;
  group.add(wL, wR);

  // Head with Serene Golden Circlet
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfed7aa }));
  head.position.y = 0.62;
  group.add(head);

  // Floating Radiant Golden Halo
  const haloGeo = new THREE.TorusGeometry(0.16, 0.022, 8, 20);
  haloGeo.rotateX(Math.PI / 2);
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.1,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.set(0, 0.82, 0);
  group.add(halo);

  // Golden Divine Scepter (Right Hand)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), goldMat);
  shaft.position.set(0.25, 0.42, 0.06);
  group.add(shaft);

  // Starburst Scepter Head
  const headGeo = new THREE.DodecahedronGeometry(0.07, 0);
  const starHead = new THREE.Mesh(headGeo, haloMat);
  starHead.position.set(0.25, 0.74, 0.06);
  group.add(starHead);
}

// -------------------------------------------------------------
// 5. GOBLIN (Rounded Green Head, Big Floppy Ears, Dagger)
// -------------------------------------------------------------
function buildGoblinMini(group: THREE.Group) {
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.7 });
  const darkGreen = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });

  // Little Scrawny Legs
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 4, 6), greenMat);
  legL.position.set(-0.08, 0.12, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.12, 4, 6), greenMat);
  legR.position.set(0.08, 0.12, 0);
  group.add(legL, legR);

  // Goblin Torso with Leather Loincloth
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), darkGreen);
  torso.scale.set(0.9, 1.1, 0.9);
  torso.position.y = 0.28;
  group.add(torso);

  const loincloth = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.1, 8), leatherMat);
  loincloth.position.y = 0.2;
  group.add(loincloth);

  // Rounded Bulbous Goblin Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), greenMat);
  head.position.set(0, 0.46, 0.03);
  head.castShadow = true;
  group.add(head);

  // Large Pointed Floppy Ears (Left & Right)
  const earGeo = new THREE.ConeGeometry(0.06, 0.24, 4);
  const earL = new THREE.Mesh(earGeo, greenMat);
  earL.position.set(-0.2, 0.48, 0);
  earL.rotation.z = Math.PI / 2.3;
  const earR = new THREE.Mesh(earGeo, greenMat);
  earR.position.set(0.2, 0.48, 0);
  earR.rotation.z = -Math.PI / 2.3;
  group.add(earL, earR);

  // Beady Glowing Yellow Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.9 });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 4, 4), eyeMat);
  eL.position.set(-0.06, 0.47, 0.16);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 4, 4), eyeMat);
  eR.position.set(0.06, 0.47, 0.16);
  group.add(eL, eR);

  // Wicked Serrated Dagger (Right Hand)
  const daggerBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.28, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.3 })
  );
  daggerBlade.position.set(0.22, 0.32, 0.1);
  daggerBlade.rotation.x = Math.PI / 6;
  group.add(daggerBlade);
}

// -------------------------------------------------------------
// 6. ORC (Muscular Torso, Tusks, Spiked Iron Shoulders & Club)
// -------------------------------------------------------------
function buildOrcMini(group: THREE.Group) {
  const orcMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.7, roughness: 0.4 });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 });

  // Heavy Legs
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 6, 8), orcMat);
  legL.position.set(-0.14, 0.18, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 6, 8), orcMat);
  legR.position.set(0.14, 0.18, 0);
  group.add(legL, legR);

  // Broad Muscular Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.36, 10), orcMat);
  torso.position.y = 0.42;
  torso.castShadow = true;
  group.add(torso);

  // Spiked Iron Pauldron (Left Shoulder)
  const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), ironMat);
  pauldron.position.set(-0.28, 0.52, 0);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), ironMat);
  spike.position.set(-0.34, 0.62, 0);
  spike.rotation.z = Math.PI / 5;
  group.add(pauldron, spike);

  // Orc Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), orcMat);
  head.position.set(0, 0.68, 0.04);
  group.add(head);

  // Ivory Tusks (Curving Upward from Jaw)
  const tL = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 4), tuskMat);
  tL.position.set(-0.07, 0.62, 0.17);
  tL.rotation.x = -Math.PI / 4;
  const tR = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 4), tuskMat);
  tR.position.set(0.07, 0.62, 0.17);
  tR.rotation.x = -Math.PI / 4;
  group.add(tL, tR);

  // Glowing Red Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.0 });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), eyeMat);
  eL.position.set(-0.06, 0.7, 0.17);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), eyeMat);
  eR.position.set(0.06, 0.7, 0.17);
  group.add(eL, eR);

  // Heavy Spiked War Club (Right Hand)
  const clubShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.035, 0.62, 8), ironMat);
  clubShaft.position.set(0.3, 0.48, 0.1);
  clubShaft.rotation.z = Math.PI / 12;
  clubShaft.castShadow = true;
  group.add(clubShaft);
}

// -------------------------------------------------------------
// 7. ASSASSIN (Dark Cowl, Red Slit Eyes, Dual Daggers)
// -------------------------------------------------------------
function buildAssassinMini(group: THREE.Group) {
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const hoodMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.6 });

  // Sleek Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.34, 8), darkMat);
  torso.position.y = 0.36;
  group.add(torso);

  // Assassin Cowl / Hood
  const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), hoodMat);
  cowl.position.y = 0.62;
  group.add(cowl);

  // Glowing Crimson Eye Slits in darkness
  const eyes = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.028, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.2 })
  );
  eyes.position.set(0, 0.62, 0.12);
  group.add(eyes);

  // Dual Crimson Daggers (Reverse Grip)
  const dMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.9, roughness: 0.2 });
  const dGeo = new THREE.BoxGeometry(0.03, 0.32, 0.06);
  const d1 = new THREE.Mesh(dGeo, dMat);
  d1.position.set(-0.22, 0.36, 0.08);
  d1.rotation.x = Math.PI / 4;
  const d2 = new THREE.Mesh(dGeo, dMat);
  d2.position.set(0.22, 0.36, 0.08);
  d2.rotation.x = -Math.PI / 4;
  group.add(d1, d2);
}

// -------------------------------------------------------------
// 8. ARCANE KNIGHT (Cyan Crystal Plate Armor & Claymore)
// -------------------------------------------------------------
function buildArcaneKnightMini(group: THREE.Group) {
  const plateMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, metalness: 0.85, roughness: 0.2 });
  const crystalMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.9 });

  // Armor Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 10), plateMat);
  torso.position.y = 0.38;
  group.add(torso);

  // Greathelm with Crystal Crest
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), plateMat);
  helm.position.y = 0.66;
  group.add(helm);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), crystalMat);
  crest.position.set(0, 0.82, 0);
  group.add(crest);

  // Runic Claymore
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.72, 0.12), crystalMat);
  blade.position.set(0.26, 0.48, 0.08);
  blade.castShadow = true;
  group.add(blade);
}

// -------------------------------------------------------------
// 9. NECROMANCER (Skull Mask, Shroud & Death Scythe)
// -------------------------------------------------------------
function buildNecromancerMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.7 });
  const skullMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 });

  // Tattered Shroud
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.54, 8), robeMat);
  robe.position.y = 0.32;
  group.add(robe);

  // Bone Skull Head
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), skullMat);
  skull.position.set(0, 0.62, 0.03);
  group.add(skull);

  // Soul Flame Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 4, 4), eyeMat);
  eL.position.set(-0.04, 0.63, 0.13);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.024, 4, 4), eyeMat);
  eR.position.set(0.04, 0.63, 0.13);
  group.add(eL, eR);

  // Death Scythe
  const scytheHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6),
    new THREE.MeshStandardMaterial({ color: 0x18181b })
  );
  scytheHandle.position.set(0.24, 0.46, 0.06);
  scytheHandle.rotation.z = Math.PI / 12;
  group.add(scytheHandle);

  // Curved Green Blade
  const scytheBlade = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.028, 6, 12, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.8 })
  );
  scytheBlade.position.set(0.26, 0.88, 0.06);
  scytheBlade.rotation.y = Math.PI / 2;
  group.add(scytheBlade);
}

// -------------------------------------------------------------
// 10. DRUID (Emerald Nature Robes, Horns/Floral Antlers & Wooden Staff)
// -------------------------------------------------------------
function buildDruidMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.6 });
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 });

  // Robe
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 8), robeMat);
  robe.position.y = 0.32;
  group.add(robe);

  // Torso / Mantle
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.22, 8), barkMat);
  mantle.position.y = 0.44;
  group.add(mantle);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfde047 }));
  head.position.y = 0.62;
  group.add(head);

  // Nature Horns / Antlers
  const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 6), barkMat);
  horn1.position.set(-0.08, 0.73, 0);
  horn1.rotateZ(0.4);
  const horn2 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 6), barkMat);
  horn2.position.set(0.08, 0.73, 0);
  horn2.rotateZ(-0.4);
  group.add(horn1, horn2);

  // Wooden Staff with glowing nature crystal
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.75, 8), barkMat);
  staff.position.set(0.22, 0.4, 0.08);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), leafMat);
  crystal.position.set(0.22, 0.76, 0.08);
  group.add(staff, crystal);
}

// -------------------------------------------------------------
// 11. RUNE MAGE (Grimoire, Glyphic Crown)
// -------------------------------------------------------------
function buildRuneMageMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 });

  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 8), robeMat);
  robe.position.y = 0.32;
  group.add(robe);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x1d4ed8, emissiveIntensity: 0.4 }));
  head.position.y = 0.62;
  group.add(head);

  // Floating Grimoire Book
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), new THREE.MeshStandardMaterial({ color: 0x854d0e }));
  book.position.set(-0.25, 0.44, 0.1);
  book.name = 'spinningOrb';
  group.add(book);
}

// -------------------------------------------------------------
// 12. BERSERKER (Horned Helm, War Paint & Double Greataxe)
// -------------------------------------------------------------
function buildBerserkerMini(group: THREE.Group) {
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.7 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 8), skinMat);
  torso.position.y = 0.38;
  group.add(torso);

  // Horned Helm
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), ironMat);
  helm.position.y = 0.66;
  group.add(helm);

  const hornGeo = new THREE.ConeGeometry(0.05, 0.22, 4);
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef08a });
  const hL = new THREE.Mesh(hornGeo, hornMat);
  hL.position.set(-0.14, 0.76, 0);
  hL.rotation.z = Math.PI / 3.5;
  const hR = new THREE.Mesh(hornGeo, hornMat);
  hR.position.set(0.14, 0.76, 0);
  hR.rotation.z = -Math.PI / 3.5;
  group.add(hL, hR);

  // Greataxe
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
  shaft.position.set(0.28, 0.48, 0.1);
  group.add(shaft);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.26), ironMat);
  blade.position.set(0.28, 0.76, 0.18);
  group.add(blade);
}

// -------------------------------------------------------------
// 11. SAMURAI DO VAZIO (Void Samurai with Glowing Katana & Jingasa)
// -------------------------------------------------------------
function buildVoidExecutionerMini(group: THREE.Group) {
  const voidDarkMat = new THREE.MeshStandardMaterial({ color: 0x181024, roughness: 0.7 });
  const voidPurpleMat = new THREE.MeshStandardMaterial({ color: 0x5a189a, roughness: 0.5 });
  const voidGlowMat = new THREE.MeshStandardMaterial({
    color: 0xe9d5ff,
    emissive: 0xa855f7,
    emissiveIntensity: 1.1,
    metalness: 0.9,
    roughness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5d0c5, roughness: 0.5 });

  // Legs in dark Hakama
  const legGeo = new THREE.BoxGeometry(0.08, 0.22, 0.1);
  const legL = new THREE.Mesh(legGeo, voidDarkMat);
  legL.position.set(-0.08, 0.11, 0);
  const legR = new THREE.Mesh(legGeo, voidDarkMat);
  legR.position.set(0.08, 0.11, 0);
  group.add(legL, legR);

  // Samurai Armored Torso (Do)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.32, 8), voidPurpleMat);
  torso.position.y = 0.34;
  torso.castShadow = true;
  group.add(torso);

  // Golden Chest Crest
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), goldMat);
  crest.position.set(0, 0.36, 0.14);
  group.add(crest);

  // Samurai Shoulder Guards (Sode)
  const sodeGeo = new THREE.BoxGeometry(0.06, 0.14, 0.14);
  const sodeL = new THREE.Mesh(sodeGeo, voidPurpleMat);
  sodeL.position.set(-0.21, 0.44, 0);
  sodeL.rotation.z = Math.PI / 10;
  const sodeR = new THREE.Mesh(sodeGeo, voidPurpleMat);
  sodeR.position.set(0.21, 0.44, 0);
  sodeR.rotation.z = -Math.PI / 10;
  group.add(sodeL, sodeR);

  // Head with pale face
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
  head.position.set(0, 0.58, 0.02);
  group.add(head);

  // Glowing Purple Void Eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xc084fc });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 4, 4), eyeMat);
  eyeL.position.set(-0.04, 0.59, 0.11);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.018, 4, 4), eyeMat);
  eyeR.position.set(0.04, 0.59, 0.11);
  group.add(eyeL, eyeR);

  // Conical Straw Hat / Jingasa (Charcoal with Gold Edge)
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.12, 12), voidDarkMat);
  hat.position.set(0, 0.68, 0);
  hat.castShadow = true;
  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.012, 4, 12), goldMat);
  hatTrim.position.set(0, 0.62, 0);
  hatTrim.rotation.x = Math.PI / 2;
  group.add(hat, hatTrim);

  // Katana in Right Hand (Slender, curved and glowing with purple void energy)
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), voidDarkMat);
  hilt.position.set(0.24, 0.32, 0.08);
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.015, 8), goldMat);
  tsuba.position.set(0.24, 0.41, 0.08);

  const katanaBlade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.58, 0.045), voidGlowMat);
  katanaBlade.position.set(0.24, 0.7, 0.09);
  katanaBlade.castShadow = true;
  group.add(hilt, tsuba, katanaBlade);

  // Sheath (Saya) slung at the left hip
  const saya = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.46, 0.05), voidDarkMat);
  saya.position.set(-0.16, 0.28, -0.04);
  saya.rotation.z = Math.PI / 6;
  group.add(saya);

  // Floating Void Sparkle
  const voidLight = new THREE.PointLight(0xa855f7, 0.7, 1.5);
  voidLight.position.set(0, 0.5, -0.15);
  group.add(voidLight);
}

// -------------------------------------------------------------
// PALADIN (Golden-White Plate Armor, Sun Greathelm, Tower Shield & Radiant Warhammer)
// -------------------------------------------------------------
function buildPaladinMini(group: THREE.Group) {
  const goldPlateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.5, roughness: 0.3 });
  const radiantMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.9 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });

  // Armored Greaves (Legs)
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 6, 8), goldPlateMat);
  legL.position.set(-0.11, 0.14, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.16, 6, 8), goldPlateMat);
  legR.position.set(0.11, 0.14, 0);
  group.add(legL, legR);

  // Heavy Cuirass (Torso)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.36, 10), goldPlateMat);
  torso.position.y = 0.36;
  torso.castShadow = true;
  group.add(torso);

  // White Cape on back
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.03), new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.6 }));
  cape.position.set(0, 0.34, -0.13);
  cape.rotation.x = Math.PI / 16;
  group.add(cape);

  // Radiant Chest Sun Emblem
  const sunEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.02, 8), radiantMat);
  sunEmblem.rotateX(Math.PI / 2);
  sunEmblem.position.set(0, 0.4, 0.15);
  group.add(sunEmblem);

  // Domed Greathelm
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), goldPlateMat);
  helm.position.y = 0.64;
  group.add(helm);

  // Visor Slit
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), radiantMat);
  visor.position.set(0, 0.64, 0.12);
  group.add(visor);

  // Golden Sun Halo atop helm
  const haloGeo = new THREE.TorusGeometry(0.12, 0.016, 6, 16);
  const halo = new THREE.Mesh(haloGeo, radiantMat);
  halo.position.set(0, 0.8, -0.02);
  halo.rotation.x = Math.PI / 5;
  group.add(halo);

  // Pauldrons (Left & Right)
  const pL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), whiteTrimMat);
  pL.position.set(-0.24, 0.46, 0);
  const pR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), whiteTrimMat);
  pR.position.set(0.24, 0.46, 0);
  group.add(pL, pR);

  // Towering Kite Shield (Left Arm)
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.26), goldPlateMat);
  shield.position.set(-0.26, 0.38, 0.1);
  const shieldCross = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.08), radiantMat);
  shieldCross.position.set(-0.27, 0.38, 0.1);
  group.add(shield, shieldCross);

  // Righteous Warhammer (Right Hand)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), steelMat);
  shaft.position.set(0.26, 0.42, 0.08);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.18), goldPlateMat);
  head.position.set(0.26, 0.68, 0.08);
  group.add(shaft, head);
}

// -------------------------------------------------------------
// LANCER (Dragoon Plate, Horned Plume Helm & Long Penetrating Lance)
// -------------------------------------------------------------
function buildLancerMini(group: THREE.Group) {
  const dragoonMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.85, roughness: 0.25 });
  const cyanGlowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.15 });

  // Sleek Legs
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), dragoonMat);
  legL.position.set(-0.09, 0.15, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), dragoonMat);
  legR.position.set(0.09, 0.15, 0);
  group.add(legL, legR);

  // Dragoon Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.34, 8), dragoonMat);
  torso.position.y = 0.36;
  torso.castShadow = true;
  group.add(torso);

  // Winged Helmet
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), dragoonMat);
  helm.position.y = 0.62;
  group.add(helm);

  // Dragoon Dorsal Plume / Crest
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 4), cyanGlowMat);
  crest.position.set(0, 0.78, -0.04);
  crest.rotation.x = -Math.PI / 8;
  group.add(crest);

  // Dragoon Visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.04), cyanGlowMat);
  visor.position.set(0, 0.62, 0.11);
  group.add(visor);

  // Sharp Pauldrons
  const pL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), dragoonMat);
  pL.position.set(-0.22, 0.48, 0);
  pL.rotation.z = Math.PI / 4;
  const pR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 4), dragoonMat);
  pR.position.set(0.22, 0.48, 0);
  pR.rotation.z = -Math.PI / 4;
  group.add(pL, pR);

  // Long Dragoon Lance (Right Hand, reaching forward)
  const lanceShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.25, 8), steelMat);
  lanceShaft.position.set(0.26, 0.45, 0.2);
  lanceShaft.rotation.x = Math.PI / 6;
  lanceShaft.castShadow = true;

  // Lance Cone Guard & Tip
  const lanceGuard = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), dragoonMat);
  lanceGuard.position.set(0.26, 0.35, 0.06);
  lanceGuard.rotation.x = -Math.PI + Math.PI / 6;

  const spearTip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.32, 4), cyanGlowMat);
  spearTip.position.set(0.26, 0.98, 0.55);
  spearTip.rotation.x = Math.PI / 6;

  group.add(lanceShaft, lanceGuard, spearTip);
}

// -------------------------------------------------------------
// BARD (Magenta Flamboyant Doublet, Feathered Cap & Acoustic Lute)
// -------------------------------------------------------------
function buildBardMini(group: THREE.Group) {
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.5 });
  const darkMagenta = new THREE.MeshStandardMaterial({ color: 0x831843, roughness: 0.6 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.4 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa });

  // Legs in dark magenta tights
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), darkMagenta);
  legL.position.set(-0.08, 0.15, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), darkMagenta);
  legR.position.set(0.08, 0.15, 0);
  group.add(legL, legR);

  // Doublet / Tunic
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.32, 8), tunicMat);
  torso.position.y = 0.35;
  group.add(torso);

  // Capelet over shoulder
  const capelet = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.04), darkMagenta);
  capelet.position.set(-0.04, 0.36, -0.12);
  capelet.rotation.y = Math.PI / 12;
  group.add(capelet);

  // Head with charming face
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
  head.position.set(0, 0.58, 0.02);
  group.add(head);

  // Feathered Beret Cap
  const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.06, 10), tunicMat);
  beret.position.set(0.02, 0.68, 0);
  beret.rotation.z = -Math.PI / 10;
  group.add(beret);

  // Long Golden Peacock Feather
  const feather = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 4), goldMat);
  feather.position.set(-0.12, 0.76, 0.04);
  feather.rotation.z = Math.PI / 4;
  group.add(feather);

  // Classical Lute (Held across the chest)
  const luteBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), woodMat);
  luteBody.scale.set(1, 1.25, 0.65);
  luteBody.position.set(0.08, 0.38, 0.14);
  luteBody.rotation.z = -Math.PI / 5;

  const luteNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 6), woodMat);
  luteNeck.position.set(-0.08, 0.48, 0.16);
  luteNeck.rotation.z = -Math.PI / 3;

  const soundHole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8), goldMat);
  soundHole.rotateX(Math.PI / 2);
  soundHole.position.set(0.08, 0.38, 0.2);

  group.add(luteBody, luteNeck, soundHole);
}

// -------------------------------------------------------------
// ICE MAGE (Glacial Robe, Frosted Cowl, Icicles & Diamond Ice Crystal)
// -------------------------------------------------------------
function buildIceMageMini(group: THREE.Group) {
  const frostRobeMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.4 });
  const darkIceMat = new THREE.MeshStandardMaterial({ color: 0x164e63, roughness: 0.35 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.2,
    roughness: 0.1,
    metalness: 0.8,
  });
  const iceStaffMat = new THREE.MeshStandardMaterial({ color: 0x0e7490, metalness: 0.7, roughness: 0.2 });

  // Flowing Frost Robe
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.58, 12), frostRobeMat);
  robe.position.y = 0.32;
  robe.castShadow = true;
  group.add(robe);

  // Cyan Hem
  const hemGeo = new THREE.TorusGeometry(0.24, 0.02, 6, 16);
  hemGeo.rotateX(Math.PI / 2);
  const hem = new THREE.Mesh(hemGeo, crystalMat);
  hem.position.y = 0.06;
  group.add(hem);

  // Head in Frosted Cowl
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xcffafe }));
  head.position.y = 0.58;
  group.add(head);

  // Glacial Cowl / Hood
  const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 8), darkIceMat);
  cowl.position.set(0, 0.72, -0.04);
  cowl.rotation.x = -Math.PI / 12;
  group.add(cowl);

  // Icicle Spikes on Shoulders
  const spikeL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 4), crystalMat);
  spikeL.position.set(-0.22, 0.5, 0);
  spikeL.rotation.z = Math.PI / 4;
  const spikeR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 4), crystalMat);
  spikeR.position.set(0.22, 0.5, 0);
  spikeR.rotation.z = -Math.PI / 4;
  group.add(spikeL, spikeR);

  // Glacial Ice Staff (Right Hand)
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.9, 8), iceStaffMat);
  staff.position.set(0.26, 0.48, 0.08);
  staff.castShadow = true;
  group.add(staff);

  // Floating Spinning Diamond Ice Crystal
  const iceOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), crystalMat);
  iceOrb.position.set(0.26, 0.98, 0.08);
  iceOrb.name = 'spinningOrb';
  group.add(iceOrb);
}

// -------------------------------------------------------------
// 12B. SNIPER (Franco-Atirador de Elite)
// -------------------------------------------------------------
function buildSniperMini(group: THREE.Group) {
  const camoMat = new THREE.MeshStandardMaterial({ color: 0x1e3a29, roughness: 0.8 }); // Camo green
  const darkCamoMat = new THREE.MeshStandardMaterial({ color: 0x14281d, roughness: 0.9 });
  const tacticalArmor = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.5, metalness: 0.4 });
  const rifleMetal = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.2, metalness: 0.85 });
  const scopeLens = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.8 });

  // Legs in tactical combat gear
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.26, 6), tacticalArmor);
  legL.position.set(-0.09, 0.13, 0);
  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.26, 6), tacticalArmor);
  legR.position.set(0.09, 0.13, 0);
  group.add(legL, legR);

  // Torso with tactical vest & ghillie harness
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.18), tacticalArmor);
  torso.position.y = 0.38;
  torso.castShadow = true;
  group.add(torso);

  // Ghillie / Camo Cloak behind
  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 8), camoMat);
  cloak.position.set(0, 0.35, -0.07);
  cloak.scale.set(1.1, 1, 0.5);
  group.add(cloak);

  // Head in Camo Hood
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), darkCamoMat);
  head.position.set(0, 0.62, 0);
  group.add(head);

  // Camo Hood Peak
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.28, 8), camoMat);
  hood.position.set(0, 0.72, -0.03);
  hood.rotation.x = -Math.PI / 10;
  group.add(hood);

  // Glowing Green Tactical Night-Vision / Eye Scope
  const eyeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 6), scopeLens);
  eyeLens.rotation.x = Math.PI / 2;
  eyeLens.position.set(0.04, 0.62, 0.12);
  group.add(eyeLens);

  // Long Heavy Anti-Material Sniper Rifle (Held in Two Hands)
  const rifleBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.44), rifleMetal);
  rifleBody.position.set(0.16, 0.42, 0.16);
  group.add(rifleBody);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.65, 8), rifleMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0.16, 0.44, 0.52);
  group.add(barrel);

  // Muzzle Break / Silencer
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.1, 8), tacticalArmor);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0.16, 0.44, 0.86);
  group.add(muzzle);

  // Telescopic Scope on Top of Rifle
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8), tacticalArmor);
  scope.rotation.x = Math.PI / 2;
  scope.position.set(0.16, 0.49, 0.16);
  group.add(scope);
}

// -------------------------------------------------------------
// 12C. MAGO ELÉTRICO (Eletromante)
// -------------------------------------------------------------
function buildElectricMageMini(group: THREE.Group) {
  const electricRobes = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5 }); // Midnight indigo
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 });
  const plasmaCore = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.1,
  });

  // Flowing Electro Robe
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.58, 12), electricRobes);
  robe.position.y = 0.32;
  robe.castShadow = true;
  group.add(robe);

  // Golden Electric Hem
  const hemGeo = new THREE.TorusGeometry(0.24, 0.02, 6, 16);
  hemGeo.rotateX(Math.PI / 2);
  const hem = new THREE.Mesh(hemGeo, goldTrim);
  hem.position.y = 0.06;
  group.add(hem);

  // Head with Cowl
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xbae6fd }));
  head.position.y = 0.58;
  group.add(head);

  // Electric Cowl / Hood
  const cowl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 8), electricRobes);
  cowl.position.set(0, 0.72, -0.04);
  cowl.rotation.x = -Math.PI / 12;
  group.add(cowl);

  // Floating Rotating Lightning Spark Rings (Orbiting Shoulders)
  const sparkRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.018, 4, 16), plasmaCore);
  sparkRing.rotation.set(Math.PI / 3, Math.PI / 6, 0);
  sparkRing.position.set(0, 0.52, 0);
  sparkRing.name = 'spinningOrb';
  group.add(sparkRing);

  // Tesla Lightning Rod (Staff)
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.92, 8), goldTrim);
  staff.position.set(0.24, 0.48, 0.08);
  staff.castShadow = true;
  group.add(staff);

  // Crackling Electric Plasma Crystal atop staff
  const lightningOrb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08), plasmaCore);
  lightningOrb.position.set(0.24, 0.98, 0.08);
  group.add(lightningOrb);
}

// -------------------------------------------------------------
// 12D. MAGO DE VENTO (Aeromante)
// -------------------------------------------------------------
function buildWindMageMini(group: THREE.Group) {
  const windRobes = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.6 }); // Teal / Aero green
  const whiteTrim = new THREE.MeshStandardMaterial({ color: 0xccfbf1, roughness: 0.3 });
  const windGlow = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.85,
  });

  // Flowing Aeromancer Robe
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 12), windRobes);
  robe.position.y = 0.33;
  robe.castShadow = true;
  group.add(robe);

  // Swirling Wind Vortex Ring at base
  const vortexGeo = new THREE.TorusGeometry(0.25, 0.025, 6, 16);
  vortexGeo.rotateX(Math.PI / 2);
  const vortex = new THREE.Mesh(vortexGeo, windGlow);
  vortex.position.y = 0.08;
  group.add(vortex);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf0fdfa }));
  head.position.y = 0.58;
  group.add(head);

  // Feathered Circlet
  const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 6, 16), whiteTrim);
  circlet.position.set(0, 0.62, 0);
  circlet.rotation.x = Math.PI / 2;
  group.add(circlet);

  // Feather wings / plumes on shoulders
  [-1, 1].forEach((side) => {
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 4), whiteTrim);
    plume.position.set(side * 0.2, 0.52, 0);
    plume.rotation.z = side * (Math.PI / 3);
    group.add(plume);
  });

  // Zephyr Wind Scepter / Staff
  const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.88, 8), whiteTrim);
  scepter.position.set(0.25, 0.48, 0.08);
  group.add(scepter);

  // Floating Spinning Aero Orb
  const aeroOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.085), windGlow);
  aeroOrb.position.set(0.25, 0.96, 0.08);
  aeroOrb.name = 'spinningOrb';
  group.add(aeroOrb);
}

// -------------------------------------------------------------
// 13. SPIDER (Shadow Spider)
// -------------------------------------------------------------
function buildSpiderMini(group: THREE.Group) {
  const spiderMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.6 });

  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), spiderMat);
  abdomen.scale.set(1, 0.85, 1.25);
  abdomen.position.set(0, 0.26, -0.12);
  group.add(abdomen);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), spiderMat);
  head.position.set(0, 0.22, 0.14);
  group.add(head);

  // 4 Red Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.0 });
  [-0.05, -0.015, 0.015, 0.05].forEach((xOff) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.022, 4, 4), eyeMat);
    e.position.set(xOff, 0.26, 0.28);
    group.add(e);
  });

  // 6 Legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x0f172a });
  [-1, 1].forEach((side) => {
    [-0.08, 0.04, 0.16].forEach((zOff) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 4), legMat);
      leg.position.set(side * 0.26, 0.16, zOff);
      leg.rotation.z = side * (Math.PI / 3);
      group.add(leg);
    });
  });
}

// -------------------------------------------------------------
// 14. DARK MAGE
// -------------------------------------------------------------
function buildDarkMageMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 });
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 6), robeMat);
  robe.position.y = 0.32;
  group.add(robe);

  const cowl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), robeMat);
  cowl.position.y = 0.64;
  group.add(cowl);

  const eyes = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.03, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.2 })
  );
  eyes.position.set(0, 0.64, 0.13);
  group.add(eyes);
}

// -------------------------------------------------------------
// 15. SPECTRAL WOLF
// -------------------------------------------------------------
function buildSpectralWolfMini(group: THREE.Group) {
  const wolfMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.85,
  });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.38, 6, 8), wolfMat);
  body.rotateX(Math.PI / 2);
  body.position.set(0, 0.28, 0);
  group.add(body);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.28, 4), wolfMat);
  head.rotateX(Math.PI / 2);
  head.position.set(0, 0.38, 0.32);
  group.add(head);

  // 4 Legs
  const legGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.22, 4);
  [[-0.12, -0.16], [0.12, -0.16], [-0.12, 0.16], [0.12, 0.16]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, wolfMat);
    leg.position.set(lx, 0.11, lz);
    group.add(leg);
  });
}

// -------------------------------------------------------------
// 16. BASALT GOLEM
// -------------------------------------------------------------
function buildBasaltGolemMini(group: THREE.Group) {
  const golemMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), golemMat);
  body.position.y = 0.42;
  group.add(body);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshStandardMaterial({ color: 0xff5722, emissive: 0xff3d00, emissiveIntensity: 1.2 })
  );
  core.position.set(0, 0.48, 0.22);
  group.add(core);
}

// -------------------------------------------------------------
// 17. THORN WITCH
// -------------------------------------------------------------
function buildThornWitchMini(group: THREE.Group) {
  const witchMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.8 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 6), witchMat);
  body.position.y = 0.32;
  group.add(body);

  const crown = new THREE.Mesh(
    new THREE.TorusGeometry(0.15, 0.025, 4, 12),
    new THREE.MeshStandardMaterial({ color: 0x15803d, emissive: 0x16a34a, emissiveIntensity: 0.7 })
  );
  crown.rotateX(Math.PI / 2);
  crown.position.y = 0.66;
  group.add(crown);
}

// -------------------------------------------------------------
// 18. FALLEN KNIGHT
// -------------------------------------------------------------
function buildFallenKnightMini(group: THREE.Group) {
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.9, roughness: 0.25 });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.34, 10), armorMat);
  torso.position.y = 0.36;
  group.add(torso);

  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.5), new THREE.MeshStandardMaterial({ color: 0x991b1b, side: THREE.DoubleSide }));
  cape.position.set(0, 0.34, -0.14);
  cape.rotation.x = Math.PI / 16;
  group.add(cape);

  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), armorMat);
  helm.position.y = 0.65;
  group.add(helm);

  const slit = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.035, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.2 })
  );
  slit.position.set(0, 0.65, 0.12);
  group.add(slit);
}

// -------------------------------------------------------------
// 19. MIMIC
// -------------------------------------------------------------
function buildMimicMini(group: THREE.Group) {
  const chestMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.32), chestMat);
  chest.position.y = 0.2;
  group.add(chest);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.32), chestMat);
  lid.position.set(0, 0.38, -0.05);
  lid.rotation.x = -Math.PI / 5;
  group.add(lid);

  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.2), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
  tongue.position.set(0, 0.28, 0.16);
  tongue.rotation.x = Math.PI / 8;
  group.add(tongue);
}

// -------------------------------------------------------------
// 20. VOLCANIC DRAKE
// -------------------------------------------------------------
function buildVolcanicDrakeMini(group: THREE.Group) {
  const dragonMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.55, 6), dragonMat);
  body.rotateX(Math.PI / 3);
  body.position.set(0, 0.34, 0.04);
  group.add(body);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), dragonMat);
  head.rotateX(Math.PI / 2);
  head.position.set(0, 0.46, 0.32);
  group.add(head);

  // Wings
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.38, 0.32), dragonMat);
  wingL.position.set(-0.24, 0.48, -0.04);
  wingL.rotation.y = -Math.PI / 4;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.38, 0.32), dragonMat);
  wingR.position.set(0.24, 0.48, -0.04);
  wingR.rotation.y = Math.PI / 4;
  group.add(wingL, wingR);
}

// -------------------------------------------------------------
// 21. DEVOURER BOSS (Mini-Boss Fase 5 - Chitinous Apex Predator)
// -------------------------------------------------------------
function buildDevourerBossMini(group: THREE.Group) {
  const carapaceMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.5, roughness: 0.35 });
  const darkChitin = new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.7, roughness: 0.4 });
  const tuskMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 });
  const acidMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Segmented Armored Abdomen (3 interlocking segments with spiky dorsal plates)
  const seg1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), carapaceMat);
  seg1.position.set(0, 0.42, -0.15);
  seg1.scale.set(1.1, 0.9, 1.2);
  seg1.castShadow = true;
  group.add(seg1);

  const seg2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), darkChitin);
  seg2.position.set(0, 0.48, 0.12);
  seg2.scale.set(1.2, 0.95, 1.1);
  seg2.castShadow = true;
  group.add(seg2);

  const headCarapace = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), carapaceMat);
  headCarapace.position.set(0, 0.56, 0.38);
  headCarapace.scale.set(1.15, 0.9, 1.0);
  headCarapace.castShadow = true;
  group.add(headCarapace);

  // Dorsal Fumarole Vents (volcanic acid chimneys on carapace)
  const ventGeo = new THREE.CylinderGeometry(0.045, 0.07, 0.18, 6);
  const ventL = new THREE.Mesh(ventGeo, darkChitin);
  ventL.position.set(-0.16, 0.74, -0.08);
  ventL.rotation.z = Math.PI / 8;
  const ventR = new THREE.Mesh(ventGeo, darkChitin);
  ventR.position.set(0.16, 0.74, -0.08);
  ventR.rotation.z = -Math.PI / 8;
  const ventM = new THREE.Mesh(ventGeo, darkChitin);
  ventM.position.set(0, 0.78, -0.22);
  ventM.rotation.x = -Math.PI / 8;
  group.add(ventL, ventR, ventM);

  // Glowing Acid Vent Cores
  const ventCoreGeo = new THREE.SphereGeometry(0.035, 6, 6);
  const vcL = new THREE.Mesh(ventCoreGeo, acidMat);
  vcL.position.set(-0.18, 0.82, -0.08);
  const vcR = new THREE.Mesh(ventCoreGeo, acidMat);
  vcR.position.set(0.18, 0.82, -0.08);
  group.add(vcL, vcR);

  // Gaping Maw with Glowing Acid Bile Core
  const mawCore = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), acidMat);
  mawCore.position.set(0, 0.54, 0.48);
  mawCore.name = 'spinningOrb';
  group.add(mawCore);

  // Quadruple Serrated Mandibles (2 large lateral + 2 lower)
  const mandibleGeo = new THREE.ConeGeometry(0.07, 0.42, 4);
  const mLeft = new THREE.Mesh(mandibleGeo, darkChitin);
  mLeft.position.set(-0.28, 0.56, 0.54);
  mLeft.rotation.set(Math.PI / 6, 0, -Math.PI / 3);
  const mRight = new THREE.Mesh(mandibleGeo, darkChitin);
  mRight.position.set(0.28, 0.56, 0.54);
  mRight.rotation.set(Math.PI / 6, 0, Math.PI / 3);
  const mBottomL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 4), tuskMat);
  mBottomL.position.set(-0.12, 0.42, 0.56);
  mBottomL.rotation.set(-Math.PI / 8, 0, -Math.PI / 6);
  const mBottomR = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 4), tuskMat);
  mBottomR.position.set(0.12, 0.42, 0.56);
  mBottomR.rotation.set(-Math.PI / 8, 0, Math.PI / 6);
  group.add(mLeft, mRight, mBottomL, mBottomR);

  // 6 Glowing Amber Eyes
  for (let i = 0; i < 3; i++) {
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), acidMat);
    eyeL.position.set(-0.14 + i * 0.03, 0.68 + i * 0.02, 0.44 - i * 0.04);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 4, 4), acidMat);
    eyeR.position.set(0.14 - i * 0.03, 0.68 + i * 0.02, 0.44 - i * 0.04);
    group.add(eyeL, eyeR);
  }

  // Front Heavy Scythe-Arms
  const scytheArmGeo = new THREE.BoxGeometry(0.06, 0.45, 0.1);
  const sArmL = new THREE.Mesh(scytheArmGeo, darkChitin);
  sArmL.position.set(-0.42, 0.46, 0.28);
  sArmL.rotation.set(Math.PI / 5, Math.PI / 6, -Math.PI / 4);
  const sArmR = new THREE.Mesh(scytheArmGeo, darkChitin);
  sArmR.position.set(0.42, 0.46, 0.28);
  sArmR.rotation.set(Math.PI / 5, -Math.PI / 6, Math.PI / 4);
  group.add(sArmL, sArmR);

  // Scythe Blades
  const bladeGeo = new THREE.ConeGeometry(0.06, 0.36, 4);
  const bL = new THREE.Mesh(bladeGeo, carapaceMat);
  bL.position.set(-0.52, 0.32, 0.44);
  bL.rotation.set(Math.PI / 2, 0, -Math.PI / 6);
  const bR = new THREE.Mesh(bladeGeo, carapaceMat);
  bR.position.set(0.52, 0.32, 0.44);
  bR.rotation.set(Math.PI / 2, 0, Math.PI / 6);
  group.add(bL, bR);

  // 4 Crawler Legs (Anchored to Pedestal)
  const legGeo = new THREE.CapsuleGeometry(0.05, 0.24, 4, 6);
  const legPositions = [
    [-0.32, 0.16, -0.15],
    [0.32, 0.16, -0.15],
    [-0.35, 0.18, 0.12],
    [0.35, 0.18, 0.12],
  ];
  legPositions.forEach(([lx, ly, lz], idx) => {
    const l = new THREE.Mesh(legGeo, darkChitin);
    l.position.set(lx, ly, lz);
    l.rotation.z = idx % 2 === 0 ? Math.PI / 3 : -Math.PI / 3;
    group.add(l);
  });
}

// -------------------------------------------------------------
// 22. ASTAROTH FINAL BOSS (Ato 1 Boss Poderoso - Archdemon of the Void)
// -------------------------------------------------------------
function buildAstarothBossMini(group: THREE.Group) {
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x1e1035, metalness: 0.85, roughness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 });
  const voidMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // Armored Demon Legs & Greaves
  const legGeo = new THREE.CapsuleGeometry(0.09, 0.32, 6, 8);
  const legL = new THREE.Mesh(legGeo, armorMat);
  legL.position.set(-0.16, 0.24, 0);
  const legR = new THREE.Mesh(legGeo, armorMat);
  legR.position.set(0.16, 0.24, 0);
  group.add(legL, legR);

  // Muscular Armored Torso with Gold filigree
  const torsoGeo = new THREE.CylinderGeometry(0.3, 0.22, 0.52, 10);
  const torso = new THREE.Mesh(torsoGeo, skinMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  group.add(torso);

  const breastplate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.14), armorMat);
  breastplate.position.set(0, 0.62, 0.12);
  group.add(breastplate);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), voidMat);
  crest.position.set(0, 0.64, 0.2);
  group.add(crest);

  // Royal Violet Waist Kilt / Mantle
  const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.6 }));
  kilt.position.y = 0.38;
  group.add(kilt);

  // Demon Head & Visor
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), armorMat);
  head.position.y = 0.98;
  group.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), voidMat);
  visor.position.set(0, 0.98, 0.16);
  group.add(visor);

  // 4 Grand Curved Demon Horns
  const hornPrimaryGeo = new THREE.ConeGeometry(0.07, 0.56, 6);
  const hL = new THREE.Mesh(hornPrimaryGeo, armorMat);
  hL.position.set(-0.24, 1.28, 0.02);
  hL.rotation.set(-Math.PI / 8, 0, Math.PI / 4);
  const hR = new THREE.Mesh(hornPrimaryGeo, armorMat);
  hR.position.set(0.24, 1.28, 0.02);
  hR.rotation.set(-Math.PI / 8, 0, -Math.PI / 4);
  const hBrowL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 4), goldMat);
  hBrowL.position.set(-0.12, 1.1, 0.18);
  hBrowL.rotation.set(Math.PI / 4, 0, Math.PI / 6);
  const hBrowR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.24, 4), goldMat);
  hBrowR.position.set(0.12, 1.1, 0.18);
  hBrowR.rotation.set(Math.PI / 4, 0, -Math.PI / 6);
  group.add(hL, hR, hBrowL, hBrowR);

  // Floating Crown of the Void (Orbiting above horns)
  const crownGeo = new THREE.TorusGeometry(0.28, 0.026, 6, 16);
  crownGeo.rotateX(Math.PI / 2);
  const crown = new THREE.Mesh(crownGeo, voidMat);
  crown.position.y = 1.48;
  crown.name = 'auraRing';
  group.add(crown);

  // Colossal Ribbed Bat Wings
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x581c87,
    emissive: 0x3b0764,
    emissiveIntensity: 0.6,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 0.95), wingMat);
  wingL.position.set(-0.55, 1.0, -0.22);
  wingL.rotation.set(Math.PI / 12, -Math.PI / 4, Math.PI / 12);
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.05, 0.95), wingMat);
  wingR.position.set(0.55, 1.0, -0.22);
  wingR.rotation.set(Math.PI / 12, Math.PI / 4, -Math.PI / 12);
  group.add(wingL, wingR);

  // Demon Skull Pauldrons with Gold Horn Studs
  const pL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), armorMat);
  pL.position.set(-0.36, 0.72, 0.04);
  const pR = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), armorMat);
  pR.position.set(0.36, 0.72, 0.04);
  group.add(pL, pR);

  // Left Weapon: Colossal Abyssal Void Glaive
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.4, 8), goldMat);
  staff.position.set(-0.46, 0.75, 0.22);
  staff.rotation.x = Math.PI / 10;
  const bladeTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.48, 0.16), voidMat);
  bladeTop.position.set(-0.46, 1.35, 0.32);
  bladeTop.rotation.x = Math.PI / 10;
  group.add(staff, bladeTop);

  // Right Hand Claw Gauntlet
  const clawHand = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.14), armorMat);
  clawHand.position.set(0.42, 0.46, 0.2);
  group.add(clawHand);
}

// -------------------------------------------------------------
// 23. SPECTRAL HARBINGER BOSS (Ato 2 Mini-Boss Fase 15 - Soul Reaper)
// -------------------------------------------------------------
function buildSpectralHarbingerBossMini(group: THREE.Group) {
  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0x083344,
    emissive: 0x0e7490,
    emissiveIntensity: 0.5,
    roughness: 0.4,
    transparent: true,
    opacity: 0.92,
  });
  const soulCyan = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    emissive: 0x00e5ff,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 });

  // Floating Levitating Swirling Shroud (Tapers into spectral wisps)
  const shroudBottom = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.65, 8), ghostMat);
  shroudBottom.position.y = 0.42;
  shroudBottom.rotation.z = Math.PI / 16;
  group.add(shroudBottom);

  const shroudMid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.44, 8), ghostMat);
  shroudMid.position.y = 0.72;
  group.add(shroudMid);

  // Floating Broken Spectral Chains Orbiting Body
  const chainRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 6, 16), chainMat);
  chainRing.position.y = 0.68;
  chainRing.rotation.set(Math.PI / 3, Math.PI / 6, 0);
  chainRing.name = 'spinningOrb';
  group.add(chainRing);

  // Deep Phantom Cowl & Floating Bone Skull
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.8 }));
  hood.position.set(0, 1.05, 0.02);
  group.add(hood);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), boneMat);
  skull.position.set(0, 1.03, 0.06);
  group.add(skull);

  // Twin Burning Soul-Flame Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), soulCyan);
  eyeL.position.set(-0.045, 1.05, 0.17);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), soulCyan);
  eyeR.position.set(0.045, 1.05, 0.17);
  group.add(eyeL, eyeR);

  // Titanic Soul Scythe (Right Hand)
  const scytheStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.45, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 }));
  scytheStaff.position.set(0.38, 0.75, 0.15);
  scytheStaff.rotation.z = -Math.PI / 12;
  group.add(scytheStaff);

  const scytheBlade = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 6, 12, Math.PI * 0.75), soulCyan);
  scytheBlade.position.set(0.56, 1.35, 0.18);
  scytheBlade.rotation.set(0, 0, -Math.PI / 3);
  group.add(scytheBlade);

  // Soul Cage Lantern (Left Hand, Floating)
  const lanternFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.14), chainMat);
  lanternFrame.position.set(-0.38, 0.65, 0.22);
  const lanternSoul = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), soulCyan);
  lanternSoul.position.set(-0.38, 0.65, 0.22);
  lanternSoul.name = 'spinningOrb';
  group.add(lanternFrame, lanternSoul);
}

// -------------------------------------------------------------
// 24. FORGE TITAN BOSS (Ato 2 Boss Poderoso - Vulcanus, Living Forge)
// -------------------------------------------------------------
function buildForgeTitanBossMini(group: THREE.Group) {
  const basaltMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85, metalness: 0.3 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.85, roughness: 0.3 });
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xff3b00,
    emissive: 0xff4500,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  // Massive Basalt Column Legs
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.26), basaltMat);
  legL.position.set(-0.24, 0.22, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.26), basaltMat);
  legR.position.set(0.24, 0.22, 0);
  group.add(legL, legR);

  // Heavy Basalt Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.6, 0.42), basaltMat);
  torso.position.y = 0.68;
  torso.castShadow = true;
  group.add(torso);

  // Open Furnace Grate in Chest (Intense Molten Fire Core)
  const fireCore = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.12), lavaMat);
  fireCore.position.set(0, 0.68, 0.2);
  group.add(fireCore);

  // Iron Furnace Grate Bars
  for (let i = -1; i <= 1; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), ironMat);
    bar.position.set(i * 0.1, 0.68, 0.26);
    group.add(bar);
  }

  // Industrial Exhaust Chimneys on Back
  const chimL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.38, 8), ironMat);
  chimL.position.set(-0.22, 1.08, -0.16);
  chimL.rotation.x = -Math.PI / 8;
  const chimR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.38, 8), ironMat);
  chimR.position.set(0.22, 1.08, -0.16);
  chimR.rotation.x = -Math.PI / 8;
  group.add(chimL, chimR);

  // Chimney Molten Cores
  const ccL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), lavaMat);
  ccL.position.set(-0.22, 1.25, -0.2);
  const ccR = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), lavaMat);
  ccR.position.set(0.22, 1.25, -0.2);
  group.add(ccL, ccR);

  // Furnace Block Helm
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.3), basaltMat);
  helm.position.set(0, 1.1, 0.04);
  group.add(helm);

  // Horizontal Magma Visor Slit
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.08), lavaMat);
  visor.position.set(0, 1.1, 0.18);
  group.add(visor);

  // Giant Square Basalt Pauldrons
  const pL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.28), basaltMat);
  pL.position.set(-0.46, 0.88, 0);
  const pR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.28), basaltMat);
  pR.position.set(0.46, 0.88, 0);
  group.add(pL, pR);

  // Right Hand: Titanic Forge Anvil-Hammer
  const hShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 8), ironMat);
  hShaft.position.set(0.56, 0.65, 0.2);
  hShaft.rotation.x = Math.PI / 12;
  const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.52), basaltMat);
  hHead.position.set(0.56, 1.2, 0.28);
  const hRunes = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.36), lavaMat);
  hRunes.position.set(0.56, 1.2, 0.28);
  group.add(hShaft, hHead, hRunes);

  // Left Hand: Hydraulic Crusher Fist
  const fist = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.24), ironMat);
  fist.position.set(-0.48, 0.44, 0.16);
  group.add(fist);
}

// -------------------------------------------------------------
// 25. RUNE MASTER BOSS (Ato 3 Mini-Boss Fase 25 - Arch-Hierophant)
// -------------------------------------------------------------
function buildRuneMasterBossMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 });

  // Floating Robe Silhouette
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.72, 10), robeMat);
  robe.position.y = 0.45;
  group.add(robe);

  // Gold Trim Border
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.025, 6, 16), goldMat);
  trim.position.y = 0.1;
  trim.rotation.x = Math.PI / 2;
  group.add(trim);

  // Head & Long Sage Beard
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfed7aa }));
  head.position.set(0, 0.88, 0.02);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 6), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 }));
  beard.position.set(0, 0.72, 0.12);
  beard.rotation.x = Math.PI;
  group.add(head, beard);

  // High Runic Mitre Crown
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 6), robeMat);
  crown.position.set(0, 1.18, -0.02);
  const eyeOfWisdom = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), runeMat);
  eyeOfWisdom.position.set(0, 1.1, 0.15);
  group.add(crown, eyeOfWisdom);

  // 4 Orbiting Runic Monoliths
  const monolithGroup = new THREE.Group();
  monolithGroup.name = 'spinningOrb';
  monolithGroup.position.y = 0.65;
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const mMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.05), stoneMat);
    mMesh.position.set(Math.cos(angle) * 0.48, 0, Math.sin(angle) * 0.48);
    const mRune = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.06), runeMat);
    mRune.position.copy(mMesh.position);
    monolithGroup.add(mMesh, mRune);
  }
  group.add(monolithGroup);

  // Floating Eldritch Grimoire (Chest Height)
  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0x1e1b4b }));
  bookCover.position.set(0, 0.72, 0.3);
  bookCover.rotation.x = Math.PI / 6;
  const bookPages = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.16), runeMat);
  bookPages.position.set(0, 0.74, 0.3);
  bookPages.rotation.x = Math.PI / 6;
  group.add(bookCover, bookPages);

  // Runic Scepter (Right Hand)
  const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 1.15, 8), goldMat);
  scepter.position.set(0.38, 0.65, 0.12);
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), runeMat);
  crystal.position.set(0.38, 1.25, 0.12);
  crystal.name = 'spinningOrb';
  group.add(scepter, crystal);
}

// -------------------------------------------------------------
// 26. VALGAR BUTCHER BOSS (Ato 3 Boss Poderoso - Immortal Warlord)
// -------------------------------------------------------------
function buildValgarButcherBossMini(group: THREE.Group) {
  const muscleMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.85, roughness: 0.3 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
  const bloodMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.6, roughness: 0.3 });

  // Bulging Muscle Legs & Spiked Greaves
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 8), muscleMat);
  legL.position.set(-0.2, 0.24, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 8), muscleMat);
  legR.position.set(0.2, 0.24, 0);
  group.add(legL, legR);

  // Massive Scarred Torso with Bone Ribcage Harness
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.54, 10), muscleMat);
  torso.position.y = 0.62;
  torso.castShadow = true;
  group.add(torso);

  const ribcage = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.18), boneMat);
  ribcage.position.set(0, 0.64, 0.14);
  group.add(ribcage);

  // Horned Savage War Helm
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), ironMat);
  helm.position.set(0, 0.98, 0.04);
  group.add(helm);

  // Curved Ram War Horns
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 6), ironMat);
  hornL.position.set(-0.28, 1.18, 0.04);
  hornL.rotation.set(-Math.PI / 6, 0, Math.PI / 3);
  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 6), ironMat);
  hornR.position.set(0.28, 1.18, 0.04);
  hornR.rotation.set(-Math.PI / 6, 0, -Math.PI / 3);
  group.add(hornL, hornR);

  // Ivory War Tusks & Spiked Iron Jaw
  const tuskL = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 4), boneMat);
  tuskL.position.set(-0.11, 0.88, 0.24);
  tuskL.rotation.set(-Math.PI / 3, 0, -Math.PI / 8);
  const tuskR = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 4), boneMat);
  tuskR.position.set(0.11, 0.88, 0.24);
  tuskR.rotation.set(-Math.PI / 3, 0, Math.PI / 8);
  group.add(tuskL, tuskR);

  // Burning Crimson Feral Eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 });
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 4), eyeMat);
  eL.position.set(-0.08, 1.0, 0.2);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 4), eyeMat);
  eR.position.set(0.08, 1.0, 0.2);
  group.add(eL, eR);

  // Left Shoulder: Beast Skull Trophy Pauldron
  const skullPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), boneMat);
  skullPauldron.position.set(-0.46, 0.82, 0.02);
  group.add(skullPauldron);

  // Right Shoulder: Spiked Iron Pauldron
  const pR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.26), ironMat);
  pR.position.set(0.46, 0.82, 0.02);
  const spikeR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.24, 4), ironMat);
  spikeR.position.set(0.56, 0.98, 0.02);
  spikeR.rotation.z = -Math.PI / 4;
  group.add(pR, spikeR);

  // Dual Colossal Executioner Battleaxes
  const makeAxe = (posX: number, rotZ: number) => {
    const axeGroup = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), ironMat);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.32), bloodMat);
    blade.position.set(0, 0.38, 0.14);
    axeGroup.add(handle, blade);
    axeGroup.position.set(posX, 0.6, 0.25);
    axeGroup.rotation.set(Math.PI / 8, 0, rotZ);
    return axeGroup;
  };
  group.add(makeAxe(-0.54, Math.PI / 10));
  group.add(makeAxe(0.54, -Math.PI / 10));
}

// -------------------------------------------------------------
// 27. VENOM CHIMERA BOSS (Ato 4 Mini-Boss Fase 35 - Shadow Beast)
// -------------------------------------------------------------
function buildVenomChimeraBossMini(group: THREE.Group) {
  const beastMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.4, roughness: 0.35 });
  const darkScales = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.3 });
  const venomMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  // Quadruped Beast Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.65, 8, 10), beastMat);
  body.position.set(0, 0.42, 0);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  // 4 Muscular Paws
  const pawPositions = [
    [-0.26, 0.18, -0.32],
    [0.26, 0.18, -0.32],
    [-0.28, 0.18, 0.28],
    [0.28, 0.18, 0.28],
  ];
  pawPositions.forEach(([px, py, pz]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.26, 6, 8), darkScales);
    leg.position.set(px, py, pz);
    group.add(leg);
  });

  // Predatory Leonine Head & Saber Fangs
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), beastMat);
  head.position.set(0, 0.64, 0.46);
  group.add(head);

  // Ram Horns on Brow
  const hL = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12, Math.PI), darkScales);
  hL.position.set(-0.22, 0.82, 0.42);
  hL.rotation.y = -Math.PI / 3;
  const hR = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12, Math.PI), darkScales);
  hR.position.set(0.22, 0.82, 0.42);
  hR.rotation.y = Math.PI / 3;
  group.add(hL, hR);

  // Toxic Emerald Eyes
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 4), venomMat);
  eL.position.set(-0.09, 0.7, 0.62);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 4), venomMat);
  eR.position.set(0.09, 0.7, 0.62);
  group.add(eL, eR);

  // Bat/Dragon Wings Arched on Back
  const wingGeo = new THREE.BoxGeometry(0.04, 0.65, 0.55);
  const wL = new THREE.Mesh(wingGeo, darkScales);
  wL.position.set(-0.36, 0.82, -0.05);
  wL.rotation.set(-Math.PI / 8, -Math.PI / 4, Math.PI / 6);
  const wR = new THREE.Mesh(wingGeo, darkScales);
  wR.position.set(0.36, 0.82, -0.05);
  wR.rotation.set(-Math.PI / 8, Math.PI / 4, -Math.PI / 6);
  group.add(wL, wR);

  // Arched Segmented Scorpion Tail with Glowing Venom Barb
  const tailGroup = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const tSeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06 - i * 0.008, 0.16, 4, 6), darkScales);
    tSeg.position.set(0, 0.5 + i * 0.14, -0.38 + i * 0.12);
    tSeg.rotation.x = -Math.PI / 4 + i * 0.22;
    tailGroup.add(tSeg);
  }
  const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 6), venomMat);
  stinger.position.set(0, 1.25, 0.08);
  stinger.rotation.x = Math.PI * 0.75;
  tailGroup.add(stinger);
  group.add(tailGroup);
}

// -------------------------------------------------------------
// 27B. CHIMERA LION (Fase 2 da Quimera - Fera Leonina)
// -------------------------------------------------------------
function buildChimeraLionMini(group: THREE.Group) {
  const lionCoat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5, metalness: 0.2 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 1.5 });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8 });

  // Muscular Feline Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.52, 8, 10), lionCoat);
  body.position.set(0, 0.38, 0);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  // 4 Muscular Paws
  const pawPositions = [
    [-0.22, 0.16, -0.26],
    [0.22, 0.16, -0.26],
    [-0.24, 0.16, 0.24],
    [0.24, 0.16, 0.24],
  ];
  pawPositions.forEach(([px, py, pz]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 6, 8), lionCoat);
    leg.position.set(px, py, pz);
    group.add(leg);
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 4), clawMat);
    claw.position.set(px, 0.04, pz + 0.08);
    claw.rotation.x = Math.PI / 3;
    group.add(claw);
  });

  // Majestic Lion Mane
  const mane = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.10, 8, 16), maneMat);
  mane.position.set(0, 0.58, 0.32);
  mane.rotation.x = Math.PI / 4;
  group.add(mane);

  // Feline Head & Muzzle
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lionCoat);
  head.position.set(0, 0.58, 0.40);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.14), lionCoat);
  muzzle.position.set(0, 0.53, 0.52);
  group.add(head, muzzle);

  // Glowing Amber Predator Eyes
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), eyeMat);
  eL.position.set(-0.07, 0.62, 0.52);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), eyeMat);
  eR.position.set(0.07, 0.62, 0.52);
  group.add(eL, eR);

  // Tail with tuft
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.40, 4, 6), lionCoat);
  tail.position.set(0, 0.45, -0.42);
  tail.rotation.x = -Math.PI / 3;
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), maneMat);
  tuft.position.set(0, 0.60, -0.56);
  group.add(tail, tuft);
}

// -------------------------------------------------------------
// 27C. CHIMERA SNAKE (Fase 2 da Quimera - Víbora Tóxica)
// -------------------------------------------------------------
function buildChimeraSnakeMini(group: THREE.Group) {
  const scaleMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.5, roughness: 0.3 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.4 });
  const venomMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });

  // Coiled Serpentine Body Segments
  const coils = 6;
  for (let i = 0; i < coils; i++) {
    const radius = 0.32 - i * 0.035;
    const height = 0.10 + i * 0.09;
    const torus = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07 - i * 0.006, 6, 16), scaleMat);
    torus.position.set(0, height, 0);
    torus.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.1 : -0.1);
    torus.castShadow = true;
    group.add(torus);
  }

  // Rising Snake Neck & Hood
  const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.35, 6, 8), scaleMat);
  neck.position.set(0, 0.65, 0.12);
  neck.rotation.x = Math.PI / 8;
  group.add(neck);

  // Flared Cobra Hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.04), bellyMat);
  hood.position.set(0, 0.68, 0.10);
  hood.rotation.x = Math.PI / 8;
  group.add(hood);

  // Viper Head
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 5), scaleMat);
  head.position.set(0, 0.84, 0.22);
  head.rotation.x = Math.PI / 2;
  group.add(head);

  // Glowing Emerald Toxic Eyes
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 4), venomMat);
  eL.position.set(-0.07, 0.86, 0.26);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 4), venomMat);
  eR.position.set(0.07, 0.86, 0.26);
  group.add(eL, eR);

  // Sharp Venomous Fangs
  const fL = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 4), fangMat);
  fL.position.set(-0.04, 0.78, 0.32);
  fL.rotation.x = -Math.PI / 4;
  const fR = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.09, 4), fangMat);
  fR.position.set(0.04, 0.78, 0.32);
  fR.rotation.x = -Math.PI / 4;
  group.add(fL, fR);
}

// -------------------------------------------------------------
// 27D. CHIMERA GOAT (Fase 2 da Quimera - Bastião Caprino)
// -------------------------------------------------------------
function buildChimeraGoatMini(group: THREE.Group) {
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.25 });
  const shieldGlow = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7c3aed,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  // Quadruped Goat Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.50, 8, 10), coatMat);
  body.position.set(0, 0.40, 0);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  group.add(body);

  // 4 Slender Hoofed Legs
  const legPositions = [
    [-0.18, 0.18, -0.22],
    [0.18, 0.18, -0.22],
    [-0.18, 0.18, 0.22],
    [0.18, 0.18, 0.22],
  ];
  legPositions.forEach(([px, py, pz]) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.26, 6, 8), coatMat);
    leg.position.set(px, py, pz);
    group.add(leg);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 6), hornMat);
    hoof.position.set(px, 0.03, pz);
    group.add(hoof);
  });

  // Horned Goat Head & Muzzle
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 6), coatMat);
  head.position.set(0, 0.64, 0.38);
  head.rotation.x = -Math.PI / 3;
  group.add(head);

  // Beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), hornMat);
  beard.position.set(0, 0.48, 0.48);
  beard.rotation.x = Math.PI / 6;
  group.add(beard);

  // Large Curved Demonic Ram Horns
  const hL = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 16, Math.PI * 1.1), hornMat);
  hL.position.set(-0.16, 0.78, 0.28);
  hL.rotation.set(-Math.PI / 4, -Math.PI / 4, 0);
  const hR = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 16, Math.PI * 1.1), hornMat);
  hR.position.set(0.16, 0.78, 0.28);
  hR.rotation.set(-Math.PI / 4, Math.PI / 4, 0);
  group.add(hL, hR);

  // Glowing Amethyst Eyes
  const eL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), shieldGlow);
  eL.position.set(-0.08, 0.68, 0.42);
  const eR = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 4), shieldGlow);
  eR.position.set(0.08, 0.68, 0.42);
  group.add(eL, eR);

  // Reflective Spiked Shield Sigil on Chest
  const sigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), shieldGlow);
  sigil.position.set(0, 0.46, 0.32);
  sigil.scale.set(1, 1.4, 0.4);
  group.add(sigil);
}

// -------------------------------------------------------------
// 28. VOID LEVIATHAN BOSS (Ato 4 Boss Poderoso - Cosmic Serpent)
// -------------------------------------------------------------
function buildVoidLeviathanBossMini(group: THREE.Group) {
  // --- Materials inspired by the Abyssal Leviathan Concept Art ---
  const chitinMat = new THREE.MeshStandardMaterial({
    color: 0x09262b, // Deep aquatic abyssal teal-slate carapace
    roughness: 0.28,
    metalness: 0.72,
  });
  const fleshMat = new THREE.MeshStandardMaterial({
    color: 0x061c20, // Dark organic sea-reptile flesh
    roughness: 0.45,
    metalness: 0.4,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x0f4c4a, // Murky mossy-teal / bio-organic ventral scales
    roughness: 0.42,
    metalness: 0.3,
  });
  const bioGlowMat = new THREE.MeshStandardMaterial({
    color: 0x14b8a6,
    emissive: 0x0d9488,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e, // Translucent aquatic webbed fin membrane
    emissive: 0x115e59,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    roughness: 0.25,
  });
  const spineMat = new THREE.MeshStandardMaterial({
    color: 0x041619, // Dark chitinous spikes and horns
    metalness: 0.85,
    roughness: 0.2,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf, // Piercing bioluminescent pale cyan eye
    emissive: 0x5eead4,
    emissiveIntensity: 2.8,
    roughness: 0.1,
  });
  const fangMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe, // Translucent ivory-cyan sharp raptorial talons/fangs
    emissive: 0x14b8a6,
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.4,
  });

  // --- 1. Continuous Serpentine Spine (18 Interlocking Segments from Tail to Head) ---
  // Coiling tightly within 1-tile footprint: X: [-0.32, 0.32], Z: [-0.30, 0.32]
  const spine: THREE.Vector3[] = [
    new THREE.Vector3(0.18, 0.12, -0.16),  // 0: Tail Tip
    new THREE.Vector3(0.28, 0.15, -0.02),  // 1: Outer lower coil
    new THREE.Vector3(0.26, 0.20, 0.18),   // 2
    new THREE.Vector3(0.08, 0.25, 0.28),   // 3: Front lower turn
    new THREE.Vector3(-0.16, 0.30, 0.22),  // 4
    new THREE.Vector3(-0.28, 0.36, 0.05),  // 5: Left flank
    new THREE.Vector3(-0.25, 0.44, -0.18), // 6: Rear base turn
    new THREE.Vector3(-0.10, 0.52, -0.28), // 7
    new THREE.Vector3(0.10, 0.60, -0.22),  // 8: Mid-body rising loop
    new THREE.Vector3(0.24, 0.68, -0.05),  // 9
    new THREE.Vector3(0.20, 0.78, 0.15),   // 10: Ascending serpent chest
    new THREE.Vector3(0.06, 0.88, 0.22),   // 11
    new THREE.Vector3(-0.10, 0.98, 0.12),  // 12
    new THREE.Vector3(-0.14, 1.10, -0.04), // 13: Rearing neck S-curve
    new THREE.Vector3(-0.06, 1.22, -0.12), // 14: Neck nape arch
    new THREE.Vector3(0.04, 1.34, -0.05),  // 15: Rising throat
    new THREE.Vector3(0.06, 1.44, 0.08),   // 16: Base of skull
    new THREE.Vector3(0.02, 1.50, 0.22),   // 17: Head anchor
  ];

  const numSegs = spine.length;

  for (let i = 0; i < numSegs - 1; i++) {
    const pt = spine[i];
    const nextPt = spine[i + 1];
    const fwd = new THREE.Vector3().subVectors(nextPt, pt).normalize();

    // Radius tapering: slender at tail (0.07), thick muscular mid-serpent (0.17), slender rearing neck (0.13)
    let r = 0.14;
    if (i < 4) {
      r = 0.07 + i * 0.022; // Tail taper
    } else if (i < 11) {
      r = 0.15 + Math.sin(((i - 4) / 7) * Math.PI) * 0.03; // Thick muscular serpent body
    } else {
      r = 0.16 - ((i - 11) / 6) * 0.04; // Sinuous neck
    }

    // Muscular cylindrical/ellipsoid snake body segment
    const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), fleshMat);
    seg.position.copy(pt);
    // Flatten slightly vertically and broaden horizontally for authentic snake cross-section
    seg.scale.set(1.18, 0.92, 1.18);
    seg.castShadow = true;
    group.add(seg);

    // Ventral Belly Plates (Gastrosteges - broad transverse scales underneath each segment)
    const belly = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * 0.32, r * 1.1), bellyMat);
    belly.position.set(pt.x, pt.y - r * 0.42, pt.z);
    belly.rotation.y = Math.atan2(fwd.x, fwd.z);
    group.add(belly);

    // Bioluminescent ventral groove seam
    if (i % 2 === 0) {
      const glowSeam = new THREE.Mesh(new THREE.BoxGeometry(r * 1.1, 0.015, r * 0.5), bioGlowMat);
      glowSeam.position.set(pt.x, pt.y - r * 0.46, pt.z);
      glowSeam.rotation.y = Math.atan2(fwd.x, fwd.z);
      group.add(glowSeam);
    }

    // Dorsal Carapace Scute (overlapping armored chitin plate on back)
    const scute = new THREE.Mesh(new THREE.BoxGeometry(r * 1.35, r * 0.38, r * 1.15), chitinMat);
    scute.position.set(pt.x, pt.y + r * 0.42, pt.z);
    scute.rotation.y = Math.atan2(fwd.x, fwd.z);
    group.add(scute);

    // Continuous Spined Dorsal Fin Sail along the entire serpent's spine
    if (i >= 2 && i <= 15) {
      const sailHeight = 0.12 + Math.sin((i / numSegs) * Math.PI) * 0.16;
      // Fin spine ray
      const finRay = new THREE.Mesh(new THREE.ConeGeometry(0.022, sailHeight, 4), spineMat);
      finRay.position.set(pt.x, pt.y + r * 0.8 + sailHeight / 2, pt.z);
      finRay.rotation.x = -0.2;
      group.add(finRay);

      // Translucent webbed dorsal fin membrane
      const finWeb = new THREE.Mesh(new THREE.BoxGeometry(0.012, sailHeight * 0.85, r * 1.4), finMat);
      finWeb.position.set(pt.x, pt.y + r * 0.7 + sailHeight * 0.4, pt.z);
      finWeb.rotation.y = Math.atan2(fwd.x, fwd.z);
      group.add(finWeb);
    }
  }

  // --- 2. Caudal Scythe Fin & Tail Stinger (at spine[0]) ---
  const tailTip = spine[0];
  const caudalBlade = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.32, 0.24), finMat);
  caudalBlade.position.set(tailTip.x + 0.10, tailTip.y + 0.06, tailTip.z - 0.08);
  caudalBlade.rotation.set(-0.35, 0.45, -0.65);
  group.add(caudalBlade);

  const caudalSpur = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.34, 5), spineMat);
  caudalSpur.position.set(tailTip.x + 0.12, tailTip.y + 0.10, tailTip.z - 0.10);
  caudalSpur.rotation.set(-0.4, 0.45, -0.7);
  group.add(caudalSpur);

  // --- 3. Sleek Aquatic Swimming Finlets (tucked along mid-serpent coils) ---
  // Mid-body flippers (replacing bulky mantis arms with graceful serpentine swimming fins)
  for (let s = -1; s <= 1; s += 2) {
    const finletGroup = new THREE.Group();
    finletGroup.position.set(s * 0.22, 0.75, 0.10);

    const finletBlade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.16), finMat);
    finletBlade.position.set(s * 0.10, -0.06, 0.05);
    finletBlade.rotation.set(0.4, s * -0.4, s * -0.3);
    finletGroup.add(finletBlade);

    // Sharp finlet claw/talon
    const talon = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.14, 4), fangMat);
    talon.position.set(s * 0.18, -0.12, 0.12);
    talon.rotation.set(0.8, 0, s * -0.4);
    finletGroup.add(talon);

    group.add(finletGroup);
  }

  // Pelvic finlets on lower coil
  const pelvicL = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.012, 0.12), finMat);
  pelvicL.position.set(-0.26, 0.34, 0.12);
  pelvicL.rotation.set(0.2, -0.3, -0.4);
  const pelvicR = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.012, 0.12), finMat);
  pelvicR.position.set(0.24, 0.22, 0.15);
  pelvicR.rotation.set(0.2, 0.3, 0.4);
  group.add(pelvicL, pelvicR);

  // --- 4. Flared Cobra-like Serpentine Neck Hood (Segments 13-16) ---
  const hoodAnchor = spine[15];
  const hoodGroup = new THREE.Group();
  hoodGroup.position.set(hoodAnchor.x, hoodAnchor.y, hoodAnchor.z);

  for (let s = -1; s <= 1; s += 2) {
    // Ribbed lateral hood struts
    const hoodStrut = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.022, 0.04), spineMat);
    hoodStrut.position.set(s * 0.12, -0.02, -0.02);
    hoodStrut.rotation.set(0, s * -0.2, s * 0.15);
    hoodGroup.add(hoodStrut);

    // Webbed aquatic hood flap
    const hoodFlap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.012), finMat);
    hoodFlap.position.set(s * 0.14, -0.05, -0.03);
    hoodFlap.rotation.set(0, s * -0.18, s * 0.12);
    hoodGroup.add(hoodFlap);

    // Bioluminescent eyespot on hood
    const eyespot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), bioGlowMat);
    eyespot.position.set(s * 0.15, -0.04, -0.02);
    hoodGroup.add(eyespot);
  }
  group.add(hoodGroup);

  // --- 5. Long Dorsal Whip-Tentacles with Scythe-Fins (Signature Artwork Feature!) ---
  // Left Dorsal Whip-Tentacle (arching high overhead from nape)
  const whipSplineL: THREE.Vector3[] = [
    new THREE.Vector3(-0.06, 1.30, -0.06),
    new THREE.Vector3(-0.14, 1.45, -0.08),
    new THREE.Vector3(-0.16, 1.62, 0.02),
    new THREE.Vector3(-0.10, 1.76, 0.14),
  ];
  for (let i = 0; i < whipSplineL.length - 1; i++) {
    const p1 = whipSplineL[i];
    const p2 = whipSplineL[i + 1];
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.026 - i * 0.004, 0.034 - i * 0.004, len, 6), chitinMat);
    seg.position.copy(p1).addScaledVector(dir, 0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    group.add(seg);
  }
  const scytheL = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.26, 0.15), finMat);
  scytheL.position.set(-0.08, 1.74, 0.22);
  scytheL.rotation.set(0.6, -0.2, 0.3);
  const scytheSpineL = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.28, 5), spineMat);
  scytheSpineL.position.set(-0.08, 1.75, 0.24);
  scytheSpineL.rotation.set(0.65, -0.2, 0.3);
  group.add(scytheL, scytheSpineL);

  // Right Dorsal Whip-Tentacle
  const whipSplineR: THREE.Vector3[] = [
    new THREE.Vector3(0.06, 1.30, -0.06),
    new THREE.Vector3(0.14, 1.46, -0.09),
    new THREE.Vector3(0.16, 1.64, -0.01),
    new THREE.Vector3(0.10, 1.78, 0.10),
  ];
  for (let i = 0; i < whipSplineR.length - 1; i++) {
    const p1 = whipSplineR[i];
    const p2 = whipSplineR[i + 1];
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.026 - i * 0.004, 0.034 - i * 0.004, len, 6), chitinMat);
    seg.position.copy(p1).addScaledVector(dir, 0.5);
    seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    group.add(seg);
  }
  const scytheR = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.25, 0.14), finMat);
  scytheR.position.set(0.09, 1.76, 0.16);
  scytheR.rotation.set(0.4, 0.3, -0.3);
  const scytheSpineR = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.26, 5), spineMat);
  scytheSpineR.position.set(0.09, 1.78, 0.18);
  scytheSpineR.rotation.set(0.45, 0.3, -0.3);
  group.add(scytheR, scytheSpineR);

  // --- 6. Aquatic Serpent Head (Pitted Viper / Sea Dragon Skull) ---
  const headPt = spine[numSegs - 1]; // (0.02, 1.50, 0.22)
  const headGroup = new THREE.Group();
  headGroup.position.set(headPt.x, headPt.y, headPt.z);

  // Elongated streamlined serpentine skull
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.36), chitinMat);
  skull.position.set(0, 0.03, 0.08);
  skull.rotation.x = 0.14;
  headGroup.add(skull);

  // Pointed serpent snout
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.22, 5), chitinMat);
  snout.position.set(0, 0.01, 0.32);
  snout.rotation.x = Math.PI / 2 + 0.14;
  headGroup.add(snout);

  // Swept-Back Aquatic Serpent Crown Horns
  const crownHornC = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.38, 5), spineMat);
  crownHornC.position.set(0, 0.15, -0.08);
  crownHornC.rotation.set(-1.18, 0, 0);
  headGroup.add(crownHornC);

  const crownHornL = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.32, 5), spineMat);
  crownHornL.position.set(0.09, 0.12, -0.06);
  crownHornL.rotation.set(-1.12, 0.22, 0.18);
  const crownHornR = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.32, 5), spineMat);
  crownHornR.position.set(-0.09, 0.12, -0.06);
  crownHornR.rotation.set(-1.12, -0.22, -0.18);
  headGroup.add(crownHornL, crownHornR);

  // Gaping predatory serpent jaw
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.30), fleshMat);
  jaw.position.set(0, -0.09, 0.12);
  jaw.rotation.x = -0.25;
  headGroup.add(jaw);

  // Curved venomous fangs
  const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.14, 4), fangMat);
  fangL.position.set(0.07, -0.03, 0.22);
  fangL.rotation.set(0.25, 0, -0.1);
  const fangR = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.14, 4), fangMat);
  fangR.position.set(-0.07, -0.03, 0.22);
  fangR.rotation.set(0.25, 0, 0.1);
  headGroup.add(fangL, fangR);

  // Slanted glowing cyan serpent eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
  eyeL.position.set(0.10, 0.06, 0.14);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), eyeMat);
  eyeR.position.set(-0.10, 0.06, 0.14);
  headGroup.add(eyeL, eyeR);

  group.add(headGroup);

  // --- 7. Ambient Bioluminescent Deep-Sea Motes ---
  for (let m = 0; m < 6; m++) {
    const angle = (m / 6) * Math.PI * 2;
    const dist = 0.28 + (m % 3) * 0.08;
    const mote = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), bioGlowMat);
    mote.position.set(Math.cos(angle) * dist, 0.45 + (m % 4) * 0.25, Math.sin(angle) * dist);
    mote.name = 'spinningOrb';
    group.add(mote);
  }
}

// -------------------------------------------------------------
// 29. ECLIPSE KNIGHT BOSS (Ato 5 Mini-Boss Fase 45 - Dark Sun Champion)
// -------------------------------------------------------------
function buildEclipseKnightBossMini(group: THREE.Group, variant: 'neutral' | 'dark' | 'light' = 'neutral') {
  const isDark = variant === 'dark';
  const isLight = variant === 'light';

  const armorColor = isDark ? 0x180d2b : (isLight ? 0xe2e8f0 : 0x09090b);
  const trimColor = isDark ? 0x9333ea : (isLight ? 0xfacc15 : 0xf59e0b);
  const radiantColor = isDark ? 0xa855f7 : (isLight ? 0xfef08a : 0xfacc15);
  const emissiveCol = isDark ? 0x581c87 : (isLight ? 0xeab308 : 0xd97706);

  const obsidianMat = new THREE.MeshStandardMaterial({ color: armorColor, metalness: 0.9, roughness: 0.18 });
  const goldMat = new THREE.MeshStandardMaterial({ color: trimColor, metalness: 0.88, roughness: 0.2 });
  const solarMat = new THREE.MeshStandardMaterial({
    color: radiantColor,
    emissive: emissiveCol,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Armored Legs & Sabatons
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 6, 8), obsidianMat);
  legL.position.set(-0.14, 0.22, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 6, 8), obsidianMat);
  legR.position.set(0.14, 0.22, 0);
  group.add(legL, legR);

  // Gothic Plate Torso with Gold/Runic Sun Embellishment
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.45, 10), obsidianMat);
  torso.position.y = 0.54;
  torso.castShadow = true;
  group.add(torso);

  const solarCrest = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), goldMat);
  solarCrest.position.set(0, 0.58, 0.14);
  group.add(solarCrest);

  // Winged Greathelm
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), obsidianMat);
  helm.position.y = 0.9;
  group.add(helm);

  // Gold/Dark Wing Crests on Helmet
  const wL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.24, 0.12), goldMat);
  wL.position.set(-0.16, 1.02, 0);
  wL.rotation.z = Math.PI / 6;
  const wR = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.24, 0.12), goldMat);
  wR.position.set(0.16, 1.02, 0);
  wR.rotation.z = -Math.PI / 6;
  group.add(wL, wR);

  // Eclipse Halo: Solar/Dark Disc behind head with Pitch Black or Bright Core
  const haloDisc = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 6, 24), solarMat);
  haloDisc.position.set(0, 0.95, -0.1);
  haloDisc.name = 'auraRing';
  group.add(haloDisc);

  // Left Hand: Colossal Tower Shield
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.38), obsidianMat);
  shield.position.set(-0.38, 0.52, 0.18);
  shield.rotation.y = Math.PI / 12;
  const shieldSun = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 16), solarMat);
  shieldSun.position.set(-0.42, 0.52, 0.2);
  group.add(shield, shieldSun);

  // Right Hand: Massive Greatsword
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.95, 0.14), obsidianMat);
  blade.position.set(0.38, 0.65, 0.16);
  blade.rotation.x = Math.PI / 10;
  const bladeEdge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.96, 0.03), solarMat);
  bladeEdge.position.copy(blade.position);
  bladeEdge.rotation.copy(blade.rotation);
  group.add(blade, bladeEdge);

  // Cloak
  const capeColor = isDark ? 0x2e1065 : (isLight ? 0xfffbeb : 0x020617);
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.65, 0.03), new THREE.MeshStandardMaterial({ color: capeColor, roughness: 0.6 }));
  cape.position.set(0, 0.48, -0.16);
  cape.rotation.x = -Math.PI / 16;
  group.add(cape);
}

// -------------------------------------------------------------
// 29B. CRISTAL ELEMENTAL (Fase 45 - Cristal da Luz & Cristal das Trevas)
// -------------------------------------------------------------
function buildCrystalMini(group: THREE.Group, variant: 'light' | 'dark') {
  const isLight = variant === 'light';
  const crystalColor = isLight ? 0xfacc15 : 0x9333ea;
  const emissiveColor = isLight ? 0xfef08a : 0x581c87;
  const ringColor = isLight ? 0xfffbeb : 0xc084fc;

  // Floating crystal base pedestal
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
  const baseGeo = new THREE.CylinderGeometry(0.26, 0.34, 0.12, 8);
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = 0.06;
  group.add(baseMesh);

  // Pillar prongs holding the crystal
  for (let i = 0; i < 4; i++) {
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.04), baseMat);
    const angle = (i * Math.PI) / 2;
    prong.position.set(Math.cos(angle) * 0.20, 0.16, Math.sin(angle) * 0.20);
    group.add(prong);
  }

  // Floating Octahedral Core Crystal
  const crystalMat = new THREE.MeshStandardMaterial({
    color: crystalColor,
    emissive: emissiveColor,
    emissiveIntensity: 1.8,
    metalness: 0.2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.92,
  });
  const crystalGeo = new THREE.OctahedronGeometry(0.24, 0);
  const crystal = new THREE.Mesh(crystalGeo, crystalMat);
  crystal.position.y = 0.54;
  crystal.scale.set(0.85, 1.45, 0.85);
  crystal.name = 'hoveringRune';
  group.add(crystal);

  // Rotating Runic Orbit Rings
  const ringMat = new THREE.MeshStandardMaterial({
    color: ringColor,
    emissive: ringColor,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.02, 6, 24), ringMat);
  ring1.position.y = 0.54;
  ring1.rotation.x = Math.PI / 4;
  ring1.name = 'auraRing';
  group.add(ring1);
}

// -------------------------------------------------------------
// 30. MALAKOR FINAL BOSS (Ato 5 Boss Supremo Final - Cosmic Chaos Deity)
// -------------------------------------------------------------
function buildMalakorFinalBossMini(group: THREE.Group) {
  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.18 });
  const crimsonArmor = new THREE.MeshStandardMaterial({ color: 0x881337, metalness: 0.8, roughness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
  const doomRed = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x4c0519,
    emissive: 0x881337,
    emissiveIntensity: 0.6,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });

  // Towering Armored Stance & Legs
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 8), obsidianMat);
  legL.position.set(-0.18, 0.28, 0);
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 8), obsidianMat);
  legR.position.set(0.18, 0.28, 0);
  group.add(legL, legR);

  // Imposing Regal Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.62, 10), obsidianMat);
  torso.position.y = 0.72;
  torso.castShadow = true;
  group.add(torso);

  // Central Singularity Core (Exposed on chest plate)
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), doomRed);
  core.position.set(0, 0.78, 0.2);
  core.name = 'spinningOrb';
  group.add(core);

  // Royal Imperial Kilt & Gold Trim
  const kilt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.42, 10), crimsonArmor);
  kilt.position.y = 0.48;
  group.add(kilt);

  // Horned Celestial Helm
  const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), obsidianMat);
  helm.position.y = 1.15;
  group.add(helm);

  // Menacing Red Visor Eye
  const eyeVisor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.06), doomRed);
  eyeVisor.position.set(0, 1.15, 0.18);
  group.add(eyeVisor);

  // 4 Grand Horns
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.58, 6), obsidianMat);
  hornL.position.set(-0.26, 1.48, 0.02);
  hornL.rotation.set(-Math.PI / 8, 0, Math.PI / 3);
  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.58, 6), obsidianMat);
  hornR.position.set(0.26, 1.48, 0.02);
  hornR.rotation.set(-Math.PI / 8, 0, -Math.PI / 3);
  group.add(hornL, hornR);

  // Floating Crown of Astral Shards (5 Shards hovering in a ring)
  const shardGroup = new THREE.Group();
  shardGroup.name = 'spinningOrb';
  shardGroup.position.y = 1.62;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 4), goldMat);
    shard.position.set(Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
    shardGroup.add(shard);
  }
  group.add(shardGroup);

  // 6 Grand Wings (Archangel of Apocalypse)
  const makeWingPair = (posY: number, spanX: number, angleZ: number, scaleY: number) => {
    const wPair = new THREE.Group();
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.04, scaleY, 0.85), wingMat);
    wL.position.set(-spanX, posY, -0.22);
    wL.rotation.set(Math.PI / 12, -Math.PI / 5, angleZ);
    const wR = new THREE.Mesh(new THREE.BoxGeometry(0.04, scaleY, 0.85), wingMat);
    wR.position.set(spanX, posY, -0.22);
    wR.rotation.set(Math.PI / 12, Math.PI / 5, -angleZ);
    wPair.add(wL, wR);
    return wPair;
  };
  group.add(makeWingPair(1.35, 0.62, Math.PI / 8, 1.1)); // Upper wings
  group.add(makeWingPair(1.05, 0.72, 0, 0.95)); // Middle wings
  group.add(makeWingPair(0.75, 0.58, -Math.PI / 8, 0.85)); // Lower wings

  // Floating Grand Ring of Fate (Behind Back)
  const ringOfFate = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 8, 32), goldMat);
  ringOfFate.position.set(0, 1.05, -0.28);
  ringOfFate.name = 'auraRing';
  group.add(ringOfFate);

  // 4 Armored Arms & Weapons:
  // Arm 1 (Upper Right): Blade of Ruin
  const bladeOfRuin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.22), obsidianMat);
  bladeOfRuin.position.set(0.56, 0.92, 0.28);
  bladeOfRuin.rotation.set(Math.PI / 8, 0, -Math.PI / 12);
  const bladeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.26, 0.04), doomRed);
  bladeGlow.position.copy(bladeOfRuin.position);
  bladeGlow.rotation.copy(bladeOfRuin.rotation);
  group.add(bladeOfRuin, bladeGlow);

  // Arm 2 (Upper Left): Scythe-Staff of Oblivion
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), goldMat);
  staff.position.set(-0.56, 0.95, 0.22);
  staff.rotation.set(Math.PI / 8, 0, Math.PI / 12);
  const blackOrb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), obsidianMat);
  blackOrb.position.set(-0.68, 1.65, 0.32);
  const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 16), doomRed);
  orbRing.position.copy(blackOrb.position);
  orbRing.name = 'spinningOrb';
  group.add(staff, blackOrb, orbRing);

  // Arm 3 (Lower Right): Channeling a Singularity Fireball
  const fireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), doomRed);
  fireOrb.position.set(0.42, 0.52, 0.35);
  fireOrb.name = 'spinningOrb';
  group.add(fireOrb);

  // Arm 4 (Lower Left): Clawed Void Gauntlet
  const claw = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.2), obsidianMat);
  claw.position.set(-0.42, 0.52, 0.35);
  group.add(claw);
}

// -------------------------------------------------------------
// Fallback Mini
// -------------------------------------------------------------
function buildFallbackMini(group: THREE.Group, unit: Unit) {
  const hex = parseInt(unit.color.replace('#', '0x'), 16) || 0x3b82f6;
  const mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.4, metalness: 0.3 });
  const capsule = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.38, 8, 10), mat);
  capsule.position.y = 0.36;
  group.add(capsule);
}

// -------------------------------------------------------------
// Training Dummies (Modo Treino)
// -------------------------------------------------------------
function buildTrainingDummyMini(group: THREE.Group, variant: 'standard' | 'armored' | 'mystic' = 'standard') {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.85, metalness: 0.1 });
  const strawMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.9, metalness: 0.05 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.8 });
  const mysticMat = new THREE.MeshStandardMaterial({
    color: 0x818cf8,
    emissive: 0x4f46e5,
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });

  // 1. Central Wood Post anchored to pedestal
  const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 0.75, 10);
  const post = new THREE.Mesh(postGeo, woodMat);
  post.position.y = 0.38;
  post.castShadow = true;
  group.add(post);

  // 2. Horizontal Crossbar (Arms)
  const crossGeo = new THREE.BoxGeometry(0.65, 0.08, 0.08);
  const cross = new THREE.Mesh(crossGeo, woodMat);
  cross.position.set(0, 0.48, 0);
  cross.castShadow = true;
  group.add(cross);

  // 3. Straw Torso Sack around post
  const torsoGeo = new THREE.CylinderGeometry(0.20, 0.16, 0.38, 12);
  const torso = new THREE.Mesh(torsoGeo, strawMat);
  torso.position.y = 0.40;
  torso.castShadow = true;
  group.add(torso);

  // 4. Rope Ties
  const ropeGeo = new THREE.TorusGeometry(0.18, 0.02, 6, 16);
  const ropeTop = new THREE.Mesh(ropeGeo, ropeMat);
  ropeTop.rotation.x = Math.PI / 2;
  ropeTop.position.y = 0.52;
  const ropeBottom = new THREE.Mesh(ropeGeo, ropeMat);
  ropeBottom.rotation.x = Math.PI / 2;
  ropeBottom.position.y = 0.26;
  group.add(ropeTop, ropeBottom);

  // 5. Head (Burlap / Straw sack)
  const headGeo = new THREE.SphereGeometry(0.13, 12, 10);
  const head = new THREE.Mesh(headGeo, strawMat);
  head.position.y = 0.68;
  head.castShadow = true;
  group.add(head);

  // Stitched Eyes (Dark X's)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.01), eyeMat);
  eyeL.position.set(-0.05, 0.68, 0.125);
  const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.01), eyeMat);
  eyeR.position.set(0.05, 0.68, 0.125);
  group.add(eyeL, eyeR);

  if (variant === 'standard') {
    // Red and White Target Bullseye on Torso
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

    const targetOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 20), redMat);
    targetOuter.rotation.x = Math.PI / 2;
    targetOuter.position.set(0, 0.40, 0.18);

    const targetWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.025, 18), whiteMat);
    targetWhite.rotation.x = Math.PI / 2;
    targetWhite.position.set(0, 0.40, 0.185);

    const targetCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), redMat);
    targetCenter.rotation.x = Math.PI / 2;
    targetCenter.position.set(0, 0.40, 0.19);

    group.add(targetOuter, targetWhite, targetCenter);
  } else if (variant === 'armored') {
    // Heavy Steel Plate and Pot Helm
    const chestPlateGeo = new THREE.CylinderGeometry(0.21, 0.17, 0.32, 10, 1, false, 0, Math.PI);
    const plate = new THREE.Mesh(chestPlateGeo, ironMat);
    plate.position.set(0, 0.41, 0.02);
    plate.rotation.y = Math.PI / 2;
    group.add(plate);

    const helmGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.16, 12);
    const helm = new THREE.Mesh(helmGeo, ironMat);
    helm.position.y = 0.72;
    group.add(helm);

    const slitGeo = new THREE.BoxGeometry(0.16, 0.02, 0.04);
    const slit = new THREE.Mesh(slitGeo, new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    slit.position.set(0, 0.71, 0.13);
    group.add(slit);
  } else if (variant === 'mystic') {
    // Glowing Runic Rings & Core
    const ringGeo = new THREE.TorusGeometry(0.28, 0.025, 8, 24);
    const ring = new THREE.Mesh(ringGeo, mysticMat);
    ring.rotation.x = Math.PI / 4;
    ring.position.set(0, 0.45, 0);
    group.add(ring);

    const ring2 = new THREE.Mesh(ringGeo, mysticMat);
    ring2.rotation.x = -Math.PI / 4;
    ring2.position.set(0, 0.45, 0);
    group.add(ring2);

    const runeCoreGeo = new THREE.OctahedronGeometry(0.08, 0);
    const runeCore = new THREE.Mesh(runeCoreGeo, mysticMat);
    runeCore.position.set(0, 0.42, 0.20);
    group.add(runeCore);
  }
}


// -------------------------------------------------------------
// Summoned Skeleton (Necromante)
// -------------------------------------------------------------
function buildSkeletonMini(group: THREE.Group) {
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7, metalness: 0.1 });
  const darkBoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
  const ragMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const swordMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.7 });

  // 1. Pelvis & Rags
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.12), ragMat);
  pelvis.position.y = 0.24;
  group.add(pelvis);

  // 2. Spine & Ribcage
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 8), darkBoneMat);
  spine.position.y = 0.35;
  group.add(spine);

  // Ribs (3 horizontal curved rings)
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.09 - i * 0.01, 0.018, 6, 12, Math.PI * 1.5), boneMat);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = Math.PI * 0.75;
    rib.position.set(0, 0.30 + i * 0.06, 0);
    group.add(rib);
  }

  // 3. Legs
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.22, 6), boneMat);
  legL.position.set(-0.07, 0.11, 0);
  group.add(legL);

  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.22, 6), boneMat);
  legR.position.set(0.07, 0.11, 0);
  group.add(legR);

  // 4. Skull (Head)
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), boneMat);
  skull.position.set(0, 0.54, 0);
  skull.scale.set(0.9, 1.05, 0.95);
  group.add(skull);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.08), darkBoneMat);
  jaw.position.set(0, 0.46, 0.04);
  group.add(jaw);

  // Glowing Eye Sockets
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
  eyeL.position.set(-0.04, 0.54, 0.09);
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
  eyeR.position.set(0.04, 0.54, 0.09);
  group.add(eyeR);

  // 5. Arms & Weapon
  // Left arm
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.20, 6), boneMat);
  armL.rotation.z = Math.PI / 8;
  armL.position.set(-0.16, 0.36, 0.02);
  group.add(armL);

  // Right arm holding rusty bone sword
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.20, 6), boneMat);
  armR.rotation.z = -Math.PI / 6;
  armR.position.set(0.16, 0.36, 0.02);
  group.add(armR);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 0.015), swordMat);
  blade.position.set(0.24, 0.44, 0.10);
  blade.rotation.x = Math.PI / 6;
  group.add(blade);
}


function buildOmnimageMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x2e1065, roughness: 0.6 }); // Deep cosmic violet
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xd946ef, emissive: 0xa21caf, emissiveIntensity: 0.6, roughness: 0.3 }); // Prismatic fuchsia
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5d0c5, roughness: 0.6 });
  const staffWoodMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.7 });

  // Floating Robe Bottom
  const skirtGeo = new THREE.CylinderGeometry(0.24, 0.32, 0.44, 12);
  const skirt = new THREE.Mesh(skirtGeo, robeMat);
  skirt.position.y = 0.22;
  skirt.castShadow = true;
  group.add(skirt);

  // Robe Trim Ring
  const trimGeo = new THREE.TorusGeometry(0.28, 0.02, 6, 16);
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 0.05;
  group.add(trim);

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.35, 10);
  const torso = new THREE.Mesh(torsoGeo, robeMat);
  torso.position.y = 0.54;
  torso.castShadow = true;
  group.add(torso);

  // Golden Amulet / Star Crest
  const starGeo = new THREE.OctahedronGeometry(0.06, 0);
  const star = new THREE.Mesh(starGeo, goldMat);
  star.position.set(0, 0.62, 0.16);
  group.add(star);

  // Head
  const headGeo = new THREE.SphereGeometry(0.12, 12, 10);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.82;
  head.castShadow = true;
  group.add(head);

  // Pointed Wizard Hat with Wide Brim
  const hatBrimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.03, 16);
  const hatBrim = new THREE.Mesh(hatBrimGeo, robeMat);
  hatBrim.position.y = 0.88;
  group.add(hatBrim);

  const hatConeGeo = new THREE.ConeGeometry(0.18, 0.38, 12);
  const hatCone = new THREE.Mesh(hatConeGeo, robeMat);
  hatCone.position.set(0, 1.08, -0.04);
  hatCone.rotation.x = -0.15;
  hatCone.castShadow = true;
  group.add(hatCone);

  const hatRibbonGeo = new THREE.TorusGeometry(0.18, 0.02, 6, 16);
  const hatRibbon = new THREE.Mesh(hatRibbonGeo, trimMat);
  hatRibbon.rotation.x = Math.PI / 2;
  hatRibbon.position.y = 0.90;
  group.add(hatRibbon);

  // Staff in Right Hand
  const staffGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8);
  const staff = new THREE.Mesh(staffGeo, staffWoodMat);
  staff.position.set(0.32, 0.58, 0.12);
  staff.rotation.z = -0.10;
  staff.castShadow = true;
  group.add(staff);

  // Staff Head: Prismatic Core
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xd946ef,
    emissiveIntensity: 1.2,
    roughness: 0.1,
  });
  const coreGeo = new THREE.OctahedronGeometry(0.08, 0);
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.set(0.38, 1.16, 0.12);
  group.add(core);

  // 4 Orbiting Mini-Orbs on Staff (Fire, Ice, Wind, Lightning)
  const elementColors = [0xef4444, 0x38bdf8, 0x10b981, 0xfacc15];
  elementColors.forEach((color, i) => {
    const orbMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.0 });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), orbMat);
    const angle = (i * Math.PI) / 2;
    orb.position.set(
      0.38 + Math.cos(angle) * 0.14,
      1.16 + (i % 2 === 0 ? 0.03 : -0.03),
      0.12 + Math.sin(angle) * 0.14
    );
    orb.name = 'spinningOrb';
    group.add(orb);
  });
}

// ============================================================================
// DRAGONOID MINIATURE (Combatente Dracônico Híbrido & Chamas Ancestrais)


// ============================================================================
// CARTOMANTE MINIATURE (Mística do Tarot & Arcanos Maiores)
// ============================================================================
function buildCartomanteMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.6 }); // Deep mystic violet
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.4, roughness: 0.3 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.7 });
  const cardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xc084fc, emissiveIntensity: 0.5, roughness: 0.2 });

  // Floating Robe Bottom
  const skirtGeo = new THREE.CylinderGeometry(0.22, 0.34, 0.46, 12);
  const skirt = new THREE.Mesh(skirtGeo, robeMat);
  skirt.position.y = 0.23;
  skirt.castShadow = true;
  group.add(skirt);

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.34, 10);
  const torso = new THREE.Mesh(torsoGeo, robeMat);
  torso.position.y = 0.54;
  torso.castShadow = true;
  group.add(torso);

  // Mystic Sash & Amulet
  const sashGeo = new THREE.TorusGeometry(0.20, 0.02, 6, 14);
  const sash = new THREE.Mesh(sashGeo, trimMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.42;
  group.add(sash);

  // Head
  const headGeo = new THREE.SphereGeometry(0.12, 12, 10);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.80;
  head.castShadow = true;
  group.add(head);

  // Star Veil / Cowl
  const cowlGeo = new THREE.ConeGeometry(0.22, 0.30, 10);
  const cowl = new THREE.Mesh(cowlGeo, robeMat);
  cowl.position.set(0, 0.96, -0.04);
  cowl.rotation.x = -0.2;
  group.add(cowl);

  // 4 Floating Tarot Cards orbiting the Cartomante
  for (let i = 0; i < 4; i++) {
    const cardGeo = new THREE.BoxGeometry(0.08, 0.13, 0.01);
    const card = new THREE.Mesh(cardGeo, cardMat);
    const angle = (i * Math.PI) / 2;
    card.position.set(Math.cos(angle) * 0.36, 0.65 + (i % 2 === 0 ? 0.08 : -0.05), Math.sin(angle) * 0.36);
    card.rotation.y = -angle + Math.PI / 4;
    card.castShadow = true;
    group.add(card);
  }
}

// ============================================================================
// CEIFADOR MINIATURE (Ceifador de Almas com Foice Espectral)
// ============================================================================
function buildCeifadorMini(group: THREE.Group) {
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }); // Abyssal black
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.9 });
  const soulEyeMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.5 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.5 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.2 });
  const bladeGlowMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.8 });

  // Tattered Shroud / Cloak
  const shroudGeo = new THREE.CylinderGeometry(0.20, 0.36, 0.52, 10);
  const shroud = new THREE.Mesh(shroudGeo, cloakMat);
  shroud.position.y = 0.26;
  shroud.castShadow = true;
  group.add(shroud);

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.36, 8);
  const torso = new THREE.Mesh(torsoGeo, cloakMat);
  torso.position.y = 0.58;
  torso.castShadow = true;
  group.add(torso);

  // Deep Hood
  const hoodGeo = new THREE.SphereGeometry(0.16, 10, 10);
  const hood = new THREE.Mesh(hoodGeo, cloakMat);
  hood.position.y = 0.82;
  group.add(hood);

  // Shadow Face Opening
  const faceVoidGeo = new THREE.SphereGeometry(0.12, 8, 8);
  const faceVoid = new THREE.Mesh(faceVoidGeo, innerMat);
  faceVoid.position.set(0, 0.81, 0.07);
  group.add(faceVoid);

  // Twin Glowing Soul Eyes
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), soulEyeMat);
  eyeL.position.set(-0.04, 0.82, 0.17);
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), soulEyeMat);
  eyeR.position.set(0.04, 0.82, 0.17);
  group.add(eyeR);

  // Colossal Curved Scythe
  const poleGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.25, 8);
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.set(0.35, 0.62, 0.1);
  pole.rotation.z = -0.15;
  pole.castShadow = true;
  group.add(pole);

  // Scythe Blade Arc
  const bladeGeo = new THREE.TorusGeometry(0.32, 0.035, 6, 12, Math.PI * 0.7);
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.position.set(0.48, 1.18, 0.1);
  blade.rotation.z = -Math.PI * 0.65;
  blade.castShadow = true;
  group.add(blade);

  // Glowing Soul Edge
  const edgeGeo = new THREE.TorusGeometry(0.34, 0.015, 4, 12, Math.PI * 0.65);
  const edge = new THREE.Mesh(edgeGeo, bladeGlowMat);
  edge.position.set(0.48, 1.18, 0.1);
  edge.rotation.z = -Math.PI * 0.65;
  group.add(edge);
}

// ============================================================================
// INVOCADOR MINIATURE (Comandante de Feras & Espírito Místico)
// ============================================================================
function buildInvocadorMini(group: THREE.Group) {
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.6 }); // Deep forest green
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x059669, emissiveIntensity: 0.5, roughness: 0.3 });
  const staffWood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  const orbMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x34d399, emissiveIntensity: 1.2 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.7 });

  // Robe Base
  const skirtGeo = new THREE.CylinderGeometry(0.22, 0.32, 0.45, 10);
  const skirt = new THREE.Mesh(skirtGeo, coatMat);
  skirt.position.y = 0.225;
  skirt.castShadow = true;
  group.add(skirt);

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.17, 0.22, 0.35, 8);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 0.54;
  torso.castShadow = true;
  group.add(torso);

  // Head
  const headGeo = new THREE.SphereGeometry(0.12, 10, 10);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.y = 0.80;
  head.castShadow = true;
  group.add(head);

  // Shamanic Antler / Horned Circlet
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), trimMat);
  hornL.position.set(-0.12, 0.94, -0.02);
  hornL.rotation.z = 0.4;
  group.add(hornL);

  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), trimMat);
  hornR.position.set(0.12, 0.94, -0.02);
  hornR.rotation.z = -0.4;
  group.add(hornR);

  // Summoner Staff
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.1, 8), staffWood);
  staff.position.set(0.32, 0.55, 0.15);
  staff.castShadow = true;
  group.add(staff);

  // Floating Astral Orb on staff top
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), orbMat);
  orb.position.set(0.32, 1.15, 0.15);
  group.add(orb);
}

// ============================================================================
// ALQUIMISTA MINIATURE (Cientista de Reagentes & Frascos Químicos)
// ============================================================================
function buildAlquimistaMini(group: THREE.Group) {
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }); // Leather brown
  const apronMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 }); // Amber apron
  const goggleBrass = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.3 });
  const goggleLens = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 0.9 });
  const potionGlass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.6 });
  const potionFluid = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.0 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.7 });

  // Legs / Boots
  const bootL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.3, 8), coatMat);
  bootL.position.set(-0.11, 0.15, 0);
  group.add(bootL);

  const bootR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.3, 8), coatMat);
  bootR.position.set(0.11, 0.15, 0);
  group.add(bootR);

  // Torso & Chemical Apron
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 8), coatMat);
  torso.position.y = 0.52;
  torso.castShadow = true;
  group.add(torso);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.30, 0.03), apronMat);
  apron.position.set(0, 0.48, 0.16);
  group.add(apron);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), skinMat);
  head.position.y = 0.78;
  group.add(head);

  // Steampunk Goggles on forehead
  const goggleL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), goggleBrass);
  goggleL.rotation.x = Math.PI / 2;
  goggleL.position.set(-0.06, 0.84, 0.11);
  group.add(goggleL);

  const lensL = new THREE.Mesh(new THREE.CircleGeometry(0.032, 8), goggleLens);
  lensL.position.set(-0.06, 0.84, 0.135);
  group.add(lensL);

  const goggleR = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), goggleBrass);
  goggleR.rotation.x = Math.PI / 2;
  goggleR.position.set(0.06, 0.84, 0.11);
  group.add(goggleR);

  const lensR = new THREE.Mesh(new THREE.CircleGeometry(0.032, 8), goggleLens);
  lensR.position.set(0.06, 0.84, 0.135);
  group.add(lensR);

  // Chemical Flask in Right Hand
  const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), potionGlass);
  flaskNeck.position.set(0.30, 0.58, 0.18);
  group.add(flaskNeck);

  const flaskBody = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), potionGlass);
  flaskBody.position.set(0.30, 0.49, 0.18);
  group.add(flaskBody);

  const flaskLiquid = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), potionFluid);
  flaskLiquid.position.set(0.30, 0.48, 0.18);
  group.add(flaskLiquid);
}

// ============================================================================
// DANÇARINA DO TEMPO MINIATURE (Floretes Gêmeos: Vermelho e Preto)
// Prima Ballerina das Lâminas Temporais & Dança dos Dois Tempos
// ============================================================================
function buildDancarinaTempoMini(group: THREE.Group) {
  // Materiais refinados de alta fidelidade
  const dressRed = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45 }); // Carmesim nobre
  const dressBrightRed = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.4 }); // Carmesim vivo
  const dressBlack = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.55 }); // Ébano suave
  const goldAccents = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 }); // Ouro polido
  const rapierRedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.9,
    metalness: 0.95,
    roughness: 0.15,
  }); // Florete Vermelho (O Futuro)
  const rapierBlackMat = new THREE.MeshStandardMaterial({
    color: 0x09090b,
    emissive: 0x312e81,
    emissiveIntensity: 0.5,
    metalness: 0.95,
    roughness: 0.15,
  }); // Florete Preto (O Passado)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.65 }); // Pele suave
  const hairBlack = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 }); // Cabelo ébano sedoso
  const balletTightsMat = new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.7 }); // Meia-calça de bailarina
  const pointeShoeMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.35, metalness: 0.2 }); // Sapatilhas de ponta carmesim
  const ribbonCrimson = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 }); // Fitas de cetim
  const temporalGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    metalness: 0.8,
    roughness: 0.2,
  }); // Aro temporal e mostradores

  // 1. AURA TEMPORAL DE BASE (Aro do Relógio com Marcadores Cardeais)
  const chronoRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.015, 6, 24), temporalGlowMat);
  chronoRing.rotation.x = Math.PI / 2;
  chronoRing.position.y = 0.02;
  group.add(chronoRing);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.02), goldAccents);
    tick.position.set(Math.cos(angle) * 0.32, 0.02, Math.sin(angle) * 0.32);
    tick.rotation.y = -angle;
    group.add(tick);
  }

  // 2. PERNAS E SAPATILHAS DE PONTA (Postura Elegante de Balé)
  // Perna Esquerda (Perna de sustentação em Relevé / Ponta)
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.20, 6, 8), balletTightsMat);
  legL.position.set(-0.06, 0.17, 0);
  legL.castShadow = true;
  group.add(legL);

  const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.08), pointeShoeMat);
  shoeL.position.set(-0.06, 0.04, 0.01);
  shoeL.castShadow = true;
  group.add(shoeL);

  const ribbonL1 = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.007, 4, 12), ribbonCrimson);
  ribbonL1.rotation.x = Math.PI / 2.2;
  ribbonL1.position.set(-0.06, 0.08, 0);
  group.add(ribbonL1);

  const ribbonL2 = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.007, 4, 12), ribbonCrimson);
  ribbonL2.rotation.x = Math.PI / 1.8;
  ribbonL2.position.set(-0.06, 0.12, 0);
  group.add(ribbonL2);

  // Perna Direita (Levantada em Retiré / Cou-de-pied gracioso)
  const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 6, 8), balletTightsMat);
  legR.position.set(0.075, 0.19, -0.01);
  legR.rotation.z = -0.32;
  legR.rotation.x = -0.15;
  legR.castShadow = true;
  group.add(legR);

  const shoeR = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.065, 0.075), pointeShoeMat);
  shoeR.position.set(0.035, 0.09, 0.02);
  shoeR.rotation.z = 0.2;
  shoeR.rotation.x = 0.25;
  shoeR.castShadow = true;
  group.add(shoeR);

  const ribbonR1 = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.007, 4, 12), ribbonCrimson);
  ribbonR1.rotation.x = Math.PI / 2;
  ribbonR1.rotation.z = -0.32;
  ribbonR1.position.set(0.075, 0.16, -0.01);
  group.add(ribbonR1);

  // 3. TUTÚ DE BAILARINA RODADO EM CAMADAS
  // Babado interior de renda negra
  const tutuUnder = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.27, 0.06, 16), dressBlack);
  tutuUnder.position.y = 0.30;
  tutuUnder.castShadow = true;
  group.add(tutuUnder);

  // Tutu principal carmesim com babados volumosos
  const tutuMain = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.33, 0.08, 16), dressRed);
  tutuMain.position.y = 0.34;
  tutuMain.rotation.z = 0.04;
  tutuMain.castShadow = true;
  group.add(tutuMain);

  // Borda carmesim vivo com franzido
  const tutuRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 6, 20), dressBrightRed);
  tutuRim.rotation.x = Math.PI / 2;
  tutuRim.rotation.y = 0.04;
  tutuRim.position.y = 0.33;
  group.add(tutuRim);

  // Filigrana dourada bordada no tutu
  const tutuGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.012, 4, 16), goldAccents);
  tutuGoldTrim.rotation.x = Math.PI / 2;
  tutuGoldTrim.position.y = 0.36;
  group.add(tutuGoldTrim);

  // Cintura ajustada e cinto com fivela dourada
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 14), dressBlack);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.39;
  group.add(belt);

  const buckle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 8), goldAccents);
  buckle.rotation.x = Math.PI / 2;
  buckle.position.set(0, 0.39, 0.13);
  group.add(buckle);

  // 4. CORPETE / COLÃ DE BALÉ & DECOTE CORAÇÃO
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.11, 0.21, 10), dressBlack);
  bodice.position.y = 0.49;
  bodice.castShadow = true;
  group.add(bodice);

  const corsetFront = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.17, 0.035), dressRed);
  corsetFront.position.set(0, 0.49, 0.10);
  group.add(corsetFront);

  const corsetLaceL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.15, 0.038), goldAccents);
  corsetLaceL.position.set(-0.038, 0.49, 0.10);
  group.add(corsetLaceL);

  const corsetLaceR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.15, 0.038), goldAccents);
  corsetLaceR.position.set(0.038, 0.49, 0.10);
  group.add(corsetLaceR);

  // Colo e pescoço de bailarina
  const chestUpper = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), skinMat);
  chestUpper.scale.set(1.15, 0.6, 0.8);
  chestUpper.position.set(0, 0.58, 0.02);
  group.add(chestUpper);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.085, 8), skinMat);
  neck.position.y = 0.645;
  group.add(neck);

  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.007, 4, 12), dressBlack);
  choker.rotation.x = Math.PI / 2;
  choker.position.y = 0.645;
  group.add(choker);

  const chokerGem = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), goldAccents);
  chokerGem.position.set(0, 0.645, 0.048);
  group.add(chokerGem);

  // 5. BRAÇOS EM PORT DE BRAS & FLORETES GÊMEOS
  // Braço Direito (Futuro - Estendido gracioso à frente com Florete Vermelho)
  const shoulderR = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), dressRed);
  shoulderR.position.set(0.145, 0.575, 0.02);
  group.add(shoulderR);

  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 6), dressBlack);
  armR.position.set(0.22, 0.53, 0.08);
  armR.rotation.z = -Math.PI / 4.5;
  armR.rotation.x = Math.PI / 5;
  group.add(armR);

  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), skinMat);
  handR.position.set(0.29, 0.465, 0.17);
  group.add(handR);

  // Guarda em taça dourada do Florete Vermelho
  const cupR = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), goldAccents);
  cupR.scale.set(0.9, 0.9, 0.7);
  cupR.position.set(0.31, 0.48, 0.21);
  group.add(cupR);

  // Lâmina incisiva do Florete Vermelho do Futuro
  const bladeR = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, 0.56, 8), rapierRedMat);
  bladeR.position.set(0.35, 0.64, 0.36);
  bladeR.rotation.x = Math.PI / 3.3;
  bladeR.rotation.z = -0.22;
  bladeR.castShadow = true;
  group.add(bladeR);

  const pommelR = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), goldAccents);
  pommelR.position.set(0.27, 0.42, 0.13);
  group.add(pommelR);

  // Braço Esquerdo (Passado - Erguido no alto em 5ª posição de balé com Florete Preto)
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), dressRed);
  shoulderL.position.set(-0.145, 0.575, 0.02);
  group.add(shoulderL);

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 6), dressBlack);
  armL.position.set(-0.20, 0.655, 0.04);
  armL.rotation.z = Math.PI / 3.2;
  armL.rotation.x = -Math.PI / 10;
  group.add(armL);

  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), skinMat);
  handL.position.set(-0.25, 0.74, 0.06);
  group.add(handL);

  // Guarda em taça dourada do Florete Preto
  const cupL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), goldAccents);
  cupL.scale.set(0.9, 0.9, 0.7);
  cupL.position.set(-0.27, 0.76, 0.08);
  group.add(cupL);

  // Lâmina do Florete Preto do Passado
  const bladeL = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, 0.56, 8), rapierBlackMat);
  bladeL.position.set(-0.34, 0.93, 0.16);
  bladeL.rotation.x = -Math.PI / 4;
  bladeL.rotation.z = Math.PI / 3.6;
  bladeL.castShadow = true;
  group.add(bladeL);

  const pommelL = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), goldAccents);
  pommelL.position.set(-0.22, 0.69, 0.03);
  group.add(pommelL);

  // 6. CABEÇA, PENTEADO COMPLETO DE BAILARINA E DIADEMA TEMPORAL
  // Cabeça
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), skinMat);
  head.position.set(0, 0.74, 0.01);
  head.castShadow = true;
  group.add(head);

  // Calota Capilar Completa (Cobre topo, laterais e nuca para nunca ficar careca)
  const hairBase = new THREE.Mesh(new THREE.SphereGeometry(0.114, 16, 14), hairBlack);
  hairBase.position.set(0, 0.755, -0.01);
  hairBase.scale.set(1.02, 1.04, 1.08);
  group.add(hairBase);

  // Franja elegante repartida de lado emoldurando o rosto
  const bangs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.108, 0.05, 12, 1, false, 0, Math.PI),
    hairBlack
  );
  bangs.rotation.x = -Math.PI / 2.7;
  bangs.position.set(0, 0.79, 0.06);
  group.add(bangs);

  // Coque alto clássico de bailarina esculpido na coroa
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 12), hairBlack);
  bun.position.set(0, 0.855, -0.06);
  bun.scale.set(1.1, 0.9, 1.0);
  group.add(bun);

  // Rede/filigrana dourada envolvendo o coque
  const bunFiligree = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.010, 6, 16), goldAccents);
  bunFiligree.rotation.x = Math.PI / 3;
  bunFiligree.position.set(0, 0.845, -0.05);
  group.add(bunFiligree);

  // Fita carmesim amarrando o coque de bailarina
  const bunRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.053, 0.012, 6, 12), ribbonCrimson);
  bunRibbon.rotation.x = Math.PI / 2.5;
  bunRibbon.position.set(0, 0.825, -0.04);
  group.add(bunRibbon);

  // Mechas longas onduladas esvoaçantes nas laterais (movimento do rodopio)
  const lockL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.035, 0.34, 8), hairBlack);
  lockL.position.set(-0.11, 0.64, -0.05);
  lockL.rotation.z = 0.36;
  lockL.rotation.x = -0.22;
  group.add(lockL);

  const lockL2 = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.024, 0.24, 6), hairBlack);
  lockL2.position.set(-0.15, 0.51, -0.07);
  lockL2.rotation.z = 0.52;
  group.add(lockL2);

  const lockR = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.038, 0.36, 8), hairBlack);
  lockR.position.set(0.11, 0.63, -0.04);
  lockR.rotation.z = -0.30;
  lockR.rotation.x = -0.18;
  group.add(lockR);

  const lockR2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.025, 0.25, 6), hairBlack);
  lockR2.position.set(0.16, 0.49, -0.05);
  lockR2.rotation.z = -0.46;
  group.add(lockR2);

  // Diadema / Tiara Dourada de Bailarina
  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.011, 4, 14), goldAccents);
  tiara.rotation.x = Math.PI / 3.2;
  tiara.position.set(0, 0.805, 0.04);
  group.add(tiara);

  const tiaraPeak = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.055, 4), goldAccents);
  tiaraPeak.position.set(0, 0.845, 0.058);
  tiaraPeak.rotation.x = -0.15;
  group.add(tiaraPeak);

  const tiaraRuby = new THREE.Mesh(new THREE.OctahedronGeometry(0.020, 0), rapierRedMat);
  tiaraRuby.position.set(0, 0.835, 0.072);
  group.add(tiaraRuby);

  // Olhos Heterocromáticos Temporais
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), temporalGlowMat);
  eyeL.position.set(-0.036, 0.75, 0.096);
  group.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.019, 8, 8), rapierRedMat);
  eyeR.position.set(0.036, 0.75, 0.096);
  group.add(eyeR);

  // 7. FITAS TEMPORAIS EM ESPIRAL (Dinâmica de Pirueta da Dança)
  const ribbonSpiral1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.015, 6, 20), ribbonCrimson);
  ribbonSpiral1.rotation.x = Math.PI / 2.6;
  ribbonSpiral1.rotation.y = 0.35;
  ribbonSpiral1.position.set(0.04, 0.46, 0);
  group.add(ribbonSpiral1);

  const ribbonSpiral2 = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.013, 6, 20), dressBrightRed);
  ribbonSpiral2.rotation.x = Math.PI / 1.7;
  ribbonSpiral2.rotation.z = -0.38;
  ribbonSpiral2.position.set(-0.02, 0.27, 0);
  group.add(ribbonSpiral2);
}

// -------------------------------------------------------------
// Summoned Astral Rabbit (Coelho Lunar do Invocador)
// -------------------------------------------------------------
function buildAstralRabbitMini(group: THREE.Group) {
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.2,
    roughness: 0.35,
  });
  const pinkMat = new THREE.MeshStandardMaterial({
    color: 0xf472b6,
    emissive: 0xdb2777,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const healCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });
  const shieldRingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });

  // Hind Paws
  for (const side of [-1, 1]) {
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.16), furMat);
    paw.position.set(side * 0.1, 0.05, 0.02);
    group.add(paw);
  }

  // Plump Rabbit Body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), furMat);
  body.scale.set(0.95, 1.05, 1.15);
  body.position.set(0, 0.22, -0.02);
  group.add(body);

  // Fluffy Cotton Tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), furMat);
  tail.position.set(0, 0.2, -0.22);
  group.add(tail);

  // Rabbit Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), furMat);
  head.scale.set(1.0, 0.95, 1.05);
  head.position.set(0, 0.42, 0.06);
  group.add(head);

  // Cute Pink Nose & Glowing Eyes
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), pinkMat);
  nose.position.set(0, 0.41, 0.2);
  group.add(nose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pinkMat);
    eye.position.set(side * 0.055, 0.45, 0.17);
    group.add(eye);
  }

  // Long Lunar Rabbit Ears
  for (const side of [-1, 1]) {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.065, 0.56, 0.04);
    earGroup.rotation.set(-0.12, 0, -side * 0.18);

    const outerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.22, 6, 10), furMat);
    outerEar.scale.set(1.0, 1.0, 0.55);
    earGroup.add(outerEar);

    const innerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.16, 6, 8), pinkMat);
    innerEar.scale.set(1.0, 1.0, 0.4);
    innerEar.position.z = 0.015;
    earGroup.add(innerEar);

    group.add(earGroup);
  }

  // Floating Healing Gem & Shield Halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 24), shieldRingMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 0.3, 0);
  group.add(halo);

  const healGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), healCrystalMat);
  healGem.position.set(0, 0.78, 0.04);
  group.add(healGem);
}

// -------------------------------------------------------------
// Secret Mini-Boss: Fantasma do Tempo (Fase Temporal 5)
// -------------------------------------------------------------
function buildTimePhantomBossMini(group: THREE.Group) {
  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.85,
    roughness: 0.2,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x1e293b,
    emissiveIntensity: 0.3,
    roughness: 0.6,
  });
  const clockGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.85,
    metalness: 0.9,
    roughness: 0.15,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });

  // Ethereal Swirling Tail / Lower Shroud
  const shroud = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 10), cloakMat);
  shroud.position.set(0, 0.32, 0);
  shroud.rotation.z = Math.PI;
  group.add(shroud);

  // Spectral Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.36, 10), ghostMat);
  torso.position.set(0, 0.52, 0);
  group.add(torso);

  // Hooded Head
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), cloakMat);
  hood.position.set(0, 0.78, 0);
  group.add(hood);

  // Glowing Clockwork Eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), crimsonMat);
    eye.position.set(side * 0.05, 0.78, 0.13);
    group.add(eye);
  }

  // Giant Astral Clock Halo Behind Back
  const clockRing = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.022, 8, 24), clockGoldMat);
  clockRing.position.set(0, 0.64, -0.14);
  group.add(clockRing);

  const hand1 = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.02), clockGoldMat);
  hand1.position.set(0.05, 0.72, -0.13);
  hand1.rotation.z = -Math.PI / 5;
  group.add(hand1);

  const hand2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.2, 0.02), crimsonMat);
  hand2.position.set(-0.06, 0.68, -0.13);
  hand2.rotation.z = Math.PI / 3;
  group.add(hand2);

  // Pendulum Scythe in Right Hand
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.75, 8), clockGoldMat);
  staff.position.set(0.24, 0.52, 0.08);
  group.add(staff);

  const scytheBlade = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 16, Math.PI), ghostMat);
  scytheBlade.position.set(0.24, 0.88, 0.12);
  scytheBlade.rotation.z = -Math.PI / 3;
  group.add(scytheBlade);
}

// -------------------------------------------------------------
// Secret Final Boss: Verme Cósmico Devorador do Tempo (Fase Temporal 10)
// -------------------------------------------------------------
function buildCosmicTimeWormBossMini(group: THREE.Group) {
  const cosmicBodyMat = new THREE.MeshStandardMaterial({
    color: 0x311042,
    emissive: 0x581c87,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.5,
  });
  const crimsonRingMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xef4444,
    emissiveIntensity: 1.1,
    roughness: 0.2,
    metalness: 0.4,
  });
  const goldClockMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    metalness: 0.9,
    roughness: 0.15,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfecdd3,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });

  // Temporal Rift Base
  const riftBase = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 10, 28), crimsonRingMat);
  riftBase.rotation.x = Math.PI / 2;
  riftBase.position.y = 0.05;
  group.add(riftBase);

  // Coiling Segmented Cosmic Worm Body
  const segments = [
    { x: -0.14, y: 0.16, z: -0.12, r: 0.22 },
    { x: 0.12, y: 0.30, z: -0.10, r: 0.21 },
    { x: 0.14, y: 0.46, z: 0.02, r: 0.20 },
    { x: -0.06, y: 0.62, z: 0.05, r: 0.19 },
    { x: 0.0, y: 0.78, z: 0.10, r: 0.21 },
  ];

  segments.forEach((seg, idx) => {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(seg.r, 14, 14), cosmicBodyMat);
    sphere.position.set(seg.x, seg.y, seg.z);
    group.add(sphere);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(seg.r * 1.02, 0.018, 8, 20),
      idx % 2 === 0 ? crimsonRingMat : goldClockMat
    );
    ring.position.set(seg.x, seg.y, seg.z);
    ring.rotation.x = Math.PI / 3;
    group.add(ring);
  });

  // Devouring Maw at the top segment
  const mawRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 10, 20), crimsonRingMat);
  mawRim.position.set(0, 0.80, 0.26);
  group.add(mawRim);

  // Ring of Crystalline Fang Teeth
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), toothMat);
    fang.position.set(Math.cos(a) * 0.13, 0.80 + Math.sin(a) * 0.13, 0.28);
    fang.rotation.x = Math.PI / 2;
    group.add(fang);
  }

  // Giant Cronos Clock Halo Crown behind the Worm
  const crownClock = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.024, 8, 28), goldClockMat);
  crownClock.position.set(0, 0.72, -0.18);
  group.add(crownClock);

  const glow = new THREE.PointLight(0xef4444, 1.5, 3.0);
  glow.position.set(0, 0.8, 0.3);
  group.add(glow);
}

// -------------------------------------------------------------
// Exclusive Normal Monster 1: Guardião do Relógio (Clockwork Guardian)
// -------------------------------------------------------------
function buildClockworkGuardianMini(group: THREE.Group) {
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.8, roughness: 0.35 });
  const clockGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.4,
    metalness: 0.9,
    roughness: 0.2,
  });
  const crimsonEyeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Heavy Brass Legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.32, 0.15), brassMat);
    leg.position.set(side * 0.14, 0.16, 0);
    leg.castShadow = true;
    group.add(leg);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.19), darkIronMat);
    boot.position.set(side * 0.14, 0.04, 0.02);
    group.add(boot);
  }

  // Heavy Torso with Central Clock Face
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 10), darkIronMat);
  torso.position.y = 0.48;
  torso.castShadow = true;
  group.add(torso);

  // Clock Face on Chest
  const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), clockGoldMat);
  clockFace.position.set(0, 0.52, 0.18);
  clockFace.rotation.x = Math.PI / 2;
  group.add(clockFace);

  // Clock Hands on Chest
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.09, 0.01), darkIronMat);
  hand.position.set(0.02, 0.54, 0.20);
  hand.rotation.z = Math.PI / 4;
  group.add(hand);

  // Heavy Cog Pauldrons
  for (const side of [-1, 1]) {
    const cogPauldron = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 8), brassMat);
    cogPauldron.position.set(side * 0.30, 0.62, 0);
    cogPauldron.rotation.z = Math.PI / 2;
    group.add(cogPauldron);
  }

  // Visored Automaton Helm
  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.20, 0.19), brassMat);
  helm.position.set(0, 0.78, 0);
  group.add(helm);

  // Glowing Red Slit Eye
  const eyeSlit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.02), crimsonEyeMat);
  eyeSlit.position.set(0, 0.78, 0.10);
  group.add(eyeSlit);

  // Pendulum Halberd Weapon (Right Hand)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 6), darkIronMat);
  shaft.position.set(0.34, 0.52, 0.12);
  group.add(shaft);

  const pendulumBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.04, 0.22, 6), clockGoldMat);
  pendulumBlade.position.set(0.34, 0.98, 0.12);
  pendulumBlade.rotation.z = Math.PI / 6;
  group.add(pendulumBlade);
}

// -------------------------------------------------------------
// Exclusive Normal Monster 2: Tecelão do Tempo (Time Weaver)
// -------------------------------------------------------------
function buildTimeWeaverMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x581c87, roughness: 0.6 });
  const crimsonTrim = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.4, roughness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.5,
    metalness: 0.9,
  });
  const glowEyeMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.8,
  });

  // Flowing Lower Robe (Cone)
  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.60, 10), robeMat);
  robe.position.y = 0.30;
  group.add(robe);

  // Torso with Crimson Stole
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.35, 8), robeMat);
  torso.position.y = 0.55;
  group.add(torso);

  const stole = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.04), crimsonTrim);
  stole.position.set(0, 0.55, 0.12);
  group.add(stole);

  // Deep Hood
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), robeMat);
  hood.position.set(0, 0.80, 0);
  group.add(hood);

  // Glowing Golden Eyes inside Hood
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), glowEyeMat);
    eye.position.set(side * 0.045, 0.80, 0.11);
    group.add(eye);
  }

  // Floating Ticking Clock Hands Orbiting Shoulders
  const clockOrb = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.015, 6, 16), goldMat);
  clockOrb.position.set(0, 0.65, 0);
  clockOrb.rotation.x = Math.PI / 3;
  group.add(clockOrb);

  // Hourglass Staff (Right Hand)
  const staffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.95, 6), goldMat);
  staffShaft.position.set(0.26, 0.48, 0.12);
  group.add(staffShaft);

  // Hourglass on Top of Staff
  const hgTop = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.07, 6), goldMat);
  hgTop.position.set(0.26, 0.96, 0.12);
  const hgBottom = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.07, 6), goldMat);
  hgBottom.position.set(0.26, 0.90, 0.12);
  hgBottom.rotation.x = Math.PI;
  group.add(hgTop, hgBottom);
}

// -------------------------------------------------------------
// Exclusive Normal Monster 3: Autômato de Engrenagens (Gear Automaton)
// -------------------------------------------------------------
function buildGearAutomatonMini(group: THREE.Group) {
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.9, roughness: 0.2 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.8, roughness: 0.3 });
  const amberEye = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.4,
  });

  // Copper Strut Legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.30, 6), steelMat);
    leg.position.set(side * 0.11, 0.15, 0);
    group.add(leg);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.14), copperMat);
    foot.position.set(side * 0.11, 0.025, 0.02);
    group.add(foot);
  }

  // Mechanical Gearbox Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.18), steelMat);
  torso.position.y = 0.42;
  group.add(torso);

  // Visible Cogwheels on Torso
  const cog1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 8), copperMat);
  cog1.position.set(-0.06, 0.44, 0.10);
  cog1.rotation.x = Math.PI / 2;
  const cog2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 8), copperMat);
  cog2.position.set(0.06, 0.38, 0.10);
  cog2.rotation.x = Math.PI / 2;
  group.add(cog1, cog2);

  // Head with Monocular Lens Sensor
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 8), copperMat);
  head.position.set(0, 0.65, 0);
  group.add(head);

  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8), amberEye);
  lens.position.set(0, 0.65, 0.09);
  lens.rotation.x = Math.PI / 2;
  group.add(lens);

  // Dual Clock-Hand Sword Arms
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), copperMat);
    shoulder.position.set(side * 0.18, 0.50, 0);
    group.add(shoulder);

    // Tapered clock-hand blade as forearm
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.06), steelMat);
    blade.position.set(side * 0.22, 0.36, 0.12);
    blade.rotation.x = Math.PI / 4;
    group.add(blade);
  }
}

// -------------------------------------------------------------
// Exclusive Normal Monster 4: Sabujo do Vácuo Temporal (Temporal Hound)
// -------------------------------------------------------------
function buildTemporalHoundMini(group: THREE.Group) {
  const voidMat = new THREE.MeshStandardMaterial({
    color: 0x450a0a,
    emissive: 0x991b1b,
    emissiveIntensity: 0.3,
    roughness: 0.5,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.3 });

  // Quadruped Legs
  const legPositions = [
    { x: -0.12, z: 0.18 },
    { x: 0.12, z: 0.18 },
    { x: -0.12, z: -0.18 },
    { x: 0.12, z: -0.18 },
  ];
  legPositions.forEach((pos) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.24, 6), voidMat);
    leg.position.set(pos.x, 0.12, pos.z);
    group.add(leg);
  });

  // Muscular Beast Body
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.44), voidMat);
  body.position.set(0, 0.26, 0);
  group.add(body);

  // Temporal Spines on Back
  for (let i = -1; i <= 1; i++) {
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 4), crimsonMat);
    spine.position.set(0, 0.38, i * 0.12);
    spine.rotation.x = -Math.PI / 8;
    group.add(spine);
  }

  // Gear Collar around Neck
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12), brassMat);
  collar.position.set(0, 0.34, 0.22);
  collar.rotation.x = Math.PI / 4;
  group.add(collar);

  // Predatory Head & Snout
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.20), voidMat);
  head.position.set(0, 0.38, 0.30);
  group.add(head);

  // Pointed Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 4), voidMat);
    ear.position.set(side * 0.06, 0.48, 0.26);
    group.add(ear);
  }

  // Burning Crimson Eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), crimsonMat);
    eye.position.set(side * 0.05, 0.40, 0.38);
    group.add(eye);
  }

  // Tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, 0.26, 6), voidMat);
  tail.position.set(0, 0.32, -0.28);
  tail.rotation.x = Math.PI / 3;
  group.add(tail);
}

// -------------------------------------------------------------
// Exclusive Normal Monster 5: Cultista de Cronos (Cronos Cultist)
// -------------------------------------------------------------
function buildCronosCultistMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.85,
    roughness: 0.25,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.2,
  });

  // Robe Skirt
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.58, 8), robeMat);
  skirt.position.y = 0.29;
  group.add(skirt);

  // Torso with Golden Sun/Clock Emblem
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 8), robeMat);
  torso.position.y = 0.52;
  group.add(torso);

  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), goldTrim);
  emblem.position.set(0, 0.54, 0.12);
  emblem.rotation.x = Math.PI / 2;
  group.add(emblem);

  // Ceremonial Hood & Mask
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), robeMat);
  hood.position.set(0, 0.74, 0);
  group.add(hood);

  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.03), goldTrim);
  mask.position.set(0, 0.73, 0.11);
  group.add(mask);

  // Floating Chrono Orb (Left Hand)
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), glowMat);
  orb.position.set(-0.24, 0.52, 0.14);
  group.add(orb);

  // Scepter of Cronos (Right Hand)
  const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.80, 6), goldTrim);
  scepter.position.set(0.24, 0.44, 0.12);
  group.add(scepter);

  const scepterHead = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), goldTrim);
  scepterHead.position.set(0.24, 0.84, 0.12);
  group.add(scepterHead);
}

// -------------------------------------------------------------
// Exclusive Normal Monster 6: Draco Cronológico (Chronos Drake)
// -------------------------------------------------------------
function buildChronosDrakeMini(group: THREE.Group) {
  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    metalness: 0.6,
    roughness: 0.35,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.3,
    metalness: 0.8,
    roughness: 0.3,
    transparent: true,
    opacity: 0.9,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.6,
  });
  const goldPendulumMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.9, roughness: 0.2 });

  // Quadruped Heavy Legs
  const legs = [
    { x: -0.15, z: 0.16 },
    { x: 0.15, z: 0.16 },
    { x: -0.15, z: -0.16 },
    { x: 0.15, z: -0.16 },
  ];
  legs.forEach((p) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.10), scaleMat);
    leg.position.set(p.x, 0.11, p.z);
    group.add(leg);
  });

  // Dragon Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.48), scaleMat);
  torso.position.set(0, 0.28, 0);
  torso.castShadow = true;
  group.add(torso);

  // Drake Neck & Horned Head
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.16), scaleMat);
  neck.position.set(0, 0.42, 0.26);
  neck.rotation.x = -Math.PI / 6;
  group.add(neck);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), scaleMat);
  head.position.set(0, 0.52, 0.38);
  group.add(head);

  // Glowing Amber Dragon Eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
    eye.position.set(side * 0.08, 0.54, 0.44);
    group.add(eye);
  }

  // Horns
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 4), goldPendulumMat);
    horn.position.set(side * 0.07, 0.62, 0.32);
    horn.rotation.set(-Math.PI / 4, 0, side * Math.PI / 8);
    group.add(horn);
  }

  // Clock-Wheel Mechanical Dragon Wings
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.03), wingMat);
    wing.position.set(side * 0.36, 0.50, -0.06);
    wing.rotation.set(Math.PI / 6, side * Math.PI / 4, side * Math.PI / 8);
    group.add(wing);
  }

  // Tail with Pendulum Blade Barb
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.38, 6), scaleMat);
  tail.position.set(0, 0.26, -0.36);
  tail.rotation.x = Math.PI / 3;
  group.add(tail);

  const pendulumBarb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.02), goldPendulumMat);
  pendulumBarb.position.set(0, 0.34, -0.52);
  pendulumBarb.rotation.x = Math.PI / 3;
  group.add(pendulumBarb);
}

// =============================================================
// NEW HERO CLASSES: XAMÃ, ARTÍFICE, CAVALEIRO (MONTADO), CANHONEIRO
// =============================================================

function buildXamaMini(group: THREE.Group) {
  const robeMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.75 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
  const boneMat = new THREE.MeshStandardMaterial({ color: 0xf5f5dc, roughness: 0.5 });
  const spiritGlow = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x14b8a6,
    emissiveIntensity: 1.5,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });

  // Tribal robe skirt + torso
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.40, 8), robeMat);
  skirt.position.set(0, 0.20, 0);
  skirt.castShadow = true;
  group.add(skirt);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.30, 8), leatherMat);
  torso.position.set(0, 0.48, 0);
  torso.castShadow = true;
  group.add(torso);

  // Feathered shoulder mantle
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.10, 8), robeMat);
  mantle.position.set(0, 0.60, 0);
  group.add(mantle);

  // Head + tribal spirit mask
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), leatherMat);
  head.position.set(0, 0.74, 0);
  group.add(head);

  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.17, 0.06), boneMat);
  mask.position.set(0, 0.74, 0.10);
  group.add(mask);

  // Glowing turquoise mask eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), spiritGlow);
    eye.position.set(side * 0.04, 0.76, 0.13);
    group.add(eye);
  }

  // Antler headdress
  for (const side of [-1, 1]) {
    const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.26, 6), boneMat);
    antler.position.set(side * 0.11, 0.90, 0.02);
    antler.rotation.z = -side * 0.42;
    group.add(antler);

    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.12, 5), boneMat);
    branch.position.set(side * 0.17, 0.95, 0.05);
    branch.rotation.z = -side * 0.85;
    group.add(branch);
  }

  // Arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.26, 6), robeMat);
    arm.position.set(side * 0.20, 0.50, 0.06);
    arm.rotation.x = Math.PI / 5;
    group.add(arm);
  }

  // Totem Staff (Right Hand)
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.96, 6), woodMat);
  staff.position.set(0.24, 0.48, 0.14);
  group.add(staff);

  const totemHead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.09), boneMat);
  totemHead.position.set(0.24, 0.94, 0.14);
  group.add(totemHead);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), spiritGlow);
  orb.position.set(0.24, 1.07, 0.14);
  group.add(orb);
}

function buildArtificeMini(group: THREE.Group) {
  const coatMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6, metalness: 0.25 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
  const coreGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.6,
  });

  // Boots & legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.28, 7), steelMat);
    leg.position.set(side * 0.09, 0.14, 0);
    group.add(leg);
  }

  // Armored technician coat & chest
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.20), coatMat);
  torso.position.set(0, 0.45, 0);
  torso.castShadow = true;
  group.add(torso);

  // Brass chest harness + glowing arcane core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), coreGlow);
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 0.49, 0.105);
  group.add(core);

  // Brass pauldrons
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), brassMat);
    pauldron.position.set(side * 0.19, 0.58, 0);
    group.add(pauldron);
  }

  // Mechanical gear backpack
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), steelMat);
  backpack.position.set(0, 0.48, -0.16);
  group.add(backpack);

  const gear = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 10), brassMat);
  gear.position.set(0, 0.50, -0.24);
  group.add(gear);

  // Head + brass engineer goggles
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
  head.position.set(0, 0.73, 0);
  group.add(head);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.12, 0.08, 10), brassMat);
  cap.position.set(0, 0.80, 0);
  group.add(cap);

  for (const side of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), coreGlow);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(side * 0.045, 0.75, 0.105);
    group.add(lens);
  }

  // Arcane-mechanical repeater rifle (Right Hand)
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.42), steelMat);
  gunBody.position.set(0.20, 0.46, 0.22);
  group.add(gunBody);

  const gunCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8), coreGlow);
  gunCoil.rotation.x = Math.PI / 2;
  gunCoil.position.set(0.20, 0.47, 0.38);
  group.add(gunCoil);
}

function buildCavaleiroMini(group: THREE.Group) {
  // === 1. WARHORSE (CAVALO DE GUERRA 3D) ===
  const horseCoatMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.78 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.9 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const bardingMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.45, roughness: 0.4 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.25 });

  // 4 Horse Legs + Hooves
  const horseLegs = [
    { x: -0.11, z: 0.20 },
    { x: 0.11, z: 0.20 },
    { x: -0.11, z: -0.20 },
    { x: 0.11, z: -0.20 },
  ];
  horseLegs.forEach((p) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.34, 7), horseCoatMat);
    leg.position.set(p.x, 0.19, p.z);
    leg.castShadow = true;
    group.add(leg);

    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.06, 7), hoofMat);
    hoof.position.set(p.x, 0.03, p.z);
    group.add(hoof);
  });

  // Horse Barrel / Torso
  const horseBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.56), horseCoatMat);
  horseBody.position.set(0, 0.42, 0);
  horseBody.castShadow = true;
  group.add(horseBody);

  // Royal Blue & Gold Caparison (Armored Horse Barding)
  const caparison = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.20, 0.46), bardingMat);
  caparison.position.set(0, 0.40, 0);
  group.add(caparison);

  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.47), goldMat);
  goldTrim.position.set(0, 0.31, 0);
  group.add(goldTrim);

  // Horse Arched Neck
  const horseNeck = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.26, 0.17), horseCoatMat);
  horseNeck.position.set(0, 0.58, 0.26);
  horseNeck.rotation.x = Math.PI / 6;
  horseNeck.castShadow = true;
  group.add(horseNeck);

  // Horse Mane
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.07), maneMat);
  mane.position.set(0, 0.62, 0.20);
  mane.rotation.x = Math.PI / 6;
  group.add(mane);

  // Horse Head & Muzzle + Armored Chanfron
  const horseHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.26), horseCoatMat);
  horseHead.position.set(0, 0.70, 0.38);
  horseHead.rotation.x = Math.PI / 8;
  group.add(horseHead);

  const chanfron = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.20), armorMat);
  chanfron.position.set(0, 0.75, 0.40);
  chanfron.rotation.x = Math.PI / 8;
  group.add(chanfron);

  // Horse Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.09, 4), horseCoatMat);
    ear.position.set(side * 0.045, 0.80, 0.30);
    group.add(ear);
  }

  // Horse Flowing Tail
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.055, 0.34, 6), maneMat);
  tail.position.set(0, 0.34, -0.34);
  tail.rotation.x = Math.PI / 5;
  group.add(tail);

  // Saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.22), maneMat);
  saddle.position.set(0, 0.56, -0.02);
  group.add(saddle);

  // === 2. MOUNTED KNIGHT IN SADDLE ===
  // Rider armored torso
  const riderTorso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.18), armorMat);
  riderTorso.position.set(0, 0.74, -0.02);
  riderTorso.castShadow = true;
  group.add(riderTorso);

  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.20), bardingMat);
  tabard.position.set(0, 0.72, -0.02);
  group.add(tabard);

  // Rider armored legs gripping saddle
  for (const side of [-1, 1]) {
    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.09), armorMat);
    rLeg.position.set(side * 0.16, 0.56, 0.02);
    rLeg.rotation.x = -0.25;
    group.add(rLeg);

    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), armorMat);
    pauldron.position.set(side * 0.16, 0.86, -0.02);
    group.add(pauldron);
  }

  // Great Helm + Visor + Tall Golden Plume
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.10, 0.18, 8), armorMat);
  helm.position.set(0, 0.99, -0.01);
  group.add(helm);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.04), hoofMat);
  visor.position.set(0, 1.00, 0.085);
  group.add(visor);

  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), goldMat);
  plume.position.set(0, 1.13, -0.05);
  plume.rotation.x = -Math.PI / 5;
  group.add(plume);

  // Flowing Royal Cape behind rider
  const cape = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.03), bardingMat);
  cape.position.set(0, 0.72, -0.20);
  cape.rotation.x = Math.PI / 6;
  group.add(cape);

  // Kite Shield (Left Arm)
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.22), bardingMat);
  shield.position.set(-0.22, 0.74, 0.08);
  group.add(shield);

  const shieldCross = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.20, 0.04), goldMat);
  shieldCross.position.set(-0.225, 0.74, 0.08);
  group.add(shieldCross);

  // Couched Jousting Lance (Right Arm, pointing forward!)
  const lance = new THREE.Mesh(new THREE.ConeGeometry(0.045, 1.15, 8), armorMat);
  lance.rotation.x = Math.PI / 2;
  lance.position.set(0.22, 0.76, 0.42);
  lance.castShadow = true;
  group.add(lance);

  const lanceGuard = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 8), goldMat);
  lanceGuard.rotation.x = -Math.PI / 2;
  lanceGuard.position.set(0.22, 0.76, 0.06);
  group.add(lanceGuard);

  const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.10, 0.22), goldMat);
  pennant.position.set(0.22, 0.69, 0.68);
  group.add(pennant);
}

function buildCanhoneiroMini(group: THREE.Group) {
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.7 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.85, roughness: 0.35 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.8, roughness: 0.3 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 });
  const emberGlow = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.8,
  });

  // Heavy boots & legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.28, 7), leatherMat);
    leg.position.set(side * 0.10, 0.14, 0);
    group.add(leg);
  }

  // Sturdy gunner torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.22), coatMat);
  torso.position.set(0, 0.46, 0);
  torso.castShadow = true;
  group.add(torso);

  // Bandolier & powder keg on back
  const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 10), bronzeMat);
  keg.position.set(0, 0.48, -0.17);
  group.add(keg);

  // Head + Artillery Hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), skinMat);
  head.position.set(0, 0.74, 0);
  group.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 10), darkMetal);
  hatBrim.position.set(0, 0.82, 0);
  group.add(hatBrim);

  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.10, 8), coatMat);
  hatTop.position.set(0, 0.88, 0);
  group.add(hatTop);

  // Heavy Portable Hand-Cannon (Right side/shoulder)
  const cannonBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 0.62, 12), darkMetal);
  cannonBarrel.rotation.x = Math.PI / 2;
  cannonBarrel.position.set(0.22, 0.50, 0.22);
  cannonBarrel.castShadow = true;
  group.add(cannonBarrel);

  // Bronze muzzle ring + breach ring
  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 8, 14), bronzeMat);
  muzzleRing.position.set(0.22, 0.50, 0.52);
  group.add(muzzleRing);

  const breechRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 14), bronzeMat);
  breechRing.position.set(0.22, 0.50, 0.05);
  group.add(breechRing);

  // Glowing fuse ember at cannon breech
  const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), emberGlow);
  fuse.position.set(0.22, 0.62, -0.02);
  group.add(fuse);
}

// Summons: Xamã Totems, Artífice Turrets & Drone
function buildTotemMini(group: THREE.Group, glowHex: number) {
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.5,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 8), stoneMat);
  base.position.set(0, 0.06, 0);
  group.add(base);

  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.68, 8), woodMat);
  pillar.position.set(0, 0.44, 0);
  pillar.castShadow = true;
  group.add(pillar);

  // Carved wings on totem
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.04), woodMat);
    wing.position.set(side * 0.18, 0.58, 0);
    wing.rotation.z = side * 0.25;
    group.add(wing);
  }

  // Glowing carved eyes + floating spirit crystal
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), glowMat);
    eye.position.set(side * 0.04, 0.62, 0.11);
    group.add(eye);
  }
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), glowMat);
  crystal.position.set(0, 0.90, 0);
  group.add(crystal);
}

function buildTorretaMini(group: THREE.Group, isTesla: boolean) {
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });
  const glowColor = isTesla ? 0xfacc15 : 0x38bdf8;
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.6,
  });

  // Tripod legs
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.30, 6), steelMat);
    leg.position.set(Math.cos(angle) * 0.13, 0.14, Math.sin(angle) * 0.13);
    leg.rotation.z = Math.cos(angle) * 0.35;
    leg.rotation.x = -Math.sin(angle) * 0.35;
    group.add(leg);
  }

  // Turret core housing
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.20, 10), steelMat);
  body.position.set(0, 0.34, 0);
  body.castShadow = true;
  group.add(body);

  if (isTesla) {
    // Copper Tesla coil mast + 3 rings + crackling orb
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 8), brassMat);
    mast.position.set(0, 0.62, 0);
    group.add(mast);

    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11 - r * 0.018, 0.018, 6, 12), brassMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.52 + r * 0.10, 0);
      group.add(ring);
    }

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), glowMat);
    orb.position.set(0, 0.88, 0);
    group.add(orb);
  } else {
    // Ballista turret bow arms + twin barrels
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.06), brassMat);
    bow.position.set(0, 0.44, 0.08);
    group.add(bow);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.40, 8), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.44, 0.16);
    group.add(barrel);

    const sight = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), glowMat);
    sight.position.set(0, 0.51, 0.06);
    group.add(sight);
  }
}

function buildDroneMini(group: THREE.Group) {
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.6, roughness: 0.35 });
  const healGlow = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.6,
  });

  // Hovering sphere hull
  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), bodyMat);
  hull.position.set(0, 0.56, 0);
  hull.castShadow = true;
  group.add(hull);

  // Stabilizer ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 16), trimMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.56, 0);
  group.add(ring);

  // Glowing green medical eye
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), healGlow);
  eye.position.set(0, 0.56, 0.15);
  group.add(eye);
}

// Canhoneiro: Barril de Pólvora Explosivo (Padrão, Estilhaços e Gravitacional)
function buildBarrilPolvoraMini(group: THREE.Group, variant: 'standard' | 'shrapnel' | 'gravity') {
  const isShrapnel = variant === 'shrapnel';
  const isGravity = variant === 'gravity';

  const bodyHex = isGravity ? 0x3b0764 : isShrapnel ? 0x334155 : 0x7c2d12;
  const bandHex = isGravity ? 0x7e22ce : isShrapnel ? 0xd97706 : 0x1e293b;
  const glowHex = isGravity ? 0xc084fc : isShrapnel ? 0xfbbf24 : 0xf97316;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyHex,
    roughness: isShrapnel ? 0.4 : 0.78,
    metalness: isShrapnel ? 0.72 : isGravity ? 0.45 : 0.12,
  });
  const bandMat = new THREE.MeshStandardMaterial({
    color: bandHex,
    metalness: 0.75,
    roughness: 0.35,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: glowHex,
    emissiveIntensity: 1.8,
  });
  const powderMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 });

  // Bulged barrel body (3 stacked tapered segments)
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.18, 12), bodyMat);
  lower.position.set(0, 0.09, 0);
  lower.castShadow = true;
  group.add(lower);

  const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.20, 12), bodyMat);
  mid.position.set(0, 0.28, 0);
  mid.castShadow = true;
  group.add(mid);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 12), bodyMat);
  upper.position.set(0, 0.46, 0);
  upper.castShadow = true;
  group.add(upper);

  // Iron / brass hoops
  for (const hoopY of [0.14, 0.42]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.022, 6, 16), bandMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(0, hoopY, 0);
    group.add(hoop);
  }

  // Glowing center hazard stripe
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.018, 6, 16), glowMat);
  stripe.rotation.x = Math.PI / 2;
  stripe.position.set(0, 0.28, 0);
  group.add(stripe);

  // Black powder lid cap
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.03, 12), powderMat);
  lid.position.set(0, 0.54, 0);
  group.add(lid);

  // Variant accents: spikes for shrapnel, orbiting gravity ring for gravity
  if (isShrapnel) {
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 5), bandMat);
      spike.position.set(Math.cos(ang) * 0.27, 0.28, Math.sin(ang) * 0.27);
      spike.rotation.z = -Math.PI / 2;
      spike.rotation.y = -ang;
      group.add(spike);
    }
  } else if (isGravity) {
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 6, 20), glowMat);
    orbit.rotation.x = Math.PI / 2.4;
    orbit.rotation.y = 0.4;
    orbit.position.set(0, 0.34, 0);
    group.add(orbit);
  }

  // Curved fuse + glowing burning spark on top
  const fuseMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 });
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.18, 6), fuseMat);
  fuse.position.set(0.03, 0.63, 0);
  fuse.rotation.z = -0.35;
  group.add(fuse);

  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), glowMat);
  spark.position.set(0.07, 0.73, 0);
  group.add(spark);
}

// Classe Secreta: Shinobi da Ruptura (Ninjutsu Glitch + Estática Neon)
function buildShinobiRupturaMini(group: THREE.Group) {
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65, metalness: 0.25 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.4, metalness: 0.6 });
  const magentaGlow = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xec4899,
    emissiveIntensity: 1.65,
  });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.65,
  });

  // Boots & agile legs
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.36, 8), suitMat);
    leg.position.set(side * 0.09, 0.18, 0);
    leg.castShadow = true;
    group.add(leg);

    const shinGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.08), cyanGlow);
    shinGlow.position.set(side * 0.09, 0.14, 0.03);
    group.add(shinGlow);
  }

  // Torso & cyber-shinobi vest
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.16), armorMat);
  torso.position.set(0, 0.52, 0);
  torso.castShadow = true;
  group.add(torso);

  const coreStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.175), magentaGlow);
  coreStripe.position.set(0, 0.54, 0);
  group.add(coreStripe);

  // Flowing glitch scarf
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.038, 6, 12), magentaGlow);
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 0.69, 0);
  group.add(scarfCollar);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.38), magentaGlow);
  scarfTail.position.set(0.04, 0.64, -0.22);
  scarfTail.rotation.x = -0.25;
  group.add(scarfTail);

  // Hooded ninja head + glowing cyan cyber visor
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), suitMat);
  head.position.set(0, 0.82, 0);
  head.castShadow = true;
  group.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.055, 0.08), cyanGlow);
  visor.position.set(0, 0.83, 0.10);
  group.add(visor);

  // Arms + Glitch Katana Blade
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.28, 6), suitMat);
    arm.position.set(side * 0.18, 0.53, 0.04);
    arm.rotation.z = side * 0.28;
    group.add(arm);
  }

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.58, 0.055), cyanGlow);
  blade.position.set(0.24, 0.64, 0.18);
  blade.rotation.x = 0.45;
  blade.rotation.z = -0.2;
  group.add(blade);

  // Floating glitch pixel fragments around the shinobi
  const offsets: [number, number, number, boolean][] = [
    [-0.28, 0.78, -0.08, true],
    [0.30, 0.92, -0.12, false],
    [-0.22, 0.36, 0.16, false],
    [0.18, 1.04, 0.06, true],
  ];
  offsets.forEach(([ox, oy, oz, isCyan]) => {
    const px = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.065), isCyan ? cyanGlow : magentaGlow);
    px.position.set(ox, oy, oz);
    px.name = 'glitchPixelFlicker';
    group.add(px);
  });
}

// Monstros da Ruptura do Código (Fases 201..210)
function buildGlitchMonsterMini(
  group: THREE.Group,
  kind: 'wraith' | 'sentinel' | 'drone' | 'assassin' | 'weaver' | 'golem'
) {
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.65 });
  const primaryHex =
    kind === 'sentinel'
      ? 0xf59e0b
      : kind === 'drone' || kind === 'assassin'
        ? 0xec4899
        : kind === 'weaver'
          ? 0xa855f7
          : 0x06b6d4;
  const secondaryHex = kind === 'wraith' || kind === 'golem' ? 0xec4899 : 0x06b6d4;

  const glowPrimary = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: primaryHex,
    emissiveIntensity: 1.5,
  });
  const glowSecondary = new THREE.MeshStandardMaterial({
    color: secondaryHex,
    emissive: secondaryHex,
    emissiveIntensity: 1.4,
  });

  if (kind === 'drone') {
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), darkMat);
    core.position.set(0, 0.62, 0);
    group.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.025, 6, 16), glowPrimary);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.62, 0);
    group.add(ring);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.08), glowSecondary);
    eye.position.set(0, 0.62, 0.16);
    group.add(eye);
  } else if (kind === 'golem' || kind === 'sentinel') {
    const scale = kind === 'golem' ? 1.18 : 1.0;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.44 * scale, 0.28 * scale), darkMat);
    body.position.set(0, 0.44 * scale, 0);
    body.castShadow = true;
    group.add(body);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.18 * scale, 0.18 * scale, 0.30 * scale), glowPrimary);
    core.position.set(0, 0.46 * scale, 0);
    group.add(core);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.18 * scale, 0.20 * scale), darkMat);
    head.position.set(0, 0.78 * scale, 0);
    group.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18 * scale, 0.05, 0.22 * scale), glowSecondary);
    visor.position.set(0, 0.78 * scale, 0.02);
    group.add(visor);
  } else {
    // wraith / assassin / weaver: sleek hovering or ninja-glitch silhouette
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.60, 6), darkMat);
    body.position.set(0, 0.42, 0);
    body.castShadow = true;
    group.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), darkMat);
    head.position.set(0, 0.80, 0);
    group.add(head);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), glowPrimary);
    visor.position.set(0, 0.80, 0.09);
    group.add(visor);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), glowSecondary);
    blade.position.set(0.22, 0.54, 0.12);
    blade.rotation.x = 0.35;
    group.add(blade);
  }

  // Orbiting pixel shard
  const px = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), glowPrimary);
  px.position.set(-0.26, 0.84, 0);
  px.name = 'glitchPixelFlicker';
  group.add(px);
}

// Mini-Boss 205: Kage Corrompido (Eco 404)
function buildGlitchKageBossMini(group: THREE.Group) {
  buildShinobiRupturaMini(group);
  group.scale.set(1.38, 1.38, 1.38);

  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xec4899,
    emissiveIntensity: 1.8,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 6, 18), haloMat);
  halo.position.set(0, 0.86, -0.18);
  halo.name = 'glitchPixelFlicker';
  group.add(halo);
}

// Boss Final 210: Núcleo Null-0, Arquiteto da Falha
function buildGlitchArchitectBossMini(group: THREE.Group) {
  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x090d1a, roughness: 0.3, metalness: 0.85 });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.9,
  });
  const magentaMat = new THREE.MeshStandardMaterial({
    color: 0xec4899,
    emissive: 0xec4899,
    emissiveIntensity: 1.9,
  });

  // Central fractured obsidian octahedron core
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), obsidianMat);
  core.position.set(0, 0.92, 0);
  core.castShadow = true;
  group.add(core);

  // Inner glowing eye cube
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), magentaMat);
  eye.position.set(0, 0.92, 0);
  eye.name = 'glitchPixelFlicker';
  group.add(eye);

  // Twin intersecting neon rings
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 8, 24), cyanMat);
  ringA.position.set(0, 0.92, 0);
  ringA.rotation.x = Math.PI / 3;
  ringA.name = 'shrineRuneRing';
  group.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.028, 8, 24), magentaMat);
  ringB.position.set(0, 0.92, 0);
  ringB.rotation.y = Math.PI / 4;
  ringB.rotation.x = -Math.PI / 3;
  ringB.name = 'shrineRuneRing';
  group.add(ringB);

  // 4 floating glitch monolith shards orbiting around the Architect
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI * 2) / 4;
    const shard = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.42, 0.14),
      i % 2 === 0 ? cyanMat : magentaMat
    );
    shard.position.set(Math.cos(ang) * 0.62, 0.72 + (i % 2) * 0.25, Math.sin(ang) * 0.62);
    shard.name = 'glitchPixelFlicker';
    group.add(shard);
  }
}

// Dead Pixel (Invocação explosiva do Núcleo Null-0)
function buildDeadPixelMini(group: THREE.Group) {
  const coreMat = new THREE.MeshStandardMaterial({ color: 0x05070e, roughness: 0.35, metalness: 0.7 });
  const magMat = new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xec4899, emissiveIntensity: 2.0 });
  const cyanMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x06b6d4, emissiveIntensity: 1.9 });

  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), coreMat);
  cube.position.set(0, 0.38, 0);
  cube.castShadow = true;
  group.add(cube);

  const wireA = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), magMat);
  wireA.position.set(0, 0.38, 0);
  wireA.name = 'glitchPixelFlicker';
  group.add(wireA);

  const wireB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), cyanMat);
  wireB.position.set(0.08, 0.44, -0.06);
  wireB.name = 'glitchPixelFlicker';
  group.add(wireB);
}

// Terminal de Reinicialização (Counterplay do Kernel Panic BSOD - Núcleo Null-0)
function buildRebootTerminalMini(group: THREE.Group) {
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4, metalness: 0.6 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 2.1,
    roughness: 0.2,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 2.4,
    roughness: 0.2,
  });

  // Base metálica
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.46), metalMat);
  base.position.set(0, 0.07, 0);
  base.castShadow = true;
  group.add(base);

  // Coluna principal do servidor
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.26), trimMat);
  chassis.position.set(0, 0.36, -0.03);
  chassis.castShadow = true;
  group.add(chassis);

  // Tela frontal holográfica BSOD inclinada
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.05), screenMat);
  screen.position.set(0, 0.44, 0.12);
  screen.rotation.x = -0.22;
  group.add(screen);

  // Anel holográfico de reinicialização no topo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 8, 22), beaconMat);
  halo.position.set(0, 0.80, 0);
  halo.rotation.x = Math.PI / 2;
  halo.name = 'glitchPixelFlicker';
  group.add(halo);

  // Cristal/núcleo flutuante de energia verde-ciano
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), beaconMat);
  core.position.set(0, 0.82, 0);
  core.name = 'glitchPixelFlicker';
  group.add(core);
}

// Fase 50 (Malakor): Miniatura 3D dos Orbes das Eras (Esfera Flutuante + Anéis Giroscópicos + Fragmentos)
function buildMalakorEraOrbMini(group: THREE.Group, primaryHex: number, secondaryHex: number) {
  const coreMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: primaryHex,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.25,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: secondaryHex,
    emissive: secondaryHex,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.7,
  });
  const shellMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    wireframe: true,
  });

  // Sombra / base etérea flutuante
  const groundHalo = new THREE.Mesh(
    new THREE.RingGeometry(0.16, 0.28, 20),
    new THREE.MeshBasicMaterial({ color: primaryHex, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  groundHalo.rotation.x = -Math.PI / 2;
  groundHalo.position.y = 0.03;
  group.add(groundHalo);

  // Núcleo esférico levitante
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), coreMat);
  core.position.set(0, 0.52, 0);
  core.castShadow = true;
  group.add(core);

  // Casca wireframe brilhante
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 0), shellMat);
  shell.position.set(0, 0.52, 0);
  group.add(shell);

  // 2 anéis giroscópicos cruzados
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.024, 8, 24), ringMat);
  ring1.position.set(0, 0.52, 0);
  ring1.rotation.set(Math.PI / 3, 0.2, 0);
  ring1.name = 'glitchPixelFlicker';
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.02, 8, 24), coreMat);
  ring2.position.set(0, 0.52, 0);
  ring2.rotation.set(-Math.PI / 3, 0.8, Math.PI / 4);
  ring2.name = 'glitchPixelFlicker';
  group.add(ring2);

  // 4 cristais satélites em órbita
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), ringMat);
    shard.position.set(Math.cos(angle) * 0.36, 0.52 + (i % 2 === 0 ? 0.12 : -0.10), Math.sin(angle) * 0.36);
    shard.name = 'glitchPixelFlicker';
    group.add(shard);
  }
}



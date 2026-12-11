import * as THREE from 'three';
import type { ClassSkin, Unit } from '../types/game';
import { getSkinById } from '../data/classQuests';
import { measureModelLineageAnchors } from './LineageVisuals3D';

function createGlowMat(color: number, emissiveIntensity = 1.6): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness: 0.25,
    metalness: 0.2,
  });
}

/**
 * Aplica a paleta de cores e o brilho característicos da Skin equipada
 * aos componentes procedurais da miniatura 3D (roupas, armaduras, mantos e lâminas).
 */
export function applySkinThemeToMiniature(charMesh: THREE.Group, unit: Unit): void {
  if (unit.faction !== 'player' || !unit.skinId) return;
  const skin = getSkinById(unit.skinId);
  if (!skin) return;

  const isDefault = unit.skinId.endsWith('_default');
  if (isDefault) return; // Skins padrão usam as cores nativas originais de classe

  const skinColor = new THREE.Color(skin.color);
  const glowColor = new THREE.Color(skin.accentGlow);

  charMesh.traverse((child) => {
    if (child instanceof THREE.Mesh && child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const updatedMats = mats.map((mat) => {
        if (!(mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshBasicMaterial)) {
          return mat;
        }

        const cloned = mat.clone();
        const hex = cloned.color.getHex();

        // Preservar cor de pele / olhos / boca para não descaracterizar a face
        const isFleshOrFace =
          hex === 0xfde68a ||
          hex === 0xfcd34d ||
          hex === 0xd4a373 ||
          hex === 0xfbb6ce ||
          hex === 0xfecdd3 ||
          hex === 0xffedd5 ||
          (hex === 0x000000 && child.geometry instanceof THREE.SphereGeometry && child.scale.x < 0.1) ||
          (hex === 0xffffff && child.geometry instanceof THREE.SphereGeometry && child.scale.x < 0.1);

        if (isFleshOrFace) return cloned;

        if (cloned instanceof THREE.MeshStandardMaterial) {
          const isMetal = cloned.metalness >= 0.45;
          const isClothOrArmor = cloned.roughness >= 0.2;

          // Customização especializada por tema de skin
          if (skin.id === 'guerreiro_obsidiana') {
            if (isMetal) {
              cloned.color.setHex(0x1a162b);
              cloned.metalness = 0.85;
              cloned.roughness = 0.25;
            } else {
              cloned.color.copy(skinColor);
            }
          } else if (skin.id === 'guerreiro_imperial') {
            if (isMetal) {
              cloned.color.setHex(0xf59e0b); // Dourado imperial
              cloned.metalness = 0.9;
            } else {
              cloned.color.copy(skinColor); // Carmesim imperial
            }
          } else if (skin.id === 'carrasco_samurai') {
            if (isMetal) {
              cloned.color.setHex(0x18181b); // Aço laqueado negro
              cloned.metalness = 0.75;
            } else {
              cloned.color.copy(skinColor);
            }
          } else if (skin.id === 'assassino_fantasma') {
            cloned.color.copy(skinColor);
            cloned.transparent = true;
            cloned.opacity = 0.88;
          } else if (skin.id === 'dancarina_tempo_noiva') {
            if (isMetal) {
              cloned.color.setHex(0xfbbf24); // Ouro astral reluzente
              cloned.metalness = 0.95;
              cloned.roughness = 0.15;
            } else if (isClothOrArmor) {
              cloned.color.copy(skinColor); // Vermelho rubi e carmesim astral
            }
          } else {
            // Theming padrão para as demais skins épicas e lendárias
            if (isClothOrArmor) {
              cloned.color.copy(skinColor);
            } else if (isMetal) {
              cloned.color.lerp(glowColor, 0.45);
            }
          }

          // Se o material tem brilho emissivo, sintoniza com o accentGlow da skin
          if (cloned.emissive && cloned.emissive.getHex() > 0) {
            cloned.emissive.copy(glowColor);
            cloned.emissiveIntensity = 0.85;
          }
        } else if (cloned instanceof THREE.MeshBasicMaterial) {
          cloned.color.copy(skinColor);
        }

        return cloned;
      });

      child.material = Array.isArray(child.material) ? updatedMats : updatedMats[0];
    }
  });
}

/**
 * Cria adornos luminosos no pedestal para heróis usando skins épicas ou lendárias.
 */
export function createSkinPedestalAccent(unit: Unit): THREE.Group | null {
  if (unit.faction !== 'player' || !unit.skinId || unit.skinId.endsWith('_default')) {
    return null;
  }
  const skin = getSkinById(unit.skinId);
  if (!skin) return null;

  const group = new THREE.Group();
  group.name = 'skinPedestalAccent';

  const glowColor = new THREE.Color(skin.accentGlow).getHex();
  const isLegendary = skin.rarity === 'legendary';
  const radius = 0.38;
  const height = 0.075;

  // Anel rúnico emissivo interno
  const ringGeo = new THREE.TorusGeometry(radius * 0.88, 0.012, 6, 24);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: isLegendary ? 1.0 : 0.75,
    roughness: 0.15,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = height + 0.003;
  group.add(ringMesh);

  // Marcadores de prestígio nos 4 pontos cardeais para skins lendárias
  if (isLegendary) {
    const pipGeo = new THREE.BoxGeometry(0.045, 0.015, 0.045);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const pip = new THREE.Mesh(pipGeo, ringMat);
      pip.position.set(Math.cos(angle) * (radius * 0.94), height + 0.004, Math.sin(angle) * (radius * 0.94));
      pip.rotation.y = angle;
      group.add(pip);
    }
  }

  return group;
}

/**
 * Cria itens visuais 3D dedicados (asas, halos, ombreiras pontiagudas, orbes orbitantes,
 * coroas, mantos e auras místicas) específicos para cada Skin de herói.
 */
export function createSkinVisualFeatures3D(unit: Unit): THREE.Group | null {
  if (unit.faction !== 'player' || !unit.skinId || unit.skinId.endsWith('_default')) {
    return null;
  }
  const skin = getSkinById(unit.skinId);
  if (!skin) return null;

  const skinGroup = new THREE.Group();
  skinGroup.name = 'skinVisualGroup';

  const skinColorHex = new THREE.Color(skin.color).getHex();
  const glowColorHex = new THREE.Color(skin.accentGlow).getHex();

  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColorHex,
    emissive: glowColorHex,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });

  const skinThemeMat = new THREE.MeshStandardMaterial({
    color: skinColorHex,
    metalness: 0.5,
    roughness: 0.35,
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.6,
    metalness: 0.85,
    roughness: 0.2,
  });

  const sId = skin.id;

  // =========================================================================
  // 1. GUERREIRO
  // =========================================================================
  if (sId === 'guerreiro_obsidiana') {
    // Ombreiras de obsidiana pontiagudas com runas violetas
    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x181824, metalness: 0.8, roughness: 0.2 });
    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 5), obsidianMat);
      spike.position.set(side * 0.25, 0.54, 0);
      spike.rotation.z = -side * 0.5;
      const runeR = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), glowMat);
      runeR.position.set(side * 0.23, 0.58, 0);
      skinGroup.add(spike, runeR);
    }
    // Shards de obsidiana orbitando o escudo
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(-0.25, 0.42, 0.1);
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.032), glowMat);
      shard.position.set(Math.cos(angle) * 0.16, 0, Math.sin(angle) * 0.16);
      orbit.add(shard);
    }
    skinGroup.add(orbit);
  } else if (sId === 'guerreiro_imperial') {
    // Capa carmesim imperial com detalhes em ouro nas costas
    const capeGeo = new THREE.BoxGeometry(0.26, 0.38, 0.018);
    const capeMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.5 });
    const cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.34, -0.13);
    cape.rotation.x = 0.16;
    skinGroup.add(cape);

    // Crista / pluma vermelha-dourada imperial no topo do elmo
    const plume = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.18), goldTrimMat);
    plume.position.set(0, 0.78, 0.02);
    skinGroup.add(plume);

    // Coroa de louros dourada flutuando
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.014, 6, 18), goldTrimMat);
    halo.name = 'skinHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.85, 0);
    skinGroup.add(halo);
  }

  // =========================================================================
  // 2. ARQUEIRO
  // =========================================================================
  else if (sId === 'arqueiro_silvestre') {
    // Manto de folhagens esmeralda nas costas
    const leafMantle = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.02), skinThemeMat);
    leafMantle.position.set(0, 0.36, -0.12);
    leafMantle.rotation.x = 0.14;
    skinGroup.add(leafMantle);

    // Motes verdes florestais orbitando o arco
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(-0.25, 0.44, 0.15);
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.TetrahedronGeometry(0.028), glowMat);
      leaf.position.set(Math.cos(angle) * 0.15, 0, Math.sin(angle) * 0.15);
      orbit.add(leaf);
    }
    skinGroup.add(orbit);
  } else if (sId === 'arqueiro_estelar') {
    // Asas etéreas celestes estelares nas costas
    const starWingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.85,
    });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.015), starWingMat);
      wing.position.set(side * 0.16, 0.48, -0.12);
      wing.rotation.set(0.1, side * 0.25, -side * 0.35);
      skinGroup.add(wing);
    }
    // Esferas estelares celestes orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.52, 0);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), glowMat);
      star.position.set(Math.cos(angle) * 0.28, 0, Math.sin(angle) * 0.28);
      orbit.add(star);
    }
    skinGroup.add(orbit);
  }

  // =========================================================================
  // 3. MAGO
  // =========================================================================
  else if (sId === 'mago_cinzas') {
    // Brasas e espinhos de basalto incandescente nos ombros
    const basaltMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.6 });
    for (const side of [-1, 1]) {
      const rock = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 5), basaltMat);
      rock.position.set(side * 0.24, 0.52, 0);
      rock.rotation.z = -side * 0.45;
      const ember = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), glowMat);
      ember.position.set(side * 0.24, 0.56, 0);
      skinGroup.add(rock, ember);
    }
    // Orbe de magma orbitando o cajado
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0.26, 0.72, 0.12);
    const magmaOrb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), glowMat);
    magmaOrb.position.set(0.12, 0, 0);
    orbit.add(magmaOrb);
    skinGroup.add(orbit);
  } else if (sId === 'mago_primordial') {
    // Disco solar radiante com raios flamejantes atrás da cabeça
    const sunHalo = new THREE.Group();
    sunHalo.name = 'skinHalo';
    sunHalo.position.set(0, 0.68, -0.1);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.018, 8, 24), glowMat);
    sunHalo.add(ring);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.08, 4), glowMat);
      ray.position.set(Math.cos(angle) * 0.18, Math.sin(angle) * 0.18, 0);
      ray.rotation.z = angle - Math.PI / 2;
      sunHalo.add(ray);
    }
    skinGroup.add(sunHalo);

    // Orbe solar flamejante no topo do cajado
    const miniSun = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), glowMat);
    miniSun.position.set(0.26, 0.78, 0.12);
    skinGroup.add(miniSun);
  }

  // =========================================================================
  // 4. CURANDEIRO
  // =========================================================================
  else if (sId === 'curandeiro_aurora') {
    // Auréola da aurora matinal dourada flutuando sobre a cabeça
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 8, 24), glowMat);
    halo.name = 'skinHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.82, 0);
    skinGroup.add(halo);

    // Gema da alvorada flutuando sobre o báculo
    const dawnGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038), glowMat);
    dawnGem.position.set(0.25, 0.74, 0.12);
    skinGroup.add(dawnGem);
  } else if (sId === 'curandeiro_celeste') {
    // Asas de anjo celestes translúcidas
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.82,
    });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.015), wingMat);
      wing.position.set(side * 0.18, 0.48, -0.14);
      wing.rotation.set(0.12, side * 0.28, -side * 0.4);
      skinGroup.add(wing);
    }
    // Auréola celestial
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 8, 24), glowMat);
    halo.name = 'skinHalo';
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.84, 0);
    skinGroup.add(halo);

    // Orbes de cura orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.5, 0);
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * Math.PI * 2;
      const healOrb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), glowMat);
      healOrb.position.set(Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3);
      orbit.add(healOrb);
    }
    skinGroup.add(orbit);
  }

  // =========================================================================
  // 5. ASSASSINO
  // =========================================================================
  else if (sId === 'assassino_fantasma') {
    // Cauda de fumaça / névoa espectral ciano translúcida
    const mistMat = new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.7,
    });
    const mistTail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 6), mistMat);
    mistTail.position.set(0, 0.26, -0.12);
    mistTail.rotation.x = -0.35;
    skinGroup.add(mistTail);

    // Wisps de almas fantasmagóricas orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.46, 0);
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * Math.PI * 2;
      const wisp = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), glowMat);
      wisp.position.set(Math.cos(angle) * 0.26, 0, Math.sin(angle) * 0.26);
      orbit.add(wisp);
    }
    skinGroup.add(orbit);
  } else if (sId === 'assassino_eclipse') {
    // Anel do eclipse sombrio flutuando nas costas com corona violeta
    const eclipseHalo = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 24), glowMat);
    eclipseHalo.name = 'skinHalo';
    eclipseHalo.position.set(0, 0.52, -0.14);
    skinGroup.add(eclipseHalo);

    // Fitas de sombra nas costas
    for (const side of [-1, 1]) {
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.012), skinThemeMat);
      ribbon.position.set(side * 0.12, 0.32, -0.13);
      ribbon.rotation.set(0.15, 0, side * 0.2);
      skinGroup.add(ribbon);
    }
  }

  // =========================================================================
  // 6. CAVALEIRO ARCANO
  // =========================================================================
  else if (sId === 'cavaleiro_arcano_astral') {
    // Disco rúnico astral azul cobalto nas costas
    const astralDisc = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.016, 8, 24), glowMat);
    astralDisc.name = 'skinHalo';
    astralDisc.position.set(0, 0.5, -0.14);
    skinGroup.add(astralDisc);

    // Ombreiras com espinhos de tempestade azul
    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 5), glowMat);
      spike.position.set(side * 0.25, 0.54, 0);
      spike.rotation.z = -side * 0.5;
      skinGroup.add(spike);
    }
  } else if (sId === 'cavaleiro_arcano_vazio') {
    // Cristal de fenda abissal violeta flutuando entre os ombros
    const riftCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.048), glowMat);
    riftCrystal.position.set(0, 0.58, -0.12);
    skinGroup.add(riftCrystal);

    // Chifres de fenda dimensional no elmo
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 5), glowMat);
      horn.position.set(side * 0.1, 0.76, 0);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = -0.2;
      skinGroup.add(horn);
    }
  }

  // =========================================================================
  // 7. NECROMANTE
  // =========================================================================
  else if (sId === 'necromante_lamentos') {
    // Crânios / almas espectrais verdes orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.54, 0);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const soul = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), glowMat);
      soul.position.set(Math.cos(angle) * 0.28, Math.sin(angle * 2) * 0.04, Math.sin(angle) * 0.28);
      orbit.add(soul);
    }
    skinGroup.add(orbit);

    // Manto de espinhos de osso
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.5 });
    for (const side of [-1, 1]) {
      const bone = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 5), boneMat);
      bone.position.set(side * 0.22, 0.52, -0.06);
      bone.rotation.z = -side * 0.4;
      skinGroup.add(bone);
    }
  } else if (sId === 'necromante_crepusculo') {
    // Coroa de ametista e ossos necróticos
    const crown = new THREE.Group();
    crown.position.set(0, 0.78, 0);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.015, 6, 18), glowMat);
    band.rotation.x = Math.PI / 2;
    crown.add(band);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.08, 4), glowMat);
      spike.position.set(Math.cos(angle) * 0.115, 0.04, Math.sin(angle) * 0.115);
      crown.add(spike);
    }
    skinGroup.add(crown);

    // Silhueta de foice etérea flutuando nas costas
    const scytheBlade = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 16, Math.PI * 0.8), glowMat);
    scytheBlade.position.set(0.08, 0.5, -0.15);
    scytheBlade.rotation.set(0, 0, -0.6);
    skinGroup.add(scytheBlade);
  }

  // =========================================================================
  // 8. DRUIDA
  // =========================================================================
  else if (sId === 'druida_primavera') {
    // Galhos floridos de cerejeira como chifres na cabeça
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 0.6 });
    for (const side of [-1, 1]) {
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.18), woodMat);
      branch.position.set(side * 0.11, 0.76, 0);
      branch.rotation.z = -side * 0.4;
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), flowerMat);
      flower.position.set(side * 0.16, 0.84, 0);
      skinGroup.add(branch, flower);
    }
    // Pétalas rosadas mágicas orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.46, 0);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.015, 0.035), flowerMat);
      petal.position.set(Math.cos(angle) * 0.28, 0, Math.sin(angle) * 0.28);
      orbit.add(petal);
    }
    skinGroup.add(orbit);
  } else if (sId === 'druida_lobo') {
    // Capuz de pele do Lobo Ancestral com orelhas pontiagudas
    const furMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 4), furMat);
      ear.position.set(side * 0.09, 0.78, -0.02);
      ear.rotation.z = -side * 0.25;
      skinGroup.add(ear);
    }
    // Olhos e presas brilhantes de predador ancestral
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.08, 4), glowMat);
      fang.position.set(side * 0.07, 0.58, 0.13);
      fang.rotation.x = Math.PI;
      skinGroup.add(fang);
    }
  }

  // =========================================================================
  // 9. MAGO RÚNICO
  // =========================================================================
  else if (sId === 'mago_runico_astral') {
    // Disco de anéis rúnicos concêntricos flutuando nas costas
    const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 28), glowMat);
    runeRing.name = 'skinHalo';
    runeRing.position.set(0, 0.52, -0.15);
    skinGroup.add(runeRing);

    // 3 Runas arcanas azuis orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.52, 0);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const runeStone = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.02), glowMat);
      runeStone.position.set(Math.cos(angle) * 0.32, 0, Math.sin(angle) * 0.32);
      orbit.add(runeStone);
    }
    skinGroup.add(orbit);
  } else if (sId === 'mago_runico_prateado') {
    // Prisma prateado espelhado flutuando
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0xcbd5e1,
      emissiveIntensity: 0.6,
      metalness: 0.95,
      roughness: 0.1,
    });
    const silverRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 6, 24), silverMat);
    silverRing.name = 'skinHalo';
    silverRing.position.set(0, 0.52, -0.14);
    skinGroup.add(silverRing);

    // Orbes prateados orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.5, 0);
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * Math.PI * 2;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), silverMat);
      orb.position.set(Math.cos(angle) * 0.28, 0, Math.sin(angle) * 0.28);
      orbit.add(orb);
    }
    skinGroup.add(orbit);
  }

  // =========================================================================
  // 10. BERSERKER
  // =========================================================================
  else if (sId === 'berserker_vulcao') {
    // Espinhos de rocha vulcânica incandescente nos ombros
    const magmaMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.7 });
    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 5), magmaMat);
      spike.position.set(side * 0.26, 0.54, 0);
      spike.rotation.z = -side * 0.5;
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), glowMat);
      core.position.set(side * 0.26, 0.58, 0);
      skinGroup.add(spike, core);
    }
    // Crista de magma no elmo
    const magmaCrest = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), glowMat);
    magmaCrest.position.set(0, 0.8, 0);
    skinGroup.add(magmaCrest);
  } else if (sId === 'berserker_gladiador') {
    // Colossal crista espartana/gladiador no elmo
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.24), glowMat);
    crest.position.set(0, 0.8, 0.02);
    skinGroup.add(crest);

    // Ombreiras pesadas com fitas de batalha carmesins
    for (const side of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.12), skinThemeMat);
      pad.position.set(side * 0.26, 0.52, 0);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 4), glowMat);
      spike.position.set(side * 0.26, 0.6, 0);
      skinGroup.add(pad, spike);
    }
  }

  // =========================================================================
  // 11. CARRASCO DO VAZIO
  // =========================================================================
  else if (sId === 'carrasco_samurai') {
    // Chifres em crescente de ouro/ametista estilo Samurai Kabuto (Maedate)
    const crescentGeo = new THREE.TorusGeometry(0.12, 0.016, 6, 16, Math.PI * 0.8);
    const crescent = new THREE.Mesh(crescentGeo, glowMat);
    crescent.position.set(0, 0.8, 0.08);
    crescent.rotation.set(-0.2, 0, 0);
    skinGroup.add(crescent);

    // Meia-máscara Menpo oni com presas violetas
    for (const side of [-1, 1]) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 4), glowMat);
      fang.position.set(side * 0.045, 0.62, 0.14);
      fang.rotation.x = Math.PI;
      skinGroup.add(fang);
    }
  } else if (sId === 'carrasco_prateado') {
    // Faixa cerimonial prateada nas costas
    const sash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.015), glowMat);
    sash.position.set(0, 0.34, -0.13);
    sash.rotation.x = 0.18;
    skinGroup.add(sash);

    // Crista samurai prateada reluzente
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.16, 4), glowMat);
    crest.position.set(0, 0.8, 0.04);
    skinGroup.add(crest);
  }

  // =========================================================================
  // 12. PALADINO
  // =========================================================================
  else if (sId === 'paladino_solar') {
    // Asas solares radiantes de pura luz
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.018), glowMat);
      wing.position.set(side * 0.2, 0.5, -0.14);
      wing.rotation.set(0.15, side * 0.3, -side * 0.45);
      skinGroup.add(wing);
    }
    // Auréola solar com raios sobre o elmo
    const sunCorona = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 8, 24), glowMat);
    sunCorona.name = 'skinHalo';
    sunCorona.rotation.x = Math.PI / 2;
    sunCorona.position.set(0, 0.85, 0);
    skinGroup.add(sunCorona);
  } else if (sId === 'paladino_platina') {
    // Asas de querubim de platina celeste
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.016), glowMat);
      wing.position.set(side * 0.18, 0.5, -0.14);
      wing.rotation.set(0.12, side * 0.25, -side * 0.4);
      skinGroup.add(wing);
    }
    // Coroa celeste sobre a cabeça
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 20), glowMat);
    crown.name = 'skinHalo';
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.84, 0);
    skinGroup.add(crown);
  }

  // =========================================================================
  // 13. LANCEIRO
  // =========================================================================
  else if (sId === 'lanceiro_dragao') {
    // Asas dracônicas carmesins nas costas
    for (const side of [-1, 1]) {
      const dWing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.018), glowMat);
      dWing.position.set(side * 0.19, 0.48, -0.13);
      dWing.rotation.set(0.15, side * 0.28, -side * 0.42);
      skinGroup.add(dWing);
    }
    // Chifres dracônicos no elmo
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.15, 5), glowMat);
      horn.position.set(side * 0.11, 0.78, 0);
      horn.rotation.z = -side * 0.45;
      horn.rotation.x = -0.2;
      skinGroup.add(horn);
    }
  } else if (sId === 'lanceiro_relampago') {
    // Asas elétricas de relâmpago nas costas
    for (const side of [-1, 1]) {
      const boltWing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.015), glowMat);
      boltWing.position.set(side * 0.18, 0.48, -0.13);
      boltWing.rotation.set(0.1, side * 0.3, -side * 0.5);
      skinGroup.add(boltWing);
    }
    // Anel de faíscas ao redor da lança
    const sparkRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), glowMat);
    sparkRing.position.set(0.24, 0.65, 0.1);
    sparkRing.rotation.x = Math.PI / 2;
    skinGroup.add(sparkRing);
  }

  // =========================================================================
  // 14. BARDO
  // =========================================================================
  else if (sId === 'bardo_lua') {
    // Crescente lunar prateado flutuando no alaúde
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 18, Math.PI * 0.75), glowMat);
    moon.position.set(-0.16, 0.55, 0.12);
    moon.rotation.z = 0.4;
    skinGroup.add(moon);

    // Notas musicais prateadas flutuando em órbita
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.5, 0);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const note = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), glowMat);
      note.position.set(Math.cos(angle) * 0.28, Math.sin(angle * 2) * 0.05, Math.sin(angle) * 0.28);
      orbit.add(note);
    }
    skinGroup.add(orbit);
  } else if (sId === 'bardo_maestro') {
    // Clave celestial e auréola de harmonia no topo
    const clefHalo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 24), glowMat);
    clefHalo.name = 'skinHalo';
    clefHalo.position.set(0, 0.84, 0);
    clefHalo.rotation.x = Math.PI / 2;
    skinGroup.add(clefHalo);

    // Caudas do fraque de maestro elegante
    for (const side of [-1, 1]) {
      const coatTail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.015), skinThemeMat);
      coatTail.position.set(side * 0.08, 0.26, -0.12);
      coatTail.rotation.set(0.18, 0, side * 0.15);
      skinGroup.add(coatTail);
    }
  }

  // =========================================================================
  // 15. MAGO DE GELO
  // =========================================================================
  else if (sId === 'mago_gelo_principe') {
    // Coroa de cristais de gelo pontiagudos
    const crown = new THREE.Group();
    crown.position.set(0, 0.78, 0);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 5), glowMat);
      icicle.position.set(Math.cos(angle) * 0.11, 0.05, Math.sin(angle) * 0.11);
      crown.add(icicle);
    }
    skinGroup.add(crown);

    // Ombreiras com estalactites de gelo perpétuo
    for (const side of [-1, 1]) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 5), glowMat);
      spire.position.set(side * 0.25, 0.54, 0);
      spire.rotation.z = -side * 0.45;
      skinGroup.add(spire);
    }
  } else if (sId === 'mago_gelo_cosmico') {
    // Auréola de cometa congelado com rastro estelar
    const cometHalo = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 24), glowMat);
    cometHalo.name = 'skinHalo';
    cometHalo.position.set(0, 0.6, -0.14);
    skinGroup.add(cometHalo);

    // Orbe de geada cósmica orbitando
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.52, 0);
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * Math.PI * 2;
      const iceOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.038), glowMat);
      iceOrb.position.set(Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3);
      orbit.add(iceOrb);
    }
    skinGroup.add(orbit);
  }

  // =========================================================================
  // 16. SNIPER
  // =========================================================================
  else if (sId === 'sniper_tatico') {
    // Visor tático cibernético com feixe de mira holográfico verde
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.06), glowMat);
    visor.position.set(0, 0.66, 0.12);
    skinGroup.add(visor);

    // Mochila de comunicação e equipamento de campo nas costas
    const packMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.1), packMat);
    backpack.position.set(0, 0.44, -0.14);
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2), glowMat);
    antenna.position.set(0.06, 0.58, -0.14);
    skinGroup.add(backpack, antenna);
  } else if (sId === 'sniper_cosmico') {
    // Mira holográfica giratória flutuando em frente ao rifle
    const reticle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16), glowMat);
    reticle.name = 'skinHalo';
    reticle.position.set(0.16, 0.46, 0.32);
    skinGroup.add(reticle);

    // Bateria quântica de plasma nas costas com aletas aerodinâmicas
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.18, 0.1), glowMat);
      fin.position.set(side * 0.14, 0.46, -0.13);
      fin.rotation.y = side * 0.35;
      skinGroup.add(fin);
    }
  }

  // =========================================================================
  // 17. MAGO ELÉTRICO
  // =========================================================================
  else if (sId === 'mago_eletrico_plasma') {
    // Hastes condutoras tesla nos ombros com arcos de plasma
    for (const side of [-1, 1]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.18), glowMat);
      rod.position.set(side * 0.24, 0.56, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), glowMat);
      cap.position.set(side * 0.24, 0.65, 0);
      skinGroup.add(rod, cap);
    }
    // Esferas de plasma em órbita rápida
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.52, 0);
    for (let i = 0; i < 2; i++) {
      const angle = (i / 2) * Math.PI * 2;
      const plasmaOrb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), glowMat);
      plasmaOrb.position.set(Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3);
      orbit.add(plasmaOrb);
    }
    skinGroup.add(orbit);
  } else if (sId === 'mago_eletrico_dourado') {
    // Tambores do Trovão Raijin flutuando em arco nas costas
    const drumMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
    const raijinRing = new THREE.Group();
    raijinRing.name = 'skinHalo';
    raijinRing.position.set(0, 0.54, -0.15);
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 1.5 - Math.PI * 0.75;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 12), drumMat);
      drum.position.set(Math.cos(angle) * 0.22, Math.sin(angle) * 0.22, 0);
      drum.rotation.x = Math.PI / 2;
      const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), glowMat);
      emblem.position.set(Math.cos(angle) * 0.22, Math.sin(angle) * 0.22, 0.025);
      raijinRing.add(drum, emblem);
    }
    skinGroup.add(raijinRing);
  }

  // =========================================================================
  // 18. OMNIMAGO
  // =========================================================================
  else if (sId === 'omnimago_celestial') {
    // Anéis giroscópicos astrais orbitando ao redor do herói
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.014, 8, 32), glowMat);
    ring1.name = 'skinHalo';
    ring1.rotation.set(0.4, 0.2, 0);
    ring1.position.set(0, 0.46, 0);
    skinGroup.add(ring1);

    // Prisma cósmico acima da cabeça
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), glowMat);
    prism.position.set(0, 0.86, 0);
    skinGroup.add(prism);
  } else if (sId === 'omnimago_avatar') {
    // 4 Orbes dos Elementos Cósmicos em órbita contínua
    const orbit = new THREE.Group();
    orbit.name = 'skinOrbit';
    orbit.position.set(0, 0.52, 0);

    const elementalColors = [
      0xef4444, // Fogo Carmesim
      0x38bdf8, // Gelo Cristalino
      0xfacc15, // Raio Dourado
      0x22c55e, // Vento Esmeralda
    ];

    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const elemMat = new THREE.MeshStandardMaterial({
        color: elementalColors[i],
        emissive: elementalColors[i],
        emissiveIntensity: 1.0,
      });
      const elemOrb = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), elemMat);
      elemOrb.position.set(Math.cos(angle) * 0.34, 0, Math.sin(angle) * 0.34);
      orbit.add(elemOrb);
    }
    skinGroup.add(orbit);

    // Auréola dos quatro quadrantes nas costas
    const quadHalo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 24), glowMat);
    quadHalo.name = 'skinHalo';
    quadHalo.position.set(0, 0.54, -0.15);
    skinGroup.add(quadHalo);
  }

  // =========================================================================
  // 19. MAGO DE VENTO
  // =========================================================================
  else if (sId === 'mago_vento_tufoes') {
    // Espiral de tufão tropical verde-esmeralda ao redor da cintura
    const cyclone = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 24), glowMat);
    cyclone.name = 'skinOrbit';
    cyclone.rotation.x = Math.PI / 2;
    cyclone.position.set(0, 0.32, 0);
    skinGroup.add(cyclone);

    // Fitas de vento saindo dos ombros
    for (const side of [-1, 1]) {
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.35, 0.012), glowMat);
      ribbon.position.set(side * 0.16, 0.38, -0.12);
      ribbon.rotation.set(0.18, 0, side * 0.28);
      skinGroup.add(ribbon);
    }
  } else if (sId === 'mago_vento_celestial') {
    // Asas etéreas celestes de brisa comprimida
    const windWingMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.85,
      transparent: true,
      opacity: 0.8,
    });
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.015), windWingMat);
      wing.position.set(side * 0.18, 0.5, -0.14);
      wing.rotation.set(0.12, side * 0.28, -side * 0.42);
      skinGroup.add(wing);
    }
    // Coroa celeste dos ventos flutuando sobre a cabeça
    const windCrown = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.015, 8, 24), glowMat);
    windCrown.name = 'skinHalo';
    windCrown.rotation.x = Math.PI / 2;
    windCrown.position.set(0, 0.84, 0);
    skinGroup.add(windCrown);
  }
  // 25. XAMÃ
  else if (sId === 'xama_tempestade') {
    const stormHalo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 16), createGlowMat(0x06b6d4, 1.8));
    stormHalo.rotation.x = Math.PI / 2;
    stormHalo.position.set(0, 0.92, 0);
    skinGroup.add(stormHalo);
  } else if (sId === 'xama_ancestral') {
    const aura = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 18), createGlowMat(0xf59e0b, 2.0));
    aura.rotation.x = Math.PI / 2;
    aura.position.set(0, 0.12, 0);
    skinGroup.add(aura);
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 6, 14), createGlowMat(0xfde047, 1.8));
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.96, 0);
    skinGroup.add(crown);
  }
  // 26. ARTÍFICE
  else if (sId === 'artifice_voltaico') {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 6, 16), createGlowMat(0xfacc15, 1.8));
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, 0.56, 0);
    skinGroup.add(coil);
  } else if (sId === 'artifice_aegis') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.025, 6, 16), createGlowMat(0xc084fc, 1.9));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.14, 0);
    skinGroup.add(ring);
  }
  // 27. CAVALEIRO
  else if (sId === 'cavaleiro_carmesim') {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 6), createGlowMat(0xef4444, 1.7));
    crest.position.set(0, 1.20, -0.04);
    skinGroup.add(crest);
  } else if (sId === 'cavaleiro_campeao') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 6, 16), createGlowMat(0xfde047, 2.0));
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.22, -0.02);
    skinGroup.add(halo);
  }
  // 28. CANHONEIRO
  else if (sId === 'canhoneiro_corsario') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.02, 6, 14), createGlowMat(0x2dd4bf, 1.6));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.10, 0);
    skinGroup.add(ring);
  } else if (sId === 'canhoneiro_imperial') {
    const crown = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.022, 6, 14), createGlowMat(0xfbbf24, 2.0));
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.96, 0);
    skinGroup.add(crown);
  }

  return skinGroup;
}

// ============================================================================
// REAL-TIME GLB SKIN PALETTE RECOLORING & ANCHORED 3D ACCESSORIES (SHOP SKINS)
// ============================================================================

const PRESERVE_GLB_MATS = [
  'skin', 'eye_dark', 'eye_catch', 'blush', 'bone', 'skull', 'antler', 'fur',
  'feather', 'teeth', 'tooth', 'cheek', 'flesh', 'mouth', 'tongue',
];
const HAIR_GLB_MATS = ['hair', 'beard', 'stache', 'mane'];
const TRIM_GLB_MATS = ['gold', 'trim', 'brass', 'clasp', 'buckle', 'crown', 'halo', 'ring'];
const LEATHER_GLB_MATS = ['leather', 'boot', 'shoe', 'belt', 'strap', 'keg_wood', 'wood', 'bark'];
const EMISSIVE_GLB_MATS = [
  'glow', 'gem', 'neon', 'flame', 'rage', 'fuse', 'acid', 'reag', 'blossom',
  'laser', 'soul', 'fut_', 'past_vio', 'el_', 'prism', 'vital', 'ether', 'volt',
];
const WEAPON_GLB_MESHES = [
  'sw_', 'sword', 'blade', 'light_blade', 'sun_sword', 'void_katana', 'katana',
  'bow', 'arrow', 'quiver', 'staff', 'wand', 'lance', 'joust_lance', 'spear',
  'axe', 'scythe', 'dag', 'dagger', 'knife', 'kunai', 'tanto', 'rap_',
  'rifle', 'r_stock', 'r_body', 'r_barrel', 'r_muzzle', 'r_scope', 'r_slens',
  'gun', 'cannon', 'cband', 'cmuzzle', 'blaster', 'shield', 'holy_shield',
  'cav_shield', 'tome', 'book', 'rbook', 's_book', 'lute', 'harp', 'card',
  'tcard', 'totem', 'tst_', 'sst_', 'rst_', 'ost_', 'ist_', 'wst_',
  'flask', 'vial', 'potion', 'wrench',
];

const RAINBOW_SPECTRUM = [0xf43f5e, 0xfb923c, 0xfde047, 0x34d399, 0x38bdf8, 0xa855f7];

/**
 * Re-palettes a real Blender chibi .glb model using a Shop Skin's multi-slot palette
 * while preserving skin tone, eyes, blush, bone, and natural face readability.
 */
export function applyGlbSkinPalette(model: THREE.Group, skin: ClassSkin): void {
  const pal = skin.glbPalette;
  if (!pal) return;

  const clothMainCol = new THREE.Color(pal.clothMain);
  const clothSubCol = new THREE.Color(pal.clothSub);
  const armorCol = new THREE.Color(pal.armor);
  const trimCol = new THREE.Color(pal.trim);
  const leatherCol = new THREE.Color(pal.leather ?? 0x3f2618);
  const weaponCol = new THREE.Color(pal.weapon);
  const glowCol = new THREE.Color(pal.glow);
  const glow2Col = new THREE.Color(pal.glow2 ?? pal.glow);

  const slotIndexByMatName = new Map<string, number>();
  let clothCounter = 0;
  let glowCounter = 0;

  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !child.material) return;
    const meshName = (child.name || '').toLowerCase();
    const isWeaponMesh = WEAPON_GLB_MESHES.some((k) => meshName.startsWith(k) || meshName.includes(k));

    const mats = Array.isArray(child.material) ? child.material : [child.material];
    const updated = mats.map((rawMat) => {
      if (!(rawMat instanceof THREE.MeshStandardMaterial)) return rawMat;
      const mat = rawMat.clone();
      const mname = (mat.name || '').toLowerCase().split('.')[0];

      // 1. Preserve face, skin, dark eyes, catchlights, blush, bone, feathers
      if (PRESERVE_GLB_MATS.some((p) => mname.includes(p))) {
        return mat;
      }

      // 2. Glowing eye irises
      if (mname.startsWith('eye_') || mname.includes('iris')) {
        mat.color.copy(glowCol);
        mat.emissive.copy(glowCol);
        mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 1.25);
        return mat;
      }

      // 3. Emissive / gems / runes / crystals
      const hasEmissive =
        (mat.emissiveIntensity > 0.08 && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.08) ||
        EMISSIVE_GLB_MATS.some((k) => mname.includes(k));
      if (hasEmissive) {
        const idx = slotIndexByMatName.get(`em:${mname}`) ?? glowCounter++;
        slotIndexByMatName.set(`em:${mname}`, idx);
        const chosen = idx % 2 === 0 ? glowCol : glow2Col;
        mat.color.copy(chosen).lerp(new THREE.Color(0xffffff), 0.16);
        mat.emissive.copy(chosen);
        mat.emissiveIntensity = Math.max(mat.emissiveIntensity, 1.5);
        return mat;
      }

      // 4. Hair / beard / mane
      if (HAIR_GLB_MATS.some((h) => mname.includes(h))) {
        if (pal.hair !== undefined) {
          mat.color.setHex(pal.hair);
        }
        return mat;
      }

      // 5. Trim / gold / brass / clasps
      if (TRIM_GLB_MATS.some((t) => mname.includes(t))) {
        mat.color.copy(trimCol);
        mat.metalness = 0.86;
        mat.roughness = 0.24;
        return mat;
      }

      // 6. Dedicated weapon recoloring
      if (isWeaponMesh) {
        if (mat.metalness >= 0.4) {
          mat.color.copy(weaponCol);
          mat.metalness = Math.max(mat.metalness, 0.78);
          mat.roughness = Math.min(mat.roughness, 0.28);
        } else {
          mat.color.copy(weaponCol).lerp(trimCol, 0.25);
        }
        return mat;
      }

      // 7. Leather / boots / wood
      if (LEATHER_GLB_MATS.some((l) => mname.includes(l))) {
        mat.color.copy(leatherCol);
        return mat;
      }

      // 8. Metallic armor plates
      const isArmor =
        mat.metalness >= 0.42 ||
        ['steel', 'iron', 'plate', 'armor', 'metal', 'silver', 'helm', 'cuirass', 'gunmetal', 'barrel'].some((a) =>
          mname.includes(a)
        );
      if (isArmor) {
        mat.color.copy(armorCol);
        mat.metalness = pal.metalness ?? 0.82;
        mat.roughness = pal.roughness ?? 0.26;
        if (pal.rainbowShimmer) {
          mat.emissive.copy(glowCol);
          mat.emissiveIntensity = 0.14;
        }
        return mat;
      }

      // 9. Cloth / robes / tunics / capes — alternate main & secondary palette slots per material name
      let cSlot = slotIndexByMatName.get(`cl:${mname}`);
      if (cSlot === undefined) {
        cSlot = clothCounter++;
        slotIndexByMatName.set(`cl:${mname}`, cSlot);
      }
      mat.color.copy(cSlot % 2 === 0 ? clothMainCol : clothSubCol);
      if (pal.rainbowShimmer && cSlot % 2 === 0) {
        mat.emissive.copy(glow2Col);
        mat.emissiveIntensity = 0.10;
      }
      return mat;
    });

    child.material = Array.isArray(child.material) ? updated : updated[0];
  });
}

/**
 * Builds dynamically-anchored 3D accessories (crowns, prismatic rainbow halos, wings,
 * orbiting shards/orbs, pauldrons, floor auras) for shop skins using the real GLB bounds.
 */
export function createShopSkinAccessories3D(model: THREE.Group, skin: ClassSkin): THREE.Group | null {
  const pal = skin.glbPalette;
  const accs = pal?.accessories;
  if (!pal || !accs || accs.length === 0) return null;

  const a = measureModelLineageAnchors(model);
  const fs = a.featureScale;
  const group = new THREE.Group();
  group.name = 'skinVisualGroup';

  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    emissive: pal.trim,
    emissiveIntensity: 0.35,
    metalness: 0.88,
    roughness: 0.2,
  });
  const glowMat = createGlowMat(pal.glow, 1.35);
  const glow2Mat = createGlowMat(pal.glow2 ?? pal.glow, 1.35);
  const armorMat = new THREE.MeshStandardMaterial({
    color: pal.armor,
    metalness: 0.82,
    roughness: 0.25,
  });

  for (const acc of accs) {
    if (acc === 'crown') {
      const crown = new THREE.Group();
      crown.position.set(0, a.headTopY + 0.02, a.headCenterZ);
      crown.scale.setScalar(fs);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 8, 20), trimMat);
      band.rotation.x = Math.PI / 2;
      crown.add(band);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.06, 5), trimMat);
        spike.position.set(Math.cos(ang) * 0.11, 0.032, Math.sin(ang) * 0.11);
        crown.add(spike);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), glowMat);
      gem.position.set(0, 0.028, 0.125);
      crown.add(gem);
      group.add(crown);
    } else if (acc === 'halo') {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.16 * fs, 0.016 * fs, 8, 24), glowMat);
      halo.name = 'skinHalo';
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, a.haloY, a.headCenterZ);
      group.add(halo);
    } else if (acc === 'prism_halo') {
      // Multi-color rainbow halo floating cleanly above the hero's head/hat
      const haloGroup = new THREE.Group();
      haloGroup.name = 'skinOrbit';
      haloGroup.position.set(0, a.haloY, a.headCenterZ);
      const segArc = (Math.PI * 2) / RAINBOW_SPECTRUM.length;
      RAINBOW_SPECTRUM.forEach((hex, idx) => {
        const seg = new THREE.Mesh(
          new THREE.TorusGeometry(0.165 * fs, 0.018 * fs, 8, 10, segArc * 0.92),
          createGlowMat(hex, 1.5)
        );
        seg.rotation.x = Math.PI / 2;
        seg.rotation.z = idx * segArc;
        haloGroup.add(seg);

        const pipAng = (idx + 0.5) * segArc;
        const pip = new THREE.Mesh(new THREE.OctahedronGeometry(0.022 * fs, 0), createGlowMat(hex, 1.7));
        pip.position.set(Math.cos(pipAng) * 0.165 * fs, 0.02 * fs, Math.sin(pipAng) * 0.165 * fs);
        haloGroup.add(pip);
      });
      group.add(haloGroup);
    } else if (acc === 'back_ring') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24 * fs, 0.016 * fs, 8, 24), glowMat);
      ring.name = 'skinHalo';
      ring.position.set(0, a.backY + 0.12, a.backZ - 0.05);
      group.add(ring);
    } else if (acc === 'ground_aura') {
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.35, 0.015, 8, 28),
        pal.rainbowShimmer ? createGlowMat(pal.glow, 1.6) : glowMat
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.set(0, 0.086, 0);
      group.add(aura);
    } else if (acc === 'spiked_pauldrons') {
      for (const side of [-1, 1]) {
        const spk = new THREE.Mesh(new THREE.ConeGeometry(0.036 * fs, 0.13 * fs, 6), armorMat);
        spk.position.set(side * (a.shoulderHalfX + 0.02), a.shoulderY + 0.03, 0);
        spk.rotation.z = -side * 0.52;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022 * fs, 0), glowMat);
        gem.position.set(side * (a.shoulderHalfX + 0.01), a.shoulderY + 0.055, 0.02);
        group.add(spk, gem);
      }
    } else if (acc === 'wings') {
      for (const side of [-1, 1]) {
        const wGroup = new THREE.Group();
        wGroup.name = side < 0 ? 'skinWingL' : 'skinWingR';
        wGroup.position.set(side * 0.09, a.backY + 0.04, a.backZ - 0.03);
        wGroup.rotation.y = side * 0.28;
        for (let f = 0; f < 3; f++) {
          const mat = pal.rainbowShimmer
            ? createGlowMat(RAINBOW_SPECTRUM[(f * 2 + (side > 0 ? 1 : 0)) % RAINBOW_SPECTRUM.length], 1.15)
            : f === 0
              ? glowMat
              : trimMat;
          const feather = new THREE.Mesh(
            new THREE.CapsuleGeometry((0.036 - f * 0.005) * fs, (0.24 - f * 0.04) * fs, 6, 8),
            mat
          );
          feather.position.set(side * (0.15 + f * 0.068) * fs, (0.11 - f * 0.055) * fs, -0.02);
          feather.rotation.z = -side * (0.48 + f * 0.18);
          wGroup.add(feather);
        }
        group.add(wGroup);
      }
    } else if (acc === 'dragon_wings') {
      for (const side of [-1, 1]) {
        const wGroup = new THREE.Group();
        wGroup.name = side < 0 ? 'skinWingL' : 'skinWingR';
        wGroup.position.set(side * 0.09, a.backY + 0.04, a.backZ - 0.03);
        wGroup.rotation.y = side * 0.28;
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.30 * fs, 0.22 * fs, 0.022),
          pal.rainbowShimmer ? createGlowMat(pal.glow, 1.1) : glowMat
        );
        blade.position.set(side * 0.16 * fs, 0.07 * fs, -0.02);
        blade.rotation.z = -side * 0.34;
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.03 * fs, 0.14 * fs, 5), trimMat);
        claw.position.set(side * 0.29 * fs, 0.18 * fs, -0.02);
        claw.rotation.z = -side * 0.45;
        wGroup.add(blade, claw);
        group.add(wGroup);
      }
    } else if (acc === 'orbit_shards' || acc === 'orbit_orbs' || acc === 'prism_orbs') {
      const orbit = new THREE.Group();
      orbit.name = 'skinOrbit';
      orbit.position.set(0, a.orbitY + 0.06, 0);
      const count = acc === 'prism_orbs' ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const mat =
          acc === 'prism_orbs'
            ? createGlowMat(RAINBOW_SPECTRUM[(i * 2) % RAINBOW_SPECTRUM.length], 1.55)
            : i % 2 === 0
              ? glowMat
              : glow2Mat;
        const geo =
          acc === 'orbit_orbs'
            ? new THREE.SphereGeometry(0.032 * fs, 10, 10)
            : new THREE.OctahedronGeometry(0.036 * fs, 0);
        const mesh = new THREE.Mesh(geo, mat);
        if (acc === 'orbit_shards' || acc === 'prism_orbs') {
          mesh.scale.set(0.75, 1.35, 0.75);
        }
        mesh.position.set(
          Math.cos(ang) * a.orbitRadius,
          Math.sin(ang * 2) * 0.04,
          Math.sin(ang) * a.orbitRadius
        );
        orbit.add(mesh);
      }
      group.add(orbit);
    }
  }

  return group;
}

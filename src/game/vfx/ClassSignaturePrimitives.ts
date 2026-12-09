import * as THREE from 'three';

// ============================================================================
// CACHED PROCEDURAL CANVAS TEXTURES (Shared safely across VFX instances)
// ============================================================================
const textureCache = new Map<string, THREE.CanvasTexture>();

function hexToCss(hex: number): string {
  return `#${(hex & 0xffffff).toString(16).padStart(6, '0')}`;
}

function getOrCreateCanvasTexture(
  cacheKey: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void
): THREE.CanvasTexture | null {
  const existing = textureCache.get(cacheKey);
  if (existing) return existing;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getRuneSigilTexture(primaryColor: number, secondaryColor: number = 0xffffff): THREE.CanvasTexture | null {
  const key = `rune_${primaryColor.toString(16)}_${secondaryColor.toString(16)}`;
  return getOrCreateCanvasTexture(key, 256, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    const pCss = hexToCss(primaryColor);
    const sCss = hexToCss(secondaryColor);

    ctx.clearRect(0, 0, s, s);

    // Soft radial aura
    const grad = ctx.createRadialGradient(cx, cy, s * 0.08, cx, cy, s * 0.48);
    grad.addColorStop(0, `${sCss}55`);
    grad.addColorStop(0.55, `${pCss}33`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Outer & inner rings
    ctx.strokeStyle = pCss;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.44, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = sCss;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.37, 0, Math.PI * 2);
    ctx.stroke();

    // 6-pointed arcane hexagram
    for (let t = 0; t < 2; t++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (t * Math.PI) / 3 - Math.PI / 2;
        const x = cx + Math.cos(a) * s * 0.36;
        const y = cy + Math.sin(a) * s * 0.36;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = t === 0 ? pCss : sCss;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // 12 radial rune tick marks
    ctx.strokeStyle = sCss;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * s * 0.38, cy + Math.sin(a) * s * 0.38);
      ctx.lineTo(cx + Math.cos(a) * s * 0.43, cy + Math.sin(a) * s * 0.43);
      ctx.stroke();
    }

    // Inner core circle
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.14, 0, Math.PI * 2);
    ctx.strokeStyle = pCss;
    ctx.lineWidth = 3;
    ctx.stroke();
  });
}

export function getClockworkDialTexture(goldColor: number, accentColor: number): THREE.CanvasTexture | null {
  const key = `clock_${goldColor.toString(16)}_${accentColor.toString(16)}`;
  return getOrCreateCanvasTexture(key, 256, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;
    const gCss = hexToCss(goldColor);
    const aCss = hexToCss(accentColor);

    ctx.clearRect(0, 0, s, s);

    // Translucent dark-gold backdrop
    const grad = ctx.createRadialGradient(cx, cy, s * 0.05, cx, cy, s * 0.47);
    grad.addColorStop(0, `${aCss}44`);
    grad.addColorStop(0.7, 'rgba(15, 10, 22, 0.72)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.47, 0, Math.PI * 2);
    ctx.fill();

    // Outer ornate bezel
    ctx.strokeStyle = gCss;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = aCss;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 12 Roman numerals around the dial
    const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = gCss;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
      const rx = cx + Math.cos(a) * s * 0.39;
      const ry = cy + Math.sin(a) * s * 0.39;
      ctx.fillText(numerals[i], rx, ry);
    }

    // Inner star ticks
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI * 2) / 24;
      ctx.strokeStyle = i % 2 === 0 ? gCss : aCss;
      ctx.lineWidth = i % 2 === 0 ? 2.2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * s * 0.25, cy + Math.sin(a) * s * 0.25);
      ctx.lineTo(cx + Math.cos(a) * s * 0.31, cy + Math.sin(a) * s * 0.31);
      ctx.stroke();
    }
  });
}

export function getTarotCardTexture(primaryColor: number, goldColor: number = 0xfacc15): THREE.CanvasTexture | null {
  const key = `tarot_${primaryColor.toString(16)}_${goldColor.toString(16)}`;
  return getOrCreateCanvasTexture(key, 128, (ctx, s) => {
    const pCss = hexToCss(primaryColor);
    const gCss = hexToCss(goldColor);

    // Rich dark-mystic card body
    const bg = ctx.createLinearGradient(0, 0, s, s);
    bg.addColorStop(0, '#1e1038');
    bg.addColorStop(0.5, pCss);
    bg.addColorStop(1, '#120826');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, s, s);

    // Double gilded frame
    ctx.strokeStyle = gCss;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, s - 12, s - 12);
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, s - 28, s - 28);

    // Central radiant arcane diamond & 4-point star
    const cx = s / 2;
    const cy = s / 2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx, cy + 30);
    ctx.lineTo(cx - 22, cy);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = gCss;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner ring
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fillStyle = gCss;
    ctx.fill();
  });
}

// ============================================================================
// 1. CARTOMANTE — 3D GILDED TAROT CARD MESH
// ============================================================================
export function createTarotCardMesh(
  width = 0.24,
  height = 0.36,
  primaryColor = 0x8b5cf6,
  goldColor = 0xfacc15
): THREE.Group {
  const group = new THREE.Group();
  const tex = getTarotCardTexture(primaryColor, goldColor);

  const cardGeo = new THREE.BoxGeometry(width, height, 0.018);
  const faceMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: tex ?? undefined,
    transparent: true,
    opacity: 0.96,
  });
  const edgeMat = new THREE.MeshBasicMaterial({
    color: goldColor,
    transparent: true,
    opacity: 0.96,
  });

  const card = new THREE.Mesh(cardGeo, [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]);
  group.add(card);

  // Subtle outer luminous halo border
  const glowGeo = new THREE.PlaneGeometry(width * 1.18, height * 1.14);
  const glowMat = new THREE.MeshBasicMaterial({
    color: primaryColor,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glow = new THREE.Mesh(glowGeo, glowMat);
  group.add(glow);

  return group;
}

// ============================================================================
// 2. CEIFADOR — GIANT 3D SPECTRAL SCYTHE MESH
// ============================================================================
export function createSpectralScytheMesh(
  primaryColor = 0xdc2626,
  edgeColor = 0x34d399,
  scale = 1.0
): THREE.Group {
  const group = new THREE.Group();

  // Long dark spectral shaft
  const shaftGeo = new THREE.CylinderGeometry(0.032 * scale, 0.026 * scale, 1.85 * scale, 8);
  const shaftMat = new THREE.MeshBasicMaterial({
    color: 0x18181b,
    transparent: true,
    opacity: 0.92,
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = 0.72 * scale;
  group.add(shaft);

  // Curved lethal crescent scythe blade
  const bladeArc = new THREE.RingGeometry(0.55 * scale, 0.92 * scale, 22, 1, -0.35, Math.PI * 0.72);
  const bladeMat = new THREE.MeshBasicMaterial({
    color: primaryColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blade = new THREE.Mesh(bladeArc, bladeMat);
  blade.rotation.x = -Math.PI / 2;
  blade.position.set(1.15 * scale, 0, -0.45 * scale);
  group.add(blade);

  // Razor glowing outer edge
  const edgeArc = new THREE.RingGeometry(0.84 * scale, 0.98 * scale, 22, 1, -0.35, Math.PI * 0.74);
  const edgeMat = new THREE.MeshBasicMaterial({
    color: edgeColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const edge = new THREE.Mesh(edgeArc, edgeMat);
  edge.rotation.x = -Math.PI / 2;
  edge.position.set(1.15 * scale, 0.015, -0.45 * scale);
  group.add(edge);

  return group;
}

// ============================================================================
// 3. DANÇARINA DO TEMPO & ARTÍFICE — 3D BRASS GEAR & ASTRAL CLOCKWORK DIAL
// ============================================================================
export function createBrassGearMesh(
  radius = 0.45,
  teeth = 10,
  color = 0xf59e0b
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });

  const rimGeo = new THREE.RingGeometry(radius * 0.62, radius * 0.88, teeth * 2);
  rimGeo.rotateX(-Math.PI / 2);
  group.add(new THREE.Mesh(rimGeo, mat));

  const hubGeo = new THREE.RingGeometry(radius * 0.14, radius * 0.30, 12);
  hubGeo.rotateX(-Math.PI / 2);
  group.add(new THREE.Mesh(hubGeo, mat));

  // Gear teeth & inner spokes
  const toothGeo = new THREE.BoxGeometry(radius * 0.18, 0.03, radius * 0.24);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(a) * radius * 0.95, 0, Math.sin(a) * radius * 0.95);
    t.rotation.y = -a + Math.PI / 2;
    group.add(t);
  }
  const spokeGeo = new THREE.BoxGeometry(radius * 1.45, 0.02, radius * 0.11);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(spokeGeo, mat);
    sp.rotation.y = (i * Math.PI) / 3;
    group.add(sp);
  }

  return group;
}

export function createClockworkDialMesh(
  radius = 1.35,
  goldColor = 0xfbbf24,
  accentColor = 0xef4444
): { group: THREE.Group; hourHand: THREE.Group; minuteHand: THREE.Group; gears: THREE.Group[] } {
  const group = new THREE.Group();
  const tex = getClockworkDialTexture(goldColor, accentColor);

  const dialGeo = new THREE.CircleGeometry(radius, 36);
  dialGeo.rotateX(-Math.PI / 2);
  const dialMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: tex ?? undefined,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dial = new THREE.Mesh(dialGeo, dialMat);
  dial.position.y = 0.05;
  group.add(dial);

  // Hour Hand
  const hourHand = new THREE.Group();
  hourHand.position.y = 0.08;
  const hGeo = new THREE.BoxGeometry(0.06, 0.025, radius * 0.52);
  hGeo.translate(0, 0, -radius * 0.24);
  hourHand.add(new THREE.Mesh(hGeo, new THREE.MeshBasicMaterial({ color: goldColor, transparent: true, opacity: 0.96 })));
  group.add(hourHand);

  // Minute Hand
  const minuteHand = new THREE.Group();
  minuteHand.position.y = 0.10;
  const mGeo = new THREE.BoxGeometry(0.04, 0.025, radius * 0.78);
  mGeo.translate(0, 0, -radius * 0.36);
  minuteHand.add(new THREE.Mesh(mGeo, new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.98 })));
  group.add(minuteHand);

  // 3 Interlocking 3D Floating Brass Gears around dial
  const gears: THREE.Group[] = [];
  const gearSpecs = [
    { x: radius * 0.65, y: 0.22, z: radius * 0.45, r: radius * 0.32, c: goldColor },
    { x: -radius * 0.62, y: 0.30, z: -radius * 0.38, r: radius * 0.26, c: accentColor },
    { x: radius * 0.25, y: 0.18, z: -radius * 0.68, r: radius * 0.22, c: goldColor },
  ];
  for (const gs of gearSpecs) {
    const g = createBrassGearMesh(gs.r, 8, gs.c);
    g.position.set(gs.x, gs.y, gs.z);
    group.add(g);
    gears.push(g);
  }

  return { group, hourHand, minuteHand, gears };
}

// ============================================================================
// 4. ALQUIMISTA — 3D POTION FLASK MESH
// ============================================================================
export function createAlchemyFlaskMesh(
  liquidColor = 0x84cc16,
  rimColor = 0xf59e0b
): THREE.Group {
  const group = new THREE.Group();

  // Glowing liquid bulb
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 12),
    new THREE.MeshBasicMaterial({ color: liquidColor, transparent: true, opacity: 0.95 })
  );
  group.add(bulb);

  // Translucent glass shell
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 14, 12),
    new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(glass);

  // Brass neck & cork stopper
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.085, 0.15, 10),
    new THREE.MeshBasicMaterial({ color: rimColor })
  );
  neck.position.y = 0.22;
  group.add(neck);

  const cork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.046, 0.08, 8),
    new THREE.MeshBasicMaterial({ color: 0x78350f })
  );
  cork.position.y = 0.31;
  group.add(cork);

  return group;
}

// ============================================================================
// 5. BARDO — 3D MUSICAL NOTE MESH
// ============================================================================
export function createMusicalNoteMesh(color = 0xfacc15, isDouble = false): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const head1 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat);
  head1.scale.set(1.25, 0.85, 0.6);
  group.add(head1);

  const stem1 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.28, 0.028), mat);
  stem1.position.set(0.065, 0.14, 0);
  group.add(stem1);

  if (isDouble) {
    const head2 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mat);
    head2.scale.set(1.25, 0.85, 0.6);
    head2.position.set(0.18, 0.05, 0);
    group.add(head2);

    const stem2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.28, 0.028), mat);
    stem2.position.set(0.245, 0.19, 0);
    group.add(stem2);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.042, 0.03), mat);
    beam.position.set(0.155, 0.295, 0);
    beam.rotation.z = 0.25;
    group.add(beam);
  } else {
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.028), mat);
    flag.position.set(0.115, 0.245, 0);
    flag.rotation.z = -0.45;
    group.add(flag);
  }

  return group;
}

// ============================================================================
// 6. DRUIDA — 3D LOTUS BLOSSOM MESH
// ============================================================================
export function createLotusBloomMesh(
  petalColor = 0x34d399,
  coreColor = 0xfef08a,
  scale = 1.0
): THREE.Group {
  const group = new THREE.Group();
  const petalMat = new THREE.MeshBasicMaterial({
    color: petalColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const petalGeo = new THREE.ConeGeometry(0.18 * scale, 0.52 * scale, 4);
  petalGeo.translate(0, 0.26 * scale, 0);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = a;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.rotation.x = 0.95;
    pivot.add(petal);
    group.add(pivot);
  }

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18 * scale, 0),
    new THREE.MeshBasicMaterial({
      color: coreColor,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  core.position.y = 0.16 * scale;
  group.add(core);

  return group;
}

// ============================================================================
// 7. NECROMANTE — 3D SPECTRAL SKULL MESH
// ============================================================================
export function createSpectralSkullMesh(
  boneColor = 0xc084fc,
  eyeColor = 0xfef08a
): THREE.Group {
  const group = new THREE.Group();
  const skullMat = new THREE.MeshBasicMaterial({
    color: boneColor,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skullMat);
  cranium.position.y = 0.08;
  group.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.16), skullMat);
  jaw.position.set(0, -0.07, 0.04);
  group.add(jaw);

  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor, transparent: true, opacity: 0.98 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), eyeMat);
    eye.position.set(sx * 0.068, 0.07, 0.16);
    group.add(eye);
  }

  return group;
}

// ============================================================================
// 8. PALADINO & CURANDEIRO — 3D ANGELIC LIGHT WINGS & CELESTIAL GREATSWORD
// ============================================================================
export function createAngelicWingsMesh(
  primaryColor = 0xfef08a,
  secondaryColor = 0xffffff,
  span = 1.0
): { group: THREE.Group; leftWing: THREE.Group; rightWing: THREE.Group } {
  const group = new THREE.Group();
  const mat1 = new THREE.MeshBasicMaterial({
    color: primaryColor,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mat2 = new THREE.MeshBasicMaterial({
    color: secondaryColor,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const buildHalf = (dir: number) => {
    const wing = new THREE.Group();
    const feathers = [
      { len: 1.05, y: 0.36, rotZ: -0.35 },
      { len: 0.92, y: 0.18, rotZ: -0.15 },
      { len: 0.76, y: 0.0,  rotZ:  0.08 },
      { len: 0.58, y: -0.16, rotZ: 0.28 },
    ];
    feathers.forEach((f, idx) => {
      const geo = new THREE.ConeGeometry(0.11 * span, f.len * span, 4);
      geo.rotateZ(dir * -Math.PI / 2);
      geo.translate(dir * (f.len * 0.5 * span), 0, 0);
      const mesh = new THREE.Mesh(geo, idx % 2 === 0 ? mat1 : mat2);
      mesh.position.set(dir * 0.08, f.y * span, -idx * 0.03);
      mesh.rotation.z = dir * f.rotZ;
      wing.add(mesh);
    });
    return wing;
  };

  const leftWing = buildHalf(1);
  const rightWing = buildHalf(-1);
  group.add(leftWing, rightWing);
  return { group, leftWing, rightWing };
}

export function createCelestialSwordMesh(
  bladeColor = 0xfef08a,
  hiltColor = 0xf59e0b,
  length = 2.6
): THREE.Group {
  const group = new THREE.Group();

  const bladeGeo = new THREE.ConeGeometry(0.24, length, 4);
  bladeGeo.rotateX(Math.PI); // Point downward toward ground!
  const blade = new THREE.Mesh(
    bladeGeo,
    new THREE.MeshBasicMaterial({
      color: bladeColor,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  blade.position.y = length * 0.5;
  group.add(blade);

  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.12, 0.16),
    new THREE.MeshBasicMaterial({ color: hiltColor, transparent: true, opacity: 0.95 })
  );
  guard.position.y = length;
  group.add(guard);

  const grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.52, 8),
    new THREE.MeshBasicMaterial({ color: hiltColor, transparent: true, opacity: 0.95 })
  );
  grip.position.y = length + 0.28;
  group.add(grip);

  return group;
}

// ============================================================================
// 9. XAMÃ — 3D FLOATING TRIBAL SPIRIT MASK PROJECTION
// ============================================================================
export function createTribalMaskMesh(
  maskColor = 0x14b8a6,
  eyeColor = 0xfef08a
): THREE.Group {
  const group = new THREE.Group();
  const maskMat = new THREE.MeshBasicMaterial({
    color: maskColor,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const face = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.14), maskMat);
  group.add(face);

  const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor, transparent: true, opacity: 0.98 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), eyeMat);
    eye.position.set(sx * 0.12, 0.08, 0.09);
    group.add(eye);
  }

  // Crown of 5 spirit feathers
  for (let i = 0; i < 5; i++) {
    const a = -0.75 + i * (1.5 / 4);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 4), i % 2 === 0 ? eyeMat : maskMat);
    f.position.set(Math.sin(a) * 0.32, 0.36 + Math.cos(a) * 0.12, 0);
    f.rotation.z = -a;
    group.add(f);
  }

  return group;
}

// ============================================================================
// 10. CAVALEIRO & LANCEIRO — 3D JOUSTING LANCE + MACH WIND CONES
// ============================================================================
export function createJoustingLanceMesh(
  primaryColor = 0xfacc15,
  secondaryColor = 0x38bdf8,
  length = 1.9
): THREE.Group {
  const group = new THREE.Group();

  // Sharp forward-pointing lance cone (+Z local)
  const lanceGeo = new THREE.ConeGeometry(0.22, length, 8);
  lanceGeo.rotateX(Math.PI / 2);
  const lance = new THREE.Mesh(
    lanceGeo,
    new THREE.MeshBasicMaterial({
      color: primaryColor,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(lance);

  // 2 Mach wind-shear rings trailing along lance
  for (let i = 0; i < 2; i++) {
    const rGeo = new THREE.TorusGeometry(0.32 + i * 0.16, 0.032, 8, 20);
    const ring = new THREE.Mesh(
      rGeo,
      new THREE.MeshBasicMaterial({
        color: secondaryColor,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring.position.z = -0.15 - i * 0.45;
    group.add(ring);
  }

  return group;
}

// ============================================================================
// 11. MAGO DE VENTO — 3D FUNNEL TORNADO MESH
// ============================================================================
export function createTornadoFunnelMesh(
  radius = 0.85,
  height = 3.2,
  primaryColor = 0x14b8a6,
  secondaryColor = 0xccfbf1
): THREE.Group {
  const group = new THREE.Group();
  const rings: THREE.Mesh[] = [];
  const count = 8;

  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const r = radius * (0.26 + t * 0.95);
    const torusGeo = new THREE.TorusGeometry(r, 0.055 + t * 0.035, 8, 22);
    torusGeo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? primaryColor : secondaryColor,
      transparent: true,
      opacity: 0.78 - t * 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(torusGeo, mat);
    ring.position.y = 0.18 + t * height;
    ring.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
    group.add(ring);
    rings.push(ring);
  }

  group.userData = { rings };
  return group;
}

// ============================================================================
// 12. MAGO RÚNICO & CAVALEIRO ARCANO — 3D FLOATING RUNE OBELISK
// ============================================================================
export function createRuneObeliskMesh(
  bodyColor = 0x06b6d4,
  glowColor = 0xfef08a,
  scale = 1.0
): THREE.Group {
  const group = new THREE.Group();

  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18 * scale, 0),
    new THREE.MeshBasicMaterial({
      color: bodyColor,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  crystal.scale.set(0.75, 2.1, 0.75);
  group.add(crystal);

  const wire = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.21 * scale, 0),
    new THREE.MeshBasicMaterial({
      color: glowColor,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
    })
  );
  wire.scale.set(0.82, 2.2, 0.82);
  group.add(wire);

  return group;
}

// ============================================================================
// 13. SHARED MAGIC SIGIL FLOOR DISC (Procedural Rune Circle with Additive Glow)
// ============================================================================
export function createFloorSigilMesh(
  radius = 1.1,
  primaryColor = 0x34d399,
  secondaryColor = 0xfef08a
): THREE.Mesh {
  const tex = getRuneSigilTexture(primaryColor, secondaryColor);
  const geo = new THREE.CircleGeometry(radius, 32);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    map: tex ?? undefined,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.04;
  return mesh;
}

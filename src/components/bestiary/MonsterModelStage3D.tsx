import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createMonsterUnit, type MonsterDefinition } from '../../data/monsters';
import { createOrganicMiniatureModel } from '../../game/MiniatureBuilder3D';
import {
  AVAILABLE_GLB_MODELS,
  apply3DModelToMiniature,
  loadUnitModel,
} from '../../game/ModelLoader3D';
import { getUnitGlbAnimator } from '../../game/GlbAnimationController';
import type { Unit } from '../../types/game';

export interface MonsterAnimCapabilities {
  hasIdle: boolean;
  hasAttack: boolean;
  hasSkill: boolean;
}

export interface MonsterAnimCommand {
  state: 'idle' | 'attack' | 'skill';
  nonce: number;
}

export interface MonsterModelStage3DProps {
  monster: MonsterDefinition;
  autoRotate: boolean;
  resetCameraSignal: number;
  animCommand?: MonsterAnimCommand | null;
  onLoadingChange?: (isLoading: boolean) => void;
  onAnimationsReady?: (caps: MonsterAnimCapabilities) => void;
}

const emptyGroup = () => new THREE.Group();

/**
 * Safely disposes Three.js resources in a monster preview figure without corrupting
 * shared BufferGeometries owned by ModelLoader3D's in-memory GLB cache.
 */
function disposeMonsterFigure(fig: THREE.Object3D, hasGlbChar: boolean): void {
  const animator = getUnitGlbAnimator(fig);
  if (animator) {
    animator.dispose();
    delete fig.userData.glbAnimController;
  }

  const glbChar = hasGlbChar ? fig.getObjectByName('miniatureChar') : null;
  const glbMeshes = new Set<THREE.Object3D>();
  if (glbChar) {
    glbChar.traverse((c) => glbMeshes.add(c));
  }

  fig.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (!glbMeshes.has(obj) && obj.geometry) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    }
  });
}

function getCameraFraming(isBoss: boolean, isMiniBoss: boolean) {
  const mult = isBoss ? 1.48 : isMiniBoss ? 1.24 : 1.02;
  return {
    pos: new THREE.Vector3(1.62 * mult, 1.28 * mult, 2.02 * mult),
    target: new THREE.Vector3(0, isBoss ? 0.82 : isMiniBoss ? 0.68 : 0.56, 0),
    minDist: isBoss ? 1.35 : 0.95,
    maxDist: isBoss ? 6.2 : 4.5,
  };
}

export const MonsterModelStage3D: React.FC<MonsterModelStage3DProps> = ({
  monster,
  autoRotate,
  resetCameraSignal,
  animCommand,
  onLoadingChange,
  onAnimationsReady,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const activeFigureRef = useRef<{ group: THREE.Group; hasGlbChar: boolean } | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const auraRingRef = useRef<THREE.Mesh | null>(null);
  const auraRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const monsterMetaRef = useRef({
    isBoss: Boolean(monster.isBoss),
    isMiniBoss: Boolean(monster.isMiniBoss),
  });
  const onLoadingChangeRef = useRef(onLoadingChange);
  const onAnimationsReadyRef = useRef(onAnimationsReady);

  useEffect(() => {
    onLoadingChangeRef.current = onLoadingChange;
    onAnimationsReadyRef.current = onAnimationsReady;
  }, [onLoadingChange, onAnimationsReady]);

  useEffect(() => {
    monsterMetaRef.current = {
      isBoss: Boolean(monster.isBoss),
      isMiniBoss: Boolean(monster.isMiniBoss),
    };
  }, [monster.isBoss, monster.isMiniBoss]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Reset camera on demand
  useEffect(() => {
    if (resetCameraSignal === 0) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const { isBoss, isMiniBoss } = monsterMetaRef.current;
    const framing = getCameraFraming(isBoss, isMiniBoss);
    camera.position.copy(framing.pos);
    controls.target.copy(framing.target);
    controls.update();
  }, [resetCameraSignal]);

  // Play requested animation preview clip (Repouso / Ataque / Habilidade)
  useEffect(() => {
    if (!animCommand || !activeFigureRef.current) return;
    const animator = getUnitGlbAnimator(activeFigureRef.current.group);
    if (!animator) return;

    if (animCommand.state === 'idle') {
      animator.play('idle', { loop: true, fadeDuration: 0.14 });
    } else if (animCommand.state === 'attack') {
      animator.play('attack', { loop: false, returnToIdle: true, fadeDuration: 0.1 });
    } else if (animCommand.state === 'skill') {
      animator.play('skill', { loop: false, returnToIdle: true, fadeDuration: 0.1 });
    }
  }, [animCommand]);

  // Initialize Three.js WebGL scene once on mount & cleanly dispose on unmount
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 80);
    const initFraming = getCameraFraming(
      monsterMetaRef.current.isBoss,
      monsterMetaRef.current.isMiniBoss
    );
    camera.position.copy(initFraming.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Subtle PBR environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.5;
    pmremGenerator.dispose();

    // Clean 3-point showcase lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x161925, 0.7);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dc, 1.45);
    key.position.set(5, 10, 6.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    const d = 4.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xf43f5e, 0.85);
    rim.position.set(-5.5, 6.5, -6.5);
    scene.add(rim);
    rimLightRef.current = rim;

    const fill = new THREE.DirectionalLight(0xffffff, 0.36);
    fill.position.set(-4, 3, 5);
    scene.add(fill);

    // Shadow catcher disk beneath pedestal
    const shadowGeo = new THREE.CircleGeometry(3.2, 48);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.4 });
    const shadowFloor = new THREE.Mesh(shadowGeo, shadowMat);
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.004;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // Subtle pedestal aura ring (scales up for Mini-Boss / Boss)
    const auraRingGeo = new THREE.RingGeometry(0.48, 0.68, 48);
    const auraRingMat = new THREE.MeshBasicMaterial({
      color: 0xe65353,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const auraRing = new THREE.Mesh(auraRingGeo, auraRingMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.003;
    scene.add(auraRing);
    auraRingRef.current = auraRing;
    auraRingMatRef.current = auraRingMat;

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.45;
    controls.minDistance = initFraming.minDist;
    controls.maxDistance = initFraming.maxDist;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.target.copy(initFraming.target);
    controls.update();
    controlsRef.current = controls;

    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now * 0.003;

      if (activeFigureRef.current) {
        const animator = getUnitGlbAnimator(activeFigureRef.current.group);
        animator?.update(dt);
      }

      const baseOpacity = monsterMetaRef.current.isBoss ? 0.34 : 0.22;
      auraRingMat.opacity = baseOpacity + Math.sin(elapsed * 1.5) * 0.08;

      contentGroup.traverse((child) => {
        if (child.name === 'spinningOrb') {
          child.rotation.y += 0.035;
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      if (activeFigureRef.current) {
        disposeMonsterFigure(
          activeFigureRef.current.group,
          activeFigureRef.current.hasGlbChar
        );
        activeFigureRef.current = null;
      }
      contentGroup.clear();
      shadowGeo.dispose();
      shadowMat.dispose();
      auraRingGeo.dispose();
      auraRingMat.dispose();
      controls.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
      contentGroupRef.current = null;
      rimLightRef.current = null;
      auraRingRef.current = null;
      auraRingMatRef.current = null;
    };
  }, []);

  // Load selected monster model whenever monster changes
  useEffect(() => {
    const contentGroup = contentGroupRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!contentGroup) return;

    let cancelled = false;

    if (activeFigureRef.current) {
      disposeMonsterFigure(
        activeFigureRef.current.group,
        activeFigureRef.current.hasGlbChar
      );
      activeFigureRef.current = null;
    }
    contentGroup.clear();
    onAnimationsReadyRef.current?.({ hasIdle: false, hasAttack: false, hasSkill: false });

    const isBoss = Boolean(monster.isBoss);
    const isMiniBoss = Boolean(monster.isMiniBoss);
    const accentHex = isBoss
      ? '#C084FC'
      : isMiniBoss
      ? '#F59E0B'
      : monster.color || '#E65353';

    if (rimLightRef.current) {
      rimLightRef.current.color.set(accentHex);
      rimLightRef.current.intensity = isBoss ? 1.1 : isMiniBoss ? 0.95 : 0.8;
    }
    if (auraRingMatRef.current && auraRingRef.current) {
      auraRingMatRef.current.color.set(accentHex);
      const ringScale = isBoss ? 1.48 : isMiniBoss ? 1.24 : 1.0;
      auraRingRef.current.scale.set(ringScale, ringScale, 1);
    }

    // Frame camera for monster tier
    if (camera && controls) {
      const framing = getCameraFraming(isBoss, isMiniBoss);
      camera.position.copy(framing.pos);
      controls.target.copy(framing.target);
      controls.minDistance = framing.minDist;
      controls.maxDistance = framing.maxDist;
      controls.update();
    }

    const unit: Unit = createMonsterUnit(
      monster.typeId,
      `bestiary_${monster.typeId}`,
      0,
      0,
      0,
      isBoss
    );

    const wantGlb = AVAILABLE_GLB_MODELS.has(unit.avatarKey);
    const fig = createOrganicMiniatureModel(unit, emptyGroup, emptyGroup, !wantGlb);
    contentGroup.add(fig);
    activeFigureRef.current = { group: fig, hasGlbChar: false };

    if (wantGlb) {
      onLoadingChangeRef.current?.(true);
      loadUnitModel(unit.avatarKey, isBoss || isMiniBoss).then((loaded) => {
        if (cancelled) return;
        if (loaded) {
          apply3DModelToMiniature(fig, unit, () => {
            if (cancelled) return;
            if (activeFigureRef.current && activeFigureRef.current.group === fig) {
              activeFigureRef.current.hasGlbChar = true;
            }
            const animator = getUnitGlbAnimator(fig);
            onAnimationsReadyRef.current?.({
              hasIdle: Boolean(animator?.hasClip('idle')),
              hasAttack: Boolean(animator?.hasClip('attack')),
              hasSkill: Boolean(animator?.hasClip('skill')),
            });
            onLoadingChangeRef.current?.(false);
          });
        } else {
          onLoadingChangeRef.current?.(false);
        }
      });
    } else {
      onLoadingChangeRef.current?.(false);
    }

    return () => {
      cancelled = true;
    };
  }, [monster]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label={`Visualização 3D de ${monster.name}`}
    />
  );
};


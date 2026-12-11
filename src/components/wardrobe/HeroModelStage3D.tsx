import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createPlayerUnit } from '../../data/units';
import { createOrganicMiniatureModel } from '../../game/MiniatureBuilder3D';
import {
  AVAILABLE_GLB_MODELS,
  apply3DModelToMiniature,
  getSkinModelKey,
  loadSkinModel,
  loadUnitModel,
} from '../../game/ModelLoader3D';
import { refreshLineageVisualsForModel } from '../../game/LineageVisuals3D';
import { getUnitGlbAnimator } from '../../game/GlbAnimationController';
import type { ClassSkin, Unit } from '../../types/game';

export interface HeroModelStage3DProps {
  classKey: string;
  skin: ClassSkin;
  lineageId: string | null;
  autoRotate: boolean;
  resetCameraSignal: number;
  onLoadingChange?: (isLoading: boolean) => void;
}

const emptyGroup = () => new THREE.Group();

/**
 * Safely disposes Three.js resources inside a preview figure without corrupting
 * shared BufferGeometries owned by ModelLoader3D's in-memory GLB cache.
 */
function disposePreviewFigure(fig: THREE.Object3D, hasGlbChar: boolean): void {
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
      // Only dispose geometry if it was created procedurally (not cached from GLTF)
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

export const HeroModelStage3D: React.FC<HeroModelStage3DProps> = ({
  classKey,
  skin,
  lineageId,
  autoRotate,
  resetCameraSignal,
  onLoadingChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const activeFigureRef = useRef<{
    group: THREE.Group;
    hasGlbChar: boolean;
    rootBone: THREE.Object3D | null;
    restRootY: number;
  } | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const floorGlowMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const onLoadingChangeRef = useRef(onLoadingChange);

  useEffect(() => {
    onLoadingChangeRef.current = onLoadingChange;
  }, [onLoadingChange]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Camera reset trigger
  useEffect(() => {
    if (resetCameraSignal === 0) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    camera.position.set(1.55, 1.28, 2.05);
    controls.target.set(0, 0.56, 0);
    controls.update();
  }, [resetCameraSignal]);

  // Initialize Three.js WebGL scene once on mount & cleanly dispose on unmount
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 80);
    camera.position.set(1.55, 1.28, 2.05);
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
    renderer.toneMappingExposure = 1.04;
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
    scene.environmentIntensity = 0.52;
    pmremGenerator.dispose();

    // Clean 3-point showcase lighting (no dev grid)
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x161925, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff1dc, 1.48);
    key.position.set(4.5, 9, 6);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    const d = 3.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.8);
    rim.position.set(-5, 6, -6);
    scene.add(rim);
    rimLightRef.current = rim;

    const fill = new THREE.DirectionalLight(0xffffff, 0.38);
    fill.position.set(-4, 3, 5);
    scene.add(fill);

    // Soft shadow catcher under pedestal
    const shadowGeo = new THREE.CircleGeometry(2.6, 48);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.38 });
    const shadowFloor = new THREE.Mesh(shadowGeo, shadowMat);
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.004;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // Subtle thematic floor aura ring around the pedestal
    const auraRingGeo = new THREE.RingGeometry(0.46, 0.64, 48);
    const auraRingMat = new THREE.MeshBasicMaterial({
      color: 0xd4ad65,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const auraRing = new THREE.Mesh(auraRingGeo, auraRingMat);
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.003;
    scene.add(auraRing);
    floorGlowMatRef.current = auraRingMat;

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.5;
    controls.minDistance = 1.1;
    controls.maxDistance = 4.4;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI * 0.51;
    controls.target.set(0, 0.56, 0);
    controls.update();
    controlsRef.current = controls;

    let animId = 0;
    let lastTime = performance.now();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const elapsed = now * 0.003;

      // Update native Blender idle clip if present, keeping Root bone grounded on pedestal
      if (activeFigureRef.current) {
        const animator = getUnitGlbAnimator(activeFigureRef.current.group);
        animator?.update(dt);
        if (activeFigureRef.current.rootBone) {
          activeFigureRef.current.rootBone.position.y = activeFigureRef.current.restRootY;
        }
      }

      // Subtle breathing pulse on pedestal floor aura
      auraRingMat.opacity = 0.22 + Math.sin(elapsed * 1.4) * 0.07;

      // Animate lineage/skin accessories (wings, halos, orbiting orbs)
      contentGroup.traverse((child) => {
        if (
          child.name === 'spinningOrb' ||
          child.name === 'lineageOrbit' ||
          child.name === 'skinOrbit'
        ) {
          child.rotation.y += 0.035;
        } else if (child.name === 'lineageHalo' || child.name === 'skinHalo') {
          child.rotation.z += 0.022;
        } else if (child.name === 'lineageWingL' || child.name === 'skinWingL') {
          child.rotation.y = -0.28 - Math.sin(elapsed * 3.0) * 0.14;
        } else if (child.name === 'lineageWingR' || child.name === 'skinWingR') {
          child.rotation.y = 0.28 + Math.sin(elapsed * 3.0) * 0.14;
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      if (activeFigureRef.current) {
        disposePreviewFigure(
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
      floorGlowMatRef.current = null;
    };
  }, []);

  // Load / swap hero model whenever class, skin, or lineage changes
  useEffect(() => {
    const contentGroup = contentGroupRef.current;
    if (!contentGroup) return;

    let cancelled = false;

    // Clean up previous preview figure
    if (activeFigureRef.current) {
      disposePreviewFigure(
        activeFigureRef.current.group,
        activeFigureRef.current.hasGlbChar
      );
      activeFigureRef.current = null;
    }
    contentGroup.clear();

    // Update subtle rim light and floor ring tint to match the skin theme
    const accentHex = skin.accentGlow || skin.color || '#D4AD65';
    if (rimLightRef.current) {
      rimLightRef.current.color.set(accentHex);
    }
    if (floorGlowMatRef.current) {
      floorGlowMatRef.current.color.set(accentHex);
    }

    const skinForUnit = skin.unlockedByDefault || skin.id.endsWith('_default') ? null : skin;
    const effectiveLineage = lineageId && lineageId !== 'none' ? lineageId : null;

    const unit: Unit = createPlayerUnit(
      classKey,
      `wardrobe_${classKey}`,
      0,
      0,
      10,
      0,
      0,
      0,
      0,
      0,
      0,
      [],
      {},
      [],
      undefined,
      undefined,
      undefined,
      skinForUnit,
      effectiveLineage
    );
    if (!effectiveLineage) {
      unit.lineageId = undefined;
      unit.lineageColor = undefined;
    }

    const skinGlbKey = getSkinModelKey(unit);
    const hasCustomSkin = Boolean(unit.skinId && !unit.skinId.endsWith('_default'));
    const hasShopGlbPalette = Boolean(skin.glbPalette);
    const wantSkinGlb = Boolean(skinGlbKey);
    const wantBaseGlb = (!hasCustomSkin || hasShopGlbPalette) && AVAILABLE_GLB_MODELS.has(unit.avatarKey);
    const wantGlb = wantSkinGlb || wantBaseGlb;

    const fig = createOrganicMiniatureModel(unit, emptyGroup, emptyGroup, !wantGlb);
    contentGroup.add(fig);
    activeFigureRef.current = { group: fig, hasGlbChar: false, rootBone: null, restRootY: 0 };

    const anchorFigureToPedestal = () => {
      const charObj = fig.getObjectByName('miniatureChar');
      if (!charObj) return;
      const rootBone = charObj.getObjectByName('Root') || null;
      const restRootY = rootBone ? rootBone.position.y : 0;
      if (activeFigureRef.current && activeFigureRef.current.group === fig) {
        activeFigureRef.current.hasGlbChar = true;
        activeFigureRef.current.rootBone = rootBone;
        activeFigureRef.current.restRootY = restRootY;
      }
      // Guarantee feet sit flush on the pedestal top (y = 0.075)
      charObj.updateMatrixWorld(true);
      charObj.traverse((c) => {
        if (c instanceof THREE.SkinnedMesh && c.skeleton) {
          c.skeleton.update();
        }
      });
      const charBox = new THREE.Box3().setFromObject(charObj);
      if (!charBox.isEmpty()) {
        charObj.position.y += 0.075 - charBox.min.y;
      }
      if (unit.faction === 'player' && unit.lineageId) {
        refreshLineageVisualsForModel(fig, charObj as THREE.Group, unit);
      }
    };

    if (wantSkinGlb && skinGlbKey) {
      onLoadingChangeRef.current?.(true);
      loadSkinModel(skinGlbKey).then((loaded) => {
        if (cancelled) return;
        if (loaded) {
          apply3DModelToMiniature(fig, unit, () => {
            if (cancelled) return;
            anchorFigureToPedestal();
            onLoadingChangeRef.current?.(false);
          });
        } else {
          onLoadingChangeRef.current?.(false);
        }
      });
    } else if (wantBaseGlb) {
      onLoadingChangeRef.current?.(true);
      loadUnitModel(unit.avatarKey, false).then((loaded) => {
        if (cancelled) return;
        if (loaded) {
          apply3DModelToMiniature(fig, unit, () => {
            if (cancelled) return;
            anchorFigureToPedestal();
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
  }, [classKey, skin, lineageId]);

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing"
      aria-label={`Visualização 3D de ${skin.name}`}
    />
  );
};


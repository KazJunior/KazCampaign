import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertCircle,
  ArrowLeft,
  Box,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Grid3X3,
  Layers,
  Map as MapIcon,
  RefreshCw,
  RotateCw,
  Search,
  Skull,
  Sparkles,
  Sun,
  Swords,
  Trees,
  Users,
} from 'lucide-react';
import { CLASS_DEFINITIONS, createPlayerUnit } from '../data/units';
import { MONSTER_DEFINITIONS, createMonsterUnit } from '../data/monsters';
import { LEVELS } from '../data/levels';
import { LINEAGES } from '../data/lineages';
import { getClassSkins } from '../data/classQuests';
import { createOrganicMiniatureModel } from '../game/MiniatureBuilder3D';
import {
  createDioramaPerimeter,
  createRichObstacle,
  createRichTile,
  updateEnvironmentAnimations,
} from '../game/EnvironmentBuilder3D';
import {
  AVAILABLE_ENV_OBSTACLES,
  AVAILABLE_ENV_TILES,
  AVAILABLE_GLB_MODELS,
  apply3DModelToBoardCorners,
  apply3DModelToMiniature,
  apply3DModelToObstacle,
  apply3DModelToTile,
  getSkinModelKey,
  loadEnvModel,
  loadSkinModel,
  loadUnitModel,
  preloadEnvironmentModels,
} from '../game/ModelLoader3D';
import type { ObstacleType, TerrainType, TileData, Unit } from '../types/game';

type ViewerTab = 'heroes' | 'monsters' | 'levels' | 'env';
type RenderSource = 'glb' | 'procedural';
type LightingPreset = 'game' | 'studio';
type MonsterFilter = 'all' | 'bosses' | 'act1' | 'act2' | 'act3' | 'act4' | 'act5' | 'other';

interface ModelStats {
  meshes: number;
  triangles: number;
  width: number;
  height: number;
  depth: number;
  sourceLabel: string;
  filePath: string | null;
  status: 'loading' | 'glb' | 'procedural' | 'missing';
}

interface EnvItem {
  id: string;
  kind: 'tile' | 'obstacle' | 'corner';
  label: string;
  key: string;
  terrain?: TerrainType;
  obstacle?: ObstacleType;
  hasGlb: boolean;
}

const TERRAIN_LABELS: Record<TerrainType, string> = {
  grass: 'Grama (grass)',
  stone: 'Pedra (stone)',
  sand: 'Areia (sand)',
  dirt: 'Terra (dirt)',
  water: 'Água (water)',
  swamp: 'Pântano (swamp)',
  void: 'Vazio (void)',
  glitch: 'Glitch (glitch)',
};

const OBSTACLE_LABELS: Record<Exclude<ObstacleType, 'none'>, string> = {
  tree: 'Árvore (tree)',
  rock: 'Rocha (rock)',
  ruins: 'Ruínas (ruins)',
  shrine: 'Santuário (shrine)',
  wall: 'Muro (wall)',
  pillar: 'Pilar (pillar)',
  ice_pillar: 'Pilar de Gelo (ice_pillar)',
  thorns: 'Espinhos (thorns)',
  tombstone: 'Lápide (tombstone)',
  note: 'Nota Musical (note)',
  crystal_fire: 'Cristal de Fogo (crystal_fire)',
  crystal_ice: 'Cristal de Gelo (crystal_ice)',
  crystal_wind: 'Cristal de Vento (crystal_wind)',
  crystal_lightning: 'Cristal de Raio (crystal_lightning)',
  time_portal: 'Portal Temporal (time_portal)',
  glitch_pillar: 'Pilar Glitch (glitch_pillar)',
};

const ENV_ITEMS: EnvItem[] = [
  ...(Object.keys(TERRAIN_LABELS) as TerrainType[]).map((t) => ({
    id: `tile_${t}`,
    kind: 'tile' as const,
    label: TERRAIN_LABELS[t],
    key: `tile_${t}`,
    terrain: t,
    hasGlb: AVAILABLE_ENV_TILES.has(t),
  })),
  ...(Object.keys(OBSTACLE_LABELS) as Exclude<ObstacleType, 'none'>[]).map((o) => ({
    id: `obs_${o}`,
    kind: 'obstacle' as const,
    label: OBSTACLE_LABELS[o],
    key: `obs_${o}`,
    obstacle: o,
    hasGlb: AVAILABLE_ENV_OBSTACLES.has(o),
  })),
  {
    id: 'board_corner',
    kind: 'corner',
    label: 'Canto do Tabuleiro (board_corner)',
    key: 'board_corner',
    hasGlb: true,
  },
];

const emptyGroup = () => new THREE.Group();

function computeGroupStats(group: THREE.Object3D): {
  meshes: number;
  triangles: number;
  width: number;
  height: number;
  depth: number;
} {
  let meshes = 0;
  let triangles = 0;
  group.updateMatrixWorld(true);
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      meshes++;
      const geo = obj.geometry;
      if (geo) {
        if (geo.index) {
          triangles += Math.round(geo.index.count / 3);
        } else if (geo.attributes?.position) {
          triangles += Math.round(geo.attributes.position.count / 3);
        }
      }
    }
  });
  const box = new THREE.Box3().setFromObject(group);
  const size = new THREE.Vector3();
  if (!box.isEmpty()) {
    box.getSize(size);
  }
  return {
    meshes,
    triangles,
    width: Number(size.x.toFixed(2)),
    height: Number(size.y.toFixed(2)),
    depth: Number(size.z.toFixed(2)),
  };
}

function applyWireframeFlag(group: THREE.Object3D, wireframe: boolean): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if ('wireframe' in m) {
          (m as THREE.MeshStandardMaterial).wireframe = wireframe;
        }
      }
    }
  });
}

function levelToTileGrid(level: (typeof LEVELS)[number]): TileData[][] {
  return level.grid.map((row, y) =>
    row.map((cell, x) => ({
      x,
      y,
      terrain: cell.terrain,
      obstacle: cell.obstacle,
      isWalkable: cell.obstacle === 'none' && cell.terrain !== 'water',
      blocksVision: cell.obstacle === 'wall' || cell.obstacle === 'pillar' || cell.obstacle === 'ruins',
    }))
  );
}

export const ModelViewer3D: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ViewerTab>('heroes');
  const [search, setSearch] = useState('');
  const [monsterFilter, setMonsterFilter] = useState<MonsterFilter>('all');

  const heroList = useMemo(
    () =>
      Object.values(CLASS_DEFINITIONS).map((def) => ({
        id: def.className,
        name: def.name,
        role: def.role,
        avatarKey: def.avatarKey,
        color: def.color,
        hasGlb: AVAILABLE_GLB_MODELS.has(def.avatarKey),
        def,
      })),
    []
  );

  const monsterList = useMemo(() => {
    const mapped = Object.values(MONSTER_DEFINITIONS).map((def) => ({
      id: def.typeId,
      name: def.name,
      role: def.role,
      act: def.act,
      isBoss: Boolean(def.isBoss || def.isMiniBoss),
      avatarKey: def.avatarKey,
      color: def.color,
      hasGlb: AVAILABLE_GLB_MODELS.has(def.avatarKey),
      def,
      isExtraGlb: false,
    }));

    const knownKeys = new Set<string>([
      ...heroList.map((h) => h.avatarKey),
      ...mapped.map((m) => m.avatarKey),
    ]);

    const extraGlbs = Array.from(AVAILABLE_GLB_MODELS)
      .filter((k) => !knownKeys.has(k))
      .sort()
      .map((k) => ({
        id: `__glb_${k}`,
        name: k,
        role: 'attacker' as const,
        act: undefined,
        isBoss: k.includes('boss'),
        avatarKey: k,
        color: '#94a3b8',
        hasGlb: true,
        def: null,
        isExtraGlb: true,
      }));

    return [...mapped, ...extraGlbs];
  }, [heroList]);

  const [selectedHeroId, setSelectedHeroId] = useState<string>(heroList[0]?.id ?? 'guerreiro');
  const [selectedMonsterId, setSelectedMonsterId] = useState<string>(monsterList[0]?.id ?? 'goblin');
  const [selectedLevelId, setSelectedLevelId] = useState<number>(LEVELS[0]?.id ?? 1);
  const [selectedEnvId, setSelectedEnvId] = useState<string>(ENV_ITEMS[0].id);

  // Hero customization
  const [selectedLineageId, setSelectedLineageId] = useState<string>('none');
  const [selectedSkinId, setSelectedSkinId] = useState<string>('default');

  // Viewport options
  const [renderSource, setRenderSource] = useState<RenderSource>('glb');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [wireframe, setWireframe] = useState<boolean>(false);
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showPedestal, setShowPedestal] = useState<boolean>(true);
  const [showLevelEnemies, setShowLevelEnemies] = useState<boolean>(true);
  const [showObstacleTileBase, setShowObstacleTileBase] = useState<boolean>(true);
  const [lighting, setLighting] = useState<LightingPreset>('game');

  const [stats, setStats] = useState<ModelStats>({
    meshes: 0,
    triangles: 0,
    width: 0,
    height: 0,
    depth: 0,
    sourceLabel: 'Carregando...',
    filePath: null,
    status: 'loading',
  });

  // Available skins for the current hero (fallback to 'default' if hero changed)
  const availableSkins = useMemo(() => getClassSkins(selectedHeroId), [selectedHeroId]);
  const effectiveSkinId = useMemo(
    () => (availableSkins.some((s) => s.id === selectedSkinId) ? selectedSkinId : 'default'),
    [availableSkins, selectedSkinId]
  );

  // Filtered lists
  const filteredHeroes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return heroList;
    return heroList.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.id.toLowerCase().includes(q) ||
        h.avatarKey.toLowerCase().includes(q)
    );
  }, [heroList, search]);

  const filteredMonsters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monsterList.filter((m) => {
      if (monsterFilter === 'bosses' && !m.isBoss) return false;
      if (monsterFilter === 'act1' && m.act !== 1) return false;
      if (monsterFilter === 'act2' && m.act !== 2) return false;
      if (monsterFilter === 'act3' && m.act !== 3) return false;
      if (monsterFilter === 'act4' && m.act !== 4) return false;
      if (monsterFilter === 'act5' && m.act !== 5) return false;
      if (monsterFilter === 'other' && m.act !== undefined && m.act >= 1 && m.act <= 5) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.avatarKey.toLowerCase().includes(q)
      );
    });
  }, [monsterList, monsterFilter, search]);

  const filteredLevels = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return LEVELS;
    return LEVELS.filter(
      (l) =>
        String(l.id).includes(q) ||
        l.name.toLowerCase().includes(q) ||
        l.subtitle.toLowerCase().includes(q) ||
        l.environment.toLowerCase().includes(q)
    );
  }, [search]);

  const filteredEnv = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ENV_ITEMS;
    return ENV_ITEMS.filter(
      (e) =>
        e.label.toLowerCase().includes(q) ||
        e.key.toLowerCase().includes(q) ||
        e.kind.includes(q)
    );
  }, [search]);

  // Step prev / next helper
  const stepSelection = (delta: number) => {
    if (activeTab === 'heroes' && filteredHeroes.length > 0) {
      const idx = filteredHeroes.findIndex((h) => h.id === selectedHeroId);
      const next = (idx + delta + filteredHeroes.length) % filteredHeroes.length;
      setSelectedHeroId(filteredHeroes[next].id);
    } else if (activeTab === 'monsters' && filteredMonsters.length > 0) {
      const idx = filteredMonsters.findIndex((m) => m.id === selectedMonsterId);
      const next = (idx + delta + filteredMonsters.length) % filteredMonsters.length;
      setSelectedMonsterId(filteredMonsters[next].id);
    } else if (activeTab === 'levels' && filteredLevels.length > 0) {
      const idx = filteredLevels.findIndex((l) => l.id === selectedLevelId);
      const next = (idx + delta + filteredLevels.length) % filteredLevels.length;
      setSelectedLevelId(filteredLevels[next].id);
    } else if (activeTab === 'env' && filteredEnv.length > 0) {
      const idx = filteredEnv.findIndex((e) => e.id === selectedEnvId);
      const next = (idx + delta + filteredEnv.length) % filteredEnv.length;
      setSelectedEnvId(filteredEnv[next].id);
    }
  };

  // Keyboard navigation (ArrowLeft / ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepSelection(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepSelection(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Three.js refs
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
  } | null>(null);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const wireframeRef = useRef<boolean>(wireframe);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    wireframeRef.current = wireframe;
    if (contentGroupRef.current) {
      applyWireframeFlag(contentGroupRef.current, wireframe);
    }
  }, [wireframe]);

  useEffect(() => {
    if (gridHelperRef.current) {
      gridHelperRef.current.visible = showGrid && activeTab !== 'levels';
    }
  }, [showGrid, activeTab]);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x10131c);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 200);
    camera.position.set(1.9, 1.5, 2.3);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.35;
    pmremGenerator.dispose();

    const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x1c1917, 0.5);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffeacc, 1.35);
    key.position.set(7, 14, 9);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    const d = 14;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.5);
    rim.position.set(-8, 8, -10);
    scene.add(rim);

    const fill = new THREE.DirectionalLight(0xffffff, 0.2);
    fill.position.set(-5, 4, 6);
    scene.add(fill);

    lightsRef.current = { hemi, key, rim, fill };

    // Subtle floor shadow catcher + grid helper
    const gridHelper = new THREE.GridHelper(6, 12, 0x475569, 0x1e293b);
    gridHelper.position.y = -0.002;
    scene.add(gridHelper);
    gridHelperRef.current = gridHelper;

    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.ShadowMaterial({ opacity: 0.32 })
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.003;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.6;
    controls.minDistance = 0.6;
    controls.maxDistance = 36;
    controls.target.set(0, 0.55, 0);
    controls.update();
    controlsRef.current = controls;

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const time = Date.now() * 0.003;
      updateEnvironmentAnimations(scene, time);

      contentGroup.traverse((child) => {
        if (child.name === 'spinningOrb' || child.name === 'lineageOrbit' || child.name === 'skinOrbit') {
          child.rotation.y += 0.04;
        } else if (child.name === 'lineageHalo' || child.name === 'skinHalo') {
          child.rotation.z += 0.025;
        } else if (child.name === 'lineageWingL') {
          child.rotation.y = -0.28 - Math.sin(time * 3.2) * 0.16;
        } else if (child.name === 'lineageWingR') {
          child.rotation.y = 0.28 + Math.sin(time * 3.2) * 0.16;
        }
      });

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update lighting preset
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    if (!scene || !renderer || !lights) return;

    if (lighting === 'studio') {
      scene.background = new THREE.Color(0x23293a);
      scene.environmentIntensity = 0.85;
      renderer.toneMappingExposure = 1.15;
      lights.hemi.intensity = 1.05;
      lights.key.intensity = 1.6;
      lights.rim.intensity = 0.85;
      lights.fill.intensity = 0.75;
    } else {
      scene.background = new THREE.Color(0x10131c);
      scene.environmentIntensity = 0.35;
      renderer.toneMappingExposure = 0.92;
      lights.hemi.intensity = 0.5;
      lights.key.intensity = 1.35;
      lights.rim.intensity = 0.5;
      lights.fill.intensity = 0.2;
    }
  }, [lighting]);

  // Camera framing helper
  const frameCamera = (tab: ViewerTab, isBoss = false, levelW = 10, levelH = 8) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (tab === 'levels') {
      const dist = Math.max(levelW, levelH) * 1.15;
      camera.position.set(dist * 0.72, dist * 0.82, dist * 0.88);
      controls.target.set(0, 0.2, 0);
    } else if (tab === 'env') {
      camera.position.set(1.6, 1.35, 1.85);
      controls.target.set(0, 0.25, 0);
    } else {
      const mult = isBoss ? 1.45 : 1.0;
      camera.position.set(1.75 * mult, 1.35 * mult, 2.1 * mult);
      controls.target.set(0, isBoss ? 0.85 : 0.58, 0);
    }
    controls.update();
  };

  const handleResetCamera = () => {
    const mon = monsterList.find((m) => m.id === selectedMonsterId);
    const lvl = LEVELS.find((l) => l.id === selectedLevelId);
    frameCamera(
      activeTab,
      activeTab === 'monsters' ? Boolean(mon?.isBoss) : false,
      lvl?.width ?? 10,
      lvl?.height ?? 8
    );
  };

  // Build selected content in the 3D scene
  useEffect(() => {
    const contentGroup = contentGroupRef.current;
    if (!contentGroup) return;

    let cancelled = false;
    contentGroup.clear();

    const refreshStats = (
      sourceLabel: string,
      filePath: string | null,
      status: ModelStats['status']
    ) => {
      if (cancelled) return;
      applyWireframeFlag(contentGroup, wireframeRef.current);
      const computed = computeGroupStats(contentGroup);
      setStats({
        ...computed,
        sourceLabel,
        filePath,
        status,
      });
    };

    const togglePedestalVisibility = (fig: THREE.Group) => {
      if (!showPedestal && fig.children.length > 0) {
        // First child of createOrganicMiniatureModel is always the pedestal group
        fig.children[0].visible = false;
      }
    };

    // ---------------------------------------------------------
    // TAB 1: HEROES
    // ---------------------------------------------------------
    if (activeTab === 'heroes') {
      const heroMeta = heroList.find((h) => h.id === selectedHeroId) ?? heroList[0];
      if (!heroMeta) return;

      const skinObj =
        effectiveSkinId !== 'default'
          ? availableSkins.find((s) => s.id === effectiveSkinId) ?? null
          : null;
      const lineageToUse = selectedLineageId === 'none' ? null : selectedLineageId;

      const unit: Unit = createPlayerUnit(
        heroMeta.id,
        `preview_${heroMeta.id}`,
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
        skinObj,
        lineageToUse
      );
      if (selectedLineageId === 'none') {
        unit.lineageId = undefined;
        unit.lineageColor = undefined;
      }

      const skinGlbKey = getSkinModelKey(unit);
      const hasCustomSkin = Boolean(unit.skinId && !unit.skinId.endsWith('_default'));
      const wantSkinGlb = renderSource === 'glb' && Boolean(skinGlbKey);
      const wantBaseGlb = renderSource === 'glb' && !hasCustomSkin && AVAILABLE_GLB_MODELS.has(unit.avatarKey);
      const wantGlb = wantSkinGlb || wantBaseGlb;
      const fig = createOrganicMiniatureModel(unit, emptyGroup, emptyGroup, !wantGlb);
      togglePedestalVisibility(fig);
      contentGroup.add(fig);
      frameCamera('heroes', false);

      const glbPath = wantSkinGlb ? `/models/skins/${skinGlbKey}.glb` : `/models/${unit.avatarKey}.glb`;

      if (wantSkinGlb && skinGlbKey) {
        refreshStats('Carregando GLB (Skin)...', glbPath, 'loading');
        loadSkinModel(skinGlbKey).then((loaded) => {
          if (cancelled) return;
          if (loaded) {
            apply3DModelToMiniature(fig, unit, () => {
              refreshStats('GLB Skin (Blender)', glbPath, 'glb');
            });
          } else {
            refreshStats('Procedural (GLB Skin ausente)', glbPath, 'missing');
          }
        });
      } else if (wantBaseGlb) {
        refreshStats('Carregando GLB...', glbPath, 'loading');
        loadUnitModel(unit.avatarKey, false).then((loaded) => {
          if (cancelled) return;
          if (loaded) {
            apply3DModelToMiniature(fig, unit, () => {
              refreshStats('GLB (Blender)', glbPath, 'glb');
            });
          } else {
            refreshStats('Procedural (GLB ausente)', glbPath, 'missing');
          }
        });
      } else {
        const label = hasCustomSkin
          ? 'Procedural (Skin customizada)'
          : renderSource === 'procedural'
            ? 'Procedural (Three.js)'
            : 'Procedural (Sem GLB)';
        refreshStats(label, AVAILABLE_GLB_MODELS.has(unit.avatarKey) ? glbPath : null, 'procedural');
      }
    }

    // ---------------------------------------------------------
    // TAB 2: MONSTERS & BOSSES
    // ---------------------------------------------------------
    else if (activeTab === 'monsters') {
      const monMeta = monsterList.find((m) => m.id === selectedMonsterId) ?? monsterList[0];
      if (!monMeta) return;

      const unit: Unit = monMeta.def
        ? createMonsterUnit(monMeta.id, `preview_${monMeta.id}`, 0, 0, 0, false)
        : {
            id: `preview_${monMeta.avatarKey}`,
            name: monMeta.avatarKey,
            className: monMeta.avatarKey,
            faction: 'enemy',
            level: 1,
            xp: 0,
            maxXp: 100,
            maxHp: 100,
            currentHp: 100,
            atk: 10,
            mag: 10,
            def: 10,
            res: 10,
            mov: 3,
            range: 1,
            x: 0,
            y: 0,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: monMeta.color,
            avatarKey: monMeta.avatarKey,
            skills: [],
            learnedSkillIds: [],
            statusEffects: [],
            isBoss: monMeta.isBoss,
            damageDealt: 0,
            kills: 0,
          };

      const wantGlb = renderSource === 'glb' && AVAILABLE_GLB_MODELS.has(unit.avatarKey);
      const fig = createOrganicMiniatureModel(unit, emptyGroup, emptyGroup, !wantGlb);
      togglePedestalVisibility(fig);
      contentGroup.add(fig);
      frameCamera('monsters', Boolean(unit.isBoss || unit.isMiniBoss));

      const glbPath = `/models/${unit.avatarKey}.glb`;

      if (wantGlb) {
        refreshStats('Carregando GLB...', glbPath, 'loading');
        loadUnitModel(unit.avatarKey, Boolean(unit.isBoss || unit.isMiniBoss)).then((loaded) => {
          if (cancelled) return;
          if (loaded) {
            apply3DModelToMiniature(fig, unit, () => {
              refreshStats('GLB (Blender)', glbPath, 'glb');
            });
          } else {
            refreshStats('Procedural (GLB ausente)', glbPath, 'missing');
          }
        });
      } else {
        refreshStats(
          renderSource === 'procedural' ? 'Procedural (Three.js)' : 'Procedural (Sem GLB)',
          AVAILABLE_GLB_MODELS.has(unit.avatarKey) ? glbPath : null,
          'procedural'
        );
      }
    }

    // ---------------------------------------------------------
    // TAB 3: FULL LEVELS (CAMPOS)
    // ---------------------------------------------------------
    else if (activeTab === 'levels') {
      const level = LEVELS.find((l) => l.id === selectedLevelId) ?? LEVELS[0];
      if (!level) return;

      const tileGrid = levelToTileGrid(level);
      const boardRoot = new THREE.Group();
      // Center the board at (0, 0, 0)
      boardRoot.position.set(-level.width / 2, 0, -level.height / 2);
      contentGroup.add(boardRoot);

      const isCancelled = () => cancelled;
      const diorama = createDioramaPerimeter(level.width, level.height);
      boardRoot.add(diorama);

      const wantGlb = renderSource === 'glb';

      if (wantGlb) {
        apply3DModelToBoardCorners(diorama, level.width, level.height, isCancelled);
      }

      for (let y = 0; y < level.height; y++) {
        for (let x = 0; x < level.width; x++) {
          const tile = tileGrid[y][x];
          const tileMesh = createRichTile(tile, x, y);
          tileMesh.position.set(x + 0.5, 0, y + 0.5);
          boardRoot.add(tileMesh);
          if (wantGlb) {
            apply3DModelToTile(tileMesh, tile.terrain, x, y, isCancelled);
          }

          if (tile.obstacle !== 'none') {
            const obsMesh = createRichObstacle(tile.obstacle, x, y);
            obsMesh.position.set(x + 0.5, 0, y + 0.5);
            boardRoot.add(obsMesh);
            if (wantGlb) {
              apply3DModelToObstacle(obsMesh, tile.obstacle, x, y, isCancelled);
            }
          }
        }
      }

      // Optionally spawn the level's enemies on their tiles
      const spawnPromises: Promise<unknown>[] = [];
      if (showLevelEnemies && level.enemySpawns.length > 0) {
        level.enemySpawns.forEach((spawn, idx) => {
          if (!MONSTER_DEFINITIONS[spawn.monsterTypeId]) return;
          const unit = createMonsterUnit(
            spawn.monsterTypeId,
            `lvl_mon_${idx}`,
            spawn.x,
            spawn.y,
            spawn.levelOffset ?? 0,
            false
          );
          const fig = createOrganicMiniatureModel(unit, emptyGroup, emptyGroup, !wantGlb);
          fig.position.set(spawn.x + 0.5, 0.04, spawn.y + 0.5);
          boardRoot.add(fig);

          if (wantGlb && AVAILABLE_GLB_MODELS.has(unit.avatarKey)) {
            spawnPromises.push(
              loadUnitModel(unit.avatarKey, Boolean(unit.isBoss || unit.isMiniBoss)).then((loaded) => {
                if (!cancelled && loaded) {
                  apply3DModelToMiniature(fig, unit);
                }
              })
            );
          }
        });
      }

      frameCamera('levels', false, level.width, level.height);

      if (wantGlb) {
        refreshStats('Carregando tabuleiro GLB...', `Fase ${level.id} (${level.environment})`, 'loading');
        Promise.all([preloadEnvironmentModels(tileGrid), ...spawnPromises]).then(() => {
          // Small delay to ensure async apply3DModelToTile/Obstacle swaps finish
          setTimeout(() => {
            refreshStats(
              `Tabuleiro GLB (${level.width}×${level.height})`,
              `/models/env/*.glb`,
              'glb'
            );
          }, 80);
        });
      } else {
        refreshStats(
          `Tabuleiro Procedural (${level.width}×${level.height})`,
          'EnvironmentBuilder3D.ts',
          'procedural'
        );
      }
    }

    // ---------------------------------------------------------
    // TAB 4: ENV TILES, OBSTACLES & CORNERS
    // ---------------------------------------------------------
    else if (activeTab === 'env') {
      const envItem = ENV_ITEMS.find((e) => e.id === selectedEnvId) ?? ENV_ITEMS[0];
      const wantGlb = renderSource === 'glb' && envItem.hasGlb;
      const glbPath = `/models/env/${envItem.key}.glb`;
      const isCancelled = () => cancelled;

      frameCamera('env', false);

      if (envItem.kind === 'tile' && envItem.terrain) {
        const sampleTile: TileData = {
          x: 0,
          y: 0,
          terrain: envItem.terrain,
          obstacle: 'none',
          isWalkable: envItem.terrain !== 'water',
          blocksVision: false,
        };
        const tileGroup = createRichTile(sampleTile, 0, 0);
        contentGroup.add(tileGroup);

        if (wantGlb) {
          refreshStats('Carregando tile GLB...', glbPath, 'loading');
          loadEnvModel(envItem.key).then((loaded) => {
            if (cancelled) return;
            if (loaded) {
              apply3DModelToTile(tileGroup, envItem.terrain!, 0, 0, isCancelled);
              setTimeout(() => refreshStats('GLB (Blender)', glbPath, 'glb'), 40);
            } else {
              refreshStats('Procedural (GLB ausente)', glbPath, 'missing');
            }
          });
        } else {
          refreshStats('Procedural (Three.js)', glbPath, 'procedural');
        }
      } else if (envItem.kind === 'obstacle' && envItem.obstacle) {
        if (showObstacleTileBase) {
          const baseTerrain: TerrainType =
            envItem.obstacle === 'tree' || envItem.obstacle === 'thorns'
              ? 'grass'
              : envItem.obstacle === 'glitch_pillar'
                ? 'glitch'
                : 'stone';
          const baseTile: TileData = {
            x: 0,
            y: 0,
            terrain: baseTerrain,
            obstacle: envItem.obstacle,
            isWalkable: false,
            blocksVision: false,
          };
          const tileGroup = createRichTile(baseTile, 0, 0);
          contentGroup.add(tileGroup);
          if (wantGlb) {
            apply3DModelToTile(tileGroup, baseTerrain, 0, 0, isCancelled);
          }
        }

        const obsGroup = createRichObstacle(envItem.obstacle, 0, 0);
        contentGroup.add(obsGroup);

        if (wantGlb) {
          refreshStats('Carregando obstáculo GLB...', glbPath, 'loading');
          loadEnvModel(envItem.key).then((loaded) => {
            if (cancelled) return;
            if (loaded) {
              apply3DModelToObstacle(obsGroup, envItem.obstacle!, 0, 0, isCancelled);
              setTimeout(() => refreshStats('GLB (Blender)', glbPath, 'glb'), 40);
            } else {
              refreshStats('Procedural (GLB ausente)', glbPath, 'missing');
            }
          });
        } else {
          refreshStats('Procedural (Three.js)', glbPath, 'procedural');
        }
      } else if (envItem.kind === 'corner') {
        if (wantGlb) {
          refreshStats('Carregando borda GLB...', glbPath, 'loading');
          loadEnvModel('board_corner').then((loaded) => {
            if (cancelled) return;
            if (loaded) {
              contentGroup.add(loaded);
              refreshStats('GLB (Blender)', glbPath, 'glb');
            } else {
              refreshStats('GLB ausente', glbPath, 'missing');
            }
          });
        } else {
          const sampleCorner = createDioramaPerimeter(2, 2);
          sampleCorner.position.set(-1, 0, -1);
          contentGroup.add(sampleCorner);
          refreshStats('Procedural (Diorama 2×2)', glbPath, 'procedural');
        }
      }
    }

    return () => {
      cancelled = true;
    };
  }, [
    activeTab,
    selectedHeroId,
    selectedMonsterId,
    selectedLevelId,
    selectedEnvId,
    selectedLineageId,
    effectiveSkinId,
    renderSource,
    showPedestal,
    showLevelEnemies,
    showObstacleTileBase,
    heroList,
    monsterList,
    availableSkins,
  ]);

  const currentHero = heroList.find((h) => h.id === selectedHeroId);
  const currentMonster = monsterList.find((m) => m.id === selectedMonsterId);
  const currentLevel = LEVELS.find((l) => l.id === selectedLevelId);
  const currentEnv = ENV_ITEMS.find((e) => e.id === selectedEnvId);

  const handleBackToGame = () => {
    window.location.href = '/';
  };

  return (
    <div className="h-screen w-screen bg-[#0b0e16] text-[#F3F4F8] flex flex-col overflow-hidden select-none font-sans">
      {/* Top Header */}
      <header className="h-14 shrink-0 border-b border-[#252c40] bg-[#121624] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={handleBackToGame}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1c2338] hover:bg-[#27304d] border border-[#343e5c] text-xs font-semibold text-[#cbd5e1] transition-colors cursor-pointer"
            title="Voltar para o jogo"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">Jogo</span>
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-[#D4AD65]/15 border border-[#D4AD65]/40 text-[#D4AD65]">
              <Box size={18} />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black tracking-tight truncate">
                Visualizador 3D — KazCampaign
              </h1>
              <p className="text-[11px] text-[#94a3b8] hidden md:block">
                {heroList.length} heróis · {monsterList.length} monstros/bosses · {LEVELS.length} campos · {ENV_ITEMS.length} peças de cenário
              </p>
            </div>
          </div>
        </div>

        {/* Viewport Quick Controls */}
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          {/* GLB vs Procedural */}
          <div className="flex rounded-lg bg-[#0b0e16] p-0.5 border border-[#2a334d]">
            <button
              onClick={() => setRenderSource('glb')}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                renderSource === 'glb'
                  ? 'bg-[#D4AD65] text-[#10131c]'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              GLB (Blender)
            </button>
            <button
              onClick={() => setRenderSource('procedural')}
              className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                renderSource === 'procedural'
                  ? 'bg-[#3b82f6] text-white'
                  : 'text-[#94a3b8] hover:text-white'
              }`}
            >
              Procedural
            </button>
          </div>

          <button
            onClick={() => setLighting((l) => (l === 'game' ? 'studio' : 'game'))}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              lighting === 'studio'
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                : 'bg-[#1c2338] border-[#343e5c] text-[#cbd5e1] hover:bg-[#27304d]'
            }`}
            title="Alternar iluminação (Jogo vs Estúdio Claro)"
          >
            <Sun size={14} />
            <span className="hidden lg:inline">{lighting === 'studio' ? 'Estúdio' : 'Luz Jogo'}</span>
          </button>

          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              autoRotate
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-[#1c2338] border-[#343e5c] text-[#cbd5e1] hover:bg-[#27304d]'
            }`}
            title="Girar automaticamente"
          >
            <RotateCw size={14} />
            <span className="hidden lg:inline">Girar</span>
          </button>

          <button
            onClick={() => setWireframe((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              wireframe
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                : 'bg-[#1c2338] border-[#343e5c] text-[#cbd5e1] hover:bg-[#27304d]'
            }`}
            title="Mostrar malha (Wireframe)"
          >
            <Grid3X3 size={14} />
            <span className="hidden lg:inline">Wireframe</span>
          </button>

          <button
            onClick={handleResetCamera}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#1c2338] hover:bg-[#27304d] border border-[#343e5c] text-[#cbd5e1] transition-colors cursor-pointer"
            title="Resetar câmera"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 flex min-h-0">
        {/* Left Sidebar */}
        <aside className="w-80 shrink-0 border-r border-[#252c40] bg-[#121624] flex flex-col min-h-0">
          {/* Category Tabs */}
          <div className="grid grid-cols-4 border-b border-[#252c40] bg-[#0e121e]">
            {[
              { id: 'heroes' as const, label: 'Heróis', icon: Users, count: heroList.length },
              { id: 'monsters' as const, label: 'Monstros', icon: Skull, count: monsterList.length },
              { id: 'levels' as const, label: 'Campos', icon: MapIcon, count: LEVELS.length },
              { id: 'env' as const, label: 'Peças', icon: Trees, count: ENV_ITEMS.length },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearch('');
                  }}
                  className={`py-2.5 px-1 flex flex-col items-center gap-1 text-[11px] font-bold border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D4AD65] text-[#D4AD65] bg-[#161c2e]'
                      : 'border-transparent text-[#8b96b0] hover:text-white'
                  }`}
                >
                  <Icon size={15} />
                  <span>{tab.label}</span>
                  <span className="text-[10px] opacity-70">{tab.count}</span>
                </button>
              );
            })}
          </div>

          {/* Search Box */}
          <div className="p-2.5 border-b border-[#252c40] space-y-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === 'heroes'
                    ? 'Buscar herói ou avatarKey...'
                    : activeTab === 'monsters'
                      ? 'Buscar monstro, boss ou .glb...'
                      : activeTab === 'levels'
                        ? 'Buscar fase, nome ou bioma...'
                        : 'Buscar terreno ou obstáculo...'
                }
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0b0e16] border border-[#2a334d] text-xs text-white placeholder-[#64748b] focus:outline-none focus:border-[#D4AD65]"
              />
            </div>

            {/* Monster Sub-filters */}
            {activeTab === 'monsters' && (
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['all', 'Todos'],
                    ['bosses', 'Chefes'],
                    ['act1', 'Ato 1'],
                    ['act2', 'Ato 2'],
                    ['act3', 'Ato 3'],
                    ['act4', 'Ato 4'],
                    ['act5', 'Ato 5'],
                    ['other', 'Extras'],
                  ] as [MonsterFilter, string][]
                ).map(([fKey, label]) => (
                  <button
                    key={fKey}
                    onClick={() => setMonsterFilter(fKey)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                      monsterFilter === fKey
                        ? 'bg-[#D4AD65] text-[#10131c]'
                        : 'bg-[#1a2033] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Scrollable Item List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {activeTab === 'heroes' &&
              filteredHeroes.map((h) => {
                const selected = h.id === selectedHeroId;
                return (
                  <button
                    key={h.id}
                    onClick={() => setSelectedHeroId(h.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-[#D4AD65]/15 border-[#D4AD65] text-white'
                        : 'bg-[#161b2c]/60 border-transparent hover:border-[#343e5c] text-[#cbd5e1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: h.color }}
                        />
                        <span className="text-xs font-bold truncate">{h.name}</span>
                      </div>
                      <div className="text-[10px] text-[#8b96b0] truncate pl-4">{h.avatarKey}.glb</div>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        h.hasGlb
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-700/50 text-slate-300'
                      }`}
                    >
                      {h.hasGlb ? 'GLB' : 'PROC'}
                    </span>
                  </button>
                );
              })}

            {activeTab === 'monsters' &&
              filteredMonsters.map((m) => {
                const selected = m.id === selectedMonsterId;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMonsterId(m.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-[#D4AD65]/15 border-[#D4AD65] text-white'
                        : 'bg-[#161b2c]/60 border-transparent hover:border-[#343e5c] text-[#cbd5e1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: m.color }}
                        />
                        <span className="text-xs font-bold truncate">{m.name}</span>
                        {m.isBoss && (
                          <span className="text-[9px] px-1 rounded bg-amber-500/20 text-amber-300 font-black">
                            BOSS
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#8b96b0] truncate pl-4">
                        {m.avatarKey}.glb {m.act ? `· Ato ${m.act}` : ''}
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        m.hasGlb
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-700/50 text-slate-300'
                      }`}
                    >
                      {m.hasGlb ? 'GLB' : 'PROC'}
                    </span>
                  </button>
                );
              })}

            {activeTab === 'levels' &&
              filteredLevels.map((lvl) => {
                const selected = lvl.id === selectedLevelId;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => setSelectedLevelId(lvl.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#D4AD65]/15 border-[#D4AD65] text-white'
                        : 'bg-[#161b2c]/60 border-transparent hover:border-[#343e5c] text-[#cbd5e1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{lvl.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#0b0e16] text-[#94a3b8] shrink-0">
                        {lvl.width}×{lvl.height}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#8b96b0] truncate mt-0.5">
                      {lvl.environment} · {lvl.enemySpawns.length} inimigos
                    </div>
                  </button>
                );
              })}

            {activeTab === 'env' &&
              filteredEnv.map((env) => {
                const selected = env.id === selectedEnvId;
                return (
                  <button
                    key={env.id}
                    onClick={() => setSelectedEnvId(env.id)}
                    className={`w-full text-left px-2.5 py-2 rounded-lg border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-[#D4AD65]/15 border-[#D4AD65] text-white'
                        : 'bg-[#161b2c]/60 border-transparent hover:border-[#343e5c] text-[#cbd5e1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{env.label}</div>
                      <div className="text-[10px] text-[#8b96b0] truncate">env/{env.key}.glb</div>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                        env.kind === 'tile'
                          ? 'bg-sky-500/15 text-sky-300'
                          : env.kind === 'obstacle'
                            ? 'bg-purple-500/15 text-purple-300'
                            : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {env.kind === 'tile' ? 'TILE' : env.kind === 'obstacle' ? 'OBS' : 'BORDA'}
                    </span>
                  </button>
                );
              })}
          </div>
        </aside>

        {/* 3D Viewport Area */}
        <main className="flex-1 relative min-w-0 bg-[#10131c]">
          <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Floating Prev / Next + Title Bar */}
          <div className="absolute top-3 left-3 right-3 pointer-events-none flex items-start justify-between gap-3">
            <div className="pointer-events-auto bg-[#121624]/90 backdrop-blur-md border border-[#2a334d] rounded-xl px-3.5 py-2.5 shadow-xl max-w-md">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => stepSelection(-1)}
                  className="p-1 rounded-md bg-[#1c2338] hover:bg-[#2a3454] text-[#cbd5e1] cursor-pointer"
                  title="Anterior (←)"
                >
                  <ChevronLeft size={15} />
                </button>
                <div className="min-w-0">
                  <div className="text-sm font-black text-white truncate">
                    {activeTab === 'heroes' && currentHero?.name}
                    {activeTab === 'monsters' && currentMonster?.name}
                    {activeTab === 'levels' && currentLevel?.name}
                    {activeTab === 'env' && currentEnv?.label}
                  </div>
                  <div className="text-[11px] text-[#94a3b8] truncate">
                    {activeTab === 'heroes' && currentHero?.role}
                    {activeTab === 'monsters' && (currentMonster?.def?.description || 'Arquivo GLB avulso')}
                    {activeTab === 'levels' && currentLevel?.subtitle}
                    {activeTab === 'env' && `public/models/env/${currentEnv?.key}.glb`}
                  </div>
                </div>
                <button
                  onClick={() => stepSelection(1)}
                  className="p-1 rounded-md bg-[#1c2338] hover:bg-[#2a3454] text-[#cbd5e1] cursor-pointer"
                  title="Próximo (→)"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>

            {/* Context-specific options panel (Top-Right) */}
            <div className="pointer-events-auto bg-[#121624]/90 backdrop-blur-md border border-[#2a334d] rounded-xl p-3 shadow-xl space-y-2 text-xs min-w-[210px]">
              {activeTab === 'heroes' && (
                <>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] mb-1">
                      Linhagem 3D
                    </label>
                    <select
                      value={selectedLineageId}
                      onChange={(e) => setSelectedLineageId(e.target.value)}
                      className="w-full px-2 py-1 rounded-md bg-[#0b0e16] border border-[#2a334d] text-xs text-white focus:outline-none focus:border-[#D4AD65]"
                    >
                      <option value="none">Nenhuma (Base)</option>
                      {LINEAGES.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-[#94a3b8] mb-1">
                      Skin ({availableSkins.length})
                    </label>
                    <select
                      value={effectiveSkinId}
                      onChange={(e) => setSelectedSkinId(e.target.value)}
                      className="w-full px-2 py-1 rounded-md bg-[#0b0e16] border border-[#2a334d] text-xs text-white focus:outline-none focus:border-[#D4AD65]"
                    >
                      <option value="default">Padrão (GLB)</option>
                      {availableSkins.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {(activeTab === 'heroes' || activeTab === 'monsters') && (
                <div className="flex items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-1.5 text-[#cbd5e1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPedestal}
                      onChange={(e) => setShowPedestal(e.target.checked)}
                      className="accent-[#D4AD65]"
                    />
                    Pedestal
                  </label>
                  <label className="flex items-center gap-1.5 text-[#cbd5e1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showGrid}
                      onChange={(e) => setShowGrid(e.target.checked)}
                      className="accent-[#D4AD65]"
                    />
                    Grade
                  </label>
                </div>
              )}

              {activeTab === 'levels' && (
                <label className="flex items-center gap-2 text-[#cbd5e1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showLevelEnemies}
                    onChange={(e) => setShowLevelEnemies(e.target.checked)}
                    className="accent-[#D4AD65]"
                  />
                  Mostrar inimigos da fase
                </label>
              )}

              {activeTab === 'env' && (
                <div className="space-y-1.5">
                  {currentEnv?.kind === 'obstacle' && (
                    <label className="flex items-center gap-2 text-[#cbd5e1] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showObstacleTileBase}
                        onChange={(e) => setShowObstacleTileBase(e.target.checked)}
                        className="accent-[#D4AD65]"
                      />
                      Mostrar tile de base
                    </label>
                  )}
                  <label className="flex items-center gap-2 text-[#cbd5e1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showGrid}
                      onChange={(e) => setShowGrid(e.target.checked)}
                      className="accent-[#D4AD65]"
                    />
                    Mostrar grade
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Bottom-Left Controls Hint */}
          <div className="absolute bottom-3 left-3 pointer-events-none bg-[#121624]/80 backdrop-blur-sm border border-[#252c40] rounded-lg px-3 py-1.5 text-[11px] text-[#94a3b8]">
            Arrastar: Girar 360° · Scroll: Zoom · Botão Direito: Mover · Setas ←/→: Trocar modelo
          </div>

          {/* Bottom-Right Technical Inspector HUD */}
          <div className="absolute bottom-3 right-3 pointer-events-auto bg-[#121624]/90 backdrop-blur-md border border-[#2a334d] rounded-xl px-3.5 py-2.5 text-xs shadow-xl space-y-1.5 min-w-[230px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-[#94a3b8] flex items-center gap-1">
                <Cpu size={13} /> Status do Modelo
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  stats.status === 'glb'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : stats.status === 'missing'
                      ? 'bg-red-500/20 text-red-300'
                      : stats.status === 'loading'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-sky-500/20 text-sky-300'
                }`}
              >
                {stats.status === 'glb' ? (
                  <CheckCircle2 size={11} />
                ) : stats.status === 'missing' ? (
                  <AlertCircle size={11} />
                ) : (
                  <Sparkles size={11} />
                )}
                {stats.sourceLabel}
              </span>
            </div>

            {stats.filePath && (
              <div className="text-[10px] font-mono text-[#94a3b8] bg-[#0b0e16] px-2 py-1 rounded border border-[#252c40] truncate">
                {stats.filePath}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="bg-[#0b0e16] rounded-md py-1 px-1.5 border border-[#252c40]">
                <div className="text-[9px] text-[#64748b] uppercase font-bold">Malhas</div>
                <div className="font-black text-[#e2e8f0]">{stats.meshes}</div>
              </div>
              <div className="bg-[#0b0e16] rounded-md py-1 px-1.5 border border-[#252c40]">
                <div className="text-[9px] text-[#64748b] uppercase font-bold">Triângulos</div>
                <div className="font-black text-[#e2e8f0]">{stats.triangles.toLocaleString('pt-BR')}</div>
              </div>
              <div className="bg-[#0b0e16] rounded-md py-1 px-1.5 border border-[#252c40]">
                <div className="text-[9px] text-[#64748b] uppercase font-bold">Dim. (L×A×P)</div>
                <div className="font-black text-[#e2e8f0] text-[10px]">
                  {stats.width}×{stats.height}×{stats.depth}
                </div>
              </div>
            </div>

            {/* Unit stats preview */}
            {activeTab === 'heroes' && currentHero && (
              <div className="pt-1 border-t border-[#252c40] flex items-center justify-between text-[10px] text-[#94a3b8]">
                <span className="flex items-center gap-1">
                  <Swords size={11} className="text-[#D4AD65]" />
                  ATK {currentHero.def.atk} · MAG {currentHero.def.mag}
                </span>
                <span className="flex items-center gap-1">
                  <Layers size={11} className="text-sky-400" />
                  HP {currentHero.def.maxHp} · MOV {currentHero.def.mov}
                </span>
              </div>
            )}

            {activeTab === 'monsters' && currentMonster?.def && (
              <div className="pt-1 border-t border-[#252c40] flex items-center justify-between text-[10px] text-[#94a3b8]">
                <span className="flex items-center gap-1">
                  <Swords size={11} className="text-red-400" />
                  ATK {currentMonster.def.atk} · MAG {currentMonster.def.mag}
                </span>
                <span>
                  HP {currentMonster.def.maxHp} · RNG {currentMonster.def.range}
                </span>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};


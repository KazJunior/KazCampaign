import React, { useState, useMemo, useEffect, useCallback } from 'react';
import type { PlayerProgress, ClassSkin } from '../types/game';
import { CLASS_DEFINITIONS } from '../data/units';
import {
  CLASS_MISSIONS,
  getClassSkins,
  getEquippedSkin,
  isSkinUnlocked,
  getMissionProgress,
} from '../data/classQuests';
import { LINEAGES, DEFAULT_CLASS_LINEAGES, getLineageById } from '../data/lineages';
import {
  INITIAL_UNLOCKED_LINEAGES,
  getLineageUnlockQuest,
  getLineageQuestProgress,
} from '../data/lineageQuests';
import { soundManager } from '../utils/audio';
import { getClassIcon } from './party/classIcons';
import { HeroModelStage3D } from './wardrobe/HeroModelStage3D';
import {
  X,
  Search,
  RotateCw,
  RefreshCw,
  Check,
  Lock,
  Sparkles,
  Award,
  Loader2,
  Eye,
  Shirt,
  Dna,
  ShoppingBag,
  Coins,
} from 'lucide-react';

export interface Wardrobe3DModalProps {
  progress: PlayerProgress;
  initialClassKey?: string;
  initialSkinId?: string;
  onUpdateProgress: (updated: PlayerProgress) => void;
  onOpenClassMission?: (classKey: string) => void;
  onOpenSkinShop?: () => void;
  onClose: () => void;
}

const RARITY_LABELS: Record<ClassSkin['rarity'], { label: string; tone: string }> = {
  common: { label: 'Clássica', tone: 'text-slate-300 bg-white/[0.06] border-white/[0.10]' },
  rare: { label: 'Rara', tone: 'text-sky-300 bg-sky-500/15 border-sky-400/35' },
  epic: { label: 'Épica', tone: 'text-purple-300 bg-purple-500/15 border-purple-400/35' },
  legendary: { label: 'Lendária', tone: 'text-amber-300 bg-amber-500/15 border-amber-400/35' },
};

export const Wardrobe3DModal: React.FC<Wardrobe3DModalProps> = ({
  progress,
  initialClassKey,
  initialSkinId,
  onUpdateProgress,
  onOpenClassMission,
  onOpenSkinShop,
  onClose,
}) => {
  // Strictly unlocked hero classes ONLY (locked and secret locked classes are never exposed)
  const unlockedHeroClasses = useMemo(() => {
    const unlockedSet = new Set(
      progress.unlockedClasses && progress.unlockedClasses.length > 0
        ? progress.unlockedClasses
        : ['guerreiro', 'arqueiro', 'mago', 'curandeiro']
    );
    return Object.keys(CLASS_DEFINITIONS).filter((cKey) => unlockedSet.has(cKey));
  }, [progress.unlockedClasses]);

  const initialHero = useMemo(() => {
    if (initialClassKey && unlockedHeroClasses.includes(initialClassKey)) {
      return initialClassKey;
    }
    return unlockedHeroClasses[0] || 'guerreiro';
  }, [initialClassKey, unlockedHeroClasses]);

  const [selectedClassKey, setSelectedClassKey] = useState<string>(initialHero);
  const effectiveClassKey = unlockedHeroClasses.includes(selectedClassKey)
    ? selectedClassKey
    : unlockedHeroClasses[0] || 'guerreiro';

  const classSkins = useMemo(() => getClassSkins(effectiveClassKey), [effectiveClassKey]);
  const equippedSkin = useMemo(
    () => getEquippedSkin(effectiveClassKey, progress.equippedClassSkins),
    [effectiveClassKey, progress.equippedClassSkins]
  );

  const [previewSkinId, setPreviewSkinId] = useState<string>(() => {
    const initialSkins = getClassSkins(initialHero);
    if (initialSkinId && initialSkins.some((s) => s.id === initialSkinId)) {
      return initialSkinId;
    }
    return getEquippedSkin(initialHero, progress.equippedClassSkins).id;
  });

  const activePreviewSkin = useMemo(() => {
    return classSkins.find((s) => s.id === previewSkinId) || equippedSkin;
  }, [classSkins, previewSkinId, equippedSkin]);

  const getEquippedLineageForClass = useCallback(
    (cKey: string) =>
      progress.activeAdventure?.partyLineages?.[cKey] ||
      progress.selectedPartyLineages?.[cKey] ||
      DEFAULT_CLASS_LINEAGES[cKey] ||
      'humano',
    [progress.activeAdventure?.partyLineages, progress.selectedPartyLineages]
  );

  const [previewLineageId, setPreviewLineageId] = useState<string>(() =>
    getEquippedLineageForClass(initialHero)
  );
  const [heroSearch, setHeroSearch] = useState<string>('');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [resetCameraSignal, setResetCameraSignal] = useState<number>(0);
  const [isStageLoading, setIsStageLoading] = useState<boolean>(false);
  const [equipFeedback, setEquipFeedback] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Strictly unlocked lineages only (plus the hero's currently equipped lineage)
  const unlockedLineagesForPreview = useMemo(() => {
    const unlockedList = progress.unlockedLineages || INITIAL_UNLOCKED_LINEAGES;
    const currentHeroLin = getEquippedLineageForClass(effectiveClassKey);
    return LINEAGES.filter((lineage) => {
      if (lineage.id === currentHeroLin) return true;
      if (INITIAL_UNLOCKED_LINEAGES.includes(lineage.id)) return true;
      if (unlockedList.includes(lineage.id)) return true;
      const quest = getLineageUnlockQuest(lineage.id);
      if (quest) {
        return getLineageQuestProgress(progress, quest).isCompleted;
      }
      return false;
    });
  }, [progress, effectiveClassKey, getEquippedLineageForClass]);

  const effectiveLineageId = useMemo(() => {
    if (previewLineageId === 'none') return 'none';
    if (unlockedLineagesForPreview.some((l) => l.id === previewLineageId)) {
      return previewLineageId;
    }
    return getEquippedLineageForClass(effectiveClassKey);
  }, [previewLineageId, unlockedLineagesForPreview, effectiveClassKey, getEquippedLineageForClass]);

  // Total unlocked skins count across unlocked classes
  const skinsSummary = useMemo(() => {
    const unlockedSkinsList = progress.unlockedClassSkins || [];
    let unlockedCount = 0;
    let totalCount = 0;
    for (const cKey of unlockedHeroClasses) {
      const cSkins = getClassSkins(cKey);
      totalCount += cSkins.length;
      for (const sk of cSkins) {
        if (isSkinUnlocked(sk.id, unlockedSkinsList)) unlockedCount++;
      }
    }
    return { unlockedCount, totalCount };
  }, [unlockedHeroClasses, progress.unlockedClassSkins]);

  const filteredHeroes = useMemo(() => {
    const q = heroSearch.trim().toLowerCase();
    if (!q) return unlockedHeroClasses;
    return unlockedHeroClasses.filter((cKey) => {
      const def = CLASS_DEFINITIONS[cKey];
      if (!def) return false;
      return (
        def.name.toLowerCase().includes(q) || def.role.toLowerCase().includes(q)
      );
    });
  }, [unlockedHeroClasses, heroSearch]);

  const handleSelectHero = (cKey: string) => {
    soundManager.playSelect();
    setSelectedClassKey(cKey);
    const heroEquipped = getEquippedSkin(cKey, progress.equippedClassSkins);
    setPreviewSkinId(heroEquipped.id);
    setPreviewLineageId(getEquippedLineageForClass(cKey));
    setEquipFeedback(null);
  };

  const handleSelectSkin = (skinId: string) => {
    soundManager.playSelect();
    setPreviewSkinId(skinId);
    setEquipFeedback(null);
  };

  const isPreviewUnlocked = isSkinUnlocked(activePreviewSkin.id, progress.unlockedClassSkins);
  const isPreviewEquipped = activePreviewSkin.id === equippedSkin.id;

  // Locate the exact mission that unlocks the currently previewed locked skin
  const unlockMissionInfo = useMemo(() => {
    if (isPreviewUnlocked) return null;
    const classMissions = CLASS_MISSIONS[effectiveClassKey] || [];
    const matchingMission = classMissions.find((m) => m.rewardSkinId === activePreviewSkin.id);
    if (!matchingMission) return null;
    const stats = progress.classMissionsProgress?.[effectiveClassKey]?.stats || {};
    const prog = getMissionProgress(matchingMission, stats);
    return { mission: matchingMission, prog };
  }, [isPreviewUnlocked, effectiveClassKey, activePreviewSkin.id, progress.classMissionsProgress]);

  const handleEquipPreviewSkin = () => {
    if (!isPreviewUnlocked || isPreviewEquipped) return;
    soundManager.playUpgrade();
    const updatedProgress: PlayerProgress = {
      ...progress,
      equippedClassSkins: {
        ...(progress.equippedClassSkins || {}),
        [effectiveClassKey]: activePreviewSkin.id,
      },
    };
    onUpdateProgress(updatedProgress);
    setEquipFeedback(`${activePreviewSkin.name} equipada!`);
    window.setTimeout(() => {
      setEquipFeedback(null);
    }, 2400);
  };

  const classDef = CLASS_DEFINITIONS[effectiveClassKey] || CLASS_DEFINITIONS['guerreiro'];
  const stageAccent = activePreviewSkin.accentGlow || activePreviewSkin.color || classDef.color;
  const activeLineageObj =
    effectiveLineageId !== 'none' ? getLineageById(effectiveLineageId) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans"
      role="dialog"
      aria-modal="true"
      aria-label="Guarda-Roupa 3D"
    >
      <div className="flex flex-col max-h-[92vh] h-[92vh] lg:h-[88vh] w-full max-w-7xl overflow-hidden rounded-2xl sm:rounded-3xl bg-[#0B0E16] border border-white/[0.11] shadow-2xl shadow-black/80 text-[#F3F4F8] relative">
        {/* Top subtle accent line */}
        <div
          className="pointer-events-none absolute top-0 inset-x-0 h-[2px] z-20 transition-all duration-300"
          style={{
            background: `linear-gradient(90deg, transparent, ${stageAccent}, rgba(212,173,101,0.7), transparent)`,
          }}
        />

        {/* MODAL HEADER */}
        <header className="shrink-0 h-15 px-4 sm:px-6 bg-[#101420]/95 backdrop-blur-md border-b border-white/[0.08] flex items-center justify-between gap-3 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#D4AD65]/15 border border-[#D4AD65]/35 flex items-center justify-center text-[#E5C27E] shrink-0">
              <Shirt size={18} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-white truncate">
                  Guarda-Roupa 3D
                </h2>
                <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.12em] bg-white/[0.04] border border-white/[0.08] text-[#9EA8BE]">
                  Skins & Modelos
                </span>
              </div>
              <p className="text-[11px] text-[#8E98B0] truncate hidden sm:block">
                Inspecione seus heróis em 360° e personalize sua equipe com skins exclusivas
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D4AD65]/10 border border-[#D4AD65]/30 text-xs font-bold text-[#F3D58D] tabular-nums">
              <Sparkles size={12} className="text-[#D4AD65]" />
              <span>
                {skinsSummary.unlockedCount}/{skinsSummary.totalCount} Skins
              </span>
            </span>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] hover:border-white/[0.20] text-[#9EA8BE] hover:text-white transition-all cursor-pointer"
              title="Fechar Guarda-Roupa 3D"
              aria-label="Fechar Guarda-Roupa 3D"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* 3-AREA BODY: Left Heroes | Center 3D Stage | Right Skins & CTA */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[256px_minmax(0,1fr)_328px] xl:grid-cols-[272px_minmax(0,1fr)_352px] overflow-y-auto lg:overflow-hidden">
          {/* A. LEFT COLUMN: UNLOCKED HEROES LIST */}
          <aside className="shrink-0 lg:h-full lg:min-h-0 bg-[#0E121C] border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col">
            <div className="px-3.5 py-3 border-b border-white/[0.07] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9EA8BE]">
                  Seus Heróis
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[#D7DCE8] tabular-nums">
                  {unlockedHeroClasses.length}{' '}
                  {unlockedHeroClasses.length === 1 ? 'Desbloqueado' : 'Desbloqueados'}
                </span>
              </div>

              {unlockedHeroClasses.length > 5 && (
                <div className="relative">
                  <Search
                    size={13}
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6B7690]"
                  />
                  <input
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Buscar herói..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-[#090C12] border border-white/[0.08] focus:border-[#D4AD65]/50 focus:outline-none text-xs text-white placeholder:text-[#6B7690]"
                  />
                  {heroSearch && (
                    <button
                      type="button"
                      onClick={() => setHeroSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6B7690] hover:text-white cursor-pointer"
                      aria-label="Limpar busca de herói"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Hero List: Horizontal strip on mobile, Vertical scroll on desktop */}
            <div className="flex lg:flex-col gap-2 p-2.5 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto no-scrollbar lg:flex-1">
              {filteredHeroes.length === 0 ? (
                <div className="p-4 text-center text-xs text-[#7D87A0] w-full">
                  Nenhum herói encontrado.
                </div>
              ) : (
                filteredHeroes.map((cKey) => {
                  const def = CLASS_DEFINITIONS[cKey];
                  if (!def) return null;
                  const isSelected = cKey === effectiveClassKey;
                  const heroEquippedSkin = getEquippedSkin(cKey, progress.equippedClassSkins);
                  const heroAccent = heroEquippedSkin.color || def.color;

                  return (
                    <button
                      key={cKey}
                      type="button"
                      onClick={() => handleSelectHero(cKey)}
                      className={`group flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer shrink-0 lg:w-full ${
                        isSelected
                          ? 'bg-[#161C2C] text-white shadow-lg'
                          : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/[0.06] text-[#B5BFD4] hover:text-white'
                      }`}
                      style={
                        isSelected
                          ? {
                              borderColor: `${heroAccent}AA`,
                              boxShadow: `0 0 20px -6px ${heroAccent}50`,
                            }
                          : undefined
                      }
                    >
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-105"
                        style={{
                          backgroundColor: `${heroAccent}1D`,
                          borderColor: `${heroAccent}55`,
                          color: heroAccent,
                        }}
                      >
                        {getClassIcon(def.avatarKey, 18)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-extrabold text-white truncate leading-tight">
                          {def.name}
                        </div>
                        <div className="text-[10px] text-[#8E98B0] truncate leading-tight mt-0.5 hidden lg:block">
                          {def.role.split('&')[0].trim()}
                        </div>
                        <div
                          className="text-[10px] font-semibold truncate mt-0.5"
                          style={{ color: heroAccent }}
                        >
                          {heroEquippedSkin.name}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* B. CENTER AREA: INTERACTIVE 3D SHOWCASE STAGE */}
          <main
            className="relative min-h-[340px] sm:min-h-[420px] lg:min-h-0 lg:h-full flex flex-col justify-between overflow-hidden"
            style={{
              backgroundImage: `radial-gradient(ellipse 68% 58% at 50% 48%, ${stageAccent}22, rgba(11, 14, 22, 0.94) 72%), linear-gradient(180deg, #0D111B 0%, #090C13 100%)`,
            }}
          >
            {/* 3D Canvas Container */}
            <div className="absolute inset-0 z-0">
              <HeroModelStage3D
                classKey={effectiveClassKey}
                skin={activePreviewSkin}
                lineageId={effectiveLineageId}
                autoRotate={autoRotate}
                resetCameraSignal={resetCameraSignal}
                onLoadingChange={setIsStageLoading}
              />
            </div>

            {/* Subtle Loading Pill Overlay (no black flash) */}
            {isStageLoading && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-[#0B0E16]/30 backdrop-blur-[1px] transition-opacity">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#111522]/90 border border-[#D4AD65]/35 text-xs font-bold text-[#F3D58D] shadow-xl">
                  <Loader2 size={14} className="animate-spin text-[#D4AD65]" />
                  <span>Carregando modelo 3D...</span>
                </div>
              </div>
            )}

            {/* Floating Top Overlay: Class & Active State Badge + Camera Controls */}
            <div className="pointer-events-none relative z-10 p-3.5 sm:p-5 flex items-start justify-between gap-3">
              <div className="space-y-1 max-w-[65%]">
                <div className="flex items-center gap-2 flex-wrap">
                  {isPreviewEquipped ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-[0.12em] bg-emerald-500/20 border border-emerald-400/45 text-emerald-300 backdrop-blur-md">
                      <Check size={11} strokeWidth={3} /> Em Uso
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-[0.12em] bg-amber-500/20 border border-amber-400/45 text-amber-200 backdrop-blur-md">
                      <Eye size={11} /> Modo Preview
                    </span>
                  )}

                  {!isPreviewUnlocked && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-black/55 border border-white/[0.12] text-[#B5BFD4] backdrop-blur-md">
                      <Lock size={10} /> Bloqueada
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)] leading-tight">
                  {classDef.name}
                </h3>
                <p
                  className="text-xs sm:text-sm font-bold drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]"
                  style={{ color: activePreviewSkin.color }}
                >
                  {activePreviewSkin.name}
                  <span className="text-[#A7B0C4] font-medium">
                    {' '}
                    • {activePreviewSkin.subtitle}
                  </span>
                </p>
              </div>

              {/* Clean Camera Controls */}
              <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoRotate((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold backdrop-blur-md transition-all duration-200 cursor-pointer ${
                    autoRotate
                      ? 'bg-[#D4AD65]/20 border-[#D4AD65]/50 text-[#F7E3B5]'
                      : 'bg-[#101420]/80 border-white/[0.10] text-[#A7B0C4] hover:text-white hover:border-white/[0.22]'
                  }`}
                  title="Ligar ou desligar rotação automática"
                >
                  <RotateCw size={13} className={autoRotate ? 'animate-spin-slow' : ''} />
                  <span className="hidden sm:inline">Girar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setResetCameraSignal((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#101420]/80 hover:bg-[#171D2E]/90 border border-white/[0.10] hover:border-white/[0.22] text-[#A7B0C4] hover:text-white text-[11px] font-bold backdrop-blur-md transition-all duration-200 cursor-pointer"
                  title="Resetar posição da câmera"
                >
                  <RefreshCw size={13} />
                  <span className="hidden sm:inline">Resetar</span>
                </button>
              </div>
            </div>

            {/* Bottom Stage Bar: Unlocked Lineage Selector + Interaction Hint */}
            <div className="pointer-events-none relative z-10 p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              {/* Unlocked Lineage Preview Selector */}
              <div className="pointer-events-auto inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0F131F]/85 backdrop-blur-md border border-white/[0.10]">
                <Dna
                  size={13}
                  style={{ color: activeLineageObj?.color || '#9EA8BE' }}
                  className="shrink-0"
                />
                <label
                  htmlFor="wardrobe-lineage-select"
                  className="text-[10px] font-bold uppercase tracking-wider text-[#8E98B0] whitespace-nowrap"
                >
                  Linhagem:
                </label>
                <select
                  id="wardrobe-lineage-select"
                  value={effectiveLineageId}
                  onChange={(e) => setPreviewLineageId(e.target.value)}
                  className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer pr-1"
                >
                  <option value="none" className="bg-[#121622] text-[#A7B0C4]">
                    Sem Linhagem
                  </option>
                  {unlockedLineagesForPreview.map((lin) => (
                    <option key={lin.id} value={lin.id} className="bg-[#121622] text-white">
                      {lin.name}
                    </option>
                  ))}
                </select>
              </div>

              <span className="text-[11px] font-medium text-[#8E98B0]/90 bg-[#0B0E16]/70 backdrop-blur-sm px-3 py-1 rounded-full border border-white/[0.06]">
                Arraste para girar 360° • Scroll para dar zoom
              </span>
            </div>
          </main>

          {/* C. RIGHT COLUMN: SKINS LIST & FIXED ACTION FOOTER */}
          <section className="shrink-0 lg:h-full lg:min-h-0 bg-[#0E121C] border-t lg:border-t-0 lg:border-l border-white/[0.08] flex flex-col">
            <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between gap-2 shrink-0">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#9EA8BE]">
                Skins de {classDef.name}
              </h3>
              <span className="text-[10px] font-bold text-[#8E98B0] tabular-nums">
                {classSkins.length} disponíveis no catálogo
              </span>
            </div>

            {/* Scrollable Skin Cards */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
              {classSkins.map((skin) => {
                const skinUnlocked = isSkinUnlocked(skin.id, progress.unlockedClassSkins);
                const skinEquipped = skin.id === equippedSkin.id;
                const isPreviewing = skin.id === activePreviewSkin.id;
                const rarityMeta = RARITY_LABELS[skin.rarity] || RARITY_LABELS.common;

                return (
                  <button
                    key={skin.id}
                    type="button"
                    onClick={() => handleSelectSkin(skin.id)}
                    className={`group relative w-full text-left rounded-2xl border p-3.5 space-y-2 transition-all duration-200 cursor-pointer overflow-hidden ${
                      isPreviewing
                        ? 'bg-[#171D2E] shadow-lg'
                        : skinUnlocked
                        ? 'bg-[#121622]/85 border-white/[0.08] hover:border-white/[0.18] hover:bg-[#151A29]'
                        : 'bg-[#10131D]/70 border-white/[0.06] hover:border-white/[0.15] opacity-80 hover:opacity-100'
                    }`}
                    style={
                      isPreviewing
                        ? {
                            borderColor: `${skin.color}BB`,
                            boxShadow: `0 0 22px -6px ${skin.color}45`,
                          }
                        : undefined
                    }
                  >
                    {/* Top accent bar */}
                    <div
                      className="pointer-events-none absolute top-0 inset-x-0 h-[2px] transition-opacity"
                      style={{
                        opacity: isPreviewing ? 1 : 0.35,
                        background: `linear-gradient(90deg, transparent, ${skin.color}, transparent)`,
                      }}
                    />

                    {/* Badges Row */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border"
                          style={{
                            backgroundColor: `${skin.color}1C`,
                            borderColor: `${skin.color}4A`,
                            color: skin.color,
                          }}
                        >
                          {skin.badge}
                        </span>
                        <span
                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border ${rarityMeta.tone}`}
                        >
                          {rarityMeta.label}
                        </span>
                        {skin.source === 'gold_shop' && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md border bg-amber-500/15 text-amber-200 border-amber-400/35">
                            <Coins size={9} /> Loja
                          </span>
                        )}
                        {skin.source === 'rainbow_shop' && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-md border bg-gradient-to-r from-rose-500/20 via-amber-400/20 to-cyan-500/20 text-fuchsia-200 border-fuchsia-400/40">
                            <Sparkles size={9} /> Arco-Íris
                          </span>
                        )}
                      </div>

                      {skinEquipped ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-emerald-300 bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 rounded-full">
                          <Check size={10} strokeWidth={3} /> Equipada
                        </span>
                      ) : skinUnlocked ? (
                        <span className="text-[10px] font-bold text-[#D7DCE8] bg-white/[0.05] border border-white/[0.09] px-2 py-0.5 rounded-full">
                          Disponível
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#8E98B0] bg-[#0A0D14]/80 border border-white/[0.08] px-2 py-0.5 rounded-full">
                          <Lock size={10} /> Bloqueada
                        </span>
                      )}
                    </div>

                    {/* Title, Subtitle, Lore */}
                    <div className="space-y-1">
                      <h4 className="text-sm font-black text-white leading-tight">{skin.name}</h4>
                      <div
                        className="text-[11px] font-semibold leading-tight"
                        style={{ color: skin.color }}
                      >
                        {skin.subtitle}
                      </div>
                      <p className="text-[11px] text-[#95A0B8] leading-relaxed pt-0.5">
                        {skin.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Fixed Footer CTA of Right Column */}
            <div className="shrink-0 p-4 bg-[#0B0E16]/95 backdrop-blur-md border-t border-white/[0.09] space-y-2.5">
              {equipFeedback && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3 py-2 text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5">
                  <Check size={14} strokeWidth={3} />
                  <span>{equipFeedback}</span>
                </div>
              )}

              {isPreviewEquipped ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-3 px-4 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-emerald-300 font-black text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 cursor-default"
                >
                  <Check size={15} strokeWidth={3} />
                  <span>Skin Equipada</span>
                </button>
              ) : isPreviewUnlocked ? (
                <button
                  type="button"
                  onClick={handleEquipPreviewSkin}
                  className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#E9C982] via-[#D4AD65] to-[#B68B3C] hover:brightness-110 text-[#0D1018] font-black text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 shadow-[0_10px_26px_-6px_rgba(212,173,101,0.48)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                >
                  <Sparkles size={15} />
                  <span>Equipar Skin</span>
                </button>
              ) : activePreviewSkin.source === 'gold_shop' || activePreviewSkin.source === 'rainbow_shop' ? (
                <div className="space-y-2.5">
                  <div
                    className={`rounded-xl p-3 space-y-1.5 border ${
                      activePreviewSkin.shopCurrency === 'rainbow'
                        ? 'bg-gradient-to-r from-rose-500/12 via-fuchsia-500/10 to-cyan-500/12 border-fuchsia-400/35'
                        : 'bg-[#121622] border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`font-bold flex items-center gap-1.5 ${
                          activePreviewSkin.shopCurrency === 'rainbow' ? 'text-fuchsia-200' : 'text-amber-300'
                        }`}
                      >
                        <ShoppingBag size={12} className="shrink-0" />
                        <span>Disponível na Loja de Skins Diária</span>
                      </span>
                      <span className="text-[11px] font-black text-white tabular-nums">
                        {activePreviewSkin.shopCurrency === 'rainbow'
                          ? `${activePreviewSkin.shopPrice || 100} Arco-Íris`
                          : `${(activePreviewSkin.shopPrice || 100000).toLocaleString('pt-BR')} Ouro`}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9EA8BE] leading-snug">
                      A vitrine diária gira às 00h com 3 skins de Ouro e 2 skins de Moedas Arco-Íris.
                    </p>
                  </div>

                  {onOpenSkinShop && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playSelect();
                        onOpenSkinShop();
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-rose-500/20 via-amber-400/20 to-cyan-500/20 hover:from-rose-500/30 hover:to-cyan-500/30 border border-fuchsia-400/45 text-white font-bold text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
                    >
                      <ShoppingBag size={14} className="text-amber-200" />
                      <span>Abrir Loja de Skins</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-[#121622] border border-amber-500/25 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-amber-300 flex items-center gap-1.5">
                        <Lock size={12} className="shrink-0" />
                        <span>
                          {unlockMissionInfo
                            ? `Desbloqueie na Missão Tier ${unlockMissionInfo.mission.tier}`
                            : 'Desbloqueie via Missão de Classe'}
                        </span>
                      </span>
                      {unlockMissionInfo && (
                        <span className="text-[10px] font-extrabold text-[#E5E8F0] tabular-nums">
                          {unlockMissionInfo.prog.percent}%
                        </span>
                      )}
                    </div>

                    {unlockMissionInfo && (
                      <>
                        <p className="text-[11px] text-[#9EA8BE] leading-snug">
                          <strong className="text-white">{unlockMissionInfo.mission.title}:</strong>{' '}
                          {unlockMissionInfo.mission.description}
                        </p>
                        <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-600 via-amber-400 to-[#F3D58D] transition-all duration-300"
                            style={{
                              width: `${Math.max(
                                unlockMissionInfo.prog.percent > 0 ? 4 : 0,
                                unlockMissionInfo.prog.percent
                              )}%`,
                            }}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  {onOpenClassMission && (
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playSelect();
                        onOpenClassMission(effectiveClassKey);
                      }}
                      className="w-full py-2.5 px-4 rounded-xl bg-white/[0.05] hover:bg-[#D4AD65]/15 border border-white/[0.12] hover:border-[#D4AD65]/45 text-[#E5E8F0] hover:text-[#F7E3B5] font-bold text-xs uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer"
                    >
                      <Award size={14} className="text-[#D4AD65]" />
                      <span>Ver Missão</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};


import React, { useState, useMemo, useEffect } from 'react';
import type { ClassSkin, PlayerProgress } from '../types/game';
import { CLASS_DEFINITIONS } from '../data/units';
import { getDailySkinShopSelection } from '../data/skinShop';
import { getEquippedSkin, isSkinUnlocked } from '../data/classQuests';
import { DEFAULT_CLASS_LINEAGES } from '../data/lineages';
import { useMidnightCountdown, getFormattedDailyDate } from '../utils/dailyDungeon';
import { soundManager } from '../utils/audio';
import { getClassIcon } from './party/classIcons';
import { HeroModelStage3D } from './wardrobe/HeroModelStage3D';
import {
  X,
  Coins,
  Sparkles,
  Clock,
  Check,
  ShoppingBag,
  RotateCw,
  RefreshCw,
  Loader2,
  Lock,
  Shirt,
  Crown,
} from 'lucide-react';

export interface SkinShopModalProps {
  progress: PlayerProgress;
  onUpdateProgress: (updated: PlayerProgress) => void;
  onOpenWardrobe?: (classKey: string, skinId?: string) => void;
  onClose: () => void;
}

const RARITY_STYLES: Record<ClassSkin['rarity'], { label: string; cls: string }> = {
  common: { label: 'Clássica', cls: 'text-slate-300 bg-white/[0.06] border-white/[0.12]' },
  rare: { label: 'Rara', cls: 'text-sky-200 bg-sky-500/20 border-sky-400/40' },
  epic: { label: 'Épica', cls: 'text-purple-200 bg-purple-500/20 border-purple-400/40' },
  legendary: {
    label: 'Lendária',
    cls: 'text-amber-200 bg-gradient-to-r from-rose-500/25 via-amber-400/25 to-cyan-500/25 border-fuchsia-400/45',
  },
};

export const SkinShopModal: React.FC<SkinShopModalProps> = ({
  progress,
  onUpdateProgress,
  onOpenWardrobe,
  onClose,
}) => {
  const { formatted: countdownFormatted, currentDateKey } = useMidnightCountdown();
  const formattedDate = useMemo(() => getFormattedDailyDate(currentDateKey), [currentDateKey]);

  const dailySelection = useMemo(
    () => getDailySkinShopSelection(currentDateKey),
    [currentDateKey]
  );

  const allDailyOffers = useMemo(
    () => [...dailySelection.goldOffers, ...dailySelection.rainbowOffers],
    [dailySelection]
  );

  const [selectedSkinId, setSelectedSkinId] = useState<string>(
    () => allDailyOffers[0]?.id || ''
  );
  const [autoRotate, setAutoRotate] = useState(true);
  const [resetCameraSignal, setResetCameraSignal] = useState(0);
  const [isStageLoading, setIsStageLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeSkin: ClassSkin | undefined = useMemo(
    () => allDailyOffers.find((s) => s.id === selectedSkinId) || allDailyOffers[0],
    [allDailyOffers, selectedSkinId]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const unlockedClassesSet = useMemo(
    () =>
      new Set(
        progress.unlockedClasses && progress.unlockedClasses.length > 0
          ? progress.unlockedClasses
          : ['guerreiro', 'arqueiro', 'mago', 'curandeiro']
      ),
    [progress.unlockedClasses]
  );

  const rainbowCoins = Number(progress.rainbowCoins) || 0;
  const gold = Number(progress.gold) || 0;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const handleBuySkin = (skin: ClassSkin) => {
    if (isSkinUnlocked(skin.id, progress.unlockedClassSkins)) return;
    const price = skin.shopPrice || 0;
    const isRainbow = skin.shopCurrency === 'rainbow';

    if (isRainbow && rainbowCoins < price) {
      soundManager.playSelect();
      return;
    }
    if (!isRainbow && gold < price) {
      soundManager.playSelect();
      return;
    }

    const updatedUnlockedSkins = Array.from(
      new Set([...(progress.unlockedClassSkins || []), skin.id])
    );
    const hasClassUnlocked = unlockedClassesSet.has(skin.className);
    const updatedEquipped = hasClassUnlocked
      ? {
          ...(progress.equippedClassSkins || {}),
          [skin.className]: skin.id,
        }
      : progress.equippedClassSkins || {};

    const updatedProgress: PlayerProgress = {
      ...progress,
      gold: isRainbow ? gold : Math.max(0, gold - price),
      rainbowCoins: isRainbow ? Math.max(0, rainbowCoins - price) : rainbowCoins,
      unlockedClassSkins: updatedUnlockedSkins,
      equippedClassSkins: updatedEquipped,
    };

    soundManager.playVictory();
    onUpdateProgress(updatedProgress);
    showToast(
      hasClassUnlocked
        ? `Skin "${skin.name}" comprada e equipada!`
        : `Skin "${skin.name}" adicionada à sua coleção!`
    );
  };

  const handleEquipSkin = (skin: ClassSkin) => {
    if (!isSkinUnlocked(skin.id, progress.unlockedClassSkins)) return;
    if (!unlockedClassesSet.has(skin.className)) return;

    const updatedProgress: PlayerProgress = {
      ...progress,
      equippedClassSkins: {
        ...(progress.equippedClassSkins || {}),
        [skin.className]: skin.id,
      },
    };
    soundManager.playSelect();
    onUpdateProgress(updatedProgress);
    showToast(`Skin "${skin.name}" equipada!`);
  };

  const activeClassDef = activeSkin ? CLASS_DEFINITIONS[activeSkin.className] : undefined;
  const activeOwned = activeSkin ? isSkinUnlocked(activeSkin.id, progress.unlockedClassSkins) : false;
  const activeClassUnlocked = activeSkin ? unlockedClassesSet.has(activeSkin.className) : false;
  const activeEquipped =
    activeSkin && activeClassUnlocked
      ? getEquippedSkin(activeSkin.className, progress.equippedClassSkins).id === activeSkin.id
      : false;
  const activeIsRainbow = activeSkin?.shopCurrency === 'rainbow';
  const activePrice = activeSkin?.shopPrice || 0;
  const canAffordActive = activeIsRainbow ? rainbowCoins >= activePrice : gold >= activePrice;

  const activeLineageId = activeSkin
    ? progress.activeAdventure?.partyLineages?.[activeSkin.className] ||
      progress.selectedPartyLineages?.[activeSkin.className] ||
      DEFAULT_CLASS_LINEAGES[activeSkin.className] ||
      'humano'
    : 'none';

  const renderOfferCard = (skin: ClassSkin) => {
    const cDef = CLASS_DEFINITIONS[skin.className];
    const owned = isSkinUnlocked(skin.id, progress.unlockedClassSkins);
    const isSelected = activeSkin?.id === skin.id;
    const isRainbow = skin.shopCurrency === 'rainbow';
    const price = skin.shopPrice || 0;
    const affordable = isRainbow ? rainbowCoins >= price : gold >= price;
    const rarity = RARITY_STYLES[skin.rarity];
    const classUnlocked = unlockedClassesSet.has(skin.className);

    return (
      <button
        key={skin.id}
        type="button"
        onClick={() => {
          soundManager.playSelect();
          setSelectedSkinId(skin.id);
        }}
        className={`group relative w-full text-left rounded-2xl p-3.5 border transition-all duration-200 cursor-pointer overflow-hidden ${
          isSelected
            ? isRainbow
              ? 'bg-gradient-to-r from-fuchsia-500/20 via-violet-500/15 to-cyan-500/20 border-fuchsia-400 shadow-[0_0_24px_rgba(232,121,249,0.25)]'
              : 'bg-gradient-to-r from-amber-500/20 via-orange-500/12 to-transparent border-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.22)]'
            : 'bg-[#121626]/90 hover:bg-[#171C30]/95 border-white/[0.08] hover:border-white/[0.18]'
        }`}
      >
        {/* Top accent line */}
        <div
          className="pointer-events-none absolute top-0 inset-x-0 h-[2px]"
          style={{
            background: isRainbow
              ? 'linear-gradient(90deg, #f43f5e, #fbbf24, #34d399, #38bdf8, #a855f7)'
              : `linear-gradient(90deg, transparent, ${skin.color}, transparent)`,
          }}
        />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border shadow-inner"
              style={{
                background: `linear-gradient(135deg, ${skin.color}30, rgba(12,15,24,0.9))`,
                borderColor: `${skin.color}65`,
                color: skin.accentGlow,
              }}
            >
              {getClassIcon(skin.className, 18)}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9EA8BE]">
                  {cDef?.name || skin.className}
                </span>
                <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded border ${rarity.cls}`}>
                  {rarity.label}
                </span>
                {!classUnlocked && (
                  <span
                    className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-400 bg-white/[0.05] border border-white/[0.08] px-1.5 py-0.5 rounded"
                    title="Você ainda não desbloqueou esta classe, mas pode comprar a skin agora!"
                  >
                    <Lock size={9} /> Classe bloqueada
                  </span>
                )}
              </div>
              <div className="text-sm font-black text-white truncate mt-0.5">{skin.name}</div>
              <div className="text-[11px] text-[#9EA8BE] truncate">{skin.subtitle}</div>
            </div>
          </div>

          <div className="shrink-0 text-right">
            {owned ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                <Check size={12} /> Adquirida
              </span>
            ) : isRainbow ? (
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-black tabular-nums ${
                  affordable
                    ? 'bg-gradient-to-r from-rose-500/20 via-amber-400/20 to-cyan-500/20 border-fuchsia-400/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.10] text-slate-400'
                }`}
              >
                <Sparkles size={13} className={affordable ? 'text-fuchsia-300' : 'text-slate-500'} />
                <span>{price}</span>
              </div>
            ) : (
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-black tabular-nums ${
                  affordable
                    ? 'bg-amber-500/18 border-amber-400/45 text-amber-200'
                    : 'bg-white/[0.04] border-white/[0.10] text-slate-400'
                }`}
              >
                <Coins size={13} className={affordable ? 'text-amber-300' : 'text-slate-500'} />
                <span>{price.toLocaleString('pt-BR')}</span>
              </div>
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none font-sans">
      <div className="relative flex flex-col max-h-[92vh] w-full max-w-7xl overflow-hidden rounded-3xl border border-white/[0.12] bg-gradient-to-br from-[#121627] via-[#0E1220] to-[#0B0E18] shadow-2xl shadow-black/70 text-[#F3F4F8]">
        {/* Rainbow Top Shimmer */}
        <div className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-amber-400 via-fuchsia-400 via-cyan-400 to-emerald-400 z-20" />

        {/* FIXED HEADER */}
        <header className="shrink-0 px-4 sm:px-6 py-4 border-b border-white/[0.08] bg-[#0F1322]/90 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500/25 via-amber-400/25 to-cyan-500/25 border border-fuchsia-400/45 flex items-center justify-center shadow-[0_0_24px_rgba(232,121,249,0.22)] shrink-0">
              <ShoppingBag size={22} className="text-amber-200" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-fuchsia-200 to-cyan-200 bg-clip-text text-transparent">
                  Loja de Skins Diária
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-cyan-500/15 text-cyan-200 border border-cyan-400/35">
                  <Clock size={11} /> Atualiza em {countdownFormatted}
                </span>
              </div>
              <p className="text-xs text-[#9EA8BE] mt-0.5 truncate">
                <span className="capitalize">{formattedDate}</span> • Ganhe Moedas Arco-Íris na{' '}
                <span className="text-amber-300 font-semibold">Fase Diária (+5/dia)</span> e em{' '}
                <span className="text-fuchsia-300 font-semibold">Fases de Chefe (+2)</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Gold Balance */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/40 text-xs font-black text-amber-100 tabular-nums">
              <Coins size={15} className="text-amber-300" />
              <span>{gold.toLocaleString('pt-BR')}</span>
            </div>

            {/* Rainbow Coins Balance */}
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-rose-500/20 via-amber-400/15 to-cyan-500/20 border border-fuchsia-400/45 text-xs font-black text-white tabular-nums shadow-[0_0_16px_rgba(232,121,249,0.18)]"
              title="Moedas Arco-Íris: +5 por dia na Fase Diária e +2 em Fases de Chefe"
            >
              <Sparkles size={15} className="text-fuchsia-300" />
              <span>{rainbowCoins.toLocaleString('pt-BR')}</span>
              <span className="hidden md:inline text-[10px] uppercase tracking-wider text-fuchsia-200">
                Arco-Íris
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 border border-white/[0.09] hover:border-rose-400/40 text-[#A7B0C4] hover:text-white transition-colors cursor-pointer"
              aria-label="Fechar Loja de Skins"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* BODY: 2 COLUMNS (LEFT OFFERS / RIGHT 3D SHOWCASE) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* LEFT: DAILY OFFERS (3 GOLD + 2 RAINBOW) */}
          <div className="lg:col-span-5 xl:col-span-5 border-b lg:border-b-0 lg:border-r border-white/[0.08] overflow-y-auto p-4 sm:p-5 space-y-5 bg-[#0C101C]/70">
            {/* GOLD SHOWCASE (3 OFFERS) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300">
                    <Coins size={13} />
                  </span>
                  <h3 className="text-xs font-black uppercase tracking-[0.12em] text-amber-200">
                    Ofertas de Ouro
                  </h3>
                </div>
                <span className="text-[10px] font-bold text-amber-300/80 bg-amber-500/10 border border-amber-400/25 px-2 py-0.5 rounded-full">
                  3 hoje
                </span>
              </div>

              <div className="space-y-2.5">
                {dailySelection.goldOffers.map((skin) => renderOfferCard(skin))}
              </div>
            </div>

            {/* RAINBOW COINS SHOWCASE (2 OFFERS) */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-rose-500/30 via-amber-400/30 to-cyan-500/30 border border-fuchsia-400/45 flex items-center justify-center text-fuchsia-200">
                    <Crown size={13} />
                  </span>
                  <h3 className="text-xs font-black uppercase tracking-[0.12em] bg-gradient-to-r from-rose-300 via-amber-200 to-cyan-300 bg-clip-text text-transparent">
                    Ofertas Arco-Íris Exclusivas
                  </h3>
                </div>
                <span className="text-[10px] font-bold text-fuchsia-200 bg-fuchsia-500/15 border border-fuchsia-400/35 px-2 py-0.5 rounded-full">
                  2 hoje
                </span>
              </div>

              <div className="space-y-2.5">
                {dailySelection.rainbowOffers.map((skin) => renderOfferCard(skin))}
              </div>
            </div>

            {/* How to earn Rainbow Coins tip */}
            <div className="rounded-2xl p-3.5 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/10 to-cyan-500/10 border border-fuchsia-400/25 text-xs text-[#C5CDE0] space-y-1">
              <div className="font-bold text-fuchsia-200 flex items-center gap-1.5">
                <Sparkles size={13} className="text-amber-300" />
                Como conseguir Moedas Arco-Íris?
              </div>
              <p className="text-[11px] leading-relaxed text-[#A7B0C4]">
                • <strong className="text-amber-200">+5 Moedas Arco-Íris</strong> por dia ao concluir a{' '}
                <strong>Fase Diária</strong>.
                <br />• <strong className="text-fuchsia-200">+2 Moedas Arco-Íris</strong> a cada{' '}
                <strong>Fase de Chefe</strong> vencida na Campanha (Fases 10, 20, 30, 40 e 50).
              </p>
            </div>
          </div>

          {/* RIGHT: 3D LIVE PREVIEW & PURCHASE ACTION */}
          <div className="lg:col-span-7 xl:col-span-7 flex flex-col min-h-[380px] overflow-hidden relative bg-[radial-gradient(ellipse_70%_55%_at_50%_40%,rgba(139,92,246,0.14),transparent_70%)]">
            {activeSkin ? (
              <>
                {/* 3D Stage */}
                <div className="relative flex-1 min-h-[260px]">
                  <HeroModelStage3D
                    classKey={activeSkin.className}
                    skin={activeSkin}
                    lineageId={activeLineageId}
                    autoRotate={autoRotate}
                    resetCameraSignal={resetCameraSignal}
                    onLoadingChange={setIsStageLoading}
                  />

                  {/* Top floating skin title & badges */}
                  <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-start justify-between gap-3">
                    <div className="space-y-1 max-w-[70%]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border backdrop-blur-md ${
                            activeIsRainbow
                              ? 'bg-gradient-to-r from-rose-500/30 via-amber-400/25 to-cyan-500/30 border-fuchsia-400/50 text-white'
                              : 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                          }`}
                        >
                          {activeIsRainbow ? <Sparkles size={10} /> : <Coins size={10} />}
                          {activeIsRainbow ? 'Exclusiva Arco-Íris' : 'Coleção de Ouro'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#0B0E18]/75 border border-white/[0.12] text-[#C5CDE0] backdrop-blur-md">
                          {activeClassDef?.name || activeSkin.className}
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white drop-shadow-md leading-tight">
                        {activeSkin.name}
                      </h3>
                      <p className="text-xs text-amber-200/90 font-semibold drop-shadow">
                        {activeSkin.subtitle}
                      </p>
                    </div>

                    {/* Stage controls */}
                    <div className="pointer-events-auto flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAutoRotate((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border backdrop-blur-md transition-colors cursor-pointer ${
                          autoRotate
                            ? 'bg-amber-500/20 border-amber-400/45 text-amber-200'
                            : 'bg-[#0B0E18]/75 border-white/[0.12] text-[#A7B0C4] hover:text-white'
                        }`}
                        title="Alternar rotação automática"
                      >
                        <RotateCw size={13} />
                        <span className="hidden sm:inline">Girar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetCameraSignal((n) => n + 1)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-[#0B0E18]/75 border border-white/[0.12] text-[#A7B0C4] hover:text-white backdrop-blur-md transition-colors cursor-pointer"
                        title="Resetar câmera"
                      >
                        <RefreshCw size={13} />
                        <span className="hidden sm:inline">Resetar</span>
                      </button>
                    </div>
                  </div>

                  {/* Loading Spinner */}
                  {isStageLoading && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0B0E18]/45 backdrop-blur-[2px]">
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#121627]/90 border border-white/[0.12] text-xs font-bold text-amber-200 shadow-lg">
                        <Loader2 size={15} className="animate-spin text-amber-300" />
                        <span>Carregando modelo 3D...</span>
                      </div>
                    </div>
                  )}

                  {/* Toast Feedback */}
                  {toastMsg && (
                    <div className="pointer-events-none absolute bottom-10 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-emerald-500/90 text-[#06130E] text-xs font-black shadow-xl flex items-center gap-1.5">
                      <Check size={14} /> {toastMsg}
                    </div>
                  )}

                  {/* Subtle camera hint */}
                  <div className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 text-[10px] font-semibold text-[#8E98B0] bg-[#0B0E18]/70 px-3 py-1 rounded-full border border-white/[0.06] backdrop-blur-sm whitespace-nowrap">
                    Arraste para girar 360° • Scroll para dar zoom
                  </div>
                </div>

                {/* Bottom Purchase / Equip Dock */}
                <div className="shrink-0 p-4 sm:p-5 border-t border-white/[0.09] bg-[#0F1322]/95 backdrop-blur-md space-y-3">
                  <p className="text-xs text-[#B5BFD4] leading-relaxed">
                    {activeSkin.description}
                  </p>

                  {!activeClassUnlocked && (
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/25 text-[11px] text-amber-200">
                      <Lock size={13} className="shrink-0" />
                      <span>
                        Você ainda não desbloqueou <strong>{activeClassDef?.name}</strong>, mas pode
                        comprar esta skin agora e equipá-la assim que liberar a classe!
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    {/* Price Display */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E98B0]">
                        Preço:
                      </span>
                      {activeIsRainbow ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-r from-rose-500/20 via-amber-400/20 to-cyan-500/20 border border-fuchsia-400/45 text-sm font-black text-white tabular-nums">
                          <Sparkles size={15} className="text-fuchsia-300" />
                          {activePrice} Moedas Arco-Íris
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/18 border border-amber-400/45 text-sm font-black text-amber-200 tabular-nums">
                          <Coins size={15} className="text-amber-300" />
                          {activePrice.toLocaleString('pt-BR')} Ouro
                        </span>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      {activeOwned ? (
                        <>
                          {activeClassUnlocked && onOpenWardrobe && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenWardrobe(activeSkin.className, activeSkin.id);
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-xs font-bold text-[#E2E6F0] transition-colors cursor-pointer"
                            >
                              <Shirt size={14} /> Guarda-Roupa 3D
                            </button>
                          )}

                          {activeEquipped ? (
                            <button
                              type="button"
                              disabled
                              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-black text-emerald-200 cursor-default"
                            >
                              <Check size={15} /> Skin Equipada
                            </button>
                          ) : activeClassUnlocked ? (
                            <button
                              type="button"
                              onClick={() => handleEquipSkin(activeSkin)}
                              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 hover:brightness-110 text-[#0D1018] text-xs font-black uppercase tracking-wider shadow-lg shadow-amber-500/30 transition-all cursor-pointer"
                            >
                              <Sparkles size={15} /> Equipar Agora
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-xs font-bold text-emerald-200">
                              <Check size={14} /> Na Coleção
                            </span>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAffordActive}
                          onClick={() => handleBuySkin(activeSkin)}
                          className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-black uppercase tracking-[0.08em] transition-all duration-200 ${
                            canAffordActive
                              ? activeIsRainbow
                                ? 'bg-gradient-to-r from-rose-500 via-fuchsia-500 via-amber-400 to-cyan-400 hover:brightness-110 text-[#0B0E18] shadow-[0_10px_28px_-4px_rgba(232,121,249,0.5)] hover:-translate-y-0.5 cursor-pointer'
                                : 'bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 hover:brightness-110 text-[#0D1018] shadow-[0_10px_28px_-4px_rgba(245,158,11,0.5)] hover:-translate-y-0.5 cursor-pointer'
                              : 'bg-white/[0.05] border border-white/[0.10] text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {activeIsRainbow ? <Sparkles size={16} /> : <Coins size={16} />}
                          <span>
                            {canAffordActive
                              ? 'Comprar Skin'
                              : activeIsRainbow
                                ? 'Moedas Arco-Íris Insuficientes'
                                : 'Ouro Insuficiente'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

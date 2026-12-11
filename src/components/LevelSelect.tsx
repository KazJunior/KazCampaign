import React, { useState, useRef } from 'react';
import { LEVELS, getLevelById } from '../data/levels';
import type { PlayerProgress } from '../types/game';
import type { AuthUser } from '../utils/api';
import { getPetById } from '../data/pets';
import { CLASS_DEFINITIONS } from '../data/units';
import { getClassSkins, isSkinUnlocked } from '../data/classQuests';
import { getDailySkinShopSelection } from '../data/skinShop';
import { GAME_CHANGELOG } from '../data/changelog';
import {
  getTodayDateString,
  getFormattedDailyDate,
  useMidnightCountdown,
} from '../utils/dailyDungeon';
import { HubSidebar } from './hub/HubSidebar';
import { HubHeader } from './hub/HubHeader';
import { HeroExpeditionCard } from './hub/HeroExpeditionCard';
import { DailyChallengeWidget } from './hub/DailyChallengeWidget';
import { CampaignMapSection } from './hub/CampaignMapSection';

interface LevelSelectProps {
  progress: PlayerProgress;
  authUser?: AuthUser | null;
  onStartAdventure: () => void;
  onContinueAdventure: () => void;
  onAbandonAdventure: () => void;
  onChangeParty: () => void;
  onResetProgress: () => void;
  onOpenBestiary: () => void;
  onOpenHistory: () => void;
  onOpenEquipment?: () => void;
  onOpenItemBestiary?: () => void;
  onOpenItemCatalog?: () => void;
  onOpenBaseUpgrades?: () => void;
  onOpenChangelog?: () => void;
  onOpenPets?: () => void;
  onOpenCoupons?: () => void;
  onOpenTrainingMode?: () => void;
  onOpenClassMissions?: () => void;
  onOpenWardrobe?: () => void;
  onOpenSkinShop?: () => void;
  onOpenDailyDungeon?: () => void;
  onOpenClassUnlockQuests?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenSettings?: () => void;
  onLogout?: () => void;
}

export const LevelSelect: React.FC<LevelSelectProps> = ({
  progress,
  authUser,
  onStartAdventure,
  onContinueAdventure,
  onAbandonAdventure,
  onChangeParty,
  onResetProgress,
  onOpenBestiary,
  onOpenHistory,
  onOpenEquipment,
  onOpenItemBestiary,
  onOpenItemCatalog,
  onOpenBaseUpgrades,
  onOpenChangelog,
  onOpenPets,
  onOpenCoupons,
  onOpenTrainingMode,
  onOpenClassMissions,
  onOpenWardrobe,
  onOpenSkinShop,
  onOpenDailyDungeon,
  onOpenClassUnlockQuests,
  onOpenLeaderboard,
  onOpenSettings,
  onLogout,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const topAnchorRef = useRef<HTMLDivElement>(null);

  const openCatalogHandler = onOpenItemCatalog || onOpenItemBestiary;
  const activeAdv = progress.activeAdventure;
  const currentStageNum = activeAdv ? activeAdv.currentLevelId : 1;
  const equippedPet = getPetById(progress.equippedPetId);

  const latestChangelog = GAME_CHANGELOG[0];
  const latestVersion = latestChangelog?.version || 'v1.7';

  const dailyCountdown = useMidnightCountdown();
  const todayDateKey = getTodayDateString();
  const isDailyCompletedToday = progress.dailyDungeon?.lastCompletedDate === todayDateKey;
  const formattedDailyDate = getFormattedDailyDate(todayDateKey);

  const adventureInventoryCount = activeAdv?.inventory?.length || 0;
  const discoveredItemsCount = progress.discoveredItemIds?.length || 0;
  const discoveredMonstersCount = progress.discoveredMonsterIds?.length || 0;
  const adventureHistoryCount = progress.adventureHistory?.length || 0;
  const eggCount = progress.eggs?.length || 0;

  const unlockedClassesList =
    progress.unlockedClasses && progress.unlockedClasses.length > 0
      ? progress.unlockedClasses
      : ['guerreiro', 'arqueiro', 'mago', 'curandeiro'];
  let unlockedSkinsCount = 0;
  let totalUnlockedClassSkinsCount = 0;
  for (const cKey of unlockedClassesList) {
    if (!CLASS_DEFINITIONS[cKey]) continue;
    const cSkins = getClassSkins(cKey);
    totalUnlockedClassSkinsCount += cSkins.length;
    for (const sk of cSkins) {
      if (isSkinUnlocked(sk.id, progress.unlockedClassSkins)) {
        unlockedSkinsCount++;
      }
    }
  }

  const dailyShopSelection = getDailySkinShopSelection(todayDateKey);
  const dailyShopAll = [...dailyShopSelection.goldOffers, ...dailyShopSelection.rainbowOffers];
  const dailyShopAvailableCount = dailyShopAll.filter(
    (s) => !isSkinUnlocked(s.id, progress.unlockedClassSkins)
  ).length;

  const currentLevelInfo = getLevelById(currentStageNum) || LEVELS[0];

  const handleSelectExpedition = () => {
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen w-full bg-[#0A0D14] text-[#F3F4F8] flex select-none font-sans overflow-x-clip">
      {/* Persistent Desktop Sidebar + Collapsible Mobile Drawer */}
      <HubSidebar
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        activeStageNum={currentStageNum}
        hasActiveAdventure={Boolean(activeAdv)}
        isDailyCompletedToday={isDailyCompletedToday}
        adventureInventoryCount={adventureInventoryCount}
        eggCount={eggCount}
        discoveredMonstersCount={discoveredMonstersCount}
        discoveredItemsCount={discoveredItemsCount}
        adventureHistoryCount={adventureHistoryCount}
        unlockedSkinsCount={unlockedSkinsCount}
        totalUnlockedClassSkinsCount={totalUnlockedClassSkinsCount}
        dailyShopAvailableCount={dailyShopAvailableCount}
        equippedPet={equippedPet}
        onSelectExpedition={handleSelectExpedition}
        onOpenDailyDungeon={onOpenDailyDungeon}
        onOpenTrainingMode={onOpenTrainingMode}
        onOpenBaseUpgrades={onOpenBaseUpgrades}
        onOpenEquipment={onOpenEquipment}
        onOpenPets={onOpenPets}
        onOpenWardrobe={onOpenWardrobe}
        onOpenSkinShop={onOpenSkinShop}
        onOpenClassMissions={onOpenClassMissions}
        onOpenClassUnlockQuests={onOpenClassUnlockQuests}
        onOpenLeaderboard={onOpenLeaderboard}
        onOpenCoupons={onOpenCoupons}
        onOpenBestiary={onOpenBestiary}
        onOpenItemCatalog={openCatalogHandler}
        onOpenHistory={onOpenHistory}
      />

      {/* Main Command Hub Workspace */}
      <div
        ref={topAnchorRef}
        className="flex-1 min-w-0 flex flex-col relative bg-[radial-gradient(ellipse_80%_45%_at_25%_0%,rgba(245,158,11,0.14),transparent_62%),radial-gradient(ellipse_65%_40%_at_88%_6%,rgba(139,92,246,0.14),transparent_60%),radial-gradient(ellipse_55%_40%_at_12%_55%,rgba(16,185,129,0.08),transparent_65%),radial-gradient(ellipse_60%_35%_at_80%_85%,rgba(56,189,248,0.08),transparent_65%)]"
      >
        <HubHeader
          gold={progress.gold}
          rainbowCoins={Number(progress.rainbowCoins) || 0}
          latestVersion={latestVersion}
          authUser={authUser}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSkinShop={onOpenSkinShop}
          onOpenChangelog={onOpenChangelog}
          onOpenSettings={onOpenSettings}
          onResetProgress={onResetProgress}
          onLogout={onLogout}
        />

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-6">
          {/* Hero Section: 2 Columns Desktop (~65% / 35%), Stacked Mobile */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            <div className="xl:col-span-8 flex flex-col [&>section]:flex-1">
              <HeroExpeditionCard
                progress={progress}
                currentStageNum={currentStageNum}
                currentLevelInfo={currentLevelInfo}
                onStartAdventure={onStartAdventure}
                onContinueAdventure={onContinueAdventure}
                onAbandonAdventure={onAbandonAdventure}
                onChangeParty={onChangeParty}
              />
            </div>

            <div className="xl:col-span-4">
              <DailyChallengeWidget
                formattedDate={formattedDailyDate}
                countdownFormatted={dailyCountdown.formatted}
                isDailyCompletedToday={isDailyCompletedToday}
                onOpenDailyDungeon={onOpenDailyDungeon}
                latestChangelog={latestChangelog}
                latestVersion={latestVersion}
                onOpenChangelog={onOpenChangelog}
              />
            </div>
          </div>

          {/* Lower Full-Width Section: 50-Stage Campaign Map */}
          <CampaignMapSection
            activeAdventure={activeAdv}
            currentStageNum={currentStageNum}
          />
        </main>
      </div>
    </div>
  );
};

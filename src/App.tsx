import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type {
  ActiveAdventure,
  ActiveBattleState,
  AdventureRecord,
  BattlePhase,
  DamagePreview,
  EquipmentSlots,
  FloatingNumber,
  ItemCategory,
  ItemDefinition,
  LevelConfig,
  PlayerProgress,
  Point,
  SelectedAction,
  Skill,
  StatType,
  StatusEffect,
  TileData,
  Unit,
  UnitProgression,
} from './types/game';
import { isDebuffStatus } from './types/game';
import { evaluateOmnimagoReaction } from './utils/elementalReactions';
import { isArtificeTowerUpgradeSkill, isArtificeConstruct, applyArtificeTowerUpgrade } from './utils/artificeUpgrades';
import {
  isPowderBarrelUnit,
  createPowderBarrelUnit,
  enforceBarrelLimit,
  previewBarrelChain,
  getBarrelVariantMeta,
  buildBarrelExplosionVfxSkill,
  DEFAULT_BARREL_CHAIN_RANGE,
  BARREL_CHAIN_ESCALATION_PERCENT,
  MAX_BARREL_CHAIN_ESCALATION_PERCENT,
  BARREL_OVERLAP_DAMAGE_MULTIPLIER,
} from './utils/powderBarrels';
import {
  isCavalryKnight,
  getCavalryMomentumPercent,
  getTrampleLineCandidates,
  getTramplePathTiles,
  findNearestSafeAdjacentTile,
  MAX_CAVALRY_MOMENTUM_TILES,
} from './utils/cavalry';
import {
  isShinobiRuptura,
  getShinobiGlitchState,
  getShinobiSkillGlitchGain,
  addShinobiGlitch,
  SHINOBI_MOVE_GLITCH_PER_TILE,
} from './utils/shinobiGlitch';
import {
  MALAKOR_ERAS,
  MALAKOR_ORB_EXPLOSION_DAMAGE,
  MALAKOR_MAX_ACTIVE_ORBS,
  isMalakorBoss,
  isMalakorEraOrb,
  getMalakorEraForOrbType,
  getMalakorCurrentEra,
  findMalakorOrbSpawnTiles,
  computeOrbMoveTowardMalakor,
  computeSupernovaLineOfSight,
  computeResonanceLaserTiles,
  computeChaosCheckerboardTiles,
} from './utils/malakorEras';
import { LEVELS, getLevelById, createTrainingLevel, isTileInClockHands } from './data/levels';
import { DEFAULT_CLASS_LINEAGES } from './data/lineages';
import { createPlayerUnit, CLASS_DEFINITIONS, CLASS_UNLOCK_CONDITIONS, INITIAL_CLASSES, getMaxCompletedLevel, normalizeClassId, sanitizeAdventurePartyClasses, sanitizeUnlockedClasses, sanitizePartyClasses, isMeleeClassForSecretUnlock, isMageClassForSecretUnlock, checkChallengeClassUnlocks } from './data/units';
import { SKILLS, getEvolvedSkill, MAX_SKILL_LEVEL, CLASS_LEARNABLE_SKILL_IDS, CLASS_MISSION_REWARD_SKILLS } from './data/skills';
import { checkLineageUnlockQuests, INITIAL_UNLOCKED_LINEAGES } from './data/lineageQuests';
import { LineageUnlockCelebrationModal } from './components/LineageUnlockCelebrationModal';
import { ClassUnlockQuestsModal } from './components/ClassUnlockQuestsModal';
import { createMonsterUnit } from './data/monsters';
import { getItemById, rollStageItemDrops, getRandomItemByRarity } from './data/items';
import {
  getClassCumulativeBonus,
  getGeneralBonusHp,
  getGeneralGoldMultiplier,
  getGeneralDropBonus,
  CLASS_UPGRADE_COSTS,
  MAX_CLASS_UPGRADE_LEVEL,
  MAX_ITEM_ENHANCEMENT_LEVEL,
  GENERAL_UPGRADES,
  getItemUpgradeCost,
} from './data/baseUpgrades';
import {
  DEFAULT_PROGRESS,
  createInitialUnitsState,
  loadAudioSettings,
  loadPlayerProgress,
  hasLocalSavedProgress,
  resetPlayerProgress,
  saveAudioSettings,
  savePlayerProgress,
  saveLiveBattleState,
  loadLiveBattleState,
  clearLiveBattleState,
  mergeMissionAndLineageFields,
  hasPendingCloudSave,
} from './utils/storage';
import { soundManager } from './utils/audio';
import { getAttackableTiles, getAoETiles, getReachableTiles, getPathTo } from './utils/pathfinding';
import {
  getDamagePreview,
  rollActualDamage,
  isTargetIsolated,
  getAlchemistMixtureSummary,
  consumeAlchemistMixturesAttack,
  ALCHEMIST_MIXTURE_DEFAULT_ATTACKS,
} from './utils/damage';
import { decideMonsterAction } from './ai/monsterAI';
import { BoardRenderer3D } from './game/BoardRenderer3D';
import type { BoardRenderer3DHandle } from './game/BoardRenderer3D';
import { TopBar } from './components/TopBar';
import { SidePanel } from './components/SidePanel';
import { SkillsPanel } from './components/SkillsPanel';
import { MobileBattleHUD } from './components/MobileBattleHUD';
import { ActionPreviewModal } from './components/ActionPreviewModal';
import { DeploymentBanner } from './components/DeploymentBanner';
import { ObjectivesModal } from './components/ObjectivesModal';
import { SettingsModal } from './components/SettingsModal';
import { TutorialModal } from './components/TutorialModal';
import { VictoryDefeatModal, type LevelSummary } from './components/VictoryDefeatModal';
import { LevelSelect } from './components/LevelSelect';
import { PartySelectionModal } from './components/PartySelectionModal';
import { SkillChoiceModal } from './components/SkillChoiceModal';
import { StatChoiceModal } from './components/StatChoiceModal';
import { ClassUnlockModal } from './components/ClassUnlockModal';
import { BossIntroBanner } from './components/BossIntroBanner';
import { SecretRiddleModal } from './components/SecretRiddleModal';
import { AuthScreen } from './components/AuthScreen';
import { LeaderboardModal } from './components/LeaderboardModal';
import { BestiaryModal } from './components/BestiaryModal';
import { AdventureHistoryModal } from './components/AdventureHistoryModal';
import { ItemLootModal } from './components/ItemLootModal';
import { EquipmentModal } from './components/EquipmentModal';
import { ItemBestiaryModal } from './components/ItemBestiaryModal';
import { BaseUpgradeModal } from './components/BaseUpgradeModal';
import { ChangelogModal } from './components/ChangelogModal';
import { PetModal } from './components/PetModal';
import { CouponModal } from './components/CouponModal';
import { ClassMissionsModal } from './components/ClassMissionsModal';
import { Wardrobe3DModal } from './components/Wardrobe3DModal';
import { SkinShopModal } from './components/SkinShopModal';
import { getEquippedSkin, incrementClassStat, incrementPartyStats } from './data/classQuests';
import { TrainingModeModal, type TrainingModeConfig } from './components/TrainingModeModal';
import { DailyDungeonModal } from './components/DailyDungeonModal';
import { DailyItemDraftModal } from './components/DailyItemDraftModal';
import { generateDailyDungeonConfig, getTodayDateString } from './utils/dailyDungeon';
import { TrainingBattleHUD } from './components/TrainingBattleHUD';
import { TrainingSkillPickerModal } from './components/TrainingSkillPickerModal';
import { getPetById, calculatePetPassives, createNewEgg, MAX_EGGS_LIMIT } from './data/pets';
import type { PetActiveSkill, PetEgg } from './types/game';
import { fetchCurrentUser, fetchCloudProgress, logout, saveCloudProgress, submitScore } from './utils/api';
import type { AuthUser } from './utils/api';
import { Loader2 } from 'lucide-react';

function getGlobalHeroBonus(prog: PlayerProgress) {
  const equippedPet = getPetById(prog.equippedPetId);
  const petPassives = calculatePetPassives(equippedPet);
  return {
    hp: getGeneralBonusHp(prog.generalUpgrades?.globalHp || 0) + petPassives.stats.hp,
    atk: petPassives.stats.atk,
    mag: petPassives.stats.mag,
    def: petPassives.stats.def,
    res: petPassives.stats.res,
    mov: petPassives.stats.mov,
    range: petPassives.stats.range,
  };
}

function findNearestFreeWalkableTile(
  gridData: TileData[][],
  allUnits: Unit[],
  selfId: string,
  targetX: number,
  targetY: number,
): Point {
  const gH = gridData.length || 8;
  const gW = gridData[0]?.length || 10;
  const occupied = new Set(
    allUnits.filter((u) => !u.isDead && u.id !== selfId).map((u) => `${u.x},${u.y}`)
  );
  if (gridData[targetY]?.[targetX]?.isWalkable && !occupied.has(`${targetX},${targetY}`)) {
    return { x: targetX, y: targetY };
  }
  for (let r = 1; r <= 4; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = targetX + dx;
        const ny = targetY + dy;
        if (nx >= 0 && nx < gW && ny >= 0 && ny < gH && gridData[ny]?.[nx]?.isWalkable && !occupied.has(`${nx},${ny}`)) {
          return { x: nx, y: ny };
        }
      }
    }
  }
  return { x: targetX, y: targetY };
}

function consolidateDiscoveredItems(
  existingDiscovered: string[] = [],
  activeAdventure?: ActiveAdventure | null,
  additionalItemIds: string[] = []
): string[] {
  const set = new Set<string>(existingDiscovered);
  additionalItemIds.forEach((id) => id && set.add(id));

  if (activeAdventure?.inventory && Array.isArray(activeAdventure.inventory)) {
    activeAdventure.inventory.forEach((id) => id && set.add(id));
  }

  if (activeAdventure?.equipment && typeof activeAdventure.equipment === 'object') {
    Object.values(activeAdventure.equipment).forEach((heroEquip) => {
      if (heroEquip && typeof heroEquip === 'object') {
        Object.values(heroEquip).forEach((id) => {
          if (typeof id === 'string' && id) set.add(id);
        });
      }
    });
  }

  return Array.from(set);
}

export function App() {
  const boardRef = useRef<BoardRenderer3DHandle>(null);
  const resumeBattleRef = useRef<((savedBattle: ActiveBattleState) => void) | null>(null);

  const [currentView, setCurrentView] = useState<'level_select' | 'party_select' | 'battle'>(() => {
    const loadedProg = loadPlayerProgress();
    const liveBattle = loadLiveBattleState();
    if (liveBattle && loadedProg.activeAdventure) {
      return 'battle';
    }
    return 'level_select';
  });
  const [progress, setProgress] = useState<PlayerProgress>(loadPlayerProgress());
  const [audioSettings, setAudioSettings] = useState(loadAudioSettings());

  // Autenticação e ranking
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showBestiary, setShowBestiary] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showEquipment, setShowEquipment] = useState(false);
  const [showItemBestiary, setShowItemBestiary] = useState(false);
  const [showBaseUpgrades, setShowBaseUpgrades] = useState(false);
  const [showChangelog, setShowChangelog] = useState(false);
  const [showPetsModal, setShowPetsModal] = useState(false);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [showTrainingModal, setShowTrainingModal] = useState(false);
  const [showDailyDungeonModal, setShowDailyDungeonModal] = useState(false);
  const [isDailyMode, setIsDailyMode] = useState(false);
  const [dailyDungeonConfig, setDailyDungeonConfig] = useState<any | null>(null);
  const [showDailyItemDraft, setShowDailyItemDraft] = useState(false);
  const [dailyInventory, setDailyInventory] = useState<string[]>([]);
  const [dailyEquipment, setDailyEquipment] = useState<Record<string, EquipmentSlots>>({});
  const [showClassMissionsModal, setShowClassMissionsModal] = useState(false);
  const [classMissionsInitialClass, setClassMissionsInitialClass] = useState<string | undefined>(undefined);
  const [wardrobeModalState, setWardrobeModalState] = useState<{ classKey?: string; skinId?: string } | null>(null);
  const [showSkinShopModal, setShowSkinShopModal] = useState(false);
  const [showClassUnlockQuestsModal, setShowClassUnlockQuestsModal] = useState(false);

  const handleOpenWardrobe = (classKey?: string, skinId?: string) => {
    setShowClassMissionsModal(false);
    setShowSkinShopModal(false);
    setWardrobeModalState({ classKey, skinId });
  };

  const handleOpenSkinShop = () => {
    setWardrobeModalState(null);
    setShowClassMissionsModal(false);
    setShowSkinShopModal(true);
  };

  const handleOpenClassMissionsForClass = (classKey?: string) => {
    setWardrobeModalState(null);
    setClassMissionsInitialClass(classKey);
    setShowClassMissionsModal(true);
  };
  const [isTrainingMode, setIsTrainingMode] = useState(false);
  const [trainingConfig, setTrainingConfig] = useState<TrainingModeConfig | null>(null);
  const [showLiveTrainingSkillPicker, setShowLiveTrainingSkillPicker] = useState(false);
  const [trainingDamageStats, setTrainingDamageStats] = useState({
    totalDamage: 0,
    highestHit: 0,
    hitCount: 0,
  });
  const [activePetSkill, setActivePetSkill] = useState<PetActiveSkill | null>(null);
  const [usedPetSkillIds, setUsedPetSkillIds] = useState<string[]>([]);
  const [pendingLootItems, setPendingLootItems] = useState<ItemDefinition[] | null>(null);

  const authUserRef = useRef<AuthUser | null>(null);
  authUserRef.current = authUser;

  const progressRef = useRef<PlayerProgress>(progress);
  progressRef.current = progress;

  const syncUserCloudProgress = async (user: AuthUser) => {
    setAuthUser(user);
    try {
      const localP = loadPlayerProgress();
      const cloudP = await fetchCloudProgress();
      if (cloudP) {
        const mergedCompletedLevels = Array.from(
          new Set([
            ...(Array.isArray(localP.completedLevels) ? localP.completedLevels : []),
            ...(Array.isArray(cloudP.completedLevels) ? cloudP.completedLevels : []),
          ])
        ).sort((a, b) => a - b);

        const maxCompleted = getMaxCompletedLevel({
          activeAdventure: cloudP.activeAdventure ?? localP.activeAdventure,
          adventureHistory: cloudP.adventureHistory ?? localP.adventureHistory,
          completedLevels: mergedCompletedLevels,
          leaderboardHighestLevel: cloudP.highestLevel || localP.highScore || progressRef.current.highScore,
        });

        // Merge local unlocked classes and cloud unlocked classes so no valid unlock is lost
        const combinedUnlocked = Array.from(
          new Set([
            ...(localP.unlockedClasses || []),
            ...(cloudP.unlockedClasses || []),
          ])
        ).map(normalizeClassId);
        const safeUnlocked = sanitizeUnlockedClasses(combinedUnlocked, maxCompleted, mergedCompletedLevels);

        // Prefer local selectedPartyClasses if it has 4 valid classes (to prevent stale cloud overwrites)
        const rawPartyChoice =
          Array.isArray(localP.selectedPartyClasses) && localP.selectedPartyClasses.length === 4
            ? localP.selectedPartyClasses
            : (Array.isArray(cloudP.selectedPartyClasses) && cloudP.selectedPartyClasses.length === 4
              ? cloudP.selectedPartyClasses
              : INITIAL_CLASSES);
        const safeParty = sanitizePartyClasses(rawPartyChoice, safeUnlocked);

        const mergeLevelMaps = (
          localMap?: Record<string, number>,
          cloudMap?: Record<string, number>
        ): Record<string, number> => {
          const result: Record<string, number> = {};
          if (cloudMap && typeof cloudMap === 'object') {
            for (const [k, v] of Object.entries(cloudMap)) {
              if (typeof v === 'number') result[k] = v;
            }
          }
          if (localMap && typeof localMap === 'object') {
            for (const [k, v] of Object.entries(localMap)) {
              if (typeof v === 'number') {
                result[k] = Math.max(result[k] || 0, v);
              }
            }
          }
          return result;
        };

        const missionAndLineage = mergeMissionAndLineageFields(cloudP, localP, true);

        // Mescla histórico de aventuras de ambos os dispositivos sem perder registros
        const mergedAdventureHistory: AdventureRecord[] = (() => {
          const map = new Map<string, AdventureRecord>();
          const list: AdventureRecord[] = [
            ...(Array.isArray(cloudP.adventureHistory) ? cloudP.adventureHistory : []),
            ...(Array.isArray(localP.adventureHistory) ? localP.adventureHistory : []),
          ];
          for (const item of list) {
            if (item && item.id) {
              map.set(item.id, item);
            }
          }
          return Array.from(map.values())
            .sort((a, b) => new Date(b.endedAt).getTime() - new Date(a.endedAt).getTime())
            .slice(0, 10);
        })();

        // Resolução inteligente da expedição ativa entre múltiplos dispositivos
        const resolvedActiveAdventure = (() => {
          const localHasSave = hasLocalSavedProgress();
          const rawLocalAdv = localHasSave ? localP.activeAdventure : null;
          const rawCloudAdv =
            cloudP.activeAdventure && typeof cloudP.activeAdventure === 'object' ? cloudP.activeAdventure : null;

          // Verifica se uma aventura já foi concluída (consta no histórico com o mesmo startedAt)
          const isConcluded = (adv: ActiveAdventure | null | undefined): boolean => {
            if (!adv || !adv.startedAt) return false;
            return mergedAdventureHistory.some((rec) => rec.startedAt === adv.startedAt);
          };

          const localAlive = rawLocalAdv && !isConcluded(rawLocalAdv) ? rawLocalAdv : null;
          const cloudAlive = rawCloudAdv && !isConcluded(rawCloudAdv) ? rawCloudAdv : null;

          // Nenhuma aventura viva
          if (!localAlive && !cloudAlive) {
            clearLiveBattleState();
            return null;
          }

          // Apenas a nuvem tem aventura viva (máquina nova ou aventura iniciada em outro dispositivo)
          if (!localAlive && cloudAlive) {
            return {
              ...cloudAlive,
              partyClasses:
                Array.isArray(cloudAlive.partyClasses) && cloudAlive.partyClasses.length === 4
                  ? sanitizeAdventurePartyClasses(cloudAlive.partyClasses)
                  : (safeParty || INITIAL_CLASSES),
              partyLineages: cloudAlive.partyLineages || missionAndLineage.selectedPartyLineages,
              battleState: cloudAlive.battleState || null,
            };
          }

          // Apenas a máquina local tem aventura viva (jogou offline ou iniciou nesta máquina)
          if (localAlive && !cloudAlive) {
            const localBState = loadLiveBattleState();
            return {
              ...localAlive,
              partyClasses:
                Array.isArray(localAlive.partyClasses) && localAlive.partyClasses.length === 4
                  ? sanitizeAdventurePartyClasses(localAlive.partyClasses)
                  : (safeParty || INITIAL_CLASSES),
              partyLineages: localAlive.partyLineages || missionAndLineage.selectedPartyLineages,
              battleState: localAlive.battleState || localBState || null,
            };
          }

          // Ambas as aventuras estão vivas:
          // Se uma avançou mais nas fases do que a outra (ex: Fase 15 nesta máquina vs Fase 1 iniciada por engano na outra máquina),
          // preserva a que tem maior progresso de fase!
          const cloudLvl = Number(cloudAlive!.currentLevelId) || 1;
          const localLvl = Number(localAlive!.currentLevelId) || 1;
          if (cloudLvl !== localLvl) {
            const chosen = cloudLvl > localLvl ? cloudAlive! : localAlive!;
            const isCloudChosen = chosen === cloudAlive;
            const bState = isCloudChosen ? chosen.battleState : (chosen.battleState || loadLiveBattleState());
            return {
              ...chosen,
              partyClasses:
                Array.isArray(chosen.partyClasses) && chosen.partyClasses.length === 4
                  ? sanitizeAdventurePartyClasses(chosen.partyClasses)
                  : (safeParty || INITIAL_CLASSES),
              partyLineages: chosen.partyLineages || missionAndLineage.selectedPartyLineages,
              battleState: bState || null,
            };
          }

          // Ambas na mesma fase: compara timestamp de atualização ou início
          const cloudTime = cloudAlive!.updatedAt
            ? new Date(cloudAlive!.updatedAt).getTime()
            : new Date(cloudAlive!.startedAt || 0).getTime();
          const localTime = localAlive!.updatedAt
            ? new Date(localAlive!.updatedAt).getTime()
            : new Date(localAlive!.startedAt || 0).getTime();
          const chosen = cloudTime >= localTime ? cloudAlive! : localAlive!;
          const isCloudChosen = chosen === cloudAlive;
          const bState = isCloudChosen ? chosen.battleState : (chosen.battleState || loadLiveBattleState());

          return {
            ...chosen,
            partyClasses:
              Array.isArray(chosen.partyClasses) && chosen.partyClasses.length === 4
                ? sanitizeAdventurePartyClasses(chosen.partyClasses)
                : (safeParty || INITIAL_CLASSES),
            partyLineages: chosen.partyLineages || missionAndLineage.selectedPartyLineages,
            battleState: bState || null,
          };
        })();

        const merged: PlayerProgress = {
          ...DEFAULT_PROGRESS,
          gold: Math.max(typeof cloudP.gold === 'number' ? cloudP.gold : 0, Number(localP.gold) || 0),
          rainbowCoins: Math.max(
            typeof cloudP.rainbowCoins === 'number' ? cloudP.rainbowCoins : 0,
            Number(localP.rainbowCoins) || 0
          ),
          unlockedLevel: Math.max(
            1,
            Number(cloudP.unlockedLevel) || 1,
            Number(localP.unlockedLevel) || 1,
            maxCompleted + 1
          ),
          completedLevels: mergedCompletedLevels,
          unlockedClasses: safeUnlocked,
          selectedPartyClasses: safeParty,
          selectedPartyLineages: missionAndLineage.selectedPartyLineages,
          unitsState: cloudP.unitsState || localP.unitsState || createInitialUnitsState(),
          discoveredMonsterIds: Array.from(
            new Set([
              'goblin',
              ...(Array.isArray(cloudP.discoveredMonsterIds) ? cloudP.discoveredMonsterIds : []),
              ...(Array.isArray(localP.discoveredMonsterIds) ? localP.discoveredMonsterIds : []),
            ])
          ),
          discoveredItemIds: consolidateDiscoveredItems(
            Array.isArray(cloudP.discoveredItemIds) ? cloudP.discoveredItemIds : [],
            resolvedActiveAdventure ?? cloudP.activeAdventure ?? localP.activeAdventure,
            localP.discoveredItemIds || []
          ),
          activeAdventure: resolvedActiveAdventure,
          adventureHistory: mergedAdventureHistory,
          combatSpeed: cloudP.combatSpeed || localP.combatSpeed || 'normal',
          classUpgrades: mergeLevelMaps(localP.classUpgrades, cloudP.classUpgrades),
          generalUpgrades: mergeLevelMaps(localP.generalUpgrades, cloudP.generalUpgrades),
          itemUpgrades: mergeLevelMaps(localP.itemUpgrades, cloudP.itemUpgrades),
          unlockedPetIds: Array.from(new Set([
            ...(Array.isArray(cloudP.unlockedPetIds) ? cloudP.unlockedPetIds : []),
            ...(Array.isArray(localP.unlockedPetIds) ? localP.unlockedPetIds : []),
          ])),
          equippedPetId: (typeof cloudP.equippedPetId === 'string' && cloudP.equippedPetId)
            ? cloudP.equippedPetId
            : (localP.equippedPetId || null),
          eggs: (Array.isArray(cloudP.eggs) && cloudP.eggs.length > 0)
            ? cloudP.eggs
            : (Array.isArray(localP.eggs) ? localP.eggs : []),
          classMissionsProgress: missionAndLineage.classMissionsProgress,
          unlockedClassSkins: missionAndLineage.unlockedClassSkins,
          equippedClassSkins: missionAndLineage.equippedClassSkins,
          unlockedClassSkillIds: missionAndLineage.unlockedClassSkillIds,
          dailyDungeon: missionAndLineage.dailyDungeon,
          monsterKills: missionAndLineage.monsterKills,
          unlockedLineages: missionAndLineage.unlockedLineages,
          lineageQuestStats: missionAndLineage.lineageQuestStats,
        };

        const incomingBattle = merged.activeAdventure?.battleState;
        if (
          incomingBattle &&
          merged.activeAdventure &&
          incomingBattle.levelId === merged.activeAdventure.currentLevelId &&
          incomingBattle.levelId < 9000 &&
          Array.isArray(incomingBattle.units) &&
          incomingBattle.units.length > 0
        ) {
          saveLiveBattleState(incomingBattle);
          setTimeout(() => {
            resumeBattleRef.current?.(incomingBattle);
          }, 0);
        } else if (merged.activeAdventure) {
          // Se o combate não possui estado de batalha válido para a fase atual,
          // reseta apenas as flags de combate em andamento, mantendo intacta a aventura salva na fase
          merged.activeAdventure.combatActive = false;
          merged.activeAdventure.battleState = null;
          clearLiveBattleState();
        } else {
          clearLiveBattleState();
        }


        progressRef.current = merged;
        setProgress(merged);
        savePlayerProgress(merged);
      } else {
        // Nova conta ou modo offline: preserva progresso local existente se houver
        const existingLocal = loadPlayerProgress();
        if (existingLocal && Array.isArray(existingLocal.unlockedClasses) && existingLocal.unlockedClasses.length > 0) {
          progressRef.current = existingLocal;
          setProgress(existingLocal);
          if (user.id !== 0) {
            await saveCloudProgress(existingLocal, true);
          }
        } else {
          const freshProgress: PlayerProgress = {
            ...DEFAULT_PROGRESS,
            unlockedClasses: [...INITIAL_CLASSES],
            selectedPartyClasses: [...INITIAL_CLASSES],
            unitsState: createInitialUnitsState(),
          };
          progressRef.current = freshProgress;
          setProgress(freshProgress);
          savePlayerProgress(freshProgress);
          if (user.id !== 0) {
            await saveCloudProgress(freshProgress, true);
          }
        }
      }
    } catch (err) {
      console.warn('Erro ao sincronizar progresso em nuvem:', err);
    }
  };

  useEffect(() => {
    fetchCurrentUser().then(async (user) => {
      if (user) {
        await syncUserCloudProgress(user);
      } else {
        const offlineSession = localStorage.getItem('kazcampaign_offline_mode');
        if (offlineSession === 'true') {
          await syncUserCloudProgress({ id: 0, username: 'Convidado' });
        } else {
          // Modo local sem login: se o combate estava ativo mas o estado da batalha se perdeu
          const localP = loadPlayerProgress();
          const liveB = loadLiveBattleState();
          if (localP.activeAdventure && (!liveB || liveB.levelId !== localP.activeAdventure.currentLevelId)) {
            localP.activeAdventure.combatActive = false;
            localP.activeAdventure.battleState = null;
            savePlayerProgress(localP);
          }
        }
      }
      setAuthChecked(true);
    });
  }, []);

  // Sincronização em tempo real de ouro e missões/linhagens vindo da nuvem
  useEffect(() => {
    const handleGoldSync = (e: Event) => {
      const custom = e as CustomEvent<{ gold: number }>;
      if (custom.detail && typeof custom.detail.gold === 'number' && Number.isFinite(custom.detail.gold)) {
        setProgress((prev) => {
          if (custom.detail.gold > (Number(prev.gold) || 0)) {
            const next = { ...prev, gold: custom.detail.gold };
            progressRef.current = next;
            return next;
          }
          return prev;
        });
      }
    };

    const handleClassesSync = (e: Event) => {
      const custom = e as CustomEvent<{ unlockedClasses: string[] }>;
      if (custom.detail && Array.isArray(custom.detail.unlockedClasses)) {
        setProgress((prev) => {
          const prevList = (prev.unlockedClasses || []).map(normalizeClassId);
          const merged = Array.from(new Set([...prevList, ...custom.detail.unlockedClasses.map(normalizeClassId)]));
          if (merged.length !== prevList.length) {
            const next = { ...prev, unlockedClasses: merged };
            progressRef.current = next;
            return next;
          }
          return prev;
        });
      }
    };

    const handleWindowFocus = async () => {
      if (!authUser || authUser.id === 0) return;
      if (hasPendingCloudSave()) return;
      try {
        const cloudP = await fetchCloudProgress();
        if (cloudP && !hasPendingCloudSave()) {
          const prevSnapshot = progressRef.current;
          const missionAndLineage = mergeMissionAndLineageFields(prevSnapshot, cloudP, true);
          const nextGold =
            typeof cloudP.gold === 'number'
              ? Math.max(cloudP.gold, Number(prevSnapshot.gold) || 0)
              : prevSnapshot.gold;
          const cloudClassesList = (Array.isArray(cloudP.unlockedClasses) ? cloudP.unlockedClasses : []).map(normalizeClassId);
          const cloudClassesSet = new Set(cloudClassesList);
          const prevClassesList = (prevSnapshot.unlockedClasses || []).map(normalizeClassId);
          const mergedClasses = Array.from(new Set([...prevClassesList, ...cloudClassesList]));
          const hasUnsyncedLocalClasses = prevClassesList.some((c) => !cloudClassesSet.has(c));

          const updated: PlayerProgress = {
            ...prevSnapshot,
            gold: nextGold,
            unlockedClasses: mergedClasses,
            ...missionAndLineage,
          };
          progressRef.current = updated;
          setProgress(updated);
          try {
            localStorage.setItem('rpg_tactics_progress_v4', JSON.stringify(updated));
          } catch {
            // ignore
          }
          if (hasUnsyncedLocalClasses) {
            saveCloudProgress(updated, true).catch(() => { });
          }
        }
      } catch {
        // ignore background fetch error
      }
    };

    window.addEventListener('kazcampaign_gold_sync', handleGoldSync);
    window.addEventListener('kazcampaign_classes_sync', handleClassesSync);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('kazcampaign_gold_sync', handleGoldSync);
      window.removeEventListener('kazcampaign_classes_sync', handleClassesSync);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [authUser]);

  const handleLogout = async () => {
    if (authUser && authUser.id !== 0) {
      try {
        await saveCloudProgress(progressRef.current || progress, true);
      } catch (err) {
        console.warn('Erro ao sincronizar progresso em nuvem antes de sair:', err);
      }
    }
    clearLiveBattleState();
    logout();
    localStorage.removeItem('kazcampaign_offline_mode');
    setAuthUser(null);
    const cleanProgress = resetPlayerProgress();
    setProgress(cleanProgress);
    setCurrentView('level_select');
  };

  const [currentLevel, setCurrentLevel] = useState<LevelConfig | null>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure) {
      return getLevelById(liveBattle.levelId) || LEVELS[0];
    }
    return null;
  });
  const [grid, setGrid] = useState<TileData[][]>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure) {
      const lvlConfig = getLevelById(liveBattle.levelId) || LEVELS[0];
      return lvlConfig.grid.map((row, y) =>
        row.map((cell, x) => ({
          x,
          y,
          terrain: cell.terrain,
          obstacle: cell.obstacle,
          isWalkable: cell.obstacle === 'none' || cell.obstacle === 'time_portal',
          blocksVision: cell.obstacle === 'wall' || cell.obstacle === 'ruins',
          isClockHandZone: liveBattle.levelId === 110 ? isTileInClockHands(x, y, liveBattle.turnNumber || 1, row.length, lvlConfig.grid.length) : false,
        }))
      );
    }
    return [];
  });
  const gridRef = useRef<TileData[][]>(grid);
  gridRef.current = grid;
  const [units, setUnits] = useState<Unit[]>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure && Array.isArray(liveBattle.units) && liveBattle.units.length > 0) {
      return liveBattle.units.map((u) => ({
        ...u,
        skills: u.skills.map((s) => {
          const base = SKILLS[s.id];
          const evolved = base ? getEvolvedSkill(base, s.level || 1) : s;
          const isHealing = evolved.damageType === 'healing' || evolved.id === 'cura' || evolved.id.includes('cura') || evolved.statusEffect?.type === 'shield';
          const isTaunt = evolved.statusEffect?.type === 'taunt' || evolved.secondaryStatusEffect?.type === 'taunt' || evolved.casterStatusEffect?.type === 'taunt';
          const isStun = evolved.statusEffect?.type === 'stun' || evolved.secondaryStatusEffect?.type === 'stun' || evolved.casterStatusEffect?.type === 'stun';
          let cd = Math.max(evolved.cooldownMax, s.cooldownMax || 0);
          if (isHealing) cd = Math.max(2, cd);
          if (isTaunt) cd = Math.max(3, cd);
          if (isStun) cd = Math.max(3, cd);
          if (evolved.requiredSkillUses && evolved.requiredSkillUses > 0) {
            return {
              ...evolved,
              currentCooldown: Math.max(0, evolved.requiredSkillUses - (u.skillUsesCount || 0)),
              cooldownMax: evolved.requiredSkillUses,
            };
          }
          return {
            ...evolved,
            currentCooldown: s.currentCooldown ?? 0,
            cooldownMax: cd,
          };
        }),
        statusEffects: (u.statusEffects || []).map((eff) => {
          if (eff.type === 'slow') return { ...eff, value: Math.min(3, eff.value || 1) };
          if (eff.type === 'excess_heal' || eff.type === 'excess_shield') return { ...eff, duration: Math.min(1, eff.duration) };
          if (eff.type === 'taunt') return { ...eff, duration: Math.min(1, eff.duration) };
          return eff;
        }),
      }));
    }
    return [];
  });
  const [turnNumber, setTurnNumber] = useState<number>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure) {
      return liveBattle.turnNumber || 1;
    }
    return 1;
  });
  const turnNumberRef = useRef<number>(turnNumber);
  turnNumberRef.current = turnNumber;
  const handleVictoryRef = useRef<(finalUnitsState: Unit[]) => void>(() => { });
  const [phase, setPhase] = useState<BattlePhase>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure) {
      return liveBattle.phase === 'ai_turn' ? 'player_turn' : liveBattle.phase;
    }
    return 'deployment';
  });

  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [selectedAction, setSelectedAction] = useState<SelectedAction>('none');
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [targetUnitId, setTargetUnitId] = useState<string | null>(null);
  const [hoveredTile, setHoveredTile] = useState<Point | null>(null);
  const [damagePreview, setDamagePreview] = useState<DamagePreview | null>(null);
  const [targetTeleportPoint, setTargetTeleportPoint] = useState<Point | null>(null);
  const [targetAoEPoint, setTargetAoEPoint] = useState<Point | null>(null);

  const [floatingNumbers, setFloatingNumbers] = useState<FloatingNumber[]>([]);
  const [isVoidColorDrainActive, setIsVoidColorDrainActive] = useState(false);
  const [isVoidTextBannerActive, setIsVoidTextBannerActive] = useState(false);
  const voidColorDrainTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voidTextBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isTimeRiftBannerActive, setIsTimeRiftBannerActive] = useState(false);
  const hasPlayerActedInStage1Ref = useRef<boolean>(false);
  const timePortalSpawnedRef = useRef<boolean>(false);
  const timeRiftBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isClockHandBannerActive, setIsClockHandBannerActive] = useState(false);
  const clockHandBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isTimeStopVisualActive, setIsTimeStopVisualActive] = useState(false);
  const [isTimeStopBannerActive, setIsTimeStopBannerActive] = useState(false);
  const timeStopVisualTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timeStopBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPrismaticVisualActive, setIsPrismaticVisualActive] = useState(false);
  const [isPrismaticBannerActive, setIsPrismaticBannerActive] = useState(false);
  const prismaticVisualTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prismaticBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isGlitchRiftBannerActive, setIsGlitchRiftBannerActive] = useState(false);
  const [isGlitchVisualActive, setIsGlitchVisualActive] = useState(false);
  const [isShinobiUltBannerActive, setIsShinobiUltBannerActive] = useState(false);
  const [isBsodBannerActive, setIsBsodBannerActive] = useState(false);
  const [malakorEraBanner, setMalakorEraBanner] = useState<{ title: string; subtitle: string; quote: string; accentColor: string } | null>(null);
  const glitchRiftBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const glitchVisualTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shinobiUltBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bsodBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const malakorEraBannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const kernelPanicTickCountRef = useRef<number>(0);

  const [showObjectives, setShowObjectives] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showSecretRiddle, setShowSecretRiddle] = useState(false);
  const [riddleType, setRiddleType] = useState<'astaroth' | 'omnimago'>('astaroth');
  const [hasPedestalBeenStruck, setHasPedestalBeenStruck] = useState(false);
  const [activatedElementalCrystals, setActivatedElementalCrystals] = useState<string[]>([]);
  const [pendingStatChoices, setPendingStatChoices] = useState<{ unit: Unit; newLevel: number }[]>([]);
  const [pendingSkillChoices, setPendingSkillChoices] = useState<Unit[]>([]);
  const [pendingUnlockClasses, setPendingUnlockClasses] = useState<string[]>([]);
  const [pendingUnlockLineages, setPendingUnlockLineages] = useState<string[]>([]);
  const [activeBossBanner, setActiveBossBanner] = useState<{ name: string; subtitle: string; phase?: number } | null>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure) {
      return liveBattle.activeBossBanner || null;
    }
    return null;
  });

  const [waterTornadoActive, setWaterTornadoActive] = useState<boolean>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure) {
      return !!liveBattle.waterTornadoActive;
    }
    return false;
  });
  const [waterTornadoCenter, setWaterTornadoCenter] = useState<{ x: number; y: number } | null>(() => {
    const liveBattle = loadLiveBattleState();
    const loadedProg = loadPlayerProgress();
    if (liveBattle && loadedProg.activeAdventure) {
      return liveBattle.waterTornadoCenter || null;
    }
    return null;
  });

  const [victorySummary, setVictorySummary] = useState<LevelSummary | null>(null);

  // Flag to block input during animations
  const [isAnimatingAction, setIsAnimatingAction] = useState(false);

  useEffect(() => {
    soundManager.updateSettings(audioSettings);
    saveAudioSettings(audioSettings);
  }, [audioSettings]);

  const selectedUnit = units.find((u) => u.id === selectedUnitId) || null;
  const bossUnit = units.find((u) => (u.isBoss || u.isMiniBoss) && !u.isDead) || units.find((u) => u.isBoss || u.isMiniBoss) || null;

  // Start or resume a specific level within an adventure run
  const startLevel = (levelId: number, customUnitsState?: Record<string, UnitProgression>) => {
    const lvlConfig = getLevelById(levelId) || LEVELS[0];
    setCurrentLevel(lvlConfig);

    // Auto-discover monsters for Bestiary
    const enemyMonsterTypeIds = lvlConfig.enemySpawns.map((s) => s.monsterTypeId);
    const latestStartProg = progressRef.current;
    const prevDiscovered = latestStartProg.discoveredMonsterIds || [];
    const mergedDiscovered = Array.from(new Set([...prevDiscovered, ...enemyMonsterTypeIds]));
    if (mergedDiscovered.length !== prevDiscovered.length) {
      setProgress((prev) => {
        const updatedP = {
          ...prev,
          discoveredMonsterIds: Array.from(new Set([...(prev.discoveredMonsterIds || []), ...enemyMonsterTypeIds])),
        };
        progressRef.current = updatedP;
        savePlayerProgress(updatedP);
        return updatedP;
      });
    }

    const tileGrid: TileData[][] = lvlConfig.grid.map((row, y) =>
      row.map((cell, x) => ({
        x,
        y,
        terrain: cell.terrain,
        obstacle: cell.obstacle,
        isWalkable: cell.obstacle === 'none' || cell.obstacle === 'time_portal',
        blocksVision: cell.obstacle === 'wall' || cell.obstacle === 'ruins',
        isClockHandZone: lvlConfig.id === 110 ? isTileInClockHands(x, y, 1, row.length, lvlConfig.grid.length) : false,
      }))
    );
    setGrid(tileGrid);

    const effectiveUnitsState =
      customUnitsState || progress.activeAdventure?.unitsState || progress.unitsState;

    const activeParty = progress.activeAdventure?.partyClasses || progress.selectedPartyClasses;
    const playerUnits: Unit[] = activeParty.map((cKey, idx) => {
      const uState = effectiveUnitsState[cKey];
      const spawnPt = lvlConfig.deploymentZone[idx] || { x: 3 + idx, y: 6 };
      const equippedItemIds: string[] = [];
      const charEquipment = progress.activeAdventure?.equipment?.[cKey];
      if (charEquipment) {
        Object.values(charEquipment).forEach((itemId) => {
          if (itemId) equippedItemIds.push(itemId);
        });
      }
      const heroLineageId = progress.activeAdventure?.partyLineages?.[cKey] || progress.selectedPartyLineages?.[cKey] || DEFAULT_CLASS_LINEAGES[cKey] || 'humano';
      const createdUnit = createPlayerUnit(
        cKey as any,
        `player_${cKey}`,
        spawnPt.x,
        spawnPt.y,
        uState ? uState.level : 1,
        uState ? uState.xp : 0,
        uState ? uState.bonusHp : 0,
        uState ? uState.bonusAtk : 0,
        uState ? uState.bonusDef : 0,
        uState ? uState.bonusMag || 0 : 0,
        uState ? uState.bonusRes || 0 : 0,
        uState ? uState.learnedSkillIds || [] : [],
        uState ? uState.skillLevels || {} : {},
        equippedItemIds,
        progress.itemUpgrades,
        getClassCumulativeBonus(cKey, progress.classUpgrades?.[cKey] || 0),
        getGlobalHeroBonus(progress),
        getEquippedSkin(cKey, progress.equippedClassSkins),
        heroLineageId
      );

      const equippedPet = getPetById(progress.equippedPetId);
      const petPassives = calculatePetPassives(equippedPet);
      if (petPassives.shieldStart > 0) {
        createdUnit.statusEffects.push({
          type: 'shield',
          duration: 99,
          value: petPassives.shieldStart,
        });
      }

      return createdUnit;
    });

    const enemyUnits: Unit[] = lvlConfig.enemySpawns.map((spawn, idx) =>
      createMonsterUnit(
        spawn.monsterTypeId as any,
        `enemy_${spawn.monsterTypeId}_${idx}`,
        spawn.x,
        spawn.y,
        spawn.levelOffset !== undefined ? spawn.levelOffset : Math.max(0, lvlConfig.id - 1)
      )
    );

    const initialUnits = [...playerUnits, ...enemyUnits];
    setUnits(initialUnits);
    setTurnNumber(1);
    setPhase('deployment');
    setSelectedUnitId(null);
    setSelectedAction('none');
    setActiveSkill(null);
    setActivePetSkill(null);
    setUsedPetSkillIds([]);
    setTargetUnitId(null);
    setDamagePreview(null);
    setFloatingNumbers([]);
    setIsAnimatingAction(false);
    setCurrentView('battle');

    setWaterTornadoActive(false);
    setWaterTornadoCenter(null);
    hasPlayerActedInStage1Ref.current = false;
    timePortalSpawnedRef.current = false;
    setIsTimeRiftBannerActive(false);
    setIsGlitchRiftBannerActive(false);
    setIsGlitchVisualActive(false);
    setIsShinobiUltBannerActive(false);
    setIsBsodBannerActive(false);
    setMalakorEraBanner(null);
    kernelPanicTickCountRef.current = 0;

    if (lvlConfig.id === 110) {
      setIsClockHandBannerActive(true);
      if (clockHandBannerTimerRef.current) clearTimeout(clockHandBannerTimerRef.current);
      clockHandBannerTimerRef.current = setTimeout(() => setIsClockHandBannerActive(false), 7000);
    } else {
      setIsClockHandBannerActive(false);
    }

    const bossFound = enemyUnits.find((u) => u.isBoss || u.isMiniBoss);
    let bannerObj: { name: string; subtitle: string; phase?: number } | null = null;
    if (bossFound) {
      const isSecretTimeStage = lvlConfig.id >= 101 && lvlConfig.id <= 110;
      const isSecretGlitchStage = lvlConfig.id >= 201 && lvlConfig.id <= 210;
      const isAnySecretStage = isSecretTimeStage || isSecretGlitchStage;
      const stageLabel = isSecretTimeStage
        ? `FASE SECRETA ${lvlConfig.id - 100}`
        : isSecretGlitchStage
          ? `SETOR GLITCH ${lvlConfig.id - 200}`
          : `FASE ${lvlConfig.id}`;
      bannerObj = {
        name: bossFound.name,
        subtitle: bossFound.isBoss
          ? `BOSS ${isAnySecretStage ? 'SECRETO ' : 'PODEROSO '}(${stageLabel}) — ${lvlConfig.subtitle}`
          : `MINI BOSS ${isAnySecretStage ? 'SECRETO ' : ''}(${stageLabel}) — ${lvlConfig.subtitle}`,
        phase: 1,
      };
      setActiveBossBanner(bannerObj);
    } else {
      setActiveBossBanner(null);
    }

    const initialBattleState: ActiveBattleState = {
      levelId: lvlConfig.id,
      turnNumber: 1,
      phase: 'deployment',
      units: initialUnits,
      activeBossBanner: bannerObj,
    };
    saveLiveBattleState(initialBattleState, true);

    setProgress((prev) => {
      if (!prev.activeAdventure) return prev;
      const updatedAdventure = {
        ...prev.activeAdventure,
        currentLevelId: lvlConfig.id,
        combatActive: true,
        battleState: initialBattleState,
      };
      const updated = {
        ...prev,
        activeAdventure: updatedAdventure,
      };
      savePlayerProgress(updated);
      return updated;
    });

    soundManager.playSelect();
  };

  // Resume an active battle from where it was left off
  const resumeBattle = (savedBattle: ActiveBattleState) => {
    const lvlConfig = getLevelById(savedBattle.levelId) || LEVELS[0];
    setCurrentLevel(lvlConfig);

    const tileGrid: TileData[][] = lvlConfig.grid.map((row, y) =>
      row.map((cell, x) => ({
        x,
        y,
        terrain: cell.terrain,
        obstacle: cell.obstacle,
        isWalkable: cell.obstacle === 'none' || cell.obstacle === 'time_portal',
        blocksVision: cell.obstacle === 'wall' || cell.obstacle === 'ruins',
        isClockHandZone: savedBattle.levelId === 110 ? isTileInClockHands(x, y, savedBattle.turnNumber || 1, row.length, lvlConfig.grid.length) : false,
      }))
    );
    setGrid(tileGrid);
    setUnits(
      savedBattle.units.map((u) => ({
        ...u,
        skills: u.skills.map((s) => {
          const base = SKILLS[s.id];
          const evolved = base ? getEvolvedSkill(base, s.level || 1) : s;
          const isHealing = evolved.damageType === 'healing' || evolved.id === 'cura' || evolved.id.includes('cura') || evolved.statusEffect?.type === 'shield';
          const isTaunt = evolved.statusEffect?.type === 'taunt' || evolved.secondaryStatusEffect?.type === 'taunt' || evolved.casterStatusEffect?.type === 'taunt';
          const isStun = evolved.statusEffect?.type === 'stun' || evolved.secondaryStatusEffect?.type === 'stun' || evolved.casterStatusEffect?.type === 'stun';
          let cd = Math.max(evolved.cooldownMax, s.cooldownMax || 0);
          if (isHealing) cd = Math.max(2, cd);
          if (isTaunt) cd = Math.max(3, cd);
          if (isStun) cd = Math.max(3, cd);
          if (evolved.requiredSkillUses && evolved.requiredSkillUses > 0) {
            return {
              ...evolved,
              currentCooldown: Math.max(0, evolved.requiredSkillUses - (u.skillUsesCount || 0)),
              cooldownMax: evolved.requiredSkillUses,
            };
          }
          return {
            ...evolved,
            currentCooldown: s.currentCooldown ?? 0,
            cooldownMax: cd,
          };
        }),
        statusEffects: (u.statusEffects || []).map((eff) => {
          if (eff.type === 'slow') return { ...eff, value: Math.min(3, eff.value || 1) };
          if (eff.type === 'excess_heal' || eff.type === 'excess_shield') return { ...eff, duration: Math.min(1, eff.duration) };
          if (eff.type === 'taunt') return { ...eff, duration: Math.min(1, eff.duration) };
          return eff;
        }),
      }))
    );
    setTurnNumber(savedBattle.turnNumber);
    setPhase(savedBattle.phase === 'ai_turn' ? 'player_turn' : savedBattle.phase);
    setActiveBossBanner(savedBattle.activeBossBanner || null);
    setWaterTornadoActive(!!savedBattle.waterTornadoActive);
    setWaterTornadoCenter(savedBattle.waterTornadoCenter || null);

    setSelectedUnitId(null);
    setSelectedAction('none');
    setActiveSkill(null);
    setTargetUnitId(null);
    setDamagePreview(null);
    setFloatingNumbers([]);
    setIsAnimatingAction(false);
    setCurrentView('battle');
    soundManager.playSelect();
  };
  resumeBattleRef.current = resumeBattle;

  // Start a fresh Adventure Run from Level 1
  const handleStartNewAdventure = () => {
    clearLiveBattleState();
    const initialUnits = createInitialUnitsState();
    const preservedDiscoveredItems = consolidateDiscoveredItems(
      progress.discoveredItemIds,
      progress.activeAdventure
    );
    // Starter Item meta-upgrade (Provisões de Expedição)
    const starterLvl = progress.generalUpgrades?.starterItem || 0;
    const initialInventory: string[] = [];
    if (starterLvl > 0) {
      const targetRarity = starterLvl === 1 ? 'common' : starterLvl === 2 ? 'rare' : 'epic';
      const bonusItem = getRandomItemByRarity(targetRarity);
      if (bonusItem) {
        initialInventory.push(bonusItem.id);
        if (!preservedDiscoveredItems.includes(bonusItem.id)) {
          preservedDiscoveredItems.push(bonusItem.id);
        }
      }
    }

    const newActiveAdv: ActiveAdventure = {
      currentLevelId: 1,
      startedAt: new Date().toISOString(),
      unitsState: initialUnits,
      partyClasses: progress.selectedPartyClasses,
      goldEarnedInRun: 0,
      inventory: initialInventory,
      equipment: {},
    };
    const updated: PlayerProgress = {
      ...progress,
      activeAdventure: newActiveAdv,
      unitsState: initialUnits,
      discoveredItemIds: preservedDiscoveredItems,
    };
    setProgress(updated);
    savePlayerProgress(updated);
    startLevel(1, initialUnits);
  };

  // Continue existing active adventure
  const handleContinueAdventure = () => {
    if (!progress.activeAdventure) {
      handleStartNewAdventure();
      return;
    }

    const savedBattle = loadLiveBattleState() || progress.activeAdventure.battleState;

    if (
      savedBattle &&
      savedBattle.levelId === progress.activeAdventure.currentLevelId &&
      savedBattle.levelId < 9000 &&
      Array.isArray(savedBattle.units) &&
      savedBattle.units.length > 0
    ) {
      resumeBattle(savedBattle);
    } else {
      startLevel(progress.activeAdventure.currentLevelId, progress.activeAdventure.unitsState);
    }
  };

  // Forfeit/Abandon current adventure
  const handleAbandonAdventure = () => {
    if (!progress.activeAdventure) return;
    clearLiveBattleState();
    const currentAdv = progress.activeAdventure;
    const record: AdventureRecord = {
      id: `adv_${Date.now()}`,
      startedAt: currentAdv.startedAt,
      endedAt: new Date().toISOString(),
      farthestLevel: currentAdv.currentLevelId,
      farthestLevelName:
        LEVELS.find((l) => l.id === currentAdv.currentLevelId)?.name ||
        `Fase ${currentAdv.currentLevelId}`,
      result: 'defeat',
      partyClasses: currentAdv.partyClasses,
      goldEarned: currentAdv.goldEarnedInRun,
    };
    const updatedHistory = [record, ...(progress.adventureHistory || [])].slice(0, 10);
    const initialUnits = createInitialUnitsState();
    const preservedDiscoveredItems = consolidateDiscoveredItems(
      progress.discoveredItemIds,
      currentAdv
    );
    const updated: PlayerProgress = {
      ...progress,
      activeAdventure: null,
      unitsState: initialUnits,
      adventureHistory: updatedHistory,
      discoveredItemIds: preservedDiscoveredItems,
    };
    setProgress(updated);
    savePlayerProgress(updated);
    if (authUserRef.current) {
      submitScore(currentAdv.currentLevelId, currentAdv.partyClasses).catch((err) =>
        console.error('Falha ao registrar no ranking:', err)
      );
    }
  };

  const handleBuyClass = (className: string, cost: number) => {
    setProgress((prev) => {
      if (prev.gold < cost) return prev;
      const currentUnlocked = prev.unlockedClasses || ['guerreiro', 'arqueiro', 'mago', 'curandeiro'];
      if (currentUnlocked.includes(className)) return prev;

      soundManager.playUpgrade();
      const updatedUnlocked = Array.from(new Set([...currentUnlocked, className]));
      const newGold = prev.gold - cost;
      const updatedProgress: PlayerProgress = {
        ...prev,
        gold: newGold,
        unlockedClasses: updatedUnlocked,
      };
      progressRef.current = updatedProgress;
      savePlayerProgress(updatedProgress);
      setPendingUnlockClasses([className]);
      return updatedProgress;
    });
  };

  const handleUpdateProgressWithSkins = (newProgress: PlayerProgress) => {
    progressRef.current = newProgress;
    setProgress(newProgress);
    savePlayerProgress(newProgress);
    setUnits((prev) =>
      prev.map((u) => {
        if (u.faction !== 'player') return u;
        const skin = getEquippedSkin(u.className, newProgress.equippedClassSkins);
        return {
          ...u,
          color: skin?.color || u.color,
          skinId: skin?.id,
          skinName: skin?.name,
          skinBadge: skin?.badge,
        };
      })
    );
  };

  const handleConfirmParty = (selectedPartyClasses: string[], partyLineages?: Record<string, string>) => {
    if (progressRef.current.activeAdventure) {
      // Bloqueia qualquer alteração de linhagens e classes no meio de uma aventura ativa
      setCurrentView('level_select');
      return;
    }
    setProgress((prev) => {
      const lineages = partyLineages || prev.selectedPartyLineages || {};
      const updatedProgress = {
        ...prev,
        selectedPartyClasses,
        selectedPartyLineages: lineages,
      };
      progressRef.current = updatedProgress;
      savePlayerProgress(updatedProgress);
      return updatedProgress;
    });
    setCurrentView('level_select');
  };

  const handleConfirmDeployment = () => {
    setPhase('player_turn');
    setSelectedUnitId(null);
    soundManager.playTurnStart(true);
    if (currentLevel?.id === 110) {
      setIsClockHandBannerActive(true);
      if (clockHandBannerTimerRef.current) clearTimeout(clockHandBannerTimerRef.current);
      clockHandBannerTimerRef.current = setTimeout(() => setIsClockHandBannerActive(false), 7000);
    }
  };

  const handleStartDailyDungeon = () => {
    setShowDailyDungeonModal(false);
    const config = dailyDungeonConfig || generateDailyDungeonConfig();
    setDailyDungeonConfig(config);
    setDailyInventory([]);
    setDailyEquipment({});
    setShowDailyItemDraft(true);
  };

  const handleConfirmDailyItemDraft = (chosenItemIds: string[]) => {
    setShowDailyItemDraft(false);
    setIsDailyMode(true);
    setIsTrainingMode(false);
    setDailyInventory(chosenItemIds);
    setDailyEquipment({});

    const config = dailyDungeonConfig || generateDailyDungeonConfig();
    setDailyDungeonConfig(config);

    const lvlConfig = config.levelConfig;
    setCurrentLevel(lvlConfig);

    const tileGrid: TileData[][] = lvlConfig.grid.map((row: any, y: number) =>
      row.map((cell: any, x: number) => ({
        x,
        y,
        terrain: cell.terrain,
        obstacle: cell.obstacle,
        isWalkable: cell.obstacle === 'none',
        blocksVision: cell.obstacle === 'wall' || cell.obstacle === 'ruins' || cell.obstacle === 'pillar' || cell.obstacle === 'ice_pillar',
      }))
    );
    setGrid(tileGrid);

    const playerUnits: Unit[] = config.partyClasses.map((className: string, idx: number) => {
      const spawnPt = lvlConfig.deploymentZone[idx] || { x: 2 + idx * 2, y: 6 };
      const skillIds = config.heroSkills[className] || [];

      return createPlayerUnit(
        className as any,
        `daily_player_${className}_${idx}`,
        spawnPt.x,
        spawnPt.y,
        10, // Todos os heróis padronizados no Nível 10 na Fase Diária
        0, // xp
        0, 0, 0, 0, 0, // bonus stats
        skillIds,
        {},
        [], // Equipamentos inicialmente vazios; jogador equipa os 18 itens na implantação
        progress.itemUpgrades,
        getClassCumulativeBonus(className, progress.classUpgrades?.[className] || 0),
        getGlobalHeroBonus(progress),
        getEquippedSkin(className, progress.equippedClassSkins),
        progress.selectedPartyLineages?.[className] || DEFAULT_CLASS_LINEAGES[className] || 'humano'
      );
    });

    const enemyUnits: Unit[] = lvlConfig.enemySpawns.map((spawn: any, idx: number) => {
      const u = createMonsterUnit(
        spawn.monsterTypeId as any,
        `daily_enemy_${spawn.monsterTypeId}_${idx}`,
        spawn.x,
        spawn.y,
        spawn.levelOffset || 9,
        true // isDailyDungeon: padroniza status e habilidades para Nível 10
      );
      if (spawn.isBoss) {
        u.isBoss = true;
      }
      return u;
    });

    const initialUnits = [...playerUnits, ...enemyUnits];
    setUnits(initialUnits);
    setTurnNumber(1);
    setPhase('deployment');
    setSelectedUnitId(null);
    setSelectedAction('none');
    setActiveSkill(null);
    setActivePetSkill(null);
    setUsedPetSkillIds([]);
    setTargetUnitId(null);
    setDamagePreview(null);
    setFloatingNumbers([]);
    setIsAnimatingAction(false);
    setActiveBossBanner(null);
    setVictorySummary(null);
    setWaterTornadoActive(false);
    setWaterTornadoCenter(null);
    setIsTimeStopVisualActive(false);
    setIsTimeStopBannerActive(false);
    setIsVoidColorDrainActive(false);
    setIsVoidTextBannerActive(false);
    setIsPrismaticVisualActive(false);
    setIsPrismaticBannerActive(false);
    setIsClockHandBannerActive(false);
    setCurrentView('battle');
    setShowEquipment(true); // Abre o modal de equipamentos para o jogador distribuir os 18 itens nos heróis
    soundManager.playTurnStart(true);
  };

  const handleExitDailyDungeon = () => {
    soundManager.playSelect();
    setIsDailyMode(false);
    setShowDailyItemDraft(false);
    setDailyInventory([]);
    setDailyEquipment({});
    setCurrentLevel(null);
    setUnits([]);
    setPhase('deployment');
    setCurrentView('level_select');
  };

  const handleStartTraining = (config: TrainingModeConfig) => {
    setShowTrainingModal(false);
    setIsTrainingMode(true);
    setTrainingConfig(config);
    setTrainingDamageStats({ totalDamage: 0, highestHit: 0, hitCount: 0 });

    const lvlConfig = createTrainingLevel(config.dummySetup);
    setCurrentLevel(lvlConfig);

    const tileGrid: TileData[][] = lvlConfig.grid.map((row, y) =>
      row.map((cell, x) => ({
        x,
        y,
        terrain: cell.terrain,
        obstacle: cell.obstacle,
        isWalkable: cell.obstacle === 'none',
        blocksVision: cell.obstacle === 'wall' || cell.obstacle === 'ruins' || cell.obstacle === 'pillar' || cell.obstacle === 'ice_pillar',
      }))
    );
    setGrid(tileGrid);

    // Build player units with chosen class and level
    const playerUnits: Unit[] = config.partyClasses.map((className, idx) => {
      const def = CLASS_DEFINITIONS[className] || CLASS_DEFINITIONS['guerreiro'];
      const spawnPt = lvlConfig.deploymentZone[idx] || { x: 3 + idx, y: 6 };

      const learnable = [
        ...(CLASS_LEARNABLE_SKILL_IDS[className] || []),
        ...(CLASS_MISSION_REWARD_SKILLS[className] || []),
      ];
      let learnedIds: string[] = [];
      let skillLevels: Record<string, number> = {};

      if (config.customSkills && config.customSkills[className]) {
        learnedIds = config.customSkills[className];
      } else if (config.heroLevel >= 20) {
        learnedIds = learnable.slice(0, 4);
      } else if (config.heroLevel >= 10) {
        learnedIds = learnable.slice(0, 4);
      } else if (config.heroLevel >= 5) {
        learnedIds = learnable.slice(0, 2);
      }

      if (config.heroLevel >= 20) {
        skillLevels = { [def.baseSkillId]: 3 };
        learnedIds.forEach((id) => {
          skillLevels[id] = 3;
        });
      }

      return createPlayerUnit(
        className as any,
        `training_player_${className}_${idx}`,
        spawnPt.x,
        spawnPt.y,
        config.heroLevel,
        0, // xp
        0, 0, 0, 0, 0, // bonus stats
        learnedIds,
        skillLevels
      );
    });

    const enemyUnits: Unit[] = lvlConfig.enemySpawns.map((spawn, idx) =>
      createMonsterUnit(
        spawn.monsterTypeId as any,
        `enemy_${spawn.monsterTypeId}_${idx}`,
        spawn.x,
        spawn.y,
        0
      )
    );

    const initialUnits = [...playerUnits, ...enemyUnits];
    setUnits(initialUnits);
    setTurnNumber(1);
    setPhase('deployment');
    setSelectedUnitId(null);
    setSelectedAction('none');
    setActiveSkill(null);
    setActivePetSkill(null);
    setUsedPetSkillIds([]);
    setTargetUnitId(null);
    setDamagePreview(null);
    setFloatingNumbers([]);
    setIsAnimatingAction(false);
    setActiveBossBanner(null);
    setCurrentView('battle');
    soundManager.playSelect();
  };

  const handleResetTrainingCooldowns = () => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.faction === 'player') {
          return {
            ...u,
            skillUsesCount: 5,
            skills: u.skills.map((s) => ({ ...s, currentCooldown: 0 })),
          };
        }
        return u;
      })
    );
    soundManager.playUpgrade();
    addFloatingNumber(4, 6, '⚡ Recargas Zeradas!', 'status', '#FACC15');
  };

  const handleSaveLiveTrainingSkills = (className: string, newSkillIds: string[]) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.faction === 'player' && u.className === className) {
          const def = CLASS_DEFINITIONS[u.className] || CLASS_DEFINITIONS['guerreiro'];
          const skillListIds = Array.from(new Set([def.baseSkillId, ...newSkillIds])).slice(0, 5);
          const skLvl = u.level >= 20 ? 3 : 1;
          const updatedSkills = skillListIds
            .map((id) => SKILLS[id])
            .filter(Boolean)
            .map((sk) => {
              const evolved = getEvolvedSkill(sk, skLvl);
              const reqUses = evolved.requiredSkillUses || 0;
              return {
                ...evolved,
                currentCooldown: reqUses > 0 ? Math.max(0, reqUses - (u.skillUsesCount || 0)) : 0,
              };
            });
          return {
            ...u,
            skills: updatedSkills,
          };
        }
        return u;
      })
    );
    if (trainingConfig) {
      setTrainingConfig((prev) =>
        prev
          ? {
            ...prev,
            customSkills: {
              ...(prev.customSkills || {}),
              [className]: newSkillIds,
            },
          }
          : prev
      );
    }
    soundManager.playUpgrade();
    addFloatingNumber(4, 2, '✨ Habilidades Atualizadas!', 'status', '#10B981');
  };

  const handleHealTrainingTeam = () => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.faction === 'player') {
          return {
            ...u,
            currentHp: u.maxHp,
            isDead: false,
            statusEffects: [],
            alchemistMixtures: [],
            glitchMeter: 0,
            overclockActionsLeft: 0,
            overclockStoredMarks: [],
          };
        }
        return u;
      })
    );
    soundManager.playHeal();
    addFloatingNumber(4, 6, '💚 Equipe Curada!', 'healing', '#10B981');
  };

  const handleResetTrainingDummies = () => {
    if (!trainingConfig) return;
    const lvlConfig = createTrainingLevel(trainingConfig.dummySetup);
    const freshDummies: Unit[] = lvlConfig.enemySpawns.map((spawn, idx) =>
      createMonsterUnit(
        spawn.monsterTypeId as any,
        `enemy_${spawn.monsterTypeId}_${idx}_${Date.now()}`,
        spawn.x,
        spawn.y,
        0
      )
    );
    setUnits((prev) => [...prev.filter((u) => u.faction === 'player'), ...freshDummies]);
    soundManager.playShield();
    addFloatingNumber(4, 2, '🔄 Bonecos Reiniciados!', 'status', '#38BDF8');
  };

  const handleExitTraining = () => {
    soundManager.playSelect();
    setIsTrainingMode(false);
    setTrainingConfig(null);
    setCurrentView('level_select');
  };

  // Auto-salva continuamente o estado da batalha em andamento sempre que houver qualquer alteração
  useEffect(() => {
    if (
      isTrainingMode ||
      isDailyMode ||
      currentView !== 'battle' ||
      !currentLevel ||
      currentLevel.id >= 9000 ||
      phase === 'victory' ||
      phase === 'defeat' ||
      units.length === 0 ||
      !progress.activeAdventure
    ) {
      return;
    }

    const bState: ActiveBattleState = {
      levelId: currentLevel.id,
      turnNumber,
      phase,
      units,
      activeBossBanner,
      waterTornadoActive,
      waterTornadoCenter,
    };

    saveLiveBattleState(bState);
  }, [currentView, currentLevel, turnNumber, phase, units, activeBossBanner, progress.activeAdventure, isTrainingMode, isDailyMode, waterTornadoActive, waterTornadoCenter]);

  // Garante persistência síncrona antes do recarregamento da página (F5) ou fechamento de aba
  useEffect(() => {
    const handleUnloadOrHide = () => {
      if (
        !isTrainingMode &&
        !isDailyMode &&
        currentView === 'battle' &&
        currentLevel &&
        currentLevel.id < 9000 &&
        phase !== 'victory' &&
        phase !== 'defeat' &&
        units.length > 0 &&
        progress.activeAdventure
      ) {
        saveLiveBattleState(
          {
            levelId: currentLevel.id,
            turnNumber,
            phase,
            units,
            activeBossBanner,
            waterTornadoActive,
            waterTornadoCenter,
          },
          true,
          true
        );
      }
    };
    window.addEventListener('beforeunload', handleUnloadOrHide);
    window.addEventListener('pagehide', handleUnloadOrHide);
    return () => {
      window.removeEventListener('beforeunload', handleUnloadOrHide);
      window.removeEventListener('pagehide', handleUnloadOrHide);
    };
  }, [currentView, currentLevel, turnNumber, phase, units, activeBossBanner, progress.activeAdventure, isTrainingMode, isDailyMode, waterTornadoActive, waterTornadoCenter]);

  const handleResetProgress = () => {
    clearLiveBattleState();
    const fresh = resetPlayerProgress();
    setProgress(fresh);
    setCurrentView('level_select');
  };

  const handleSelectLootItem = (item: ItemDefinition | null) => {
    if (item) {
      setProgress((prev) => {
        const prevDiscovered = prev.discoveredItemIds || [];
        const nextDiscovered = prevDiscovered.includes(item.id)
          ? prevDiscovered
          : [...prevDiscovered, item.id];

        if (!prev.activeAdventure) {
          const next: PlayerProgress = { ...prev, discoveredItemIds: nextDiscovered };
          progressRef.current = next;
          savePlayerProgress(next);
          return next;
        }

        const currentInv = prev.activeAdventure.inventory || [];
        const updatedAdv: ActiveAdventure = {
          ...prev.activeAdventure,
          inventory: [...currentInv, item.id],
        };
        const next: PlayerProgress = {
          ...prev,
          activeAdventure: updatedAdv,
          discoveredItemIds: nextDiscovered,
        };
        progressRef.current = next;
        savePlayerProgress(next);
        return next;
      });
    }
    setPendingLootItems(null);
  };

  const handleEquipItem = (heroClass: string, itemId: string, inventoryIndex?: number) => {
    const item = getItemById(itemId);
    if (!item) return;
    const category = item.category;
    let nextHeroEquip: EquipmentSlots = {};
    setProgress((prev) => {
      const prevDiscovered = prev.discoveredItemIds || [];
      const nextDiscovered = prevDiscovered.includes(itemId)
        ? prevDiscovered
        : [...prevDiscovered, itemId];

      if (!prev.activeAdventure) {
        const nextP: PlayerProgress = { ...prev, discoveredItemIds: nextDiscovered };
        progressRef.current = nextP;
        savePlayerProgress(nextP);
        return nextP;
      }
      const currentAdv = prev.activeAdventure;
      const currentEquipment = { ...(currentAdv.equipment || {}) };
      const heroEquip = { ...(currentEquipment[heroClass] || {}) };
      const currentInventory = [...(currentAdv.inventory || [])];

      const oldItemId = heroEquip[category];
      if (oldItemId) {
        currentInventory.push(oldItemId);
      }

      const itemIdx =
        inventoryIndex !== undefined &&
          inventoryIndex >= 0 &&
          inventoryIndex < currentInventory.length &&
          currentInventory[inventoryIndex] === itemId
          ? inventoryIndex
          : currentInventory.indexOf(itemId);

      if (itemIdx >= 0) {
        currentInventory.splice(itemIdx, 1);
      }

      heroEquip[category] = itemId;
      nextHeroEquip = heroEquip;
      currentEquipment[heroClass] = heroEquip;

      const updatedAdv: ActiveAdventure = {
        ...currentAdv,
        inventory: currentInventory,
        equipment: currentEquipment,
      };
      const nextP: PlayerProgress = {
        ...prev,
        activeAdventure: updatedAdv,
        discoveredItemIds: nextDiscovered,
      };
      progressRef.current = nextP;
      savePlayerProgress(nextP);
      return nextP;
    });

    setUnits((prevUnits) =>
      prevUnits.map((u) => {
        if (u.className !== heroClass || u.faction !== 'player') return u;
        const uState = progress.activeAdventure?.unitsState[heroClass] || progress.unitsState[heroClass];
        const equippedIds: string[] = Object.values(nextHeroEquip).filter((id): id is string => Boolean(id));
        const recomputed = createPlayerUnit(
          heroClass as any,
          u.id,
          u.x,
          u.y,
          uState ? uState.level : 1,
          uState ? uState.xp : 0,
          uState ? uState.bonusHp : 0,
          uState ? uState.bonusAtk : 0,
          uState ? uState.bonusDef : 0,
          uState ? uState.bonusMag || 0 : 0,
          uState ? uState.bonusRes || 0 : 0,
          uState ? uState.learnedSkillIds || [] : [],
          uState ? uState.skillLevels || {} : {},
          equippedIds,
          progress.itemUpgrades,
          getClassCumulativeBonus(heroClass, progress.classUpgrades?.[heroClass] || 0),
          getGlobalHeroBonus(progress),
          getEquippedSkin(heroClass, progress.equippedClassSkins),
          progress.activeAdventure?.partyLineages?.[heroClass] || progress.selectedPartyLineages?.[heroClass] || DEFAULT_CLASS_LINEAGES[heroClass] || 'humano'
        );
        const hpDiff = recomputed.maxHp - u.maxHp;
        return {
          ...recomputed,
          currentHp: Math.min(recomputed.maxHp, Math.max(1, u.currentHp + hpDiff)),
          hasMoved: u.hasMoved,
          hasAttacked: u.hasAttacked,
        };
      })
    );
  };

  const handleUnequipItem = (heroClass: string, category: ItemCategory) => {
    let nextHeroEquip: EquipmentSlots = {};
    setProgress((prev) => {
      if (!prev.activeAdventure) return prev;
      const currentAdv = prev.activeAdventure;
      const currentEquipment = { ...(currentAdv.equipment || {}) };
      const heroEquip = { ...(currentEquipment[heroClass] || {}) };
      const oldItemId = heroEquip[category];
      if (!oldItemId) return prev;

      delete heroEquip[category];
      nextHeroEquip = heroEquip;
      currentEquipment[heroClass] = heroEquip;

      const currentInventory = [...(currentAdv.inventory || []), oldItemId];

      const updatedAdv: ActiveAdventure = {
        ...currentAdv,
        inventory: currentInventory,
        equipment: currentEquipment,
      };
      const nextP: PlayerProgress = {
        ...prev,
        activeAdventure: updatedAdv,
      };
      progressRef.current = nextP;
      savePlayerProgress(nextP);
      return nextP;
    });

    setUnits((prevUnits) =>
      prevUnits.map((u) => {
        if (u.className !== heroClass || u.faction !== 'player') return u;
        const uState = progress.activeAdventure?.unitsState[heroClass] || progress.unitsState[heroClass];
        const equippedIds: string[] = Object.values(nextHeroEquip).filter((id): id is string => Boolean(id));
        const recomputed = createPlayerUnit(
          heroClass as any,
          u.id,
          u.x,
          u.y,
          uState ? uState.level : 1,
          uState ? uState.xp : 0,
          uState ? uState.bonusHp : 0,
          uState ? uState.bonusAtk : 0,
          uState ? uState.bonusDef : 0,
          uState ? uState.bonusMag || 0 : 0,
          uState ? uState.bonusRes || 0 : 0,
          uState ? uState.learnedSkillIds || [] : [],
          uState ? uState.skillLevels || {} : {},
          equippedIds,
          progress.itemUpgrades,
          getClassCumulativeBonus(heroClass, progress.classUpgrades?.[heroClass] || 0),
          getGlobalHeroBonus(progress),
          getEquippedSkin(heroClass, progress.equippedClassSkins)
        );
        return {
          ...recomputed,
          currentHp: Math.min(recomputed.maxHp, u.currentHp),
          hasMoved: u.hasMoved,
          hasAttacked: u.hasAttacked,
        };
      })
    );
  };

  // Gerenciamento de Equipamentos exclusivo da Fase Diária (isolado da Aventura)
  const handleEquipDailyItem = (heroClass: string, itemId: string, inventoryIndex?: number) => {
    const item = getItemById(itemId);
    if (!item) return;
    const category = item.category;

    const currentInventory = [...dailyInventory];
    const currentEquipment = { ...dailyEquipment };
    const heroEquip = { ...(currentEquipment[heroClass] || {}) };

    const oldItemId = heroEquip[category];
    if (oldItemId) {
      currentInventory.push(oldItemId);
    }

    const itemIdx =
      inventoryIndex !== undefined &&
        inventoryIndex >= 0 &&
        inventoryIndex < currentInventory.length &&
        currentInventory[inventoryIndex] === itemId
        ? inventoryIndex
        : currentInventory.indexOf(itemId);

    if (itemIdx >= 0) {
      currentInventory.splice(itemIdx, 1);
    }

    heroEquip[category] = itemId;
    currentEquipment[heroClass] = heroEquip;

    setDailyInventory(currentInventory);
    setDailyEquipment(currentEquipment);

    // Atualiza imediatamente a unidade no tabuleiro
    setUnits((prevUnits) =>
      prevUnits.map((u) => {
        if (u.className !== heroClass || u.faction !== 'player') return u;
        const skillIds = dailyDungeonConfig?.heroSkills[heroClass] || u.skills.map((s) => s.id);
        const equippedIds = Object.values(heroEquip).filter((id): id is string => Boolean(id));
        const recomputed = createPlayerUnit(
          heroClass as any,
          u.id,
          u.x,
          u.y,
          10,
          0,
          0, 0, 0, 0, 0,
          skillIds,
          {},
          equippedIds,
          progress.itemUpgrades,
          getClassCumulativeBonus(heroClass, progress.classUpgrades?.[heroClass] || 0),
          getGlobalHeroBonus(progress),
          getEquippedSkin(heroClass, progress.equippedClassSkins),
          progress.selectedPartyLineages?.[heroClass] || DEFAULT_CLASS_LINEAGES[heroClass] || 'humano'
        );
        const hpDiff = recomputed.maxHp - u.maxHp;
        return {
          ...recomputed,
          currentHp: Math.min(recomputed.maxHp, Math.max(1, u.currentHp + hpDiff)),
          hasMoved: u.hasMoved,
          hasAttacked: u.hasAttacked,
        };
      })
    );
  };

  const handleUnequipDailyItem = (heroClass: string, category: ItemCategory) => {
    const currentEquipment = { ...dailyEquipment };
    const heroEquip = { ...(currentEquipment[heroClass] || {}) };

    const oldItemId = heroEquip[category];
    if (!oldItemId) return;

    delete heroEquip[category];
    currentEquipment[heroClass] = heroEquip;

    const currentInventory = [...dailyInventory, oldItemId];
    setDailyInventory(currentInventory);
    setDailyEquipment(currentEquipment);

    setUnits((prevUnits) =>
      prevUnits.map((u) => {
        if (u.className !== heroClass || u.faction !== 'player') return u;
        const skillIds = dailyDungeonConfig?.heroSkills[heroClass] || u.skills.map((s) => s.id);
        const equippedIds = Object.values(heroEquip).filter((id): id is string => Boolean(id));
        const recomputed = createPlayerUnit(
          heroClass as any,
          u.id,
          u.x,
          u.y,
          10,
          0,
          0, 0, 0, 0, 0,
          skillIds,
          {},
          equippedIds,
          progress.itemUpgrades,
          getClassCumulativeBonus(heroClass, progress.classUpgrades?.[heroClass] || 0),
          getGlobalHeroBonus(progress),
          getEquippedSkin(heroClass, progress.equippedClassSkins),
          progress.selectedPartyLineages?.[heroClass] || DEFAULT_CLASS_LINEAGES[heroClass] || 'humano'
        );
        const hpDiff = recomputed.maxHp - u.maxHp;
        return {
          ...recomputed,
          currentHp: Math.min(recomputed.maxHp, Math.max(1, u.currentHp + hpDiff)),
          hasMoved: u.hasMoved,
          hasAttacked: u.hasAttacked,
        };
      })
    );
  };

  const dailyUnitsState = useMemo<Record<string, UnitProgression>>(() => {
    if (!dailyDungeonConfig) return {};
    const map: Record<string, UnitProgression> = {};
    for (const c of dailyDungeonConfig.partyClasses || []) {
      map[c] = {
        className: c,
        level: 10,
        xp: 0,
        bonusHp: 0,
        bonusAtk: 0,
        bonusDef: 0,
        bonusMag: 0,
        bonusRes: 0,
        learnedSkillIds: dailyDungeonConfig.heroSkills?.[c] || [],
      };
    }
    return map;
  }, [dailyDungeonConfig]);

  const handleToggleSpeed = () => {
    const nextSpeed: 'normal' | 'fast' = progress.combatSpeed === 'normal' ? 'fast' : 'normal';
    const updated: PlayerProgress = { ...progress, combatSpeed: nextSpeed };
    setProgress(updated);
    savePlayerProgress(updated);
  };

  const handleUpgradeClass = (className: string) => {
    const currentLvl = progress.classUpgrades?.[className] || 0;
    if (currentLvl >= MAX_CLASS_UPGRADE_LEVEL) return;
    const cost = CLASS_UPGRADE_COSTS[currentLvl];
    if (progress.gold < cost) return;

    const nextLvl = currentLvl + 1;
    const updatedClassUpgrades = {
      ...(progress.classUpgrades || {}),
      [className]: nextLvl,
    };
    const nextP: PlayerProgress = {
      ...progress,
      gold: progress.gold - cost,
      classUpgrades: updatedClassUpgrades,
    };
    setProgress(nextP);
    savePlayerProgress(nextP);

    // Update in-battle player units for this class if any
    setUnits((prevUnits) =>
      prevUnits.map((u) => {
        if (u.className !== className || u.faction !== 'player') return u;
        const uState = progress.activeAdventure?.unitsState[className] || progress.unitsState[className];
        const charEquipment = progress.activeAdventure?.equipment?.[className];
        const equippedIds: string[] = charEquipment
          ? Object.values(charEquipment).filter((id): id is string => Boolean(id))
          : [];
        const recomputed = createPlayerUnit(
          className as any,
          u.id,
          u.x,
          u.y,
          uState ? uState.level : 1,
          uState ? uState.xp : 0,
          uState ? uState.bonusHp : 0,
          uState ? uState.bonusAtk : 0,
          uState ? uState.bonusDef : 0,
          uState ? uState.bonusMag || 0 : 0,
          uState ? uState.bonusRes || 0 : 0,
          uState ? uState.learnedSkillIds || [] : [],
          uState ? uState.skillLevels || {} : {},
          equippedIds,
          nextP.itemUpgrades,
          getClassCumulativeBonus(className, nextLvl),
          getGlobalHeroBonus(nextP),
          getEquippedSkin(className, nextP.equippedClassSkins)
        );
        const hpDiff = recomputed.maxHp - u.maxHp;
        return {
          ...recomputed,
          currentHp: Math.min(recomputed.maxHp, Math.max(1, u.currentHp + hpDiff)),
          hasMoved: u.hasMoved,
          hasAttacked: u.hasAttacked,
        };
      })
    );
  };

  const handleUpgradeGeneral = (upgradeId: string) => {
    const upgradeDef = GENERAL_UPGRADES[upgradeId];
    if (!upgradeDef) return;
    const currentLvl = progress.generalUpgrades?.[upgradeId] || 0;
    if (currentLvl >= upgradeDef.maxLevel) return;
    const nextTier = upgradeDef.tiers[currentLvl];
    if (!nextTier || progress.gold < nextTier.cost) return;

    const nextLvl = currentLvl + 1;
    const updatedGeneralUpgrades = {
      ...(progress.generalUpgrades || {}),
      [upgradeId]: nextLvl,
    };
    const nextP: PlayerProgress = {
      ...progress,
      gold: progress.gold - nextTier.cost,
      generalUpgrades: updatedGeneralUpgrades,
    };
    setProgress(nextP);
    savePlayerProgress(nextP);

    if (upgradeId === 'globalHp') {
      setUnits((prevUnits) =>
        prevUnits.map((u) => {
          if (u.faction !== 'player') return u;
          const uState = progress.activeAdventure?.unitsState[u.className] || progress.unitsState[u.className];
          const charEquipment = progress.activeAdventure?.equipment?.[u.className];
          const equippedIds: string[] = charEquipment
            ? Object.values(charEquipment).filter((id): id is string => Boolean(id))
            : [];
          const recomputed = createPlayerUnit(
            u.className as any,
            u.id,
            u.x,
            u.y,
            uState ? uState.level : 1,
            uState ? uState.xp : 0,
            uState ? uState.bonusHp : 0,
            uState ? uState.bonusAtk : 0,
            uState ? uState.bonusDef : 0,
            uState ? uState.bonusMag || 0 : 0,
            uState ? uState.bonusRes || 0 : 0,
            uState ? uState.learnedSkillIds || [] : [],
            uState ? uState.skillLevels || {} : {},
            equippedIds,
            nextP.itemUpgrades,
            getClassCumulativeBonus(u.className, nextP.classUpgrades?.[u.className] || 0),
            getGlobalHeroBonus(nextP),
            getEquippedSkin(u.className, nextP.equippedClassSkins)
          );
          const hpDiff = recomputed.maxHp - u.maxHp;
          return {
            ...recomputed,
            currentHp: Math.min(recomputed.maxHp, Math.max(1, u.currentHp + hpDiff)),
            hasMoved: u.hasMoved,
            hasAttacked: u.hasAttacked,
          };
        })
      );
    }
  };

  const handleUpgradeItem = (itemId: string) => {
    const item = getItemById(itemId);
    if (!item) return;
    const currentLvl = progress.itemUpgrades?.[itemId] || 0;
    if (currentLvl >= MAX_ITEM_ENHANCEMENT_LEVEL) return;
    const cost = getItemUpgradeCost(item.rarity, currentLvl);
    if (cost === null || progress.gold < cost) return;

    const nextLvl = currentLvl + 1;
    const updatedItemUpgrades = {
      ...(progress.itemUpgrades || {}),
      [itemId]: nextLvl,
    };
    const nextP: PlayerProgress = {
      ...progress,
      gold: progress.gold - cost,
      itemUpgrades: updatedItemUpgrades,
    };
    setProgress(nextP);
    savePlayerProgress(nextP);

    setUnits((prevUnits) =>
      prevUnits.map((u) => {
        if (u.faction !== 'player') return u;
        const charEquipment = progress.activeAdventure?.equipment?.[u.className];
        const equippedIds: string[] = charEquipment
          ? Object.values(charEquipment).filter((id): id is string => Boolean(id))
          : [];
        if (!equippedIds.includes(itemId)) return u;

        const uState = progress.activeAdventure?.unitsState[u.className] || progress.unitsState[u.className];
        const recomputed = createPlayerUnit(
          u.className as any,
          u.id,
          u.x,
          u.y,
          uState ? uState.level : 1,
          uState ? uState.xp : 0,
          uState ? uState.bonusHp : 0,
          uState ? uState.bonusAtk : 0,
          uState ? uState.bonusDef : 0,
          uState ? uState.bonusMag || 0 : 0,
          uState ? uState.bonusRes || 0 : 0,
          uState ? uState.learnedSkillIds || [] : [],
          uState ? uState.skillLevels || {} : {},
          equippedIds,
          updatedItemUpgrades,
          getClassCumulativeBonus(u.className, nextP.classUpgrades?.[u.className] || 0),
          getGlobalHeroBonus(nextP),
          getEquippedSkin(u.className, nextP.equippedClassSkins)
        );
        const hpDiff = recomputed.maxHp - u.maxHp;
        return {
          ...recomputed,
          currentHp: Math.min(recomputed.maxHp, Math.max(1, u.currentHp + hpDiff)),
          hasMoved: u.hasMoved,
          hasAttacked: u.hasAttacked,
        };
      })
    );
  };

  const addFloatingNumber = (x: number, y: number, value: string | number, type: FloatingNumber['type'], color: string) => {
    const newFn: FloatingNumber = { id: `fn_${Date.now()}_${Math.random()}`, x, y, value, type, color };
    setFloatingNumbers((prev) => [...prev, newFn]);
    setTimeout(() => setFloatingNumbers((prev) => prev.filter((item) => item.id !== newFn.id)), 1200);
  };

  const reachableTiles: Point[] = React.useMemo(() => {
    if (
      !selectedUnit ||
      phase !== 'player_turn' ||
      selectedUnit.faction !== 'player' ||
      selectedUnit.hasMoved ||
      isAnimatingAction ||
      selectedUnit.statusEffects?.some((e) => e.type === 'stun' && e.duration > 0)
    )
      return [];
    if (selectedAction === 'move') return getReachableTiles(selectedUnit, grid, units);
    return [];
  }, [selectedUnit, phase, selectedAction, grid, units, isAnimatingAction]);

  const attackableTiles: Point[] = React.useMemo(() => {
    if (activePetSkill) {
      if (phase !== 'player_turn' || isAnimatingAction) return [];
      const livingAllies = units.filter((u) => u.faction === 'player' && !u.isDead);
      const targetSet = new Set<string>();
      const result: Point[] = [];
      livingAllies.forEach((ally) => {
        const tiles = getAttackableTiles(
          { x: ally.x, y: ally.y },
          activePetSkill.rangeMin,
          activePetSkill.rangeMax,
          grid[0]?.length || 0,
          grid.length
        );
        tiles.forEach((pt) => {
          const key = `${pt.x},${pt.y}`;
          if (!targetSet.has(key)) {
            targetSet.add(key);
            result.push(pt);
          }
        });
      });
      return result;
    }
    if (
      !selectedUnit ||
      phase !== 'player_turn' ||
      selectedUnit.faction !== 'player' ||
      selectedUnit.hasAttacked ||
      isAnimatingAction ||
      selectedUnit.statusEffects?.some((e) => e.type === 'stun' && e.duration > 0)
    )
      return [];
    if (activeSkill && activeSkill.isTrampleCharge) {
      return getTrampleLineCandidates(
        { x: selectedUnit.x, y: selectedUnit.y },
        activeSkill.rangeMin,
        activeSkill.rangeMax,
        grid,
        units
      );
    }
    if (activeSkill && (activeSkill.isTeleport || activeSkill.targetType === 'empty_tile')) {
      const rangeMin = activeSkill.rangeMin;
      const rangeMax = activeSkill.rangeMax;
      const candidates = getAttackableTiles({ x: selectedUnit.x, y: selectedUnit.y }, rangeMin, rangeMax, grid[0]?.length || 0, grid.length);
      return candidates.filter((pt) => {
        const isWalkable = grid[pt.y]?.[pt.x]?.isWalkable;
        const isOccupied = units.some((u) => !u.isDead && u.x === pt.x && u.y === pt.y);
        return isWalkable && !isOccupied;
      });
    }
    if (activeSkill && (activeSkill.targetType === 'corpse' || activeSkill.summonType === 'corpse_skeleton')) {
      const rangeMin = activeSkill.rangeMin;
      const rangeMax = activeSkill.rangeMax;
      const candidates = getAttackableTiles({ x: selectedUnit.x, y: selectedUnit.y }, rangeMin, rangeMax, grid[0]?.length || 0, grid.length);
      return candidates.filter((pt) => {
        const isWalkable = grid[pt.y]?.[pt.x]?.isWalkable;
        const hasCorpse = units.some((u) => u.faction === 'enemy' && u.isDead && !u.corpseConsumed && u.x === pt.x && u.y === pt.y);
        const isOccupiedByLiving = units.some((u) => !u.isDead && u.x === pt.x && u.y === pt.y);
        return isWalkable && hasCorpse && !isOccupiedByLiving;
      });
    }
    if (selectedAction === 'attack' || activeSkill) {
      const rangeMin = activeSkill ? activeSkill.rangeMin : 1;
      let rangeMax = activeSkill ? activeSkill.rangeMax : selectedUnit.range;
      if (!activeSkill && selectedUnit.alchemistMixtures?.length) {
        selectedUnit.alchemistMixtures.forEach((m) => {
          if (m.rangeBonus) rangeMax += m.rangeBonus;
        });
      }
      return getAttackableTiles({ x: selectedUnit.x, y: selectedUnit.y }, rangeMin, rangeMax, grid[0].length, grid.length);
    }
    return [];
  }, [selectedUnit, phase, selectedAction, activeSkill, activePetSkill, grid, units, isAnimatingAction]);

  const aoeTiles: Point[] = React.useMemo(() => {
    if (activePetSkill && activePetSkill.aoeRadius > 0) {
      const aoeType = activePetSkill.aoeType || 'circle';
      if (hoveredTile && attackableTiles.some((pt) => pt.x === hoveredTile.x && pt.y === hoveredTile.y)) {
        return getAoETiles(hoveredTile, activePetSkill.aoeRadius, grid[0].length, grid.length, aoeType, null);
      }
      return [];
    }
    const alchemistAoeRadius =
      !activeSkill && selectedUnit ? getAlchemistMixtureSummary(selectedUnit).aoeRadius : 0;
    const effectiveAoeRadius = activeSkill ? activeSkill.aoeRadius : alchemistAoeRadius;
    const isTargetingAction = Boolean(activeSkill || selectedAction === 'attack' || targetUnitId || targetAoEPoint);
    if (!isTargetingAction || !selectedUnit || !grid[0]) return [];

    const gridW = grid[0].length;
    const gridH = grid.length;
    const aoeType = activeSkill?.aoeType || 'circle';
    const origin = { x: selectedUnit.x, y: selectedUnit.y };
    const tileMap = new Map<string, Point>();
    const addTiles = (pts: Point[]) => {
      pts.forEach((p) => tileMap.set(`${p.x},${p.y}`, p));
    };

    // Preview de Pavio Rápido (self + detonatesAllBarrels): destaca a explosão de todos os barris no mapa
    if (activeSkill?.targetType === 'self' && activeSkill.detonatesAllBarrels) {
      const allBarrelIds = units.filter((u) => !u.isDead && isPowderBarrelUnit(u)).map((b) => b.id);
      if (allBarrelIds.length > 0) {
        const chainPreview = previewBarrelChain(units, allBarrelIds, selectedUnit, gridW, gridH);
        addTiles(chainPreview.blastTiles);
      }
      return Array.from(tileMap.values());
    }

    // Preview de Atropelamento Real / Cavalgada do Trovão (trilha em linha reta + impacto na chegada)
    if (activeSkill?.isTrampleCharge) {
      const destPt =
        targetTeleportPoint ||
        (hoveredTile && attackableTiles.some((pt) => pt.x === hoveredTile.x && pt.y === hoveredTile.y) ? hoveredTile : null);
      if (destPt) {
        const pathPts = getTramplePathTiles(origin, destPt);
        addTiles(pathPts);
        if (activeSkill.trampleEndAoeRadius && activeSkill.trampleEndAoeRadius > 0) {
          addTiles(getAoETiles(destPt, activeSkill.trampleEndAoeRadius, gridW, gridH, 'circle', null));
        }
      }
      return Array.from(tileMap.values());
    }

    // Preview ao posicionar Barril de Pólvora em casa livre
    if (activeSkill?.placesBarrelVariant && activeSkill.targetType === 'empty_tile') {
      const previewCenter =
        targetTeleportPoint ||
        (hoveredTile && attackableTiles.some((pt) => pt.x === hoveredTile.x && pt.y === hoveredTile.y) ? hoveredTile : null);
      if (previewCenter && effectiveAoeRadius > 0) {
        addTiles(getAoETiles(previewCenter, effectiveAoeRadius, gridW, gridH, aoeType, origin));
      }
      return Array.from(tileMap.values());
    }

    let baseTiles: Point[] = [];
    if (effectiveAoeRadius > 0) {
      if (targetAoEPoint) {
        baseTiles = getAoETiles(targetAoEPoint, effectiveAoeRadius, gridW, gridH, aoeType, origin);
      } else {
        const targetUnit = targetUnitId ? units.find((u) => u.id === targetUnitId) : null;
        if (targetUnit) {
          baseTiles = getAoETiles({ x: targetUnit.x, y: targetUnit.y }, effectiveAoeRadius, gridW, gridH, aoeType, origin);
        } else if (hoveredTile && attackableTiles.some((pt) => pt.x === hoveredTile.x && pt.y === hoveredTile.y)) {
          baseTiles = getAoETiles(hoveredTile, effectiveAoeRadius, gridW, gridH, aoeType, origin);
        }
      }
      addTiles(baseTiles);
    }

    // Preview de Reação em Cadeia de Barris quando a mira toca um barril ou usa detonatesAllBarrels
    const chainRange = activeSkill?.barrelChainRangeOverride || DEFAULT_BARREL_CHAIN_RANGE;
    const triggeredBarrelIds = new Set<string>();
    if (activeSkill?.detonatesAllBarrels && (baseTiles.length > 0 || targetAoEPoint || hoveredTile)) {
      units.filter((u) => !u.isDead && isPowderBarrelUnit(u)).forEach((b) => triggeredBarrelIds.add(b.id));
    }
    if (baseTiles.length > 0) {
      units
        .filter((u) => !u.isDead && isPowderBarrelUnit(u) && baseTiles.some((pt) => pt.x === u.x && pt.y === u.y))
        .forEach((b) => triggeredBarrelIds.add(b.id));
    }
    const targetUnit = targetUnitId ? units.find((u) => u.id === targetUnitId) : null;
    if (targetUnit && isPowderBarrelUnit(targetUnit)) {
      triggeredBarrelIds.add(targetUnit.id);
    } else if (
      hoveredTile &&
      attackableTiles.some((pt) => pt.x === hoveredTile.x && pt.y === hoveredTile.y)
    ) {
      const hoveredBarrel = units.find(
        (u) => !u.isDead && isPowderBarrelUnit(u) && u.x === hoveredTile.x && u.y === hoveredTile.y
      );
      if (hoveredBarrel) {
        triggeredBarrelIds.add(hoveredBarrel.id);
      }
    }

    if (triggeredBarrelIds.size > 0) {
      const chainPreview = previewBarrelChain(
        units,
        Array.from(triggeredBarrelIds),
        selectedUnit,
        gridW,
        gridH,
        chainRange,
        activeSkill?.barrelChainBonusDamagePercent || 0
      );
      addTiles(chainPreview.blastTiles);
    }

    return Array.from(tileMap.values());
  }, [activeSkill, activePetSkill, selectedAction, hoveredTile, targetUnitId, targetAoEPoint, targetTeleportPoint, units, grid, attackableTiles, selectedUnit]);

  // Handle Defeat: resets adventure progress to 0, archives run to history, keeps gold & unlocked classes
  const handleDefeat = useCallback(() => {
    if (isDailyMode) {
      setPhase('defeat');
      soundManager.playDefeat();
      setProgress((prev) => {
        const prevStats = prev.lineageQuestStats || {};
        if ((prevStats.noHealerWins || 0) > 0 && (prevStats.noHealerWins || 0) < 15) {
          const next = {
            ...prev,
            lineageQuestStats: { ...prevStats, noHealerWins: 0 },
          };
          progressRef.current = next;
          savePlayerProgress(next);
          return next;
        }
        return prev;
      });
      return;
    }

    clearLiveBattleState();
    setPhase('defeat');
    soundManager.playDefeat();

    const latestProg = progressRef.current;
    const stageReached = currentLevel ? currentLevel.id : 1;
    const runGold = latestProg.activeAdventure?.goldEarnedInRun || 0;
    const party = latestProg.selectedPartyClasses;

    const record: AdventureRecord = {
      id: `adv_${Date.now()}`,
      startedAt: latestProg.activeAdventure?.startedAt || new Date().toISOString(),
      endedAt: new Date().toISOString(),
      farthestLevel: stageReached,
      farthestLevelName: currentLevel ? currentLevel.name : `Fase ${stageReached}`,
      result: 'defeat',
      partyClasses: party,
      goldEarned: runGold,
    };

    const updatedHistory = [record, ...(latestProg.adventureHistory || [])].slice(0, 10);
    const initialUnits = createInitialUnitsState();
    const preservedDiscoveredItems = consolidateDiscoveredItems(
      latestProg.discoveredItemIds,
      latestProg.activeAdventure
    );

    const prevDefeatStats = latestProg.lineageQuestStats || {};
    const nextNoHealerWinsOnDefeat =
      (prevDefeatStats.noHealerWins || 0) >= 15 ? prevDefeatStats.noHealerWins : 0;

    const updatedProgress: PlayerProgress = {
      ...latestProg,
      activeAdventure: null,
      unitsState: initialUnits,
      adventureHistory: updatedHistory,
      discoveredItemIds: preservedDiscoveredItems,
      lineageQuestStats: {
        ...prevDefeatStats,
        noHealerWins: nextNoHealerWinsOnDefeat,
      },
    };
    progressRef.current = updatedProgress;
    setProgress(updatedProgress);
    savePlayerProgress(updatedProgress);

    if (authUserRef.current) {
      submitScore(stageReached, party).catch((err) =>
        console.error('Falha ao registrar no ranking:', err)
      );
    }
  }, [currentLevel, isDailyMode]);

  // Divisão Quimérica (Fase 2 da Quimera na Fase 30 quando zerar a vida)
  const checkAndTriggerChimeraSplit = useCallback(
    async (candidateUnits: Unit[], currentGrid: TileData[][] = gridRef.current?.length ? gridRef.current : grid): Promise<{ didSplit: boolean; updatedUnits: Unit[] }> => {
      const alreadyHasSplitBeasts = candidateUnits.some(
        (u) =>
          u.monsterTypeId === 'quimera_leao' ||
          u.monsterTypeId === 'quimera_serpente' ||
          u.monsterTypeId === 'quimera_cabra'
      );
      if (alreadyHasSplitBeasts) {
        return { didSplit: false, updatedUnits: candidateUnits };
      }

      const chimera = candidateUnits.find(
        (u) =>
          u.faction === 'enemy' &&
          (u.monsterTypeId === 'quimera_venenosa' || u.id.includes('quimera_venenosa') || u.avatarKey === 'venom_chimera_boss') &&
          (u.currentHp <= 0 || u.isDead)
      );

      if (!chimera) {
        return { didSplit: false, updatedUnits: candidateUnits };
      }

      soundManager.playMagicSpell();
      soundManager.playUpgrade();
      addFloatingNumber(chimera.x, chimera.y, '🌀 DIVISÃO QUIMÉRICA: 3 FERAS DESPERTAM!', 'status', '#10B981');

      if (boardRef.current) {
        await boardRef.current.playDeathAnimation(chimera.id);
      }

      // Conjunto de posições ocupadas por unidades vivas
      const occupied = new Set<string>();
      candidateUnits.forEach((u) => {
        if (!u.isDead && u.id !== chimera.id) {
          occupied.add(`${u.x},${u.y}`);
        }
      });

      const gWidth = currentGrid[0]?.length || 10;
      const gHeight = currentGrid.length || 8;
      const findFreeTile = (prefX: number, prefY: number): { x: number; y: number } => {
        if (
          prefX >= 0 && prefX < gWidth &&
          prefY >= 0 && prefY < gHeight &&
          currentGrid[prefY]?.[prefX]?.isWalkable &&
          !occupied.has(`${prefX},${prefY}`)
        ) {
          occupied.add(`${prefX},${prefY}`);
          return { x: prefX, y: prefY };
        }
        for (let dist = 1; dist < Math.max(gWidth, gHeight); dist++) {
          for (let dy = -dist; dy <= dist; dy++) {
            for (let dx = -dist; dx <= dist; dx++) {
              const nx = prefX + dx;
              const ny = prefY + dy;
              if (
                nx >= 0 && nx < gWidth &&
                ny >= 0 && ny < gHeight &&
                currentGrid[ny]?.[nx]?.isWalkable &&
                !occupied.has(`${nx},${ny}`)
              ) {
                occupied.add(`${nx},${ny}`);
                return { x: nx, y: ny };
              }
            }
          }
        }
        return { x: prefX, y: prefY };
      };

      // Surgem no meio do tabuleiro, separados por 3 casas:
      // Meio esquerda: x = 1, Meio centro: x = 4, Meio direita: x = 7, linha central: y = 4
      const midY = Math.floor(gHeight / 2);
      const lionPos = findFreeTile(1, midY);
      const snakePos = findFreeTile(4, midY);
      const goatPos = findFreeTile(7, midY);

      const now = Date.now();
      const lionUnit: Unit = {
        id: `quimera_leao_${now}_1`,
        name: 'Leão Quimérico',
        className: 'Leão Quimérico',
        faction: 'enemy',
        monsterTypeId: 'quimera_leao',
        monsterRole: 'attacker',
        level: chimera.level,
        xp: 0,
        maxXp: chimera.maxXp,
        maxHp: 2500,
        currentHp: 2500,
        atk: chimera.atk,
        mag: chimera.mag,
        def: chimera.def,
        res: chimera.res,
        mov: chimera.mov,
        range: 1,
        x: lionPos.x,
        y: lionPos.y,
        hasMoved: false,
        hasAttacked: false,
        isDead: false,
        color: '#F59E0B',
        avatarKey: 'quimera_leao',
        skills: [
          JSON.parse(JSON.stringify(SKILLS.quimera_rugido_amedrontador)),
          JSON.parse(JSON.stringify(SKILLS.quimera_garras_leao)),
        ],
        learnedSkillIds: [],
        statusEffects: [],
        isBoss: true,
        bossPhase: 2,
        damageDealt: 0,
        kills: 0,
      };

      const snakeUnit: Unit = {
        id: `quimera_serpente_${now}_2`,
        name: 'Serpente Quimérica',
        className: 'Serpente Quimérica',
        faction: 'enemy',
        monsterTypeId: 'quimera_serpente',
        monsterRole: 'attacker',
        level: chimera.level,
        xp: 0,
        maxXp: chimera.maxXp,
        maxHp: 2500,
        currentHp: 2500,
        atk: chimera.atk,
        mag: chimera.mag,
        def: chimera.def,
        res: chimera.res,
        mov: chimera.mov,
        range: 2,
        x: snakePos.x,
        y: snakePos.y,
        hasMoved: false,
        hasAttacked: false,
        isDead: false,
        color: '#10B981',
        avatarKey: 'quimera_serpente',
        skills: [
          JSON.parse(JSON.stringify(SKILLS.quimera_mordida_serpente)),
          JSON.parse(JSON.stringify(SKILLS.quimera_cuspe_veneno)),
        ],
        learnedSkillIds: [],
        statusEffects: [],
        isBoss: true,
        bossPhase: 2,
        damageDealt: 0,
        kills: 0,
      };

      const goatUnit: Unit = {
        id: `quimera_cabra_${now}_3`,
        name: 'Cabra Quimérica',
        className: 'Cabra Quimérica',
        faction: 'enemy',
        monsterTypeId: 'quimera_cabra',
        monsterRole: 'tank',
        level: chimera.level,
        xp: 0,
        maxXp: chimera.maxXp,
        maxHp: 2500,
        currentHp: 2500,
        atk: chimera.atk,
        mag: chimera.mag,
        def: chimera.def,
        res: chimera.res,
        mov: chimera.mov,
        range: 1,
        x: goatPos.x,
        y: goatPos.y,
        hasMoved: false,
        hasAttacked: false,
        isDead: false,
        color: '#8B5CF6',
        avatarKey: 'quimera_cabra',
        skills: [
          JSON.parse(JSON.stringify(SKILLS.quimera_escudo_cabra)),
          JSON.parse(JSON.stringify(SKILLS.quimera_pisoteio_cabra)),
        ],
        learnedSkillIds: [],
        statusEffects: [],
        isBoss: true,
        bossPhase: 2,
        damageDealt: 0,
        kills: 0,
      };

      addFloatingNumber(lionPos.x, lionPos.y, '🦁 Leão Desperta! (2500 HP)', 'status', '#F59E0B');
      addFloatingNumber(snakePos.x, snakePos.y, '🐍 Serpente Desperta! (2500 HP)', 'status', '#10B981');
      addFloatingNumber(goatPos.x, goatPos.y, '🐐 Cabra Desperta! (2500 HP)', 'status', '#8B5CF6');

      setActiveBossBanner({
        name: 'A Tríade Quimérica',
        subtitle: 'FASE 2 — Leão, Serpente e Cabra',
        phase: 2,
      });

      const nextUnits = candidateUnits
        .map((u) => (u.id === chimera.id ? { ...u, isDead: true, currentHp: 0, bossPhase: 2 } : u))
        .concat([lionUnit, snakeUnit, goatUnit]);

      setUnits(nextUnits);
      return { didSplit: true, updatedUnits: nextUnits };
    },
    [grid, addFloatingNumber]
  );

  // Mecânica da Fase 45 (Destruição de Cristal) & Fase 210 (Destruição do Terminal de Reinicialização do BSOD)
  const checkAndTriggerCrystalDestruction = useCallback(
    async (candidateUnits: Unit[]): Promise<{ didTrigger: boolean; updatedUnits: Unit[] }> => {
      // Fase 50 (Malakor — Panteão dos Orbes das Eras): explosão fixa de 300 Dano Verdadeiro por Orbe destruído + transições das 4 Eras
      if (currentLevel?.id === 50) {
        let nextUnits = [...candidateUnits];
        let didMalakorTrigger = false;
        const newlyDestroyedOrbs = nextUnits.filter(
          (u) => isMalakorEraOrb(u) && (u.isDead || u.currentHp <= 0) && !u.malakorOrbExplosionHandled
        );

        if (newlyDestroyedOrbs.length > 0) {
          didMalakorTrigger = true;
          const destroyedIds = new Set(newlyDestroyedOrbs.map((o) => o.id));
          nextUnits = nextUnits.map((u) =>
            destroyedIds.has(u.id) ? { ...u, isDead: true, currentHp: 0, malakorOrbExplosionHandled: true } : u
          );

          for (const deadOrb of newlyDestroyedOrbs) {
            const orbEra = getMalakorEraForOrbType(deadOrb.monsterTypeId);
            const eraCfg = MALAKOR_ERAS[orbEra];
            soundManager.playMagicSpell();
            soundManager.playUpgrade();
            addFloatingNumber(deadOrb.x, deadOrb.y, `💥 ${eraCfg.orbName} Destruído!`, 'status', eraCfg.accentColor);

            // Dano Verdadeiro fixo de 300 em Malakor
            const malakorIdx = nextUnits.findIndex((u) => isMalakorBoss(u) && !u.isDead && u.currentHp > 0);
            if (malakorIdx >= 0) {
              const m = nextUnits[malakorIdx];
              const nextMalakorHp = Math.max(0, m.currentHp - MALAKOR_ORB_EXPLOSION_DAMAGE);
              const malakorDied = nextMalakorHp === 0;
              nextUnits[malakorIdx] = { ...m, currentHp: nextMalakorHp, isDead: malakorDied };
              addFloatingNumber(m.x, m.y, `-${MALAKOR_ORB_EXPLOSION_DAMAGE} Explosão do Orbe (Verdadeiro)!`, 'magical', '#FACC15');
              if (malakorDied) {
                soundManager.playDeath();
                if (boardRef.current) await boardRef.current.playDeathAnimation(m.id);
              }
            }

            // Recompensa temática da Era para a equipe
            const reduceUnitCooldowns = (u: Unit): Unit => ({
              ...u,
              skills: u.skills.map((sk) =>
                sk.requiredSkillUses && sk.requiredSkillUses > 0
                  ? sk
                  : { ...sk, currentCooldown: Math.max(0, (sk.currentCooldown || 0) - 1) }
              ),
            });

            const activeKillerId = selectedUnitId;
            nextUnits = nextUnits.map((u) => {
              if (u.faction !== 'player' || u.isDead) return u;
              let updatedHero = u;
              if (eraCfg.destroyHealPartyPct && eraCfg.destroyHealPartyPct > 0) {
                const healAmt = Math.max(1, Math.round(u.maxHp * eraCfg.destroyHealPartyPct));
                const nextHp = Math.min(u.maxHp, u.currentHp + healAmt);
                if (nextHp > u.currentHp) {
                  addFloatingNumber(u.x, u.y, `+${nextHp - u.currentHp} HP (Orbe Sangue)`, 'healing', '#56E59A');
                }
                updatedHero = { ...updatedHero, currentHp: nextHp };
              }
              if (eraCfg.destroyPartyAtkBuffPct && eraCfg.destroyPartyAtkBuffPct > 0) {
                const nextEffs = [
                  ...(updatedHero.statusEffects || []).filter((e) => e.type !== 'buff_atk'),
                  { type: 'buff_atk' as const, duration: 2, value: eraCfg.destroyPartyAtkBuffPct, appliedTurn: turnNumberRef.current },
                ];
                addFloatingNumber(u.x, u.y, `+${eraCfg.destroyPartyAtkBuffPct}% Dano (Orbe Vazio)!`, 'status', '#C084FC');
                updatedHero = { ...updatedHero, statusEffects: nextEffs };
              }
              if (eraCfg.destroyReduceAllPartyCooldowns) {
                updatedHero = reduceUnitCooldowns(updatedHero);
                addFloatingNumber(u.x, u.y, '⏳ -1T Recargas (Orbe Caos)!', 'status', '#38BDF8');
              } else if (activeKillerId && u.id === activeKillerId) {
                updatedHero = reduceUnitCooldowns(updatedHero);
                addFloatingNumber(u.x, u.y, '⏳ -1T Recargas (Orbe)!', 'status', '#38BDF8');
              }
              return updatedHero;
            });
          }
        }

        // Verifica se Malakor morreu -> elimina Orbes restantes e limpa marcações da arena
        const malakorUnit = nextUnits.find((u) => isMalakorBoss(u));
        if (malakorUnit && (malakorUnit.isDead || malakorUnit.currentHp <= 0)) {
          const strayOrbs = nextUnits.filter((u) => isMalakorEraOrb(u) && !u.isDead);
          if (strayOrbs.length > 0) {
            didMalakorTrigger = true;
            nextUnits = nextUnits.map((u) =>
              isMalakorEraOrb(u) ? { ...u, isDead: true, currentHp: 0, malakorOrbExplosionHandled: true } : u
            );
          }
          setGrid((prevGrid) => {
            const cleared = prevGrid.map((row) =>
              row.map((cell) =>
                cell.malakorChaosTileTurns || cell.malakorSupernovaDangerTurns || cell.malakorSupernovaSafeTurns
                  ? { ...cell, malakorChaosTileTurns: undefined, malakorSupernovaDangerTurns: undefined, malakorSupernovaSafeTurns: undefined }
                  : cell
              )
            );
            gridRef.current = cleared;
            return cleared;
          });
        } else if (malakorUnit && !malakorUnit.isDead && malakorUnit.currentHp > 0) {
          // Transição automática de Era (75% -> Era II, 50% -> Era III, 25% -> Era IV)
          const prevEra = malakorUnit.malakorEra || 1;
          const nextEra = getMalakorCurrentEra(malakorUnit);
          if (nextEra > prevEra) {
            didMalakorTrigger = true;
            const eraCfg = MALAKOR_ERAS[nextEra];
            const enterFinalEra = nextEra === 4 && !malakorUnit.malakorFinalEraVulnerable;
            nextUnits = nextUnits.map((u) =>
              u.id === malakorUnit.id
                ? {
                    ...u,
                    malakorEra: nextEra,
                    bossPhase: nextEra,
                    malakorFinalEraVulnerable: enterFinalEra ? true : u.malakorFinalEraVulnerable,
                    malakorOrbBonusDamagePercent: enterFinalEra
                      ? (u.malakorOrbBonusDamagePercent || 0) + 15
                      : u.malakorOrbBonusDamagePercent,
                    malakorLastOrbSpawnTurn: turnNumberRef.current,
                  }
                : u
            );

            soundManager.playVictory();
            setMalakorEraBanner({
              title: eraCfg.title,
              subtitle: eraCfg.subtitle,
              quote: eraCfg.quote,
              accentColor: eraCfg.accentColor,
            });
            if (malakorEraBannerTimerRef.current) clearTimeout(malakorEraBannerTimerRef.current);
            malakorEraBannerTimerRef.current = setTimeout(() => setMalakorEraBanner(null), 4200);
            addFloatingNumber(malakorUnit.x, malakorUnit.y, `👑 ${eraCfg.title}!`, 'status', eraCfg.accentColor);
            if (enterFinalEra) {
              addFloatingNumber(malakorUnit.x, malakorUnit.y, '🔥 FORMA VERDADEIRA (-20% DEF/RES • +15% Dano)!', 'status', '#EF4444');
            }

            // Invoca os Orbes da nova Era (2 nas Eras II/III, 3 na Era IV, teto 3 ativos)
            const livingOrbsCount = nextUnits.filter((u) => isMalakorEraOrb(u) && !u.isDead).length;
            const desiredCount = nextEra === 4 ? 3 : 2;
            const toSpawn = Math.min(desiredCount, Math.max(0, MALAKOR_MAX_ACTIVE_ORBS - livingOrbsCount));
            if (toSpawn > 0 && gridRef.current) {
              const spawnPts = findMalakorOrbSpawnTiles(gridRef.current, nextUnits, malakorUnit, toSpawn);
              spawnPts.forEach((pt, idx) => {
                const orbUnit = createMonsterUnit(
                  eraCfg.orbTypeId,
                  `enemy_${eraCfg.orbTypeId}_${Date.now()}_${idx}`,
                  pt.x,
                  pt.y,
                  0
                );
                nextUnits.push(orbUnit);
                addFloatingNumber(pt.x, pt.y, `🔮 ${eraCfg.orbName}!`, 'status', eraCfg.accentColor);
              });
            }
          }
        }

        if (didMalakorTrigger) {
          setUnits(nextUnits);
          return { didTrigger: true, updatedUnits: nextUnits };
        }
      }

      // Fase Secreta 210: Terminal de Reinicialização destruído desliga o Kernel Panic (BSOD) e Atordoa/Vulnerabiliza o Núcleo Null-0
      if (currentLevel?.id === 210) {
        const hasKernelPanicActive = Boolean(
          gridRef.current?.some((row) =>
            row.some((c) => (c.kernelNullTurns && c.kernelNullTurns > 0) || (c.kernelSafeModeTurns && c.kernelSafeModeTurns > 0))
          )
        );
        const deadTerminal = candidateUnits.find(
          (u) => u.monsterTypeId === 'terminal_reinicializacao' && (u.isDead || u.currentHp <= 0)
        );
        const anyAliveTerminal = candidateUnits.some(
          (u) => u.monsterTypeId === 'terminal_reinicializacao' && !u.isDead && u.currentHp > 0
        );

        if (hasKernelPanicActive && deadTerminal && !anyAliveTerminal) {
          setGrid((prevGrid) => {
            const clearedGrid = prevGrid.map((row) =>
              row.map((cell) =>
                cell.kernelNullTurns || cell.kernelSafeModeTurns
                  ? { ...cell, kernelNullTurns: undefined, kernelSafeModeTurns: undefined }
                  : cell
              )
            );
            gridRef.current = clearedGrid;
            return clearedGrid;
          });
          kernelPanicTickCountRef.current = 0;
          setIsBsodBannerActive(false);
          soundManager.playUpgrade();
          soundManager.playMagicSpell();
          addFloatingNumber(deadTerminal.x, deadTerminal.y, '🖥️ SYSTEM REBOOT! Kernel Panic Encerrado!', 'status', '#22D3EE');

          const boss = candidateUnits.find(
            (u) => !u.isDead && u.currentHp > 0 && u.monsterTypeId === 'arquiteto_da_falha'
          );
          let nextUnits = candidateUnits;
          if (boss) {
            addFloatingNumber(boss.x, boss.y, '⚡ CURTO-CIRCUITO! Atordoado (1T) & -25% DEF/RES (2T)!', 'status', '#FACC15');
            nextUnits = candidateUnits.map((u) => {
              if (u.id !== boss.id) return u;
              const filteredEffects = (u.statusEffects || []).filter(
                (e) => e.type !== 'stun' && e.type !== 'debuff_def'
              );
              filteredEffects.push(
                { type: 'stun', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
                { type: 'debuff_def', duration: 2, value: 25, appliedTurn: turnNumberRef.current }
              );
              return {
                ...u,
                lastStunTurn: turnNumberRef.current,
                statusEffects: filteredEffects,
              };
            });
            setUnits(nextUnits);
          }
          return { didTrigger: true, updatedUnits: nextUnits };
        }
        return { didTrigger: false, updatedUnits: candidateUnits };
      }

      if (currentLevel?.id !== 45) {
        return { didTrigger: false, updatedUnits: candidateUnits };
      }

      const boss = candidateUnits.find(
        (u) => !u.isDead && (u.monsterTypeId === 'cavaleiro_apocalipse' || u.id.includes('cavaleiro_apocalipse'))
      );
      if (!boss || boss.bossVersion !== 'neutral') {
        return { didTrigger: false, updatedUnits: candidateUnits };
      }

      const darkCrystalDead = candidateUnits.find(
        (u) => u.monsterTypeId === 'cristal_das_trevas' && (u.isDead || u.currentHp <= 0)
      );
      const lightCrystalDead = candidateUnits.find(
        (u) => u.monsterTypeId === 'cristal_da_luz' && (u.isDead || u.currentHp <= 0)
      );

      if (!darkCrystalDead && !lightCrystalDead) {
        return { didTrigger: false, updatedUnits: candidateUnits };
      }

      // Um dos cristais foi destruído!
      const isDarkVersion = Boolean(darkCrystalDead);
      const otherCrystalTypeId = isDarkVersion ? 'cristal_da_luz' : 'cristal_das_trevas';

      soundManager.playMagicSpell();
      soundManager.playUpgrade();

      // O outro cristal se dissipa imediatamente para que apenas um cristal seja destruído na batalha
      const otherCrystal = candidateUnits.find((u) => u.monsterTypeId === otherCrystalTypeId && !u.isDead);
      if (otherCrystal) {
        addFloatingNumber(otherCrystal.x, otherCrystal.y, '✨ O outro cristal dissipou-se!', 'status', '#A855F7');
        if (boardRef.current) {
          await boardRef.current.playDeathAnimation(otherCrystal.id);
        }
      }

      let nextUnits = candidateUnits.map((u) => {
        if (u.monsterTypeId === otherCrystalTypeId) {
          return { ...u, isDead: true, currentHp: 0 };
        }
        return u;
      });

      if (isDarkVersion) {
        // VERSÃO 1: CAVALEIRO DAS TREVAS
        addFloatingNumber(boss.x, boss.y, '🌑 DESPERTAR DAS TREVAS: IMUNIDADE QUEBRADA!', 'status', '#A855F7');
        setActiveBossBanner({
          name: 'Cavaleiro das Trevas',
          subtitle: 'DESPERTAR DO ECLIPSE SOMBRIO',
          phase: 2,
        });

        const darkSkills = [
          SKILLS.trevas_corte_cruz,
          SKILLS.trevas_casulo_escuridao,
          SKILLS.trevas_corte_chamas_borda,
          SKILLS.trevas_corte_x_repulsao,
          SKILLS.trevas_corte_luz_dreno,
        ].filter(Boolean);

        nextUnits = nextUnits.map((u) => {
          if (u.id === boss.id) {
            const nextEffects = (u.statusEffects || []).filter((e) => e.type !== 'immune');
            return {
              ...u,
              name: 'Cavaleiro das Trevas',
              color: '#9333EA',
              avatarKey: 'eclipse_knight_dark',
              bossVersion: 'dark',
              crystalsAlive: false,
              statusEffects: nextEffects,
              skills: darkSkills,
            };
          }
          return u;
        });
      } else {
        // VERSÃO 2: CAVALEIRO DA LUZ
        addFloatingNumber(boss.x, boss.y, '☀️ DESPERTAR DA LUZ: IMUNIDADE QUEBRADA!', 'status', '#FACC15');
        setActiveBossBanner({
          name: 'Cavaleiro da Luz',
          subtitle: 'DESPERTAR DO ECLIPSE RADIANTE',
          phase: 2,
        });

        const lightSkills = [
          SKILLS.luz_escudo_dupla_acao,
          SKILLS.luz_corte_cruz_atordoante,
          SKILLS.luz_corte_x_enfraquecedor,
          SKILLS.luz_corte_linha_silenciador,
          SKILLS.luz_corte_pesado_lentidao,
        ].filter(Boolean);

        nextUnits = nextUnits.map((u) => {
          if (u.id === boss.id) {
            // Remove imunidade e purifica qualquer queimadura, sangramento ou veneno
            const nextEffects = (u.statusEffects || []).filter(
              (e) => e.type !== 'immune' && e.type !== 'burn' && e.type !== 'poison'
            );
            nextEffects.push({ type: 'immune_burn_poison', duration: 999, value: 1 });
            return {
              ...u,
              name: 'Cavaleiro da Luz',
              color: '#FACC15',
              avatarKey: 'eclipse_knight_light',
              bossVersion: 'light',
              crystalsAlive: false,
              statusEffects: nextEffects,
              skills: lightSkills,
            };
          }
          return u;
        });
      }

      setUnits(nextUnits);
      return { didTrigger: true, updatedUnits: nextUnits };
    },
    [currentLevel, addFloatingNumber]
  );

  // Check battle status
  const checkBattleStatusWithUnits = useCallback(async (currentUnits: Unit[]) => {
    const alreadyHasSplitBeasts = currentUnits.some(
      (u) =>
        u.monsterTypeId === 'quimera_leao' ||
        u.monsterTypeId === 'quimera_serpente' ||
        u.monsterTypeId === 'quimera_cabra'
    );
    const chimeraNeedingSplit =
      !alreadyHasSplitBeasts &&
      currentUnits.find(
        (u) =>
          u.faction === 'enemy' &&
          (u.monsterTypeId === 'quimera_venenosa' || u.id.includes('quimera_venenosa') || u.avatarKey === 'venom_chimera_boss') &&
          (u.currentHp <= 0 || u.isDead)
      );
    if (chimeraNeedingSplit) {
      await checkAndTriggerChimeraSplit(currentUnits);
      return;
    }

    let evaluatedUnits = currentUnits;
    const crystalNeedingTrigger = currentUnits.find(
      (u) =>
        u.faction === 'enemy' &&
        (u.monsterTypeId === 'cristal_da_luz' ||
          u.monsterTypeId === 'cristal_das_trevas' ||
          u.monsterTypeId === 'terminal_reinicializacao') &&
        (u.isDead || u.currentHp <= 0)
    );
    if (crystalNeedingTrigger) {
      const crystalRes = await checkAndTriggerCrystalDestruction(currentUnits);
      if (crystalRes.didTrigger) {
        if (currentLevel?.id === 45) return;
        evaluatedUnits = crystalRes.updatedUnits;
      }
    }

    // Se o Núcleo Null-0 (Fase 210) morrer enquanto o Terminal de Reinicialização ainda estiver vivo, desconecta o Terminal automaticamente
    if (currentLevel?.id === 210) {
      const null0Dead = evaluatedUnits.some(
        (u) => u.monsterTypeId === 'arquiteto_da_falha' && (u.isDead || u.currentHp <= 0)
      );
      const strayTerminals = evaluatedUnits.filter(
        (u) => u.monsterTypeId === 'terminal_reinicializacao' && !u.isDead
      );
      if (null0Dead && strayTerminals.length > 0) {
        evaluatedUnits = evaluatedUnits.map((u) =>
          u.monsterTypeId === 'terminal_reinicializacao' ? { ...u, isDead: true, currentHp: 0 } : u
        );
        setUnits(evaluatedUnits);
        setGrid((prevGrid) => {
          const clearedGrid = prevGrid.map((row) =>
            row.map((cell) =>
              cell.kernelNullTurns || cell.kernelSafeModeTurns
                ? { ...cell, kernelNullTurns: undefined, kernelSafeModeTurns: undefined }
                : cell
            )
          );
          gridRef.current = clearedGrid;
          return clearedGrid;
        });
        kernelPanicTickCountRef.current = 0;
        setIsBsodBannerActive(false);
      }
    }

    const playerLiving = evaluatedUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isSummoned);
    const enemyLiving = evaluatedUnits.filter((u) => u.faction === 'enemy' && !u.isDead);

    if (isTrainingMode) {
      if (playerLiving.length === 0) {
        addFloatingNumber(4, 6, '💚 Heróis Revividos no Treino!', 'healing', '#10B981');
        soundManager.playHeal();
        setUnits((prev) => prev.map((u) => (u.faction === 'player' ? { ...u, isDead: false, currentHp: u.maxHp } : u)));
      } else if (enemyLiving.length === 0) {
        addFloatingNumber(4, 2, '🎯 BONECOS DESTRUÍDOS! REINICIANDO...', 'status', '#10B981');
        soundManager.playVictory();
        if (trainingConfig) {
          const lvlConfig = createTrainingLevel(trainingConfig.dummySetup);
          const freshDummies: Unit[] = lvlConfig.enemySpawns.map((spawn, idx) =>
            createMonsterUnit(
              spawn.monsterTypeId as any,
              `enemy_${spawn.monsterTypeId}_${idx}_${Date.now()}`,
              spawn.x,
              spawn.y,
              0
            )
          );
          setUnits((prev) => [...prev.filter((u) => u.faction === 'player' && !u.isDead), ...freshDummies]);
        }
      }
      return;
    }

    if (enemyLiving.length === 0) {
      handleVictoryRef.current(evaluatedUnits);
    } else if (playerLiving.length === 0) {
      handleDefeat();
    }
  }, [handleDefeat, checkAndTriggerChimeraSplit, checkAndTriggerCrystalDestruction, isTrainingMode, trainingConfig, currentLevel]);

  // ANIMATED Tile Click Handler
  const handleTileClick = async (x: number, y: number) => {
    if (isAnimatingAction) return;

    const clickedUnit = units.find((u) => u.x === x && u.y === y && !u.isDead);
    const isPedestalTile = (currentLevel?.id === 10 && x === 0 && y === 0) || grid[y]?.[x]?.obstacle === 'note';

    // Deployment swap
    if (phase === 'deployment') {
      if (isPedestalTile && !clickedUnit) {
        soundManager.playSelect();
        addFloatingNumber(0, 0, 'Inscrição rúnica na pedra...', 'status', '#A7B0C4');
        return;
      }
      if (selectedUnit && selectedUnit.faction === 'player') {
        const isDepTile =
          currentLevel?.deploymentZone.some((z) => z.x === x && z.y === y) &&
          (!grid[y] || grid[y][x]?.obstacle === 'none');
        if (isDepTile) {
          if (clickedUnit && clickedUnit.faction === 'player') {
            setUnits((prev) =>
              prev.map((u) => {
                if (u.id === selectedUnit.id) return { ...u, x, y };
                if (u.id === clickedUnit.id) return { ...u, x: selectedUnit.x, y: selectedUnit.y };
                return u;
              })
            );
            soundManager.playStep();
          } else if (!clickedUnit) {
            setUnits((prev) => prev.map((u) => (u.id === selectedUnit.id ? { ...u, x, y } : u)));
            soundManager.playStep();
          }
          setSelectedUnitId(null);
          return;
        }
      }
      if (clickedUnit && clickedUnit.faction === 'player') {
        setSelectedUnitId(clickedUnit.id);
        soundManager.playSelect();
      }
      return;
    }

    if (phase !== 'player_turn') return;

    // =========================================================================
    // EXECUTE ACTIVE PET SKILL
    // =========================================================================
    if (activePetSkill) {
      const isTargetable = attackableTiles.some((t) => t.x === x && t.y === y);
      if (!isTargetable) return;

      if (!timePortalSpawnedRef.current) {
        hasPlayerActedInStage1Ref.current = true;
      }
      setIsAnimatingAction(true);
      const petSkill = activePetSkill;
      const aoeType = petSkill.aoeType || 'circle';
      const affectedPoints =
        petSkill.aoeRadius > 0
          ? getAoETiles({ x, y }, petSkill.aoeRadius, grid[0].length, grid.length, aoeType, null)
          : [{ x, y }];

      let updatedUnits = [...units];
      const isHealingOrSupport = petSkill.damageType === 'healing' || (petSkill.healAmount || 0) > 0 || (petSkill.shieldAmount || 0) > 0 || (petSkill.healMultiplier || 0) > 0 || (petSkill.shieldMultiplier || 0) > 0;
      const isOffensive = petSkill.damageType === 'physical' || petSkill.damageType === 'magical' || (petSkill.power || 0) > 0;

      // Calculate the highest party stats among living heroes
      const livingPlayers = units.filter((u) => u.faction === 'player' && !u.isDead);
      const partyCandidates = livingPlayers.length > 0 ? livingPlayers : units.filter((u) => u.faction === 'player');

      const getEffectiveStat = (u: Unit, stat: 'atk' | 'mag' | 'def' | 'res') => {
        let val = u[stat] || 0;
        if (stat === 'atk') {
          const atkBuff = u.statusEffects?.find((e) => e.type === 'buff_atk' && e.duration > 0);
          if (atkBuff) val = Math.round(val * (1 + atkBuff.value / 100));
        }
        return val;
      };

      const highestPartyAtk = Math.max(1, ...partyCandidates.map((u) => getEffectiveStat(u, 'atk')));
      const highestPartyMag = Math.max(1, ...partyCandidates.map((u) => getEffectiveStat(u, 'mag')));
      const highestPartyDef = Math.max(1, ...partyCandidates.map((u) => getEffectiveStat(u, 'def')));
      const highestPartyRes = Math.max(1, ...partyCandidates.map((u) => getEffectiveStat(u, 'res')));

      // Primary stat based on scalingStat or damageType
      let primaryStat = highestPartyMag;
      if (petSkill.scalingStat === 'atk' || petSkill.damageType === 'physical') {
        primaryStat = highestPartyAtk;
      } else if (petSkill.scalingStat === 'def') {
        primaryStat = highestPartyDef;
      } else if (petSkill.scalingStat === 'res') {
        primaryStat = highestPartyRes;
      } else if (petSkill.scalingStat === 'mag' || petSkill.damageType === 'magical') {
        primaryStat = highestPartyMag;
      }

      if (isHealingOrSupport) {
        soundManager.playHeal();
      } else {
        soundManager.playMagicSpell();
      }

      updatedUnits = updatedUnits.map((u) => {
        if (u.isDead) return u;
        const isHit = affectedPoints.some((pt) => pt.x === u.x && pt.y === u.y);
        if (!isHit) return u;

        // Healing / Shield / Buff for allies
        if (u.faction === 'player' && (isHealingOrSupport || petSkill.targetType === 'any' || petSkill.targetType === 'ally')) {
          let newHp = u.currentHp;
          let newEffects = [...u.statusEffects];

          if (petSkill.cleansesDebuffs) {
            const beforeCount = newEffects.length;
            newEffects = newEffects.filter((e) => !isDebuffStatus(e.type));
            if (newEffects.length < beforeCount) {
              addFloatingNumber(u.x, u.y, 'Purificado!', 'status', '#56E59A');
            }
          }

          // Calculate heal scaling with highest party magic
          let healVal = 0;
          if (petSkill.healMultiplier) {
            healVal = Math.round(highestPartyMag * petSkill.healMultiplier);
          } else if (petSkill.healAmount) {
            healVal = petSkill.healAmount;
          } else if (petSkill.damageType === 'healing' && petSkill.power) {
            healVal = Math.round(highestPartyMag * petSkill.power);
          }

          if (healVal > 0) {
            const hadExcessHeal = newEffects.some((e) => e.type === 'excess_heal' && e.duration > 0);
            if (hadExcessHeal) {
              healVal = Math.max(1, Math.round(healVal * 0.5));
              addFloatingNumber(u.x, u.y, 'Cura excessiva (-50%)!', 'status', '#FACC15');
            } else {
              addFloatingNumber(u.x, u.y, 'Cura excessiva aplicada!', 'status', '#F59E0B');
            }
            newHp = Math.min(u.maxHp, u.currentHp + healVal);
            const healedVal = newHp - u.currentHp;
            if (healedVal > 0) addFloatingNumber(u.x, u.y, `+${healedVal}`, 'healing', '#43C878');
            newEffects = [
              ...newEffects.filter((e) => e.type !== 'excess_heal'),
              { type: 'excess_heal', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
            ];
          }

          // Calculate shield scaling with highest party stat
          let shieldVal = 0;
          if (petSkill.shieldMultiplier) {
            const statForShield = petSkill.scalingStat === 'def' ? highestPartyDef : highestPartyMag;
            shieldVal = Math.round(statForShield * petSkill.shieldMultiplier);
          } else if (petSkill.shieldAmount) {
            shieldVal = petSkill.shieldAmount;
          } else if (petSkill.damageType === 'healing' && !petSkill.healMultiplier && !petSkill.healAmount && petSkill.power) {
            shieldVal = Math.round(highestPartyMag * petSkill.power);
          }

          if (shieldVal > 0) {
            const hadExcessShield = newEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
            if (hadExcessShield) {
              shieldVal = Math.max(1, Math.round(shieldVal * 0.5));
              addFloatingNumber(u.x, u.y, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
            }
            const currentShield = newEffects.find((e) => e.type === 'shield')?.value || 0;
            const updatedShield = currentShield + shieldVal;
            newEffects = newEffects.filter((e) => e.type !== 'shield');
            newEffects.push({ type: 'shield', duration: 2, value: updatedShield });
            newEffects = [
              ...newEffects.filter((e) => e.type !== 'excess_shield'),
              { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
            ];
            addFloatingNumber(u.x, u.y, `+${shieldVal} Escudo`, 'shield', '#60A5FA');
          }

          if (petSkill.statusEffect) {
            newEffects.push({ ...petSkill.statusEffect, appliedTurn: turnNumberRef.current });
            if (petSkill.statusEffect.type === 'invisible') {
              addFloatingNumber(u.x, u.y, 'Invisível!', 'status', '#A855F7');
            }
          }

          if (petSkill.buffAtkAmount) {
            newEffects.push({ type: 'buff_atk', duration: petSkill.buffDuration || 1, value: petSkill.buffAtkAmount });
            addFloatingNumber(u.x, u.y, `+${petSkill.buffAtkAmount}% Dano`, 'status', '#F97316');
          }

          return {
            ...u,
            currentHp: newHp,
            statusEffects: newEffects,
          };
        }

        // Damage / Debuffs for enemies
        if (u.faction === 'enemy' && (isOffensive || petSkill.targetType === 'any' || petSkill.targetType === 'enemy')) {
          if (u.crystalsAlive) {
            addFloatingNumber(u.x, u.y, '🛡️ Imune pelos Cristais!', 'status', '#A855F7');
            return u;
          }

          const powerMultiplier = petSkill.power || 1.5;
          const rawDmg = Math.round(primaryStat * powerMultiplier);
          const defIgnore = Math.min(0.35, petSkill.defenseIgnoreRatio || 0);
          const effectiveDef = petSkill.damageType === 'magical' ? u.res : u.def;
          const defDebuff = u.statusEffects?.find((e) => e.type === 'debuff_def' && e.duration > 0);
          const freezingDebuff = u.statusEffects?.find((e) => e.type === 'freezing' && e.duration > 0);
          let mitigatedDef = defDebuff ? Math.round(effectiveDef * (1 - defDebuff.value / 100)) : effectiveDef;
          if (freezingDebuff) {
            mitigatedDef = Math.round(mitigatedDef * (1 - (freezingDebuff.value || 20) / 100));
          }
          const finalDef = Math.round(mitigatedDef * (1 - defIgnore));
          const dmg = Math.max(5, Math.round(rawDmg - (finalDef * 0.4)));

          let remainingDmg = dmg;
          let newEffects = [...u.statusEffects];

          // Shield absorption
          const shieldIdx = newEffects.findIndex((e) => e.type === 'shield' && e.value > 0);
          if (shieldIdx >= 0) {
            const sVal = newEffects[shieldIdx].value;
            if (sVal >= remainingDmg) {
              newEffects[shieldIdx] = { ...newEffects[shieldIdx], value: sVal - remainingDmg };
              addFloatingNumber(u.x, u.y, `-${remainingDmg}`, 'shield', '#60A5FA');
              remainingDmg = 0;
            } else {
              remainingDmg -= sVal;
              newEffects.splice(shieldIdx, 1);
              addFloatingNumber(u.x, u.y, `-${sVal} (Quebrou!)`, 'shield', '#60A5FA');
            }
          }

          const finalHp = Math.max(0, u.currentHp - remainingDmg);
          if (remainingDmg > 0) {
            addFloatingNumber(u.x, u.y, `-${remainingDmg}`, petSkill.damageType || 'magical', '#EF4444');
          }

          if (petSkill.statusEffect && finalHp > 0) {
            const isBurnPoison = petSkill.statusEffect.type === 'burn' || petSkill.statusEffect.type === 'poison';
            const isBurnPoisonImmune = u.bossVersion === 'light' || newEffects.some((e) => e.type === 'immune_burn_poison');
            if (isBurnPoison && isBurnPoisonImmune) {
              addFloatingNumber(u.x, u.y, '🛡️ Imune a Queimadura/Veneno!', 'status', '#FACC15');
            } else {
              newEffects.push({ ...petSkill.statusEffect });
              if (petSkill.statusEffect.type === 'stun') addFloatingNumber(u.x, u.y, 'Atordoado!', 'status', '#FACC15');
              else if (petSkill.statusEffect.type === 'burn') addFloatingNumber(u.x, u.y, 'Queimando!', 'status', '#F97316');
              else if (petSkill.statusEffect.type === 'slow') addFloatingNumber(u.x, u.y, 'Lentidão!', 'status', '#38BDF8');
              else if (petSkill.statusEffect.type === 'debuff_def') addFloatingNumber(u.x, u.y, '-Defesa!', 'status', '#F87171');
              else if (petSkill.statusEffect.type === 'poison') addFloatingNumber(u.x, u.y, 'Envenenado!', 'status', '#A855F7');
            }
          }

          return {
            ...u,
            currentHp: finalHp,
            isDead: finalHp <= 0,
            statusEffects: newEffects,
          };
        }

        return u;
      });

      const splitCheck = await checkAndTriggerChimeraSplit(updatedUnits);
      if (splitCheck.didSplit) {
        updatedUnits = splitCheck.updatedUnits;
      }

      const crystalCheck = await checkAndTriggerCrystalDestruction(updatedUnits);
      if (crystalCheck.didTrigger) {
        updatedUnits = crystalCheck.updatedUnits;
      }

      setUsedPetSkillIds((prev) => [...prev, petSkill.id]);
      setActivePetSkill(null);
      setUnits(updatedUnits);
      setIsAnimatingAction(false);
      setTimeout(() => checkBattleStatusWithUnits(updatedUnits), 200);
      return;
    }

    // =========================================================================
    // STUNNED / COCOONED UNIT HANDLING
    // If the currently selected unit is stunned or cocooned, it cannot move, attack, or target skills.
    // Clicking another unit selects that unit; clicking an empty tile deselects.
    // =========================================================================
    const isSelectedUnitStunned = Boolean(
      selectedUnit &&
      selectedUnit.statusEffects?.some((e) => (e.type === 'stun' || e.type === 'dark_cocoon') && e.duration > 0)
    );

    if (isSelectedUnitStunned && selectedUnit) {
      if (clickedUnit) {
        if (clickedUnit.id === selectedUnit.id) {
          // Re-clicked the stunned/cocooned unit itself: show feedback and keep selected
          soundManager.playSelect();
          const isCocoon = selectedUnit.statusEffects?.some((e) => e.type === 'dark_cocoon' && e.duration > 0);
          addFloatingNumber(selectedUnit.x, selectedUnit.y, isCocoon ? '🕸️ Preso no Casulo!' : 'Atordoado!', 'status', isCocoon ? '#581C87' : '#FACC15');
          return;
        }
        // Clicked another unit: seamlessly select that unit
        setSelectedUnitId(clickedUnit.id);
        setSelectedAction('none');
        setActiveSkill(null);
        setDamagePreview(null);
        setTargetTeleportPoint(null);
        setTargetAoEPoint(null);
        setTargetUnitId(null);
        soundManager.playSelect();
        if (clickedUnit.statusEffects?.some((e) => e.type === 'stun' && e.duration > 0)) {
          addFloatingNumber(clickedUnit.x, clickedUnit.y, 'Atordoado!', 'status', '#FACC15');
        }
        return;
      } else {
        // Clicked any empty tile or ground: deselect the stunned unit
        setSelectedUnitId(null);
        setSelectedAction('none');
        setActiveSkill(null);
        setDamagePreview(null);
        setTargetTeleportPoint(null);
        setTargetAoEPoint(null);
        setTargetUnitId(null);
        return;
      }
    }

    // Movement execution
    if (selectedAction === 'move' && selectedUnit && selectedUnit.faction === 'player' && !selectedUnit.hasMoved) {
      const isReachable = reachableTiles.some((t) => t.x === x && t.y === y);
      if (isReachable && !clickedUnit) {
        if (!timePortalSpawnedRef.current) {
          hasPlayerActedInStage1Ref.current = true;
        }
        setIsAnimatingAction(true);
        const fromX = selectedUnit.x;
        const fromY = selectedUnit.y;
        if (boardRef.current) {
          await boardRef.current.playMoveAnimation(selectedUnit.id, fromX, fromY, x, y);
        }

        const elecEffect = selectedUnit.statusEffects?.find((e) => e.type === 'electrified' && e.duration > 0);
        let updatedHp = selectedUnit.currentHp;
        let unitDead = false;

        if (elecEffect) {
          const path = getPathTo({ x: fromX, y: fromY }, { x, y }, grid, units, selectedUnit.faction);
          const steps = path.length > 0 ? path.length : Math.max(1, Math.abs(x - fromX) + Math.abs(y - fromY));
          const dmgPerTile = Math.max(1, Math.round(selectedUnit.maxHp * ((elecEffect.value || 1) / 100)));
          const totalDmg = dmgPerTile * steps;
          updatedHp = Math.max(0, selectedUnit.currentHp - totalDmg);
          unitDead = updatedHp === 0;

          soundManager.playMagicSpell();
          addFloatingNumber(x, y, `-${totalDmg} Choque (${steps}x)`, 'status', '#FACC15');

          if (unitDead) {
            soundManager.playDeath();
            if (boardRef.current) {
              await boardRef.current.playDeathAnimation(selectedUnit.id);
            }
          }
        }

        // Névoa Asfixiante do Leviatã: causa dano a quem encostar nela
        const targetTile = grid[y]?.[x];
        if (targetTile?.mistTurns && targetTile.mistTurns > 0 && !unitDead) {
          const freshLeviathan = units.find((u) => u.monsterTypeId === 'leviata_vazio' && !u.isDead);
          const mistDmg = Math.max(1, Math.round((freshLeviathan?.mag || 69) * 0.5));
          updatedHp = Math.max(0, updatedHp - mistDmg);
          unitDead = updatedHp === 0;
          addFloatingNumber(x, y, `-${mistDmg} Névoa Asfixiante!`, 'status', '#38BDF8');
          if (unitDead) {
            soundManager.playDeath();
            if (boardRef.current) {
              await boardRef.current.playDeathAnimation(selectedUnit.id);
            }
          }
        }

        // Centro do Tornado de Água: se pisar no centro, recebe 220% de dano mágico
        if (waterTornadoActive && waterTornadoCenter && x === waterTornadoCenter.x && y === waterTornadoCenter.y && !unitDead) {
          const freshLeviathan = units.find((u) => u.monsterTypeId === 'leviata_vazio' && !u.isDead);
          const centerDmg = Math.max(1, Math.round((freshLeviathan?.mag || 69) * 2.20));
          updatedHp = Math.max(0, updatedHp - centerDmg);
          unitDead = updatedHp === 0;
          addFloatingNumber(x, y, `-${centerDmg} Centro do Tornado (220%)!`, 'magical', '#0284C7');
          soundManager.playMagicSpell();
          if (unitDead) {
            soundManager.playDeath();
            if (boardRef.current) {
              await boardRef.current.playDeathAnimation(selectedUnit.id);
            }
          }
        }

        const movedDistance = Math.abs(x - fromX) + Math.abs(y - fromY);
        let centaurBonus = 0;
        if (selectedUnit.lineageCentaurCharge) {
          centaurBonus = (selectedUnit.centaurMovedTilesThisTurn || 0) + movedDistance;
          addFloatingNumber(x, y, `+${centaurBonus * 5}% Dano (Carga Centauro)`, 'status', '#D97706');
        }
        let nextCavalryMomentum = selectedUnit.cavalryMomentumTiles || 0;
        if (isCavalryKnight(selectedUnit) && movedDistance > 0) {
          nextCavalryMomentum = Math.min(MAX_CAVALRY_MOMENTUM_TILES, nextCavalryMomentum + movedDistance);
          const momentumPct = getCavalryMomentumPercent({ ...selectedUnit, cavalryMomentumTiles: nextCavalryMomentum });
          addFloatingNumber(x, y, `🐎 +${momentumPct}% Ímpeto de Galope!`, 'status', '#38BDF8');
        }

        let nextShinobiGlitchMeter = selectedUnit.glitchMeter || 0;
        let shinobiHitZeroFpsOnMove = false;
        let shinobiZeroFpsMoveExtraAction = false;
        if (isShinobiRuptura(selectedUnit) && movedDistance > 0 && !unitDead) {
          const isInOverclock = (selectedUnit.overclockActionsLeft || 0) > 0;
          if (!isInOverclock) {
            const gain = movedDistance * SHINOBI_MOVE_GLITCH_PER_TILE;
            const res = addShinobiGlitch(nextShinobiGlitchMeter, gain);
            nextShinobiGlitchMeter = res.nextMeter;
            shinobiHitZeroFpsOnMove = res.hitZeroFps;
            if (shinobiHitZeroFpsOnMove) {
              soundManager.playUpgrade();
              addFloatingNumber(x, y, '⚡ 0 FPS ATINGIDO! Skill AWAKENED + Esquiva!', 'status', '#EC4899');
              if (selectedUnit.hasAttacked && selectedUnit.glitchZeroFpsTriggeredTurn !== turnNumberRef.current) {
                shinobiZeroFpsMoveExtraAction = true;
                addFloatingNumber(x, y, '⏱️ 0 FPS: +1 Ação Extra!', 'status', '#22D3EE');
              }
            } else if (gain > 0 && nextShinobiGlitchMeter > (selectedUnit.glitchMeter || 0)) {
              addFloatingNumber(x, y, `⚡ +${gain}% Glitch (${nextShinobiGlitchMeter}%)`, 'status', '#22D3EE');
            }
          }
        }

        if (!isTrainingMode && movedDistance > 0) {
          setProgress((prev) => {
            const prevStats = prev.lineageQuestStats || {};
            let p = {
              ...prev,
              lineageQuestStats: {
                ...prevStats,
                tilesMoved: (prevStats.tilesMoved || 0) + movedDistance,
              },
            };
            const newLineages = checkLineageUnlockQuests(p);
            if (newLineages.length > 0) {
              p = {
                ...p,
                unlockedLineages: Array.from(new Set([...(p.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
              };
              setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
            }
            progressRef.current = p;
            savePlayerProgress(p);
            return p;
          });
        }

        let updatedMoveEffects = selectedUnit.statusEffects || [];
        if (shinobiHitZeroFpsOnMove && !unitDead) {
          const existingDodge = updatedMoveEffects.find((e) => e.type === 'dodge_counter' && e.duration > 0);
          if (!existingDodge) {
            updatedMoveEffects = [
              ...updatedMoveEffects.filter((e) => e.type !== 'dodge_counter'),
              { type: 'dodge_counter', duration: 1, value: 120, appliedTurn: turnNumberRef.current },
            ];
          }
        }
        if (targetTile?.clockZoneTurns && targetTile.clockZoneTurns > 0 && !unitDead) {
          updatedMoveEffects = [
            ...updatedMoveEffects.filter((e) => e.type !== 'buff_mov'),
            { type: 'buff_mov', duration: 2, value: 2, appliedTurn: turnNumberRef.current },
          ];
          addFloatingNumber(x, y, '⏳ Zona Relógio (+2 Mov)!', 'status', '#FBBF24');
        }

        setUnits((prev) =>
          prev.map((u) =>
            u.id === selectedUnit.id
              ? {
                ...u,
                x,
                y,
                hasMoved: shinobiZeroFpsMoveExtraAction ? false : true,
                hasAttacked: shinobiZeroFpsMoveExtraAction ? false : u.hasAttacked,
                currentHp: updatedHp,
                isDead: unitDead,
                statusEffects: updatedMoveEffects,
                centaurMovedTilesThisTurn: selectedUnit.lineageCentaurCharge ? centaurBonus : u.centaurMovedTilesThisTurn,
                cavalryMomentumTiles: isCavalryKnight(selectedUnit) ? nextCavalryMomentum : u.cavalryMomentumTiles,
                glitchMeter: isShinobiRuptura(selectedUnit) ? nextShinobiGlitchMeter : u.glitchMeter,
                glitchZeroFpsTriggeredTurn: shinobiZeroFpsMoveExtraAction ? turnNumberRef.current : u.glitchZeroFpsTriggeredTurn,
              }
              : u
          )
        );
        setSelectedAction('none');
        soundManager.playStep();
        setIsAnimatingAction(false);

        if (grid[y]?.[x]?.obstacle === 'time_portal' && !unitDead) {
          soundManager.playUpgrade();
          soundManager.playMagicSpell();
          addFloatingNumber(x, y, '⏳ Entrando na Fenda do Tempo!', 'status', '#EF4444');
          setTimeout(() => {
            startLevel(101);
          }, 500);
        }
        return;
      }
    }

    // ATTACKING THE PEDESTAL TO REVEAL THE PROPHECY
    if (
      isPedestalTile &&
      selectedUnit &&
      selectedUnit.faction === 'player' &&
      !selectedUnit.hasAttacked &&
      !selectedUnit.statusEffects?.some((e) => e.type === 'stun' && e.duration > 0) &&
      (selectedAction === 'attack' || !!activeSkill)
    ) {
      const isTargetTileValid = attackableTiles.some((pt) => pt.x === x && pt.y === y);
      if (isTargetTileValid) {
        setIsAnimatingAction(true);
        const skill = activeSkill || undefined;
        setSelectedAction('none');
        setActiveSkill(null);
        setTargetUnitId(null);
        setDamagePreview(null);
        setTargetTeleportPoint(null);
        setTargetAoEPoint(null);

        if (skill && skill.damageType === 'magical') {
          soundManager.playMagicSpell();
        } else {
          soundManager.playPhysicalAttack();
        }

        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, 'pedestal', skill?.damageType || 'physical', 0, skill);
        }

        soundManager.playUpgrade();
        addFloatingNumber(0, 0, 'Ressonância do Vazio!', 'status', '#C77DFF');

        setUnits((prev) =>
          prev.map((u) => {
            if (u.id === selectedUnit.id) {
              const updatedSkills = u.skills.map((s) =>
                skill && s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s
              );
              return {
                ...u,
                hasAttacked: true,
                skills: updatedSkills,
                alchemistMixtures: !skill ? consumeAlchemistMixturesAttack(u.alchemistMixtures) : u.alchemistMixtures,
              };
            }
            return u;
          })
        );

        setHasPedestalBeenStruck(true);
        setShowSecretRiddle(true);
        setIsAnimatingAction(false);
        return;
      }
    }

    // Attack / Skill targeting execution
    if (selectedUnit && selectedUnit.faction === 'player' && !selectedUnit.hasAttacked) {
      // Empty-tile targeting (e.g. Teleporte Místico, Invocações, Barris de Pólvora, Atropelamento do Cavaleiro)
      if (activeSkill && (activeSkill.isTeleport || activeSkill.targetType === 'empty_tile')) {
        const isTargetTileValid = attackableTiles.some((pt) => pt.x === x && pt.y === y);
        if (isTargetTileValid && !clickedUnit) {
          setTargetTeleportPoint({ x, y });
          setTargetAoEPoint(null);
          if (activeSkill.isTrampleCharge) {
            const pathPts = getTramplePathTiles({ x: selectedUnit.x, y: selectedUnit.y }, { x, y });
            const endPts =
              activeSkill.trampleEndAoeRadius && activeSkill.trampleEndAoeRadius > 0
                ? getAoETiles({ x, y }, activeSkill.trampleEndAoeRadius, grid[0].length, grid.length, 'circle', null)
                : [];
            const allHitPts = [...pathPts, ...endPts];
            const trampledEnemies = units.filter(
              (u) =>
                u.faction === 'enemy' &&
                !u.isDead &&
                allHitPts.some((pt) => pt.x === u.x && pt.y === u.y)
            );
            const chargeDist = Math.abs(x - selectedUnit.x) + Math.abs(y - selectedUnit.y);
            const boostedAttacker: Unit = isCavalryKnight(selectedUnit)
              ? {
                ...selectedUnit,
                cavalryMomentumTiles: Math.min(
                  MAX_CAVALRY_MOMENTUM_TILES,
                  (selectedUnit.cavalryMomentumTiles || 0) + chargeDist
                ),
              }
              : selectedUnit;
            const sampleTarget = trampledEnemies[0] || selectedUnit;
            const preview = getDamagePreview(boostedAttacker, sampleTarget, activeSkill, units);
            preview.isGroundTarget = true;
            preview.groundTargetPoint = { x, y };
            preview.aoeTargetsCount = trampledEnemies.length;
            preview.trampleTargetsCount = trampledEnemies.length;
            preview.cavalryMomentumPercent = getCavalryMomentumPercent(boostedAttacker);
            preview.isCantoSkill = Boolean(activeSkill.grantsCantoMove);
            if (trampledEnemies.length === 0) {
              preview.minDamage = 0;
              preview.maxDamage = 0;
              preview.avgDamage = 0;
              preview.isKillLikely = false;
            }
            setDamagePreview(preview);
            setTargetUnitId(sampleTarget.id);
            soundManager.playSelect();
            return;
          }
          const preview: DamagePreview = {
            attacker: selectedUnit,
            target: selectedUnit,
            skill: activeSkill,
            minDamage: 0,
            maxDamage: 0,
            avgDamage: 0,
            targetCurrentHp: selectedUnit.currentHp,
            targetHpAfterMin: selectedUnit.currentHp,
            targetHpAfterMax: selectedUnit.currentHp,
            isKillLikely: false,
            damageType: activeSkill.placesBarrelVariant ? 'physical' : 'healing',
            isFreeActionSkill: Boolean(activeSkill.isFreeAction),
          };
          setDamagePreview(preview);
          setTargetUnitId(selectedUnit.id);
          soundManager.playSelect();
          return;
        }
      }

      // Corpse targeting (e.g. Ressurreição Cadavérica)
      if (activeSkill && (activeSkill.targetType === 'corpse' || activeSkill.summonType === 'corpse_skeleton')) {
        const isTargetTileValid = attackableTiles.some((pt) => pt.x === x && pt.y === y);
        if (isTargetTileValid) {
          const deadMonster = units.find((u) => u.faction === 'enemy' && u.isDead && !u.corpseConsumed && u.x === x && u.y === y);
          if (deadMonster) {
            setTargetTeleportPoint({ x, y });
            setTargetAoEPoint(null);
            const preview: DamagePreview = {
              attacker: selectedUnit,
              target: deadMonster,
              skill: activeSkill,
              minDamage: 0,
              maxDamage: 0,
              avgDamage: 0,
              targetCurrentHp: 0,
              targetHpAfterMin: 1,
              targetHpAfterMax: 1,
              isKillLikely: false,
              damageType: 'healing',
            };
            setDamagePreview(preview);
            setTargetUnitId(deadMonster.id);
            soundManager.playSelect();
            return;
          }
        }
      }

      // isTargeting determined by action or activeSkill
      const targetType = activeSkill ? activeSkill.targetType : 'enemy';

      // Self-targeting skill or Ally-targeting skill clicked directly on self
      if (
        activeSkill &&
        (targetType === 'self' || (targetType === 'ally' && activeSkill.rangeMin <= 0)) &&
        x === selectedUnit.x &&
        y === selectedUnit.y
      ) {
        setTargetTeleportPoint(null);
        setTargetAoEPoint({ x: selectedUnit.x, y: selectedUnit.y });
        const preview = getDamagePreview(selectedUnit, selectedUnit, activeSkill);
        preview.isGroundTarget = false;
        preview.groundTargetPoint = undefined;

        if (activeSkill.aoeRadius > 0) {
          const origin = { x: selectedUnit.x, y: selectedUnit.y };
          const hitTiles = getAoETiles(
            origin,
            activeSkill.aoeRadius,
            grid[0].length,
            grid.length,
            activeSkill.aoeType || 'circle',
            origin
          );
          preview.aoeTargetsCount = units.filter(
            (u) =>
              u.faction === (activeSkill.damageType === 'healing' ? 'player' : 'enemy') &&
              !u.isDead &&
              hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
          ).length;
        }

        setDamagePreview(preview);
        setTargetUnitId(selectedUnit.id);
        soundManager.playSelect();
        return;
      }

      // AoE Skill Targeting (any slot in attackableTiles: empty ground, occupied by an ally, or occupied by an enemy)
      // Nota: Canhão Humano & Barril clicado diretamente em um aliado usa o modo de lançamento de aliado (single-target)
      const isCanhaoHumanoAllyClick =
        activeSkill?.id === 'canhao_colossal' &&
        clickedUnit &&
        clickedUnit.faction === 'player' &&
        !isPowderBarrelUnit(clickedUnit) &&
        clickedUnit.id !== selectedUnit.id;

      const isAoESkill = Boolean(
        activeSkill &&
        !isCanhaoHumanoAllyClick &&
        activeSkill.targetType !== 'self' &&
        (activeSkill.aoeRadius > 0 || activeSkill.canTargetGround)
      );

      if (isAoESkill && activeSkill) {
        const isTargetTileValid = attackableTiles.some((pt) => pt.x === x && pt.y === y);
        if (isTargetTileValid) {
          const matchFaction = activeSkill.targetType === 'ally' ? 'player' : 'enemy';
          const aoeType = activeSkill.aoeType || 'circle';
          const origin = { x: selectedUnit.x, y: selectedUnit.y };
          const hitTiles = activeSkill.aoeRadius > 0
            ? getAoETiles({ x, y }, activeSkill.aoeRadius, grid[0].length, grid.length, aoeType, origin)
            : [{ x, y }];

          const affectedTargets = units.filter(
            (u) =>
              !isPowderBarrelUnit(u) &&
              (activeSkill.targetType === 'any' || u.faction === matchFaction) &&
              !u.isDead &&
              hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
          );

          const barrelsInAoE = activeSkill.detonatesAllBarrels
            ? units.filter((u) => !u.isDead && isPowderBarrelUnit(u))
            : units.filter(
              (u) => !u.isDead && isPowderBarrelUnit(u) && hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
            );

          const canCastOnEmptyGround = Boolean(
            activeSkill.createsObstacle ||
            activeSkill.createsClockZoneTurns ||
            activeSkill.placesBarrelCount ||
            activeSkill.detonatesAllBarrels ||
            activeSkill.spawnsBarrelsAfterAoE
          );

          if (affectedTargets.length > 0 || barrelsInAoE.length > 0 || canCastOnEmptyGround) {
            setTargetTeleportPoint(null);
            setTargetAoEPoint({ x, y });

            // Determine primary target for preview and resolution
            let primaryTarget: Unit;
            if (clickedUnit && (affectedTargets.some((u) => u.id === clickedUnit.id) || isPowderBarrelUnit(clickedUnit))) {
              primaryTarget = clickedUnit;
            } else if (affectedTargets.length > 0) {
              primaryTarget = affectedTargets[0];
            } else if (barrelsInAoE.length > 0) {
              primaryTarget = barrelsInAoE[0];
            } else {
              primaryTarget = selectedUnit;
            }

            const preview = getDamagePreview(selectedUnit, primaryTarget, activeSkill, units);
            preview.aoeTargetsCount = affectedTargets.length;
            preview.isGroundTarget = !clickedUnit || primaryTarget.id !== clickedUnit.id;
            preview.groundTargetPoint = { x, y };
            preview.cavalryMomentumPercent = getCavalryMomentumPercent(
              selectedUnit,
              activeSkill.teleportToTarget ? Math.max(0, Math.abs(x - selectedUnit.x) + Math.abs(y - selectedUnit.y) - 1) : 0
            );
            preview.isCantoSkill = Boolean(activeSkill.grantsCantoMove);

            if (barrelsInAoE.length > 0) {
              const chainPrev = previewBarrelChain(
                units,
                barrelsInAoE.map((b) => b.id),
                selectedUnit,
                grid[0].length,
                grid.length,
                activeSkill.barrelChainRangeOverride || DEFAULT_BARREL_CHAIN_RANGE,
                activeSkill.barrelChainBonusDamagePercent || 0
              );
              preview.barrelChainCount = chainPrev.chainBarrels.length;
              preview.barrelEstimatedDamage = chainPrev.estimatedDamage;
              preview.barrelEnemiesInBlast = chainPrev.enemiesHitIds.length;
            }

            setDamagePreview(preview);
            setTargetUnitId(primaryTarget.id);
            soundManager.playSelect();
            return;
          } else {
            addFloatingNumber(x, y, 'Nenhum alvo ao redor!', 'status', '#A7B0C4');
            soundManager.playSelect();
            return;
          }
        }
      }

      // Single-target Unit targeting (Enemy, Ally or Any)
      if (clickedUnit) {
        const isEnemyInvisible = clickedUnit.faction === 'enemy' && clickedUnit.statusEffects?.some((e) => e.type === 'invisible' && e.duration > 0);
        const isInvocadorSummonOnlySkill =
          selectedUnit.className === 'invocador' &&
          (activeSkill?.id === 'sacrificio_explosivo' || activeSkill?.id === 'transfusao_vital');
        const isArtificeTowerOnlySkill = isArtificeTowerUpgradeSkill(activeSkill?.id);

        if (isInvocadorSummonOnlySkill && clickedUnit.faction === 'player' && !clickedUnit.isSummoned) {
          addFloatingNumber(clickedUnit.x, clickedUnit.y, 'Afeta apenas invocações!', 'status', '#EF4444');
          soundManager.playSelect();
          return;
        }
        if (isArtificeTowerOnlySkill && clickedUnit.faction === 'player' && !isArtificeConstruct(clickedUnit)) {
          addFloatingNumber(clickedUnit.x, clickedUnit.y, 'Afeta apenas torres/construtos do Artífice!', 'status', '#EF4444');
          soundManager.playSelect();
          return;
        }

        const isClickedBarrel = isPowderBarrelUnit(clickedUnit);
        const isFactionValid =
          (targetType === 'enemy' && (clickedUnit.faction === 'enemy' || isClickedBarrel)) ||
          (targetType === 'ally' &&
            clickedUnit.faction === 'player' &&
            !isClickedBarrel &&
            (!isInvocadorSummonOnlySkill || clickedUnit.isSummoned) &&
            (!isArtificeTowerOnlySkill || isArtificeConstruct(clickedUnit))) ||
          targetType === 'any';

        let isTargetTileValid = attackableTiles.some((pt) => pt.x === x && pt.y === y);

        // AUTO-ATTACK ASSIST: If player has a hero selected (none or move mode) and directly clicks an enemy or barrel in basic attack range:
        if (!isTargetTileValid && !activeSkill && (clickedUnit.faction === 'enemy' || isClickedBarrel)) {
          const defaultRangeMin = 1;
          let defaultRangeMax = selectedUnit.range || 1;
          if (selectedUnit.alchemistMixtures?.length) {
            selectedUnit.alchemistMixtures.forEach((m) => {
              if (m.rangeBonus) defaultRangeMax += m.rangeBonus;
            });
          }
          const validAttackTiles = getAttackableTiles(
            { x: selectedUnit.x, y: selectedUnit.y },
            defaultRangeMin,
            defaultRangeMax,
            grid[0]?.length || 0,
            grid.length
          );
          if (validAttackTiles.some((pt) => pt.x === x && pt.y === y)) {
            setSelectedAction('attack');
            isTargetTileValid = true;
          }
        }

        if (!isEnemyInvisible && isTargetTileValid && isFactionValid) {
          setTargetTeleportPoint(null);
          setTargetAoEPoint({ x: clickedUnit.x, y: clickedUnit.y });
          const effectiveSkill = activeSkill || undefined;
          const extraChargeTiles =
            effectiveSkill?.teleportToTarget && isCavalryKnight(selectedUnit)
              ? Math.max(0, Math.abs(clickedUnit.x - selectedUnit.x) + Math.abs(clickedUnit.y - selectedUnit.y) - 1)
              : 0;
          const previewAttacker: Unit =
            extraChargeTiles > 0
              ? {
                ...selectedUnit,
                cavalryMomentumTiles: Math.min(
                  MAX_CAVALRY_MOMENTUM_TILES,
                  (selectedUnit.cavalryMomentumTiles || 0) + extraChargeTiles
                ),
              }
              : selectedUnit;
          const preview = getDamagePreview(previewAttacker, clickedUnit, effectiveSkill, units);
          preview.isGroundTarget = false;
          preview.groundTargetPoint = undefined;
          preview.cavalryMomentumPercent = getCavalryMomentumPercent(previewAttacker);
          preview.isCantoSkill = Boolean(effectiveSkill?.grantsCantoMove);
          preview.isAllyMountRescueSkill = Boolean(effectiveSkill?.isAllyMountRescue);
          if (isClickedBarrel) {
            const chainPrev = previewBarrelChain(
              units,
              [clickedUnit.id],
              selectedUnit,
              grid[0].length,
              grid.length,
              effectiveSkill?.barrelChainRangeOverride || DEFAULT_BARREL_CHAIN_RANGE,
              effectiveSkill?.barrelChainBonusDamagePercent || 0
            );
            preview.barrelChainCount = chainPrev.chainBarrels.length;
            preview.barrelEstimatedDamage = chainPrev.estimatedDamage;
            preview.barrelEnemiesInBlast = chainPrev.enemiesHitIds.length;
          }
          if (!effectiveSkill) {
            const alchSummary = getAlchemistMixtureSummary(selectedUnit);
            if (alchSummary.aoeRadius > 0) {
              const hitTiles = getAoETiles(
                { x: clickedUnit.x, y: clickedUnit.y },
                alchSummary.aoeRadius,
                grid[0].length,
                grid.length,
                'circle',
                { x: selectedUnit.x, y: selectedUnit.y }
              );
              preview.aoeTargetsCount = units.filter(
                (u) =>
                  u.faction === 'enemy' &&
                  !u.isDead &&
                  hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
              ).length;
            }
          }

          setDamagePreview(preview);
          setTargetUnitId(clickedUnit.id);
          soundManager.playSelect();
          return;
        }

        // If player clicked an enemy while actively aiming an attack or skill, but target is out of range:
        if (clickedUnit.faction === 'enemy' && (selectedAction === 'attack' || !!activeSkill)) {
          soundManager.playSelect();
          if (isEnemyInvisible) {
            addFloatingNumber(clickedUnit.x, clickedUnit.y, 'Inimigo Invisível!', 'status', '#8B5CF6');
          } else if (activeSkill) {
            addFloatingNumber(clickedUnit.x, clickedUnit.y, 'Fora do alcance da habilidade!', 'status', '#F87171');
          } else if (!selectedUnit.hasMoved) {
            addFloatingNumber(clickedUnit.x, clickedUnit.y, 'Aproxime-se para atacar!', 'status', '#FACC15');
          } else {
            addFloatingNumber(clickedUnit.x, clickedUnit.y, 'Alvo fora de alcance!', 'status', '#F87171');
          }
          // PREVENT accidental hero deselection!
          return;
        }
      }
    }

    // Inspecting or clicking pedestal directly (Level 10)
    if (isPedestalTile && !clickedUnit) {
      if (hasPedestalBeenStruck) {
        setRiddleType('astaroth');
        setShowSecretRiddle(true);
        soundManager.playSelect();
      } else {
        soundManager.playSelect();
        addFloatingNumber(0, 0, 'Inscrição rúnica na pedra...', 'status', '#A7B0C4');
      }
      return;
    }

    // Inspecting or clicking elemental crystals (Level 25 - Omnimago Riddle)
    const currentObstacle = grid[y]?.[x]?.obstacle;
    const isElementalCrystal =
      currentLevel?.id === 25 &&
      (currentObstacle === 'crystal_fire' ||
        currentObstacle === 'crystal_ice' ||
        currentObstacle === 'crystal_wind' ||
        currentObstacle === 'crystal_lightning');

    if (isElementalCrystal && !clickedUnit) {
      const crystalType = currentObstacle as string;
      const crystalMeta: Record<string, { name: string; color: string }> = {
        crystal_fire: { name: 'Fogo Primordial', color: '#EF4444' },
        crystal_ice: { name: 'Gelo Ancestral', color: '#38BDF8' },
        crystal_wind: { name: 'Vento Ciclônico', color: '#10B981' },
        crystal_lightning: { name: 'Raio Fulminante', color: '#FACC15' },
      };
      const info = crystalMeta[crystalType] || { name: 'Magia Elemental', color: '#D946EF' };

      soundManager.playMagicSpell();

      setActivatedElementalCrystals((prev) => {
        const next = Array.from(new Set([...prev, crystalType]));
        if (next.length === 4) {
          soundManager.playUpgrade();
          addFloatingNumber(x, y, 'Você sente um fio de magia elemental fluir até você... (4/4)!', 'status', info.color);
          setTimeout(() => {
            setRiddleType('omnimago');
            setShowSecretRiddle(true);
          }, 600);
        } else {
          soundManager.playSelect();
          const count = next.length;
          addFloatingNumber(x, y, `Você sente um fio de magia elemental fluir até você... (${count}/4)`, 'status', info.color);
        }
        return next;
      });
      return;
    }

    // Entering or inspecting the Red Time Portal in Stage 1
    if (currentObstacle === 'time_portal' && !clickedUnit) {
      if (selectedUnit && selectedUnit.faction === 'player' && !selectedUnit.hasMoved) {
        const canReachPortal = getReachableTiles(selectedUnit, grid, units).some((pt) => pt.x === x && pt.y === y);
        if (canReachPortal) {
          setIsAnimatingAction(true);
          if (boardRef.current) {
            await boardRef.current.playMoveAnimation(selectedUnit.id, selectedUnit.x, selectedUnit.y, x, y);
          }
          setUnits((prev) =>
            prev.map((u) => (u.id === selectedUnit.id ? { ...u, x, y, hasMoved: true } : u))
          );
          soundManager.playUpgrade();
          soundManager.playMagicSpell();
          addFloatingNumber(x, y, '⏳ Entrando na Fenda do Tempo!', 'status', '#EF4444');
          setIsAnimatingAction(false);
          setTimeout(() => {
            startLevel(101);
          }, 500);
          return;
        } else {
          soundManager.playSelect();
          addFloatingNumber(x, y, '🌀 Aproxime-se para entrar no Portal Temporal!', 'status', '#EF4444');
          return;
        }
      }
      soundManager.playSelect();
      addFloatingNumber(x, y, '🌀 Portal do Tempo: Mova qualquer herói até aqui!', 'status', '#EF4444');
      return;
    }

    // Select / Deselect unit (Barris de Pólvora não são selecionáveis como heróis controláveis)
    if (clickedUnit && isPowderBarrelUnit(clickedUnit)) {
      soundManager.playSelect();
      const meta = getBarrelVariantMeta(clickedUnit.barrelVariant);
      addFloatingNumber(clickedUnit.x, clickedUnit.y, `${meta.emoji} ${meta.name}: Atire ou chute para detonar!`, 'status', meta.color);
      return;
    }

    if (clickedUnit && !(clickedUnit.faction === 'enemy' && clickedUnit.statusEffects?.some((e) => e.type === 'invisible' && e.duration > 0))) {
      setSelectedUnitId(clickedUnit.id);
      setSelectedAction('none');
      setActiveSkill(null);
      setDamagePreview(null);
      setTargetTeleportPoint(null);
      setTargetAoEPoint(null);
      setTargetUnitId(null);
      soundManager.playSelect();
      if (clickedUnit.statusEffects?.some((e) => (e.type === 'stun' || e.type === 'dark_cocoon') && e.duration > 0)) {
        const isCocoon = clickedUnit.statusEffects?.some((e) => e.type === 'dark_cocoon' && e.duration > 0);
        addFloatingNumber(clickedUnit.x, clickedUnit.y, isCocoon ? '🕸️ Preso no Casulo!' : 'Atordoado!', 'status', isCocoon ? '#581C87' : '#FACC15');
      }
    } else {
      setSelectedUnitId(null);
      setSelectedAction('none');
      setActiveSkill(null);
      setDamagePreview(null);
      setTargetTeleportPoint(null);
      setTargetAoEPoint(null);
      setTargetUnitId(null);
    }
  };

  // SEGREDO DA FASE 5: Andar para fora do mapa em direção ao pixel corrompido (Glitch)
  const handleStage5GlitchClick = async () => {
    if (isAnimatingAction || isDailyMode || isTrainingMode || currentLevel?.id !== 5) return;
    if (phase !== 'player_turn') {
      soundManager.playSelect();
      addFloatingNumber(9, 0, '⚡ [ERRO 0x05] Inicie a batalha e aproxime um herói do canto!', 'status', '#EC4899');
      return;
    }

    const exitX = (grid[0]?.length || 10) - 1; // 9
    const exitY = 0;

    if (
      !selectedUnit ||
      selectedUnit.faction !== 'player' ||
      selectedUnit.isDead ||
      isPowderBarrelUnit(selectedUnit)
    ) {
      soundManager.playSelect();
      addFloatingNumber(exitX, exitY, '⚡ [ERRO 0x05] Selecione um herói perto do canto (9,0) e ande para fora!', 'status', '#06B6D4');
      return;
    }

    const isStunned = selectedUnit.statusEffects?.some((e) => (e.type === 'stun' || e.type === 'dark_cocoon') && e.duration > 0);
    if (isStunned) {
      addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Atordoado!', 'status', '#FACC15');
      return;
    }

    const distToExit = Math.abs(selectedUnit.x - exitX) + Math.abs(selectedUnit.y - exitY);
    const canReachExit =
      distToExit <= 1 ||
      (!selectedUnit.hasMoved &&
        getReachableTiles(selectedUnit, grid, units).some((pt) => pt.x === exitX && pt.y === exitY));

    if (!canReachExit) {
      soundManager.playSelect();
      addFloatingNumber(exitX, exitY, '⚡ [ERRO 0x05] Aproxime-se do canto superior direito para sair do mapa!', 'status', '#EC4899');
      return;
    }

    setIsAnimatingAction(true);
    setSelectedAction('none');
    setActiveSkill(null);
    setDamagePreview(null);
    setTargetUnitId(null);
    setTargetAoEPoint(null);
    setTargetTeleportPoint(null);

    if (boardRef.current) {
      if (selectedUnit.x !== exitX || selectedUnit.y !== exitY) {
        await boardRef.current.playMoveAnimation(selectedUnit.id, selectedUnit.x, selectedUnit.y, exitX, exitY);
      }
      // Herói ultrapassa o limite do mapa e toca o pixel corrompido!
      await boardRef.current.playMoveAnimation(selectedUnit.id, exitX, exitY, exitX + 1.45, exitY);
    }

    soundManager.playUpgrade();
    soundManager.playMagicSpell();
    addFloatingNumber(exitX, exitY, '⚡ ERRO 0x05 — FORA DO MAPA!', 'status', '#06B6D4');

    setIsGlitchVisualActive(true);
    setIsGlitchRiftBannerActive(true);
    if (glitchVisualTimerRef.current) clearTimeout(glitchVisualTimerRef.current);
    if (glitchRiftBannerTimerRef.current) clearTimeout(glitchRiftBannerTimerRef.current);
    glitchVisualTimerRef.current = setTimeout(() => setIsGlitchVisualActive(false), 3500);
    glitchRiftBannerTimerRef.current = setTimeout(() => setIsGlitchRiftBannerActive(false), 3800);

    setIsAnimatingAction(false);
    setTimeout(() => {
      startLevel(201);
    }, 1350);
  };

  // CANHONEIRO: Resolvedor central de Detonação de Barris de Pólvora & Reação em Cadeia (BFS)
  const detonateBarrelChain = async (
    initialBarrelIds: string[],
    startingUnits: Unit[],
    caster: Unit,
    options?: {
      triggerSkill?: Skill;
      extraBonusPercent?: number;
      chainRange?: number;
      propagateStatus?: StatusEffect[];
      propagateIgnoresShield?: boolean;
      propagateKnockback?: number;
    }
  ): Promise<{
    updatedUnits: Unit[];
    totalDmgDone: number;
    totalKills: number;
    killedMonsterTypeIds: string[];
    statusInflictedCount: number;
    enemiesPushedCount: number;
    barrelsDetonated: number;
  }> => {
    let workingUnits = [...startingUnits];
    const gridW = grid[0]?.length || 0;
    const gridH = grid.length || 0;
    const chainRange = options?.chainRange || DEFAULT_BARREL_CHAIN_RANGE;
    const extraBonus = options?.extraBonusPercent || 0;

    const visited = new Set<string>();
    const queue: string[] = [];
    for (const id of initialBarrelIds) {
      if (!visited.has(id)) {
        visited.add(id);
        queue.push(id);
      }
    }

    let totalDmgDone = 0;
    let totalKills = 0;
    const killedMonsterTypeIds: string[] = [];
    let statusInflictedCount = 0;
    let enemiesPushedCount = 0;
    let barrelsDetonated = 0;
    const enemyBarrelHitCount = new Map<string, number>();
    const delayMult = progress.combatSpeed === 'fast' ? 0.5 : 1.0;

    while (queue.length > 0) {
      const barrelId = queue.shift()!;
      const barrel = workingUnits.find((u) => u.id === barrelId && !u.isDead && isPowderBarrelUnit(u));
      if (!barrel) continue;

      const chainIndex = barrelsDetonated;
      barrelsDetonated++;
      const meta = getBarrelVariantMeta(barrel.barrelVariant);
      const chainEscalation = Math.min(
        MAX_BARREL_CHAIN_ESCALATION_PERCENT,
        chainIndex * BARREL_CHAIN_ESCALATION_PERCENT
      );
      const chainBonusPct = chainEscalation + extraBonus;

      // Marca o barril como detonado imediatamente
      workingUnits = workingUnits.map((u) =>
        u.id === barrel.id ? { ...u, currentHp: 0, isDead: true, summonTurnsLeft: 0, statusEffects: [] } : u
      );

      if (chainIndex > 0) {
        await new Promise((r) => setTimeout(r, Math.round(140 * delayMult)));
      }

      soundManager.playPhysicalAttack();
      soundManager.playMagicSpell();

      const vfxSkill = buildBarrelExplosionVfxSkill(barrel, chainIndex);
      if (boardRef.current) {
        await boardRef.current.playAttackAnimation(
          caster.id,
          barrel.id,
          'physical',
          meta.blastRadius,
          vfxSkill,
          { x: barrel.x, y: barrel.y }
        );
        boardRef.current.playDeathAnimation(barrel.id);
      }

      addFloatingNumber(
        barrel.x,
        barrel.y,
        chainIndex === 0
          ? `${meta.emoji} BOOM!${extraBonus > 0 ? ` (+${extraBonus}%)` : ''}`
          : `💥 CADEIA x${chainIndex + 1}! (+${chainBonusPct}%)`,
        'physical',
        chainIndex > 0 ? '#FACC15' : meta.color
      );

      // Barril Gravitacional: puxa inimigos em raio 2 uma casa para o centro antes de causar dano
      if (meta.pullRadius && meta.pullRadius > 0) {
        const pullCandidates = workingUnits.filter(
          (u) =>
            u.faction === 'enemy' &&
            !u.isDead &&
            (u.x !== barrel.x || u.y !== barrel.y) &&
            Math.max(Math.abs(u.x - barrel.x), Math.abs(u.y - barrel.y)) <= meta.pullRadius!
        );
        for (const pe of pullCandidates) {
          const freshPe = workingUnits.find((u) => u.id === pe.id && !u.isDead);
          if (!freshPe) continue;
          const dx = barrel.x - freshPe.x;
          const dy = barrel.y - freshPe.y;
          let pX = 0;
          let pY = 0;
          if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) pX = Math.sign(dx);
          else if (dy !== 0) pY = Math.sign(dy);

          const nextX = freshPe.x + pX;
          const nextY = freshPe.y + pY;
          const inBounds = nextX >= 0 && nextX < gridW && nextY >= 0 && nextY < gridH;
          const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
          const isOccupied = inBounds && workingUnits.some((u) => !u.isDead && u.id !== freshPe.id && u.x === nextX && u.y === nextY);

          if (inBounds && isWalkable && !isOccupied) {
            if (boardRef.current) {
              await boardRef.current.playMoveAnimation(freshPe.id, freshPe.x, freshPe.y, nextX, nextY);
            }
            let pulledHp = freshPe.currentHp;
            const elecEff = (freshPe.statusEffects || []).find((e) => e.type === 'electrified' && e.duration > 0);
            if (elecEff && pulledHp > 0) {
              const elecDmg = Math.max(1, Math.round(freshPe.maxHp * ((elecEff.value || 2) / 100)));
              pulledHp = Math.max(0, pulledHp - elecDmg);
              totalDmgDone += elecDmg;
              addFloatingNumber(nextX, nextY, `-${elecDmg} Choque`, 'status', '#FACC15');
            }
            const pulledDead = pulledHp === 0;
            workingUnits = workingUnits.map((u) =>
              u.id === freshPe.id ? { ...u, x: nextX, y: nextY, currentHp: pulledHp, isDead: pulledDead } : u
            );
            addFloatingNumber(nextX, nextY, '🌀 Puxado!', 'status', '#C084FC');
            if (pulledDead) {
              totalKills++;
              if (freshPe.monsterTypeId) killedMonsterTypeIds.push(freshPe.monsterTypeId);
              soundManager.playDeath();
              if (boardRef.current) await boardRef.current.playDeathAnimation(freshPe.id);
            }
          }
        }
      }

      // Dano da explosão em área 3x3
      const blastTiles = getAoETiles({ x: barrel.x, y: barrel.y }, meta.blastRadius, gridW, gridH, 'circle', null);
      const effectivePower = (barrel.barrelPower || meta.defaultPower) * (1 + chainBonusPct / 100);
      const effectiveIgnoresShield = Boolean(meta.ignoresShield || options?.propagateIgnoresShield);
      const syntheticBlastSkill: Skill = {
        ...vfxSkill,
        power: effectivePower,
        defenseIgnoreRatio: meta.defenseIgnoreRatio,
        ignoresShield: effectiveIgnoresShield,
      };

      const enemiesInBlast = workingUnits.filter(
        (u) =>
          u.faction === 'enemy' &&
          !u.isDead &&
          blastTiles.some((pt) => pt.x === u.x && pt.y === u.y)
      );

      for (const enemy of enemiesInBlast) {
        const freshEnemy = workingUnits.find((u) => u.id === enemy.id && !u.isDead);
        if (!freshEnemy) continue;

        let curEffects = [...(freshEnemy.statusEffects || [])];
        const rolled = rollActualDamage(caster, freshEnemy, syntheticBlastSkill);
        const priorHitsOnEnemy = enemyBarrelHitCount.get(freshEnemy.id) || 0;
        enemyBarrelHitCount.set(freshEnemy.id, priorHitsOnEnemy + 1);
        const overlapScale = priorHitsOnEnemy > 0 ? BARREL_OVERLAP_DAMAGE_MULTIPLIER : 1;
        let dmg = freshEnemy.crystalsAlive ? 0 : Math.max(1, Math.round(rolled.finalDamage * overlapScale));

        if (freshEnemy.crystalsAlive) {
          addFloatingNumber(freshEnemy.x, freshEnemy.y, '🛡️ Imune pelos Cristais!', 'status', '#A855F7');
        } else if (dmg > 0) {
          if (effectiveIgnoresShield) {
            const hasSh = curEffects.some((e) => e.type === 'shield' && e.value > 0);
            if (hasSh) {
              addFloatingNumber(freshEnemy.x, freshEnemy.y, '🛡️⚡ Ignorou Escudo!', 'status', '#C084FC');
            }
          } else {
            const shieldIdx = curEffects.findIndex((e) => e.type === 'shield' && e.value > 0);
            if (shieldIdx >= 0) {
              const sh = curEffects[shieldIdx];
              const absorbed = Math.min(sh.value, dmg);
              dmg -= absorbed;
              const rem = sh.value - absorbed;
              if (rem > 0) curEffects[shieldIdx] = { ...sh, value: rem };
              else curEffects.splice(shieldIdx, 1);
              addFloatingNumber(freshEnemy.x, freshEnemy.y, `🛡️ -${absorbed}`, 'shield', '#38BDF8');
            }
          }
        }

        const nextHp = Math.max(0, freshEnemy.currentHp - dmg);
        const died = nextHp === 0;
        totalDmgDone += dmg;
        if (dmg > 0) {
          addFloatingNumber(freshEnemy.x, freshEnemy.y, `-${dmg}`, 'physical', '#FF5252');
        }

        // Efeitos de status do barril e da habilidade detonadora
        if (!died) {
          const isImmune = curEffects.some((e) => e.type === 'immune' && e.duration > 0);
          const effectsToApply: StatusEffect[] = [];
          if (meta.statusEffect) effectsToApply.push(meta.statusEffect);
          if (options?.propagateStatus?.length) effectsToApply.push(...options.propagateStatus);

          if (!isImmune) {
            for (const eff of effectsToApply) {
              if (
                (eff.type === 'burn' || eff.type === 'poison') &&
                curEffects.some((e) => e.type === 'immune_burn_poison' && e.duration > 0)
              ) {
                continue;
              }
              curEffects = [
                ...curEffects.filter((e) => e.type !== eff.type),
                { ...eff, appliedTurn: turnNumberRef.current },
              ];
              statusInflictedCount++;
              if (eff.type === 'burn') addFloatingNumber(freshEnemy.x, freshEnemy.y, '🔥 Queimadura!', 'status', '#F97316');
              else if (eff.type === 'debuff_def') addFloatingNumber(freshEnemy.x, freshEnemy.y, `🛡️ -${eff.value}% Def`, 'status', '#F59E0B');
              else if (eff.type === 'silence') addFloatingNumber(freshEnemy.x, freshEnemy.y, '🔇 Silenciado!', 'status', '#A855F7');
              else if (eff.type === 'electrified') addFloatingNumber(freshEnemy.x, freshEnemy.y, '⚡ Eletrificado!', 'status', '#FACC15');
            }
          }
        }

        // Empurrão propagado pela explosão (ex: Rastilho / Mega Barril)
        let finalX = freshEnemy.x;
        let finalY = freshEnemy.y;
        let finalHp = nextHp;
        let finalDead = died;

        if (!finalDead && options?.propagateKnockback && options.propagateKnockback > 0) {
          const dx = freshEnemy.x - barrel.x;
          const dy = freshEnemy.y - barrel.y;
          let pushX = 0;
          let pushY = 0;
          if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) pushX = Math.sign(dx);
          else if (dy !== 0) pushY = Math.sign(dy);

          if (pushX !== 0 || pushY !== 0) {
            let currX = freshEnemy.x;
            let currY = freshEnemy.y;
            let steps = 0;
            for (let s = 0; s < options.propagateKnockback; s++) {
              const nX = currX + pushX;
              const nY = currY + pushY;
              const inB = nX >= 0 && nX < gridW && nY >= 0 && nY < gridH;
              const walk = inB && grid[nY][nX].isWalkable;
              const blocker = inB ? workingUnits.find((u) => !u.isDead && u.id !== freshEnemy.id && u.x === nX && u.y === nY) : undefined;
              if (inB && walk && !blocker) {
                currX = nX;
                currY = nY;
                steps++;
              } else {
                if (blocker && isPowderBarrelUnit(blocker) && !visited.has(blocker.id)) {
                  visited.add(blocker.id);
                  queue.push(blocker.id);
                }
                const colDmg = Math.max(6, Math.round((caster.atk || 25) * 0.4));
                finalHp = Math.max(0, finalHp - colDmg);
                totalDmgDone += colDmg;
                addFloatingNumber(currX, currY, `💥 Colisão! -${colDmg}`, 'physical', '#F97316');
                finalDead = finalHp === 0;
                break;
              }
            }
            if (steps > 0) {
              finalX = currX;
              finalY = currY;
              enemiesPushedCount++;
              if (boardRef.current) {
                await boardRef.current.playMoveAnimation(freshEnemy.id, freshEnemy.x, freshEnemy.y, finalX, finalY);
              }
              const elecEff = curEffects.find((e) => e.type === 'electrified' && e.duration > 0);
              if (elecEff && finalHp > 0) {
                const elecDmg = Math.max(1, Math.round(freshEnemy.maxHp * ((elecEff.value || 2) / 100))) * steps;
                finalHp = Math.max(0, finalHp - elecDmg);
                totalDmgDone += elecDmg;
                finalDead = finalHp === 0;
                addFloatingNumber(finalX, finalY, `-${elecDmg} Choque (${steps}x)`, 'status', '#FACC15');
              }
            }
          }
        }

        workingUnits = workingUnits.map((u) =>
          u.id === freshEnemy.id
            ? { ...u, x: finalX, y: finalY, currentHp: finalHp, isDead: finalDead, statusEffects: finalDead ? [] : curEffects }
            : u
        );

        if (finalDead) {
          totalKills++;
          if (freshEnemy.monsterTypeId) killedMonsterTypeIds.push(freshEnemy.monsterTypeId);
          soundManager.playDeath();
          if (boardRef.current) {
            await boardRef.current.playDeathAnimation(freshEnemy.id);
          }
        }
      }

      // Enfileira outros barris dentro do alcance da Reação em Cadeia (Chebyshev <= chainRange)
      const nearbyBarrels = workingUnits.filter(
        (u) =>
          !u.isDead &&
          isPowderBarrelUnit(u) &&
          !visited.has(u.id) &&
          Math.max(Math.abs(u.x - barrel.x), Math.abs(u.y - barrel.y)) <= chainRange
      );
      for (const nb of nearbyBarrels) {
        visited.add(nb.id);
        queue.push(nb.id);
      }
    }

    return {
      updatedUnits: workingUnits,
      totalDmgDone,
      totalKills,
      killedMonsterTypeIds,
      statusInflictedCount,
      enemiesPushedCount,
      barrelsDetonated,
    };
  };

  // ANIMATED Attack / Skill Confirm
  const handleConfirmAttack = async () => {
    if (!selectedUnit || !damagePreview) return;

    if (selectedUnit.statusEffects?.some((e) => (e.type === 'stun' || e.type === 'dark_cocoon') && e.duration > 0)) {
      const isCocoon = selectedUnit.statusEffects?.some((e) => e.type === 'dark_cocoon' && e.duration > 0);
      addFloatingNumber(selectedUnit.x, selectedUnit.y, isCocoon ? '🕸️ Preso no Casulo!' : 'Atordoado!', 'status', isCocoon ? '#581C87' : '#FACC15');
      return;
    }

    if (activeSkill && selectedUnit.nefalimSkillUsedThisTurn) {
      addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Nefalim: Apenas Ataque Básico (A) disponível!', 'status', '#C084FC');
      setActiveSkill(null);
      setDamagePreview(null);
      return;
    }

    const overflowCasterId = selectedUnit.id;
    const overflowCasterMaxHp = selectedUnit.maxHp;
    const overflowCasterX = selectedUnit.x;
    const overflowCasterY = selectedUnit.y;
    const overflowEffect = activeSkill
      ? selectedUnit.statusEffects?.find((e) => e.type === 'stack_overflow' && e.duration > 0)
      : undefined;

    const executeConfirmAttackBody = async () => {
      if (!timePortalSpawnedRef.current) {
        hasPlayerActedInStage1Ref.current = true;
      }
      setIsAnimatingAction(true);
      setDamagePreview(null);

      const skill = activeSkill || undefined;

      // 0.9. Alchemist Mixture Skill (Preparation: does NOT consume attack, accumulates mixture for 2 attacks)
      if (skill?.isAlchemistMixture && skill.alchemistMixture) {
        soundManager.playUpgrade();
        const mix = {
          ...skill.alchemistMixture,
          remainingAttacks: skill.alchemistMixture.remainingAttacks ?? ALCHEMIST_MIXTURE_DEFAULT_ATTACKS,
        };
        const currentMixtures = selectedUnit.alchemistMixtures || [];
        const updatedMixtures = [...currentMixtures.filter((m) => m.id !== mix.id), mix];
        addFloatingNumber(
          selectedUnit.x,
          selectedUnit.y,
          `⚗️ Mistura: ${mix.name} (${mix.remainingAttacks} ataques)!`,
          'status',
          mix.color || '#F59E0B'
        );

        const updatedSkills = selectedUnit.skills.map((s) =>
          s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s
        );

        setUnits((prev) =>
          prev.map((u) =>
            u.id === selectedUnit.id
              ? { ...u, skills: updatedSkills, alchemistMixtures: updatedMixtures }
              : u
          )
        );

        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1));
        }

        setTargetTeleportPoint(null);
        setTargetUnitId(null);
        setSelectedAction('none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 0.92. Canhoneiro: Posicionamento de Barril de Pólvora em casa livre (Ação Livre!)
      if (skill?.placesBarrelVariant && skill.targetType === 'empty_tile' && targetTeleportPoint) {
        const spawnX = targetTeleportPoint.x;
        const spawnY = targetTeleportPoint.y;
        const variant = skill.placesBarrelVariant;
        const meta = getBarrelVariantMeta(variant);

        soundManager.playUpgrade();
        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, selectedUnit.id, 'physical', 0, skill, { x: spawnX, y: spawnY });
        }

        const { units: limitedUnits, removedBarrels } = enforceBarrelLimit(units, selectedUnit.id, 1);
        for (const oldB of removedBarrels) {
          if (boardRef.current) boardRef.current.playDeathAnimation(oldB.id);
          addFloatingNumber(oldB.x, oldB.y, '💨 Barril Antigo Removido', 'status', '#94A3B8');
        }

        const newBarrel = createPowderBarrelUnit(
          selectedUnit,
          spawnX,
          spawnY,
          variant,
          skill.power,
          turnNumberRef.current
        );
        addFloatingNumber(
          spawnX,
          spawnY,
          `${meta.emoji} ${meta.name}!${skill.isFreeAction ? ' (Ação Livre)' : ''}`,
          'status',
          meta.color
        );

        // Ações Livres de posicionar barril não acumulam carga extra da Suprema no mesmo turno
        const nextSkillUsesCount = skill.isFreeAction
          ? (selectedUnit.skillUsesCount || 0)
          : (selectedUnit.skillUsesCount || 0) + 1;
        const updatedSkills = selectedUnit.skills.map((s) => {
          if (!skill.isFreeAction && s.requiredSkillUses && s.requiredSkillUses > 0 && s.id !== skill.id) {
            return { ...s, currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount) };
          }
          return s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s;
        });

        const updatedUnits = limitedUnits.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              hasAttacked: skill.isFreeAction ? u.hasAttacked : true,
              skills: updatedSkills,
              skillUsesCount: nextSkillUsesCount,
            }
            : u
        );
        updatedUnits.push(newBarrel);
        setUnits(updatedUnits);

        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1));
        }

        setTargetTeleportPoint(null);
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        setSelectedAction(skill.isFreeAction ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 0.93. Cavaleiro: Atropelamento Real & Cavalgada do Trovão (galopa em linha reta atravessando inimigos!)
      if (skill?.isTrampleCharge && targetTeleportPoint) {
        const originPt = { x: selectedUnit.x, y: selectedUnit.y };
        const destX = targetTeleportPoint.x;
        const destY = targetTeleportPoint.y;
        const chargeDist = Math.abs(destX - originPt.x) + Math.abs(destY - originPt.y);

        const pathPts = getTramplePathTiles(originPt, { x: destX, y: destY });
        const endAoePts =
          skill.trampleEndAoeRadius && skill.trampleEndAoeRadius > 0
            ? getAoETiles({ x: destX, y: destY }, skill.trampleEndAoeRadius, grid[0].length, grid.length, 'circle', null)
            : [];

        const endAoeKeySet = new Set(endAoePts.map((pt) => `${pt.x},${pt.y}`));
        const allHitMap = new Map<string, Point>();
        [...pathPts, ...endAoePts].forEach((pt) => allHitMap.set(`${pt.x},${pt.y}`, pt));
        const allHitPts = Array.from(allHitMap.values());

        // Soma a distância da cavalgada ao Ímpeto de Galope antes de calcular o dano
        const totalMomentumTiles = isCavalryKnight(selectedUnit)
          ? Math.min(MAX_CAVALRY_MOMENTUM_TILES, (selectedUnit.cavalryMomentumTiles || 0) + chargeDist)
          : 0;
        const chargedCaster: Unit = { ...selectedUnit, cavalryMomentumTiles: totalMomentumTiles };
        const momentumPct = getCavalryMomentumPercent(chargedCaster);

        soundManager.playPhysicalAttack();
        if (boardRef.current) {
          await boardRef.current.playMoveAnimation(selectedUnit.id, originPt.x, originPt.y, destX, destY);
          await boardRef.current.playAttackAnimation(
            selectedUnit.id,
            selectedUnit.id,
            'physical',
            skill.trampleEndAoeRadius || 1,
            skill,
            { x: destX, y: destY }
          );
        }

        addFloatingNumber(
          destX,
          destY,
          skill.id === 'cavalgada_do_trovao'
            ? `⚡ CAVALGADA DO TROVÃO!${momentumPct > 0 ? ` (+${momentumPct}% Ímpeto)` : ''}`
            : `🐎 ATROPELAMENTO REAL!${momentumPct > 0 ? ` (+${momentumPct}% Ímpeto)` : ''}`,
          'status',
          '#38BDF8'
        );

        let workingUnits = units.map((u) =>
          u.id === selectedUnit.id ? { ...u, x: destX, y: destY } : u
        );

        const enemiesHit = workingUnits.filter(
          (u) =>
            u.faction === 'enemy' &&
            !u.isDead &&
            allHitPts.some((pt) => pt.x === u.x && pt.y === u.y)
        );
        const barrelsHitIds = workingUnits
          .filter((u) => !u.isDead && isPowderBarrelUnit(u) && allHitPts.some((pt) => pt.x === u.x && pt.y === u.y))
          .map((b) => b.id);

        let totalTrampleDmg = 0;
        let totalTrampleKills = 0;
        const trampleKilledTypes: string[] = [];
        let trampleStatusCount = 0;
        let tramplePushedCount = 0;
        const gridW = grid[0]?.length || 0;
        const gridH = grid.length || 0;

        for (const enemy of enemiesHit) {
          const freshEnemy = workingUnits.find((u) => u.id === enemy.id && !u.isDead);
          if (!freshEnemy) continue;

          let curEffects = [...(freshEnemy.statusEffects || [])];
          const rolled = rollActualDamage(chargedCaster, freshEnemy, skill);
          let dmg = freshEnemy.crystalsAlive ? 0 : rolled.finalDamage;

          if (freshEnemy.crystalsAlive) {
            addFloatingNumber(freshEnemy.x, freshEnemy.y, '🛡️ Imune pelos Cristais!', 'status', '#A855F7');
          } else if (dmg > 0) {
            const shieldIdx = curEffects.findIndex((e) => e.type === 'shield' && e.value > 0);
            if (shieldIdx >= 0) {
              const sh = curEffects[shieldIdx];
              const absorbed = Math.min(sh.value, dmg);
              dmg -= absorbed;
              const rem = sh.value - absorbed;
              if (rem > 0) curEffects[shieldIdx] = { ...sh, value: rem };
              else curEffects.splice(shieldIdx, 1);
              addFloatingNumber(freshEnemy.x, freshEnemy.y, `🛡️ -${absorbed}`, 'shield', '#38BDF8');
            }
          }

          let nextHp = Math.max(0, freshEnemy.currentHp - dmg);
          let died = nextHp === 0;
          totalTrampleDmg += dmg;
          if (dmg > 0) addFloatingNumber(freshEnemy.x, freshEnemy.y, `-${dmg}`, 'physical', '#FF5252');

          let nextLastStunTurn = freshEnemy.lastStunTurn;
          if (!died && skill.statusEffect) {
            const isImmune = curEffects.some((e) => e.type === 'immune' && e.duration > 0);
            const isStun = skill.statusEffect.type === 'stun';
            const isEndTarget = endAoeKeySet.size === 0 || endAoeKeySet.has(`${freshEnemy.x},${freshEnemy.y}`);
            const isBossStunRes =
              isStun &&
              Boolean(freshEnemy.isBoss || freshEnemy.isMiniBoss) &&
              freshEnemy.lastStunTurn !== undefined &&
              turnNumberRef.current - freshEnemy.lastStunTurn <= 1;

            if (!isImmune && (!isStun || (isEndTarget && !isBossStunRes))) {
              curEffects = [
                ...curEffects.filter((e) => e.type !== skill.statusEffect!.type),
                { ...skill.statusEffect, appliedTurn: turnNumberRef.current },
              ];
              trampleStatusCount++;
              if (isStun) {
                nextLastStunTurn = turnNumberRef.current;
                addFloatingNumber(freshEnemy.x, freshEnemy.y, '⚡ Atordoado!', 'status', '#FACC15');
              } else if (skill.statusEffect.type === 'slow') {
                addFloatingNumber(freshEnemy.x, freshEnemy.y, '👣 Lentidão (-1 Mov)!', 'status', '#38BDF8');
              }
            } else if (isBossStunRes) {
              addFloatingNumber(freshEnemy.x, freshEnemy.y, '🛡️ Boss Resiste Atordoamento!', 'status', '#94A3B8');
            }
          }

          // Empurrão na chegada (Cavalgada do Trovão)
          let finalEx = freshEnemy.x;
          let finalEy = freshEnemy.y;
          if (!died && skill.knockback && skill.knockback > 0) {
            const dx = freshEnemy.x - destX;
            const dy = freshEnemy.y - destY;
            let pX = 0;
            let pY = 0;
            if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) pX = Math.sign(dx);
            else if (dy !== 0) pY = Math.sign(dy);
            if (pX !== 0 || pY !== 0) {
              let cx = freshEnemy.x;
              let cy = freshEnemy.y;
              let steps = 0;
              for (let s = 0; s < skill.knockback + (selectedUnit.lineageExtraPushDistance || 0); s++) {
                const nx = cx + pX;
                const ny = cy + pY;
                const inB = nx >= 0 && nx < gridW && ny >= 0 && ny < gridH;
                const walk = inB && grid[ny][nx].isWalkable;
                const blocker = inB ? workingUnits.find((u) => !u.isDead && u.id !== freshEnemy.id && u.x === nx && u.y === ny) : undefined;
                if (inB && walk && !blocker) {
                  cx = nx;
                  cy = ny;
                  steps++;
                } else {
                  if (blocker && isPowderBarrelUnit(blocker) && !barrelsHitIds.includes(blocker.id)) {
                    barrelsHitIds.push(blocker.id);
                  }
                  const colDmg = Math.max(6, Math.round(selectedUnit.atk * 0.4));
                  nextHp = Math.max(0, nextHp - colDmg);
                  totalTrampleDmg += colDmg;
                  died = nextHp === 0;
                  addFloatingNumber(cx, cy, `💥 Colisão! -${colDmg}`, 'physical', '#F97316');
                  break;
                }
              }
              if (steps > 0) {
                finalEx = cx;
                finalEy = cy;
                tramplePushedCount++;
                if (boardRef.current) {
                  await boardRef.current.playMoveAnimation(freshEnemy.id, freshEnemy.x, freshEnemy.y, finalEx, finalEy);
                }
              }
            }
          }

          workingUnits = workingUnits.map((u) =>
            u.id === freshEnemy.id
              ? {
                ...u,
                x: finalEx,
                y: finalEy,
                currentHp: nextHp,
                isDead: died,
                lastStunTurn: nextLastStunTurn,
                statusEffects: died ? [] : curEffects,
              }
              : u
          );

          if (died) {
            totalTrampleKills++;
            if (freshEnemy.monsterTypeId) trampleKilledTypes.push(freshEnemy.monsterTypeId);
            soundManager.playDeath();
            if (boardRef.current) await boardRef.current.playDeathAnimation(freshEnemy.id);
          }
        }

        if (barrelsHitIds.length > 0) {
          const detRes = await detonateBarrelChain(barrelsHitIds, workingUnits, chargedCaster, { triggerSkill: skill });
          workingUnits = detRes.updatedUnits;
          totalTrampleDmg += detRes.totalDmgDone;
          totalTrampleKills += detRes.totalKills;
          trampleKilledTypes.push(...detRes.killedMonsterTypeIds);
          trampleStatusCount += detRes.statusInflictedCount;
          tramplePushedCount += detRes.enemiesPushedCount;
        }

        // Escudo do conjurador (ex: Cavalgada do Trovão)
        let nextCasterEffects = [...(selectedUnit.statusEffects || [])];
        if (skill.casterStatusEffect?.type === 'shield') {
          const shVal = skill.shieldPercentOfMaxHp
            ? Math.max(1, Math.round(selectedUnit.maxHp * skill.shieldPercentOfMaxHp))
            : skill.casterStatusEffect.value;
          soundManager.playShield();
          addFloatingNumber(destX, destY, `+${shVal} Escudo`, 'shield', '#38BDF8');
          nextCasterEffects = [
            ...nextCasterEffects.filter((e) => e.type !== 'shield'),
            { type: 'shield', duration: skill.casterStatusEffect.duration, value: shVal, appliedTurn: turnNumberRef.current },
          ];
        }

        const isReqUlt = Boolean(skill.requiredSkillUses && skill.requiredSkillUses > 0);
        const nextSkillUsesCount = isReqUlt ? 0 : (selectedUnit.skillUsesCount || 0) + 1;
        const updatedSkills = selectedUnit.skills.map((s) => {
          if (s.requiredSkillUses && s.requiredSkillUses > 0) {
            return {
              ...s,
              currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount),
              lastUsedTurn: s.id === skill.id ? turnNumberRef.current : s.lastUsedTurn,
            };
          }
          return s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s;
        });
        const isNefalimTrampleExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);

        workingUnits = workingUnits.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              x: destX,
              y: destY,
              hasAttacked: isNefalimTrampleExtra ? false : true,
              hasMoved: skill.grantsCantoMove ? false : u.hasMoved,
              cavalryMomentumTiles: 0,
              centaurMovedTilesThisTurn: 0,
              nefalimExtraAttackUsed: isNefalimTrampleExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
              statusEffects: nextCasterEffects,
              skillUsesCount: nextSkillUsesCount,
              damageDealt: u.damageDealt + totalTrampleDmg,
              kills: u.kills + totalTrampleKills,
            }
            : u
        );

        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => {
            let p = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            if (totalTrampleDmg > 0) p = incrementClassStat(p, selectedUnit.className, 'damage_dealt', totalTrampleDmg);
            if (totalTrampleKills > 0) p = incrementClassStat(p, selectedUnit.className, 'kills', totalTrampleKills);
            if (trampleKilledTypes.length > 0) {
              const cur = { ...(p.monsterKills || {}) };
              trampleKilledTypes.forEach((id) => { cur[id] = (cur[id] || 0) + 1; });
              p = { ...p, monsterKills: cur };
            }
            progressRef.current = p;
            savePlayerProgress(p);
            return p;
          });
        }

        const splitCheck = await checkAndTriggerChimeraSplit(workingUnits);
        if (splitCheck.didSplit) workingUnits = splitCheck.updatedUnits;
        const crystalCheck = await checkAndTriggerCrystalDestruction(workingUnits);
        if (crystalCheck.didTrigger) workingUnits = crystalCheck.updatedUnits;

        setUnits(workingUnits);
        setTargetTeleportPoint(null);
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        setSelectedAction(skill.grantsCantoMove ? 'move' : isNefalimTrampleExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        setTimeout(() => checkBattleStatusWithUnits(workingUnits), 200);
        return;
      }

      // 0.95. Invocador Creature Summon & Temporal Clone (Empty tile creature summon)
      if (skill?.summonCreatureType && targetTeleportPoint) {
        soundManager.playMagicSpell();
        const spawnX = targetTeleportPoint.x;
        const spawnY = targetTeleportPoint.y;

        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, selectedUnit.id, 'magical', 0, skill, { x: spawnX, y: spawnY });
        }

        const sType = skill.summonCreatureType;
        // Helper para garantir que todos os status das invocações sejam sempre estritamente menores que os do invocador
        const getSummonStat = (val: number, ratio: number) =>
          Math.max(1, Math.min(Math.max(1, val - 1), Math.round(val * ratio)));

        let newCreature: Unit;
        if (sType === 'wolf') {
          addFloatingNumber(spawnX, spawnY, '🐺 Lobo Astral Conjurado!', 'status', '#10B981');
          newCreature = {
            id: `summon_wolf_${Date.now()}`,
            name: 'Lobo Astral',
            className: 'Lobo Astral',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.5),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.5),
            atk: getSummonStat(selectedUnit.atk, 0.5),
            mag: getSummonStat(selectedUnit.mag, 0.8),
            def: getSummonStat(selectedUnit.def, 0.5),
            res: getSummonStat(selectedUnit.res, 0.5),
            mov: Math.max(1, Math.min(selectedUnit.mov, 4)),
            range: 1,
            x: spawnX,
            y: spawnY,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: '#10B981',
            avatarKey: 'summon_lobo_astral',
            skills: [JSON.parse(JSON.stringify(SKILLS.golpe_lobo_astral))],
            learnedSkillIds: ['golpe_lobo_astral'],
            statusEffects: [{ type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'golem') {
          addFloatingNumber(spawnX, spawnY, '🪨 Guardião de Pedra Erguido!', 'status', '#64748B');
          newCreature = {
            id: `summon_golem_${Date.now()}`,
            name: 'Guardião de Rocha',
            className: 'Guardião de Rocha',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.8),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.8),
            atk: getSummonStat(selectedUnit.atk, 0.5),
            mag: getSummonStat(selectedUnit.mag, 0.5),
            def: getSummonStat(selectedUnit.def, 0.8),
            res: getSummonStat(selectedUnit.res, 0.8),
            mov: Math.max(1, Math.min(selectedUnit.mov, 2)),
            range: 1,
            x: spawnX,
            y: spawnY,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: '#64748B',
            avatarKey: 'summon_guardiao_rocha',
            skills: [JSON.parse(JSON.stringify(SKILLS.golpe_golem_rocha))],
            learnedSkillIds: ['golpe_golem_rocha'],
            statusEffects: [
              { type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current },
            ],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'flame_spirit') {
          addFloatingNumber(spawnX, spawnY, '🔥 Espírito de Chamas Conjurado!', 'status', '#F97316');
          newCreature = {
            id: `summon_flame_${Date.now()}`,
            name: 'Espírito de Chamas',
            className: 'Espírito de Chamas',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.5),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.5),
            atk: getSummonStat(selectedUnit.atk, 0.5),
            mag: getSummonStat(selectedUnit.mag, 0.8),
            def: getSummonStat(selectedUnit.def, 0.5),
            res: getSummonStat(selectedUnit.res, 0.5),
            mov: selectedUnit.mov,
            range: selectedUnit.range,
            x: spawnX,
            y: spawnY,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: '#F97316',
            avatarKey: 'summon_espirito_chamas',
            skills: [JSON.parse(JSON.stringify(SKILLS.tiro_espirito_chamas))],
            learnedSkillIds: ['tiro_espirito_chamas'],
            statusEffects: [{ type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'rabbit') {
          addFloatingNumber(spawnX, spawnY, '🐇 Coelho Lunar Conjurado!', 'status', '#F472B6');
          newCreature = {
            id: `summon_rabbit_${Date.now()}`,
            name: 'Coelho Lunar',
            className: 'Coelho Lunar',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.55),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.55),
            atk: getSummonStat(selectedUnit.atk, 0.4),
            mag: getSummonStat(selectedUnit.mag, 0.8),
            def: getSummonStat(selectedUnit.def, 0.55),
            res: getSummonStat(selectedUnit.res, 0.75),
            mov: Math.max(1, Math.min(selectedUnit.mov, 4)),
            range: 2,
            x: spawnX,
            y: spawnY,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: '#F472B6',
            avatarKey: 'astral_rabbit',
            skills: [
              JSON.parse(JSON.stringify(SKILLS.cura_coelho_astral)),
              JSON.parse(JSON.stringify(SKILLS.escudo_coelho_astral)),
            ],
            learnedSkillIds: ['cura_coelho_astral', 'escudo_coelho_astral'],
            statusEffects: [{ type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'dancarina_clone') {
          addFloatingNumber(spawnX, spawnY, '⏳ Versão Paralela Manifestada!', 'status', '#DC2626');
          newCreature = {
            id: `summon_dancarina_${Date.now()}`,
            name: 'Versão Paralela',
            className: 'Versão Paralela',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 2,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.5),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.5),
            atk: getSummonStat(selectedUnit.atk, 0.8),
            mag: getSummonStat(selectedUnit.mag, 0.8),
            def: getSummonStat(selectedUnit.def, 0.5),
            res: getSummonStat(selectedUnit.res, 0.5),
            mov: selectedUnit.mov,
            range: selectedUnit.range,
            x: spawnX,
            y: spawnY,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: '#DC2626',
            avatarKey: 'dancarina_tempo',
            skinId: selectedUnit.skinId,
            skills: [JSON.parse(JSON.stringify(SKILLS.estocada_clone_eco))],
            learnedSkillIds: ['estocada_clone_eco'],
            statusEffects: [{ type: 'summon_lifetime', duration: 2, value: 2, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'totem_cura') {
          addFloatingNumber(spawnX, spawnY, '🗿 Totem da Nascente (Inalvejável 2T)!', 'status', '#10B981');
          newCreature = {
            id: `summon_totem_cura_${Date.now()}`,
            name: 'Totem da Nascente',
            className: 'Totem da Nascente',
            faction: 'player',
            isSummoned: true,
            isUntargetable: true,
            summonTurnsLeft: 2,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.45),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.45),
            atk: getSummonStat(selectedUnit.atk, 0.3),
            mag: getSummonStat(selectedUnit.mag, 0.7),
            def: getSummonStat(selectedUnit.def, 0.6),
            res: getSummonStat(selectedUnit.res, 0.7),
            mov: 1,
            range: 2,
            x: spawnX,
            y: spawnY,
            hasMoved: true,
            hasAttacked: false,
            isDead: false,
            color: '#10B981',
            avatarKey: 'totem_cura',
            skills: [JSON.parse(JSON.stringify(SKILLS.cura_totem_xama))],
            learnedSkillIds: ['cura_totem_xama'],
            statusEffects: [{ type: 'summon_lifetime', duration: 2, value: 2, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'totem_trovao') {
          addFloatingNumber(spawnX, spawnY, '⚡ Totem do Trovão (Inalvejável 2T)!', 'status', '#FACC15');
          newCreature = {
            id: `summon_totem_trovao_${Date.now()}`,
            name: 'Totem do Trovão',
            className: 'Totem do Trovão',
            faction: 'player',
            isSummoned: true,
            isUntargetable: true,
            summonTurnsLeft: 2,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.45),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.45),
            atk: getSummonStat(selectedUnit.atk, 0.3),
            mag: getSummonStat(selectedUnit.mag, 0.75),
            def: getSummonStat(selectedUnit.def, 0.55),
            res: getSummonStat(selectedUnit.res, 0.65),
            mov: 1,
            range: 3,
            x: spawnX,
            y: spawnY,
            hasMoved: true,
            hasAttacked: false,
            isDead: false,
            color: '#FACC15',
            avatarKey: 'totem_trovao',
            skills: [JSON.parse(JSON.stringify(SKILLS.descarga_totem_xama))],
            learnedSkillIds: ['descarga_totem_xama'],
            statusEffects: [{ type: 'summon_lifetime', duration: 2, value: 2, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'totem_pedra') {
          addFloatingNumber(spawnX, spawnY, '🪨 Totem Guardião (Inalvejável 2T)!', 'status', '#78716C');
          newCreature = {
            id: `summon_totem_pedra_${Date.now()}`,
            name: 'Totem Guardião',
            className: 'Totem Guardião',
            faction: 'player',
            isSummoned: true,
            isUntargetable: true,
            summonTurnsLeft: 2,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.7),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.7),
            atk: getSummonStat(selectedUnit.atk, 0.35),
            mag: getSummonStat(selectedUnit.mag, 0.65),
            def: getSummonStat(selectedUnit.def, 0.8),
            res: getSummonStat(selectedUnit.res, 0.8),
            mov: 1,
            range: 2,
            x: spawnX,
            y: spawnY,
            hasMoved: true,
            hasAttacked: false,
            isDead: false,
            color: '#78716C',
            avatarKey: 'totem_pedra',
            skills: [JSON.parse(JSON.stringify(SKILLS.escudo_totem_xama))],
            learnedSkillIds: ['escudo_totem_xama'],
            statusEffects: [
              { type: 'summon_lifetime', duration: 2, value: 2, appliedTurn: turnNumberRef.current },
            ],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'torreta_balista') {
          addFloatingNumber(spawnX, spawnY, '⚙️ Torreta Balista Montada!', 'status', '#0284C7');
          newCreature = {
            id: `summon_torreta_${Date.now()}`,
            name: 'Torreta Balista',
            className: 'Torreta Balista',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.45),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.45),
            atk: getSummonStat(selectedUnit.atk, 0.75),
            mag: getSummonStat(selectedUnit.mag, 0.35),
            def: getSummonStat(selectedUnit.def, 0.65),
            res: getSummonStat(selectedUnit.res, 0.55),
            mov: 1,
            range: 4,
            x: spawnX,
            y: spawnY,
            hasMoved: true,
            hasAttacked: false,
            isDead: false,
            color: '#0284C7',
            avatarKey: 'torreta_balista',
            skills: [JSON.parse(JSON.stringify(SKILLS.tiro_torreta_balista))],
            learnedSkillIds: ['tiro_torreta_balista'],
            statusEffects: [{ type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'bobina_tesla') {
          addFloatingNumber(spawnX, spawnY, '⚡ Bobina de Choque Ativada!', 'status', '#EAB308');
          newCreature = {
            id: `summon_bobina_${Date.now()}`,
            name: 'Bobina Voltaica',
            className: 'Bobina Voltaica',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.45),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.45),
            atk: getSummonStat(selectedUnit.atk, 0.35),
            mag: getSummonStat(selectedUnit.mag, 0.75),
            def: getSummonStat(selectedUnit.def, 0.6),
            res: getSummonStat(selectedUnit.res, 0.65),
            mov: 1,
            range: 3,
            x: spawnX,
            y: spawnY,
            hasMoved: true,
            hasAttacked: false,
            isDead: false,
            color: '#EAB308',
            avatarKey: 'bobina_tesla',
            skills: [JSON.parse(JSON.stringify(SKILLS.arco_bobina_tesla))],
            learnedSkillIds: ['arco_bobina_tesla'],
            statusEffects: [{ type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else if (sType === 'drone_medico') {
          addFloatingNumber(spawnX, spawnY, '🤖 Drone Reparador Lançado!', 'status', '#38BDF8');
          newCreature = {
            id: `summon_drone_${Date.now()}`,
            name: 'Drone Reparador',
            className: 'Drone Reparador',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: getSummonStat(selectedUnit.maxHp, 0.45),
            currentHp: getSummonStat(selectedUnit.maxHp, 0.45),
            atk: getSummonStat(selectedUnit.atk, 0.3),
            mag: getSummonStat(selectedUnit.mag, 0.75),
            def: getSummonStat(selectedUnit.def, 0.55),
            res: getSummonStat(selectedUnit.res, 0.65),
            mov: 3,
            range: 2,
            x: spawnX,
            y: spawnY,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: '#38BDF8',
            avatarKey: 'drone_medico',
            skills: [JSON.parse(JSON.stringify(SKILLS.reparo_drone_medico))],
            learnedSkillIds: ['reparo_drone_medico'],
            statusEffects: [{ type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current }],
            damageDealt: 0,
            kills: 0,
          };
        } else {
          // Behemoth (Colosso de Rocha e Fogo)
          addFloatingNumber(spawnX, spawnY, '🌋 Titã Behemoth Desperto!', 'status', '#F59E0B');
          newCreature = {
            id: `summon_behemoth_${Date.now()}`,
            name: 'Titã Behemoth',
            className: 'Titã Behemoth',
            faction: 'player',
            isSummoned: true,
            summonTurnsLeft: 3,
            summonedByUnitId: selectedUnit.id,
            summonedBySkillId: skill.id,
            level: selectedUnit.level,
            xp: 0,
            maxXp: 100,
            maxHp: selectedUnit.maxHp,
            currentHp: selectedUnit.maxHp,
            atk: selectedUnit.atk,
            mag: selectedUnit.mag,
            def: selectedUnit.def,
            res: selectedUnit.res,
            mov: selectedUnit.mov,
            range: 1,
            x: spawnX,
            y: spawnY,
            hasMoved: false,
            hasAttacked: false,
            isDead: false,
            color: '#F59E0B',
            avatarKey: 'summon_tita_behemoth',
            skills: [JSON.parse(JSON.stringify(SKILLS.golpe_golem_rocha))],
            learnedSkillIds: ['golpe_golem_rocha'],
            statusEffects: [
              { type: 'summon_lifetime', duration: 3, value: 3, appliedTurn: turnNumberRef.current },
            ],
            damageDealt: 0,
            kills: 0,
          };
        }
        const updatedSkills = selectedUnit.skills.map((s) =>
          s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s
        );

        const isNefalimSummonExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimSummonExtra) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        const updatedUnits = units.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              hasAttacked: isNefalimSummonExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimSummonExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
            }
            : u
        );
        const applyDriadeSummonBuff = (summonUnit: Unit): Unit => {
          if (!selectedUnit.lineageEmpowerSummonsFirstTurn) return summonUnit;
          const shieldVal = Math.max(1, Math.round(summonUnit.maxHp * 0.10));
          addFloatingNumber(summonUnit.x, summonUnit.y, `🌿 Fortalecido (+20% Dano, +${shieldVal} Escudo)!`, 'status', '#22C55E');
          const baseEffects = (summonUnit.statusEffects || []).filter((e) => e.type !== 'fortalecido' && e.type !== 'shield');
          return {
            ...summonUnit,
            statusEffects: [
              ...baseEffects,
              { type: 'fortalecido', duration: 1, value: 20, appliedTurn: turnNumberRef.current },
              { type: 'shield', duration: 1, value: shieldVal, appliedTurn: turnNumberRef.current },
            ],
          };
        };

        updatedUnits.push(applyDriadeSummonBuff(newCreature));
        setUnits(updatedUnits);

        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => {
            let updated = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            const prevStats = updated.lineageQuestStats || {};
            updated = {
              ...updated,
              lineageQuestStats: {
                ...prevStats,
                skillsCast: (prevStats.skillsCast || 0) + 1,
                summonsCreated: (prevStats.summonsCreated || 0) + 1,
              },
            };
            const newLineages = checkLineageUnlockQuests(updated);
            if (newLineages.length > 0) {
              updated = {
                ...updated,
                unlockedLineages: Array.from(new Set([...(updated.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
              };
              setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
            }
            progressRef.current = updated;
            savePlayerProgress(updated);
            return updated;
          });
        }

        setTargetTeleportPoint(null);
        setTargetUnitId(null);
        setSelectedAction(isNefalimSummonExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 1. Teleport skill to empty tile (e.g. Teleporte Místico)
      if (skill && skill.isTeleport && targetTeleportPoint) {
        soundManager.playMagicSpell();
        const destX = targetTeleportPoint.x;
        const destY = targetTeleportPoint.y;

        if (boardRef.current) {
          await boardRef.current.playMoveAnimation(selectedUnit.id, selectedUnit.x, selectedUnit.y, destX, destY);
          await boardRef.current.playAttackAnimation(selectedUnit.id, selectedUnit.id, 'healing', 0, skill, { x: destX, y: destY });
        }

        addFloatingNumber(destX, destY, skill.name || 'Teleporte!', 'status', '#8B5CF6');

        let updatedEffects = [...(selectedUnit.statusEffects || [])];
        const teleportEffectsToApply = [
          skill.statusEffect || skill.casterStatusEffect,
          skill.secondaryStatusEffect,
        ].filter(Boolean) as StatusEffect[];

        for (const effToApply of teleportEffectsToApply) {
          const eff = { ...effToApply, appliedTurn: turnNumberRef.current };
          if (eff.type === 'shield') {
            if (skill.shieldPercentOfAtk) {
              eff.value = Math.max(1, Math.round(selectedUnit.atk * skill.shieldPercentOfAtk));
            } else if (skill.shieldPercentOfMaxHp) {
              eff.value = Math.max(1, Math.round(selectedUnit.maxHp * skill.shieldPercentOfMaxHp));
            } else if (skill.shieldPercentOfMag) {
              eff.value = Math.max(1, Math.round(selectedUnit.mag * skill.shieldPercentOfMag));
            }
            soundManager.playShield();
            addFloatingNumber(destX, destY, `+${eff.value} Escudo!`, 'shield', '#38BDF8');
          } else if (eff.type === 'buff_atk') {
            addFloatingNumber(destX, destY, `+${eff.value}% Dano`, 'status', '#F97316');
          } else if (eff.type === 'invisible') {
            addFloatingNumber(destX, destY, 'Invisível!', 'status', '#8B5CF6');
          }
          updatedEffects = [...updatedEffects.filter((e) => e.type !== eff.type), eff];
        }


        const shinobiTeleportState = getShinobiGlitchState(selectedUnit);
        const isShinobiTeleportAwakened = Boolean(shinobiTeleportState.isShinobi && shinobiTeleportState.isAwakened);
        let nextTeleportGlitchMeter = selectedUnit.glitchMeter || 0;
        let nextTeleportOverclockLeft = selectedUnit.overclockActionsLeft || 0;
        let grantsShinobiTeleportExtraTurn = false;
        let triggeredZeroFpsTeleport = false;
        let teleportCooldownReduction = 0;

        if (isShinobiTeleportAwakened && skill.id === 'passo_dessincronizado') {
          teleportCooldownReduction = 1;
          updatedEffects = [
            ...updatedEffects.filter((e) => e.type !== 'buff_atk'),
            { type: 'buff_atk', duration: 2, value: 20, appliedTurn: turnNumberRef.current },
          ];
          addFloatingNumber(destX, destY, '⚡ [0 FPS AWAKENED] +20% ATK & -1T Recargas!', 'status', '#EC4899');
          soundManager.playUpgrade();
        }

        if (shinobiTeleportState.isShinobi) {
          if (shinobiTeleportState.isOverclockActive) {
            nextTeleportOverclockLeft = Math.max(0, nextTeleportOverclockLeft - 1);
            if (nextTeleportOverclockLeft > 0) {
              grantsShinobiTeleportExtraTurn = true;
              addFloatingNumber(destX, destY, `⚡ OVERCLOCK 0 FPS (${nextTeleportOverclockLeft} ação restante)!`, 'status', '#22D3EE');
            } else {
              nextTeleportGlitchMeter = 0;
            }
          } else if (isShinobiTeleportAwakened) {
            nextTeleportGlitchMeter = 0;
          } else {
            const gain = getShinobiSkillGlitchGain(skill);
            const res = addShinobiGlitch(nextTeleportGlitchMeter, gain);
            nextTeleportGlitchMeter = res.nextMeter;
            if (res.hitZeroFps) {
              soundManager.playUpgrade();
              const existingDodge = updatedEffects.find((e) => e.type === 'dodge_counter' && e.duration > 0);
              if (!existingDodge) {
                updatedEffects = [
                  ...updatedEffects.filter((e) => e.type !== 'dodge_counter'),
                  { type: 'dodge_counter', duration: 1, value: 120, appliedTurn: turnNumberRef.current },
                ];
              }
              if (selectedUnit.glitchZeroFpsTriggeredTurn !== turnNumberRef.current) {
                grantsShinobiTeleportExtraTurn = true;
                triggeredZeroFpsTeleport = true;
                addFloatingNumber(destX, destY, '⚡ 0 FPS ATINGIDO! +1 Ação Extra & Skill AWAKENED!', 'status', '#EC4899');
              } else {
                addFloatingNumber(destX, destY, '⚡ 0 FPS ATINGIDO! Próxima Skill AWAKENED!', 'status', '#EC4899');
              }
            } else {
              addFloatingNumber(destX, destY, `⚡ +${gain}% Glitch (${nextTeleportGlitchMeter}%)`, 'status', '#22D3EE');
            }
          }
        }

        // Ações Livres de posicionar barril não acumulam carga extra da Suprema no mesmo turno
        const nextSkillUsesCount = skill.isFreeAction
          ? (selectedUnit.skillUsesCount || 0)
          : (selectedUnit.skillUsesCount || 0) + 1;
        const updatedSkills = selectedUnit.skills.map((s) => {
          if (!skill.isFreeAction && s.requiredSkillUses && s.requiredSkillUses > 0 && s.id !== skill.id) {
            return { ...s, currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount) };
          }
          if (s.id === skill.id) {
            return { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current };
          }
          if (teleportCooldownReduction > 0) {
            return { ...s, currentCooldown: Math.max(0, s.currentCooldown - teleportCooldownReduction) };
          }
          return s;
        });

        const isNefalimTeleportExtra =
          !grantsShinobiTeleportExtraTurn &&
          Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimTeleportExtra) {
          addFloatingNumber(destX, destY, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        const originX = selectedUnit.x;
        const originY = selectedUnit.y;
        let baseUnitsForTeleport = units;
        if (skill.leavesBarrelAtOrigin) {
          const lim = enforceBarrelLimit(units, selectedUnit.id, 1);
          baseUnitsForTeleport = lim.units;
          for (const oldB of lim.removedBarrels) {
            if (boardRef.current) boardRef.current.playDeathAnimation(oldB.id);
          }
        }

        const updatedUnits = baseUnitsForTeleport.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              x: destX,
              y: destY,
              hasMoved: grantsShinobiTeleportExtraTurn ? false : u.hasMoved,
              hasAttacked: grantsShinobiTeleportExtraTurn || isNefalimTeleportExtra ? false : true,
              nefalimExtraAttackUsed: grantsShinobiTeleportExtraTurn
                ? u.nefalimExtraAttackUsed
                : isNefalimTeleportExtra
                  ? true
                  : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: grantsShinobiTeleportExtraTurn ? false : true,
              glitchMeter: shinobiTeleportState.isShinobi ? nextTeleportGlitchMeter : u.glitchMeter,
              overclockActionsLeft: shinobiTeleportState.isShinobi ? nextTeleportOverclockLeft : u.overclockActionsLeft,
              glitchZeroFpsTriggeredTurn: triggeredZeroFpsTeleport ? turnNumberRef.current : u.glitchZeroFpsTriggeredTurn,
              skills: updatedSkills,
              statusEffects: updatedEffects,
              skillUsesCount: nextSkillUsesCount,
            }
            : u
        );

        if (skill.leavesBarrelAtOrigin && (originX !== destX || originY !== destY)) {
          const originBarrel = createPowderBarrelUnit(
            selectedUnit,
            originX,
            originY,
            'standard',
            undefined,
            turnNumberRef.current
          );
          updatedUnits.push(originBarrel);
          addFloatingNumber(originX, originY, '🛢️ Barril Armado!', 'status', '#EA580C');
        }

        setUnits(updatedUnits);
        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => {
            let updated = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            const prevStats = updated.lineageQuestStats || {};
            updated = {
              ...updated,
              lineageQuestStats: {
                ...prevStats,
                skillsCast: (prevStats.skillsCast || 0) + 1,
              },
            };
            const newLineages = checkLineageUnlockQuests(updated);
            if (newLineages.length > 0) {
              updated = {
                ...updated,
                unlockedLineages: Array.from(new Set([...(updated.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
              };
              setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
            }
            progressRef.current = updated;
            savePlayerProgress(updated);
            return updated;
          });
        }
        setTargetTeleportPoint(null);
        setTargetUnitId(null);
        setSelectedAction(isNefalimTeleportExtra ? 'attack' : 'none');
        if (grantsShinobiTeleportExtraTurn) {
          setSelectedUnitId(selectedUnit.id);
        }
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 1.5. Necromancer Corpse Resurrection Skill
      if (skill && (skill.targetType === 'corpse' || skill.summonType === 'corpse_skeleton')) {
        const deadMonster = targetUnitId ? units.find((u) => u.id === targetUnitId) : null;
        const spawnX = deadMonster ? deadMonster.x : (targetTeleportPoint?.x ?? selectedUnit.x);
        const spawnY = deadMonster ? deadMonster.y : (targetTeleportPoint?.y ?? selectedUnit.y);

        soundManager.playMagicSpell();
        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, selectedUnit.id, 'magical', 0, skill, { x: spawnX, y: spawnY });
        }

        addFloatingNumber(spawnX, spawnY, '💀 Esqueleto Reanimado!', 'status', '#94A3B8');

        const newSkeleton: Unit = {
          id: `skeleton_resurrected_${Date.now()}`,
          name: 'Esqueleto Reanimado',
          className: 'Esqueleto',
          faction: 'player',
          isSummoned: true,
          summonTurnsLeft: 2,
          summonedByUnitId: selectedUnit.id,
          summonedBySkillId: skill.id,
          level: selectedUnit.level,
          xp: 0,
          maxXp: 100,
          maxHp: 1,
          currentHp: 1,
          atk: Math.max(1, Math.min(Math.max(1, selectedUnit.mag - 1), Math.round(selectedUnit.mag * 0.6))),
          mag: Math.max(1, Math.min(Math.max(1, selectedUnit.mag - 1), Math.round(selectedUnit.mag * 0.5))),
          def: 0,
          res: 0,
          mov: 3,
          range: 1,
          x: spawnX,
          y: spawnY,
          hasMoved: false,
          hasAttacked: false,
          isDead: false,
          color: '#E2E8F0',
          avatarKey: 'skeleton',
          skills: [JSON.parse(JSON.stringify(SKILLS.golpe_esqueleto))],
          learnedSkillIds: ['golpe_esqueleto'],
          statusEffects: [{ type: 'summon_lifetime', duration: 2, value: 2, appliedTurn: turnNumberRef.current }],
          damageDealt: 0,
          kills: 0,
        };

        const updatedSkills = selectedUnit.skills.map((s) =>
          s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s
        );

        const isNefalimCorpseExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimCorpseExtra) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        const updatedUnits = units.map((u) => {
          if (u.id === selectedUnit.id) {
            return {
              ...u,
              hasAttacked: isNefalimCorpseExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimCorpseExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
            };
          }
          if (deadMonster && u.id === deadMonster.id) {
            return { ...u, corpseConsumed: true };
          }
          return u;
        });

        const finalNewSkeleton: Unit = selectedUnit.lineageEmpowerSummonsFirstTurn
          ? (() => {
              const shieldVal = Math.max(1, Math.round(newSkeleton.maxHp * 0.10));
              addFloatingNumber(newSkeleton.x, newSkeleton.y, `🌿 Fortalecido (+20% Dano, +${shieldVal} Escudo)!`, 'status', '#22C55E');
              return {
                ...newSkeleton,
                statusEffects: [
                  ...(newSkeleton.statusEffects || []).filter((e) => e.type !== 'fortalecido' && e.type !== 'shield'),
                  { type: 'fortalecido', duration: 1, value: 20, appliedTurn: turnNumberRef.current },
                  { type: 'shield', duration: 1, value: shieldVal, appliedTurn: turnNumberRef.current },
                ],
              };
            })()
          : newSkeleton;

        updatedUnits.push(finalNewSkeleton);
        setUnits(updatedUnits);
        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => {
            let updated = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            const prevStats = updated.lineageQuestStats || {};
            updated = {
              ...updated,
              lineageQuestStats: {
                ...prevStats,
                skillsCast: (prevStats.skillsCast || 0) + 1,
                summonsCreated: (prevStats.summonsCreated || 0) + 1,
              },
            };
            const newLineages = checkLineageUnlockQuests(updated);
            if (newLineages.length > 0) {
              updated = {
                ...updated,
                unlockedLineages: Array.from(new Set([...(updated.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
              };
              setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
            }
            progressRef.current = updated;
            savePlayerProgress(updated);
            return updated;
          });
        }
        setTargetTeleportPoint(null);
        setTargetUnitId(null);
        setSelectedAction(isNefalimCorpseExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 1.6. Necromancer Skeleton Army Skill
      if (skill && skill.summonType === 'skeleton_army') {
        soundManager.playMagicSpell();
        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, selectedUnit.id, 'magical', 1, skill);
        }

        const occupied = new Set(units.filter((u) => !u.isDead).map((u) => `${u.x},${u.y}`));
        const freeTiles: Point[] = [];
        const gWidth = grid[0]?.length || 10;
        const gHeight = grid.length || 8;

        for (let r = 1; r <= 3 && freeTiles.length < 3; r++) {
          for (let dx = -r; dx <= r && freeTiles.length < 3; dx++) {
            for (let dy = -r; dy <= r && freeTiles.length < 3; dy++) {
              if (Math.abs(dx) + Math.abs(dy) === 0) continue;
              const nx = selectedUnit.x + dx;
              const ny = selectedUnit.y + dy;
              if (
                nx >= 0 && nx < gWidth &&
                ny >= 0 && ny < gHeight &&
                grid[ny]?.[nx]?.isWalkable &&
                !occupied.has(`${nx},${ny}`) &&
                !freeTiles.some((t) => t.x === nx && t.y === ny)
              ) {
                freeTiles.push({ x: nx, y: ny });
                occupied.add(`${nx},${ny}`);
              }
            }
          }
        }

        const now = Date.now();
        const spawnedSkeletons: Unit[] = freeTiles.map((tile, i) => ({
          id: `skeleton_army_${now}_${i}`,
          name: `Esqueleto Servo ${i + 1}`,
          className: 'Esqueleto',
          faction: 'player',
          isSummoned: true,
          summonTurnsLeft: 2,
          summonedByUnitId: selectedUnit.id,
          summonedBySkillId: skill.id,
          level: selectedUnit.level,
          xp: 0,
          maxXp: 100,
          maxHp: 1,
          currentHp: 1,
          atk: Math.max(1, Math.min(Math.max(1, selectedUnit.mag - 1), Math.round(selectedUnit.mag * 0.6))),
          mag: Math.max(1, Math.min(Math.max(1, selectedUnit.mag - 1), Math.round(selectedUnit.mag * 0.5))),
          def: 0,
          res: 0,
          mov: 3,
          range: 1,
          x: tile.x,
          y: tile.y,
          hasMoved: false,
          hasAttacked: false,
          isDead: false,
          color: '#E2E8F0',
          avatarKey: 'skeleton',
          skills: [JSON.parse(JSON.stringify(SKILLS.golpe_esqueleto))],
          learnedSkillIds: ['golpe_esqueleto'],
          statusEffects: [{ type: 'summon_lifetime', duration: 2, value: 2, appliedTurn: turnNumberRef.current }],
          damageDealt: 0,
          kills: 0,
        }));

        spawnedSkeletons.forEach((skel) => {
          addFloatingNumber(skel.x, skel.y, '💀 Esqueleto Erguido!', 'status', '#94A3B8');
        });

        const updatedSkills = selectedUnit.skills.map((s) =>
          s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s
        );

        const isNefalimArmyExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimArmyExtra) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        const updatedUnits = units.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              hasAttacked: isNefalimArmyExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimArmyExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
            }
            : u
        );

        const empoweredSkeletons: Unit[] = selectedUnit.lineageEmpowerSummonsFirstTurn
          ? spawnedSkeletons.map((sk) => {
              const shieldVal = Math.max(1, Math.round(sk.maxHp * 0.10));
              addFloatingNumber(sk.x, sk.y, `🌿 Fortalecido (+20% Dano, +${shieldVal} Escudo)!`, 'status', '#22C55E');
              return {
                ...sk,
                statusEffects: [
                  ...(sk.statusEffects || []).filter((e) => e.type !== 'fortalecido' && e.type !== 'shield'),
                  { type: 'fortalecido', duration: 1, value: 20, appliedTurn: turnNumberRef.current },
                  { type: 'shield', duration: 1, value: shieldVal, appliedTurn: turnNumberRef.current },
                ],
              };
            })
          : spawnedSkeletons;

        setUnits([...updatedUnits, ...empoweredSkeletons]);
        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => {
            let updated = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            const prevStats = updated.lineageQuestStats || {};
            updated = {
              ...updated,
              lineageQuestStats: {
                ...prevStats,
                skillsCast: (prevStats.skillsCast || 0) + 1,
                summonsCreated: (prevStats.summonsCreated || 0) + empoweredSkeletons.length,
              },
            };
            const newLineages = checkLineageUnlockQuests(updated);
            if (newLineages.length > 0) {
              updated = {
                ...updated,
                unlockedLineages: Array.from(new Set([...(updated.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
              };
              setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
            }
            progressRef.current = updated;
            savePlayerProgress(updated);
            return updated;
          });
        }
        setTargetTeleportPoint(null);
        setTargetUnitId(null);
        setSelectedAction(isNefalimArmyExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      const target = (skill && skill.targetType === 'self')
        ? selectedUnit
        : units.find((u) => u.id === targetUnitId);
      if (!target) {
        setIsAnimatingAction(false);
        return;
      }

      // 0.96. Sacrifício Explosivo (sacrifica uma invocação aliada em área 2 sem stun)
      if (skill?.id === 'sacrificio_explosivo') {
        const sacrificedSummon = units.find((u) => u.id === targetUnitId);
        if (!sacrificedSummon || !sacrificedSummon.isSummoned) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Apenas invocações podem ser sacrificadas!', 'status', '#EF4444');
          setIsAnimatingAction(false);
          return;
        }

        soundManager.playMagicSpell();
        const originX = sacrificedSummon.x;
        const originY = sacrificedSummon.y;

        if (boardRef.current) {
          await boardRef.current.playDeathAnimation(sacrificedSummon.id);
        }
        addFloatingNumber(originX, originY, '💥 Detonação da Criatura!', 'status', '#EF4444');

        const boomRadius = 2;
        const boomTiles = getAoETiles({ x: originX, y: originY }, boomRadius, grid[0].length, grid.length, 'circle', { x: originX, y: originY });
        const baseMagDmg = Math.max(1, Math.round(selectedUnit.mag * (skill.power || 2.2)));

        let updatedUnitsAfterSacrifice = units.map((u) => {
          if (u.id === sacrificedSummon.id) {
            return {
              ...u,
              currentHp: 0,
              isDead: true,
              statusEffects: [],
            };
          }
          return u;
        });

        const enemiesHit = updatedUnitsAfterSacrifice.filter(
          (u) => u.faction === 'enemy' && !u.isDead && boomTiles.some((pt) => pt.x === u.x && pt.y === u.y)
        );

        for (const enemy of enemiesHit) {
          const enemyRes = enemy.res || 0;
          const actualDmg = Math.max(1, Math.round(baseMagDmg * (100 / (100 + enemyRes))));
          const nextHp = Math.max(0, enemy.currentHp - actualDmg);
          const enemyDead = nextHp === 0;

          addFloatingNumber(enemy.x, enemy.y, `-${actualDmg}`, 'magical', '#EF4444');
          if (enemyDead && boardRef.current) {
            boardRef.current.playDeathAnimation(enemy.id);
          }

          updatedUnitsAfterSacrifice = updatedUnitsAfterSacrifice.map((u) =>
            u.id === enemy.id ? { ...u, currentHp: nextHp, isDead: enemyDead } : u
          );
        }

        const updatedSkills = selectedUnit.skills.map((s) =>
          s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s
        );

        const isNefalimSacrificeExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimSacrificeExtra) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        let finalUnitsAfterSacrifice = updatedUnitsAfterSacrifice.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              hasAttacked: isNefalimSacrificeExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimSacrificeExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
            }
            : u
        );

        const splitCheck = await checkAndTriggerChimeraSplit(finalUnitsAfterSacrifice);
        if (splitCheck.didSplit) {
          finalUnitsAfterSacrifice = splitCheck.updatedUnits;
        }

        const crystalCheck = await checkAndTriggerCrystalDestruction(finalUnitsAfterSacrifice);
        if (crystalCheck.didTrigger) {
          finalUnitsAfterSacrifice = crystalCheck.updatedUnits;
        }

        setUnits(finalUnitsAfterSacrifice);

        setSelectedUnitId(isNefalimSacrificeExtra ? selectedUnit.id : null);
        setSelectedAction(isNefalimSacrificeExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        setTargetTeleportPoint(null);
        setDamagePreview(null);
        setIsAnimatingAction(false);
        setTimeout(() => checkBattleStatusWithUnits(finalUnitsAfterSacrifice), 200);
        return;
      }

      // 0.97. Melhorias de Torres/Construtos do Artífice (Manutenção de Campo, Calibração Modular, Sobrecarga do Núcleo)
      if (skill && isArtificeTowerUpgradeSkill(skill.id)) {
        const targetTower = units.find((u) => u.id === targetUnitId);
        if (!targetTower || targetTower.isDead || !isArtificeConstruct(targetTower)) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Selecione uma torre/construto do Artífice!', 'status', '#EF4444');
          setIsAnimatingAction(false);
          return;
        }

        soundManager.playUpgrade();
        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, targetTower.id, 'healing', 0, skill);
        }

        const upgradeRes = applyArtificeTowerUpgrade(targetTower, skill.id, turnNumberRef.current);
        if (upgradeRes.healedAmount > 0) {
          addFloatingNumber(targetTower.x, targetTower.y, `+${upgradeRes.healedAmount}`, 'healing', '#56E59A');
        }
        addFloatingNumber(targetTower.x, targetTower.y, upgradeRes.summaryText, 'status', upgradeRes.accentColor);

        const useKitsuneReset = Boolean(selectedUnit.lineageKitsuneFreeSkillReset && !selectedUnit.hasUsedKitsuneReset);
        if (useKitsuneReset) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '🦊 Truque Místico (Sem Recarga)!', 'status', '#F472B6');
        }

        const updatedSkills = selectedUnit.skills.map((s) =>
          s.id === skill.id
            ? { ...s, currentCooldown: useKitsuneReset ? 0 : s.cooldownMax, lastUsedTurn: turnNumberRef.current }
            : s
        );

        const isNefalimExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimExtra) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        const finalUnitsAfterUpgrade = units.map((u) => {
          if (u.id === targetTower.id) {
            return upgradeRes.updatedTower;
          }
          if (u.id === selectedUnit.id) {
            return {
              ...u,
              hasAttacked: isNefalimExtra ? false : true,
              hasUsedKitsuneReset: useKitsuneReset ? true : u.hasUsedKitsuneReset,
              nefalimExtraAttackUsed: isNefalimExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
            };
          }
          return u;
        });

        setUnits(finalUnitsAfterUpgrade);
        setSelectedUnitId(isNefalimExtra ? selectedUnit.id : null);
        setSelectedAction(isNefalimExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        setTargetTeleportPoint(null);
        setDamagePreview(null);
        setIsAnimatingAction(false);
        return;
      }

      // 2. Self-targeting skill (e.g. Buffs, Escudos, Pacto de Sangue, Resistência Suprema, Âncora Delta, Dança Magna Lambda, Ultimate Zeta, Overclock 0 FPS)
      if (skill && skill.targetType === 'self' && skill.damageType === 'healing') {
        const isTimeUltimate = Boolean(
          skill.resetsAllCooldownsOnCast ||
          skill.id === 'valsa_reflexos_zeta' ||
          skill.id === 'oitava_bala_het'
        );
        const isShinobiUltimate = skill.id === 'tela_azul_fatal';
        const shinobiSelfState = getShinobiGlitchState(selectedUnit);
        const isShinobiSelfAwakened = Boolean(shinobiSelfState.isShinobi && shinobiSelfState.isAwakened && !isShinobiUltimate);

        if (isTimeUltimate) {
          soundManager.playVictory();
          if (timeStopVisualTimerRef.current) clearTimeout(timeStopVisualTimerRef.current);
          if (timeStopBannerTimerRef.current) clearTimeout(timeStopBannerTimerRef.current);
          setIsTimeStopVisualActive(true);
          setIsTimeStopBannerActive(true);

          timeStopBannerTimerRef.current = setTimeout(() => {
            setIsTimeStopBannerActive(false);
          }, 3800);
          timeStopVisualTimerRef.current = setTimeout(() => {
            setIsTimeStopVisualActive(false);
          }, 10000);
        } else if (isShinobiUltimate) {
          soundManager.playVictory();
          if (glitchVisualTimerRef.current) clearTimeout(glitchVisualTimerRef.current);
          if (shinobiUltBannerTimerRef.current) clearTimeout(shinobiUltBannerTimerRef.current);
          setIsGlitchVisualActive(true);
          setIsShinobiUltBannerActive(true);
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚡ OVERCLOCK 0 FPS: +2 AÇÕES AWAKENED!', 'status', '#22D3EE');
          shinobiUltBannerTimerRef.current = setTimeout(() => {
            setIsShinobiUltBannerActive(false);
          }, 3600);
          glitchVisualTimerRef.current = setTimeout(() => setIsGlitchVisualActive(false), 4500);
        } else {
          soundManager.playHeal();
        }

        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, selectedUnit.id, 'healing', skill.aoeRadius || 0, skill);
        }

        let currentUnitHp = selectedUnit.currentHp;
        let nextCasterX = selectedUnit.x;
        let nextCasterY = selectedUnit.y;
        let nextTimeAnchor = selectedUnit.timeAnchor;

        // Special: Pacto de Sangue / hpCostPercent sacrifices HP (down to at least 1 HP)
        const hpCostPct = skill.hpCostPercent ?? (skill.id === 'pacto_de_sangue' ? 20 : 0);
        if (hpCostPct > 0) {
          const hpCost = Math.max(1, Math.round(selectedUnit.currentHp * (hpCostPct / 100)));
          currentUnitHp = Math.max(1, currentUnitHp - hpCost);
          addFloatingNumber(selectedUnit.x, selectedUnit.y, `-${hpCost} (Sacrifício)`, 'status', '#E65353');
        }

        // Special: Resistência Suprema recovers 50% max HP (or scaled if evolved)
        const hadExcessHeal = selectedUnit.statusEffects?.some(
          (e) => e.type === 'excess_heal' && e.duration > 0
        );
        const hadExcessShield = selectedUnit.statusEffects?.some(
          (e) => e.type === 'excess_shield' && e.duration > 0
        );

        let isHealSkill = false;
        const selfTile = gridRef.current?.[selectedUnit.y]?.[selectedUnit.x];
        const isSelfKernelNull = Boolean(selfTile?.kernelNullTurns && selfTile.kernelNullTurns > 0);
        const isSelfAntiHealed = Boolean(selfTile?.antiHealPermanent) || isSelfKernelNull;
        const selfAntiHealMsg = isSelfKernelNull
          ? '🚫 Cura Bloqueada (Zona Nula BSOD)!'
          : '🚫 Cura Bloqueada (Solo Amaldiçoado)!';
        const selfAntiHealColor = isSelfKernelNull ? '#38BDF8' : '#A855F7';

        if (skill.id === 'resistencia_suprema' || skill.id === 'infusao_revigorante') {
          if (isSelfAntiHealed) {
            addFloatingNumber(selectedUnit.x, selectedUnit.y, selfAntiHealMsg, 'status', selfAntiHealColor);
          } else {
            isHealSkill = true;
            const defaultRatio = skill.id === 'infusao_revigorante' ? 0.4 : 0.5;
            const ratio = skill.power ? Math.min(1.0, skill.power) : defaultRatio;
            let healAmt = Math.max(1, Math.round(selectedUnit.maxHp * ratio));
            if (hadExcessHeal) {
              healAmt = Math.max(1, Math.round(healAmt * 0.5));
              addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Cura excessiva (-50%)!', 'status', '#FACC15');
            } else {
              addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Cura excessiva aplicada!', 'status', '#F59E0B');
            }
            currentUnitHp = Math.min(selectedUnit.maxHp, currentUnitHp + healAmt);
            addFloatingNumber(selectedUnit.x, selectedUnit.y, `+${healAmt} (${Math.round(ratio * 100)}% HP)`, 'healing', '#56E59A');
          }
        } else if (skill.damageType === 'healing' && skill.power && skill.power > 0) {
          if (isSelfAntiHealed) {
            addFloatingNumber(selectedUnit.x, selectedUnit.y, selfAntiHealMsg, 'status', selfAntiHealColor);
          } else {
            isHealSkill = true;
            const healStat = skill.healsWithAtk ? selectedUnit.atk : selectedUnit.mag;
            let healAmt = Math.max(1, Math.round(healStat * skill.power));
            const isCurandeiro =
              (selectedUnit.className || '').toLowerCase().includes('curandeiro') ||
              (selectedUnit.avatarKey || '').toLowerCase().includes('cleric');
            if (isCurandeiro) {
              const lostHp = Math.max(0, selectedUnit.maxHp - currentUnitHp);
              healAmt += Math.round(lostHp * 0.10);
            }
            if (hadExcessHeal) {
              healAmt = Math.max(1, Math.round(healAmt * 0.5));
              addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Cura excessiva (-50%)!', 'status', '#FACC15');
            } else {
              addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Cura excessiva aplicada!', 'status', '#F59E0B');
            }
            currentUnitHp = Math.min(selectedUnit.maxHp, currentUnitHp + healAmt);
            addFloatingNumber(selectedUnit.x, selectedUnit.y, `+${healAmt}`, 'healing', '#56E59A');
          }
        }

        let updatedEffects = [...(selectedUnit.statusEffects || [])];
        if (skill.cleansesDebuffs) {
          const prevCount = updatedEffects.length;
          updatedEffects = updatedEffects.filter((e) => !isDebuffStatus(e.type));
          if (updatedEffects.length < prevCount) {
            addFloatingNumber(nextCasterX, nextCasterY, '✨ Debuffs Purificados!', 'status', '#38BDF8');
          }
        }
        let givesShield = false;
        let isAnchorRewind = false;

        // Special: Âncora do Passado: Delta (2-step mark & rewind)
        if (skill.isTimeAnchor) {
          if (!selectedUnit.timeAnchor) {
            nextTimeAnchor = {
              x: selectedUnit.x,
              y: selectedUnit.y,
              hp: selectedUnit.currentHp,
              turnsLeft: 2,
              appliedTurn: turnNumberRef.current,
            };
            addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚓ Âncora do Passado Fixada!', 'status', '#F59E0B');
            const baseAnchorShieldRatio =
              isShinobiSelfAwakened && skill.id === 'jutsu_clone_estatico'
                ? 0.70
                : (skill.shieldPercentOfAtk || 0.50);
            const shieldAmt = Math.max(1, Math.round(selectedUnit.atk * baseAnchorShieldRatio));
            const finalShield = hadExcessShield ? Math.max(1, Math.round(shieldAmt * 0.5)) : shieldAmt;
            givesShield = true;
            updatedEffects = [
              ...updatedEffects.filter((e) => e.type !== 'shield'),
              { type: 'shield', duration: 2, value: finalShield, appliedTurn: turnNumberRef.current },
            ];
            soundManager.playShield();
            addFloatingNumber(selectedUnit.x, selectedUnit.y, `+${finalShield} Escudo`, 'shield', '#38BDF8');
            if (isShinobiSelfAwakened && skill.id === 'jutsu_clone_estatico') {
              updatedEffects = [
                ...updatedEffects.filter((e) => e.type !== 'buff_mov'),
                { type: 'buff_mov', duration: 2, value: 2, appliedTurn: turnNumberRef.current },
              ];
              addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚡ [0 FPS AWAKENED] Escudo 70% ATK & +2 MOV!', 'status', '#EC4899');
            }
          } else {
            isAnchorRewind = true;
            const anchor = selectedUnit.timeAnchor;
            const { x: destX, y: destY } = findNearestFreeWalkableTile(grid, units, selectedUnit.id, anchor.x, anchor.y);

            if (boardRef.current && (destX !== selectedUnit.x || destY !== selectedUnit.y)) {
              await boardRef.current.playMoveAnimation(selectedUnit.id, selectedUnit.x, selectedUnit.y, destX, destY);
            }
            nextCasterX = destX;
            nextCasterY = destY;

            const restoredHp = Math.min(selectedUnit.maxHp, Math.max(currentUnitHp, anchor.hp));
            const healedByAnchor = restoredHp - currentUnitHp;
            currentUnitHp = restoredHp;

            const prevEffectCount = updatedEffects.length;
            updatedEffects = updatedEffects.filter((e) => !isDebuffStatus(e.type));
            if (updatedEffects.length < prevEffectCount) {
              addFloatingNumber(destX, destY, '✨ Debuffs Purificados!', 'status', '#38BDF8');
            }
            if (healedByAnchor > 0) {
              isHealSkill = true;
              addFloatingNumber(destX, destY, `+${healedByAnchor} HP (Passado)`, 'healing', '#56E59A');
            }
            addFloatingNumber(destX, destY, '⏪ Rebobinado!', 'status', '#FBBF24');
            soundManager.playMagicSpell();
            nextTimeAnchor = undefined;
          }
        }

        const handleSelfStatusEffect = (effToProcess?: StatusEffect) => {
          if (!effToProcess) return;
          const eff = { ...effToProcess, appliedTurn: turnNumberRef.current };
          if (eff.type === 'shield') {
            givesShield = true;
            const scalingBonus = selectedUnit.lineageHealShieldFlatScalingBonus || 0;
            if (skill.shieldPercentOfMaxHp) {
              eff.value = Math.max(1, Math.round(selectedUnit.maxHp * (skill.shieldPercentOfMaxHp + scalingBonus)));
            } else if (skill.shieldPercentOfMag) {
              eff.value = Math.max(1, Math.round(selectedUnit.mag * (skill.shieldPercentOfMag + scalingBonus)));
            } else if (skill.shieldPercentOfAtk) {
              eff.value = Math.max(1, Math.round(selectedUnit.atk * (skill.shieldPercentOfAtk + scalingBonus)));
            }
            if (selectedUnit.lineageShieldReflectRatio) {
              eff.reflectRatio = Math.max(eff.reflectRatio || 0, selectedUnit.lineageShieldReflectRatio);
            }
            if (hadExcessShield) {
              eff.value = Math.max(1, Math.round(eff.value * 0.5));
              addFloatingNumber(nextCasterX, nextCasterY, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
            }
            if (eff.reflectRatio) {
              addFloatingNumber(nextCasterX, nextCasterY, `+${eff.value} Escudo Espinhoso (${Math.round(eff.reflectRatio * 100)}% Reflexão)`, 'shield', '#F97316');
            } else {
              addFloatingNumber(nextCasterX, nextCasterY, `+${eff.value} Escudo`, 'shield', '#38BDF8');
            }
          } else if (eff.type === 'buff_atk') {
            addFloatingNumber(nextCasterX, nextCasterY, `+${eff.value}% Dano`, 'status', '#F97316');
          } else if (eff.type === 'buff_mov') {
            addFloatingNumber(nextCasterX, nextCasterY, `+${eff.value} Movimento!`, 'status', '#38BDF8');
          } else if (eff.type === 'invisible') {
            addFloatingNumber(nextCasterX, nextCasterY, 'Invisível!', 'status', '#8B5CF6');
          } else if (eff.type === 'taunt') {
            addFloatingNumber(nextCasterX, nextCasterY, 'Provocando Inimigos!', 'status', '#EF4444');
            // Mostra feedback visual nos inimigos dentro do alcance de até 3 casas
            const affectedMonsters = units.filter(
              (u) =>
                u.faction === 'enemy' &&
                !u.isDead &&
                Math.max(Math.abs(u.x - nextCasterX), Math.abs(u.y - nextCasterY)) <= 3
            );
            affectedMonsters.forEach((m) => {
              addFloatingNumber(m.x, m.y, 'Provocado!', 'status', '#EF4444');
            });
          }
          updatedEffects = [...updatedEffects.filter((e) => e.type !== eff.type), eff];
        };

        handleSelfStatusEffect(skill.statusEffect);
        handleSelfStatusEffect(skill.secondaryStatusEffect);
        if (skill.casterStatusEffect) {
          handleSelfStatusEffect(skill.casterStatusEffect);
        }

        if (isHealSkill) {
          updatedEffects = [
            ...updatedEffects.filter((e) => e.type !== 'excess_heal'),
            { type: 'excess_heal', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
          ];
        }

        if (givesShield) {
          updatedEffects = [
            ...updatedEffects.filter((e) => e.type !== 'excess_shield'),
            { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
          ];
        }

        if (isShinobiSelfAwakened && skill.id === 'espelhamento_fantasma') {
          updatedEffects = [
            ...updatedEffects.filter((e) => e.type !== 'invisible' && e.type !== 'buff_atk'),
            { type: 'invisible', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
            { type: 'buff_atk', duration: 2, value: 20, appliedTurn: turnNumberRef.current },
          ];
          addFloatingNumber(nextCasterX, nextCasterY, '⚡ [0 FPS AWAKENED] Invisível & +20% ATK!', 'status', '#EC4899');
        }

        if (isShinobiUltimate) {
          const existingDodge = updatedEffects.find((e) => e.type === 'dodge_counter' && e.duration > 0);
          if (!existingDodge) {
            updatedEffects = [
              ...updatedEffects.filter((e) => e.type !== 'dodge_counter'),
              { type: 'dodge_counter', duration: 1, value: 120, appliedTurn: turnNumberRef.current },
            ];
          }
        }

        let nextSelfGlitchMeter = selectedUnit.glitchMeter || 0;
        let nextSelfOverclockLeft = selectedUnit.overclockActionsLeft || 0;
        let nextSelfOverclockMarks = selectedUnit.overclockStoredMarks || [];
        let grantsShinobiSelfZeroFpsExtra = false;
        let triggeredSelfZeroFps = false;

        if (isShinobiUltimate) {
          nextSelfGlitchMeter = 100;
          nextSelfOverclockLeft = 2;
          nextSelfOverclockMarks = [];
        } else if (shinobiSelfState.isShinobi) {
          if (shinobiSelfState.isOverclockActive) {
            nextSelfOverclockLeft = Math.max(0, nextSelfOverclockLeft - 1);
            if (nextSelfOverclockLeft > 0) {
              grantsShinobiSelfZeroFpsExtra = true;
              addFloatingNumber(nextCasterX, nextCasterY, `⚡ OVERCLOCK 0 FPS (${nextSelfOverclockLeft} ação restante)!`, 'status', '#22D3EE');
            } else {
              nextSelfGlitchMeter = 0;
            }
          } else if (isShinobiSelfAwakened) {
            nextSelfGlitchMeter = 0;
          } else {
            const gain = getShinobiSkillGlitchGain(skill);
            const res = addShinobiGlitch(nextSelfGlitchMeter, gain);
            nextSelfGlitchMeter = res.nextMeter;
            if (res.hitZeroFps) {
              soundManager.playUpgrade();
              const existingDodge = updatedEffects.find((e) => e.type === 'dodge_counter' && e.duration > 0);
              if (!existingDodge) {
                updatedEffects = [
                  ...updatedEffects.filter((e) => e.type !== 'dodge_counter'),
                  { type: 'dodge_counter', duration: 1, value: 120, appliedTurn: turnNumberRef.current },
                ];
              }
              if (selectedUnit.glitchZeroFpsTriggeredTurn !== turnNumberRef.current) {
                grantsShinobiSelfZeroFpsExtra = true;
                triggeredSelfZeroFps = true;
                addFloatingNumber(nextCasterX, nextCasterY, '⚡ 0 FPS ATINGIDO! +1 Ação Extra & Skill AWAKENED!', 'status', '#EC4899');
              } else {
                addFloatingNumber(nextCasterX, nextCasterY, '⚡ 0 FPS ATINGIDO! Próxima Skill AWAKENED!', 'status', '#EC4899');
              }
            } else {
              addFloatingNumber(nextCasterX, nextCasterY, `⚡ +${gain}% Glitch (${nextSelfGlitchMeter}%)`, 'status', '#22D3EE');
            }
          }
        }

        const isFreeSelfSkill = Boolean(skill?.isFreeAction);
        const nextSkillUsesCount = (isTimeUltimate || isShinobiUltimate)
          ? 0
          : isFreeSelfSkill
            ? (selectedUnit.skillUsesCount || 0)
            : (selectedUnit.skillUsesCount || 0) + 1;
        const reduceAmt = skill.reducesAllCooldownsOnCast || 0;
        const updatedSkills = selectedUnit.skills.map((s) => {
          if (s.requiredSkillUses && s.requiredSkillUses > 0) {
            if (isFreeSelfSkill) return s;
            return {
              ...s,
              currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount),
              lastUsedTurn: s.id === skill.id ? turnNumberRef.current : s.lastUsedTurn,
            };
          }
          if (isTimeUltimate || isShinobiUltimate) {
            return { ...s, currentCooldown: 0 };
          }
          if (reduceAmt > 0) {
            if (s.id === skill.id) {
              return { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current };
            }
            return { ...s, currentCooldown: Math.max(0, s.currentCooldown - reduceAmt) };
          }
          if (skill.isTimeAnchor && s.id === skill.id && !isAnchorRewind) {
            // 1st cast of Âncora do Passado keeps it ready for the 2nd cast (rewind)
            return { ...s, currentCooldown: 0 };
          }
          return s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s;
        });

        // Extra action on self (Dança Magna: Lambda / Ultimate Zeta / Overclock 0 FPS / 0 FPS Natural)
        const grantsSelfExtraTurn = Boolean((skill?.grantsExtraTurn && skill.targetType === 'self') || grantsShinobiSelfZeroFpsExtra);
        if (grantsSelfExtraTurn) {
          soundManager.playUpgrade();
          if (isShinobiUltimate) {
            addFloatingNumber(nextCasterX, nextCasterY, '⚡ Recargas Zeradas & 100% Glitch (0 FPS)!', 'status', '#EC4899');
          } else if (isTimeUltimate) {
            addFloatingNumber(nextCasterX, nextCasterY, '⏳ Cooldowns Resetados!', 'status', '#38BDF8');
            addFloatingNumber(nextCasterX, nextCasterY, '⏱️ +1 Turno Extra!', 'status', '#FBBF24');
          } else if (reduceAmt > 0) {
            addFloatingNumber(nextCasterX, nextCasterY, `⏳ -${reduceAmt} Cooldown em Todas!`, 'status', '#38BDF8');
            addFloatingNumber(nextCasterX, nextCasterY, '⏱️ +1 Ação Concedida!', 'status', '#F59E0B');
          } else if (!grantsShinobiSelfZeroFpsExtra) {
            addFloatingNumber(nextCasterX, nextCasterY, '⏱️ Ação Extra Concedida!', 'status', '#DC2626');
          }
        } else if (reduceAmt > 0) {
          addFloatingNumber(nextCasterX, nextCasterY, `⏳ -${reduceAmt} Cooldown em Todas!`, 'status', '#38BDF8');
        }

        // Random Tarot effect for O Louco
        if (skill?.id === 'arcano_o_louco') {
          const roll = Math.random();
          if (roll < 0.34) {
            updatedEffects = [...updatedEffects.filter((e) => e.type !== 'buff_atk'), { type: 'buff_atk', duration: 2, value: 25, appliedTurn: turnNumberRef.current }];
            addFloatingNumber(nextCasterX, nextCasterY, '🃏 O Louco (+25% Dano)!', 'status', '#F97316');
          } else if (roll < 0.67) {
            updatedEffects = [...updatedEffects.filter((e) => e.type !== 'buff_mov'), { type: 'buff_mov', duration: 2, value: 1, appliedTurn: turnNumberRef.current }];
            addFloatingNumber(nextCasterX, nextCasterY, '🃏 O Louco (+1 Movimento)!', 'status', '#38BDF8');
          } else {
            updatedEffects = [...updatedEffects.filter((e) => e.type !== 'shield'), { type: 'shield', duration: 2, value: 45, appliedTurn: turnNumberRef.current }];
            addFloatingNumber(nextCasterX, nextCasterY, '🃏 O Louco (+45 Escudo)!', 'shield', '#FACC15');
          }
        }

        if (isFreeSelfSkill) {
          addFloatingNumber(nextCasterX, nextCasterY, '🐎 Ação Livre! Movimento Restaurado!', 'status', '#38BDF8');
        }

        const isNefalimSelfExtra =
          !grantsSelfExtraTurn &&
          !isFreeSelfSkill &&
          Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimSelfExtra) {
          addFloatingNumber(nextCasterX, nextCasterY, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        let updatedUnits = units.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              x: nextCasterX,
              y: nextCasterY,
              currentHp: currentUnitHp,
              hasAttacked: isFreeSelfSkill ? u.hasAttacked : (grantsSelfExtraTurn || isNefalimSelfExtra ? false : true),
              hasMoved: grantsSelfExtraTurn || skill.grantsCantoMove ? false : u.hasMoved,
              nefalimExtraAttackUsed: grantsSelfExtraTurn || isFreeSelfSkill
                ? u.nefalimExtraAttackUsed
                : isNefalimSelfExtra
                  ? true
                  : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: grantsSelfExtraTurn || isFreeSelfSkill ? false : true,
              skills: updatedSkills,
              statusEffects: updatedEffects,
              skillUsesCount: nextSkillUsesCount,
              timeAnchor: nextTimeAnchor,
              glitchMeter: shinobiSelfState.isShinobi ? nextSelfGlitchMeter : u.glitchMeter,
              overclockActionsLeft: shinobiSelfState.isShinobi ? nextSelfOverclockLeft : u.overclockActionsLeft,
              overclockStoredMarks: shinobiSelfState.isShinobi ? nextSelfOverclockMarks : u.overclockStoredMarks,
              glitchZeroFpsTriggeredTurn: triggeredSelfZeroFps ? turnNumberRef.current : u.glitchZeroFpsTriggeredTurn,
            }
            : u
        );

        // Ultimate Zeta: Invoca 2 clones em ladrilhos adjacentes por 2 turnos + Escudo de 70% ATK em todos aliados
        if (isTimeUltimate) {
          const cloneCount = skill.summonCloneCount || 2;
          const gW = grid[0]?.length || 10;
          const gH = grid.length || 8;
          const occupied = new Set(updatedUnits.filter((u) => !u.isDead).map((u) => `${u.x},${u.y}`));
          const freeTiles: Point[] = [];

          for (let r = 1; r <= 3 && freeTiles.length < cloneCount; r++) {
            for (let dy = -r; dy <= r && freeTiles.length < cloneCount; dy++) {
              for (let dx = -r; dx <= r && freeTiles.length < cloneCount; dx++) {
                if (dx === 0 && dy === 0) continue;
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
                const nx = nextCasterX + dx;
                const ny = nextCasterY + dy;
                if (nx >= 0 && nx < gW && ny >= 0 && ny < gH && grid[ny]?.[nx]?.isWalkable && !occupied.has(`${nx},${ny}`)) {
                  freeTiles.push({ x: nx, y: ny });
                  occupied.add(`${nx},${ny}`);
                }
              }
            }
          }

          const getCloneStat = (val: number, ratio: number) => Math.max(1, Math.min(Math.max(1, val - 1), Math.round(val * ratio)));
          const nowTs = Date.now();
          let timeClonesCreated = 0;
          freeTiles.forEach((pt, idx) => {
            addFloatingNumber(pt.x, pt.y, '⏳ Versão Paralela Manifestada!', 'status', '#DC2626');
            const cloneMaxHp = getCloneStat(selectedUnit.maxHp, 0.5);
            const cloneEffects: StatusEffect[] = [
              { type: 'summon_lifetime', duration: 2, value: 2, appliedTurn: turnNumberRef.current },
            ];
            if (selectedUnit.lineageEmpowerSummonsFirstTurn) {
              const shieldVal = Math.max(1, Math.round(cloneMaxHp * 0.10));
              addFloatingNumber(pt.x, pt.y, `🌿 Fortalecido (+20% Dano, +${shieldVal} Escudo)!`, 'status', '#22C55E');
              cloneEffects.push(
                { type: 'fortalecido', duration: 1, value: 20, appliedTurn: turnNumberRef.current },
                { type: 'shield', duration: 1, value: shieldVal, appliedTurn: turnNumberRef.current }
              );
            }
            timeClonesCreated++;
            updatedUnits.push({
              id: `summon_dancarina_${nowTs}_${idx}`,
              name: `Versão Paralela ${idx + 1}`,
              className: 'Versão Paralela',
              faction: 'player',
              isSummoned: true,
              summonTurnsLeft: 2,
              summonedByUnitId: selectedUnit.id,
              summonedBySkillId: skill.id,
              level: selectedUnit.level,
              xp: 0,
              maxXp: 100,
              maxHp: cloneMaxHp,
              currentHp: cloneMaxHp,
              atk: getCloneStat(selectedUnit.atk, 0.8),
              mag: getCloneStat(selectedUnit.mag, 0.8),
              def: getCloneStat(selectedUnit.def, 0.5),
              res: getCloneStat(selectedUnit.res, 0.5),
              mov: selectedUnit.mov,
              range: selectedUnit.range,
              x: pt.x,
              y: pt.y,
              hasMoved: false,
              hasAttacked: false,
              isDead: false,
              color: '#DC2626',
              avatarKey: 'dancarina_tempo',
              skinId: selectedUnit.skinId,
              skills: [JSON.parse(JSON.stringify(SKILLS.estocada_clone_eco))],
              learnedSkillIds: ['estocada_clone_eco'],
              statusEffects: cloneEffects,
              damageDealt: 0,
              kills: 0,
            });
          });
          if (timeClonesCreated > 0 && selectedUnit.faction === 'player' && !isTrainingMode) {
            setProgress((prev) => {
              const prevStats = prev.lineageQuestStats || {};
              let p = {
                ...prev,
                lineageQuestStats: {
                  ...prevStats,
                  summonsCreated: (prevStats.summonsCreated || 0) + timeClonesCreated,
                },
              };
              const newLineages = checkLineageUnlockQuests(p);
              if (newLineages.length > 0) {
                p = {
                  ...p,
                  unlockedLineages: Array.from(new Set([...(p.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
                };
                setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
              }
              progressRef.current = p;
              savePlayerProgress(p);
              return p;
            });
          }

          const globalShieldVal = Math.max(1, Math.round(selectedUnit.atk * (skill.allAlliesShieldPercentOfAtk || 0.70)));
          soundManager.playShield();
          updatedUnits = updatedUnits.map((u) => {
            if (u.faction === selectedUnit.faction && !u.isDead) {
              addFloatingNumber(u.x, u.y, `+${globalShieldVal} Escudo Temporal`, 'shield', '#38BDF8');
              const shEff: StatusEffect = { type: 'shield', duration: 2, value: globalShieldVal, appliedTurn: turnNumberRef.current };
              const curEffs = (u.statusEffects || []).filter((e) => e.type !== 'shield');
              return { ...u, statusEffects: [...curEffs, shEff] };
            }
            return u;
          });
        }

        // Suporte do Invocador afeta APENAS invocações aliadas
        if (skill.id === 'furia_da_matilha') {
          updatedUnits = updatedUnits.map((u) => {
            if (u.faction === selectedUnit.faction && !u.isDead && u.isSummoned) {
              addFloatingNumber(u.x, u.y, '+25% Dano (Uivo)', 'status', '#F97316');
              addFloatingNumber(u.x, u.y, '+2 Movimento', 'status', '#38BDF8');
              const effAtk: StatusEffect = { type: 'buff_atk', duration: 2, value: 25, appliedTurn: turnNumberRef.current };
              const effMov: StatusEffect = { type: 'buff_mov', duration: 2, value: 2, appliedTurn: turnNumberRef.current };
              const currentEffs = (u.statusEffects || []).filter((e) => e.type !== 'buff_atk' && e.type !== 'buff_mov');
              return { ...u, statusEffects: [...currentEffs, effAtk, effMov] };
            }
            return u;
          });
        } else if (skill.id === 'armadura_da_fera') {
          updatedUnits = updatedUnits.map((u) => {
            if (u.faction === selectedUnit.faction && !u.isDead && u.isSummoned) {
              addFloatingNumber(u.x, u.y, '+80 Escudo', 'shield', '#38BDF8');
              const shieldEff: StatusEffect = { type: 'shield', duration: 2, value: 80, appliedTurn: turnNumberRef.current };
              const currentEffs = (u.statusEffects || []).filter((e) => e.type !== 'shield');
              return { ...u, statusEffects: [...currentEffs, shieldEff] };
            }
            return u;
          });
        }

        // Espelhar habilidades em si mesma nas Versões Paralelas (Zeta)
        if (!isTimeUltimate) {
          const parallelClones = updatedUnits.filter(
            (u) =>
              !u.isDead &&
              u.isSummoned &&
              u.summonedByUnitId === selectedUnit.id &&
              (u.className === 'Versão Paralela' || u.className === 'Eco Temporal' || u.summonedBySkillId === 'valsa_reflexos_zeta' || u.summonedBySkillId === 'oitava_bala_het')
          );
          for (const parallelClone of parallelClones) {
            addFloatingNumber(parallelClone.x, parallelClone.y, '⏳ Ação Espelhada!', 'status', '#DC2626');
            let cloneEffects = [...(parallelClone.statusEffects || [])];
            if (skill?.statusEffect) {
              const cloneEff = { ...skill.statusEffect, appliedTurn: turnNumberRef.current };
              cloneEffects = [...cloneEffects.filter((e) => e.type !== cloneEff.type), cloneEff];
            }
            if (skill?.casterStatusEffect) {
              const cloneEff = { ...skill.casterStatusEffect, appliedTurn: turnNumberRef.current };
              cloneEffects = [...cloneEffects.filter((e) => e.type !== cloneEff.type), cloneEff];
            }
            updatedUnits = updatedUnits.map((u) => (u.id === parallelClone.id ? { ...u, statusEffects: cloneEffects } : u));
          }
        }

        // Pavio Rápido (Canhoneiro): Detona TODOS os Barris de Pólvora do mapa ao mesmo tempo!
        let selfBarrelDmg = 0;
        let selfBarrelKills = 0;
        if (skill.detonatesAllBarrels) {
          const allBarrels = updatedUnits.filter((u) => !u.isDead && isPowderBarrelUnit(u));
          if (allBarrels.length > 0) {
            const buffedCaster = updatedUnits.find((u) => u.id === selectedUnit.id) || selectedUnit;
            const detRes = await detonateBarrelChain(
              allBarrels.map((b) => b.id),
              updatedUnits,
              buffedCaster,
              {
                triggerSkill: skill,
                extraBonusPercent: skill.barrelChainBonusDamagePercent || 0,
                chainRange: skill.barrelChainRangeOverride || DEFAULT_BARREL_CHAIN_RANGE,
              }
            );
            updatedUnits = detRes.updatedUnits.map((u) =>
              u.id === selectedUnit.id
                ? { ...u, damageDealt: u.damageDealt + detRes.totalDmgDone, kills: u.kills + detRes.totalKills }
                : u
            );
            selfBarrelDmg = detRes.totalDmgDone;
            selfBarrelKills = detRes.totalKills;
          } else {
            addFloatingNumber(nextCasterX, nextCasterY, '🛢️ Nenhum Barril ativo no mapa!', 'status', '#F59E0B');
          }
        }

        setUnits(updatedUnits);

        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          const selfHealDone = Math.max(0, currentUnitHp - selectedUnit.currentHp);
          setProgress((prev) => {
            let updated = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            if (selfBarrelDmg > 0) updated = incrementClassStat(updated, selectedUnit.className, 'damage_dealt', selfBarrelDmg);
            if (selfBarrelKills > 0) updated = incrementClassStat(updated, selectedUnit.className, 'kills', selfBarrelKills);
            const prevStats = updated.lineageQuestStats || {};
            updated = {
              ...updated,
              lineageQuestStats: {
                ...prevStats,
                skillsCast: (prevStats.skillsCast || 0) + 1,
                healingDone: (prevStats.healingDone || 0) + selfHealDone,
              },
            };
            const newLineages = checkLineageUnlockQuests(updated);
            if (newLineages.length > 0) {
              updated = {
                ...updated,
                unlockedLineages: Array.from(new Set([...(updated.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
              };
              setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
            }
            progressRef.current = updated;
            savePlayerProgress(updated);
            return updated;
          });
        }

        if (skill.detonatesAllBarrels && selfBarrelKills > 0) {
          const splitCheck = await checkAndTriggerChimeraSplit(updatedUnits);
          if (splitCheck.didSplit) updatedUnits = splitCheck.updatedUnits;
          const crystalCheck = await checkAndTriggerCrystalDestruction(updatedUnits);
          if (crystalCheck.didTrigger) updatedUnits = crystalCheck.updatedUnits;
          setUnits(updatedUnits);
          setTimeout(() => checkBattleStatusWithUnits(updatedUnits), 250);
        }

        setTargetUnitId(null);
        setSelectedAction(isFreeSelfSkill ? (skill.grantsCantoMove ? 'move' : 'attack') : (isNefalimSelfExtra ? 'attack' : 'none'));
        setActiveSkill(null);
        setIsAnimatingAction(false);
        if (grantsSelfExtraTurn || isNefalimSelfExtra || isFreeSelfSkill) {
          setSelectedUnitId(selectedUnit.id);
        }
        return;
      }

      // 2.47. Cavaleiro: Garupa do Corcel (galopa até um aliado, coloca-o na garupa e traz para o lado do Cavaleiro!)
      if (
        skill?.isAllyMountRescue &&
        target.faction === 'player' &&
        !isPowderBarrelUnit(target) &&
        target.id !== selectedUnit.id
      ) {
        soundManager.playStep();
        soundManager.playShield();
        const knightOriginX = selectedUnit.x;
        const knightOriginY = selectedUnit.y;
        const allyOriginX = target.x;
        const allyOriginY = target.y;

        const rescueSpot = findNearestSafeAdjacentTile(
          { x: knightOriginX, y: knightOriginY },
          grid,
          units,
          [selectedUnit.id, target.id]
        );

        if (boardRef.current) {
          // Galopa até o aliado e volta carregando-o na garupa!
          await boardRef.current.playMoveAnimation(selectedUnit.id, knightOriginX, knightOriginY, allyOriginX, allyOriginY);
          if (rescueSpot) {
            await Promise.all([
              boardRef.current.playMoveAnimation(selectedUnit.id, allyOriginX, allyOriginY, knightOriginX, knightOriginY),
              boardRef.current.playMoveAnimation(target.id, allyOriginX, allyOriginY, rescueSpot.x, rescueSpot.y),
            ]);
          } else {
            await boardRef.current.playMoveAnimation(selectedUnit.id, allyOriginX, allyOriginY, knightOriginX, knightOriginY);
          }
          await boardRef.current.playAttackAnimation(selectedUnit.id, target.id, 'healing', 0, skill);
        }

        const finalAllyX = rescueSpot ? rescueSpot.x : allyOriginX;
        const finalAllyY = rescueSpot ? rescueSpot.y : allyOriginY;
        const shieldVal = Math.max(1, Math.round(selectedUnit.maxHp * (skill.shieldPercentOfMaxHp || 0.15)));

        addFloatingNumber(
          finalAllyX,
          finalAllyY,
          rescueSpot ? `🐎 Resgatado na Garupa! +${shieldVal} Escudo` : `🛡️ Protegido! +${shieldVal} Escudo`,
          'shield',
          '#38BDF8'
        );
        addFloatingNumber(knightOriginX, knightOriginY, `+${shieldVal} Escudo (Escolta)`, 'shield', '#38BDF8');

        const nextSkillUsesCount = (selectedUnit.skillUsesCount || 0) + 1;
        const updatedSkills = selectedUnit.skills.map((s) => {
          if (s.requiredSkillUses && s.requiredSkillUses > 0 && s.id !== skill.id) {
            return { ...s, currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount) };
          }
          return s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s;
        });
        const isNefalimRescueExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);

        const finalUnits = units.map((u) => {
          if (u.id === target.id) {
            let allyEffs = (u.statusEffects || []).filter((e) => !isDebuffStatus(e.type) && e.type !== 'shield');
            allyEffs.push({ type: 'shield', duration: 2, value: shieldVal, appliedTurn: turnNumberRef.current });
            return {
              ...u,
              x: finalAllyX,
              y: finalAllyY,
              statusEffects: allyEffs,
            };
          }
          if (u.id === selectedUnit.id) {
            const knightEffs = [
              ...(u.statusEffects || []).filter((e) => e.type !== 'shield'),
              { type: 'shield' as const, duration: 2, value: shieldVal, appliedTurn: turnNumberRef.current },
            ];
            return {
              ...u,
              hasAttacked: isNefalimRescueExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimRescueExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
              statusEffects: knightEffs,
              skillUsesCount: nextSkillUsesCount,
            };
          }
          return u;
        });

        setUnits(finalUnits);
        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1));
        }
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        setTargetTeleportPoint(null);
        setSelectedAction(isNefalimRescueExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 2.45. Canhoneiro: Chute de Barril (chuta um Barril até 3 casas à frente e detona na chegada/colisão!)
      if (skill?.id === 'disparo_de_estilhacos' && isPowderBarrelUnit(target)) {
        soundManager.playPhysicalAttack();
        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, target.id, 'physical', 0, skill);
        }

        const dx = target.x - selectedUnit.x;
        const dy = target.y - selectedUnit.y;
        let pushX = 0;
        let pushY = 0;
        if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) pushX = Math.sign(dx);
        else if (dy !== 0) pushY = Math.sign(dy);

        const gridW = grid[0]?.length || 0;
        const gridH = grid.length || 0;
        const maxSteps = (skill.knockback || 3) + (selectedUnit.lineageExtraPushDistance || 0);
        let currX = target.x;
        let currY = target.y;
        let stepsMoved = 0;
        const initialBarrelIds = [target.id];

        for (let s = 0; s < maxSteps; s++) {
          const nextX = currX + pushX;
          const nextY = currY + pushY;
          const inB = nextX >= 0 && nextX < gridW && nextY >= 0 && nextY < gridH;
          const walk = inB && grid[nextY][nextX].isWalkable;
          const blocker = inB ? units.find((u) => !u.isDead && u.id !== target.id && u.x === nextX && u.y === nextY) : undefined;
          if (inB && walk && !blocker) {
            currX = nextX;
            currY = nextY;
            stepsMoved++;
          } else {
            if (blocker && isPowderBarrelUnit(blocker)) {
              initialBarrelIds.push(blocker.id);
            }
            break;
          }
        }

        let workingUnits = [...units];
        if (stepsMoved > 0) {
          if (boardRef.current) {
            await boardRef.current.playMoveAnimation(target.id, target.x, target.y, currX, currY);
          }
          workingUnits = workingUnits.map((u) => (u.id === target.id ? { ...u, x: currX, y: currY } : u));
          addFloatingNumber(currX, currY, '🥾 Barril Chutado!', 'status', '#F97316');
        }

        const detRes = await detonateBarrelChain(initialBarrelIds, workingUnits, selectedUnit, {
          triggerSkill: skill,
          extraBonusPercent: skill.barrelChainBonusDamagePercent || 10,
          chainRange: skill.barrelChainRangeOverride || DEFAULT_BARREL_CHAIN_RANGE,
          propagateStatus: [{ type: 'debuff_def', duration: 2, value: 20 }],
        });

        // Ações Livres de posicionar barril não acumulam carga extra da Suprema no mesmo turno
        const nextSkillUsesCount = skill.isFreeAction
          ? (selectedUnit.skillUsesCount || 0)
          : (selectedUnit.skillUsesCount || 0) + 1;
        const updatedSkills = selectedUnit.skills.map((s) => {
          if (!skill.isFreeAction && s.requiredSkillUses && s.requiredSkillUses > 0 && s.id !== skill.id) {
            return { ...s, currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount) };
          }
          return s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s;
        });

        const isNefalimKickExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        let finalUnits = detRes.updatedUnits.map((u) =>
          u.id === selectedUnit.id
            ? {
              ...u,
              hasAttacked: isNefalimKickExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimKickExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
              skillUsesCount: nextSkillUsesCount,
              damageDealt: u.damageDealt + detRes.totalDmgDone,
              kills: u.kills + detRes.totalKills,
            }
            : u
        );

        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => {
            let p = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            if (detRes.totalDmgDone > 0) p = incrementClassStat(p, selectedUnit.className, 'damage_dealt', detRes.totalDmgDone);
            if (detRes.totalKills > 0) p = incrementClassStat(p, selectedUnit.className, 'kills', detRes.totalKills);
            progressRef.current = p;
            savePlayerProgress(p);
            return p;
          });
        }

        const splitCheck = await checkAndTriggerChimeraSplit(finalUnits);
        if (splitCheck.didSplit) finalUnits = splitCheck.updatedUnits;
        const crystalCheck = await checkAndTriggerCrystalDestruction(finalUnits);
        if (crystalCheck.didTrigger) finalUnits = crystalCheck.updatedUnits;

        setUnits(finalUnits);
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        setTargetTeleportPoint(null);
        setSelectedAction(isNefalimKickExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        setTimeout(() => checkBattleStatusWithUnits(finalUnits), 200);
        return;
      }

      // 2.46. Canhoneiro: Canhão Humano & Barril em Aliado (dispara aliado 3 casas à frente + escudo + deixa barril!)
      if (
        skill?.id === 'canhao_colossal' &&
        target.faction === 'player' &&
        !isPowderBarrelUnit(target) &&
        target.id !== selectedUnit.id
      ) {
        soundManager.playPhysicalAttack();
        soundManager.playShield();
        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, target.id, 'physical', 0, skill);
        }

        const allyOriginX = target.x;
        const allyOriginY = target.y;
        const dx = target.x - selectedUnit.x;
        const dy = target.y - selectedUnit.y;
        let pushX = 0;
        let pushY = 0;
        if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) pushX = Math.sign(dx);
        else if (dy !== 0) pushY = Math.sign(dy);

        const gridW = grid[0]?.length || 0;
        const gridH = grid.length || 0;
        let currX = target.x;
        let currY = target.y;
        let steps = 0;
        for (let s = 0; s < 3; s++) {
          const nextX = currX + pushX;
          const nextY = currY + pushY;
          const inB = nextX >= 0 && nextX < gridW && nextY >= 0 && nextY < gridH;
          const walk = inB && grid[nextY][nextX].isWalkable;
          const occupied = inB && units.some((u) => !u.isDead && u.id !== target.id && u.x === nextX && u.y === nextY);
          if (inB && walk && !occupied) {
            currX = nextX;
            currY = nextY;
            steps++;
          } else {
            break;
          }
        }

        if (steps > 0 && boardRef.current) {
          await boardRef.current.playMoveAnimation(target.id, allyOriginX, allyOriginY, currX, currY);
        }

        const shieldVal = Math.max(1, Math.round(selectedUnit.atk * (skill.shieldPercentOfAtk || 0.45)));
        addFloatingNumber(currX, currY, `🚀 Canhão Humano! +${shieldVal} Escudo & +15% ATK`, 'shield', '#38BDF8');

        let workingUnits = units;
        const canDropOriginBarrel = steps > 0 && grid[allyOriginY]?.[allyOriginX]?.isWalkable;
        if (canDropOriginBarrel) {
          const lim = enforceBarrelLimit(workingUnits, selectedUnit.id, 1);
          workingUnits = lim.units;
          for (const oldB of lim.removedBarrels) {
            if (boardRef.current) boardRef.current.playDeathAnimation(oldB.id);
          }
        }

        // Ações Livres de posicionar barril não acumulam carga extra da Suprema no mesmo turno
        const nextSkillUsesCount = skill.isFreeAction
          ? (selectedUnit.skillUsesCount || 0)
          : (selectedUnit.skillUsesCount || 0) + 1;
        const updatedSkills = selectedUnit.skills.map((s) => {
          if (!skill.isFreeAction && s.requiredSkillUses && s.requiredSkillUses > 0 && s.id !== skill.id) {
            return { ...s, currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount) };
          }
          return s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s;
        });
        const isNefalimAllyLaunchExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);

        const finalUnits = workingUnits.map((u) => {
          if (u.id === target.id) {
            const filtered = (u.statusEffects || []).filter((e) => e.type !== 'shield' && e.type !== 'buff_atk');
            return {
              ...u,
              x: currX,
              y: currY,
              statusEffects: [
                ...filtered,
                { type: 'shield' as const, duration: 2, value: shieldVal, appliedTurn: turnNumberRef.current },
                { type: 'buff_atk' as const, duration: 2, value: 15, appliedTurn: turnNumberRef.current },
              ],
            };
          }
          if (u.id === selectedUnit.id) {
            return {
              ...u,
              hasAttacked: isNefalimAllyLaunchExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimAllyLaunchExtra ? true : u.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
              skillUsesCount: nextSkillUsesCount,
            };
          }
          return u;
        });

        if (canDropOriginBarrel) {
          const originBarrel = createPowderBarrelUnit(
            selectedUnit,
            allyOriginX,
            allyOriginY,
            'standard',
            undefined,
            turnNumberRef.current
          );
          finalUnits.push(originBarrel);
          addFloatingNumber(allyOriginX, allyOriginY, '🛢️ Barril Armado!', 'status', '#EA580C');
        }

        setUnits(finalUnits);
        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1));
        }
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        setTargetTeleportPoint(null);
        setSelectedAction(isNefalimAllyLaunchExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 2.5. Iota: A Zona Relógio (creates 3x3 clock-hand zone on target ground)
      if (skill && skill.createsClockZoneTurns && skill.createsClockZoneTurns > 0) {
        const zoneCenter = targetAoEPoint || { x: target.x, y: target.y };
        soundManager.playMagicSpell();
        if (boardRef.current) {
          await boardRef.current.playAttackAnimation(selectedUnit.id, selectedUnit.id, 'magical', skill.aoeRadius || 1, skill, zoneCenter);
        }

        const zoneTiles = getAoETiles(
          zoneCenter,
          skill.aoeRadius || 1,
          grid[0].length,
          grid.length,
          skill.aoeType || 'clock_hand_3x3',
          { x: selectedUnit.x, y: selectedUnit.y }
        );
        const zoneKeySet = new Set(zoneTiles.map((pt) => `${pt.x},${pt.y}`));

        setGrid((prevGrid) => {
          const nextGrid = prevGrid.map((row, ry) =>
            row.map((cell, rx) =>
              zoneKeySet.has(`${rx},${ry}`)
                ? { ...cell, clockZoneTurns: skill.createsClockZoneTurns }
                : cell
            )
          );
          gridRef.current = nextGrid;
          return nextGrid;
        });

        addFloatingNumber(zoneCenter.x, zoneCenter.y, `⏳ Zona Relógio (${skill.createsClockZoneTurns}T)!`, 'status', '#FBBF24');

        const isNefalimClockExtra = Boolean(selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed);
        if (isNefalimClockExtra) {
          addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Ataque Básico Adicional (Nefalim)!', 'status', '#F59E0B');
        }

        const nextSkillUsesCount = (selectedUnit.skillUsesCount || 0) + 1;
        const updatedUnits = units.map((u) => {
          let nextU = u;
          if (u.id === selectedUnit.id) {
            const updatedSkills = u.skills.map((s) => {
              if (s.requiredSkillUses && s.requiredSkillUses > 0 && s.id !== skill.id) {
                return { ...s, currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount) };
              }
              return s.id === skill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s;
            });
            nextU = {
              ...nextU,
              hasAttacked: isNefalimClockExtra ? false : true,
              nefalimExtraAttackUsed: isNefalimClockExtra ? true : nextU.nefalimExtraAttackUsed,
              nefalimSkillUsedThisTurn: true,
              skills: updatedSkills,
              skillUsesCount: nextSkillUsesCount,
            };
          }

          if (!u.isDead && zoneKeySet.has(`${u.x},${u.y}`)) {
            if (u.faction === 'player') {
              const curEffs = (nextU.statusEffects || []).filter((e) => e.type !== 'buff_mov');
              nextU = {
                ...nextU,
                statusEffects: [...curEffs, { type: 'buff_mov', duration: 2, value: 2, appliedTurn: turnNumberRef.current }],
              };
              addFloatingNumber(u.x, u.y, '+2 Movimento (Relógio)!', 'status', '#38BDF8');
            } else {
              const isImmune = (nextU.statusEffects || []).some((e) => e.type === 'immune' && e.duration > 0);
              if (!isImmune) {
                const curEffs = (nextU.statusEffects || []).filter((e) => e.type !== 'slow' && e.type !== 'debuff_def');
                nextU = {
                  ...nextU,
                  statusEffects: [
                    ...curEffs,
                    { type: 'slow', duration: 2, value: 2, appliedTurn: turnNumberRef.current },
                    { type: 'debuff_def', duration: 2, value: 20, appliedTurn: turnNumberRef.current },
                  ],
                };
                addFloatingNumber(u.x, u.y, '-2 Mov & -20% Def (Relógio)!', 'status', '#EF4444');
              }
            }
          }
          return nextU;
        });

        setUnits(updatedUnits);
        if (selectedUnit.faction === 'player' && !isTrainingMode) {
          setProgress((prev) => {
            let updated = incrementClassStat(prev, selectedUnit.className, 'skill_uses', 1);
            const prevStats = updated.lineageQuestStats || {};
            updated = {
              ...updated,
              lineageQuestStats: {
                ...prevStats,
                skillsCast: (prevStats.skillsCast || 0) + 1,
              },
            };
            progressRef.current = updated;
            savePlayerProgress(updated);
            return updated;
          });
        }

        setTargetTeleportPoint(null);
        setTargetAoEPoint(null);
        setTargetUnitId(null);
        setSelectedAction(isNefalimClockExtra ? 'attack' : 'none');
        setActiveSkill(null);
        setIsAnimatingAction(false);
        return;
      }

      // 3. Offensive / Targeted Combat Actions
      let attackerEffects = [...(selectedUnit.statusEffects || [])];
      let currentAttackerHp = selectedUnit.currentHp;

      // Offensive sacrifice skills (e.g. Berserker attacks)
      if (skill?.hpCostPercent && skill.hpCostPercent > 0) {
        const hpCost = Math.max(1, Math.round(currentAttackerHp * (skill.hpCostPercent / 100)));
        currentAttackerHp = Math.max(1, currentAttackerHp - hpCost);
        addFloatingNumber(selectedUnit.x, selectedUnit.y, `-${hpCost} (Sacrifício)`, 'status', '#E65353');
      }

      // Attacking breaks invisibility (surprise sneak attack!)
      const wasInvisible = attackerEffects.some((e) => e.type === 'invisible' && e.duration > 0);
      if (wasInvisible) {
        attackerEffects = attackerEffects.filter((e) => e.type !== 'invisible');
        addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Emboscada!', 'status', '#F59E0B');
      }

      // Teleport / Blink to target (e.g. Passo das Sombras, Investida Pesada)
      let finalAttackerX = selectedUnit.x;
      let finalAttackerY = selectedUnit.y;

      if (skill?.teleportToTarget || skill?.id === 'passo_das_sombras' || skill?.id === 'investida_pesada') {
        const candidateAdjacent = [
          { x: target.x + 1, y: target.y },
          { x: target.x - 1, y: target.y },
          { x: target.x, y: target.y + 1 },
          { x: target.x, y: target.y - 1 },
          { x: target.x + 1, y: target.y + 1 },
          { x: target.x + 1, y: target.y - 1 },
          { x: target.x - 1, y: target.y + 1 },
          { x: target.x - 1, y: target.y - 1 },
        ].filter(
          (pt) =>
            pt.x >= 0 &&
            pt.x < grid[0].length &&
            pt.y >= 0 &&
            pt.y < grid.length &&
            grid[pt.y][pt.x].isWalkable &&
            !units.some((u) => !u.isDead && u.id !== selectedUnit.id && u.x === pt.x && u.y === pt.y)
        );

        if (candidateAdjacent.length > 0) {
          candidateAdjacent.sort(
            (a, b) =>
              Math.abs(a.x - selectedUnit.x) + Math.abs(a.y - selectedUnit.y) -
              (Math.abs(b.x - selectedUnit.x) + Math.abs(b.y - selectedUnit.y))
          );
          const dest = candidateAdjacent[0];
          if (dest.x !== selectedUnit.x || dest.y !== selectedUnit.y) {
            if (boardRef.current) {
              await boardRef.current.playMoveAnimation(selectedUnit.id, selectedUnit.x, selectedUnit.y, dest.x, dest.y);
            }
            finalAttackerX = dest.x;
            finalAttackerY = dest.y;
            addFloatingNumber(
              dest.x,
              dest.y,
              skill.id === 'passo_das_sombras' ? 'Passo Sombrio!' : 'Avanço!',
              'status',
              '#A855F7'
            );
          }
        }
      }

      // Cavaleiro: distância percorrida durante teleportToTarget soma ao Ímpeto de Galope!
      const chargeMoveDist = Math.abs(finalAttackerX - selectedUnit.x) + Math.abs(finalAttackerY - selectedUnit.y);
      const effectiveAttackerForDamage: Unit =
        isCavalryKnight(selectedUnit) && chargeMoveDist > 0
          ? {
            ...selectedUnit,
            cavalryMomentumTiles: Math.min(
              MAX_CAVALRY_MOMENTUM_TILES,
              (selectedUnit.cavalryMomentumTiles || 0) + chargeMoveDist
            ),
          }
          : selectedUnit;
      const activeMomentumPct = getCavalryMomentumPercent(effectiveAttackerForDamage);
      if (isCavalryKnight(selectedUnit) && activeMomentumPct > 0 && (!skill || skill.damageType !== 'healing')) {
        addFloatingNumber(finalAttackerX, finalAttackerY, `🐎 +${activeMomentumPct}% Ímpeto!`, 'status', '#38BDF8');
      }

      // ALCHEMIST MIXTURES CHECK ON NORMAL ATTACK:
      const alchemistSummary = !skill ? getAlchemistMixtureSummary(selectedUnit) : null;
      const alchemistMixes = alchemistSummary ? alchemistSummary.mixtures : [];
      const alchemistBonusDmgPercent = alchemistSummary ? alchemistSummary.damageBonusPercent : 0;
      const alchemistAoe = alchemistSummary ? alchemistSummary.aoeRadius : 0;
      const alchemistLifesteal = alchemistSummary ? alchemistSummary.lifestealPercent : 0;
      const alchemistIgnoresShield = alchemistSummary ? alchemistSummary.ignoresShield : false;
      const alchemistStatusEffects: StatusEffect[] = alchemistSummary ? alchemistSummary.statusEffects : [];

      if (alchemistMixes.length > 0) {
        addFloatingNumber(
          selectedUnit.x,
          selectedUnit.y,
          `🧪 REAÇÃO QUÍMICA (+${alchemistBonusDmgPercent}% Dano)!`,
          'status',
          '#10B981'
        );
      }

      const { finalDamage, isKill, damageType } = rollActualDamage(effectiveAttackerForDamage, target, skill, units);

      if (damageType === 'healing') soundManager.playHeal();
      else if (damageType === 'magical') soundManager.playMagicSpell();
      else soundManager.playPhysicalAttack();

      const aoeCenter = targetAoEPoint || { x: target.x, y: target.y };
      const aoeRadius = (skill?.aoeRadius || 0) || alchemistAoe;

      if (skill?.id === 'cataclisma_omnielemental') {
        soundManager.playVictory();
        if (prismaticVisualTimerRef.current) clearTimeout(prismaticVisualTimerRef.current);
        if (prismaticBannerTimerRef.current) clearTimeout(prismaticBannerTimerRef.current);
        setIsPrismaticVisualActive(true);
        setIsPrismaticBannerActive(true);

        prismaticBannerTimerRef.current = setTimeout(() => {
          setIsPrismaticBannerActive(false);
        }, 3600);
        prismaticVisualTimerRef.current = setTimeout(() => {
          setIsPrismaticVisualActive(false);
        }, 9000);
      }

      if (boardRef.current) {
        await boardRef.current.playAttackAnimation(selectedUnit.id, target.id, damageType, aoeRadius, skill, targetAoEPoint || undefined);
      }

      if (skill?.id === 'lagrimas_rubras') {
        soundManager.playVictory();
        if (voidColorDrainTimerRef.current) {
          clearTimeout(voidColorDrainTimerRef.current);
        }
        if (voidTextBannerTimerRef.current) {
          clearTimeout(voidTextBannerTimerRef.current);
        }
        setIsVoidColorDrainActive(true);
        setIsVoidTextBannerActive(true);

        // O texto roxo gigante permanece na tela por 3 segundos
        voidTextBannerTimerRef.current = setTimeout(() => {
          setIsVoidTextBannerActive(false);
        }, 3000);

        // A tela permanece cinza durante a mensagem e por mais 10 segundos adicionais após a mensagem sumir (total: 13s)
        voidColorDrainTimerRef.current = setTimeout(() => {
          setIsVoidColorDrainActive(false);
        }, 13000);
      }

      const shinobiAttackState = getShinobiGlitchState(selectedUnit);
      const isShinobiAwakenedAttackSkill = Boolean(shinobiAttackState.isShinobi && shinobiAttackState.isAwakened && skill);
      const overclockMarksMap = new Map<string, { targetId: string; storedDamage: number; hits: number }>();
      let overclockDetonationPending = false;
      let overclockDetonationMarksSnapshot: { targetId: string; storedDamage: number; hits: number }[] = [];
      let keepShinobiSelectedForExtraTurn = false;
      if (shinobiAttackState.isOverclockActive && selectedUnit.overclockStoredMarks) {
        for (const mk of selectedUnit.overclockStoredMarks) {
          overclockMarksMap.set(mk.targetId, { ...mk });
        }
      }

      if (isShinobiAwakenedAttackSkill && skill) {
        addFloatingNumber(selectedUnit.x, selectedUnit.y, `⚡ [0 FPS AWAKENED] ${skill.name}!`, 'status', '#EC4899');
      }

      let targetsToHit: Unit[] = [];
      let resolvedHitTiles: Point[] = [];
      const triggeredBarrelIds = new Set<string>();

      if (skill?.detonatesAllBarrels) {
        units.filter((u) => !u.isDead && isPowderBarrelUnit(u)).forEach((b) => triggeredBarrelIds.add(b.id));
      }

      const effectiveChainCount =
        isShinobiAwakenedAttackSkill && skill?.id === 'kunai_corrompida'
          ? 3
          : isShinobiAwakenedAttackSkill && skill?.id === 'shuriken_ricochete_glitch'
            ? 4
            : (skill?.chainCount || 0);

      if (effectiveChainCount > 1) {
        const chainTargets: Unit[] = [target];
        let currentLink = target;
        const maxChains = effectiveChainCount;
        const maxDist = skill?.chainRange || 3;
        const matchFaction = isPowderBarrelUnit(target) ? 'enemy' : target.faction;

        for (let c = 1; c < maxChains; c++) {
          const available = units.filter(
            (u) =>
              (u.faction === matchFaction || (matchFaction === 'enemy' && isPowderBarrelUnit(u))) &&
              !u.isDead &&
              !chainTargets.some((ct) => ct.id === u.id) &&
              Math.abs(u.x - currentLink.x) + Math.abs(u.y - currentLink.y) <= maxDist
          );
          if (available.length === 0) break;
          available.sort(
            (a, b) =>
              (Math.abs(a.x - currentLink.x) + Math.abs(a.y - currentLink.y)) -
              (Math.abs(b.x - currentLink.x) + Math.abs(b.y - currentLink.y))
          );
          const nextTarget = available[0];
          chainTargets.push(nextTarget);
          currentLink = nextTarget;
        }
        targetsToHit = chainTargets;
      } else if (aoeRadius > 0) {
        const matchFaction = skill?.targetType === 'ally' ? 'player' : 'enemy';
        const origin = { x: selectedUnit.x, y: selectedUnit.y };
        const hitTiles = getAoETiles(
          aoeCenter,
          aoeRadius,
          grid[0].length,
          grid.length,
          skill?.aoeType || 'circle',
          origin
        );
        resolvedHitTiles = hitTiles;
        targetsToHit = units.filter(
          (u) =>
            !isPowderBarrelUnit(u) &&
            u.faction === matchFaction &&
            !u.isDead &&
            hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
        );
        // Detecta todos os Barris de Pólvora dentro da área de efeito (detonam em cadeia após o impacto)
        units
          .filter((u) => !u.isDead && isPowderBarrelUnit(u) && hitTiles.some((pt) => pt.x === u.x && pt.y === u.y))
          .forEach((b) => triggeredBarrelIds.add(b.id));
      } else {
        if (skill?.createsObstacle && targetAoEPoint) {
          const unitAtTarget = units.find((u) => !u.isDead && u.x === targetAoEPoint.x && u.y === targetAoEPoint.y);
          targetsToHit = unitAtTarget ? [unitAtTarget] : [];
        } else {
          targetsToHit = [target];
        }
      }

      // Separa Barris de Pólvora de alvos normais para detonação em cadeia limpa
      targetsToHit.filter((u) => isPowderBarrelUnit(u)).forEach((b) => triggeredBarrelIds.add(b.id));
      targetsToHit = targetsToHit.filter((u) => !isPowderBarrelUnit(u));

      let updatedUnits = [...units];

      // Ice / Obstacle Creation (Mago de Gelo)
      if (skill?.createsObstacle) {
        const obsType = skill.createsObstacle;

        // Se o pilar ficar no mesmo bloco que um inimigo, empurra o inimigo para fora do ladrilho!
        const enemyOnPillar = updatedUnits.find(
          (u) => !u.isDead && u.x === aoeCenter.x && u.y === aoeCenter.y && u.faction === 'enemy'
        );

        if (enemyOnPillar) {
          // Direção preferencial: empurrar para longe do conjurador
          const dx = aoeCenter.x - selectedUnit.x;
          const dy = aoeCenter.y - selectedUnit.y;
          let pX = 0;
          let pY = 0;
          if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
            pX = Math.sign(dx);
          } else if (dy !== 0) {
            pY = Math.sign(dy);
          } else {
            pY = 1;
          }

          const candidateDirections: [number, number][] = [
            [pX, pY],
            pX !== 0 ? [0, 1] : [1, 0],
            pX !== 0 ? [0, -1] : [-1, 0],
            [-pX, -pY],
          ];

          let destX = -1;
          let destY = -1;

          for (const [cdX, cdY] of candidateDirections) {
            const cX = aoeCenter.x + cdX;
            const cY = aoeCenter.y + cdY;
            const inBounds = cX >= 0 && cX < grid[0].length && cY >= 0 && cY < grid.length;
            const isWalkable = inBounds && grid[cY][cX].isWalkable && !(cX === aoeCenter.x && cY === aoeCenter.y);
            const isOccupied = inBounds && updatedUnits.some((u) => !u.isDead && u.id !== enemyOnPillar.id && u.x === cX && u.y === cY);
            if (inBounds && isWalkable && !isOccupied) {
              destX = cX;
              destY = cY;
              break;
            }
          }

          // Se as 4 adjacências imediatas estiverem bloqueadas, busca o ladrilho livre mais próximo (raio 2 a 4)
          if (destX === -1) {
            for (let dist = 2; dist <= 4; dist++) {
              for (let ox = -dist; ox <= dist; ox++) {
                for (let oy = -dist; oy <= dist; oy++) {
                  if (Math.abs(ox) + Math.abs(oy) === dist) {
                    const cX = aoeCenter.x + ox;
                    const cY = aoeCenter.y + oy;
                    const inBounds = cX >= 0 && cX < grid[0].length && cY >= 0 && cY < grid.length;
                    const isWalkable = inBounds && grid[cY][cX].isWalkable && !(cX === aoeCenter.x && cY === aoeCenter.y);
                    const isOccupied = inBounds && updatedUnits.some((u) => !u.isDead && u.id !== enemyOnPillar.id && u.x === cX && u.y === cY);
                    if (inBounds && isWalkable && !isOccupied) {
                      destX = cX;
                      destY = cY;
                      break;
                    }
                  }
                }
                if (destX !== -1) break;
              }
              if (destX !== -1) break;
            }
          }

          if (destX !== -1) {
            const fromX = enemyOnPillar.x;
            const fromY = enemyOnPillar.y;
            enemyOnPillar.x = destX;
            enemyOnPillar.y = destY;

            const applyPillarFreezing = (effs: StatusEffect[] = []) => {
              if (obsType !== 'ice_pillar') return effs;
              if (effs.some((e) => e.type === 'immune' && e.duration > 0)) return effs;
              return [
                ...effs.filter((e) => e.type !== 'freezing'),
                { type: 'freezing' as const, duration: 1, value: 20, appliedTurn: turnNumberRef.current },
              ];
            };

            updatedUnits = updatedUnits.map((u) =>
              u.id === enemyOnPillar.id
                ? { ...u, x: destX, y: destY, statusEffects: applyPillarFreezing(u.statusEffects) }
                : u
            );
            targetsToHit = targetsToHit.map((t) =>
              t.id === enemyOnPillar.id
                ? { ...t, x: destX, y: destY, statusEffects: applyPillarFreezing(t.statusEffects) }
                : t
            );

            if (boardRef.current) {
              await boardRef.current.playMoveAnimation(enemyOnPillar.id, fromX, fromY, destX, destY);
            }
            addFloatingNumber(destX, destY, '💨 Empurrado pelo Pilar!', 'status', '#38BDF8');
            if (obsType === 'ice_pillar' && !(enemyOnPillar.statusEffects || []).some((e) => e.type === 'immune' && e.duration > 0)) {
              addFloatingNumber(destX, destY, '❄️ Congelando (-20% DEF/RES)!', 'status', '#38BDF8');
            }
            soundManager.playPhysicalAttack();
          }
        }

        setGrid((prevGrid) => {
          const nextGrid = prevGrid.map((row, rY) =>
            row.map((cell, cX) => {
              if (cX === aoeCenter.x && rY === aoeCenter.y) {
                return {
                  ...cell,
                  obstacle: obsType,
                  isWalkable: false,
                  blocksVision: obsType === 'wall' || obsType === 'ruins' || obsType === 'pillar' || obsType === 'ice_pillar',
                };
              }
              return cell;
            })
          );
          gridRef.current = nextGrid;
          return nextGrid;
        });

        addFloatingNumber(aoeCenter.x, aoeCenter.y, obsType === 'ice_pillar' ? '🧊 Pilar de Gelo!' : 'Barreira Sólida!', 'status', '#38BDF8');
        soundManager.playMagicSpell();
      }
      let totalDmgDone = 0;
      let totalHealDone = 0;
      let totalKills = 0;
      let massiveHitsCount = 0;
      let statusInflictedCount = 0;
      let poisonInflictedCount = 0;
      let bleedInflictedCount = 0;
      let enemiesPushedCount = 0;
      let longRangeHitsCount = 0;
      let isolatedKillsCount = 0;
      let executeKillsCount = 0;
      const enemiesDamagedIds = new Set<string>();
      const killedMonsterTypeIds: string[] = [];
      let reactionCooldownReduction = 0;
      const reactionCasterEffects: StatusEffect[] = [];
      const pendingBurnSpreadOrigins: { x: number; y: number; sourceId: string }[] = [];
      const pendingReactionSplashHits: { x: number; y: number; sourceId: string; damage: number }[] = [];
      const isSingleTargetAttackForRaiju =
        !skill || (!skill.aoeRadius && !skill.aoeType && !skill.isLinePierce && !skill.chainCount && !skill.aoeCenteredOnCaster);
      let pendingRaijuChainHit: { x: number; y: number; sourceId: string; damage: number } | null = null;

      for (const t of targetsToHit) {
        let currentEffects = [...(t.statusEffects || [])];
        const elementalReaction = evaluateOmnimagoReaction(selectedUnit, t, skill);
        const isMain = t.id === target.id;
        const dmgResult = isMain ? { finalDamage, isKill, damageType } : rollActualDamage(effectiveAttackerForDamage, t, skill, units);
        let actualDmg = dmgResult.finalDamage;
        const rawRolledDamageBeforeShield = actualDmg;
        if (elementalReaction) {
          addFloatingNumber(t.x, t.y, `${elementalReaction.emoji} ${elementalReaction.name}!`, 'status', elementalReaction.color);
          if (elementalReaction.reduceCasterCooldowns) {
            reactionCooldownReduction = Math.max(reactionCooldownReduction, elementalReaction.reduceCasterCooldowns);
          }
          if (elementalReaction.bonusCasterEffects && elementalReaction.bonusCasterEffects.length > 0) {
            reactionCasterEffects.push(...elementalReaction.bonusCasterEffects);
          }
        }

        // Cleansing of debuffs (e.g. Purificação Sagrada)
        if (skill?.cleansesDebuffs) {
          const beforeCount = currentEffects.length;
          currentEffects = currentEffects.filter((e) => !isDebuffStatus(e.type));
          if (currentEffects.length < beforeCount) {
            addFloatingNumber(t.x, t.y, 'Purificado!', 'status', '#38BDF8');
          }
        }

        if (t.crystalsAlive) {
          addFloatingNumber(t.x, t.y, '🛡️ Imune pelos Cristais!', 'status', '#A855F7');
          actualDmg = 0;
        }

        // Shield Steal (e.g. Estocada do Porvir: Psi / Lâmina Fantasma 0xFF)
        let didStealShieldOnThisTarget = false;
        if (skill?.stealsShield && dmgResult.damageType !== 'healing') {
          const shIndex = currentEffects.findIndex((e) => e.type === 'shield' && e.value > 0);
          if (shIndex >= 0) {
            didStealShieldOnThisTarget = true;
            const stolenShieldVal = currentEffects[shIndex].value;
            currentEffects.splice(shIndex, 1);
            addFloatingNumber(t.x, t.y, `🛡️ Escudo Roubado (${stolenShieldVal})!`, 'status', '#38BDF8');
            soundManager.playShield();
            attackerEffects = [
              ...attackerEffects.filter((e) => e.type !== 'shield'),
              { type: 'shield', duration: 3, value: stolenShieldVal, appliedTurn: turnNumberRef.current },
            ];
            addFloatingNumber(selectedUnit.x, selectedUnit.y, `+${stolenShieldVal} Escudo Roubado!`, 'shield', '#38BDF8');
          }
        }

        // Shinobi da Ruptura [0 FPS AWAKENED] Lâmina do Bug: purga buffs de ataque/movimento e detona Escudo ativo (50% Dano Verdadeiro)!
        if (isShinobiAwakenedAttackSkill && skill?.id === 'lamina_do_bug' && dmgResult.damageType !== 'healing' && !t.crystalsAlive) {
          const purgedBuffs = currentEffects.some((e) => e.type === 'buff_atk' || e.type === 'buff_mov');
          if (purgedBuffs) {
            currentEffects = currentEffects.filter((e) => e.type !== 'buff_atk' && e.type !== 'buff_mov');
            addFloatingNumber(t.x, t.y, '💥 Buffs Corrompidos & Removidos!', 'status', '#EC4899');
          }
          const shIdx = currentEffects.findIndex((e) => e.type === 'shield' && e.value > 0);
          if (shIdx >= 0) {
            const shVal = currentEffects[shIdx].value;
            currentEffects.splice(shIdx, 1);
            const shieldBlast = Math.max(1, Math.round(shVal * 0.50));
            actualDmg += shieldBlast;
            addFloatingNumber(t.x, t.y, `💥 Escudo Detonado (+${shieldBlast} Verdadeiro)!`, 'status', '#EC4899');
          }
        }

        if (dmgResult.damageType !== 'healing' && actualDmg > 0) {
          if (skill?.ignoresShield || alchemistIgnoresShield || elementalReaction?.ignoresShield || shinobiAttackState.ignoresShield) {
            addFloatingNumber(t.x, t.y, shinobiAttackState.ignoresShield && !skill?.ignoresShield ? '⚡ Ignorou Escudo (Glitch)!' : 'Ignorou Escudo!', 'status', '#A855F7');
          } else {
            let absorbedDamage = 0;
            let reflectPercent = 0;
            for (let i = 0; i < currentEffects.length; i++) {
              if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                const sh = currentEffects[i];
                const dmgAbsorbed = Math.min(sh.value, actualDmg);
                if (sh.reflectRatio) {
                  reflectPercent = Math.max(reflectPercent, sh.reflectRatio);
                }
                absorbedDamage += dmgAbsorbed;
                sh.value -= dmgAbsorbed;
                actualDmg -= dmgAbsorbed;
                addFloatingNumber(t.x, t.y, `-${dmgAbsorbed} (Escudo)`, 'shield', '#38BDF8');
                if (actualDmg === 0) break;
              }
            }
            currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

            if (absorbedDamage > 0 && reflectPercent > 0) {
              const reflectedDmg = Math.max(1, Math.round(absorbedDamage * reflectPercent));
              currentAttackerHp = Math.max(1, currentAttackerHp - reflectedDmg);
              addFloatingNumber(selectedUnit.x, selectedUnit.y, `-${reflectedDmg} (Espinhos)`, 'physical', '#F97316');
              soundManager.playPhysicalAttack();
            }
          }
        }

        let newHp = t.currentHp;
        let allyHasMoved = t.hasMoved;
        let allyHasAttacked = t.hasAttacked;

        if (dmgResult.damageType === 'healing') {
          const hadExcessHeal = currentEffects.some((e) => e.type === 'excess_heal' && e.duration > 0);
          const hadExcessShield = currentEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
          let isHealed = false;
          let isShielded = false;

          const isHealingSpell = (skill && (skill.power > 0 || skill.id === 'resistencia_suprema' || skill.id === 'ressurreicao_mistica')) || actualDmg > 0;
          const targetTileForHeal = gridRef.current?.[t.y]?.[t.x];
          const isTargetKernelNull = Boolean(targetTileForHeal?.kernelNullTurns && targetTileForHeal.kernelNullTurns > 0);
          const isTargetAntiHealed = Boolean(targetTileForHeal?.antiHealPermanent) || isTargetKernelNull;

          if (isHealingSpell) {
            if (isTargetAntiHealed) {
              addFloatingNumber(
                t.x,
                t.y,
                isTargetKernelNull ? '🚫 Cura Bloqueada (Zona Nula BSOD)!' : '🚫 Cura Bloqueada (Solo Amaldiçoado)!',
                'status',
                isTargetKernelNull ? '#38BDF8' : '#A855F7'
              );
            } else {
              isHealed = true;
              if (actualDmg > 0) {
                newHp = Math.min(t.maxHp, t.currentHp + actualDmg);
                totalHealDone += actualDmg;
                addFloatingNumber(t.x, t.y, `+${actualDmg}`, 'healing', '#56E59A');
              }
              if (hadExcessHeal) {
                addFloatingNumber(t.x, t.y, 'Cura excessiva (-50%)!', 'status', '#FACC15');
              } else {
                addFloatingNumber(t.x, t.y, 'Cura excessiva aplicada!', 'status', '#F59E0B');
              }
            }
          }

          // Extra Turn mechanic granted to an ally (Bardo)
          if (skill?.grantsExtraTurn && t.faction === 'player' && t.id !== selectedUnit.id) {
            allyHasMoved = false;
            allyHasAttacked = false;
            addFloatingNumber(t.x, t.y, '+1 Turno / Ação!', 'status', '#F59E0B');
            soundManager.playUpgrade();
          }

          // Support status effects for allies in healing/support skills (Shield, Buff Atk, Invisible, Taunt, etc.)
          const applyTargetSupportEffect = (effToProcess?: StatusEffect) => {
            if (!effToProcess) return;
            const eff = { ...effToProcess, appliedTurn: turnNumberRef.current };
            if (eff.type === 'shield') {
              isShielded = true;
              const scalingBonus = selectedUnit.lineageHealShieldFlatScalingBonus || 0;
              if (skill?.shieldPercentOfMaxHp) {
                eff.value = Math.max(1, Math.round(selectedUnit.maxHp * (skill.shieldPercentOfMaxHp + scalingBonus)));
              } else if (skill?.shieldPercentOfMag) {
                eff.value = Math.max(1, Math.round(selectedUnit.mag * (skill.shieldPercentOfMag + scalingBonus)));
              } else if (skill?.shieldPercentOfAtk) {
                eff.value = Math.max(1, Math.round(selectedUnit.atk * (skill.shieldPercentOfAtk + scalingBonus)));
              }
              if (selectedUnit.lineageShieldReflectRatio) {
                eff.reflectRatio = Math.max(eff.reflectRatio || 0, selectedUnit.lineageShieldReflectRatio);
              }
              if (selectedUnit.lineageHealShieldBonusPercent) {
                eff.value = Math.max(1, Math.round(eff.value * (1 + selectedUnit.lineageHealShieldBonusPercent / 100)));
              }
              if (hadExcessShield) {
                eff.value = Math.max(1, Math.round(eff.value * 0.5));
                addFloatingNumber(t.x, t.y, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
              }
              if (eff.reflectRatio) {
                addFloatingNumber(t.x, t.y, `+${eff.value} Escudo Espinhoso (${Math.round(eff.reflectRatio * 100)}% Reflexão)`, 'shield', '#F97316');
              } else {
                addFloatingNumber(t.x, t.y, `+${eff.value} Escudo`, 'shield', '#38BDF8');
              }
            } else if (eff.type === 'buff_atk') {
              addFloatingNumber(t.x, t.y, `+${eff.value}% Dano`, 'status', '#F97316');
            } else if (eff.type === 'buff_mov') {
              addFloatingNumber(t.x, t.y, `+${eff.value} Movimento!`, 'status', '#38BDF8');
            } else if (eff.type === 'invisible') {
              addFloatingNumber(t.x, t.y, 'Invisível!', 'status', '#8B5CF6');
            } else if (eff.type === 'taunt') {
              addFloatingNumber(t.x, t.y, 'Provocação!', 'status', '#EF4444');
            } else if (eff.type === 'immune') {
              addFloatingNumber(t.x, t.y, '🛡️ Invulnerável!', 'status', '#FBBF24');
            } else if (eff.type === 'stun') {
              allyHasMoved = true;
              allyHasAttacked = true;
              addFloatingNumber(t.x, t.y, '⏳ Preso no Tempo!', 'status', '#38BDF8');
            }
            currentEffects = [...currentEffects.filter((e) => e.type !== eff.type), eff];
          };

          if (skill?.statusEffect) {
            applyTargetSupportEffect(skill.statusEffect);
          }

          if (skill?.secondaryStatusEffect) {
            applyTargetSupportEffect(skill.secondaryStatusEffect);
          }

          // Linhagem Celestial: Escudos e curas também fornecem aos aliados +15% de dano por 2 turnos
          if ((isHealed || isShielded) && selectedUnit.lineageHealShieldAlliesDamageBuff && t.faction === 'player' && t.id !== selectedUnit.id) {
            applyTargetSupportEffect({ type: 'buff_atk', duration: 2, value: selectedUnit.lineageHealShieldAlliesDamageBuff });
            addFloatingNumber(t.x, t.y, '+15% Dano (Graça Celestial)', 'status', '#F97316');
          }

          if (isHealed) {
            currentEffects = [
              ...currentEffects.filter((e) => e.type !== 'excess_heal'),
              { type: 'excess_heal', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
            ];
          }

          if (isShielded) {
            currentEffects = [
              ...currentEffects.filter((e) => e.type !== 'excess_shield'),
              { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
            ];
          }
        } else {
          newHp = Math.max(0, t.currentHp - actualDmg);
          if (actualDmg > 0) {
            const color = dmgResult.damageType === 'magical' ? '#B58AFF' : '#FF5252';
            addFloatingNumber(t.x, t.y, `-${actualDmg}`, dmgResult.damageType, color);
            if (t.faction !== 'player') {
              enemiesDamagedIds.add(t.id);
              if (actualDmg >= 400) {
                massiveHitsCount++;
              }
              const attackDistToTarget = Math.abs(selectedUnit.x - t.x) + Math.abs(selectedUnit.y - t.y);
              if (attackDistToTarget >= 4) {
                longRangeHitsCount++;
              }
            }
          }
          if (
            selectedUnit.faction === 'player' &&
            selectedUnit.lineageChainLightningPercent &&
            selectedUnit.lineageChainLightningPercent > 0 &&
            isSingleTargetAttackForRaiju &&
            targetsToHit.length === 1 &&
            t.faction !== 'player' &&
            rawRolledDamageBeforeShield > 0 &&
            !pendingRaijuChainHit
          ) {
            pendingRaijuChainHit = {
              x: t.x,
              y: t.y,
              sourceId: t.id,
              damage: Math.max(1, Math.round(rawRolledDamageBeforeShield * (selectedUnit.lineageChainLightningPercent / 100))),
            };
          }
          totalDmgDone += actualDmg;
          if (shinobiAttackState.isOverclockActive && t.faction === 'enemy' && actualDmg > 0) {
            const existingMk = overclockMarksMap.get(t.id);
            if (existingMk) {
              existingMk.storedDamage += actualDmg;
              existingMk.hits += 1;
            } else {
              overclockMarksMap.set(t.id, { targetId: t.id, storedDamage: actualDmg, hits: 1 });
            }
          }
        }

        let newLastStunTurn = t.lastStunTurn;
        let newHalfHpTriggerTurn = t.halfHpTriggerTurn;
        if (
          t.isBoss &&
          !t.isMiniBoss &&
          !t.monsterTypeId?.startsWith('quimera') &&
          !t.hasUsedHalfHpSkill &&
          t.halfHpTriggerTurn === undefined &&
          newHp > 0 &&
          newHp <= t.maxHp * 0.5
        ) {
          newHalfHpTriggerTurn = turnNumberRef.current;
          addFloatingNumber(t.x, t.y, '⚠️ 50% HP: Fúria Despertando!', 'status', '#EF4444');
        }
        const isBossMonster = Boolean(t.isBoss || t.isMiniBoss);
        const isBossStunImmune =
          isBossMonster &&
          t.lastStunTurn !== undefined &&
          turnNumber - t.lastStunTurn <= 1;

        const isChimeraPhase1 =
          (t.monsterTypeId === 'quimera_venenosa' || t.id.includes('quimera_venenosa') || t.avatarKey === 'venom_chimera_boss') &&
          !updatedUnits.some(
            (u) =>
              u.monsterTypeId === 'quimera_leao' ||
              u.monsterTypeId === 'quimera_serpente' ||
              u.monsterTypeId === 'quimera_cabra'
          );
        const isChimeraTriggeringSplit = isChimeraPhase1 && newHp <= 0;

        const isTargetStatusImmune = currentEffects.some((e) => e.type === 'immune' && e.duration > 0);

        if (isChimeraTriggeringSplit) {
          // Chimera Phase 1 reached 0 HP - will split into 3 beasts
          newHp = 0;
        } else if (newHp === 0) {
          soundManager.playDeath();
          totalKills++;
          if (t.faction !== 'player') {
            if (t.monsterTypeId) {
              killedMonsterTypeIds.push(t.monsterTypeId);
            }
            if (isTargetIsolated(t, units)) {
              isolatedKillsCount++;
            }
            if (t.maxHp > 0 && t.currentHp > 0 && t.currentHp <= t.maxHp * 0.30) {
              executeKillsCount++;
            }
          }
          if (boardRef.current) {
            await boardRef.current.playDeathAnimation(t.id);
          }
        } else {
          if (!isTargetStatusImmune) {
            const isTargetBurnPoisonImmune = t.bossVersion === 'light' || currentEffects.some((e) => e.type === 'immune_burn_poison');

            // Primary status effect
            if (skill?.statusEffect && dmgResult.damageType !== 'healing') {
              const eff = skill.statusEffect;
              if (eff.type === 'stun' && isBossStunImmune) {
                addFloatingNumber(t.x, t.y, 'Resistiu ao Atordoamento!', 'status', '#FACC15');
              } else if ((eff.type === 'burn' || eff.type === 'poison') && isTargetBurnPoisonImmune) {
                addFloatingNumber(t.x, t.y, '🛡️ Imune a Queimadura/Veneno!', 'status', '#FACC15');
              } else {
                let appliedEff = { ...eff };
                if (eff.type === 'poison' && selectedUnit.lineagePotentPoison) {
                  appliedEff.value = 2;
                  currentEffects = [
                    ...currentEffects.filter((e) => e.type !== 'debuff_def'),
                    { type: 'debuff_def', duration: eff.duration || 2, value: 15, appliedTurn: turnNumberRef.current },
                  ];
                  addFloatingNumber(t.x, t.y, '☠️ Veneno Potente (-15% DEF)!', 'status', '#84CC16');
                }
                currentEffects = [...currentEffects.filter((e) => e.type !== appliedEff.type), appliedEff];
                if (t.faction !== 'player') {
                  statusInflictedCount++;
                  if (eff.type === 'poison') poisonInflictedCount++;
                  if (eff.type === 'burn' || eff.type === 'bleed') bleedInflictedCount++;
                }
                if (eff.type === 'burn') addFloatingNumber(t.x, t.y, 'Em Chamas!', 'status', '#F97316');
                else if (eff.type === 'poison' && !selectedUnit.lineagePotentPoison) addFloatingNumber(t.x, t.y, 'Envenenado!', 'status', '#A855F7');
                else if (eff.type === 'stun') {
                  addFloatingNumber(t.x, t.y, 'Atordoado!', 'status', '#FACC15');
                  if (isBossMonster) {
                    newLastStunTurn = turnNumber;
                  }
                }
                else if (eff.type === 'slow') addFloatingNumber(t.x, t.y, 'Lentidão!', 'status', '#60A5FA');
                else if (eff.type === 'debuff_def') addFloatingNumber(t.x, t.y, `Defesa -${eff.value}%!`, 'status', '#EF4444');
                else if (eff.type === 'taunt') addFloatingNumber(t.x, t.y, 'Provocado!', 'status', '#EF4444');
                else if (eff.type === 'electrified') addFloatingNumber(t.x, t.y, '⚡ Eletrificado!', 'status', '#FACC15');
                else if (eff.type === 'freezing') addFloatingNumber(t.x, t.y, `❄️ Congelando (-${eff.value || 20}% DEF/RES)!`, 'status', '#38BDF8');
                else if (eff.type === 'gale') addFloatingNumber(t.x, t.y, `🌪️ Ventania (-${eff.value || 1} Mov)!`, 'status', '#2DD4BF');
              }
            }

            // Secondary status effect
            if (skill?.secondaryStatusEffect && dmgResult.damageType !== 'healing') {
              const eff2 = skill.secondaryStatusEffect;
              if (eff2.type === 'stun' && isBossStunImmune) {
                addFloatingNumber(t.x, t.y, 'Resistiu ao Atordoamento!', 'status', '#FACC15');
              } else if ((eff2.type === 'burn' || eff2.type === 'poison') && isTargetBurnPoisonImmune) {
                addFloatingNumber(t.x, t.y, '🛡️ Imune a Queimadura/Veneno!', 'status', '#FACC15');
              } else {
                let appliedEff2 = { ...eff2 };
                if (eff2.type === 'poison' && selectedUnit.lineagePotentPoison) {
                  appliedEff2.value = 2;
                  currentEffects = [
                    ...currentEffects.filter((e) => e.type !== 'debuff_def'),
                    { type: 'debuff_def', duration: eff2.duration || 2, value: 15, appliedTurn: turnNumberRef.current },
                  ];
                  addFloatingNumber(t.x, t.y, '☠️ Veneno Potente (-15% DEF)!', 'status', '#84CC16');
                }
                currentEffects = [...currentEffects.filter((e) => e.type !== appliedEff2.type), appliedEff2];
                if (t.faction !== 'player') {
                  statusInflictedCount++;
                  if (eff2.type === 'poison') poisonInflictedCount++;
                  if (eff2.type === 'burn' || eff2.type === 'bleed') bleedInflictedCount++;
                }
                if (eff2.type === 'burn') addFloatingNumber(t.x, t.y, 'Em Chamas!', 'status', '#F97316');
                else if (eff2.type === 'poison' && !selectedUnit.lineagePotentPoison) addFloatingNumber(t.x, t.y, 'Envenenado!', 'status', '#A855F7');
                else if (eff2.type === 'stun') {
                  addFloatingNumber(t.x, t.y, 'Atordoado!', 'status', '#FACC15');
                  if (isBossMonster) {
                    newLastStunTurn = turnNumber;
                  }
                }
                else if (eff2.type === 'debuff_def') addFloatingNumber(t.x, t.y, `Defesa -${eff2.value}%!`, 'status', '#EF4444');
                else if (eff2.type === 'slow') addFloatingNumber(t.x, t.y, 'Lentidão!', 'status', '#60A5FA');
                else if (eff2.type === 'taunt') addFloatingNumber(t.x, t.y, 'Provocado!', 'status', '#EF4444');
                else if (eff2.type === 'electrified') addFloatingNumber(t.x, t.y, '⚡ Eletrificado!', 'status', '#FACC15');
                else if (eff2.type === 'freezing') addFloatingNumber(t.x, t.y, `❄️ Congelando (-${eff2.value || 20}% DEF/RES)!`, 'status', '#38BDF8');
                else if (eff2.type === 'gale') addFloatingNumber(t.x, t.y, `🌪️ Ventania (-${eff2.value || 1} Mov)!`, 'status', '#2DD4BF');
              }
            }

            // Shinobi da Ruptura: efeitos adicionais [0 FPS AWAKENED] por habilidade
            if (isShinobiAwakenedAttackSkill && skill && dmgResult.damageType !== 'healing') {
              const awakenedEffectsToAdd: StatusEffect[] = [];
              if (skill.id === 'kunai_corrompida') {
                awakenedEffectsToAdd.push(
                  { type: 'electrified', duration: 2, value: 1, appliedTurn: turnNumberRef.current },
                  { type: 'debuff_def', duration: 2, value: 20, appliedTurn: turnNumberRef.current }
                );
              } else if (skill.id === 'corte_de_frame') {
                awakenedEffectsToAdd.push(
                  { type: 'silence', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
                  { type: 'debuff_def', duration: 2, value: 20, appliedTurn: turnNumberRef.current }
                );
              } else if (skill.id === 'shuriken_ricochete_glitch') {
                if (!isTargetBurnPoisonImmune) {
                  awakenedEffectsToAdd.push({ type: 'burn', duration: 2, value: 2, appliedTurn: turnNumberRef.current });
                }
              } else if (skill.id === 'corte_em_x_corrompido') {
                awakenedEffectsToAdd.push(
                  { type: 'slow', duration: 2, value: 1, appliedTurn: turnNumberRef.current },
                  { type: 'debuff_def', duration: 2, value: 20, appliedTurn: turnNumberRef.current }
                );
              } else if (skill.id === 'vortice_de_dados') {
                awakenedEffectsToAdd.push(
                  { type: 'silence', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
                  { type: 'electrified', duration: 2, value: 1, appliedTurn: turnNumberRef.current }
                );
              } else if (skill.id === 'substituicao_dimensional' && didStealShieldOnThisTarget) {
                if (isBossStunImmune) {
                  addFloatingNumber(t.x, t.y, 'Resistiu ao Atordoamento!', 'status', '#FACC15');
                } else {
                  awakenedEffectsToAdd.push({ type: 'stun', duration: 1, value: 1, appliedTurn: turnNumberRef.current });
                }
              }

              for (const awEff of awakenedEffectsToAdd) {
                currentEffects = [...currentEffects.filter((e) => e.type !== awEff.type), awEff];
                if (t.faction !== 'player') {
                  statusInflictedCount++;
                  if (awEff.type === 'burn') bleedInflictedCount++;
                }
                if (awEff.type === 'stun') {
                  addFloatingNumber(t.x, t.y, '⚡ Atordoado (0 FPS)!', 'status', '#FACC15');
                  if (isBossMonster) newLastStunTurn = turnNumber;
                } else if (awEff.type === 'silence') {
                  addFloatingNumber(t.x, t.y, '🔇 Silenciado (0 FPS)!', 'status', '#EC4899');
                } else if (awEff.type === 'debuff_def') {
                  addFloatingNumber(t.x, t.y, `Defesa -${awEff.value}% (0 FPS)!`, 'status', '#EF4444');
                } else if (awEff.type === 'burn') {
                  addFloatingNumber(t.x, t.y, '🔥 Queimadura Digital (0 FPS)!', 'status', '#F97316');
                } else if (awEff.type === 'slow') {
                  addFloatingNumber(t.x, t.y, '❄️ Lentidão (0 FPS)!', 'status', '#60A5FA');
                }
              }
            }

            // Omnimago Suprema: Apocalipse Prismático aplica os 4 efeitos elementais nos sobreviventes
            if (skill?.id === 'cataclisma_omnielemental' && dmgResult.damageType !== 'healing') {
              const fourElements: StatusEffect[] = [
                { type: 'burn', duration: 2, value: 2, appliedTurn: turnNumberRef.current },
                { type: 'freezing', duration: 2, value: 20, appliedTurn: turnNumberRef.current },
                { type: 'electrified', duration: 2, value: 1, appliedTurn: turnNumberRef.current },
                { type: 'gale', duration: 2, value: 1, appliedTurn: turnNumberRef.current },
              ];
              for (const qEff of fourElements) {
                if (qEff.type === 'burn' && isTargetBurnPoisonImmune) continue;
                currentEffects = [...currentEffects.filter((e) => e.type !== qEff.type), qEff];
                if (t.faction !== 'player') {
                  statusInflictedCount++;
                  if (qEff.type === 'burn') bleedInflictedCount++;
                }
              }
              addFloatingNumber(t.x, t.y, '🌈 4 Elementos Aplicados!', 'status', '#E879F9');
            }

            // Omnimago Elemental Reaction bonus effects on target
            if (elementalReaction) {
              if (elementalReaction.extendElementalEffectsBy && elementalReaction.extendElementalEffectsBy > 0) {
                const ext = elementalReaction.extendElementalEffectsBy;
                currentEffects = currentEffects.map((e) =>
                  e.type === 'burn' || e.type === 'freezing' || e.type === 'electrified' || e.type === 'gale'
                    ? { ...e, duration: e.duration + ext }
                    : e
                );
                addFloatingNumber(t.x, t.y, `✨ Efeitos Elementais +${ext}T!`, 'status', '#D946EF');
              }
              if (elementalReaction.bonusTargetEffects && elementalReaction.bonusTargetEffects.length > 0) {
                for (const bEff of elementalReaction.bonusTargetEffects) {
                  if (bEff.type === 'stun' && isBossStunImmune) {
                    addFloatingNumber(t.x, t.y, 'Resistiu ao Atordoamento!', 'status', '#FACC15');
                    continue;
                  }
                  if ((bEff.type === 'burn' || bEff.type === 'poison') && isTargetBurnPoisonImmune) {
                    continue;
                  }
                  currentEffects = [
                    ...currentEffects.filter((e) => e.type !== bEff.type),
                    { ...bEff, appliedTurn: turnNumberRef.current },
                  ];
                  if (t.faction !== 'player') statusInflictedCount++;
                  if (bEff.type === 'stun') {
                    addFloatingNumber(t.x, t.y, '⚡ Atordoado (Reação)!', 'status', '#FACC15');
                    if (isBossMonster) {
                      newLastStunTurn = turnNumber;
                    }
                  } else if (bEff.type === 'debuff_def') {
                    addFloatingNumber(t.x, t.y, `🛡️ Defesa -${bEff.value}%!`, 'status', '#EF4444');
                  } else if (bEff.type === 'debuff_atk') {
                    addFloatingNumber(t.x, t.y, `⚔️ Dano -${bEff.value}%!`, 'status', '#38BDF8');
                  } else if (bEff.type === 'slow') {
                    addFloatingNumber(t.x, t.y, `👣 Lentidão (-${bEff.value || 1} Mov)!`, 'status', '#60A5FA');
                  }
                }
              }
            }
            // Alchemist Mixture status effects on Normal Attack
            if (!skill && alchemistStatusEffects.length > 0 && dmgResult.damageType !== 'healing') {
              for (const aEff of alchemistStatusEffects) {
                if (aEff.type === 'stun' && isBossStunImmune) {
                  addFloatingNumber(t.x, t.y, 'Resistiu ao Atordoamento!', 'status', '#FACC15');
                  continue;
                }
                if ((aEff.type === 'burn' || aEff.type === 'poison') && isTargetBurnPoisonImmune) {
                  addFloatingNumber(t.x, t.y, '🛡️ Imune a Queimadura/Veneno!', 'status', '#FACC15');
                  continue;
                }
                const appliedAlchEff: StatusEffect = { ...aEff, appliedTurn: turnNumberRef.current };
                if (aEff.type === 'poison' && selectedUnit.lineagePotentPoison) {
                  appliedAlchEff.value = 2;
                  currentEffects = [
                    ...currentEffects.filter((e) => e.type !== 'debuff_def'),
                    { type: 'debuff_def', duration: aEff.duration || 2, value: 15, appliedTurn: turnNumberRef.current },
                  ];
                  addFloatingNumber(t.x, t.y, '☠️ Veneno Potente (-15% DEF)!', 'status', '#84CC16');
                }
                currentEffects = [...currentEffects.filter((e) => e.type !== appliedAlchEff.type), appliedAlchEff];
                if (t.faction !== 'player') {
                  statusInflictedCount++;
                  if (aEff.type === 'poison') poisonInflictedCount++;
                  if (aEff.type === 'burn' || aEff.type === 'bleed') bleedInflictedCount++;
                }
                if (aEff.type === 'burn') addFloatingNumber(t.x, t.y, 'Em Chamas!', 'status', '#F97316');
                else if (aEff.type === 'poison' && !selectedUnit.lineagePotentPoison) addFloatingNumber(t.x, t.y, 'Envenenado!', 'status', '#A855F7');
                else if (aEff.type === 'stun') {
                  addFloatingNumber(t.x, t.y, 'Atordoado!', 'status', '#FACC15');
                  if (isBossMonster) {
                    newLastStunTurn = turnNumber;
                  }
                } else if (aEff.type === 'slow') addFloatingNumber(t.x, t.y, `Lentidão (-${aEff.value || 1} Mov)!`, 'status', '#60A5FA');
                else if (aEff.type === 'debuff_def') addFloatingNumber(t.x, t.y, `Defesa -${aEff.value}%!`, 'status', '#EF4444');
              }
            }
          } else if (
            (skill?.statusEffect || skill?.secondaryStatusEffect || (!skill && alchemistStatusEffects.length > 0)) &&
            dmgResult.damageType !== 'healing'
          ) {
            addFloatingNumber(t.x, t.y, '🛡️ Imune a Efeitos!', 'status', '#A855F7');
          }
        }

        // Lineage: Dragonoide applies Severe Burn (3% max HP per turn)
        if (selectedUnit.lineageSevereBurn && t.faction !== 'player' && dmgResult.damageType !== 'healing' && newHp > 0) {
          const cannotBurn = currentEffects.some((e) => e.type === 'immune' || e.type === 'immune_burn_poison') || t.bossVersion === 'light';
          if (!cannotBurn) {
            currentEffects = [
              ...currentEffects.filter((e) => e.type !== 'burn'),
              { type: 'burn', duration: 2, value: 3, appliedTurn: turnNumberRef.current },
            ];
            statusInflictedCount++;
            addFloatingNumber(t.x, t.y, '🔥 Queimadura Severa (3%)!', 'status', '#FF6B00');
          }
        }

        // Knockback displacement (Disparo de Impacto, Habilidades de Vento, Reações Elementais)
        let finalTargetX = t.x;
        let finalTargetY = t.y;

        // CAVALEIRO: Arrastão na Lança (empala o inimigo e arrasta alvo + Cavaleiro juntos por N casas!)
        if (skill?.isSkewerCarry && newHp > 0 && t.faction === 'enemy') {
          const dx = t.x - finalAttackerX;
          const dy = t.y - finalAttackerY;
          let pushX = 0;
          let pushY = 0;
          if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) pushX = Math.sign(dx);
          else if (dy !== 0) pushY = Math.sign(dy);

          const maxDrag = (skill.skewerDistance || 2) + (selectedUnit.lineageExtraPushDistance || 0);
          let currTx = t.x;
          let currTy = t.y;
          let currAx = finalAttackerX;
          let currAy = finalAttackerY;
          let stepsDragged = 0;

          if (pushX !== 0 || pushY !== 0) {
            for (let s = 0; s < maxDrag; s++) {
              const nextTx = currTx + pushX;
              const nextTy = currTy + pushY;
              const inBounds = nextTx >= 0 && nextTx < grid[0].length && nextTy >= 0 && nextTy < grid.length;
              const isWalkable = inBounds && grid[nextTy][nextTx].isWalkable;
              const blocker = inBounds
                ? updatedUnits.find((u) => !u.isDead && u.id !== t.id && u.id !== selectedUnit.id && u.x === nextTx && u.y === nextTy)
                : undefined;

              if (inBounds && isWalkable && !blocker) {
                currAx = currTx;
                currAy = currTy;
                currTx = nextTx;
                currTy = nextTy;
                stepsDragged++;
              } else {
                const colDmg = Math.max(8, Math.round((selectedUnit.atk || 25) * 0.45));
                newHp = Math.max(0, newHp - colDmg);
                totalDmgDone += colDmg;
                soundManager.playPhysicalAttack();
                addFloatingNumber(currTx, currTy, `💥 Esmagado na Lança! -${colDmg}`, 'physical', '#F97316');

                if (blocker && isPowderBarrelUnit(blocker)) {
                  triggeredBarrelIds.add(blocker.id);
                } else if (blocker && blocker.faction !== 'player') {
                  const secDmg = Math.max(4, Math.round(colDmg * 0.75));
                  const nextBlockerHp = Math.max(0, blocker.currentHp - secDmg);
                  const blockerDead = nextBlockerHp === 0;
                  totalDmgDone += secDmg;
                  addFloatingNumber(nextTx, nextTy, `💥 Impacto! -${secDmg}`, 'physical', '#F97316');
                  updatedUnits = updatedUnits.map((u) =>
                    u.id === blocker.id ? { ...u, currentHp: nextBlockerHp, isDead: blockerDead } : u
                  );
                  if (blockerDead) {
                    soundManager.playDeath();
                    totalKills++;
                    if (blocker.monsterTypeId) killedMonsterTypeIds.push(blocker.monsterTypeId);
                    if (boardRef.current) boardRef.current.playDeathAnimation(blocker.id);
                  }
                }

                if (newHp === 0) {
                  soundManager.playDeath();
                  totalKills++;
                  if (t.monsterTypeId) killedMonsterTypeIds.push(t.monsterTypeId);
                  if (boardRef.current) await boardRef.current.playDeathAnimation(t.id);
                }
                break;
              }
            }

            if (stepsDragged > 0) {
              finalTargetX = currTx;
              finalTargetY = currTy;
              const prevAttX = finalAttackerX;
              const prevAttY = finalAttackerY;
              finalAttackerX = currAx;
              finalAttackerY = currAy;
              enemiesPushedCount++;
              if (boardRef.current) {
                await Promise.all([
                  boardRef.current.playMoveAnimation(t.id, t.x, t.y, currTx, currTy),
                  boardRef.current.playMoveAnimation(selectedUnit.id, prevAttX, prevAttY, currAx, currAy),
                ]);
              }
              addFloatingNumber(currTx, currTy, '🔱 Arrastão na Lança!', 'status', '#38BDF8');

              const elecEff = currentEffects.find((e) => e.type === 'electrified' && e.duration > 0);
              if (elecEff && newHp > 0) {
                const elecDmg = Math.max(1, Math.round(t.maxHp * ((elecEff.value || 1) / 100))) * stepsDragged;
                newHp = Math.max(0, newHp - elecDmg);
                totalDmgDone += elecDmg;
                addFloatingNumber(currTx, currTy, `-${elecDmg} Choque (${stepsDragged}x)`, 'status', '#FACC15');
                if (newHp === 0) {
                  soundManager.playDeath();
                  totalKills++;
                  if (t.monsterTypeId) killedMonsterTypeIds.push(t.monsterTypeId);
                  if (boardRef.current) await boardRef.current.playDeathAnimation(t.id);
                }
              }
            }
          }
        }
        const totalKnockback = (skill?.knockback || 0) + (elementalReaction?.extraKnockback || 0);
        if (totalKnockback > 0 && newHp > 0) {
          // Determine push origin: for ground AoE skills, push outward from the impact center
          const originX =
            skill?.canTargetGround && aoeCenter && (t.x !== aoeCenter.x || t.y !== aoeCenter.y)
              ? aoeCenter.x
              : finalAttackerX;
          const originY =
            skill?.canTargetGround && aoeCenter && (t.x !== aoeCenter.x || t.y !== aoeCenter.y)
              ? aoeCenter.y
              : finalAttackerY;
          const dx = t.x - originX;
          const dy = t.y - originY;
          let pushX = 0;
          let pushY = 0;
          if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
            pushX = Math.sign(dx);
          } else if (dy !== 0) {
            pushY = Math.sign(dy);
          }

          let currX = t.x;
          let currY = t.y;
          let stepsPushed = 0;
          const extraPush = selectedUnit.lineageExtraPushDistance || 0;
          const maxSteps = totalKnockback + extraPush;

          for (let s = 0; s < maxSteps; s++) {
            const nextX = currX + pushX;
            const nextY = currY + pushY;
            const inBounds = nextX >= 0 && nextX < grid[0].length && nextY >= 0 && nextY < grid.length;
            const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
            const isOccupied = inBounds && updatedUnits.some((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);

            if (inBounds && isWalkable && !isOccupied) {
              currX = nextX;
              currY = nextY;
              stepsPushed++;
            } else {
              if (t.faction !== 'player') {
                // Caster's primary stat for scaling collision damage
                const statPower = skill?.damageType === 'magical'
                  ? (selectedUnit.mag || selectedUnit.atk)
                  : (selectedUnit.atk || selectedUnit.mag);
                // Substantial collision damage: 40% of caster's primary stat + baseline
                const colDmg = Math.max(6, Math.round(statPower * 0.40));
                newHp = Math.max(0, newHp - colDmg);
                totalDmgDone += colDmg;
                soundManager.playPhysicalAttack();
                addFloatingNumber(currX, currY, `💥 Colisão! -${colDmg}`, 'physical', '#F97316');

                // If collided into a Powder Barrel, trigger its explosion! If another enemy, apply impact shock!
                if (inBounds && isOccupied) {
                  const collidedWith = updatedUnits.find((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);
                  if (collidedWith && isPowderBarrelUnit(collidedWith)) {
                    triggeredBarrelIds.add(collidedWith.id);
                  } else if (collidedWith && collidedWith.faction !== 'player') {
                    const secondaryColDmg = Math.max(4, Math.round(colDmg * 0.75));
                    const nextColHp = Math.max(0, collidedWith.currentHp - secondaryColDmg);
                    const colDead = nextColHp === 0;
                    totalDmgDone += secondaryColDmg;
                    addFloatingNumber(nextX, nextY, `💥 Impacto! -${secondaryColDmg}`, 'physical', '#F97316');

                    updatedUnits = updatedUnits.map((u) =>
                      u.id === collidedWith.id ? { ...u, currentHp: nextColHp, isDead: colDead } : u
                    );

                    if (colDead) {
                      soundManager.playDeath();
                      totalKills++;
                      if (boardRef.current) {
                        boardRef.current.playDeathAnimation(collidedWith.id);
                      }
                    }
                  }
                }

                if (newHp === 0) {
                  soundManager.playDeath();
                  totalKills++;
                  if (boardRef.current) {
                    await boardRef.current.playDeathAnimation(t.id);
                  }
                }
              }
              break;
            }
          }

          if (stepsPushed > 0) {
            finalTargetX = currX;
            finalTargetY = currY;
            if (t.faction !== 'player') enemiesPushedCount++;
            if (boardRef.current) {
              await boardRef.current.playMoveAnimation(t.id, t.x, t.y, currX, currY);
            }
            addFloatingNumber(currX, currY, t.faction === 'player' ? 'Impulso de Vento!' : 'Recuo Forçado!', 'status', '#38BDF8');

            const elecEff = currentEffects.find((e) => e.type === 'electrified' && e.duration > 0);
            if (elecEff && newHp > 0) {
              const elecDmg = Math.max(1, Math.round(t.maxHp * ((elecEff.value || 1) / 100))) * stepsPushed;
              newHp = Math.max(0, newHp - elecDmg);
              addFloatingNumber(currX, currY, `-${elecDmg} Choque (${stepsPushed}x)`, 'status', '#FACC15');
              if (newHp === 0) {
                soundManager.playDeath();
                totalKills++;
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(t.id);
                }
              }
            }
          }
        }

        // PULL TO CENTER (Buraco Negro: puxa todos os inimigos 1 casa em direção ao centro)
        if (skill?.pullToCenter && skill.pullToCenter > 0 && newHp > 0 && t.faction !== 'player') {
          const centerPt = target;
          if (t.x !== centerPt.x || t.y !== centerPt.y) {
            const dx = centerPt.x - t.x;
            const dy = centerPt.y - t.y;
            let pX = 0;
            let pY = 0;
            if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
              pX = Math.sign(dx);
            } else if (dy !== 0) {
              pY = Math.sign(dy);
            }

            const nextX = t.x + pX;
            const nextY = t.y + pY;
            const inBounds = nextX >= 0 && nextX < grid[0].length && nextY >= 0 && nextY < grid.length;
            const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
            const isOccupied = inBounds && updatedUnits.some((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);

            if (inBounds && isWalkable && !isOccupied) {
              finalTargetX = nextX;
              finalTargetY = nextY;
              if (boardRef.current) {
                await boardRef.current.playMoveAnimation(t.id, t.x, t.y, nextX, nextY);
              }
              addFloatingNumber(nextX, nextY, '🕳️ Puxado pelo Vácuo!', 'status', '#9D4EDD');
            }
          }
        }

        // DIRECT PULL (Fenda Singular, Arco Ciclônico: puxa em direção ao conjurador)
        const totalPull = (skill?.pull || 0) + (elementalReaction?.extraPull || 0);
        if (totalPull > 0 && newHp > 0 && t.faction !== 'player') {
          const dx = finalAttackerX - finalTargetX;
          const dy = finalAttackerY - finalTargetY;
          let pX = 0;
          let pY = 0;
          if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
            pX = Math.sign(dx);
          } else if (dy !== 0) {
            pY = Math.sign(dy);
          }

          let currX = finalTargetX;
          let currY = finalTargetY;
          let pulledSteps = 0;
          for (let s = 0; s < totalPull; s++) {
            const nextX = currX + pX;
            const nextY = currY + pY;
            if (nextX === finalAttackerX && nextY === finalAttackerY) break;
            const inBounds = nextX >= 0 && nextX < grid[0].length && nextY >= 0 && nextY < grid.length;
            const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
            const isOccupied = inBounds && updatedUnits.some((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);
            if (inBounds && isWalkable && !isOccupied) {
              currX = nextX;
              currY = nextY;
              pulledSteps++;
            } else break;
          }

          if (pulledSteps > 0) {
            const fromPullX = finalTargetX;
            const fromPullY = finalTargetY;
            finalTargetX = currX;
            finalTargetY = currY;
            if (boardRef.current) {
              await boardRef.current.playMoveAnimation(t.id, fromPullX, fromPullY, currX, currY);
            }
            addFloatingNumber(currX, currY, '🌀 Puxado!', 'status', '#9D4EDD');

            const elecEff = currentEffects.find((e) => e.type === 'electrified' && e.duration > 0);
            if (elecEff && newHp > 0) {
              const elecDmg = Math.max(1, Math.round(t.maxHp * ((elecEff.value || 1) / 100))) * pulledSteps;
              newHp = Math.max(0, newHp - elecDmg);
              addFloatingNumber(currX, currY, `-${elecDmg} Choque (${pulledSteps}x)`, 'status', '#FACC15');
              if (newHp === 0) {
                soundManager.playDeath();
                totalKills++;
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(t.id);
                }
              }
            }
          }
        }

        if (elementalReaction?.spreadBurnRadius && elementalReaction.spreadBurnRadius > 0) {
          pendingBurnSpreadOrigins.push({ x: finalTargetX, y: finalTargetY, sourceId: t.id });
        }
        if (elementalReaction?.splashDamageRatio && elementalReaction.splashDamageRatio > 0 && actualDmg > 0) {
          pendingReactionSplashHits.push({
            x: finalTargetX,
            y: finalTargetY,
            sourceId: t.id,
            damage: Math.max(1, Math.round(actualDmg * elementalReaction.splashDamageRatio)),
          });
        }

        updatedUnits = updatedUnits.map((u) =>
          u.id === t.id
            ? {
              ...u,
              x: finalTargetX,
              y: finalTargetY,
              currentHp: newHp,
              isDead: newHp === 0,
              statusEffects: currentEffects,
              lastStunTurn: newLastStunTurn,
              halfHpTriggerTurn: newHalfHpTriggerTurn,
              hasMoved: allyHasMoved,
              hasAttacked: allyHasAttacked,
              nefalimSkillUsedThisTurn:
                skill?.grantsExtraTurn && t.faction === 'player' && t.id !== selectedUnit.id
                  ? false
                  : u.nefalimSkillUsedThisTurn,
            }
            : u
        );
      }

      // Omnimago Elemental Reaction AoE spread: Tempestade Ígnea (espalha Queimadura para adjacentes)
      for (const origin of pendingBurnSpreadOrigins) {
        updatedUnits = updatedUnits.map((u) => {
          if (u.faction !== 'enemy' || u.isDead || u.id === origin.sourceId) return u;
          const dist = Math.abs(u.x - origin.x) + Math.abs(u.y - origin.y);
          if (dist > 1) return u;
          const uEffs = u.statusEffects || [];
          const isBurnImmune = u.bossVersion === 'light' || uEffs.some((e) => (e.type === 'immune' || e.type === 'immune_burn_poison') && e.duration > 0);
          if (isBurnImmune) return u;
          statusInflictedCount++;
          bleedInflictedCount++;
          addFloatingNumber(u.x, u.y, '🔥🌪️ Queimadura Espalhada!', 'status', '#FB923C');
          return {
            ...u,
            statusEffects: [
              ...uEffs.filter((e) => e.type !== 'burn'),
              { type: 'burn' as const, duration: 2, value: 2, appliedTurn: turnNumberRef.current },
            ],
          };
        });
      }

      // Omnimago Elemental Reaction Splash: Sobrecarga Explosiva (dano explosivo em adjacentes)
      for (const splash of pendingReactionSplashHits) {
        for (const adj of updatedUnits) {
          if (adj.faction !== 'enemy' || adj.isDead || adj.id === splash.sourceId) continue;
          const dist = Math.abs(adj.x - splash.x) + Math.abs(adj.y - splash.y);
          if (dist > 1) continue;
          if (adj.crystalsAlive || adj.statusEffects?.some((e) => (e.type === 'immune' || e.type === 'immune_magical') && e.duration > 0)) {
            continue;
          }
          const nextSplashHp = Math.max(0, adj.currentHp - splash.damage);
          const splashDead = nextSplashHp === 0;
          totalDmgDone += splash.damage;
          addFloatingNumber(adj.x, adj.y, `-${splash.damage} ⚡🔥 Sobrecarga`, 'magical', '#F59E0B');
          updatedUnits = updatedUnits.map((u) =>
            u.id === adj.id ? { ...u, currentHp: nextSplashHp, isDead: splashDead } : u
          );
          if (splashDead) {
            soundManager.playDeath();
            totalKills++;
            if (adj.monsterTypeId) killedMonsterTypeIds.push(adj.monsterTypeId);
            if (boardRef.current) {
              await boardRef.current.playDeathAnimation(adj.id);
            }
          }
        }
      }

      // Linhagem Raiju: Sobrecarga em Cadeia (25% do dano salta em arco elétrico para 1 inimigo adjacente)
      if (pendingRaijuChainHit) {
        const chainOrigin = pendingRaijuChainHit;
        const adjCandidate = updatedUnits.find((adj) => {
          if (adj.faction !== 'enemy' || adj.isDead || adj.id === chainOrigin.sourceId) return false;
          const dist = Math.abs(adj.x - chainOrigin.x) + Math.abs(adj.y - chainOrigin.y);
          if (dist !== 1) return false;
          if (adj.crystalsAlive || adj.statusEffects?.some((e) => (e.type === 'immune' || e.type === 'immune_magical') && e.duration > 0)) {
            return false;
          }
          return true;
        });

        if (adjCandidate) {
          let chainDmg = chainOrigin.damage;
          let adjEffs = [...(adjCandidate.statusEffects || [])];
          for (let i = 0; i < adjEffs.length; i++) {
            if (adjEffs[i].type === 'shield' && adjEffs[i].value > 0) {
              const absorbed = Math.min(adjEffs[i].value, chainDmg);
              adjEffs[i] = { ...adjEffs[i], value: adjEffs[i].value - absorbed };
              chainDmg -= absorbed;
              addFloatingNumber(adjCandidate.x, adjCandidate.y, `-${absorbed} (Escudo)`, 'shield', '#38BDF8');
              if (chainDmg === 0) break;
            }
          }
          adjEffs = adjEffs.filter((e) => e.type !== 'shield' || e.value > 0);
          const nextChainHp = Math.max(0, adjCandidate.currentHp - chainDmg);
          const chainDead = nextChainHp === 0;
          if (chainDmg > 0) {
            totalDmgDone += chainDmg;
            enemiesDamagedIds.add(adjCandidate.id);
            addFloatingNumber(adjCandidate.x, adjCandidate.y, `-${chainDmg} ⚡ Raiju`, 'magical', '#FACC15');
          }
          updatedUnits = updatedUnits.map((u) =>
            u.id === adjCandidate.id
              ? { ...u, currentHp: nextChainHp, isDead: chainDead, statusEffects: adjEffs }
              : u
          );
          if (chainDead) {
            soundManager.playDeath();
            totalKills++;
            if (adjCandidate.monsterTypeId) killedMonsterTypeIds.push(adjCandidate.monsterTypeId);
            if (isTargetIsolated(adjCandidate, units)) {
              isolatedKillsCount++;
            }
            if (adjCandidate.maxHp > 0 && adjCandidate.currentHp > 0 && adjCandidate.currentHp <= adjCandidate.maxHp * 0.30) {
              executeKillsCount++;
            }
            if (boardRef.current) {
              await boardRef.current.playDeathAnimation(adjCandidate.id);
            }
          }
        }
      }

      // Parallel Version Action Mirroring (Zeta: O Fim do Tempo)
      const parallelClones = updatedUnits.filter(
        (u) =>
          !u.isDead &&
          u.isSummoned &&
          u.summonedByUnitId === selectedUnit.id &&
          (u.className === 'Versão Paralela' || u.className === 'Eco Temporal' || u.summonedBySkillId === 'valsa_reflexos_zeta' || u.summonedBySkillId === 'oitava_bala_het')
      );
      if (parallelClones.length > 0 && targetsToHit.length > 0) {
        for (const parallelClone of parallelClones) {
          addFloatingNumber(parallelClone.x, parallelClone.y, '⏳ Ação Espelhada!', 'status', '#DC2626');
          for (const t of targetsToHit) {
            if (t.faction === 'enemy') {
              const currentT = updatedUnits.find((u) => u.id === t.id);
              if (currentT && !currentT.isDead && currentT.currentHp > 0) {
                if (boardRef.current) {
                  boardRef.current.playAttackAnimation(parallelClone.id, currentT.id, skill?.damageType || 'physical', 0, skill);
                }
                const cloneDmgResult = rollActualDamage(parallelClone, currentT, skill, updatedUnits);
                const mirrorDmg = Math.max(1, cloneDmgResult.finalDamage);
                const nextHp = Math.max(0, currentT.currentHp - mirrorDmg);
                currentT.currentHp = nextHp;
                parallelClone.damageDealt = (parallelClone.damageDealt || 0) + mirrorDmg;
                addFloatingNumber(currentT.x, currentT.y, `-${mirrorDmg} (Eco Paralelo)`, cloneDmgResult.damageType, '#DC2626');
                if (nextHp === 0) {
                  currentT.isDead = true;
                  totalKills++;
                  soundManager.playDeath();
                  if (boardRef.current) {
                    boardRef.current.playDeathAnimation(currentT.id);
                  }
                }
              }
            } else if (t.faction === 'player' && t.id !== selectedUnit.id && t.id !== parallelClone.id) {
              const currentT = updatedUnits.find((u) => u.id === t.id);
              if (currentT && !currentT.isDead) {
                if (skill?.statusEffect?.type === 'buff_mov') {
                  addFloatingNumber(currentT.x, currentT.y, '+2 Movimento (Espelho)!', 'status', '#38BDF8');
                }
              }
            }
          }
        }
      }

      if (skill?.id === 'transfusao_vital') {
        updatedUnits = updatedUnits.map((u) => {
          if (u.faction === selectedUnit.faction && !u.isDead && u.isSummoned) {
            const shieldEff: StatusEffect = { type: 'shield', duration: 2, value: 40, appliedTurn: turnNumberRef.current };
            const currentEffs = (u.statusEffects || []).filter((e) => e.type !== 'shield');
            if (u.id !== target.id) {
              addFloatingNumber(u.x, u.y, '+40 Escudo', 'shield', '#38BDF8');
            }
            return { ...u, statusEffects: [...currentEffs, shieldEff] };
          }
          return u;
        });
      }

      // Ally status effects in AoE (e.g. Solo Consagrado / Consagração)
      if (skill?.alliesStatusEffect) {
        const origin = { x: selectedUnit.x, y: selectedUnit.y };
        const hitTiles = aoeRadius > 0
          ? getAoETiles(aoeCenter, aoeRadius, grid[0].length, grid.length, skill?.aoeType || 'circle', origin)
          : [{ x: target.x, y: target.y }];

        const allyFaction = selectedUnit.faction;
        const isSummonerSupport = selectedUnit.className === 'invocador' || skill?.id === 'furia_da_matilha' || skill?.id === 'armadura_da_fera';
        const alliesInArea = updatedUnits.filter(
          (u) =>
            u.faction === allyFaction &&
            !u.isDead &&
            (!isSummonerSupport || u.isSummoned) &&
            hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
        );

        if (alliesInArea.length > 0) {
          soundManager.playShield();
        }

        for (const ally of alliesInArea) {
          const allyEff = { ...skill.alliesStatusEffect, appliedTurn: turnNumberRef.current };
          let allyEffects = [...(ally.statusEffects || [])];

          if (allyEff.type === 'shield') {
            const hadExcessShield = allyEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
            if (hadExcessShield) {
              allyEff.value = Math.max(1, Math.round(allyEff.value * 0.5));
              addFloatingNumber(ally.x, ally.y, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
            }
            addFloatingNumber(ally.x, ally.y, `+${allyEff.value} Escudo`, 'shield', '#38BDF8');
            allyEffects = [
              ...allyEffects.filter((e) => e.type !== 'excess_shield'),
              { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
            ];
          } else if (allyEff.type === 'buff_atk') {
            addFloatingNumber(ally.x, ally.y, `+${allyEff.value}% Dano`, 'status', '#F97316');
          } else if (allyEff.type === 'buff_mov') {
            addFloatingNumber(ally.x, ally.y, `+${allyEff.value} Movimento!`, 'status', '#38BDF8');
          }

          allyEffects = [...allyEffects.filter((e) => e.type !== allyEff.type), allyEff];

          updatedUnits = updatedUnits.map((u) => (u.id === ally.id ? { ...u, statusEffects: allyEffects } : u));
        }
      }

      // All-allies shield from ATK on offensive skills (e.g. Protocolo Aegis Supremo, Carga dos Campeões)
      if (skill?.allAlliesShieldPercentOfAtk && skill.allAlliesShieldPercentOfAtk > 0) {
        const baseShieldVal = Math.max(1, Math.round(selectedUnit.atk * skill.allAlliesShieldPercentOfAtk));
        soundManager.playShield();
        updatedUnits = updatedUnits.map((u) => {
          if (u.faction !== selectedUnit.faction || u.isDead) return u;
          const uEffects = [...(u.statusEffects || [])];
          const hadExcessShield = uEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
          const finalVal = hadExcessShield ? Math.max(1, Math.round(baseShieldVal * 0.5)) : baseShieldVal;
          addFloatingNumber(u.x, u.y, `+${finalVal} Escudo`, 'shield', '#38BDF8');
          const nextEffs = [
            ...uEffects.filter((e) => e.type !== 'shield' && e.type !== 'excess_shield'),
            { type: 'shield' as const, duration: 2, value: finalVal, appliedTurn: turnNumberRef.current },
            { type: 'excess_shield' as const, duration: 1, value: 50, appliedTurn: turnNumberRef.current },
          ];
          return { ...u, statusEffects: nextEffs };
        });
      }

      // CANHONEIRO: Detonação em Cadeia de todos os Barris de Pólvora atingidos por este ataque / AoE / colisão!
      if (triggeredBarrelIds.size > 0) {
        const propagateStatus: StatusEffect[] = [];
        if (skill?.statusEffect && ['burn', 'debuff_def', 'electrified', 'silence'].includes(skill.statusEffect.type)) {
          propagateStatus.push(skill.statusEffect);
        }
        if (skill?.secondaryStatusEffect && ['burn', 'debuff_def', 'electrified', 'silence'].includes(skill.secondaryStatusEffect.type)) {
          propagateStatus.push(skill.secondaryStatusEffect);
        }

        const detRes = await detonateBarrelChain(
          Array.from(triggeredBarrelIds),
          updatedUnits,
          selectedUnit,
          {
            triggerSkill: skill,
            extraBonusPercent: skill?.barrelChainBonusDamagePercent || 0,
            chainRange: skill?.barrelChainRangeOverride || DEFAULT_BARREL_CHAIN_RANGE,
            propagateStatus,
            propagateIgnoresShield: Boolean(skill?.ignoresShield),
            propagateKnockback: skill?.id === 'bala_de_corrente' ? 1 : undefined,
          }
        );

        updatedUnits = detRes.updatedUnits;
        totalDmgDone += detRes.totalDmgDone;
        totalKills += detRes.totalKills;
        killedMonsterTypeIds.push(...detRes.killedMonsterTypeIds);
        statusInflictedCount += detRes.statusInflictedCount;
        enemiesPushedCount += detRes.enemiesPushedCount;
      }

      // CANHONEIRO: Carga Tripla (placesBarrelCount) — posiciona até N barris nas casas livres da linha após empurrar inimigos
      if (skill?.placesBarrelCount && skill.placesBarrelCount > 0 && skill.placesBarrelVariant && resolvedHitTiles.length > 0) {
        const freeTiles = resolvedHitTiles.filter(
          (pt) =>
            grid[pt.y]?.[pt.x]?.isWalkable &&
            !updatedUnits.some((u) => !u.isDead && u.x === pt.x && u.y === pt.y)
        );
        const tilesToSpawn = freeTiles.slice(0, skill.placesBarrelCount);
        if (tilesToSpawn.length > 0) {
          const lim = enforceBarrelLimit(updatedUnits, selectedUnit.id, tilesToSpawn.length);
          updatedUnits = lim.units;
          for (const oldB of lim.removedBarrels) {
            if (boardRef.current) boardRef.current.playDeathAnimation(oldB.id);
          }
          tilesToSpawn.forEach((pt, idx) => {
            const b = createPowderBarrelUnit(
              selectedUnit,
              pt.x,
              pt.y,
              skill.placesBarrelVariant!,
              undefined,
              turnNumberRef.current,
              idx
            );
            updatedUnits.push(b);
            addFloatingNumber(pt.x, pt.y, '🛢️ Barril!', 'status', '#EA580C');
          });
        }
      }

      // CANHONEIRO: Apocalipse de Pólvora (spawnsBarrelsAfterAoE) — deixa novos barris nas extremidades livres da cruz
      if (skill?.spawnsBarrelsAfterAoE && skill.spawnsBarrelsAfterAoE > 0 && resolvedHitTiles.length > 0) {
        const freeOuterTiles = resolvedHitTiles
          .filter(
            (pt) =>
              grid[pt.y]?.[pt.x]?.isWalkable &&
              !updatedUnits.some((u) => !u.isDead && u.x === pt.x && u.y === pt.y)
          )
          .sort(
            (a, b) =>
              (Math.abs(b.x - aoeCenter.x) + Math.abs(b.y - aoeCenter.y)) -
              (Math.abs(a.x - aoeCenter.x) + Math.abs(a.y - aoeCenter.y))
          )
          .slice(0, skill.spawnsBarrelsAfterAoE);

        if (freeOuterTiles.length > 0) {
          const lim = enforceBarrelLimit(updatedUnits, selectedUnit.id, freeOuterTiles.length);
          updatedUnits = lim.units;
          for (const oldB of lim.removedBarrels) {
            if (boardRef.current) boardRef.current.playDeathAnimation(oldB.id);
          }
          freeOuterTiles.forEach((pt, idx) => {
            const b = createPowderBarrelUnit(selectedUnit, pt.x, pt.y, 'standard', undefined, turnNumberRef.current, idx);
            updatedUnits.push(b);
            addFloatingNumber(pt.x, pt.y, '🛢️ Barril Armado!', 'status', '#F97316');
          });
        }
      }

      // Escudo global em todos os aliados para habilidades ofensivas com allAlliesShieldPercentOfAtk (ex: Carga dos Campeões)
      if (skill?.allAlliesShieldPercentOfAtk && skill.allAlliesShieldPercentOfAtk > 0) {
        const globalShieldVal = Math.max(1, Math.round(selectedUnit.atk * skill.allAlliesShieldPercentOfAtk));
        soundManager.playShield();
        updatedUnits = updatedUnits.map((u) => {
          if (u.faction === selectedUnit.faction && !u.isDead && !isPowderBarrelUnit(u)) {
            let nextEffs = (u.statusEffects || []).filter((e) => e.type !== 'shield');
            nextEffs.push({ type: 'shield', duration: 2, value: globalShieldVal, appliedTurn: turnNumberRef.current });
            if (skill.id === 'carga_dos_campeoes') {
              nextEffs = nextEffs.filter((e) => e.type !== 'buff_atk');
              nextEffs.push({ type: 'buff_atk', duration: 2, value: 15, appliedTurn: turnNumberRef.current });
              addFloatingNumber(u.x, u.y, `🛡️ +${globalShieldVal} Escudo & +15% ATK!`, 'shield', '#38BDF8');
            } else {
              addFloatingNumber(u.x, u.y, `🛡️ +${globalShieldVal} Escudo`, 'shield', '#38BDF8');
            }
            return { ...u, statusEffects: nextEffs };
          }
          return u;
        });
      }

      // Retrieve attacker's updated state from the loop (in case attacker healed or shielded themselves)
      const attackerAfterLoop = updatedUnits.find((u) => u.id === selectedUnit.id);
      let finalAttackerHp = attackerAfterLoop ? attackerAfterLoop.currentHp : currentAttackerHp;
      let finalAttackerEffects = attackerAfterLoop ? attackerAfterLoop.statusEffects : attackerEffects;
      if (wasInvisible) {
        finalAttackerEffects = finalAttackerEffects.filter((e) => e.type !== 'invisible');
      }

      // LIFESTEAL & AUTO-CURA DA HABILIDADE (Golpe Sagrado: 30%, Dreno de Vida, Alquimia Vampírica, etc.)
      const isGolpeSagrado = skill?.id === 'golpe_sagrado' || skill?.id?.startsWith('golpe_sagrado');
      const lifestealPct =
        (selectedUnit.lineageLifestealPercent || 0) +
        (!skill ? alchemistLifesteal : 0) +
        (skill?.lifestealPercent ??
          (skill?.id === 'dreno_de_vida' || skill?.id === 'dreno_de_seiva'
            ? 100
            : isGolpeSagrado
              ? 30
              : 0));

      if ((lifestealPct > 0 || isGolpeSagrado) && (totalDmgDone > 0 || isGolpeSagrado)) {
        const attackerTileForHeal = gridRef.current?.[finalAttackerY]?.[finalAttackerX];
        const isAttackerKernelNull = Boolean(attackerTileForHeal?.kernelNullTurns && attackerTileForHeal.kernelNullTurns > 0);
        const isAttackerAntiHealed = Boolean(attackerTileForHeal?.antiHealPermanent) || isAttackerKernelNull;
        if (isAttackerAntiHealed) {
          addFloatingNumber(
            finalAttackerX,
            finalAttackerY,
            isAttackerKernelNull ? '🚫 Dreno Bloqueado (Zona Nula BSOD)!' : '🚫 Dreno Bloqueado (Solo Amaldiçoado)!',
            'status',
            isAttackerKernelNull ? '#38BDF8' : '#A855F7'
          );
        } else {
          const hadExcessHeal = finalAttackerEffects.some((e) => e.type === 'excess_heal' && e.duration > 0);
          let healAmt = isGolpeSagrado
            ? Math.max(1, Math.round(selectedUnit.mag * 0.3), Math.round(totalDmgDone * 0.3))
            : Math.max(1, Math.round(totalDmgDone * (lifestealPct / 100)));

          if (hadExcessHeal) {
            healAmt = Math.max(1, Math.round(healAmt * 0.5));
            addFloatingNumber(finalAttackerX, finalAttackerY, 'Cura excessiva (-50%)!', 'status', '#FACC15');
          } else {
            addFloatingNumber(finalAttackerX, finalAttackerY, 'Cura excessiva aplicada!', 'status', '#F59E0B');
          }

          const newHp = Math.min(selectedUnit.maxHp, finalAttackerHp + healAmt);
          const actualHealed = newHp - finalAttackerHp;
          if (actualHealed > 0) {
            finalAttackerHp = newHp;
            const tag = isGolpeSagrado ? 'Cura Sagrada' : (!skill && alchemistLifesteal > 0 ? 'Alquimia Vampírica' : 'Dreno');
            addFloatingNumber(finalAttackerX, finalAttackerY, `+${actualHealed} (${tag})`, 'healing', '#56E59A');
            soundManager.playHeal();
          } else {
            // Feedback visual imediato mesmo com vida cheia para confirmar a ativação da cura
            addFloatingNumber(finalAttackerX, finalAttackerY, '+0 (Vida Máxima)', 'healing', '#56E59A');
            soundManager.playHeal();
          }

          finalAttackerEffects = [
            ...finalAttackerEffects.filter((e) => e.type !== 'excess_heal'),
            { type: 'excess_heal', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
          ];
        }
      }

      // Shield from damage dealt (e.g. Golpe de Luz Condensada do Cavaleiro Mágico)
      if (skill?.shieldFromDamagePercent && totalDmgDone > 0) {
        let shieldVal = Math.max(1, Math.round(totalDmgDone * (skill.shieldFromDamagePercent / 100)));
        const hadExcessShield = finalAttackerEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
        if (hadExcessShield) {
          shieldVal = Math.max(1, Math.round(shieldVal * 0.5));
          addFloatingNumber(finalAttackerX, finalAttackerY, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
        }
        soundManager.playShield();
        addFloatingNumber(finalAttackerX, finalAttackerY, `+${shieldVal} Escudo (Luz Condensada)`, 'shield', '#38BDF8');

        const currentShield = finalAttackerEffects.find((e) => e.type === 'shield')?.value || 0;
        finalAttackerEffects = [
          ...finalAttackerEffects.filter((e) => e.type !== 'shield'),
          { type: 'shield', duration: 2, value: currentShield + shieldVal, appliedTurn: turnNumberRef.current },
        ];
        finalAttackerEffects = [
          ...finalAttackerEffects.filter((e) => e.type !== 'excess_shield'),
          { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
        ];
      }

      // Repositioning / movement after skill (Canto da Cavalaria / Recuo Tático / Recuo da Lança)
      const canMoveAgain =
        Boolean(skill?.grantsCantoMove) ||
        skill?.id === 'recuo_tatico' ||
        skill?.id?.startsWith('recuo_tatico') ||
        skill?.id === 'recuo_da_lanca' ||
        skill?.id?.startsWith('recuo_da_lanca');
      if (canMoveAgain) {
        addFloatingNumber(
          finalAttackerX,
          finalAttackerY,
          skill?.grantsCantoMove ? '🐎 Canto da Cavalaria: Mova-se novamente!' : 'Recuo Disponível!',
          'status',
          '#60A5FA'
        );
      }

      // Caster Status Effect (e.g. self-shield, stealth, or buff on attack)
      const applyCasterEffect = (cEffToApply?: StatusEffect) => {
        if (!cEffToApply) return;
        const cEff = { ...cEffToApply, appliedTurn: turnNumberRef.current };
        if (cEff.type === 'shield') {
          const scalingBonus = selectedUnit.lineageHealShieldFlatScalingBonus || 0;
          if (skill?.shieldPercentOfMaxHp) {
            cEff.value = Math.max(1, Math.round(selectedUnit.maxHp * (skill.shieldPercentOfMaxHp + scalingBonus)));
          } else if (skill?.shieldPercentOfMag) {
            cEff.value = Math.max(1, Math.round(selectedUnit.mag * (skill.shieldPercentOfMag + scalingBonus)));
          } else if (skill?.shieldPercentOfAtk) {
            cEff.value = Math.max(1, Math.round(selectedUnit.atk * (skill.shieldPercentOfAtk + scalingBonus)));
          }
          if (selectedUnit.lineageShieldReflectRatio) {
            cEff.reflectRatio = Math.max(cEff.reflectRatio || 0, selectedUnit.lineageShieldReflectRatio);
          }
          const hadExcessShield = finalAttackerEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
          if (hadExcessShield) {
            cEff.value = Math.max(1, Math.round(cEff.value * 0.5));
            addFloatingNumber(finalAttackerX, finalAttackerY, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
          }
          soundManager.playShield();
          if (cEff.reflectRatio) {
            addFloatingNumber(finalAttackerX, finalAttackerY, `+${cEff.value} Escudo Espinhoso (${Math.round(cEff.reflectRatio * 100)}% Reflexão)`, 'shield', '#F97316');
          } else {
            addFloatingNumber(finalAttackerX, finalAttackerY, `+${cEff.value} Escudo`, 'shield', '#38BDF8');
          }
          finalAttackerEffects = [
            ...finalAttackerEffects.filter((e) => e.type !== 'excess_shield'),
            { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
          ];
        } else if (cEff.type === 'buff_atk') {
          addFloatingNumber(finalAttackerX, finalAttackerY, `+${cEff.value}% Dano`, 'status', '#F97316');
        } else if (cEff.type === 'buff_mov') {
          addFloatingNumber(finalAttackerX, finalAttackerY, `+${cEff.value} Movimento!`, 'status', '#38BDF8');
        } else if (cEff.type === 'invisible') {
          addFloatingNumber(finalAttackerX, finalAttackerY, 'Invisível!', 'status', '#8B5CF6');
        } else if (cEff.type === 'taunt') {
          addFloatingNumber(finalAttackerX, finalAttackerY, 'Provocando Inimigos!', 'status', '#EF4444');
        }
        finalAttackerEffects = [...finalAttackerEffects.filter((e) => e.type !== cEff.type), cEff];
      };

      if (skill?.casterStatusEffect) {
        applyCasterEffect(skill.casterStatusEffect);
      }
      if (skill?.secondaryCasterStatusEffect) {
        applyCasterEffect(skill.secondaryCasterStatusEffect);
      }
      for (const rCasterEff of reactionCasterEffects) {
        applyCasterEffect(rCasterEff);
      }

      // ACTION RESET MECHANIC ON KILL: Carrasco do Vazio or any skill with resetsActionOnKill
      const isExecutionKill =
        (skill?.resetsActionOnKill ||
          skill?.id === 'decapitacao_do_vazio' ||
          skill?.id?.startsWith('decapitacao_do_vazio') ||
          skill?.id === 'avanco_dimensional' ||
          skill?.id?.startsWith('avanco_dimensional')) &&
        totalKills > 0;

      if (isExecutionKill) {
        soundManager.playUpgrade();
        addFloatingNumber(finalAttackerX, finalAttackerY, 'EXECUÇÃO! +1 AÇÃO!', 'status', '#C77DFF');
      }

      // Dança da Morte: regenera vida ao abater alvos (sem ação extra)
      if (skill?.id === 'danca_da_morte' && totalKills > 0) {
        soundManager.playHeal();
        const healAmt = Math.max(20, Math.round(selectedUnit.maxHp * 0.25 * totalKills));
        currentAttackerHp = Math.min(selectedUnit.maxHp, currentAttackerHp + healAmt);
        addFloatingNumber(finalAttackerX, finalAttackerY, `+${healAmt} HP (Dança da Morte)`, 'healing', '#56E59A');
      }

      // CEIFADOR ON-KILL REWARDS (Mais Ouro, Escudo de Almas, Invisibilidade & Pets):
      const isCeifador = selectedUnit.className === 'ceifador';
      if (totalKills > 0 && isCeifador) {
        soundManager.playUpgrade();
        const killGold = 75 * totalKills;
        setProgress((prev) => {
          const updatedGold = (prev.gold || 0) + killGold;
          const currentAdv = prev.activeAdventure;
          const updatedAdv = currentAdv
            ? { ...currentAdv, goldEarnedInRun: (currentAdv.goldEarnedInRun || 0) + killGold }
            : currentAdv;
          return { ...prev, gold: updatedGold, activeAdventure: updatedAdv };
        });
        addFloatingNumber(finalAttackerX, finalAttackerY, `+${killGold} 🪙 Ouro Ceifado!`, 'status', '#F59E0B');

        const soulShieldVal = Math.max(30, Math.round(selectedUnit.maxHp * 0.25));
        finalAttackerEffects = [
          ...finalAttackerEffects.filter((e) => e.type !== 'shield'),
          { type: 'shield', duration: 2, value: soulShieldVal, appliedTurn: turnNumberRef.current },
        ];
        addFloatingNumber(finalAttackerX, finalAttackerY, `+${soulShieldVal} Escudo de Almas!`, 'shield', '#38BDF8');


        const eggDropBonusChance = 0.15 * totalKills;
        if (Math.random() < eggDropBonusChance) {
          setProgress((prev) => {
            if ((prev.eggs || []).length < MAX_EGGS_LIMIT) {
              const egg = createNewEgg();
              addFloatingNumber(finalAttackerX, finalAttackerY, '🥚 Alma Cristalizada (Ovo)!', 'status', '#10B981');
              return { ...prev, eggs: [...(prev.eggs || []), egg] };
            }
            return prev;
          });
        }
      }

      // STEALTH ON KILL MECHANIC: e.g. Golpe de Execução do Assassino
      const isStealthOnKill =
        (skill?.stealthOnKill || skill?.id === 'execucao' || skill?.id?.startsWith('execucao')) &&
        totalKills > 0;

      if (isStealthOnKill) {
        soundManager.playUpgrade();
        addFloatingNumber(finalAttackerX, finalAttackerY, 'Invisível (Execução)!', 'status', '#8B5CF6');
        finalAttackerEffects = [
          ...finalAttackerEffects.filter((e) => e.type !== 'invisible'),
          { type: 'invisible', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
        ];
      }

      const isArcanoMundoSelfTurn = skill?.id === 'arcano_o_mundo';
      if (isArcanoMundoSelfTurn) {
        soundManager.playUpgrade();
        addFloatingNumber(finalAttackerX, finalAttackerY, '🃏 O Mundo! +1 Turno!', 'status', '#A855F7');
      }

      updatedUnits = updatedUnits.map((u) => {
        if (u.id === selectedUnit.id) {
          const isKitsuneEligible =
            skill &&
            Boolean(u.lineageKitsuneFreeSkillReset) &&
            !u.hasUsedKitsuneReset &&
            skill.statusEffect?.type !== 'stun' &&
            skill.secondaryStatusEffect?.type !== 'stun' &&
            skill.id !== 'golpe_atordoante';

          if (isKitsuneEligible) {
            addFloatingNumber(finalAttackerX, finalAttackerY, '🦊 Astúcia da Kitsune (Cooldown Restaurado)!', 'status', '#F472B6');
          }

          const corvideoCdReduction =
            totalKills > 0 && u.lineageKillCooldownReduction ? u.lineageKillCooldownReduction * totalKills : 0;
          const skillKillCdReduction =
            totalKills > 0 && skill?.reducesAllCooldownsOnKill ? skill.reducesAllCooldownsOnKill : 0;
          const reduceAllCooldownsBy = skillKillCdReduction + corvideoCdReduction;
          if (skillKillCdReduction > 0) {
            addFloatingNumber(finalAttackerX, finalAttackerY, `⏳ Abate! -${skillKillCdReduction} Cooldown em Todas!`, 'status', '#FBBF24');
          }
          if (corvideoCdReduction > 0) {
            addFloatingNumber(finalAttackerX, finalAttackerY, `🪶 Embalo do Corvo (-${corvideoCdReduction}T Cooldown)!`, 'status', '#6366F1');
          }
          if (reactionCooldownReduction > 0) {
            addFloatingNumber(finalAttackerX, finalAttackerY, `⚡❄️ Supercondutor (-${reactionCooldownReduction}T Cooldown)!`, 'status', '#FACC15');
          }
          const totalOtherCooldownReduction = reduceAllCooldownsBy + reactionCooldownReduction;

          const isLayingRubras = skill?.id === 'lagrimas_rubras' || Boolean(skill?.requiredSkillUses && skill.requiredSkillUses > 0);
          const nextSkillUsesCount = isLayingRubras
            ? 0
            : (u.skillUsesCount || 0) + (skill ? 1 : 0);

          const updatedSkills = u.skills.map((s) => {
            if (s.requiredSkillUses && s.requiredSkillUses > 0) {
              return {
                ...s,
                currentCooldown: Math.max(0, s.requiredSkillUses - nextSkillUsesCount),
                lastUsedTurn: skill && s.id === skill.id ? turnNumberRef.current : s.lastUsedTurn,
              };
            }
            if (skill && s.id === skill.id) {
              if (isExecutionKill && (skill.resetsCooldownOnKill || skill.id === 'avanco_dimensional')) {
                return { ...s, currentCooldown: 0 };
              }
              if (isKitsuneEligible) {
                return { ...s, currentCooldown: 0, lastUsedTurn: turnNumberRef.current };
              }
              return {
                ...s,
                currentCooldown: Math.max(0, s.cooldownMax - reduceAllCooldownsBy),
                lastUsedTurn: turnNumberRef.current,
              };
            }
            if (totalOtherCooldownReduction > 0) {
              return {
                ...s,
                currentCooldown: Math.max(0, s.currentCooldown - totalOtherCooldownReduction),
              };
            }
            return s;
          });

          const isBetaExtraTurn = skill?.id === 'passo_acelerado_beta' || skill?.id === 'primeira_bala_aleph';
          if (isBetaExtraTurn) {
            addFloatingNumber(finalAttackerX, finalAttackerY, '⏱️ Passo Acelerado: Ação Extra Concedida!', 'status', '#DC2626');
            soundManager.playUpgrade();
          }

          // Shinobi da Ruptura: atualização do Medidor de 0 FPS & controle do Overclock 0 FPS
          let nextAttackGlitchMeter = u.glitchMeter || 0;
          let nextAttackOverclockLeft = u.overclockActionsLeft || 0;
          let nextAttackOverclockMarks = Array.from(overclockMarksMap.values());
          let grantsShinobiAttackExtraTurn = false;
          let triggeredShinobiZeroFpsAttack = false;
          let shouldDetonateOverclockNow = false;

          if (shinobiAttackState.isShinobi) {
            if (shinobiAttackState.isOverclockActive) {
              nextAttackOverclockLeft = Math.max(0, nextAttackOverclockLeft - 1);
              if (nextAttackOverclockLeft > 0) {
                grantsShinobiAttackExtraTurn = true;
                addFloatingNumber(
                  finalAttackerX,
                  finalAttackerY,
                  `⚡ OVERCLOCK 0 FPS (${nextAttackOverclockLeft} ação restante)!`,
                  'status',
                  '#22D3EE'
                );
              } else {
                shouldDetonateOverclockNow = nextAttackOverclockMarks.length > 0;
                nextAttackGlitchMeter = 0;
              }
            } else if (isShinobiAwakenedAttackSkill) {
              nextAttackGlitchMeter = 0;
              if (skill?.id === 'execucao_404' && totalKills > 0) {
                nextAttackGlitchMeter = Math.min(100, nextAttackGlitchMeter + 30);
                addFloatingNumber(finalAttackerX, finalAttackerY, '⚡ +30% Glitch (Execução 404 Awakened)!', 'status', '#EC4899');
              } else if (skill?.id === 'apocalipse_do_codigo' && totalKills > 0) {
                const refund = Math.min(100, totalKills * 25);
                nextAttackGlitchMeter = Math.min(100, nextAttackGlitchMeter + refund);
                addFloatingNumber(finalAttackerX, finalAttackerY, `⚡ +${refund}% Glitch (Kernel Awakened)!`, 'status', '#EC4899');
              }
            } else {
              const gain = getShinobiSkillGlitchGain(skill);
              const res = addShinobiGlitch(nextAttackGlitchMeter, gain);
              nextAttackGlitchMeter = res.nextMeter;
              if (res.hitZeroFps) {
                soundManager.playUpgrade();
                const existingDodge = finalAttackerEffects.find((e) => e.type === 'dodge_counter' && e.duration > 0);
                if (!existingDodge) {
                  finalAttackerEffects = [
                    ...finalAttackerEffects.filter((e) => e.type !== 'dodge_counter'),
                    { type: 'dodge_counter', duration: 1, value: 120, appliedTurn: turnNumberRef.current },
                  ];
                }
                if (u.glitchZeroFpsTriggeredTurn !== turnNumberRef.current) {
                  grantsShinobiAttackExtraTurn = true;
                  triggeredShinobiZeroFpsAttack = true;
                  addFloatingNumber(finalAttackerX, finalAttackerY, '⚡ 0 FPS ATINGIDO! +1 Ação Extra & Skill AWAKENED!', 'status', '#EC4899');
                } else {
                  addFloatingNumber(finalAttackerX, finalAttackerY, '⚡ 0 FPS ATINGIDO! Próxima Skill AWAKENED!', 'status', '#EC4899');
                }
              } else if (gain > 0 && nextAttackGlitchMeter > (u.glitchMeter || 0)) {
                addFloatingNumber(finalAttackerX, finalAttackerY, `⚡ +${gain}% Glitch (${nextAttackGlitchMeter}%)`, 'status', '#22D3EE');
              }
            }
          }

          const grantsAttackerExtraTurn = isExecutionKill || isArcanoMundoSelfTurn || isBetaExtraTurn || grantsShinobiAttackExtraTurn;
          if (shouldDetonateOverclockNow) {
            overclockDetonationPending = true;
            overclockDetonationMarksSnapshot = [...nextAttackOverclockMarks];
            nextAttackOverclockMarks = [];
          }
          if (grantsShinobiAttackExtraTurn) {
            keepShinobiSelectedForExtraTurn = true;
          }
          const isNefalimExtra =
            !grantsAttackerExtraTurn &&
            Boolean(u.lineageExtraAttackEveryTurn) &&
            !u.nefalimExtraAttackUsed;

          if (isNefalimExtra) {
            addFloatingNumber(
              finalAttackerX,
              finalAttackerY,
              skill ? '⚔️ Ataque Básico Adicional (Nefalim)!' : '⚔️ Ação Adicional (Nefalim)!',
              'status',
              '#F59E0B'
            );
          }

          return {
            ...u,
            x: finalAttackerX,
            y: finalAttackerY,
            currentHp: finalAttackerHp,
            hasMoved: grantsAttackerExtraTurn ? false : (canMoveAgain ? false : u.hasMoved),
            hasAttacked: grantsAttackerExtraTurn ? false : (isNefalimExtra ? false : true),
            nefalimExtraAttackUsed: grantsAttackerExtraTurn
              ? u.nefalimExtraAttackUsed
              : isNefalimExtra
                ? true
                : u.nefalimExtraAttackUsed,
            nefalimSkillUsedThisTurn: grantsAttackerExtraTurn
              ? false
              : Boolean(u.nefalimSkillUsedThisTurn || skill),
            centaurMovedTilesThisTurn: 0,
            cavalryMomentumTiles: 0,
            glitchMeter: shinobiAttackState.isShinobi ? nextAttackGlitchMeter : u.glitchMeter,
            overclockActionsLeft: shinobiAttackState.isShinobi ? nextAttackOverclockLeft : u.overclockActionsLeft,
            overclockStoredMarks: shinobiAttackState.isShinobi ? nextAttackOverclockMarks : u.overclockStoredMarks,
            glitchZeroFpsTriggeredTurn: triggeredShinobiZeroFpsAttack ? turnNumberRef.current : u.glitchZeroFpsTriggeredTurn,
            hasUsedKitsuneReset: isKitsuneEligible ? true : u.hasUsedKitsuneReset,
            skills: updatedSkills,
            statusEffects: finalAttackerEffects,
            alchemistMixtures: !skill ? consumeAlchemistMixturesAttack(u.alchemistMixtures) : u.alchemistMixtures,
            damageDealt: u.damageDealt + totalDmgDone,
            kills: u.kills + totalKills,
            skillUsesCount: nextSkillUsesCount,
          };
        }
        return u;
      });

      if (selectedUnit.faction === 'player' && !isTrainingMode) {
        setProgress((prev) => {
          let p = prev;
          if (totalDmgDone > 0) {
            p = incrementClassStat(p, selectedUnit.className, 'damage_dealt', totalDmgDone);
          }
          if (totalKills > 0) {
            p = incrementClassStat(p, selectedUnit.className, 'kills', totalKills);
          }
          const attackerWasLowHp = selectedUnit.currentHp < selectedUnit.maxHp * 0.2;
          const lowHpKillsEarned = attackerWasLowHp ? totalKills : 0;
          const basicKillsEarned = !skill ? totalKills : 0;
          const skillsCastEarned = skill ? 1 : 0;
          const multiHitActionsEarned = enemiesDamagedIds.size >= 2 ? 1 : 0;
          if (
            totalHealDone > 0 ||
            massiveHitsCount > 0 ||
            statusInflictedCount > 0 ||
            lowHpKillsEarned > 0 ||
            basicKillsEarned > 0 ||
            poisonInflictedCount > 0 ||
            bleedInflictedCount > 0 ||
            enemiesPushedCount > 0 ||
            skillsCastEarned > 0 ||
            multiHitActionsEarned > 0 ||
            isolatedKillsCount > 0 ||
            executeKillsCount > 0 ||
            longRangeHitsCount > 0
          ) {
            const prevStats = p.lineageQuestStats || {};
            p = {
              ...p,
              lineageQuestStats: {
                ...prevStats,
                healingDone: (prevStats.healingDone || 0) + totalHealDone,
                massiveHits: (prevStats.massiveHits || 0) + massiveHitsCount,
                statusInflicted: (prevStats.statusInflicted || 0) + statusInflictedCount,
                lowHpKills: (prevStats.lowHpKills || 0) + lowHpKillsEarned,
                basicAttackKills: (prevStats.basicAttackKills || 0) + basicKillsEarned,
                poisonInflicted: (prevStats.poisonInflicted || 0) + poisonInflictedCount,
                bleedInflicted: (prevStats.bleedInflicted || 0) + bleedInflictedCount,
                enemiesPushed: (prevStats.enemiesPushed || 0) + enemiesPushedCount,
                skillsCast: (prevStats.skillsCast || 0) + skillsCastEarned,
                multiHitActions: (prevStats.multiHitActions || 0) + multiHitActionsEarned,
                isolatedKills: (prevStats.isolatedKills || 0) + isolatedKillsCount,
                executeKills: (prevStats.executeKills || 0) + executeKillsCount,
                longRangeHits: (prevStats.longRangeHits || 0) + longRangeHitsCount,
              },
            };
          }
          if (killedMonsterTypeIds.length > 0) {
            const currentKills = { ...(p.monsterKills || {}) };
            for (const mId of killedMonsterTypeIds) {
              currentKills[mId] = (currentKills[mId] || 0) + 1;
            }
            p = { ...p, monsterKills: currentKills };
          }
          if (skill) {
            p = incrementClassStat(p, selectedUnit.className, 'skill_uses', 1);
          }
          const newLineages = checkLineageUnlockQuests(p);
          if (newLineages.length > 0) {
            p = {
              ...p,
              unlockedLineages: Array.from(new Set([...(p.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
            };
            setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
          }
          progressRef.current = p;
          savePlayerProgress(p);
          return p;
        });
      }

      if (isTrainingMode && totalDmgDone > 0) {
        setTrainingDamageStats((prev) => ({
          totalDamage: prev.totalDamage + totalDmgDone,
          highestHit: Math.max(prev.highestHit, totalDmgDone),
          hitCount: prev.hitCount + 1,
        }));
      }

      // Detonação Sincronizada do Overclock 0 FPS (Suprema do Shinobi da Ruptura) ao encerrar a última ação do combo!
      if (overclockDetonationPending && overclockDetonationMarksSnapshot.length > 0) {
        soundManager.playVictory();
        soundManager.playMagicSpell();
        if (glitchVisualTimerRef.current) clearTimeout(glitchVisualTimerRef.current);
        setIsGlitchVisualActive(true);
        glitchVisualTimerRef.current = setTimeout(() => setIsGlitchVisualActive(false), 2600);

        const totalComboHits = overclockDetonationMarksSnapshot.reduce((sum, mk) => sum + mk.hits, 0);
        const burstRatio = 0.25 + Math.min(0.25, Math.max(0, totalComboHits - 1) * 0.05);
        const burstPctLabel = Math.round(burstRatio * 100);
        addFloatingNumber(
          finalAttackerX,
          finalAttackerY,
          `💥 DETONAÇÃO 0 FPS (${totalComboHits} golpes • +${burstPctLabel}% Verdadeiro)!`,
          'status',
          '#EC4899'
        );

        let extraBurstDamageTotal = 0;
        let extraBurstKillsTotal = 0;
        const markById = new Map(overclockDetonationMarksSnapshot.map((m) => [m.targetId, m]));

        updatedUnits = updatedUnits.map((u) => {
          const mk = markById.get(u.id);
          if (!mk || u.isDead || u.currentHp <= 0 || u.crystalsAlive) return u;
          const burstDmg = Math.max(1, Math.round(mk.storedDamage * burstRatio));
          const nextHp = Math.max(0, u.currentHp - burstDmg);
          const diedNow = nextHp === 0;
          extraBurstDamageTotal += burstDmg;
          if (diedNow) {
            extraBurstKillsTotal += 1;
            soundManager.playDeath();
            if (boardRef.current) boardRef.current.playDeathAnimation(u.id);
          }
          addFloatingNumber(u.x, u.y, `-${burstDmg} (Detonação 0 FPS!)`, 'magical', '#EC4899');

          const isBoss = Boolean(u.isBoss || u.isMiniBoss);
          const isBossStunRes = isBoss && u.lastStunTurn !== undefined && turnNumberRef.current - u.lastStunTurn <= 1;
          const isStatusImmune = u.statusEffects?.some((e) => e.type === 'immune' && e.duration > 0);
          let nextEffects = [...(u.statusEffects || [])];
          let nextLastStun = u.lastStunTurn;

          if (!diedNow && !isStatusImmune) {
            nextEffects = [
              ...nextEffects.filter((e) => e.type !== 'silence'),
              { type: 'silence', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
            ];
            addFloatingNumber(u.x, u.y, '🔇 Silenciado (0 FPS)!', 'status', '#22D3EE');
            if (!isBossStunRes) {
              nextEffects = [
                ...nextEffects.filter((e) => e.type !== 'stun'),
                { type: 'stun', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
              ];
              if (isBoss) nextLastStun = turnNumberRef.current;
              addFloatingNumber(u.x, u.y, '⚡ Atordoado (0 FPS)!', 'status', '#FACC15');
            } else {
              addFloatingNumber(u.x, u.y, 'Resistiu ao Atordoamento!', 'status', '#FACC15');
            }
          }

          const nextHalfHpTurn =
            u.halfHpTriggerTurn === undefined &&
              (u.isBoss || u.isMiniBoss) &&
              nextHp > 0 &&
              nextHp <= Math.floor(u.maxHp * 0.5)
              ? turnNumberRef.current
              : u.halfHpTriggerTurn;

          return {
            ...u,
            currentHp: nextHp,
            isDead: diedNow,
            lastStunTurn: nextLastStun,
            halfHpTriggerTurn: nextHalfHpTurn,
            statusEffects: diedNow ? [] : nextEffects,
          };
        });

        if (extraBurstDamageTotal > 0 || extraBurstKillsTotal > 0) {
          updatedUnits = updatedUnits.map((u) =>
            u.id === selectedUnit.id
              ? {
                ...u,
                damageDealt: u.damageDealt + extraBurstDamageTotal,
                kills: u.kills + extraBurstKillsTotal,
              }
              : u
          );
        }
      }

      const splitCheck = await checkAndTriggerChimeraSplit(updatedUnits);
      if (splitCheck.didSplit) {
        updatedUnits = splitCheck.updatedUnits;
      }

      const crystalCheck = await checkAndTriggerCrystalDestruction(updatedUnits);
      if (crystalCheck.didTrigger) {
        updatedUnits = crystalCheck.updatedUnits;
      }

      setUnits(updatedUnits);
      setTargetTeleportPoint(null);
      setTargetAoEPoint(null);
      setTargetUnitId(null);
      setSelectedAction('none');
      setActiveSkill(null);
      setIsAnimatingAction(false);

      if (isExecutionKill || isArcanoMundoSelfTurn || keepShinobiSelectedForExtraTurn) {
        setSelectedUnitId(selectedUnit.id);
      } else if (canMoveAgain) {
        setSelectedUnitId(selectedUnit.id);
        setSelectedAction('move');
      } else if (selectedUnit.lineageExtraAttackEveryTurn && !selectedUnit.nefalimExtraAttackUsed) {
        setSelectedUnitId(selectedUnit.id);
        if (skill) {
          setSelectedAction('attack');
        }
      }

      setTimeout(() => checkBattleStatusWithUnits(updatedUnits), 200);
    };

    await executeConfirmAttackBody();

    // Armadilha Stack Overflow (Núcleo Null-0): usar qualquer habilidade causa dano percentual e +1T de recarga
    if (overflowEffect) {
      const pct = Math.max(1, overflowEffect.value || 12) / 100;
      const overflowDmg = Math.max(1, Math.round(overflowCasterMaxHp * pct));
      addFloatingNumber(overflowCasterX, overflowCasterY, `-${overflowDmg} (Stack Overflow!)`, 'magical', '#EC4899');
      addFloatingNumber(overflowCasterX, overflowCasterY, '💥 STACK OVERFLOW! +1T Recarga!', 'status', '#EC4899');
      soundManager.playMagicSpell();
      setUnits((prev) =>
        prev.map((u) => {
          if (u.id !== overflowCasterId || u.isDead) return u;
          const newHp = Math.max(1, u.currentHp - overflowDmg);
          return {
            ...u,
            currentHp: newHp,
            statusEffects: (u.statusEffects || []).filter((e) => e.type !== 'stack_overflow'),
            skills: u.skills.map((s) =>
              s.requiredSkillUses
                ? s
                : { ...s, currentCooldown: (s.currentCooldown ?? 0) + 1 }
            ),
          };
        })
      );
    }
  };

  // ANIMATED AI Turn
  const runAiTurn = useCallback(async (initialUnitsOverride?: Unit[]) => {
    let currentUnits = initialUnitsOverride ? [...initialUnitsOverride] : [...units];
    const delayMult = progress.combatSpeed === 'fast' ? 0.5 : 1.0;

    // DoT damage tick (Burn & Poison) for monsters at start of AI turn
    let anyMonsterDamagedByDoT = false;
    const dotKilledMonsterTypes: string[] = [];
    currentUnits = currentUnits.map((u) => {
      if (u.faction === 'enemy' && !u.isDead) {
        let currentHp = u.currentHp;
        let isDead: boolean = Boolean(u.isDead);
        let nextEffects = u.statusEffects || [];
        let effectsChanged = false;

        // Burn tick (Queimadura) - 2% da vida máxima
        const burn = nextEffects.find((e) => e.type === 'burn');
        if (burn && !isDead) {
          anyMonsterDamagedByDoT = true;
          const bDmg = Math.max(1, Math.round(u.maxHp * ((burn.value || 2) / 100)));
          currentHp = Math.max(0, currentHp - bDmg);
          isDead = currentHp === 0;
          addFloatingNumber(u.x, u.y, `-${bDmg} Queimadura (${burn.value || 2}%)`, 'status', '#F97316');
        }

        // Poison tick (Veneno) - 2% da vida máxima
        const poison = nextEffects.find((e) => e.type === 'poison');
        if (poison && !isDead) {
          anyMonsterDamagedByDoT = true;
          const pDmg = Math.max(1, Math.round(u.maxHp * ((poison.value || 2) / 100)));
          currentHp = Math.max(0, currentHp - pDmg);
          isDead = currentHp === 0;
          addFloatingNumber(u.x, u.y, `-${pDmg} Veneno (2%)`, 'status', '#A855F7');
        }

        // Zona Relógio (Iota): inimigos dentro da área sofrem -2 Mov e -20% Def
        const standingClockTile = gridRef.current?.[u.y]?.[u.x];
        if (!isDead && standingClockTile?.clockZoneTurns && standingClockTile.clockZoneTurns > 0) {
          const isImmune = nextEffects.some((e) => e.type === 'immune' && e.duration > 0);
          if (!isImmune) {
            nextEffects = [
              ...nextEffects.filter((e) => e.type !== 'slow' && e.type !== 'debuff_def'),
              { type: 'slow', duration: 2, value: 2, appliedTurn: turnNumberRef.current },
              { type: 'debuff_def', duration: 2, value: 20, appliedTurn: turnNumberRef.current },
            ];
            effectsChanged = true;
            addFloatingNumber(u.x, u.y, '⏳ -2 Mov & -20% Def (Relógio)!', 'status', '#F59E0B');
          }
        }

        if (isDead && !u.isDead && u.monsterTypeId) {
          dotKilledMonsterTypes.push(u.monsterTypeId);
        }

        if (isDead !== u.isDead || currentHp !== u.currentHp || effectsChanged) {
          return { ...u, currentHp, isDead, statusEffects: nextEffects };
        }
      }
      return u;
    });

    if (!isTrainingMode && dotKilledMonsterTypes.length > 0) {
      setProgress((prev) => {
        const currentKills = { ...(prev.monsterKills || {}) };
        for (const mId of dotKilledMonsterTypes) {
          currentKills[mId] = (currentKills[mId] || 0) + 1;
        }
        let p: PlayerProgress = { ...prev, monsterKills: currentKills };
        const newLineages = checkLineageUnlockQuests(p);
        if (newLineages.length > 0) {
          p = {
            ...p,
            unlockedLineages: Array.from(new Set([...(p.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
          };
          setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
        }
        progressRef.current = p;
        savePlayerProgress(p);
        return p;
      });
    }

    if (anyMonsterDamagedByDoT) {
      setUnits([...currentUnits]);
      await new Promise((r) => setTimeout(r, 300 * delayMult));
    }

    const dotSplit = await checkAndTriggerChimeraSplit(currentUnits);
    if (dotSplit.didSplit) {
      currentUnits = dotSplit.updatedUnits;
    }

    const dotCrystal = await checkAndTriggerCrystalDestruction(currentUnits);
    if (dotCrystal.didTrigger) {
      currentUnits = dotCrystal.updatedUnits;
    }

    // Registra bosses cuja vida atingiu <= 50% para ativação no turno posterior
    currentUnits = currentUnits.map((u) => {
      if (
        u.faction === 'enemy' &&
        u.isBoss &&
        !u.isMiniBoss &&
        !u.monsterTypeId?.startsWith('quimera') &&
        !u.isDead &&
        u.currentHp > 0 &&
        u.currentHp <= u.maxHp * 0.5 &&
        u.halfHpTriggerTurn === undefined &&
        !u.hasUsedHalfHpSkill
      ) {
        addFloatingNumber(u.x, u.y, '⚠️ 50% HP: Fúria Despertando!', 'status', '#EF4444');
        return { ...u, halfHpTriggerTurn: turnNumberRef.current };
      }
      return u;
    });

    const aliveEnemiesAtStart = currentUnits.filter((u) => u.faction === 'enemy' && !u.isDead);
    if (aliveEnemiesAtStart.length === 0) {
      handleVictory(currentUnits);
      return;
    }

    const monsters = currentUnits.filter((u) => u.faction === 'enemy' && !u.isDead);

    for (const monster of monsters) {
      const initialMonsterCheck = currentUnits.find((u) => u.id === monster.id);
      if (!initialMonsterCheck || initialMonsterCheck.isDead) continue;

      let extraTurnsAllowed = 1;
      const hasIntactShield = (initialMonsterCheck.statusEffects || []).some((e) => e.type === 'shield' && e.value > 0);
      if (initialMonsterCheck.bossVersion === 'light' && initialMonsterCheck.lightDoubleActionPending) {
        if (hasIntactShield) {
          extraTurnsAllowed = 2;
          addFloatingNumber(initialMonsterCheck.x, initialMonsterCheck.y, '⚡ Bastião Intacto: DUPLA AÇÃO!', 'status', '#FACC15');
        } else {
          addFloatingNumber(initialMonsterCheck.x, initialMonsterCheck.y, 'Escudo quebrado: Ação normal', 'status', '#94A3B8');
        }
        currentUnits = currentUnits.map((u) =>
          u.id === initialMonsterCheck.id ? { ...u, lightDoubleActionPending: false } : u
        );
      }

      // Núcleo Null-0: Firewall & Rollback (Ctrl+Z) — se o Escudo Kernel sobreviveu, cura 600 HP e zera recargas
      if (initialMonsterCheck.monsterTypeId === 'arquiteto_da_falha' && initialMonsterCheck.rollbackArmed) {
        if (hasIntactShield) {
          const rollbackHeal = Math.min(600, Math.max(0, initialMonsterCheck.maxHp - initialMonsterCheck.currentHp));
          const restoredHp = Math.min(initialMonsterCheck.maxHp, initialMonsterCheck.currentHp + 600);
          soundManager.playHeal();
          soundManager.playMagicSpell();
          addFloatingNumber(
            initialMonsterCheck.x,
            initialMonsterCheck.y,
            `⏪ Ctrl+Z ROLLBACK! +${rollbackHeal} HP & Recargas Zeradas!`,
            'healing',
            '#06B6D4'
          );
          currentUnits = currentUnits.map((u) =>
            u.id === initialMonsterCheck.id
              ? {
                ...u,
                currentHp: restoredHp,
                rollbackArmed: false,
                skills: u.skills.map((s) =>
                  s.id.startsWith('boss_') || s.cooldownMax >= 90 ? s : { ...s, currentCooldown: 0 }
                ),
              }
              : u
          );
          setUnits([...currentUnits]);
          await new Promise((r) => setTimeout(r, 420 * delayMult));
        } else {
          addFloatingNumber(
            initialMonsterCheck.x,
            initialMonsterCheck.y,
            '💥 Firewall Quebrado: Rollback Cancelado!',
            'status',
            '#10B981'
          );
          currentUnits = currentUnits.map((u) =>
            u.id === initialMonsterCheck.id ? { ...u, rollbackArmed: false } : u
          );
          setUnits([...currentUnits]);
          await new Promise((r) => setTimeout(r, 260 * delayMult));
        }
      }

      while (extraTurnsAllowed > 0) {
        extraTurnsAllowed--;
        const monsterUnit = currentUnits.find((u) => u.id === monster.id);
        if (!monsterUnit || monsterUnit.isDead) break;
        let freshMonster: Unit = monsterUnit;

        const isStunned = freshMonster.statusEffects?.some((e) => e.type === 'stun' && e.duration > 0);
        if (isStunned) {
          addFloatingNumber(freshMonster.x, freshMonster.y, 'Atordoado!', 'status', '#FACC15');
          await new Promise((r) => setTimeout(r, 200 * delayMult));
          break;
        }

        // Dead Pixel (Vazamento de Memória): se sobreviveu 1 turno inteiro, detona em área 3x3 (150% MAG + Lentidão) e se destrói
        if (freshMonster.monsterTypeId === 'dead_pixel') {
          if (turnNumberRef.current > (freshMonster.deadPixelSpawnTurn ?? 0)) {
            addFloatingNumber(freshMonster.x, freshMonster.y, '💥 DEAD PIXEL DETONOU!', 'status', '#EC4899');
            soundManager.playMagicSpell();
            const blastTiles = getAoETiles(
              { x: freshMonster.x, y: freshMonster.y },
              1,
              grid[0].length,
              grid.length,
              'circle',
              null
            );
            const blastTargets = currentUnits.filter(
              (u) =>
                u.faction === 'player' &&
                !u.isDead &&
                !u.isUntargetable &&
                blastTiles.some((pt) => pt.x === u.x && pt.y === u.y)
            );
            const deadPixelBlastSkill: Skill = {
              id: 'dead_pixel_detonation',
              name: 'Estouro de Memória',
              description: 'Detonação de Dead Pixel em área 3x3.',
              power: 1.5,
              damageType: 'magical',
              targetType: 'enemy',
              iconName: 'Zap',
              rangeMin: 0,
              rangeMax: 1,
              cooldownMax: 0,
              currentCooldown: 0,
              aoeRadius: 1,
              aoeType: 'circle',
            };
            if (boardRef.current && blastTargets.length > 0) {
              await boardRef.current.playAttackAnimation(freshMonster.id, blastTargets[0].id, 'magical', 1, deadPixelBlastSkill);
            }
            for (const bt of blastTargets) {
              const res = rollActualDamage(freshMonster, bt, deadPixelBlastSkill);
              let actualDmg = res.finalDamage;
              let btEffects = [...(bt.statusEffects || [])];
              for (let i = 0; i < btEffects.length; i++) {
                if (btEffects[i].type === 'shield' && btEffects[i].value > 0) {
                  const sh = btEffects[i];
                  const absorbed = Math.min(sh.value, actualDmg);
                  sh.value -= absorbed;
                  actualDmg -= absorbed;
                  addFloatingNumber(bt.x, bt.y, `-${absorbed} (Escudo)`, 'shield', '#38BDF8');
                  if (actualDmg === 0) break;
                }
              }
              btEffects = btEffects.filter((e) => e.type !== 'shield' || e.value > 0);
              if (!bt.lineageCrowdControlImmunity) {
                btEffects = [
                  ...btEffects.filter((e) => e.type !== 'slow'),
                  { type: 'slow' as const, duration: 2, value: 1, appliedTurn: turnNumberRef.current },
                ];
                addFloatingNumber(bt.x, bt.y, '👣 Lentidão (-1 Mov, 2T)!', 'status', '#60A5FA');
              }
              let newHp = Math.max(0, bt.currentHp - actualDmg);
              let usedPhoenix = false;
              if (newHp === 0 && (bt.lineagePhoenixRevive || bt.lineagePhoenixRevive1Hp) && !bt.hasUsedPhoenixRevive) {
                newHp = 1;
                usedPhoenix = true;
                soundManager.playHeal();
                addFloatingNumber(bt.x, bt.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
              }
              if (actualDmg > 0) {
                addFloatingNumber(bt.x, bt.y, `-${actualDmg}`, 'magical', '#EC4899');
              }
              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) await boardRef.current.playDeathAnimation(bt.id);
              }
              currentUnits = currentUnits.map((u) =>
                u.id === bt.id
                  ? {
                    ...u,
                    currentHp: newHp,
                    isDead: newHp === 0,
                    statusEffects: newHp === 0 ? [] : btEffects,
                    hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive,
                  }
                  : u
              );
            }
            if (boardRef.current) {
              await boardRef.current.playDeathAnimation(freshMonster.id);
            }
            currentUnits = currentUnits.map((u) =>
              u.id === freshMonster.id ? { ...u, currentHp: 0, isDead: true, statusEffects: [] } : u
            );
            setUnits([...currentUnits]);
            await new Promise((r) => setTimeout(r, 250 * delayMult));
          }
          break;
        }

        // Orbes das Eras (Fase 50 — Malakor): avançam 2 casas/turno em direção a Malakor; ao encostar, Malakor absorve!
        if (isMalakorEraOrb(freshMonster)) {
          const livingMalakor = currentUnits.find((u) => isMalakorBoss(u) && !u.isDead && u.currentHp > 0);
          if (!livingMalakor) {
            currentUnits = currentUnits.map((u) =>
              u.id === freshMonster.id ? { ...u, isDead: true, currentHp: 0, malakorOrbExplosionHandled: true } : u
            );
            setUnits([...currentUnits]);
            break;
          }

          const nextPos = computeOrbMoveTowardMalakor(gridRef.current || grid, currentUnits, freshMonster, livingMalakor, 2);
          if (nextPos.x !== freshMonster.x || nextPos.y !== freshMonster.y) {
            if (boardRef.current) {
              await boardRef.current.playMoveAnimation(freshMonster.id, freshMonster.x, freshMonster.y, nextPos.x, nextPos.y);
            }
            soundManager.playStep();
            currentUnits = currentUnits.map((u) =>
              u.id === freshMonster.id ? { ...u, x: nextPos.x, y: nextPos.y } : u
            );
            setUnits([...currentUnits]);
            await new Promise((r) => setTimeout(r, 180 * delayMult));
          }

          const distToBoss = Math.abs(nextPos.x - livingMalakor.x) + Math.abs(nextPos.y - livingMalakor.y);
          if (distToBoss <= 1) {
            const orbEra = getMalakorEraForOrbType(freshMonster.monsterTypeId);
            const eraCfg = MALAKOR_ERAS[orbEra];
            soundManager.playHeal();
            soundManager.playMagicSpell();
            if (boardRef.current) {
              await boardRef.current.playDeathAnimation(freshMonster.id);
            }
            addFloatingNumber(livingMalakor.x, livingMalakor.y, `🔮 ABSORVEU ${eraCfg.orbName}!`, 'status', eraCfg.accentColor);
            addFloatingNumber(livingMalakor.x, livingMalakor.y, `+${eraCfg.absorbHeal} HP • +${eraCfg.absorbDamageBonusPct}% Dano Perm.!`, 'healing', '#56E59A');
            if (eraCfg.absorbShield > 0) {
              addFloatingNumber(livingMalakor.x, livingMalakor.y, `+${eraCfg.absorbShield} Escudo`, 'shield', '#38BDF8');
            }

            currentUnits = currentUnits.map((u) => {
              if (u.id === freshMonster.id) {
                return { ...u, isDead: true, currentHp: 0, malakorOrbExplosionHandled: true };
              }
              if (u.id === livingMalakor.id) {
                let nextEffs = [...(u.statusEffects || [])];
                if (eraCfg.absorbShield > 0) {
                  nextEffs = [
                    ...nextEffs.filter((e) => e.type !== 'shield'),
                    { type: 'shield' as const, duration: 2, value: eraCfg.absorbShield, appliedTurn: turnNumberRef.current },
                  ];
                }
                return {
                  ...u,
                  currentHp: Math.min(u.maxHp, u.currentHp + eraCfg.absorbHeal),
                  malakorAbsorbedOrbsCount: (u.malakorAbsorbedOrbsCount || 0) + 1,
                  malakorOrbBonusDamagePercent: (u.malakorOrbBonusDamagePercent || 0) + eraCfg.absorbDamageBonusPct,
                  statusEffects: nextEffs,
                };
              }
              return u;
            });

            // Penalidade temática extra da Era ao absorver
            if (eraCfg.absorbBurnNearbyHeroes) {
              currentUnits = currentUnits.map((u) => {
                if (u.faction === 'player' && !u.isDead && !u.isUntargetable && Math.max(Math.abs(u.x - livingMalakor.x), Math.abs(u.y - livingMalakor.y)) <= 3) {
                  const canBurn = !u.statusEffects?.some((e) => e.type === 'immune' || e.type === 'immune_burn_poison') && !u.lineageBurnImmune;
                  if (canBurn) {
                    addFloatingNumber(u.x, u.y, '🔥 Sangue Ardente (Orbe Absorvido)!', 'status', '#F97316');
                    return {
                      ...u,
                      statusEffects: [
                        ...(u.statusEffects || []).filter((e) => e.type !== 'burn'),
                        { type: 'burn' as const, duration: 2, value: 2, appliedTurn: turnNumberRef.current },
                      ],
                    };
                  }
                }
                return u;
              });
            }
            if (eraCfg.absorbSilenceNearestHero) {
              const nearestHero = currentUnits
                .filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable)
                .sort((a, b) => (Math.abs(a.x - livingMalakor.x) + Math.abs(a.y - livingMalakor.y)) - (Math.abs(b.x - livingMalakor.x) + Math.abs(b.y - livingMalakor.y)))[0];
              if (nearestHero && !nearestHero.lineageCrowdControlImmunity) {
                addFloatingNumber(nearestHero.x, nearestHero.y, '🔇 Silenciado (Orbe do Vazio)!', 'status', '#A855F7');
                currentUnits = currentUnits.map((u) =>
                  u.id === nearestHero.id
                    ? {
                        ...u,
                        statusEffects: [
                          ...(u.statusEffects || []).filter((e) => e.type !== 'silence'),
                          { type: 'silence' as const, duration: 1, value: 1, appliedTurn: turnNumberRef.current },
                        ],
                      }
                    : u
                );
              }
            }

            setUnits([...currentUnits]);
            await new Promise((r) => setTimeout(r, 320 * delayMult));
          }
          break;
        }

        // Malakor (Fase 50): Detonações tardias (Xadrez do Caos, Sentença do Juízo 100%÷N, Supernova LoS) + Invocação passiva de Orbes
        if (isMalakorBoss(freshMonster)) {
          const replicateEclipseChainDamage = async (victimId: string, dmgTaken: number) => {
            if (dmgTaken <= 0) return;
            const victim = currentUnits.find((u) => u.id === victimId);
            if (!victim || !victim.malakorEclipseChainPartnerId || (victim.malakorEclipseChainTurns || 0) <= 0) return;
            const partner = currentUnits.find((u) => u.id === victim.malakorEclipseChainPartnerId && !u.isDead);
            if (!partner) return;
            const sharedDmg = Math.max(1, Math.round(dmgTaken * 0.35));
            let pNextHp = Math.max(0, partner.currentHp - sharedDmg);
            let pUsedPhoenix = false;
            if (pNextHp === 0 && (partner.lineagePhoenixRevive || partner.lineagePhoenixRevive1Hp) && !partner.hasUsedPhoenixRevive) {
              pNextHp = 1;
              pUsedPhoenix = true;
              soundManager.playHeal();
              addFloatingNumber(partner.x, partner.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
            }
            addFloatingNumber(partner.x, partner.y, `⛓️ -${sharedDmg} (Corrente do Eclipse 35%)`, 'magical', '#C084FC');
            if (pNextHp === 0) {
              soundManager.playDeath();
              if (boardRef.current) await boardRef.current.playDeathAnimation(partner.id);
            }
            currentUnits = currentUnits.map((u) =>
              u.id === partner.id
                ? {
                    ...u,
                    currentHp: pNextHp,
                    isDead: pNextHp === 0,
                    statusEffects: pNextHp === 0 ? [] : u.statusEffects,
                    hasUsedPhoenixRevive: pUsedPhoenix ? true : u.hasUsedPhoenixRevive,
                  }
                : u
            );
          };

          // 1) Detonação do Xadrez do Caos
          const activeMalakorGrid = gridRef.current || grid;
          const hasChaosTiles = activeMalakorGrid.some((row) => row.some((c) => (c.malakorChaosTileTurns || 0) > 0));
          if (hasChaosTiles) {
            soundManager.playMagicSpell();
            addFloatingNumber(freshMonster.x, freshMonster.y, '♟️ XADREZ DO CAOS DETONADO!', 'status', '#EF4444');
            const chaosSkill = SKILLS.malakor_xadrez_caos;
            const heroesNow = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);
            for (const h of heroesNow) {
              const tile = activeMalakorGrid[h.y]?.[h.x];
              if (tile && (tile.malakorChaosTileTurns || 0) > 0) {
                const res = rollActualDamage(freshMonster, h, chaosSkill);
                let dmg = res.finalDamage;
                let hEffs = [...(h.statusEffects || [])];
                for (let i = 0; i < hEffs.length; i++) {
                  if (hEffs[i].type === 'shield' && hEffs[i].value > 0) {
                    const abs = Math.min(hEffs[i].value, dmg);
                    hEffs[i].value -= abs;
                    dmg -= abs;
                    addFloatingNumber(h.x, h.y, `-${abs} (Escudo)`, 'shield', '#38BDF8');
                    if (dmg === 0) break;
                  }
                }
                hEffs = hEffs.filter((e) => e.type !== 'shield' || e.value > 0);
                if (!h.lineageCrowdControlImmunity && !hEffs.some((e) => e.type === 'immune' && e.duration > 0)) {
                  hEffs = [...hEffs.filter((e) => e.type !== 'silence'), { type: 'silence' as const, duration: 1, value: 1, appliedTurn: turnNumberRef.current }];
                  addFloatingNumber(h.x, h.y, '🔇 Silenciado (Xadrez)!', 'status', '#A855F7');
                }
                let nextHp = Math.max(0, h.currentHp - dmg);
                let usedPhoenix = false;
                if (nextHp === 0 && (h.lineagePhoenixRevive || h.lineagePhoenixRevive1Hp) && !h.hasUsedPhoenixRevive) {
                  nextHp = 1;
                  usedPhoenix = true;
                  addFloatingNumber(h.x, h.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
                }
                if (dmg > 0) addFloatingNumber(h.x, h.y, `-${dmg} (Xadrez do Caos)`, 'magical', '#EF4444');
                if (nextHp === 0) {
                  soundManager.playDeath();
                  if (boardRef.current) await boardRef.current.playDeathAnimation(h.id);
                }
                currentUnits = currentUnits.map((u) =>
                  u.id === h.id ? { ...u, currentHp: nextHp, isDead: nextHp === 0, statusEffects: nextHp === 0 ? [] : hEffs, hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive } : u
                );
                await replicateEclipseChainDamage(h.id, dmg);
              } else {
                addFloatingNumber(h.x, h.y, '✨ Padrão Decifrado (+15% Dano 1T)!', 'status', '#34D399');
                currentUnits = currentUnits.map((u) =>
                  u.id === h.id
                    ? { ...u, statusEffects: [...(u.statusEffects || []).filter((e) => e.type !== 'buff_atk'), { type: 'buff_atk' as const, duration: 1, value: 15, appliedTurn: turnNumberRef.current }] }
                    : u
                );
              }
            }
            setGrid((prevGrid) => {
              const cleared = prevGrid.map((row) => row.map((c) => (c.malakorChaosTileTurns ? { ...c, malakorChaosTileTurns: undefined } : c)));
              gridRef.current = cleared;
              return cleared;
            });
            setUnits([...currentUnits]);
            await new Promise((r) => setTimeout(r, 320 * delayMult));
          }

          // 2) Detonação da Sentença do Juízo (100% HP Máx Verdadeiro dividido pelos heróis em 3x3; sozinho = 100% fatal!)
          const sealedUnit = currentUnits.find((u) => u.faction === 'player' && !u.isDead && (u.malakorJudgmentSealTurns || 0) > 0);
          if (sealedUnit) {
            const participants = currentUnits.filter(
              (u) =>
                u.faction === 'player' &&
                !u.isDead &&
                !u.isUntargetable &&
                Math.max(Math.abs(u.x - sealedUnit.x), Math.abs(u.y - sealedUnit.y)) <= 1
            );
            const count = Math.max(1, participants.length);
            const shareRatio = 1.0 / count;
            const sharePct = Math.round(shareRatio * 100);
            soundManager.playMagicSpell();
            if (boardRef.current) {
              await boardRef.current.playAttackAnimation(freshMonster.id, sealedUnit.id, 'magical', 1, SKILLS.malakor_sentenca_juizo);
            }
            addFloatingNumber(
              sealedUnit.x,
              sealedUnit.y,
              count === 1 ? '⚖️ SENTENÇA FATAL (100% HP — NINGUÉM DIVIDIU!)' : `⚖️ Sentença Dividida (${count} heróis • ${sharePct}% HP cada)!`,
              'status',
              count === 1 ? '#EF4444' : '#FACC15'
            );
            for (const p of participants) {
              const freshP = currentUnits.find((u) => u.id === p.id);
              if (!freshP || freshP.isDead) continue;
              const isImmuneAll = freshP.statusEffects?.some((e) => e.type === 'immune' && e.duration > 0);
              const trueDmg = isImmuneAll ? 0 : Math.max(1, Math.round(freshP.maxHp * shareRatio));
              let nextHp = Math.max(0, freshP.currentHp - trueDmg);
              let usedPhoenix = false;
              if (nextHp === 0 && (freshP.lineagePhoenixRevive || freshP.lineagePhoenixRevive1Hp) && !freshP.hasUsedPhoenixRevive) {
                nextHp = 1;
                usedPhoenix = true;
                addFloatingNumber(freshP.x, freshP.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
              }
              if (trueDmg > 0) addFloatingNumber(freshP.x, freshP.y, `-${trueDmg} (Juízo Verdadeiro)`, 'magical', '#F43F5E');
              if (nextHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) await boardRef.current.playDeathAnimation(freshP.id);
              }
              currentUnits = currentUnits.map((u) =>
                u.id === freshP.id
                  ? {
                      ...u,
                      currentHp: nextHp,
                      isDead: nextHp === 0,
                      malakorJudgmentSealTurns: 0,
                      statusEffects: nextHp === 0 ? [] : u.statusEffects,
                      hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive,
                    }
                  : u
              );
            }
            currentUnits = currentUnits.map((u) => (u.malakorJudgmentSealTurns ? { ...u, malakorJudgmentSealTurns: 0 } : u));
            setUnits([...currentUnits]);
            await new Promise((r) => setTimeout(r, 340 * delayMult));
          }

          // 3) Detonação da Supernova do Fim (Cobertura real atrás dos Pilares/Altares)
          if (freshMonster.malakorSupernovaCharging) {
            const supGrid = gridRef.current || grid;
            soundManager.playVictory();
            soundManager.playMagicSpell();
            addFloatingNumber(freshMonster.x, freshMonster.y, '☀️ SUPERNOVA DO FIM DETONADA!', 'status', '#EF4444');
            const supSkill = SKILLS.malakor_supernova_fim;
            if (boardRef.current) {
              await boardRef.current.playAttackAnimation(freshMonster.id, freshMonster.id, 'magical', 4, supSkill);
            }
            const heroesNow = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);
            for (const h of heroesNow) {
              const tile = supGrid[h.y]?.[h.x];
              if (tile && (tile.malakorSupernovaSafeTurns || 0) > 0) {
                addFloatingNumber(h.x, h.y, '🛡️ Protegido pelo Pilar! (0 Dano)', 'status', '#34D399');
                continue;
              }
              const res = rollActualDamage(freshMonster, h, supSkill);
              const dmg = res.finalDamage;
              let nextHp = Math.max(0, h.currentHp - dmg);
              let usedPhoenix = false;
              if (nextHp === 0 && (h.lineagePhoenixRevive || h.lineagePhoenixRevive1Hp) && !h.hasUsedPhoenixRevive) {
                nextHp = 1;
                usedPhoenix = true;
                addFloatingNumber(h.x, h.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
              }
              addFloatingNumber(h.x, h.y, `-${dmg} (Supernova — Sem Cobertura!)`, 'magical', '#EF4444');
              if (nextHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) await boardRef.current.playDeathAnimation(h.id);
              }
              currentUnits = currentUnits.map((u) =>
                u.id === h.id ? { ...u, currentHp: nextHp, isDead: nextHp === 0, statusEffects: nextHp === 0 ? [] : u.statusEffects, hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive } : u
              );
              await replicateEclipseChainDamage(h.id, dmg);
            }
            setGrid((prevGrid) => {
              const cleared = prevGrid.map((row) =>
                row.map((c) =>
                  c.malakorSupernovaDangerTurns || c.malakorSupernovaSafeTurns
                    ? { ...c, malakorSupernovaDangerTurns: undefined, malakorSupernovaSafeTurns: undefined }
                    : c
                )
              );
              gridRef.current = cleared;
              return cleared;
            });
            currentUnits = currentUnits.map((u) =>
              u.id === freshMonster.id ? { ...u, malakorSupernovaCharging: false } : u
            );
            setUnits([...currentUnits]);
            await new Promise((r) => setTimeout(r, 380 * delayMult));
            break;
          }

          // 4) Passiva Automática do Panteão: invoca 2 Orbes da Era atual no Turno 1 e a cada 3 turnos (teto 3 Orbes vivos)
          const lastOrbSpawn = freshMonster.malakorLastOrbSpawnTurn ?? -99;
          if (turnNumberRef.current - lastOrbSpawn >= 3) {
            const livingOrbs = currentUnits.filter((u) => isMalakorEraOrb(u) && !u.isDead).length;
            const toSpawn = Math.min(2, Math.max(0, MALAKOR_MAX_ACTIVE_ORBS - livingOrbs));
            if (toSpawn > 0) {
              const curEra = getMalakorCurrentEra(freshMonster);
              const eraCfg = MALAKOR_ERAS[curEra];
              const spawnPts = findMalakorOrbSpawnTiles(gridRef.current || grid, currentUnits, freshMonster, toSpawn);
              if (spawnPts.length > 0) {
                spawnPts.forEach((pt, idx) => {
                  const orbUnit = createMonsterUnit(
                    eraCfg.orbTypeId,
                    `enemy_${eraCfg.orbTypeId}_${Date.now()}_${idx}`,
                    pt.x,
                    pt.y,
                    0
                  );
                  currentUnits.push(orbUnit);
                  addFloatingNumber(pt.x, pt.y, `🔮 ${eraCfg.orbName}!`, 'status', eraCfg.accentColor);
                });
                currentUnits = currentUnits.map((u) =>
                  u.id === freshMonster.id ? { ...u, malakorLastOrbSpawnTurn: turnNumberRef.current } : u
                );
                freshMonster = currentUnits.find((u) => u.id === freshMonster.id) || freshMonster;
                soundManager.playMagicSpell();
                setUnits([...currentUnits]);
                await new Promise((r) => setTimeout(r, 240 * delayMult));
              }
            }
          }
        }

        // Boss Threshold Skill (50% HP): Ativa no turno posterior a suas vidas chegarem a 50%, exatamente 1 vez por combate
        const isBossThresholdReady =
          freshMonster.isBoss &&
          !freshMonster.isMiniBoss &&
          !freshMonster.monsterTypeId?.startsWith('quimera') &&
          !freshMonster.hasUsedHalfHpSkill &&
          freshMonster.halfHpTriggerTurn !== undefined &&
          turnNumberRef.current > freshMonster.halfHpTriggerTurn;

        if (isBossThresholdReady) {
          const bossType = freshMonster.monsterTypeId ||
            (freshMonster.name.toLowerCase().includes('astaroth') ? 'astaroth' :
              freshMonster.name.toLowerCase().includes('vulcanus') ? 'tita_forjador' :
                freshMonster.name.toLowerCase().includes('valgar') ? 'valgar_sanguinario' :
                  freshMonster.name.toLowerCase().includes('leviat') ? 'leviata_vazio' :
                    freshMonster.name.toLowerCase().includes('verme') ? 'verme_cosmico_tempo' :
                      freshMonster.name.toLowerCase().includes('null-0') || freshMonster.name.toLowerCase().includes('arquiteto') ? 'arquiteto_da_falha' :
                        freshMonster.name.toLowerCase().includes('malakor') ? 'cronos_abissal' : 'astaroth');

          let bossSkill: Skill;
          if (bossType === 'astaroth') {
            bossSkill = SKILLS.boss_astaroth_cataclismo;
          } else if (bossType === 'tita_forjador') {
            bossSkill = SKILLS.boss_vulcanus_terremoto;
          } else if (bossType === 'valgar_sanguinario') {
            bossSkill = SKILLS.boss_valgar_banquete_sangue;
          } else if (bossType === 'leviata_vazio') {
            bossSkill = SKILLS.boss_leviata_singularidade;
          } else if (bossType === 'verme_cosmico_tempo') {
            bossSkill = SKILLS.boss_verme_colapso_fim_dos_tempos;
          } else if (bossType === 'arquiteto_da_falha') {
            bossSkill = SKILLS.boss_arquiteto_colapso_sistema;
          } else {
            bossSkill = SKILLS.boss_malakor_colapso_temporal;
          }

          const livingPlayers = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);

          if (bossType === 'astaroth') {
            // Fase 10: 200% de dano mágico em todos os inimigos no mapa
            addFloatingNumber(freshMonster.x, freshMonster.y, '💥 CATACLISMO DO ABISMO (200%)!', 'status', '#9333EA');
            soundManager.playMagicSpell();

            for (const target of livingPlayers) {
              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshMonster.id, target.id, 'magical', 0, bossSkill);
              }
              const res = rollActualDamage(freshMonster, target, bossSkill);
              let actualDmg = res.finalDamage;
              let currentEffects = [...(target.statusEffects || [])];

              for (let i = 0; i < currentEffects.length; i++) {
                if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                  const sh = currentEffects[i];
                  const dmgAbsorbed = Math.min(sh.value, actualDmg);
                  sh.value -= dmgAbsorbed;
                  actualDmg -= dmgAbsorbed;
                  addFloatingNumber(target.x, target.y, '-' + dmgAbsorbed + ' (Escudo)', 'shield', '#38BDF8');
                  if (actualDmg === 0) break;
                }
              }
              currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

              const newHp = Math.max(0, target.currentHp - actualDmg);
              if (actualDmg > 0) {
                addFloatingNumber(target.x, target.y, '-' + actualDmg, 'magical', '#B58AFF');
              }
              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(target.id);
                }
              }
              currentUnits = currentUnits.map((u) =>
                u.id === target.id ? { ...u, currentHp: newHp, isDead: newHp === 0, statusEffects: currentEffects } : u
              );
            }

            // Espalha poças de corrupção ao redor de Astaroth (área 3x3 ao seu redor, 3 turnos)
            const puddleTiles: { x: number; y: number }[] = [];
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const px = freshMonster.x + dx;
                const py = freshMonster.y + dy;
                if (px >= 0 && px < grid[0].length && py >= 0 && py < grid.length && grid[py][px].isWalkable) {
                  puddleTiles.push({ x: px, y: py });
                }
              }
            }
            if (puddleTiles.length > 0) {
              setGrid((prevGrid) => {
                const nextGrid = prevGrid.map((row, rY) =>
                  row.map((cell, cX) => {
                    if (puddleTiles.some((pt) => pt.x === cX && pt.y === rY)) {
                      return { ...cell, corruptionTurns: 3 };
                    }
                    return cell;
                  })
                );
                gridRef.current = nextGrid;
                return nextGrid;
              });
            }

            // Puxa todos os heróis sobreviventes para casas adjacentes a Astaroth
            const survivingHeroes = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);
            if (survivingHeroes.length > 0) {
              const adjacentOffsets = [
                { dx: 0, dy: -1 },
                { dx: 1, dy: 0 },
                { dx: 0, dy: 1 },
                { dx: -1, dy: 0 },
                { dx: 1, dy: -1 },
                { dx: 1, dy: 1 },
                { dx: -1, dy: 1 },
                { dx: -1, dy: -1 },
              ];

              const assignedPositions: { id: string; x: number; y: number }[] = [];

              for (const hero of survivingHeroes) {
                const freeAdjacent = adjacentOffsets
                  .map((off) => ({ x: freshMonster.x + off.dx, y: freshMonster.y + off.dy }))
                  .filter(
                    (pt) =>
                      pt.x >= 0 &&
                      pt.x < grid[0].length &&
                      pt.y >= 0 &&
                      pt.y < grid.length &&
                      grid[pt.y][pt.x].isWalkable &&
                      !currentUnits.some((u) => !u.isDead && u.id !== hero.id && u.x === pt.x && u.y === pt.y) &&
                      !assignedPositions.some((ap) => ap.x === pt.x && ap.y === pt.y)
                  );

                if (freeAdjacent.length > 0) {
                  freeAdjacent.sort(
                    (a, b) =>
                      Math.hypot(a.x - hero.x, a.y - hero.y) -
                      Math.hypot(b.x - hero.x, b.y - hero.y)
                  );
                  const bestTile = freeAdjacent[0];
                  assignedPositions.push({ id: hero.id, x: bestTile.x, y: bestTile.y });

                  if (boardRef.current && (hero.x !== bestTile.x || hero.y !== bestTile.y)) {
                    await boardRef.current.playMoveAnimation(hero.id, hero.x, hero.y, bestTile.x, bestTile.y);
                  }

                  currentUnits = currentUnits.map((u) =>
                    u.id === hero.id ? { ...u, x: bestTile.x, y: bestTile.y } : u
                  );
                  addFloatingNumber(bestTile.x, bestTile.y, '🌀 Vórtice: Puxado ao Boss!', 'status', '#9333EA');
                }
              }
            }
          } else if (bossType === 'tita_forjador') {
            // Fase 20: Stunar todos os inimigos por 2 turnos e causar dano a um alvo único
            addFloatingNumber(freshMonster.x, freshMonster.y, '🔨 TERREMOTO DA FORJA TITÂNICA!', 'status', '#EA580C');
            soundManager.playPhysicalAttack();

            // 1. Stun em todos os inimigos por 2 turnos
            for (const target of livingPlayers) {
              const currentEffects = [
                ...(target.statusEffects || []).filter((e) => e.type !== 'stun'),
                { type: 'stun' as const, duration: 2, value: 1, appliedTurn: turnNumberRef.current },
              ];
              addFloatingNumber(target.x, target.y, 'Atordoado (2 turnos)!', 'status', '#FACC15');
              currentUnits = currentUnits.map((u) =>
                u.id === target.id ? { ...u, statusEffects: currentEffects } : u
              );
            }

            // 2. Dano a um alvo único (o jogador mais próximo do titã)
            const singleTarget = livingPlayers.slice().sort((a, b) =>
              (Math.abs(a.x - freshMonster.x) + Math.abs(a.y - freshMonster.y)) -
              (Math.abs(b.x - freshMonster.x) + Math.abs(b.y - freshMonster.y))
            )[0];

            if (singleTarget) {
              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshMonster.id, singleTarget.id, 'physical', 0, bossSkill);
              }
              const res = rollActualDamage(freshMonster, singleTarget, bossSkill);
              let actualDmg = res.finalDamage;
              const updatedTarget = currentUnits.find((u) => u.id === singleTarget.id) || singleTarget;
              let currentEffects = [...(updatedTarget.statusEffects || [])];

              const bossDodgeIdx = currentEffects.findIndex((e) => e.type === 'dodge_counter' && e.duration > 0);
              if (bossDodgeIdx >= 0) {
                currentEffects.splice(bossDodgeIdx, 1);
                actualDmg = 0;
                addFloatingNumber(updatedTarget.x, updatedTarget.y, '⚡ ESQUIVA DO VAZIO!', 'status', '#C77DFF');
                soundManager.playShield();
                const counterDmg = Math.max(1, Math.round(updatedTarget.atk * 1.5 - (freshMonster.def || 0) * 0.3));
                currentUnits = currentUnits.map((u) =>
                  u.id === freshMonster.id
                    ? { ...u, currentHp: Math.max(0, u.currentHp - counterDmg), isDead: Math.max(0, u.currentHp - counterDmg) === 0 }
                    : u
                );
                addFloatingNumber(freshMonster.x, freshMonster.y, `💥 Contra-Ataque! -${counterDmg}`, 'physical', '#9D4EDD');
                soundManager.playPhysicalAttack();
              }

              for (let i = 0; i < currentEffects.length; i++) {
                if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                  const sh = currentEffects[i];
                  const dmgAbsorbed = Math.min(sh.value, actualDmg);
                  sh.value -= dmgAbsorbed;
                  actualDmg -= dmgAbsorbed;
                  addFloatingNumber(updatedTarget.x, updatedTarget.y, '-' + dmgAbsorbed + ' (Escudo)', 'shield', '#38BDF8');
                  if (actualDmg === 0) break;
                }
              }
              currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

              const newHp = Math.max(0, updatedTarget.currentHp - actualDmg);
              if (actualDmg > 0) {
                addFloatingNumber(updatedTarget.x, updatedTarget.y, '-' + actualDmg, 'physical', '#FF5252');
              }
              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(updatedTarget.id);
                }
              }
              currentUnits = currentUnits.map((u) =>
                u.id === updatedTarget.id ? { ...u, currentHp: newHp, isDead: newHp === 0, statusEffects: currentEffects } : u
              );
            }
          } else if (bossType === 'valgar_sanguinario') {
            // Fase 35: Valgar - 192% de dano físico a todos, 150% de roubo de vida e sangramento (burn) por 2 turnos
            addFloatingNumber(freshMonster.x, freshMonster.y, '🩸 BANQUETE SANGUINÁRIO (192% + Dreno 150%)!', 'status', '#DC2626');
            soundManager.playPhysicalAttack();

            let totalValgarDmg = 0;
            for (const target of livingPlayers) {
              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshMonster.id, target.id, 'physical', 0, bossSkill);
              }
              const res = rollActualDamage(freshMonster, target, bossSkill);
              let actualDmg = res.finalDamage;
              let currentEffects = [...(target.statusEffects || [])];

              for (let i = 0; i < currentEffects.length; i++) {
                if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                  const sh = currentEffects[i];
                  const dmgAbsorbed = Math.min(sh.value, actualDmg);
                  sh.value -= dmgAbsorbed;
                  actualDmg -= dmgAbsorbed;
                  addFloatingNumber(target.x, target.y, '-' + dmgAbsorbed + ' (Escudo)', 'shield', '#38BDF8');
                  if (actualDmg === 0) break;
                }
              }
              currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

              const newHp = Math.max(0, target.currentHp - actualDmg);
              if (actualDmg > 0) {
                totalValgarDmg += actualDmg;
                addFloatingNumber(target.x, target.y, '-' + actualDmg, 'physical', '#FF5252');
              }

              // Sangramento / Queimadura por 2 turnos
              currentEffects = [
                ...currentEffects.filter((e) => e.type !== 'burn'),
                { type: 'burn' as const, duration: 2, value: 2, appliedTurn: turnNumberRef.current },
              ];
              addFloatingNumber(target.x, target.y, '🩸 Sangramento (2T)!', 'status', '#DC2626');

              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(target.id);
                }
              }
              currentUnits = currentUnits.map((u) =>
                u.id === target.id ? { ...u, currentHp: newHp, isDead: newHp === 0, statusEffects: currentEffects } : u
              );
            }

            // Cura de 150% do dano causado para Valgar
            if (totalValgarDmg > 0) {
              const healAmount = Math.round(totalValgarDmg * 1.5);
              const healedHp = Math.min(freshMonster.maxHp, freshMonster.currentHp + healAmount);
              const actualHealed = healedHp - freshMonster.currentHp;
              if (actualHealed > 0) {
                addFloatingNumber(freshMonster.x, freshMonster.y, '+' + actualHealed + ' (Banquete de Sangue 150%)', 'healing', '#10B981');
                soundManager.playHeal();
                currentUnits = currentUnits.map((u) =>
                  u.id === freshMonster.id ? { ...u, currentHp: healedHp } : u
                );
              }
            }
          } else if (bossType === 'leviata_vazio') {
            // Fase 40: Leviatã do Vazio - 50% HP Ultimate: Invoca um tornado de água no meio do tabuleiro que causa 200% de dano mágico a todos os inimigos.
            addFloatingNumber(freshMonster.x, freshMonster.y, '🌪️ TORNADO DE ÁGUA PRIMORDIAL (200%)!', 'status', '#0284C7');
            soundManager.playMagicSpell();

            for (const target of livingPlayers) {
              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshMonster.id, target.id, 'magical', 0, bossSkill);
              }
              const res = rollActualDamage(freshMonster, target, bossSkill);
              let actualDmg = res.finalDamage;
              let currentEffects = [...(target.statusEffects || [])];

              for (let i = 0; i < currentEffects.length; i++) {
                if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                  const sh = currentEffects[i];
                  const dmgAbsorbed = Math.min(sh.value, actualDmg);
                  sh.value -= dmgAbsorbed;
                  actualDmg -= dmgAbsorbed;
                  addFloatingNumber(target.x, target.y, '-' + dmgAbsorbed + ' (Escudo)', 'shield', '#38BDF8');
                  if (actualDmg === 0) break;
                }
              }
              currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

              const newHp = Math.max(0, target.currentHp - actualDmg);
              if (actualDmg > 0) {
                addFloatingNumber(target.x, target.y, '-' + actualDmg, 'magical', '#0284C7');
              }

              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(target.id);
                }
              }
              currentUnits = currentUnits.map((u) =>
                u.id === target.id ? { ...u, currentHp: newHp, isDead: newHp === 0, statusEffects: currentEffects } : u
              );
            }

            // Ativação do Tornado de Água no meio do tabuleiro
            const centerX = Math.floor(grid[0].length / 2);
            const centerY = Math.floor(grid.length / 2);
            const tornadoPt = { x: centerX, y: centerY };
            setWaterTornadoActive(true);
            setWaterTornadoCenter(tornadoPt);
            setGrid((prevGrid) => {
              const nextGrid = prevGrid.map((row, rY) =>
                row.map((cell, cX) =>
                  cX === centerX && rY === centerY
                    ? { ...cell, isWaterTornadoCenter: true }
                    : { ...cell, isWaterTornadoCenter: false }
                )
              );
              gridRef.current = nextGrid;
              return nextGrid;
            });
            addFloatingNumber(centerX, centerY, '🌪️ VÓRTICE PRIMORDIAL ATIVO!', 'status', '#0284C7');
          } else if (bossType === 'verme_cosmico_tempo') {
            // Fase Secreta 110: Verme Cósmico Devorador do Tempo (<50% HP Ultimate)
            // 210% de dano mágico em todos os heróis, -25% Defesa por 2 turnos e acelera os ponteiros do relógio cósmico!
            addFloatingNumber(freshMonster.x, freshMonster.y, '⏳ COLAPSO DO FIM DOS TEMPOS (210%)!', 'status', '#F59E0B');
            soundManager.playMagicSpell();

            for (const target of livingPlayers) {
              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshMonster.id, target.id, 'magical', 0, bossSkill);
              }
              const res = rollActualDamage(freshMonster, target, bossSkill);
              let actualDmg = res.finalDamage;
              let currentEffects = [...(target.statusEffects || [])];

              for (let i = 0; i < currentEffects.length; i++) {
                if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                  const sh = currentEffects[i];
                  const dmgAbsorbed = Math.min(sh.value, actualDmg);
                  sh.value -= dmgAbsorbed;
                  actualDmg -= dmgAbsorbed;
                  addFloatingNumber(target.x, target.y, '-' + dmgAbsorbed + ' (Escudo)', 'shield', '#38BDF8');
                  if (actualDmg === 0) break;
                }
              }
              currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

              // Aplica debuff de defesa (-25% por 2 turnos)
              currentEffects = [
                ...currentEffects.filter((e) => e.type !== 'debuff_def'),
                { type: 'debuff_def' as const, duration: 2, value: 25, appliedTurn: turnNumberRef.current },
              ];

              const newHp = Math.max(0, target.currentHp - actualDmg);
              if (actualDmg > 0) {
                addFloatingNumber(target.x, target.y, '-' + actualDmg, 'magical', '#F59E0B');
              }
              addFloatingNumber(target.x, target.y, '🛡️ Defesa -25%!', 'status', '#EF4444');

              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(target.id);
                }
              }
              currentUnits = currentUnits.map((u) =>
                u.id === target.id ? { ...u, currentHp: newHp, isDead: newHp === 0, statusEffects: currentEffects } : u
              );
            }

            // Acelera bruscamente os ponteiros do relógio cósmico de Cronos para o próximo padrão!
            setGrid((prevGrid) => {
              const nextTurnPattern = turnNumberRef.current + 1;
              const nextGrid = prevGrid.map((row, ry) =>
                row.map((cell, rx) => ({
                  ...cell,
                  isClockHandZone: isTileInClockHands(rx, ry, nextTurnPattern, row.length, prevGrid.length),
                }))
              );
              gridRef.current = nextGrid;
              return nextGrid;
            });
            addFloatingNumber(freshMonster.x, freshMonster.y, '⚡ Ponteiros do Relógio Entram em Sobrecarga!', 'status', '#FCD34D');
          } else if (bossType === 'arquiteto_da_falha') {
            // Fase Secreta 210: Núcleo Null-0, Arquiteto da Falha — Kernel Panic (BSOD) (<50% HP Ultimate)
            addFloatingNumber(freshMonster.x, freshMonster.y, '💀 KERNEL PANIC (BSOD 0xFF)!', 'status', '#38BDF8');
            soundManager.playMagicSpell();
            setIsGlitchVisualActive(true);
            if (glitchVisualTimerRef.current) clearTimeout(glitchVisualTimerRef.current);
            glitchVisualTimerRef.current = setTimeout(() => setIsGlitchVisualActive(false), 3200);
            setIsBsodBannerActive(true);
            if (bsodBannerTimerRef.current) clearTimeout(bsodBannerTimerRef.current);
            bsodBannerTimerRef.current = setTimeout(() => setIsBsodBannerActive(false), 3600);

            // 1. Desliga ~75% do tabuleiro em Zona Nula (2 turnos), preservando 3 ilhas 2x2 de Modo de Segurança (Safe Mode)
            kernelPanicTickCountRef.current = 0;
            const safeModeCoordSet = new Set<string>([
              // Ilha Oeste (2x2)
              '1,4', '2,4', '1,5', '2,5',
              // Ilha Leste (2x2)
              '7,4', '8,4', '7,5', '8,5',
              // Ilha Norte-Centro (2x2)
              '4,2', '5,2', '4,3', '5,3',
            ]);

            setGrid((prevGrid) => {
              const nextGrid = prevGrid.map((row, rY) =>
                row.map((cell, cX) => {
                  if (!cell.isWalkable || cell.obstacle !== 'none') {
                    return cell;
                  }
                  const key = `${cX},${rY}`;
                  if (safeModeCoordSet.has(key)) {
                    return { ...cell, kernelSafeModeTurns: 2, kernelNullTurns: undefined };
                  }
                  return { ...cell, kernelNullTurns: 2, kernelSafeModeTurns: undefined };
                })
              );
              gridRef.current = nextGrid;
              return nextGrid;
            });
            addFloatingNumber(
              freshMonster.x,
              freshMonster.y,
              '🔵 BSOD Ativo (2T): Corra p/ Modo de Segurança ou destrua o Terminal!',
              'status',
              '#38BDF8'
            );

            // 2. Invoca o Terminal de Reinicialização (350 HP) em uma casa livre da Zona Nula distante dos heróis
            const activeGridForTerminal = gridRef.current;
            const gH = activeGridForTerminal.length;
            const gW = activeGridForTerminal[0]?.length || 0;
            const avgHeroX = livingPlayers.length > 0
              ? livingPlayers.reduce((sum, h) => sum + h.x, 0) / livingPlayers.length
              : gW / 2;
            const avgHeroY = livingPlayers.length > 0
              ? livingPlayers.reduce((sum, h) => sum + h.y, 0) / livingPlayers.length
              : gH - 1;

            const terminalCandidates: { x: number; y: number; score: number }[] = [];
            for (let gy = 0; gy < gH; gy++) {
              for (let gx = 0; gx < gW; gx++) {
                const tile = activeGridForTerminal[gy]?.[gx];
                if (!tile || !tile.isWalkable || tile.obstacle !== 'none') continue;
                if (safeModeCoordSet.has(`${gx},${gy}`)) continue;
                if (currentUnits.some((u) => !u.isDead && u.x === gx && u.y === gy)) continue;
                const distFromCentroid = Math.abs(gx - avgHeroX) + Math.abs(gy - avgHeroY);
                const bossDist = Math.abs(gx - freshMonster.x) + Math.abs(gy - freshMonster.y);
                const upperBonus = gy <= 2 ? 3 : 0;
                const edgePenalty = gx === 0 || gx === gW - 1 ? 0.5 : 0;
                const bossSpacingBonus = bossDist >= 2 ? 1.5 : 0;
                terminalCandidates.push({
                  x: gx,
                  y: gy,
                  score: distFromCentroid + upperBonus + bossSpacingBonus - edgePenalty,
                });
              }
            }
            terminalCandidates.sort((a, b) => b.score - a.score);
            const chosenTerminalSpot = terminalCandidates[0];
            if (chosenTerminalSpot) {
              const terminalUnit = createMonsterUnit(
                'terminal_reinicializacao',
                `enemy_reboot_terminal_${Date.now()}`,
                chosenTerminalSpot.x,
                chosenTerminalSpot.y,
                0
              );
              currentUnits = [...currentUnits, terminalUnit];
              addFloatingNumber(
                chosenTerminalSpot.x,
                chosenTerminalSpot.y,
                '🖥️ Terminal de Reinicialização (350 HP) — Destrua!',
                'status',
                '#22D3EE'
              );
            }

            // 3. Pulso de sobrecarga do BSOD (135% de dano mágico em todos os heróis vivos)
            for (const target of livingPlayers) {
              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshMonster.id, target.id, 'magical', 0, bossSkill);
              }
              const res = rollActualDamage(freshMonster, target, bossSkill);
              let actualDmg = res.finalDamage;
              let currentEffects = [...(target.statusEffects || [])];

              for (let i = 0; i < currentEffects.length; i++) {
                if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                  const sh = currentEffects[i];
                  const dmgAbsorbed = Math.min(sh.value, actualDmg);
                  sh.value -= dmgAbsorbed;
                  actualDmg -= dmgAbsorbed;
                  addFloatingNumber(target.x, target.y, '-' + dmgAbsorbed + ' (Escudo)', 'shield', '#38BDF8');
                  if (actualDmg === 0) break;
                }
              }
              currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

              let newHp = Math.max(0, target.currentHp - actualDmg);
              let usedPhoenixNow = false;
              if (newHp === 0 && (target.lineagePhoenixRevive || target.lineagePhoenixRevive1Hp) && !target.hasUsedPhoenixRevive) {
                newHp = 1;
                usedPhoenixNow = true;
                soundManager.playHeal();
                addFloatingNumber(target.x, target.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
              }
              if (actualDmg > 0) addFloatingNumber(target.x, target.y, '-' + actualDmg, 'magical', '#38BDF8');

              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) await boardRef.current.playDeathAnimation(target.id);
              }
              currentUnits = currentUnits.map((u) =>
                u.id === target.id
                  ? {
                    ...u,
                    currentHp: newHp,
                    isDead: newHp === 0,
                    statusEffects: newHp === 0 ? [] : currentEffects,
                    hasUsedPhoenixRevive: usedPhoenixNow ? true : u.hasUsedPhoenixRevive,
                  }
                  : u
              );
            }

            // 4. Escudo Kernel (450 pts, 2T) + Overclock permanente (+15% Dano)
            currentUnits = currentUnits.map((u) =>
              u.id === freshMonster.id
                ? {
                  ...u,
                  statusEffects: [
                    ...(u.statusEffects || []).filter((e) => e.type !== 'shield' && e.type !== 'buff_atk'),
                    { type: 'shield' as const, duration: 2, value: 450, appliedTurn: turnNumberRef.current },
                    { type: 'buff_atk' as const, duration: 99, value: 15, appliedTurn: turnNumberRef.current },
                  ],
                }
                : u
            );
            soundManager.playShield();
            addFloatingNumber(freshMonster.x, freshMonster.y, '🛡️ +450 Escudo Kernel & +15% Overclock!', 'shield', '#06B6D4');
          } else {
            // Fase 50: Malakor (cronos_abissal) — Suprema 50% HP: Colapso das Eras (210% MAG global ignorando escudos + Lentidão 1T)
            addFloatingNumber(freshMonster.x, freshMonster.y, '🌌 COLAPSO DAS ERAS (210% Direto + Lentidão)!', 'status', '#A855F7');
            soundManager.playVictory();
            soundManager.playMagicSpell();

            for (const target of livingPlayers) {
              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshMonster.id, target.id, 'magical', 0, bossSkill);
              }
              const res = rollActualDamage(freshMonster, target, bossSkill);
              const actualDmg = res.finalDamage;
              addFloatingNumber(target.x, target.y, 'Perfurou Escudos!', 'status', '#A855F7');

              let newHp = Math.max(0, target.currentHp - actualDmg);
              let usedPhoenix = false;
              if (newHp === 0 && (target.lineagePhoenixRevive || target.lineagePhoenixRevive1Hp) && !target.hasUsedPhoenixRevive) {
                newHp = 1;
                usedPhoenix = true;
                addFloatingNumber(target.x, target.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
              }
              if (actualDmg > 0) {
                addFloatingNumber(target.x, target.y, '-' + actualDmg, 'magical', '#F43F5E');
              }
              let nextEffs = [...(target.statusEffects || [])];
              if (newHp > 0 && !target.lineageCrowdControlImmunity && !nextEffs.some((e) => e.type === 'immune' && e.duration > 0)) {
                nextEffs = [
                  ...nextEffs.filter((e) => e.type !== 'slow'),
                  { type: 'slow' as const, duration: 1, value: 1, appliedTurn: turnNumberRef.current },
                ];
                addFloatingNumber(target.x, target.y, '❄️ Lentidão (1T)!', 'status', '#60A5FA');
              }
              if (newHp === 0) {
                soundManager.playDeath();
                if (boardRef.current) {
                  await boardRef.current.playDeathAnimation(target.id);
                }
              }
              currentUnits = currentUnits.map((u) =>
                u.id === target.id
                  ? { ...u, currentHp: newHp, isDead: newHp === 0, statusEffects: newHp === 0 ? [] : nextEffs, hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive }
                  : u
              );
            }
          }

          // Marca que o boss utilizou sua habilidade única de 50% HP (ativa 1 única vez por combate)
          currentUnits = currentUnits.map((u) =>
            u.id === freshMonster.id
              ? {
                ...u,
                hasUsedHalfHpSkill: true,
                skills: u.skills.map((s) =>
                  s.id === bossSkill.id ? { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current } : s
                ),
              }
              : u
          );
          setUnits([...currentUnits]);

          const playerLivingAfter = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isSummoned);
          if (playerLivingAfter.length === 0) {
            handleDefeat();
            return;
          }

          await new Promise((r) => setTimeout(r, 400 * delayMult));
          break;
        }

        // Pre-movement Boss Skills (e.g. Arauto dos Espectros - Manto Espectral: ativa antes de mover)
        const preMoveInvisSkill = freshMonster.skills.find(
          (s) => s.id === 'arauto_manto_espectral' && s.currentCooldown === 0
        );
        const isAlreadyInvis = freshMonster.statusEffects?.some(
          (e) => e.type === 'invisible' && e.duration > 0
        );
        if (preMoveInvisSkill && !isAlreadyInvis) {
          soundManager.playMagicSpell();
          addFloatingNumber(freshMonster.x, freshMonster.y, 'Manto Espectral (Invisível +30% Dano)!', 'status', '#C77DFF');
          const updatedSkills = freshMonster.skills.map((s) =>
            s.id === preMoveInvisSkill.id
              ? { ...s, currentCooldown: preMoveInvisSkill.cooldownMax, lastUsedTurn: turnNumberRef.current }
              : s
          );
          const updatedEffects = [
            ...(freshMonster.statusEffects || []).filter((e) => e.type !== 'invisible'),
            { type: 'invisible' as const, duration: 99, value: 30, appliedTurn: turnNumberRef.current },
          ];
          freshMonster = {
            ...freshMonster,
            skills: updatedSkills,
            statusEffects: updatedEffects,
          };
          currentUnits = currentUnits.map((u) => (u.id === freshMonster.id ? freshMonster : u));
          setUnits([...currentUnits]);
          await new Promise((r) => setTimeout(r, 400 * delayMult));
        }

        const choice = decideMonsterAction(freshMonster, grid, currentUnits);
        if (!choice) {
          break;
        }
        if (choice.moveTo && (choice.moveTo.x !== freshMonster.x || choice.moveTo.y !== freshMonster.y)) {
          const fromX = freshMonster.x;
          const fromY = freshMonster.y;
          const toX = choice.moveTo.x;
          const toY = choice.moveTo.y;

          if (boardRef.current) {
            await boardRef.current.playMoveAnimation(freshMonster.id, fromX, fromY, toX, toY);
          }

          let updatedHp = freshMonster.currentHp;
          let monsterDiedFromShock = false;

          const elecEffect = freshMonster.statusEffects?.find((e) => e.type === 'electrified' && e.duration > 0);
          if (elecEffect) {
            const path = getPathTo({ x: fromX, y: fromY }, { x: toX, y: toY }, grid, currentUnits, freshMonster.faction);
            const steps = path.length > 0 ? path.length : Math.max(1, Math.abs(toX - fromX) + Math.abs(toY - fromY));
            const dmgPerTile = Math.max(1, Math.round(freshMonster.maxHp * ((elecEffect.value || 1) / 100)));
            const totalDmg = dmgPerTile * steps;
            updatedHp = Math.max(0, freshMonster.currentHp - totalDmg);
            monsterDiedFromShock = updatedHp === 0;

            soundManager.playMagicSpell();
            addFloatingNumber(toX, toY, `-${totalDmg} Choque (${steps}x)`, 'status', '#FACC15');

            if (monsterDiedFromShock) {
              soundManager.playDeath();
              if (boardRef.current) {
                await boardRef.current.playDeathAnimation(freshMonster.id);
              }
            }
          }

          currentUnits = currentUnits.map((u) =>
            u.id === freshMonster.id ? { ...u, x: toX, y: toY, currentHp: updatedHp, isDead: monsterDiedFromShock } : u
          );
          setUnits([...currentUnits]);
          soundManager.playStep();

          if (monsterDiedFromShock) {
            const shockSplit = await checkAndTriggerChimeraSplit(currentUnits);
            if (shockSplit.didSplit) {
              currentUnits = shockSplit.updatedUnits;
            }
            await new Promise((r) => setTimeout(r, 300 * delayMult));
            continue;
          }

          await new Promise((r) => setTimeout(r, 200 * delayMult));
        }

        if (choice.targetUnit) {
          const freshAttacker = currentUnits.find((u) => u.id === freshMonster.id);
          const freshTarget = currentUnits.find((u) => u.id === choice.targetUnit!.id);

          if (freshAttacker && freshTarget && !freshTarget.isDead) {
            const skill = choice.skillToUse;
            const isSupportAction =
              skill &&
              (skill.targetType === 'self' ||
                skill.targetType === 'ally' ||
                freshTarget.faction === 'enemy');

            const isMalakorUniqueSkill = Boolean(
              skill &&
                (skill.id === 'malakor_xadrez_caos' ||
                  skill.id === 'malakor_ressonancia_orbes' ||
                  skill.id === 'malakor_sentenca_juizo' ||
                  skill.id === 'malakor_supernova_fim' ||
                  skill.id === 'malakor_correntes_eclipse')
            );

            if (isMalakorUniqueSkill && skill) {
              soundManager.playMagicSpell();
              const propagateEclipseDamage = async (victimId: string, dmgDealt: number) => {
                if (dmgDealt <= 0) return;
                const victim = currentUnits.find((u) => u.id === victimId);
                if (!victim || !victim.malakorEclipseChainPartnerId || (victim.malakorEclipseChainTurns || 0) <= 0) return;
                const partner = currentUnits.find((u) => u.id === victim.malakorEclipseChainPartnerId && !u.isDead);
                if (!partner) return;
                const shared = Math.max(1, Math.round(dmgDealt * 0.35));
                let pHp = Math.max(0, partner.currentHp - shared);
                let pPhoenix = false;
                if (pHp === 0 && (partner.lineagePhoenixRevive || partner.lineagePhoenixRevive1Hp) && !partner.hasUsedPhoenixRevive) {
                  pHp = 1;
                  pPhoenix = true;
                  addFloatingNumber(partner.x, partner.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
                }
                addFloatingNumber(partner.x, partner.y, `⛓️ -${shared} (Corrente do Eclipse 35%)`, 'magical', '#C084FC');
                if (pHp === 0) {
                  soundManager.playDeath();
                  if (boardRef.current) await boardRef.current.playDeathAnimation(partner.id);
                }
                currentUnits = currentUnits.map((u) =>
                  u.id === partner.id
                    ? { ...u, currentHp: pHp, isDead: pHp === 0, statusEffects: pHp === 0 ? [] : u.statusEffects, hasUsedPhoenixRevive: pPhoenix ? true : u.hasUsedPhoenixRevive }
                    : u
                );
              };

              if (skill.id === 'malakor_xadrez_caos') {
                if (boardRef.current) {
                  await boardRef.current.playAttackAnimation(freshAttacker.id, freshAttacker.id, 'magical', 2, skill);
                }
                const parity = (turnNumberRef.current % 2) as 0 | 1;
                const activeG = gridRef.current || grid;
                const chaosKeys = computeChaosCheckerboardTiles(activeG, parity);
                setGrid((prevGrid) => {
                  const marked = prevGrid.map((row, ry) =>
                    row.map((cell, rx) =>
                      chaosKeys.has(`${rx},${ry}`) ? { ...cell, malakorChaosTileTurns: 1 } : { ...cell, malakorChaosTileTurns: undefined }
                    )
                  );
                  gridRef.current = marked;
                  return marked;
                });
                addFloatingNumber(freshAttacker.x, freshAttacker.y, '♟️ XADREZ DO CAOS! Pise fora das casas marcadas!', 'status', '#EF4444');
              } else if (skill.id === 'malakor_ressonancia_orbes') {
                const activeG = gridRef.current || grid;
                const aliveOrbs = currentUnits.filter((u) => isMalakorEraOrb(u) && !u.isDead);
                let beamTargets = aliveOrbs.map((o) => ({ x: o.x, y: o.y }));
                if (beamTargets.length === 0) {
                  // Fallback para os Altares (shrine) do mapa da Fase 50 quando não há Orbes vivos
                  const shrinePts: Point[] = [];
                  for (let ry = 0; ry < activeG.length; ry++) {
                    for (let rx = 0; rx < (activeG[ry]?.length || 0); rx++) {
                      if (activeG[ry][rx].obstacle === 'shrine') shrinePts.push({ x: rx, y: ry });
                    }
                  }
                  beamTargets = shrinePts;
                }
                const laserTiles = computeResonanceLaserTiles(activeG, { x: freshAttacker.x, y: freshAttacker.y }, beamTargets);
                const laserKeySet = new Set(laserTiles.map((pt) => `${pt.x},${pt.y}`));
                if (boardRef.current) {
                  const firstAnchor = beamTargets[0] || { x: freshAttacker.x, y: freshAttacker.y };
                  await boardRef.current.playAttackAnimation(freshAttacker.id, freshAttacker.id, 'magical', 2, skill, firstAnchor);
                }
                addFloatingNumber(
                  freshAttacker.x,
                  freshAttacker.y,
                  aliveOrbs.length > 0 ? `⚡ RESSONÂNCIA DOS ORBES (${aliveOrbs.length} Lasers)!` : '⚡ RESSONÂNCIA DOS ALTARES!',
                  'status',
                  '#F97316'
                );
                const laserVictims = currentUnits.filter(
                  (u) => u.faction === 'player' && !u.isDead && !u.isUntargetable && laserKeySet.has(`${u.x},${u.y}`)
                );
                if (laserVictims.length === 0) {
                  addFloatingNumber(freshAttacker.x, freshAttacker.y, '✨ Equipe desviou dos Lasers!', 'status', '#34D399');
                }
                for (const lv of laserVictims) {
                  const res = rollActualDamage(freshAttacker, lv, skill);
                  let dmg = res.finalDamage;
                  let lvEffs = [...(lv.statusEffects || [])];
                  for (let i = 0; i < lvEffs.length; i++) {
                    if (lvEffs[i].type === 'shield' && lvEffs[i].value > 0) {
                      const abs = Math.min(lvEffs[i].value, dmg);
                      lvEffs[i].value -= abs;
                      dmg -= abs;
                      addFloatingNumber(lv.x, lv.y, `-${abs} (Escudo)`, 'shield', '#38BDF8');
                      if (dmg === 0) break;
                    }
                  }
                  lvEffs = lvEffs.filter((e) => e.type !== 'shield' || e.value > 0);
                  if (!lvEffs.some((e) => e.type === 'immune' && e.duration > 0)) {
                    lvEffs = [...lvEffs.filter((e) => e.type !== 'debuff_def'), { type: 'debuff_def' as const, duration: 2, value: 20, appliedTurn: turnNumberRef.current }];
                    addFloatingNumber(lv.x, lv.y, 'Defesa -20% (Laser)!', 'status', '#EF4444');
                  }
                  let nextHp = Math.max(0, lv.currentHp - dmg);
                  let usedPhoenix = false;
                  if (nextHp === 0 && (lv.lineagePhoenixRevive || lv.lineagePhoenixRevive1Hp) && !lv.hasUsedPhoenixRevive) {
                    nextHp = 1;
                    usedPhoenix = true;
                    addFloatingNumber(lv.x, lv.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
                  }
                  if (dmg > 0) addFloatingNumber(lv.x, lv.y, `-${dmg} (Laser Orbe)`, 'magical', '#F97316');
                  if (nextHp === 0) {
                    soundManager.playDeath();
                    if (boardRef.current) await boardRef.current.playDeathAnimation(lv.id);
                  }
                  currentUnits = currentUnits.map((u) =>
                    u.id === lv.id ? { ...u, currentHp: nextHp, isDead: nextHp === 0, statusEffects: nextHp === 0 ? [] : lvEffs, hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive } : u
                  );
                  await propagateEclipseDamage(lv.id, dmg);
                }
              } else if (skill.id === 'malakor_sentenca_juizo') {
                const livingH = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);
                const sealTarget = livingH.find((u) => u.id === freshTarget.id) || livingH[0];
                if (sealTarget) {
                  if (boardRef.current) {
                    await boardRef.current.playAttackAnimation(freshAttacker.id, sealTarget.id, 'magical', 1, skill);
                  }
                  currentUnits = currentUnits.map((u) =>
                    u.id === sealTarget.id ? { ...u, malakorJudgmentSealTurns: 1 } : u
                  );
                  addFloatingNumber(sealTarget.x, sealTarget.y, '⚖️ SELO DO JUÍZO (1T)! Juntem-se em 3x3 ou sofrerá 100% HP!', 'status', '#FACC15');
                }
              } else if (skill.id === 'malakor_supernova_fim') {
                const activeG = gridRef.current || grid;
                const { safeKeys, dangerKeys } = computeSupernovaLineOfSight(activeG, { x: freshAttacker.x, y: freshAttacker.y });
                setGrid((prevGrid) => {
                  const marked = prevGrid.map((row, ry) =>
                    row.map((cell, rx) => {
                      const k = `${rx},${ry}`;
                      if (safeKeys.has(k)) return { ...cell, malakorSupernovaSafeTurns: 1, malakorSupernovaDangerTurns: undefined };
                      if (dangerKeys.has(k)) return { ...cell, malakorSupernovaDangerTurns: 1, malakorSupernovaSafeTurns: undefined };
                      return { ...cell, malakorSupernovaDangerTurns: undefined, malakorSupernovaSafeTurns: undefined };
                    })
                  );
                  gridRef.current = marked;
                  return marked;
                });
                currentUnits = currentUnits.map((u) =>
                  u.id === freshAttacker.id ? { ...u, malakorSupernovaCharging: true } : u
                );
                addFloatingNumber(freshAttacker.x, freshAttacker.y, '☀️ SUPERNOVA CARREGANDO! Esconda-se atrás dos Pilares!', 'status', '#F97316');
              } else if (skill.id === 'malakor_correntes_eclipse') {
                const livingH = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);
                const heroA = livingH.find((u) => u.id === freshTarget.id) || livingH[0];
                const others = livingH.filter((u) => u.id !== heroA?.id);
                const heroB = others.length > 0 ? others[Math.floor(Math.random() * others.length)] : undefined;
                const targets = heroB ? [heroA, heroB] : heroA ? [heroA] : [];
                if (boardRef.current && heroA) {
                  await boardRef.current.playAttackAnimation(freshAttacker.id, heroA.id, 'magical', 0, skill);
                }
                addFloatingNumber(freshAttacker.x, freshAttacker.y, '⛓️ CORRENTES DO ECLIPSE (Inquebrável 2T)!', 'status', '#C084FC');
                for (const chTarget of targets) {
                  const res = rollActualDamage(freshAttacker, chTarget, skill);
                  let dmg = res.finalDamage;
                  let chEffs = [...(chTarget.statusEffects || [])];
                  for (let i = 0; i < chEffs.length; i++) {
                    if (chEffs[i].type === 'shield' && chEffs[i].value > 0) {
                      const abs = Math.min(chEffs[i].value, dmg);
                      chEffs[i].value -= abs;
                      dmg -= abs;
                      addFloatingNumber(chTarget.x, chTarget.y, `-${abs} (Escudo)`, 'shield', '#38BDF8');
                      if (dmg === 0) break;
                    }
                  }
                  chEffs = chEffs.filter((e) => e.type !== 'shield' || e.value > 0);
                  let nextHp = Math.max(0, chTarget.currentHp - dmg);
                  let usedPhoenix = false;
                  if (nextHp === 0 && (chTarget.lineagePhoenixRevive || chTarget.lineagePhoenixRevive1Hp) && !chTarget.hasUsedPhoenixRevive) {
                    nextHp = 1;
                    usedPhoenix = true;
                    addFloatingNumber(chTarget.x, chTarget.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
                  }
                  if (dmg > 0) addFloatingNumber(chTarget.x, chTarget.y, `-${dmg} (Corrente)`, 'magical', '#C084FC');
                  if (nextHp === 0) {
                    soundManager.playDeath();
                    if (boardRef.current) await boardRef.current.playDeathAnimation(chTarget.id);
                  }
                  const partnerId = heroA && heroB ? (chTarget.id === heroA.id ? heroB.id : heroA.id) : undefined;
                  currentUnits = currentUnits.map((u) =>
                    u.id === chTarget.id
                      ? {
                          ...u,
                          currentHp: nextHp,
                          isDead: nextHp === 0,
                          statusEffects: nextHp === 0 ? [] : chEffs,
                          hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive,
                          malakorEclipseChainPartnerId: nextHp > 0 && partnerId ? partnerId : undefined,
                          malakorEclipseChainTurns: nextHp > 0 && partnerId ? 2 : 0,
                        }
                      : u
                  );
                }
                if (heroA && heroB) {
                  addFloatingNumber(heroA.x, heroA.y, '⛓️ Vinculado (35% Dano • 2T)!', 'status', '#C084FC');
                  addFloatingNumber(heroB.x, heroB.y, '⛓️ Vinculado (35% Dano • 2T)!', 'status', '#C084FC');
                }
              }
            } else if (isSupportAction) {
              // --- MONSTER SUPPORT ACTION (HEAL / SHIELD / BUFF ON SELF OR ALLY) ---
              if (skill.damageType === 'healing' && skill.power > 0) {
                soundManager.playHeal();
              } else {
                soundManager.playMagicSpell();
              }

              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(
                  freshAttacker.id,
                  freshTarget.id,
                  'healing',
                  0,
                  skill
                );
              }

              let currentEffects = [...(freshTarget.statusEffects || [])];
              let newHp = freshTarget.currentHp;
              const hadExcessHeal = currentEffects.some((e) => e.type === 'excess_heal' && e.duration > 0);
              const hadExcessShield = currentEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
              let isHealed = false;
              let isShielded = false;

              if (skill.damageType === 'healing' && skill.power > 0) {
                isHealed = true;
                let healAmount = Math.max(1, Math.round(freshAttacker.mag * skill.power));
                const isCurandeiro =
                  (freshAttacker.className || '').toLowerCase().includes('curandeiro') ||
                  (freshAttacker.avatarKey || '').toLowerCase().includes('cleric');
                if (isCurandeiro) {
                  const lostHp = Math.max(0, freshTarget.maxHp - freshTarget.currentHp);
                  healAmount += Math.round(lostHp * 0.10);
                }
                if (hadExcessHeal) {
                  healAmount = Math.max(1, Math.round(healAmount * 0.5));
                  addFloatingNumber(freshTarget.x, freshTarget.y, 'Cura excessiva (-50%)!', 'status', '#FACC15');
                } else {
                  addFloatingNumber(freshTarget.x, freshTarget.y, 'Cura excessiva aplicada!', 'status', '#F59E0B');
                }
                newHp = Math.min(freshTarget.maxHp, freshTarget.currentHp + healAmount);
                addFloatingNumber(freshTarget.x, freshTarget.y, `+${healAmount}`, 'healing', '#56E59A');
              }

              const applyMonsterSupportEffect = (effToProcess?: StatusEffect) => {
                if (!effToProcess) return;
                const eff = { ...effToProcess, appliedTurn: turnNumberRef.current };
                if (eff.type === 'shield') {
                  isShielded = true;
                  if (hadExcessShield) {
                    eff.value = Math.max(1, Math.round(eff.value * 0.5));
                    addFloatingNumber(freshTarget.x, freshTarget.y, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
                  } else {
                    addFloatingNumber(freshTarget.x, freshTarget.y, 'Escudo excessivo aplicado!', 'status', '#F59E0B');
                  }
                  if (effToProcess.reflectRatio) {
                    eff.reflectRatio = effToProcess.reflectRatio;
                    addFloatingNumber(freshTarget.x, freshTarget.y, `+${eff.value} Escudo Espinhoso (${Math.round(eff.reflectRatio * 100)}% Reflexão)`, 'shield', '#F97316');
                  } else {
                    addFloatingNumber(freshTarget.x, freshTarget.y, `+${eff.value} Escudo`, 'shield', '#38BDF8');
                  }
                } else if (eff.type === 'buff_atk') {
                  addFloatingNumber(freshTarget.x, freshTarget.y, `+${eff.value}% Dano`, 'status', '#F97316');
                } else if (eff.type === 'immune') {
                  addFloatingNumber(freshTarget.x, freshTarget.y, `🛡️ Imunidade a Efeitos (${eff.duration}T)!`, 'status', '#A855F7');
                  currentEffects = currentEffects.filter((e) =>
                    !['burn', 'poison', 'stun', 'slow', 'debuff_def', 'debuff_atk', 'taunt', 'electrified', 'freezing', 'gale'].includes(e.type)
                  );
                }
                currentEffects = [...currentEffects.filter((e) => e.type !== eff.type), eff];
              };

              if (skill.statusEffect) {
                applyMonsterSupportEffect(skill.statusEffect);
              }
              if (skill.secondaryStatusEffect) {
                applyMonsterSupportEffect(skill.secondaryStatusEffect);
              }
              if (skill.casterStatusEffect) {
                applyMonsterSupportEffect(skill.casterStatusEffect);
              }
              if (skill.secondaryCasterStatusEffect) {
                applyMonsterSupportEffect(skill.secondaryCasterStatusEffect);
              }
              if (skill.cleansesDebuffs) {
                const prevCount = currentEffects.length;
                currentEffects = currentEffects.filter(
                  (e) => !['burn', 'poison', 'stun', 'slow', 'debuff_def', 'debuff_atk', 'taunt', 'electrified', 'freezing', 'gale'].includes(e.type)
                );
                if (currentEffects.length < prevCount) {
                  addFloatingNumber(freshTarget.x, freshTarget.y, '⏳ Causalidade Rebobinada (Purificado)!', 'status', '#10B981');
                  soundManager.playHeal();
                }
              }

              if (skill.debuffsAllPlayersAtk) {
                const debuffVal = skill.debuffsAllPlayersAtk;
                const debuffDur = skill.debuffDuration || 2;
                currentUnits = currentUnits.map((u) => {
                  if (u.faction === 'player' && !u.isDead && !u.isUntargetable) {
                    const uEffects = [
                      ...(u.statusEffects || []).filter((e) => e.type !== 'debuff_atk'),
                      { type: 'debuff_atk' as const, duration: debuffDur, value: debuffVal, appliedTurn: turnNumberRef.current },
                    ];
                    addFloatingNumber(u.x, u.y, `🔨 Dano -${debuffVal}% (2 turnos)!`, 'status', '#EF4444');
                    return { ...u, statusEffects: uEffects };
                  }
                  return u;
                });
                soundManager.playPhysicalAttack();
              }

              if (isHealed) {
                currentEffects = [
                  ...currentEffects.filter((e) => e.type !== 'excess_heal'),
                  { type: 'excess_heal', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
                ];
              }

              if (isShielded) {
                currentEffects = [
                  ...currentEffects.filter((e) => e.type !== 'excess_shield'),
                  { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
                ];
              }

              currentUnits = currentUnits.map((u) =>
                u.id === freshTarget.id
                  ? {
                    ...u,
                    currentHp: newHp,
                    statusEffects: currentEffects,
                    ...(skill.id === 'null0_firewall_rollback' ? { rollbackArmed: true } : {}),
                  }
                  : u
              );

              if (skill.id === 'null0_firewall_rollback') {
                soundManager.playShield();
                addFloatingNumber(freshTarget.x, freshTarget.y, '🛡️ Firewall Armado — Quebre o Escudo antes do Ctrl+Z!', 'status', '#06B6D4');
              }

              // Núcleo Null-0: Vazamento de Memória — invoca até 2 Dead Pixels perto dos heróis (limite 3 vivos)
              if (skill.id === 'null0_vazamento_dead_pixels') {
                const aliveDeadPixels = currentUnits.filter((u) => !u.isDead && u.monsterTypeId === 'dead_pixel').length;
                const maxToSpawn = Math.min(2, Math.max(0, 3 - aliveDeadPixels));
                if (maxToSpawn > 0) {
                  const livingHeroList = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);
                  const activeGrid = gridRef.current;
                  const gH = activeGrid.length;
                  const gW = activeGrid[0]?.length || 0;
                  const candidateSpots: { x: number; y: number; dist: number }[] = [];

                  for (let gy = 0; gy < gH; gy++) {
                    for (let gx = 0; gx < gW; gx++) {
                      const tile = activeGrid[gy]?.[gx];
                      if (!tile || !tile.isWalkable) continue;
                      if (currentUnits.some((u) => !u.isDead && u.x === gx && u.y === gy)) continue;
                      const minHeroDist = livingHeroList.reduce(
                        (best, h) => Math.min(best, Math.max(Math.abs(h.x - gx), Math.abs(h.y - gy))),
                        99
                      );
                      candidateSpots.push({ x: gx, y: gy, dist: minHeroDist + (tile.borderFire ? 3 : 0) });
                    }
                  }

                  candidateSpots.sort((a, b) => a.dist - b.dist);
                  const spawnedPixels: Unit[] = [];
                  for (const spot of candidateSpots) {
                    if (spawnedPixels.length >= maxToSpawn) break;
                    if (spawnedPixels.some((sp) => sp.x === spot.x && sp.y === spot.y)) continue;
                    const dpUnit = createMonsterUnit(
                      'dead_pixel',
                      `enemy_dead_pixel_${Date.now()}_${spawnedPixels.length}`,
                      spot.x,
                      spot.y,
                      0
                    );
                    dpUnit.deadPixelSpawnTurn = turnNumberRef.current;
                    spawnedPixels.push(dpUnit);
                    addFloatingNumber(spot.x, spot.y, '👾 Dead Pixel! Destrua em 1T!', 'status', '#EC4899');
                  }

                  if (spawnedPixels.length > 0) {
                    currentUnits = [...currentUnits, ...spawnedPixels];
                    soundManager.playMagicSpell();
                    addFloatingNumber(
                      freshAttacker.x,
                      freshAttacker.y,
                      `👾 Vazamento de Memória (+${spawnedPixels.length} Dead Pixels)!`,
                      'status',
                      '#EC4899'
                    );
                  }
                }
              }
            } else if (
              skill?.id === 'null0_desync_espacial' &&
              currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable).length >= 2
            ) {
              // --- NÚCLEO NULL-0: DESYNC ESPACIAL (Troca 2 heróis de lugar + 140% MAG + Choque de Distância + Eletrificado) ---
              const livingDesyncHeroes = currentUnits.filter(
                (u) => u.faction === 'player' && !u.isDead && !u.isUntargetable
              );
              const heroA = livingDesyncHeroes.find((u) => u.id === freshTarget.id) || livingDesyncHeroes[0];
              const otherHeroes = livingDesyncHeroes.filter((u) => u.id !== heroA.id);
              const heroB = otherHeroes[Math.floor(Math.random() * otherHeroes.length)];

              soundManager.playMagicSpell();
              setIsGlitchVisualActive(true);
              if (glitchVisualTimerRef.current) clearTimeout(glitchVisualTimerRef.current);
              glitchVisualTimerRef.current = setTimeout(() => setIsGlitchVisualActive(false), 1400);

              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshAttacker.id, heroA.id, 'magical', 0, skill);
                await Promise.all([
                  boardRef.current.playMoveAnimation(heroA.id, heroA.x, heroA.y, heroB.x, heroB.y),
                  boardRef.current.playMoveAnimation(heroB.id, heroB.x, heroB.y, heroA.x, heroA.y),
                ]);
              }

              const swapDist = Math.min(5, Math.abs(heroA.x - heroB.x) + Math.abs(heroA.y - heroB.y));
              const swappedPairs = [
                { hero: heroA, newX: heroB.x, newY: heroB.y },
                { hero: heroB, newX: heroA.x, newY: heroA.y },
              ];

              addFloatingNumber(freshAttacker.x, freshAttacker.y, '🔀 DESYNC ESPACIAL!', 'status', '#06B6D4');

              for (const { hero, newX, newY } of swappedPairs) {
                const baseRes = rollActualDamage(freshAttacker, hero, skill);
                const distShock = swapDist > 0 ? Math.max(1, Math.round(hero.maxHp * 0.02)) * swapDist : 0;
                let actualDmg = baseRes.finalDamage + distShock;
                let hEffects = [...(hero.statusEffects || [])];

                for (let i = 0; i < hEffects.length; i++) {
                  if (hEffects[i].type === 'shield' && hEffects[i].value > 0) {
                    const sh = hEffects[i];
                    const absorbed = Math.min(sh.value, actualDmg);
                    sh.value -= absorbed;
                    actualDmg -= absorbed;
                    addFloatingNumber(newX, newY, `-${absorbed} (Escudo)`, 'shield', '#38BDF8');
                    if (actualDmg === 0) break;
                  }
                }
                hEffects = hEffects.filter((e) => e.type !== 'shield' || e.value > 0);
                hEffects = [
                  ...hEffects.filter((e) => e.type !== 'electrified'),
                  { type: 'electrified' as const, duration: 2, value: 2, appliedTurn: turnNumberRef.current },
                ];

                let newHp = Math.max(0, hero.currentHp - actualDmg);
                let usedPhoenix = false;
                if (newHp === 0 && (hero.lineagePhoenixRevive || hero.lineagePhoenixRevive1Hp) && !hero.hasUsedPhoenixRevive) {
                  newHp = 1;
                  usedPhoenix = true;
                  soundManager.playHeal();
                  addFloatingNumber(newX, newY, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
                }
                if (actualDmg > 0) {
                  addFloatingNumber(newX, newY, `-${actualDmg} (Desync)`, 'magical', '#06B6D4');
                }
                addFloatingNumber(newX, newY, '⚡ Eletrificado (2T)!', 'status', '#FACC15');

                if (newHp === 0) {
                  soundManager.playDeath();
                  if (boardRef.current) await boardRef.current.playDeathAnimation(hero.id);
                }

                currentUnits = currentUnits.map((u) =>
                  u.id === hero.id
                    ? {
                      ...u,
                      x: newX,
                      y: newY,
                      currentHp: newHp,
                      isDead: newHp === 0,
                      statusEffects: newHp === 0 ? [] : hEffects,
                      hasUsedPhoenixRevive: usedPhoenix ? true : u.hasUsedPhoenixRevive,
                    }
                    : u
                );
              }
            } else {
              // --- MONSTER ATTACK / OFFENSIVE ACTION ON PLAYER UNITS ---
              let finalMonsterX = freshAttacker.x;
              let finalMonsterY = freshAttacker.y;

              // Monster Teleport / Dash to target (e.g. Passo das Sombras, Investida Pesada)
              if (skill?.teleportToTarget || skill?.id === 'passo_das_sombras' || skill?.id === 'investida_pesada') {
                const candidateAdjacent = [
                  { x: freshTarget.x + 1, y: freshTarget.y },
                  { x: freshTarget.x - 1, y: freshTarget.y },
                  { x: freshTarget.x, y: freshTarget.y + 1 },
                  { x: freshTarget.x, y: freshTarget.y - 1 },
                  { x: freshTarget.x + 1, y: freshTarget.y + 1 },
                  { x: freshTarget.x + 1, y: freshTarget.y - 1 },
                  { x: freshTarget.x - 1, y: freshTarget.y + 1 },
                  { x: freshTarget.x - 1, y: freshTarget.y - 1 },
                ].filter(
                  (pt) =>
                    pt.x >= 0 &&
                    pt.x < grid[0].length &&
                    pt.y >= 0 &&
                    pt.y < grid.length &&
                    grid[pt.y][pt.x].isWalkable &&
                    !currentUnits.some((u) => !u.isDead && u.id !== freshAttacker.id && u.x === pt.x && u.y === pt.y)
                );

                if (candidateAdjacent.length > 0) {
                  candidateAdjacent.sort(
                    (a, b) =>
                      Math.abs(a.x - freshAttacker.x) + Math.abs(a.y - freshAttacker.y) -
                      (Math.abs(b.x - freshAttacker.x) + Math.abs(b.y - freshAttacker.y))
                  );
                  const dest = candidateAdjacent[0];
                  if (dest.x !== freshAttacker.x || dest.y !== freshAttacker.y) {
                    if (boardRef.current) {
                      await boardRef.current.playMoveAnimation(freshAttacker.id, freshAttacker.x, freshAttacker.y, dest.x, dest.y);
                    }
                    finalMonsterX = dest.x;
                    finalMonsterY = dest.y;
                    addFloatingNumber(dest.x, dest.y, 'Bote/Teleporte!', 'status', '#A855F7');
                  }
                }
              }

              const dmgType = skill?.damageType || (freshAttacker.mag > freshAttacker.atk ? 'magical' : 'physical');

              if (dmgType === 'magical') soundManager.playMagicSpell();
              else soundManager.playPhysicalAttack();

              if (boardRef.current) {
                await boardRef.current.playAttackAnimation(freshAttacker.id, freshTarget.id, dmgType, skill?.aoeRadius, skill);
              }

              let finalMonsterHp = freshAttacker.currentHp;
              const aoeRad = skill?.aoeRadius || 0;
              let enemyTargets: Unit[] = [];
              let hitTiles: { x: number; y: number }[] = [];

              if (skill?.isCardinalArms) {
                const origin = { x: finalMonsterX, y: finalMonsterY };
                const reach = skill.rangeMax || 3;
                const dirs = [
                  { dx: 0, dy: -1 }, // Norte
                  { dx: 0, dy: 1 },  // Sul
                  { dx: 1, dy: 0 },  // Leste
                  { dx: -1, dy: 0 }, // Oeste
                ];
                for (const d of dirs) {
                  for (let r = 1; r <= reach; r++) {
                    const nx = origin.x + d.dx * r;
                    const ny = origin.y + d.dy * r;
                    if (nx >= 0 && nx < grid[0].length && ny >= 0 && ny < grid.length) {
                      hitTiles.push({ x: nx, y: ny });
                    }
                  }
                }
                enemyTargets = currentUnits.filter(
                  (u) =>
                    u.faction === 'player' &&
                    !u.isDead &&
                    !u.isUntargetable &&
                    hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
                );
              } else if (skill?.aoeCenteredOnCaster) {
                const origin = { x: finalMonsterX, y: finalMonsterY };
                const rad = skill.aoeRadius || 1;
                for (let dy = -rad; dy <= rad; dy++) {
                  for (let dx = -rad; dx <= rad; dx++) {
                    if (dx === 0 && dy === 0) continue;
                    const nx = origin.x + dx;
                    const ny = origin.y + dy;
                    if (nx >= 0 && nx < grid[0].length && ny >= 0 && ny < grid.length) {
                      hitTiles.push({ x: nx, y: ny });
                    }
                  }
                }
                enemyTargets = currentUnits.filter(
                  (u) =>
                    u.faction === 'player' &&
                    !u.isDead &&
                    !u.isUntargetable &&
                    hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
                );
              } else if (aoeRad >= 90) {
                enemyTargets = currentUnits.filter((u) => u.faction === 'player' && !u.isDead && !u.isUntargetable);
                hitTiles = [];
              } else if (skill?.isLinePierce) {
                const origin = { x: finalMonsterX, y: finalMonsterY };
                let dx = Math.sign(freshTarget.x - finalMonsterX);
                let dy = Math.sign(freshTarget.y - finalMonsterY);
                if (dx === 0 && dy === 0) dy = 1;
                const lineReach = skill.rangeMax || 4;
                for (let s = 1; s <= lineReach; s++) {
                  const lx = origin.x + dx * s;
                  const ly = origin.y + dy * s;
                  if (lx >= 0 && lx < grid[0].length && ly >= 0 && ly < grid.length) {
                    hitTiles.push({ x: lx, y: ly });
                  }
                }
                enemyTargets = currentUnits.filter(
                  (u) =>
                    u.faction === 'player' &&
                    !u.isDead &&
                    !u.isUntargetable &&
                    hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
                );
              } else if (aoeRad > 0) {
                const origin = { x: finalMonsterX, y: finalMonsterY };
                hitTiles = getAoETiles(
                  { x: freshTarget.x, y: freshTarget.y },
                  aoeRad,
                  grid[0].length,
                  grid.length,
                  skill?.aoeType || 'circle',
                  origin
                );
                enemyTargets = currentUnits.filter(
                  (u) =>
                    u.faction === 'player' &&
                    !u.isDead &&
                    !u.isUntargetable &&
                    hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
                );
              } else {
                enemyTargets = freshTarget.isUntargetable ? [] : [freshTarget];
                hitTiles = [{ x: freshTarget.x, y: freshTarget.y }];
              }

              // Deixar poças de corrupção se a habilidade configurar leavesCorruptionPuddle (Fase 10 - Astaroth)
              if (skill?.leavesCorruptionPuddle && hitTiles.length > 0) {
                setGrid((prevGrid) => {
                  const nextGrid = prevGrid.map((row, rY) =>
                    row.map((cell, cX) => {
                      if (hitTiles.some((pt) => pt.x === cX && pt.y === rY)) {
                        return {
                          ...cell,
                          corruptionTurns: 3,
                        };
                      }
                      return cell;
                    })
                  );
                  gridRef.current = nextGrid;
                  return nextGrid;
                });
                soundManager.playMagicSpell();
              }

              // Névoa Asfixiante do Leviatã: área de 2 blocos para cada lado, dura 3 turnos
              if (skill?.id === 'leviata_nevoa_asfixiante') {
                setGrid((prevGrid) => {
                  const nextGrid = prevGrid.map((row, rY) =>
                    row.map((cell, cX) => {
                      if (Math.abs(cX - finalMonsterX) <= 2 && Math.abs(rY - finalMonsterY) <= 2) {
                        return {
                          ...cell,
                          mistTurns: 3,
                        };
                      }
                      return cell;
                    })
                  );
                  gridRef.current = nextGrid;
                  return nextGrid;
                });
                soundManager.playMagicSpell();
                addFloatingNumber(finalMonsterX, finalMonsterY, '🌫️ Névoa Asfixiante (3 Turnos)!', 'status', '#0284C7');
              }

              // Cavaleiro das Trevas: Deixa no chão uma área permanente que anula cura
              if ((skill?.leavesAntiHealPermanent || skill?.id === 'trevas_corte_cruz') && hitTiles.length > 0) {
                setGrid((prevGrid) => {
                  const nextGrid = prevGrid.map((row, rY) =>
                    row.map((cell, cX) => {
                      if (hitTiles.some((pt) => pt.x === cX && pt.y === rY)) {
                        return {
                          ...cell,
                          antiHealPermanent: true,
                        };
                      }
                      return cell;
                    })
                  );
                  gridRef.current = nextGrid;
                  return nextGrid;
                });
                soundManager.playMagicSpell();
                addFloatingNumber(finalMonsterX, finalMonsterY, '☠️ Solo Amaldiçoado: Anti-Cura!', 'status', '#7E22CE');
              }

              // Cavaleiro das Trevas: Invoca em todas as casas da borda do mapa chamas abissais
              if (skill?.summonsBorderFire || skill?.id === 'trevas_corte_chamas_borda') {
                setGrid((prevGrid) => {
                  const gH = prevGrid.length;
                  const gW = prevGrid[0]?.length || 0;
                  const nextGrid = prevGrid.map((row, rY) =>
                    row.map((cell, cX) => {
                      if (cX === 0 || cX === gW - 1 || rY === 0 || rY === gH - 1) {
                        return {
                          ...cell,
                          borderFire: true,
                        };
                      }
                      return cell;
                    })
                  );
                  gridRef.current = nextGrid;
                  return nextGrid;
                });
                soundManager.playMagicSpell();
                addFloatingNumber(finalMonsterX, finalMonsterY, '🔥 Chamas de Trevas na Borda!', 'status', '#EA580C');
              }

              let totalAiDmgDone = 0;
              let finalMonsterEffects = [...(freshAttacker.statusEffects || [])];
              const wasMonsterInvisible = finalMonsterEffects.some((e) => e.type === 'invisible' && e.duration > 0);
              if (wasMonsterInvisible) {
                finalMonsterEffects = finalMonsterEffects.filter((e) => e.type !== 'invisible');
              }
              let anyTargetHadBleed = false;

              for (const t of enemyTargets) {
                const targetHadBleed = Boolean(t.statusEffects?.some((e) => e.type === 'burn' && e.duration > 0));
                if (targetHadBleed) anyTargetHadBleed = true;
                const res = rollActualDamage(freshAttacker, t, skill);
                let actualDmg = res.finalDamage;
                const damageType = res.damageType;

                let currentEffects = [...(t.statusEffects || [])];

                // --- AMEAÇA DO VAZIO (100% Esquiva + Contra-ataque de 150%) ---
                const dodgeCounterIdx = currentEffects.findIndex((e) => e.type === 'dodge_counter' && e.duration > 0);
                if (dodgeCounterIdx >= 0) {
                  currentEffects.splice(dodgeCounterIdx, 1);
                  actualDmg = 0;
                  addFloatingNumber(t.x, t.y, '⚡ ESQUIVA DO VAZIO!', 'status', '#C77DFF');
                  soundManager.playShield();

                  const counterDmg = Math.max(1, Math.round(t.atk * 1.5 - (freshAttacker.def || 0) * 0.3));
                  finalMonsterHp = Math.max(0, finalMonsterHp - counterDmg);
                  addFloatingNumber(freshAttacker.x, freshAttacker.y, `💥 Contra-Ataque! -${counterDmg}`, 'physical', '#9D4EDD');
                  soundManager.playPhysicalAttack();
                  if (finalMonsterHp === 0) {
                    soundManager.playDeath();
                    if (boardRef.current) {
                      await boardRef.current.playDeathAnimation(freshAttacker.id);
                    }
                  }
                }

                // Shield Steal (e.g. Vulcanus Golpe Esmaga-Escudo)
                if (skill?.stealsShield) {
                  const shIndex = currentEffects.findIndex((e) => e.type === 'shield' && e.value > 0);
                  if (shIndex >= 0) {
                    const stolenShieldVal = currentEffects[shIndex].value;
                    currentEffects.splice(shIndex, 1);
                    addFloatingNumber(t.x, t.y, `🛡️ Escudo Roubado (${stolenShieldVal})!`, 'status', '#38BDF8');
                    soundManager.playShield();
                    finalMonsterEffects = [
                      ...finalMonsterEffects.filter((e) => e.type !== 'shield'),
                      { type: 'shield', duration: 3, value: stolenShieldVal, appliedTurn: turnNumberRef.current },
                    ];
                    addFloatingNumber(finalMonsterX, finalMonsterY, `+${stolenShieldVal} Escudo Roubado!`, 'shield', '#38BDF8');
                  }
                }

                let absorbedDamage = 0;
                let reflectPercent = 0;
                if (actualDmg > 0) {
                  if (skill?.ignoresShield) {
                    addFloatingNumber(t.x, t.y, 'Ignorou Escudo!', 'status', '#A855F7');
                  } else {
                    for (let i = 0; i < currentEffects.length; i++) {
                      if (currentEffects[i].type === 'shield' && currentEffects[i].value > 0) {
                        const sh = currentEffects[i];
                        const dmgAbsorbed = Math.min(sh.value, actualDmg);
                        if (sh.reflectRatio) {
                          reflectPercent = Math.max(reflectPercent, sh.reflectRatio);
                        }
                        absorbedDamage += dmgAbsorbed;
                        sh.value -= dmgAbsorbed;
                        actualDmg -= dmgAbsorbed;
                        addFloatingNumber(t.x, t.y, `-${dmgAbsorbed} (Escudo)`, 'shield', '#38BDF8');
                        if (actualDmg === 0) break;
                      }
                    }
                    currentEffects = currentEffects.filter((e) => e.type !== 'shield' || e.value > 0);

                    if (absorbedDamage > 0 && t.faction === 'player' && !isTrainingMode) {
                      setProgress((prev) => {
                        const prevStats = prev.lineageQuestStats || {};
                        let p = {
                          ...prev,
                          lineageQuestStats: {
                            ...prevStats,
                            shieldAbsorbed: (prevStats.shieldAbsorbed || 0) + absorbedDamage,
                          },
                        };
                        const newLineages = checkLineageUnlockQuests(p);
                        if (newLineages.length > 0) {
                          p = {
                            ...p,
                            unlockedLineages: Array.from(new Set([...(p.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
                          };
                          setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
                        }
                        progressRef.current = p;
                        savePlayerProgress(p);
                        return p;
                      });
                    }

                    if (absorbedDamage > 0 && reflectPercent > 0) {
                      const reflectedDmg = Math.max(1, Math.round(absorbedDamage * reflectPercent));
                      finalMonsterHp = Math.max(0, finalMonsterHp - reflectedDmg);
                      addFloatingNumber(freshAttacker.x, freshAttacker.y, `-${reflectedDmg} (Espinhos)`, 'physical', '#F97316');
                      soundManager.playPhysicalAttack();
                      if (finalMonsterHp === 0) {
                        soundManager.playDeath();
                        if (boardRef.current) {
                          await boardRef.current.playDeathAnimation(freshAttacker.id);
                        }
                      }
                    }
                  }
                }

                let newHp = Math.max(0, t.currentHp - actualDmg);
                // Na Fase 1, se o jogador estiver passando os 5 turnos imóvel para abrir a Fenda do Tempo, impede que os Goblins matem um herói antes do portal abrir
                if (
                  currentLevel?.id === 1 &&
                  !isDailyMode &&
                  !isTrainingMode &&
                  !hasPlayerActedInStage1Ref.current &&
                  t.faction === 'player' &&
                  newHp === 0
                ) {
                  newHp = 1;
                }
                if (actualDmg > 0) {
                  const color = damageType === 'magical' ? '#B58AFF' : '#FF5252';
                  addFloatingNumber(t.x, t.y, `-${actualDmg}`, damageType, color);
                  totalAiDmgDone += actualDmg;
                }

                // Monster Knockback (e.g. Vulcanus Fissura Tectônica)
                let finalTargetX = t.x;
                let finalTargetY = t.y;
                if (skill?.knockback && skill.knockback > 0 && newHp > 0) {
                  if (t.lineageCrowdControlImmunity) {
                    addFloatingNumber(t.x, t.y, '🛡️ Imune a Empurrão!', 'status', '#60A5FA');
                  } else {
                    const originX = finalMonsterX;
                    const originY = finalMonsterY;
                    const dx = t.x - originX;
                    const dy = t.y - originY;
                    let pushX = 0;
                    let pushY = 0;
                    if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
                      pushX = Math.sign(dx);
                    } else if (dy !== 0) {
                      pushY = Math.sign(dy);
                    } else {
                      pushY = 1;
                    }

                    let currX = t.x;
                    let currY = t.y;
                    let stepsPushed = 0;
                    const maxSteps = skill.knockback;

                    for (let s = 0; s < maxSteps; s++) {
                      const nextX = currX + pushX;
                      const nextY = currY + pushY;
                      const inBounds = nextX >= 0 && nextX < grid[0].length && nextY >= 0 && nextY < grid.length;
                      const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
                      const isOccupied = inBounds && currentUnits.some((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);

                      if (inBounds && isWalkable && !isOccupied) {
                        currX = nextX;
                        currY = nextY;
                        stepsPushed++;
                      } else {
                        break;
                      }
                    }

                    if (stepsPushed > 0 && (currX !== t.x || currY !== t.y)) {
                      if (boardRef.current) {
                        await boardRef.current.playMoveAnimation(t.id, t.x, t.y, currX, currY);
                      }
                      finalTargetX = currX;
                      finalTargetY = currY;
                      addFloatingNumber(currX, currY, `Empurrado (${stepsPushed})!`, 'status', '#60A5FA');
                    }
                  }
                }

                // Jato Pressurizado do Leviatã: empurra até o fim da linha de 5. Se atingir obstáculo ou outro inimigo, atordoa e causa dano adicional
                if (skill?.id === 'leviata_jato_pressurizado' && newHp > 0 && !t.lineageCrowdControlImmunity) {
                  const originX = finalMonsterX;
                  const originY = finalMonsterY;
                  let pushDirX = Math.sign(freshTarget.x - originX);
                  let pushDirY = Math.sign(freshTarget.y - originY);
                  if (pushDirX === 0 && pushDirY === 0) pushDirY = 1;

                  const distFromMonster = Math.max(Math.abs(t.x - originX), Math.abs(t.y - originY));
                  const maxPushSteps = Math.max(1, 5 - distFromMonster);

                  let currX = t.x;
                  let currY = t.y;
                  let collided = false;
                  let stepsPushed = 0;

                  for (let s = 0; s < maxPushSteps; s++) {
                    const nextX = currX + pushDirX;
                    const nextY = currY + pushDirY;
                    const inBounds = nextX >= 0 && nextX < grid[0].length && nextY >= 0 && nextY < grid.length;
                    const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
                    const isOccupied = inBounds && currentUnits.some((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);

                    if (!inBounds || !isWalkable || isOccupied) {
                      collided = true;
                      break;
                    } else {
                      currX = nextX;
                      currY = nextY;
                      stepsPushed++;
                    }
                  }

                  if (stepsPushed > 0 && (currX !== t.x || currY !== t.y)) {
                    if (boardRef.current) {
                      await boardRef.current.playMoveAnimation(t.id, t.x, t.y, currX, currY);
                    }
                    finalTargetX = currX;
                    finalTargetY = currY;
                    addFloatingNumber(currX, currY, `🌊 Jato Pressurizado (${stepsPushed})!`, 'status', '#38BDF8');
                  }

                  if (collided) {
                    const colDmg = Math.max(1, Math.round(freshAttacker.mag * 0.8));
                    newHp = Math.max(0, newHp - colDmg);
                    currentEffects = [
                      ...currentEffects.filter((e) => e.type !== 'stun'),
                      { type: 'stun', duration: 1, value: 1, appliedTurn: turnNumberRef.current },
                    ];
                    addFloatingNumber(currX, currY, `💥 Colisão! -${colDmg}`, 'magical', '#38BDF8');
                    addFloatingNumber(currX, currY, '💫 Atordoado (1T)!', 'status', '#FACC15');
                    soundManager.playPhysicalAttack();
                    if (newHp === 0) {
                      soundManager.playDeath();
                      if (boardRef.current) {
                        await boardRef.current.playDeathAnimation(t.id);
                      }
                    }
                  }
                }

                // Monster Pull to Center (e.g. Tragar para a Fenda Atemporal)
                if (skill?.pullToCenter && skill.pullToCenter > 0 && newHp > 0) {
                  if (t.lineageCrowdControlImmunity) {
                    addFloatingNumber(finalTargetX, finalTargetY, '🛡️ Imune a Puxão!', 'status', '#60A5FA');
                  } else {
                    const centerPt = { x: freshTarget.x, y: freshTarget.y };
                    if (finalTargetX !== centerPt.x || finalTargetY !== centerPt.y) {
                      const dx = centerPt.x - finalTargetX;
                      const dy = centerPt.y - finalTargetY;
                      let pX = 0;
                      let pY = 0;
                      if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
                        pX = Math.sign(dx);
                      } else if (dy !== 0) {
                        pY = Math.sign(dy);
                      }
                      const maxPullSteps = skill.pullToCenter;
                      let currX = finalTargetX;
                      let currY = finalTargetY;
                      let stepsPulled = 0;
                      for (let s = 0; s < maxPullSteps; s++) {
                        const nextX = currX + pX;
                        const nextY = currY + pY;
                        if (nextX === centerPt.x && nextY === centerPt.y && s > 0) break;
                        const inBounds = nextX >= 0 && nextX < grid[0].length && nextY >= 0 && nextY < grid.length;
                        const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
                        const isOccupied = inBounds && currentUnits.some((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);
                        if (inBounds && isWalkable && !isOccupied) {
                          currX = nextX;
                          currY = nextY;
                          stepsPulled++;
                        } else {
                          break;
                        }
                      }
                      if (stepsPulled > 0 && (currX !== finalTargetX || currY !== finalTargetY)) {
                        if (boardRef.current) {
                          await boardRef.current.playMoveAnimation(t.id, finalTargetX, finalTargetY, currX, currY);
                        }
                        finalTargetX = currX;
                        finalTargetY = currY;
                        addFloatingNumber(currX, currY, '🌀 Tragado pela Fenda!', 'status', '#C084FC');
                        soundManager.playStep();
                      }
                    }
                  }
                }

                // Monster Pull (e.g. Astaroth Garras do Vazio - puxa 2 casas em direção ao boss)
                if (skill?.pull && skill.pull > 0 && newHp > 0) {
                  if (t.lineageCrowdControlImmunity) {
                    addFloatingNumber(finalTargetX, finalTargetY, '🛡️ Imune a Puxão!', 'status', '#60A5FA');
                  } else {
                    const originX = finalMonsterX;
                    const originY = finalMonsterY;
                    const dx = originX - finalTargetX;
                    const dy = originY - finalTargetY;
                    let pullDirX = 0;
                    let pullDirY = 0;
                    if (Math.abs(dx) >= Math.abs(dy) && dx !== 0) {
                      pullDirX = Math.sign(dx);
                    } else if (dy !== 0) {
                      pullDirY = Math.sign(dy);
                    }

                    let currX = finalTargetX;
                    let currY = finalTargetY;
                    let stepsPulled = 0;
                    const maxPullSteps = skill.pull;

                    for (let s = 0; s < maxPullSteps; s++) {
                      const nextX = currX + pullDirX;
                      const nextY = currY + pullDirY;
                      if (nextX === originX && nextY === originY) break;

                      const inBounds = nextX >= 0 && nextX < grid[0].length && nextY >= 0 && nextY < grid.length;
                      const isWalkable = inBounds && grid[nextY][nextX].isWalkable;
                      const isOccupied = inBounds && currentUnits.some((u) => !u.isDead && u.id !== t.id && u.x === nextX && u.y === nextY);

                      if (inBounds && isWalkable && !isOccupied) {
                        currX = nextX;
                        currY = nextY;
                        stepsPulled++;
                      } else {
                        break;
                      }
                    }

                    if (stepsPulled > 0 && (currX !== finalTargetX || currY !== finalTargetY)) {
                      if (boardRef.current) {
                        await boardRef.current.playMoveAnimation(t.id, finalTargetX, finalTargetY, currX, currY);
                      }
                      finalTargetX = currX;
                      finalTargetY = currY;
                      addFloatingNumber(currX, currY, `Puxado (${stepsPulled})!`, 'status', '#A855F7');
                      soundManager.playStep();
                    }
                  }
                }

                // Monster Pull to Adjacent (e.g. Astaroth Cataclismo do Abismo)
                if (skill?.pullToAdjacent && newHp > 0 && !t.lineageCrowdControlImmunity) {
                  const originX = finalMonsterX;
                  const originY = finalMonsterY;
                  const isAlreadyAdj = Math.abs(finalTargetX - originX) <= 1 && Math.abs(finalTargetY - originY) <= 1;
                  if (!isAlreadyAdj) {
                    const adjCandidates = [
                      { x: originX, y: originY - 1 },
                      { x: originX + 1, y: originY },
                      { x: originX, y: originY + 1 },
                      { x: originX - 1, y: originY },
                      { x: originX + 1, y: originY - 1 },
                      { x: originX + 1, y: originY + 1 },
                      { x: originX - 1, y: originY + 1 },
                      { x: originX - 1, y: originY - 1 },
                    ].filter((p) => {
                      const inB = p.x >= 0 && p.x < grid[0].length && p.y >= 0 && p.y < grid.length;
                      if (!inB) return false;
                      if (!grid[p.y][p.x].isWalkable) return false;
                      const occ = currentUnits.some((u) => !u.isDead && u.id !== t.id && u.x === p.x && u.y === p.y);
                      return !occ;
                    });

                    if (adjCandidates.length > 0) {
                      adjCandidates.sort((a, b) => {
                        const distA = Math.hypot(a.x - finalTargetX, a.y - finalTargetY);
                        const distB = Math.hypot(b.x - finalTargetX, b.y - finalTargetY);
                        return distA - distB;
                      });
                      const bestAdj = adjCandidates[0];
                      if (boardRef.current) {
                        await boardRef.current.playMoveAnimation(t.id, finalTargetX, finalTargetY, bestAdj.x, bestAdj.y);
                      }
                      finalTargetX = bestAdj.x;
                      finalTargetY = bestAdj.y;
                      const pullText = skill?.id === 'valgar_gancho_carniceiro' ? '⛓️ Gancho Carniceiro: Puxado!' : 'Arrastado para o Abismo!';
                      const pullColor = skill?.id === 'valgar_gancho_carniceiro' ? '#DC2626' : '#9333EA';
                      addFloatingNumber(bestAdj.x, bestAdj.y, pullText, 'status', pullColor);
                      soundManager.playStep();
                    }
                  }
                }

                let usedPhoenixNow = false;
                if (newHp === 0 && t.faction === 'player' && (t.lineagePhoenixRevive || t.lineagePhoenixRevive1Hp) && !t.hasUsedPhoenixRevive) {
                  newHp = 1;
                  usedPhoenixNow = true;
                  soundManager.playHeal();
                  addFloatingNumber(finalTargetX, finalTargetY, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
                }
                if (newHp === 0) {
                  soundManager.playDeath();
                  if (t.faction === 'player' && !t.isSummoned) {
                    setProgress((prev) => {
                      const prevStats = prev.lineageQuestStats || {};
                      let p = {
                        ...prev,
                        lineageQuestStats: {
                          ...prevStats,
                          heroesFallen: (prevStats.heroesFallen || 0) + 1,
                        },
                      };
                      const newLineages = checkLineageUnlockQuests(p);
                      if (newLineages.length > 0) {
                        p = {
                          ...p,
                          unlockedLineages: Array.from(new Set([...(p.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
                        };
                        setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
                      }
                      progressRef.current = p;
                      savePlayerProgress(p);
                      return p;
                    });
                  }
                  if (boardRef.current) {
                    await boardRef.current.playDeathAnimation(t.id);
                  }
                } else {
                  const isValgarSkill = choice.skillToUse?.id?.startsWith('valgar') || choice.skillToUse?.id === 'boss_valgar_banquete_sangue';
                  const isBleedSkill = isValgarSkill || choice.skillToUse?.id === 'quimera_garras_leao';
                  const isMinotaurImmune = (type: string) =>
                    Boolean(t.lineageCrowdControlImmunity) && (type === 'burn' || type === 'poison' || type === 'slow' || type === 'gale');
                  const isDragonImmune = (type: string) =>
                    Boolean(t.lineageBurnImmune) && type === 'burn';

                  if (choice.skillToUse?.statusEffect) {
                    const eff = choice.skillToUse.statusEffect;
                    if (isMinotaurImmune(eff.type)) {
                      addFloatingNumber(finalTargetX, finalTargetY, '🛡️ Imunidade (Minotauro)!', 'status', '#60A5FA');
                    } else if (isDragonImmune(eff.type)) {
                      addFloatingNumber(finalTargetX, finalTargetY, '🛡️ Imune a Queimadura!', 'status', '#F97316');
                    } else {
                      currentEffects = [...currentEffects.filter((e) => e.type !== eff.type), { ...eff, appliedTurn: turnNumberRef.current }];
                      if (eff.type === 'burn') addFloatingNumber(finalTargetX, finalTargetY, isBleedSkill ? '🩸 Sangramento (2T)!' : 'Em Chamas!', 'status', isBleedSkill ? '#DC2626' : '#F97316');
                      else if (eff.type === 'poison') addFloatingNumber(finalTargetX, finalTargetY, 'Envenenado!', 'status', '#A855F7');
                      else if (eff.type === 'stun') addFloatingNumber(finalTargetX, finalTargetY, 'Atordoado!', 'status', '#FACC15');
                      else if (eff.type === 'slow') addFloatingNumber(finalTargetX, finalTargetY, `Lentidão (-${eff.value || 1} Mov)!`, 'status', '#60A5FA');
                      else if (eff.type === 'debuff_def') addFloatingNumber(finalTargetX, finalTargetY, `Defesa -${eff.value}%!`, 'status', '#EF4444');
                      else if (eff.type === 'debuff_atk') addFloatingNumber(finalTargetX, finalTargetY, `Dano -${eff.value}%!`, 'status', '#EF4444');
                      else if (eff.type === 'electrified') addFloatingNumber(finalTargetX, finalTargetY, '⚡ Eletrificado!', 'status', '#FACC15');
                      else if (eff.type === 'freezing') addFloatingNumber(finalTargetX, finalTargetY, `❄️ Congelando (-${eff.value || 20}% DEF/RES)!`, 'status', '#38BDF8');
                      else if (eff.type === 'gale') addFloatingNumber(finalTargetX, finalTargetY, `🌪️ Ventania (-${eff.value || 1} Mov)!`, 'status', '#2DD4BF');
                      else if (eff.type === 'silence') addFloatingNumber(finalTargetX, finalTargetY, '🔇 Silenciado (1T)!', 'status', '#A855F7');
                      else if (eff.type === 'dark_cocoon') addFloatingNumber(finalTargetX, finalTargetY, '🕸️ Casulo de Escuridão (2T)!', 'status', '#581C87');
                      else if (eff.type === 'stack_overflow') addFloatingNumber(finalTargetX, finalTargetY, '💥 STACK OVERFLOW (1T)! Evite habilidades!', 'status', '#EC4899');
                    }
                  }

                  if (choice.skillToUse?.secondaryStatusEffect) {
                    const eff2 = choice.skillToUse.secondaryStatusEffect;
                    if (isMinotaurImmune(eff2.type)) {
                      addFloatingNumber(finalTargetX, finalTargetY, '🛡️ Imunidade (Minotauro)!', 'status', '#60A5FA');
                    } else if (isDragonImmune(eff2.type)) {
                      addFloatingNumber(finalTargetX, finalTargetY, '🛡️ Imune a Queimadura!', 'status', '#F97316');
                    } else {
                      currentEffects = [...currentEffects.filter((e) => e.type !== eff2.type), { ...eff2, appliedTurn: turnNumberRef.current }];
                      if (eff2.type === 'burn') addFloatingNumber(finalTargetX, finalTargetY, isBleedSkill ? '🩸 Sangramento (2T)!' : 'Em Chamas!', 'status', isBleedSkill ? '#DC2626' : '#F97316');
                      else if (eff2.type === 'poison') addFloatingNumber(finalTargetX, finalTargetY, 'Envenenado!', 'status', '#A855F7');
                      else if (eff2.type === 'debuff_def') addFloatingNumber(finalTargetX, finalTargetY, `Defesa -${eff2.value}%!`, 'status', '#EF4444');
                      else if (eff2.type === 'debuff_atk') addFloatingNumber(finalTargetX, finalTargetY, `Dano -${eff2.value}%!`, 'status', '#EF4444');
                      else if (eff2.type === 'slow') addFloatingNumber(finalTargetX, finalTargetY, `Lentidão (-${eff2.value || 1} Mov)!`, 'status', '#60A5FA');
                      else if (eff2.type === 'freezing') addFloatingNumber(finalTargetX, finalTargetY, `❄️ Congelando (-${eff2.value || 20}% DEF/RES)!`, 'status', '#38BDF8');
                      else if (eff2.type === 'gale') addFloatingNumber(finalTargetX, finalTargetY, `🌪️ Ventania (-${eff2.value || 1} Mov)!`, 'status', '#2DD4BF');
                      else if (eff2.type === 'silence') addFloatingNumber(finalTargetX, finalTargetY, '🔇 Silenciado (1T)!', 'status', '#A855F7');
                      else if (eff2.type === 'dark_cocoon') addFloatingNumber(finalTargetX, finalTargetY, '🕸️ Casulo de Escuridão (2T)!', 'status', '#581C87');
                      else if (eff2.type === 'stack_overflow') addFloatingNumber(finalTargetX, finalTargetY, '💥 STACK OVERFLOW (1T)! Evite habilidades!', 'status', '#EC4899');
                    }
                  }
                }

                // Linhagem Orc: na primeira vez que ficar com <= 50% de vida, ganha escudo de 20% maxHp e +15% dano por 2 turnos
                let orcTriggered = false;
                if (
                  t.faction === 'player' &&
                  !t.hasUsedOrcHalfHpTrigger &&
                  t.lineageOrcHalfHpTrigger &&
                  newHp > 0 &&
                  newHp <= Math.floor(t.maxHp * 0.5)
                ) {
                  orcTriggered = true;
                  const orcShieldVal = Math.max(1, Math.round(t.maxHp * 0.20));
                  currentEffects = [
                    ...currentEffects,
                    { type: 'shield', duration: 2, value: orcShieldVal, appliedTurn: turnNumberRef.current },
                    { type: 'buff_atk', duration: 2, value: 15, appliedTurn: turnNumberRef.current },
                  ];
                  addFloatingNumber(finalTargetX, finalTargetY, `+${orcShieldVal} Escudo (Fúria Orc)`, 'shield', '#38BDF8');
                  addFloatingNumber(finalTargetX, finalTargetY, '+15% Dano (Fúria Orc)', 'status', '#F97316');
                }

                let targetSkills = t.skills;
                if (skill?.stealsCooldowns && skill.stealsCooldowns > 0 && newHp > 0) {
                  const extraCd = skill.stealsCooldowns;
                  targetSkills = t.skills.map((s) => ({
                    ...s,
                    currentCooldown: (s.currentCooldown ?? 0) + extraCd,
                  }));
                  addFloatingNumber(finalTargetX, finalTargetY, `⏳ Futuro Devorado (+${extraCd}T Cooldown)!`, 'status', '#F59E0B');
                  soundManager.playMagicSpell();
                }

                currentUnits = currentUnits.map((u) =>
                  u.id === t.id
                    ? {
                      ...u,
                      x: finalTargetX,
                      y: finalTargetY,
                      currentHp: newHp,
                      isDead: newHp === 0,
                      skills: targetSkills,
                      statusEffects: currentEffects,
                      hasUsedPhoenixRevive: usedPhoenixNow ? true : u.hasUsedPhoenixRevive,
                      hasUsedOrcHalfHpTrigger: orcTriggered ? true : u.hasUsedOrcHalfHpTrigger,
                    }
                    : u
                );

                // Correntes do Eclipse (Malakor — Inquebrável): 35% de todo dano sofrido é replicado no aliado vinculado
                if (actualDmg > 0 && t.faction === 'player' && t.malakorEclipseChainPartnerId && (t.malakorEclipseChainTurns || 0) > 0) {
                  const chainPartner = currentUnits.find((u) => u.id === t.malakorEclipseChainPartnerId && !u.isDead);
                  if (chainPartner) {
                    const sharedDmg = Math.max(1, Math.round(actualDmg * 0.35));
                    let partnerHp = Math.max(0, chainPartner.currentHp - sharedDmg);
                    let partnerPhoenix = false;
                    if (partnerHp === 0 && (chainPartner.lineagePhoenixRevive || chainPartner.lineagePhoenixRevive1Hp) && !chainPartner.hasUsedPhoenixRevive) {
                      partnerHp = 1;
                      partnerPhoenix = true;
                      addFloatingNumber(chainPartner.x, chainPartner.y, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
                    }
                    addFloatingNumber(chainPartner.x, chainPartner.y, `⛓️ -${sharedDmg} (Corrente do Eclipse 35%)`, 'magical', '#C084FC');
                    if (partnerHp === 0) {
                      soundManager.playDeath();
                      if (boardRef.current) await boardRef.current.playDeathAnimation(chainPartner.id);
                    }
                    currentUnits = currentUnits.map((u) =>
                      u.id === chainPartner.id
                        ? { ...u, currentHp: partnerHp, isDead: partnerHp === 0, statusEffects: partnerHp === 0 ? [] : u.statusEffects, hasUsedPhoenixRevive: partnerPhoenix ? true : u.hasUsedPhoenixRevive }
                        : u
                    );
                  }
                }
              }

              // Monster / AI Lifesteal & Golpe Sagrado
              const aiIsGolpeSagrado = skill?.id === 'golpe_sagrado' || skill?.id?.startsWith('golpe_sagrado');
              const aiLifestealPct =
                skill?.lifestealPercent ??
                (skill?.id === 'dreno_de_seiva' || skill?.id === 'dreno_de_vida'
                  ? 100
                  : aiIsGolpeSagrado
                    ? 30
                    : 0);

              if ((aiLifestealPct > 0 || aiIsGolpeSagrado) && (totalAiDmgDone > 0 || aiIsGolpeSagrado)) {
                const hadExcessHeal = finalMonsterEffects.some((e) => e.type === 'excess_heal' && e.duration > 0);
                let healAmt = aiIsGolpeSagrado
                  ? Math.max(1, Math.round(freshAttacker.mag * 0.3), Math.round(totalAiDmgDone * 0.3))
                  : Math.max(1, Math.round(totalAiDmgDone * (aiLifestealPct / 100)));

                if (hadExcessHeal) {
                  healAmt = Math.max(1, Math.round(healAmt * 0.5));
                  addFloatingNumber(finalMonsterX, finalMonsterY, 'Cura excessiva (-50%)!', 'status', '#FACC15');
                } else {
                  addFloatingNumber(finalMonsterX, finalMonsterY, 'Cura excessiva aplicada!', 'status', '#F59E0B');
                }
                const newHp = Math.min(freshAttacker.maxHp, finalMonsterHp + healAmt);
                const actualHealed = newHp - finalMonsterHp;
                if (actualHealed > 0) {
                  finalMonsterHp = newHp;
                  const tag = aiIsGolpeSagrado ? 'Cura Sagrada' : 'Dreno';
                  addFloatingNumber(finalMonsterX, finalMonsterY, `+${actualHealed} (${tag})`, 'healing', '#56E59A');
                  soundManager.playHeal();
                } else {
                  addFloatingNumber(finalMonsterX, finalMonsterY, '+0 (Vida Máxima)', 'healing', '#56E59A');
                  soundManager.playHeal();
                }
                finalMonsterEffects = [
                  ...finalMonsterEffects.filter((e) => e.type !== 'excess_heal'),
                  { type: 'excess_heal', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
                ];
              }

              const applyMonsterCasterStatus = (cEffToApply?: StatusEffect) => {
                if (!cEffToApply) return;
                const cEff = { ...cEffToApply, appliedTurn: turnNumberRef.current };
                if (cEff.type === 'shield') {
                  const hadExcessShield = finalMonsterEffects.some((e) => e.type === 'excess_shield' && e.duration > 0);
                  if (hadExcessShield) {
                    cEff.value = Math.max(1, Math.round(cEff.value * 0.5));
                    addFloatingNumber(finalMonsterX, finalMonsterY, 'Escudo excessivo (-50%)!', 'status', '#FACC15');
                  }
                  if (cEffToApply.reflectRatio) {
                    cEff.reflectRatio = cEffToApply.reflectRatio;
                    addFloatingNumber(finalMonsterX, finalMonsterY, `+${cEff.value} Escudo Espinhoso (${Math.round(cEff.reflectRatio * 100)}% Reflexão)`, 'shield', '#F97316');
                  } else {
                    addFloatingNumber(finalMonsterX, finalMonsterY, `+${cEff.value} Escudo`, 'shield', '#38BDF8');
                  }
                  finalMonsterEffects = [
                    ...finalMonsterEffects.filter((e) => e.type !== 'excess_shield'),
                    { type: 'excess_shield', duration: 1, value: 50, appliedTurn: turnNumberRef.current },
                  ];
                } else if (cEff.type === 'taunt') {
                  addFloatingNumber(finalMonsterX, finalMonsterY, 'Provocando!', 'status', '#EF4444');
                } else if (cEff.type === 'invisible') {
                  addFloatingNumber(finalMonsterX, finalMonsterY, 'Ficou Invisível!', 'status', '#C77DFF');
                } else if (cEff.type === 'immune') {
                  addFloatingNumber(finalMonsterX, finalMonsterY, `🛡️ Imunidade a Efeitos (${cEff.duration}T)!`, 'status', '#A855F7');
                  finalMonsterEffects = finalMonsterEffects.filter((e) =>
                    !['burn', 'poison', 'stun', 'slow', 'debuff_def', 'debuff_atk', 'taunt', 'electrified', 'freezing', 'gale'].includes(e.type)
                  );
                } else if (cEff.type === 'immune_physical') {
                  addFloatingNumber(finalMonsterX, finalMonsterY, `🛡️ Imune a Dano Físico (${cEff.duration}T)!`, 'status', '#60A5FA');
                } else if (cEff.type === 'immune_magical') {
                  addFloatingNumber(finalMonsterX, finalMonsterY, `🔮 Imune a Dano Mágico (${cEff.duration}T)!`, 'status', '#A855F7');
                } else if (cEff.type === 'buff_atk') {
                  addFloatingNumber(finalMonsterX, finalMonsterY, `+${cEff.value}% Dano`, 'status', '#F97316');
                } else if (cEff.type === 'buff_mov') {
                  addFloatingNumber(finalMonsterX, finalMonsterY, `+${cEff.value} Movimento`, 'status', '#38BDF8');
                }
                finalMonsterEffects = [...finalMonsterEffects.filter((e) => e.type !== cEff.type), cEff];
              };

              if (choice.skillToUse?.casterStatusEffect) {
                applyMonsterCasterStatus(choice.skillToUse.casterStatusEffect);
              }
              if (choice.skillToUse?.secondaryCasterStatusEffect) {
                applyMonsterCasterStatus(choice.skillToUse.secondaryCasterStatusEffect);
              }

              // Se a habilidade conceder turno extra ao atingir alvos sangrando (Valgar Arremesso de Cutelo)
              if (skill?.grantsExtraTurnOnBleeding && anyTargetHadBleed && finalMonsterHp > 0) {
                extraTurnsAllowed++;
                addFloatingNumber(finalMonsterX, finalMonsterY, '🩸 Sede de Sangue: Age Novamente!', 'status', '#DC2626');
                soundManager.playPhysicalAttack();
                await new Promise((r) => setTimeout(r, 350 * delayMult));
              }

              // Update freshAttacker position, HP, status effects and isDead
              currentUnits = currentUnits.map((u) =>
                u.id === freshAttacker.id
                  ? {
                    ...u,
                    x: finalMonsterX,
                    y: finalMonsterY,
                    currentHp: finalMonsterHp,
                    isDead: finalMonsterHp === 0,
                    statusEffects: finalMonsterEffects,
                    ...(skill?.id === 'luz_escudo_dupla_acao' ? { lightDoubleActionPending: true } : {}),
                  }
                  : u
              );
            }

            // Put used skill on cooldown on the monster!
            if (skill) {
              currentUnits = currentUnits.map((u) => {
                if (u.id === freshAttacker.id) {
                  return {
                    ...u,
                    skills: u.skills.map((s) => {
                      if (s.id === skill.id) {
                        return { ...s, currentCooldown: s.cooldownMax, lastUsedTurn: turnNumberRef.current };
                      }
                      if (skill.stealsCooldowns && skill.stealsCooldowns > 0) {
                        return { ...s, currentCooldown: Math.max(0, (s.currentCooldown ?? 0) - 1) };
                      }
                      return s;
                    }),
                  };
                }
                return u;
              });
              if (skill.stealsCooldowns && skill.stealsCooldowns > 0) {
                addFloatingNumber(freshAttacker.x, freshAttacker.y, '⏳ Aceleração Cronológica (-1T Recarga)!', 'status', '#FCD34D');
              }
            }

            const actionSplit = await checkAndTriggerChimeraSplit(currentUnits);
            if (actionSplit.didSplit) {
              currentUnits = actionSplit.updatedUnits;
            }

            const actionCrystal = await checkAndTriggerCrystalDestruction(currentUnits);
            if (actionCrystal.didTrigger) {
              currentUnits = actionCrystal.updatedUnits;
            }

            setUnits([...currentUnits]);
            await new Promise((r) => setTimeout(r, 200 * delayMult));
          }
        }
      }
    }

    const finalAiSplit = await checkAndTriggerChimeraSplit(currentUnits);
    if (finalAiSplit.didSplit) {
      currentUnits = finalAiSplit.updatedUnits;
    }

    const playerLiving = currentUnits.filter((u) => u.faction === 'player' && !u.isDead);
    const enemyLiving = currentUnits.filter((u) => u.faction === 'enemy' && !u.isDead);

    if (isTrainingMode) {
      if (playerLiving.length === 0) {
        addFloatingNumber(4, 6, '💚 Heróis Revividos no Treino!', 'healing', '#10B981');
        soundManager.playHeal();
        currentUnits = currentUnits.map((u) => (u.faction === 'player' ? { ...u, isDead: false, currentHp: u.maxHp } : u));
        setUnits([...currentUnits]);
      }
      if (enemyLiving.length === 0) {
        addFloatingNumber(4, 2, '🎯 BONECOS DESTRUÍDOS! REINICIANDO...', 'status', '#10B981');
        soundManager.playVictory();
        if (trainingConfig) {
          const lvlConfig = createTrainingLevel(trainingConfig.dummySetup);
          const freshDummies: Unit[] = lvlConfig.enemySpawns.map((spawn, idx) =>
            createMonsterUnit(
              spawn.monsterTypeId as any,
              `enemy_${spawn.monsterTypeId}_${idx}_${Date.now()}`,
              spawn.x,
              spawn.y,
              0
            )
          );
          currentUnits = [...currentUnits.filter((u) => u.faction === 'player' && !u.isDead), ...freshDummies];
          setUnits(currentUnits);
        }
      }
    } else {
      if (playerLiving.length === 0) {
        handleDefeat();
        return;
      }
      if (enemyLiving.length === 0) {
        handleVictory(currentUnits);
        return;
      }
    }

    const aiTurnNumber = turnNumberRef.current;
    // Captura o mapa dos ponteiros ativo durante os golpes e empurrões do boss
    const bossTurnGrid = gridRef.current;

    setTurnNumber((t) => {
      turnNumberRef.current = t + 1;
      return t + 1;
    });

    // Decrement corruption puddles and mist on the grid at turn start, and rotate clock hands in Stage 110
    setGrid((prevGrid) => {
      let changed = false;
      const nextTurnNumber = turnNumberRef.current;
      const nextGrid = prevGrid.map((row, ry) =>
        row.map((cell, rx) => {
          let updatedCell = { ...cell };
          if (currentLevel?.id === 110) {
            changed = true;
            updatedCell.isClockHandZone = isTileInClockHands(rx, ry, nextTurnNumber, row.length, prevGrid.length);
          }
          if (cell.corruptionTurns && cell.corruptionTurns > 0) {
            changed = true;
            const newTurns = cell.corruptionTurns - 1;
            updatedCell = { ...updatedCell, corruptionTurns: newTurns > 0 ? newTurns : undefined };
          }
          if (cell.mistTurns && cell.mistTurns > 0) {
            changed = true;
            const newTurns = cell.mistTurns - 1;
            updatedCell.mistTurns = newTurns > 0 ? newTurns : undefined;
          }
          if (cell.clockZoneTurns && cell.clockZoneTurns > 0) {
            changed = true;
            const newTurns = cell.clockZoneTurns - 1;
            updatedCell.clockZoneTurns = newTurns > 0 ? newTurns : undefined;
          }
          return updatedCell;
        })
      );
      if (changed) {
        gridRef.current = nextGrid;
        return nextGrid;
      }
      return prevGrid;
    });

    let anyPlayerDiedFromDoT = false;
    setUnits((prev) => {
      return prev.map((u) => {
        let currentHp = u.currentHp;
        let isDead = u.isDead;
        let unitX = u.x;
        let unitY = u.y;

        if (u.faction === 'player') {
          let nextLastClockHandStunTurn = u.lastClockHandStunTurn;
          const updatedEffects = (u.statusEffects || [])
            .map((e) => (e.type === 'taunt' ? { ...e, duration: e.duration - 1 } : e))
            .filter((e) => e.duration > 0);

          if (!isDead && !u.isUntargetable) {
            // Burn tick (Queimadura)
            const burn = u.statusEffects?.find((e) => e.type === 'burn');
            if (burn && !u.lineageBurnImmune && !u.lineageCrowdControlImmunity) {
              const bDmg = Math.max(1, Math.round(u.maxHp * ((burn.value || 2) / 100)));
              currentHp = Math.max(0, currentHp - bDmg);
              isDead = currentHp === 0;
              if (isDead) anyPlayerDiedFromDoT = true;
              addFloatingNumber(unitX, unitY, `-${bDmg} Queimadura (${burn.value || 2}%)`, 'status', '#F97316');
            }

            // Poison tick (Veneno)
            if (!isDead) {
              const poison = u.statusEffects?.find((e) => e.type === 'poison');
              if (poison && !u.lineageCrowdControlImmunity) {
                const pDmg = Math.max(1, Math.round(u.maxHp * ((poison.value || 2) / 100)));
                currentHp = Math.max(0, currentHp - pDmg);
                isDead = currentHp === 0;
                if (isDead) anyPlayerDiedFromDoT = true;
                addFloatingNumber(unitX, unitY, `-${pDmg} Veneno (2%)`, 'status', '#A855F7');
              }
            }

            // Corruption Puddle tick (Poça de Corrupção): Se um herói no início de seu turno estiver em cima de uma poça, sofre 10% da vida máxima como dano verdadeiro.
            if (!isDead) {
              const standingTile = gridRef.current?.[unitY]?.[unitX];
              if (standingTile && standingTile.corruptionTurns && standingTile.corruptionTurns > 0) {
                const corrDmg = Math.max(1, Math.round(u.maxHp * 0.10));
                currentHp = Math.max(0, currentHp - corrDmg);
                isDead = currentHp === 0;
                if (isDead) anyPlayerDiedFromDoT = true;
                addFloatingNumber(unitX, unitY, `-${corrDmg} Corrupção (10% Dano Verdadeiro)`, 'status', '#C084FC');
                soundManager.playMagicSpell();
              }
            }

            // Névoa Asfixiante: Inimigos que começarem o turno na névoa ficam silenciados (1 turno)
            if (!isDead) {
              const standingTile = gridRef.current?.[unitY]?.[unitX];
              if (standingTile && standingTile.mistTurns && standingTile.mistTurns > 0) {
                if (!updatedEffects.some((e) => e.type === 'silence' && e.duration > 0)) {
                  updatedEffects.push({
                    type: 'silence',
                    duration: 1,
                    value: 1,
                    appliedTurn: turnNumberRef.current,
                  });
                  addFloatingNumber(unitX, unitY, '🔇 Silenciado (Névoa)!', 'status', '#A855F7');
                }
              }
              // Zona Relógio (Iota): Aliados que começarem o turno na zona recebem +2 Movimento
              if (standingTile && standingTile.clockZoneTurns && standingTile.clockZoneTurns > 0) {
                const hasMovBuff = updatedEffects.some((e) => e.type === 'buff_mov' && e.duration > 0 && (e.value || 0) >= 2);
                if (!hasMovBuff) {
                  updatedEffects.push({
                    type: 'buff_mov',
                    duration: 1,
                    value: 2,
                    appliedTurn: turnNumberRef.current,
                  });
                  addFloatingNumber(unitX, unitY, '⏳ +2 Mov (Zona Relógio)!', 'status', '#FBBF24');
                }
              }
            }

            // Chamas da Borda (Cavaleiro das Trevas): Se um personagem começar o turno em cima de uma casa da borda em chamas, sofre 10% da vida máxima
            if (!isDead) {
              const standingTile = gridRef.current?.[unitY]?.[unitX];
              if (standingTile && standingTile.borderFire) {
                const fireDmg = Math.max(1, Math.round(u.maxHp * 0.10));
                currentHp = Math.max(0, currentHp - fireDmg);
                isDead = currentHp === 0;
                if (isDead) anyPlayerDiedFromDoT = true;
                addFloatingNumber(unitX, unitY, `-${fireDmg} Chamas da Borda (10%)!`, 'status', '#EA580C');
                soundManager.playMagicSpell();
              }
            }

            // Tornado de Água Primordial: puxa todos os inimigos 1 casa em direção ao centro e causa 5% da vida máxima deles. Se pisarem no centro do tornado, recebem 220% de dano mágico.
            if (!isDead && waterTornadoActive && waterTornadoCenter) {
              const tornDmg = Math.max(1, Math.round(u.maxHp * 0.05));
              currentHp = Math.max(0, currentHp - tornDmg);
              isDead = currentHp === 0;
              if (isDead) anyPlayerDiedFromDoT = true;
              addFloatingNumber(unitX, unitY, `-${tornDmg} Vórtice (5%)`, 'magical', '#0284C7');

              if (!isDead) {
                const dx = Math.sign(waterTornadoCenter.x - unitX);
                const dy = Math.sign(waterTornadoCenter.y - unitY);
                let pullX = 0;
                let pullY = 0;
                if (Math.abs(waterTornadoCenter.x - unitX) >= Math.abs(waterTornadoCenter.y - unitY) && dx !== 0) {
                  pullX = dx;
                } else if (dy !== 0) {
                  pullY = dy;
                }

                const targetX = unitX + pullX;
                const targetY = unitY + pullY;
                const inB =
                  targetX >= 0 &&
                  targetX < (gridRef.current?.[0]?.length || 10) &&
                  targetY >= 0 &&
                  targetY < (gridRef.current?.length || 8);
                const isWalkable = inB && gridRef.current?.[targetY]?.[targetX]?.isWalkable;
                const isOccupied = inB && prev.some((o) => !o.isDead && o.id !== u.id && o.x === targetX && o.y === targetY);

                if (inB && isWalkable && !isOccupied && (pullX !== 0 || pullY !== 0)) {
                  unitX = targetX;
                  unitY = targetY;
                  addFloatingNumber(unitX, unitY, '🌪️ Sugado pelo Vórtice!', 'status', '#0284C7');
                }

                if (unitX === waterTornadoCenter.x && unitY === waterTornadoCenter.y) {
                  const leviathanBoss = prev.find((m) => m.monsterTypeId === 'leviata_vazio' && !m.isDead);
                  const centerDmg = Math.max(1, Math.round((leviathanBoss?.mag || 69) * 2.20));
                  currentHp = Math.max(0, currentHp - centerDmg);
                  isDead = currentHp === 0;
                  if (isDead) anyPlayerDiedFromDoT = true;
                  addFloatingNumber(unitX, unitY, `-${centerDmg} Centro do Vórtice (220%)!`, 'magical', '#0284C7');
                  soundManager.playMagicSpell();
                }
              }
            }
            // Mecânica Fase Secreta 110 (Verme Cósmico): Ponteiros de Cronos
            // Avaliada no FINAL DO TURNO DO BOSS:
            // Se o boss empurrou os heróis para fora dos ponteiros (ou se eles terminaram fora deles),
            // os heróis fora da zona segura são atordoados e congelados no tempo no mesmo turno, perdendo a ação no turno do jogador!
            // REGRA: O stun do ponteiro NÃO pode ocorrer 2 turnos seguidos no mesmo herói.
            if (currentLevel?.id === 110 && !isDailyMode && !isTrainingMode && !u.isSummoned && !isDead) {
              const isSafe = Boolean(
                bossTurnGrid?.[unitY]?.[unitX]?.isClockHandZone ??
                isTileInClockHands(unitX, unitY, aiTurnNumber, gridRef.current?.[0]?.length || 10, gridRef.current?.length || 8)
              );
              const alreadyStunned = updatedEffects.some((e) => e.type === 'stun' && e.duration > 0);
              const wasStunnedByClockHandLastTurn =
                u.lastClockHandStunTurn !== undefined && (aiTurnNumber - u.lastClockHandStunTurn <= 1);

              if (!isSafe && !alreadyStunned) {
                if (wasStunnedByClockHandLastTurn) {
                  // Imunidade de turno consecutivo exclusiva para o stun dos ponteiros
                  addFloatingNumber(unitX, unitY, '🛡️ Resistência Temporal (Imune ao Ponteiro)!', 'status', '#38BDF8');
                } else {
                  addFloatingNumber(unitX, unitY, '⏳ Fora dos Ponteiros! Congelado!', 'status', '#FACC15');
                  soundManager.playMagicSpell();
                  const stunEffect: StatusEffect = {
                    type: 'stun',
                    duration: 1,
                    value: 1,
                    appliedTurn: aiTurnNumber,
                  };
                  updatedEffects.push(stunEffect);
                  nextLastClockHandStunTurn = aiTurnNumber;
                }
              } else if (isSafe && !alreadyStunned) {
                addFloatingNumber(unitX, unitY, '🛡️ Seguro nos Ponteiros!', 'status', '#10B981');
              }
            }
          }

          const isCocooned = updatedEffects.some((e) => e.type === 'dark_cocoon' && e.duration > 0);
          const isStunned = updatedEffects.some((e) => e.type === 'stun' && e.duration > 0);
          if (isCocooned && !isDead) {
            addFloatingNumber(unitX, unitY, '🕸️ Preso no Casulo de Escuridão!', 'status', '#581C87');
          }
          if (isStunned && !isDead && currentLevel?.id !== 110) {
            addFloatingNumber(unitX, unitY, '⏳ Congelado no Tempo (Atordoado)!', 'status', '#FACC15');
          }

          return {
            ...u,
            x: unitX,
            y: unitY,
            currentHp,
            isDead,
            statusEffects: updatedEffects,
            lastClockHandStunTurn: nextLastClockHandStunTurn,
            hasMoved: u.isPowderBarrel || isCocooned || isStunned ? true : false,
            hasAttacked: u.isPowderBarrel || isCocooned || isStunned ? true : false,
            nefalimExtraAttackUsed: false,
            nefalimSkillUsedThisTurn: false,
          };
        } else {
          // Enemy units: AI turn has ended, decrement status effects & cooldowns
          const updatedEffects = (u.statusEffects || [])
            .map((e) => {
              if (
                e.type === 'excess_heal' ||
                e.type === 'excess_shield' ||
                e.type === 'immune_physical' ||
                e.type === 'immune_magical' ||
                e.type === 'shield'
              ) {
                if (e.appliedTurn === undefined || e.appliedTurn === aiTurnNumber) {
                  return { ...e, appliedTurn: aiTurnNumber };
                }
                return { ...e, duration: e.duration - 1 };
              }
              return { ...e, duration: e.duration - 1 };
            })
            .filter((e) => e.duration > 0);

          return {
            ...u,
            statusEffects: updatedEffects,
            skills: u.skills.map((s) => {
              if (s.requiredSkillUses && s.requiredSkillUses > 0) return s;
              if (s.lastUsedTurn === aiTurnNumber) return s;
              const hasLivingSummon = prev.some(
                (sum) => sum.faction === 'player' && !sum.isDead && sum.isSummoned && sum.summonedByUnitId === u.id && sum.summonedBySkillId === s.id
              );
              if (hasLivingSummon) {
                return {
                  ...s,
                  currentCooldown: s.cooldownMax,
                  lastUsedTurn: aiTurnNumber,
                };
              }
              return {
                ...s,
                currentCooldown: Math.max(0, s.currentCooldown - 1),
              };
            }),
          };
        }
      });
    });

    if (anyPlayerDiedFromDoT) {
      setTimeout(() => {
        setUnits((latest) => {
          const alive = latest.filter((u) => u.faction === 'player' && !u.isDead && !u.isSummoned);
          if (alive.length === 0) handleDefeat();
          return latest;
        });
      }, 500);
    }

    // Lineage: Passive HP Regeneration at turn start (e.g. Hidra 5% HP — nunca aplica nem sofre Cura Excessiva)
    setUnits((latest) =>
      latest.map((u) => {
        if (u.faction === 'player' && !u.isDead && u.lineageHpRegenPercent && u.lineageHpRegenPercent > 0) {
          if (u.currentHp < u.maxHp) {
            const regenAmt = Math.max(1, Math.round(u.maxHp * (u.lineageHpRegenPercent / 100)));
            const nextHp = Math.min(u.maxHp, u.currentHp + regenAmt);
            const diff = nextHp - u.currentHp;
            if (diff > 0) {
              addFloatingNumber(u.x, u.y, `+${diff} (${u.lineageName || 'Regeneração'})`, 'healing', u.lineageColor || '#14B8A6');
              return { ...u, currentHp: nextHp };
            }
          }
        }
        return u;
      })
    );

    if (!isTrainingMode) {
      const turnsEarned = units.filter((u) => u.faction === 'player' && !u.isDead && !u.isSummoned).length;
      if (turnsEarned > 0) {
        setProgress((prev) => {
          const prevStats = prev.lineageQuestStats || {};
          let p = {
            ...prev,
            lineageQuestStats: {
              ...prevStats,
              turnsSurvived: (prevStats.turnsSurvived || 0) + turnsEarned,
            },
          };
          const newLineages = checkLineageUnlockQuests(p);
          if (newLineages.length > 0) {
            p = {
              ...p,
              unlockedLineages: Array.from(new Set([...(p.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newLineages])),
            };
            setPendingUnlockLineages((prevPending) => Array.from(new Set([...prevPending, ...newLineages])));
          }
          progressRef.current = p;
          savePlayerProgress(p);
          return p;
        });
      }
    }

    setPhase('player_turn');
    soundManager.playTurnStart(true);
  }, [units, grid, progress.combatSpeed, handleDefeat, currentLevel, isDailyMode, isTrainingMode]);

  const handleEndPlayerTurn = useCallback(() => {
    if (isAnimatingAction) return;

    setSelectedUnitId(null);
    setSelectedAction('none');
    setActiveSkill(null);
    soundManager.playTurnStart(false);

    const currentTurn = turnNumberRef.current;

    // SEGREDO DA DANÇARINA DO TEMPO (FASE 1):
    // Se o jogador passar 5 turnos seguidos na Fase 1 sem se mover, atacar ou realizar qualquer outra ação,
    // após o 5º turno cria uma ruptura no tempo e invoca um Portal Vermelho no centro da fase!
    if (
      currentLevel?.id === 1 &&
      !isDailyMode &&
      !isTrainingMode &&
      !hasPlayerActedInStage1Ref.current &&
      !timePortalSpawnedRef.current &&
      currentTurn >= 5
    ) {
      timePortalSpawnedRef.current = true;
      const centerCandidates = [
        { x: 4, y: 3 },
        { x: 5, y: 3 },
        { x: 4, y: 4 },
        { x: 5, y: 4 },
        { x: 3, y: 3 },
        { x: 6, y: 3 },
        { x: 4, y: 2 },
        { x: 5, y: 2 },
      ];
      const portalPt =
        centerCandidates.find((pt) => !units.some((u) => !u.isDead && u.x === pt.x && u.y === pt.y)) || { x: 4, y: 3 };

      setGrid((prevGrid) => {
        const nextGrid = prevGrid.map((row, ry) =>
          row.map((cell, rx) =>
            rx === portalPt.x && ry === portalPt.y
              ? {
                ...cell,
                obstacle: 'time_portal' as const,
                isWalkable: true,
                blocksVision: false,
              }
              : cell
          )
        );
        gridRef.current = nextGrid;
        return nextGrid;
      });

      soundManager.playUpgrade();
      soundManager.playMagicSpell();
      addFloatingNumber(portalPt.x, portalPt.y, '🌀 Uma ruptura no tempo foi criada!', 'status', '#EF4444');

      setIsTimeRiftBannerActive(true);
      if (timeRiftBannerTimerRef.current) clearTimeout(timeRiftBannerTimerRef.current);
      timeRiftBannerTimerRef.current = setTimeout(() => {
        setIsTimeRiftBannerActive(false);
      }, 6500);
    }

    // Kernel Panic (BSOD — Fase Secreta 210): verifica se há Zona Nula ativa ao fim do turno do jogador
    const activeKernelGrid = gridRef.current || [];
    const hasKernelPanicOnBoard = activeKernelGrid.some((row) =>
      row.some((c) => (c.kernelNullTurns && c.kernelNullTurns > 0) || (c.kernelSafeModeTurns && c.kernelSafeModeTurns > 0))
    );
    const kernelNullDamageRatio = kernelPanicTickCountRef.current === 0 ? 0.12 : 0.18;
    let kernelPanicWillExpire = false;

    if (hasKernelPanicOnBoard) {
      kernelPanicTickCountRef.current += 1;
      let anyKernelTurnsRemain = false;
      const nextKernelGrid = activeKernelGrid.map((row) =>
        row.map((cell) => {
          let updated = cell;
          if (cell.kernelNullTurns && cell.kernelNullTurns > 0) {
            const rem = cell.kernelNullTurns - 1;
            if (rem > 0) anyKernelTurnsRemain = true;
            updated = { ...updated, kernelNullTurns: rem > 0 ? rem : undefined };
          }
          if (cell.kernelSafeModeTurns && cell.kernelSafeModeTurns > 0) {
            const rem = cell.kernelSafeModeTurns - 1;
            if (rem > 0) anyKernelTurnsRemain = true;
            updated = { ...updated, kernelSafeModeTurns: rem > 0 ? rem : undefined };
          }
          return updated;
        })
      );
      if (!anyKernelTurnsRemain) {
        kernelPanicWillExpire = true;
        kernelPanicTickCountRef.current = 0;
      }
      gridRef.current = nextKernelGrid;
      setGrid(nextKernelGrid);
    }

    // 1. Decrement player units' status effect durations and skill cooldowns as player turn ends
    let nextUnitsState: Unit[] = [];
    let anyPlayerDiedFromKernelNull = false;
    setUnits((prev) => {
      const aliveSummonsKeySet = new Set<string>();

      // Pre-pass: decrement summon lifetimes and track living summons
      const processedSummons = prev.map((u) => {
        if (u.faction === 'player' && !u.isDead && u.isSummoned) {
          const lifeEffect = u.statusEffects?.find((e) => e.type === 'summon_lifetime');
          if (lifeEffect) {
            const nextDuration = (lifeEffect.duration || 1) - 1;
            if (nextDuration <= 0) {
              const dissolveMsg = u.avatarKey === 'skeleton' ? '💀 Esqueleto desfez-se!' : `💨 ${u.name} desfez-se!`;
              addFloatingNumber(u.x, u.y, dissolveMsg, 'status', '#94A3B8');
              if (boardRef.current) {
                boardRef.current.playDeathAnimation(u.id);
              }
              return {
                ...u,
                currentHp: 0,
                isDead: true,
                summonTurnsLeft: 0,
                statusEffects: [],
              };
            } else {
              if (u.summonedByUnitId && u.summonedBySkillId) {
                aliveSummonsKeySet.add(`${u.summonedByUnitId}_${u.summonedBySkillId}`);
              }
              return {
                ...u,
                summonTurnsLeft: nextDuration,
                statusEffects: u.statusEffects.map((e) =>
                  e.type === 'summon_lifetime' ? { ...e, duration: nextDuration, appliedTurn: undefined } : e
                ),
              };
            }
          } else {
            if (u.summonedByUnitId && u.summonedBySkillId) {
              aliveSummonsKeySet.add(`${u.summonedByUnitId}_${u.summonedBySkillId}`);
            }
          }
        }
        return u;
      });

      nextUnitsState = processedSummons.map((u) => {
        if (u.faction === 'player' && !u.isDead) {
          // Taunt is active against the upcoming enemy phase, so it decrements after the enemy turn ends
          // Invisibility protects against the upcoming enemy phase AND persists until their next turn!
          // Therefore, if it was applied on the current turn, do NOT decrement it at the end of the current turn.
          const updatedEffects = (u.statusEffects || [])
            .map((e) => {
              if (e.type === 'summon_lifetime') return e;
              if (e.type === 'taunt') return e;
              if (e.type === 'stun' || e.type === 'immune') {
                if (e.appliedTurn === undefined || e.appliedTurn === currentTurn) {
                  return { ...e, appliedTurn: currentTurn };
                }
                return { ...e, duration: e.duration - 1 };
              }
              if (e.type === 'invisible') {
                if (e.appliedTurn === undefined || e.appliedTurn === currentTurn) {
                  return { ...e, appliedTurn: currentTurn };
                }
                return { ...e, duration: e.duration - 1 };
              }
              if (e.type === 'excess_heal' || e.type === 'excess_shield') {
                if (e.appliedTurn === undefined || e.appliedTurn === currentTurn) {
                  return { ...e, appliedTurn: currentTurn };
                }
                return { ...e, duration: e.duration - 1 };
              }
              if (e.type === 'shield') {
                if (e.appliedTurn === undefined || e.appliedTurn === currentTurn) {
                  return { ...e, appliedTurn: currentTurn };
                }
                return { ...e, duration: e.duration - 1 };
              }
              return { ...e, duration: e.duration - 1 };
            })
            .filter((e) => e.duration > 0);

          // Linhagem Elfo: Se finalizar o turno sem se mover, recebe +15% de dano no próximo turno
          if (!u.hasMoved && u.lineageStandStillDamageBonusPercent) {
            updatedEffects.push({
              type: 'buff_atk',
              duration: 2,
              value: u.lineageStandStillDamageBonusPercent,
              appliedTurn: currentTurn,
            });
            addFloatingNumber(u.x, u.y, `+${u.lineageStandStillDamageBonusPercent}% Dano (Foco Élfico)`, 'status', '#10B981');
          }

          // Âncora do Passado: Delta — conta regressiva de 2 turnos e rebobina automaticamente ao expirar
          let nextX = u.x;
          let nextY = u.y;
          let nextHp = u.currentHp;
          let finalEffects = updatedEffects;
          let nextTimeAnchor = u.timeAnchor;
          let didAutoRewind = false;

          if (u.timeAnchor) {
            if (u.timeAnchor.appliedTurn === currentTurn) {
              nextTimeAnchor = u.timeAnchor;
            } else {
              const remainingTurns = u.timeAnchor.turnsLeft - 1;
              if (remainingTurns > 0) {
                nextTimeAnchor = { ...u.timeAnchor, turnsLeft: remainingTurns };
              } else {
                const dest = findNearestFreeWalkableTile(
                  gridRef.current || [],
                  processedSummons,
                  u.id,
                  u.timeAnchor.x,
                  u.timeAnchor.y
                );
                if (boardRef.current && (dest.x !== u.x || dest.y !== u.y)) {
                  boardRef.current.playMoveAnimation(u.id, u.x, u.y, dest.x, dest.y);
                }
                nextX = dest.x;
                nextY = dest.y;
                nextHp = Math.min(u.maxHp, Math.max(u.currentHp, u.timeAnchor.hp));
                const healedByAnchor = nextHp - u.currentHp;
                finalEffects = updatedEffects.filter((e) => !isDebuffStatus(e.type));
                if (finalEffects.length < updatedEffects.length) {
                  addFloatingNumber(dest.x, dest.y, '✨ Debuffs Purificados!', 'status', '#38BDF8');
                }
                if (healedByAnchor > 0) {
                  addFloatingNumber(dest.x, dest.y, `+${healedByAnchor} HP (Passado)`, 'healing', '#56E59A');
                }
                addFloatingNumber(dest.x, dest.y, '⏪ Âncora do Passado Rebobinada!', 'status', '#FBBF24');
                soundManager.playMagicSpell();
                nextTimeAnchor = undefined;
                didAutoRewind = true;
              }
            }
          }

          // Kernel Panic (BSOD): terminar o turno na Zona Nula causa Dano Verdadeiro crescente (12% → 18% HP Máx)
          let nextIsDead: boolean = u.isDead;
          let nextUsedPhoenix = u.hasUsedPhoenixRevive;
          if (hasKernelPanicOnBoard && !nextIsDead && !u.isUntargetable) {
            const standingKernelTile = activeKernelGrid[nextY]?.[nextX];
            if (standingKernelTile?.kernelNullTurns && standingKernelTile.kernelNullTurns > 0) {
              const nullDmg = Math.max(1, Math.round(u.maxHp * kernelNullDamageRatio));
              nextHp = Math.max(0, nextHp - nullDmg);
              if (nextHp === 0 && (u.lineagePhoenixRevive || u.lineagePhoenixRevive1Hp) && !nextUsedPhoenix) {
                nextHp = 1;
                nextUsedPhoenix = true;
                soundManager.playHeal();
                addFloatingNumber(nextX, nextY, '🔥 Sobreviveu com 1 HP (Fênix)!', 'healing', '#F97316');
              }
              nextIsDead = nextHp === 0;
              if (nextIsDead) {
                anyPlayerDiedFromKernelNull = true;
                soundManager.playDeath();
                if (boardRef.current) {
                  boardRef.current.playDeathAnimation(u.id);
                }
              }
              addFloatingNumber(
                nextX,
                nextY,
                `-${nullDmg} Zona Nula BSOD (${Math.round(kernelNullDamageRatio * 100)}% Verdadeiro)!`,
                'status',
                '#38BDF8'
              );
              soundManager.playMagicSpell();
            }
          }

          return {
            ...u,
            x: nextX,
            y: nextY,
            currentHp: nextHp,
            isDead: nextIsDead,
            hasUsedPhoenixRevive: nextUsedPhoenix,
            timeAnchor: nextTimeAnchor,
            centaurMovedTilesThisTurn: 0,
            cavalryMomentumTiles: 0,
            overclockActionsLeft: 0,
            overclockStoredMarks: [],
            malakorEclipseChainTurns: nextIsDead ? 0 : Math.max(0, (u.malakorEclipseChainTurns || 0) - 1),
            malakorEclipseChainPartnerId:
              !nextIsDead && (u.malakorEclipseChainTurns || 0) > 1 ? u.malakorEclipseChainPartnerId : undefined,
            statusEffects: nextIsDead ? [] : finalEffects,
            skills: u.skills.map((s) => {
              if (s.requiredSkillUses && s.requiredSkillUses > 0) return s;
              if (didAutoRewind && (s.id === 'pirueta_reversa_delta' || s.id === 'quarta_bala_dalet' || s.id === 'jutsu_clone_estatico')) {
                return {
                  ...s,
                  currentCooldown: s.cooldownMax,
                  lastUsedTurn: currentTurn,
                };
              }
              if (s.lastUsedTurn === currentTurn) return s;

              // O cooldown de invocações só começa a contar após a criatura morrer
              const hasLivingSummon = aliveSummonsKeySet.has(`${u.id}_${s.id}`);
              if (hasLivingSummon) {
                return {
                  ...s,
                  currentCooldown: s.cooldownMax,
                  lastUsedTurn: currentTurn,
                };
              }

              return {
                ...s,
                currentCooldown: Math.max(0, s.currentCooldown - 1),
              };
            }),
          };
        }
        // Quando o Kernel Panic (BSOD) expira naturalmente após 2 turnos, desconecta o Terminal restante
        if (kernelPanicWillExpire && u.monsterTypeId === 'terminal_reinicializacao' && !u.isDead) {
          addFloatingNumber(u.x, u.y, '🖥️ Terminal Desconectado (BSOD Encerrado)', 'status', '#94A3B8');
          if (boardRef.current) {
            boardRef.current.playDeathAnimation(u.id);
          }
          return { ...u, isDead: true, currentHp: 0, statusEffects: [] };
        }
        return u;
      });
      return nextUnitsState;
    });

    setPhase('ai_turn');
    setTimeout(() => {
      if (anyPlayerDiedFromKernelNull) {
        const remainingLivingPlayers = nextUnitsState.filter((u) => u.faction === 'player' && !u.isDead && !u.isSummoned);
        if (remainingLivingPlayers.length === 0) {
          handleDefeat();
          return;
        }
      }
      runAiTurn(nextUnitsState);
    }, 500);
  }, [runAiTurn, isAnimatingAction, currentLevel, isDailyMode, isTrainingMode, units, handleDefeat]);

  // Handle Victory in current stage
  const handleVictory = (finalUnitsState: Unit[]) => {
    if (!currentLevel) return;

    const latestProg = progressRef.current;

    if (isDailyMode) {
      soundManager.playVictory();
      setPhase('victory');

      const todayStr = getTodayDateString();
      const alreadyCompletedToday = latestProg.dailyDungeon?.lastCompletedDate === todayStr;

      // Recompensa de 20 mil de ouro + 5 Moedas Arco-Íris + 1 Ovo garantido (100%) ao concluir o Desafio Diário
      const rewardGold = alreadyCompletedToday ? 0 : 20000;
      const rewardRainbowCoins = alreadyCompletedToday ? 0 : 5;
      const updatedGold = latestProg.gold + rewardGold;
      const updatedRainbowCoins = (Number(latestProg.rainbowCoins) || 0) + rewardRainbowCoins;
      const updatedDailyEggs = [...(latestProg.eggs || [])];
      const dailyDroppedEggs: PetEgg[] = [];
      if (!alreadyCompletedToday && updatedDailyEggs.length < MAX_EGGS_LIMIT) {
        const dailyEgg = createNewEgg();
        updatedDailyEggs.push(dailyEgg);
        dailyDroppedEggs.push(dailyEgg);
      }
      const dailyPartyUnits = finalUnitsState.filter((u) => u.faction === 'player' && !u.isSummoned);
      const aliveDailyCount = dailyPartyUnits.filter((u) => !u.isDead && u.currentHp > 0).length;
      const isFlawlessDaily = dailyPartyUnits.length >= 4 && aliveDailyCount === dailyPartyUnits.length;
      const hasBossDaily = Boolean(
        currentLevel.hasFinalBoss ||
        currentLevel.hasMiniBoss ||
        currentLevel.enemySpawns.some((s) => s.isBoss || s.isMiniBoss)
      );
      const isComebackDaily = hasBossDaily && aliveDailyCount === 1;
      const dailyClasses = dailyPartyUnits.map((u) => u.className);
      const isNoHealerDaily = !dailyClasses.some((c) => ['curandeiro', 'paladino', 'druida', 'bardo'].includes(c));
      const hasLightDaily = dailyClasses.some((c) => ['curandeiro', 'paladino'].includes(c));
      const hasDarkDaily = dailyClasses.some((c) => ['necromante', 'assassino', 'carrasco_vazio'].includes(c));
      const isLightDarkDaily = hasLightDaily && hasDarkDaily;

      let dailyProgWithMissions = incrementPartyStats(latestProg, dailyClasses, 'battles_won', 1);
      if (hasBossDaily) {
        dailyProgWithMissions = incrementPartyStats(dailyProgWithMissions, dailyClasses, 'bosses_defeated', 1);
      }

      const prevDailyStats = dailyProgWithMissions.lineageQuestStats || {};
      const prevStreakDaily = prevDailyStats.noHealerWins || 0;
      const nextNoHealerDaily = prevStreakDaily >= 15 ? prevStreakDaily : (isNoHealerDaily ? prevStreakDaily + 1 : 0);

      let updatedProgress: PlayerProgress = {
        ...dailyProgWithMissions,
        gold: updatedGold,
        rainbowCoins: updatedRainbowCoins,
        eggs: updatedDailyEggs,
        dailyDungeon: {
          lastCompletedDate: todayStr,
          totalWins: (latestProg.dailyDungeon?.totalWins || 0) + 1,
        },
        lineageQuestStats: {
          ...prevDailyStats,
          flawlessWins: (prevDailyStats.flawlessWins || 0) + (isFlawlessDaily ? 1 : 0),
          totalGoldEarned: (prevDailyStats.totalGoldEarned || 0) + rewardGold,
          peakGold: Math.max(prevDailyStats.peakGold || 0, updatedGold),
          battlesWon: (prevDailyStats.battlesWon || 0) + 1,
          noHealerWins: nextNoHealerDaily,
          lightDarkWins: (prevDailyStats.lightDarkWins || 0) + (isLightDarkDaily ? 1 : 0),
          comebackWins: (prevDailyStats.comebackWins || 0) + (isComebackDaily ? 1 : 0),
        },
      };

      const dailyUnlockedLineages = checkLineageUnlockQuests(updatedProgress);
      if (dailyUnlockedLineages.length > 0) {
        updatedProgress = {
          ...updatedProgress,
          unlockedLineages: Array.from(
            new Set([...(updatedProgress.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...dailyUnlockedLineages])
          ),
        };
        setPendingUnlockLineages((prev) => Array.from(new Set([...prev, ...dailyUnlockedLineages])));
      }

      // CARTOMANTE UNLOCK: 10% de chance ao finalizar a missão diária
      if (!updatedProgress.unlockedClasses?.includes('cartomante') && Math.random() < 0.10) {
        updatedProgress = {
          ...updatedProgress,
          unlockedClasses: Array.from(new Set([...(updatedProgress.unlockedClasses || []), 'cartomante'])),
        };
        setPendingUnlockClasses((prev) => Array.from(new Set([...prev, 'cartomante'])));
      }
      progressRef.current = updatedProgress;
      setProgress(updatedProgress);
      savePlayerProgress(updatedProgress);

      const partyUnits = finalUnitsState.filter((u) => u.faction === 'player' && !u.isSummoned);
      setVictorySummary({
        xpGained: 5000,
        goldGained: rewardGold,
        rainbowCoinsGained: rewardRainbowCoins,
        survivingUnits: partyUnits,
        levelUps: [],
        droppedEggs: dailyDroppedEggs,
      });
      return;
    }

    clearLiveBattleState();
    soundManager.playVictory();
    setPhase('victory');

    const xpReward = Math.round(currentLevel.rewards.xpPerUnit);

    // Todos os heróis da equipe recebem o XP e evoluem de nível, mesmo que tenham caído em combate
    const partyUnits = finalUnitsState.filter((u) => u.faction === 'player' && !u.isSummoned);

    const equippedPet = getPetById(latestProg.equippedPetId);
    const petPassives = calculatePetPassives(equippedPet);
    let lineageGoldBonusRatio = 0;
    partyUnits.forEach((u) => {
      if (u.lineageGoldBonusPercent) {
        lineageGoldBonusRatio = Math.max(lineageGoldBonusRatio, u.lineageGoldBonusPercent / 100);
      }
    });

    const goldMultiplier =
      1 +
      getGeneralGoldMultiplier(latestProg.generalUpgrades?.goldBoost || 0) +
      ((petPassives.goldBoostPercent || 0) / 100) +
      lineageGoldBonusRatio;
    const baseStageGold = Number(currentLevel.rewards?.gold) || 0;
    const safeGoldMultiplier = Number.isFinite(goldMultiplier) && goldMultiplier > 0 ? goldMultiplier : 1;
    const goldReward = Math.max(0, Math.round(baseStageGold * safeGoldMultiplier));
    const levelUps: { unitName: string; oldLevel: number; newLevel: number }[] = [];
    const statChoiceQueue: { unit: Unit; newLevel: number }[] = [];
    const updatedUnitsState = { ...latestProg.unitsState };

    partyUnits.forEach((match) => {
      const uState = updatedUnitsState[match.className] || {
        className: match.className,
        level: 1,
        xp: 0,
        bonusAtk: 0,
        bonusDef: 0,
        bonusHp: 0,
        bonusMag: 0,
        bonusRes: 0,
        learnedSkillIds: [],
      };
      const oldLevel = uState.level;
      const newLevel = oldLevel + 1;
      levelUps.push({ unitName: match.name, oldLevel, newLevel });
      const updatedUnitObj = {
        ...match,
        level: newLevel,
        isDead: false,
        currentHp: match.maxHp,
      };
      statChoiceQueue.push({ unit: updatedUnitObj, newLevel });
      updatedUnitsState[match.className] = {
        ...uState,
        level: newLevel,
      };
    });

    // Check for newly unlocked classes
    const currentUnlocked = latestProg.unlockedClasses || ['guerreiro', 'arqueiro', 'mago', 'curandeiro'];
    const newlyUnlocked: string[] = [];
    Object.entries(CLASS_UNLOCK_CONDITIONS).forEach(([cName, cond]) => {
      if (currentLevel.id === cond.requiredLevel && !currentUnlocked.includes(cName)) {
        newlyUnlocked.push(cName);
      }
    });

    // CHALLENGE CLASS UNLOCKS (Cavaleiro, Xamã, Canhoneiro, Artífice)
    const activePartyForUnlocks = latestProg.activeAdventure?.partyClasses || latestProg.selectedPartyClasses;
    const activePartyLineagesForUnlocks: Record<string, string> = {
      ...(latestProg.selectedPartyLineages || {}),
      ...(latestProg.activeAdventure?.partyLineages || {}),
    };
    partyUnits.forEach((u) => {
      if (u.className && u.lineageId) {
        activePartyLineagesForUnlocks[u.className] = u.lineageId;
      }
    });
    const challengeUnlocks = checkChallengeClassUnlocks(
      currentLevel.id,
      activePartyForUnlocks,
      activePartyLineagesForUnlocks,
      currentUnlocked
    );
    challengeUnlocks.forEach((cName) => {
      if (!newlyUnlocked.includes(cName)) {
        newlyUnlocked.push(cName);
      }
    });

    // SECRET CLASS UNLOCK: Carrasco do Vazio
    // Condição: Derrotar Astaroth (Fase 10) utilizando apenas classes corpo a corpo (Alcance 1, Cavaleiro Arcano, Lanceiro ou Dançarina do Tempo)
    if (currentLevel.id === 10 && !currentUnlocked.includes('carrasco_vazio')) {
      const activeParty = latestProg.activeAdventure?.partyClasses || latestProg.selectedPartyClasses;
      const allMelee =
        activeParty.length === 4 &&
        activeParty.every((cKey) => isMeleeClassForSecretUnlock(cKey));

      if (allMelee) {
        newlyUnlocked.push('carrasco_vazio');
      }
    }

    // SECRET CLASS UNLOCK: Omnimago (Mestre dos Quatro Elementos)
    // Condição: Derrotar o Arquimago das Runas (Fase 25) utilizando uma equipe de apenas Magos
    if (currentLevel.id === 25 && !currentUnlocked.includes('omnimago')) {
      const activeParty = latestProg.activeAdventure?.partyClasses || latestProg.selectedPartyClasses;
      const allMages =
        activeParty.length === 4 &&
        activeParty.every((cKey) => isMageClassForSecretUnlock(cKey));

      if (allMages) {
        newlyUnlocked.push('omnimago');
      }
    }

    // SECRET CLASS UNLOCK: Dançarina do Tempo (Cronos)
    // Condição: Derrotar o Verme Cósmico Devorador do Tempo na 10ª Fase Secreta do Tempo (ID 110)
    if (currentLevel.id === 110 && !currentUnlocked.includes('dancarina_tempo')) {
      newlyUnlocked.push('dancarina_tempo');
    }

    // SECRET CLASS UNLOCK: Shinobi da Ruptura (Glitch)
    // Condição: Derrotar o Núcleo Null-0 na 10ª Fase Secreta do Glitch (ID 210)
    if (currentLevel.id === 210 && !currentUnlocked.includes('shinobi_ruptura')) {
      newlyUnlocked.push('shinobi_ruptura');
    }

    // RARE DROP CLASS UNLOCK: Sniper
    // Condição: 2% de chance de drop raro ao vencer qualquer fase
    if (!currentUnlocked.includes('sniper') && Math.random() < 0.02) {
      newlyUnlocked.push('sniper');
    }

    const updatedMonsterKills: Record<string, number> = { ...(latestProg.monsterKills || {}) };

    const questsProgressCheck = {
      ...latestProg,
      monsterKills: updatedMonsterKills,
      unlockedClasses: currentUnlocked,
    };
    const readyLineages = checkLineageUnlockQuests(questsProgressCheck);
    if (readyLineages.length > 0) {
      setPendingUnlockLineages((prev) => Array.from(new Set([...prev, ...readyLineages])));
    }

    const finalUnlockedClasses = Array.from(new Set([...currentUnlocked, ...newlyUnlocked]));

    const nextUnlocked =
      currentLevel.id <= 50
        ? Math.max(latestProg.unlockedLevel, currentLevel.id + 1)
        : currentLevel.id === 210
          ? Math.max(latestProg.unlockedLevel, 16)
          : latestProg.unlockedLevel;
    const completedList = Array.from(new Set([...latestProg.completedLevels, currentLevel.id]));
    const totalGold = (Number(latestProg.gold) || 0) + goldReward;
    const totalRunGold = (Number(latestProg.activeAdventure?.goldEarnedInRun) || 0) + goldReward;
    const bossRainbowReward = currentLevel.hasFinalBoss ? 2 : 0;
    const totalRainbowCoins = (Number(latestProg.rainbowCoins) || 0) + bossRainbowReward;

    // Drop de itens ao final da fase com base nos monstros presentes e no bônus de drop
    const dropBonusLvl = getGeneralDropBonus(latestProg.generalUpgrades?.dropRate || 0);
    const isBossStage = Boolean(currentLevel.hasFinalBoss || currentLevel.hasMiniBoss);
    const enemyMonsterTypeIds = currentLevel.enemySpawns.map((s) => s.monsterTypeId);
    const droppedItems = rollStageItemDrops(enemyMonsterTypeIds, 3, isBossStage, dropBonusLvl);

    const prevDiscoveredItems = latestProg.discoveredItemIds || [];
    const newDiscoveredItems = consolidateDiscoveredItems(
      prevDiscoveredItems,
      latestProg.activeAdventure,
      droppedItems.map((it) => it.id)
    );

    const isFinalCampaignLevel = currentLevel.id === LEVELS.length;

    let updatedHistory = latestProg.adventureHistory || [];
    let updatedActiveAdventure: ActiveAdventure | null = null;
    let nextUnitsState = updatedUnitsState;

    const activeParty = latestProg.activeAdventure?.partyClasses || latestProg.selectedPartyClasses;

    if (isFinalCampaignLevel) {
      // Supreme victory! Archive finished run
      const record: AdventureRecord = {
        id: `adv_${Date.now()}`,
        startedAt: latestProg.activeAdventure?.startedAt || new Date().toISOString(),
        endedAt: new Date().toISOString(),
        farthestLevel: 50,
        farthestLevelName: currentLevel.name,
        result: 'victory',
        partyClasses: activeParty,
        goldEarned: totalRunGold,
      };
      updatedHistory = [record, ...updatedHistory].slice(0, 10);
      updatedActiveAdventure = null;
      nextUnitsState = createInitialUnitsState();
    } else {
      // Advance active adventure to next stage (if finishing secret stage 110 -> Stage 2; secret stage 210 -> Stage 16)
      const nextStageId = currentLevel.id === 110 ? 2 : currentLevel.id === 210 ? 16 : currentLevel.id + 1;
      updatedActiveAdventure = {
        currentLevelId: nextStageId,
        startedAt: latestProg.activeAdventure?.startedAt || new Date().toISOString(),
        unitsState: updatedUnitsState,
        partyClasses: activeParty,
        partyLineages: latestProg.activeAdventure?.partyLineages || latestProg.selectedPartyLineages,
        goldEarnedInRun: totalRunGold,
        inventory: latestProg.activeAdventure?.inventory || [],
        equipment: latestProg.activeAdventure?.equipment || {},
      };
    }

    // Drop de ovos de companheiro: 2% por abate para monstros normais, 100% para mini-chefes e chefes
    let updatedEggs = [...(latestProg.eggs || [])];
    const newDroppedEggs: PetEgg[] = [];

    // Linhagem Lagomorfo: 2x mais chance de encontrar ovos (limite de 1 por equipe; colocar mais de um não acumula adicional)
    const hasLagomorfo = partyUnits.some((u) => u.lineageEggDropRateMultiplier || u.lineageId === 'lagomorfo');
    const hasCeifador = partyUnits.some((u) => u.className === 'ceifador');
    const eggChanceMultiplier = (hasLagomorfo ? 2 : 1) * (hasCeifador ? 2 : 1);

    currentLevel.enemySpawns.forEach((spawn) => {
      const isBossOrMiniBoss = Boolean(spawn.isBoss || spawn.isMiniBoss);
      const baseDropChance = isBossOrMiniBoss ? 1.0 : 0.02;
      const dropChance = Math.min(1.0, baseDropChance * eggChanceMultiplier);
      if (Math.random() < dropChance) {
        if (updatedEggs.length < MAX_EGGS_LIMIT) {
          const egg = createNewEgg();
          updatedEggs.push(egg);
          newDroppedEggs.push(egg);
        }
      }
    });

    const hasBossSpawned = Boolean(
      currentLevel.hasFinalBoss ||
      currentLevel.hasMiniBoss ||
      currentLevel.enemySpawns.some((s) => s.isBoss || s.isMiniBoss)
    );

    let progressWithMissions = incrementPartyStats(latestProg, activeParty, 'battles_won', 1);
    if (hasBossSpawned) {
      progressWithMissions = incrementPartyStats(progressWithMissions, activeParty, 'bosses_defeated', 1);
    }

    const aliveHeroesCount = partyUnits.filter((u) => !u.isDead && u.currentHp > 0).length;
    const isFlawlessVictory = partyUnits.length >= 4 && aliveHeroesCount === partyUnits.length;
    const isComebackVictory = hasBossSpawned && aliveHeroesCount === 1;
    const isFastBlitzVictory = currentLevel.id > 10 && turnNumberRef.current <= 5;
    const partyClassKeys = partyUnits.map((u) => u.className);
    const isNoHealerVictory = !partyClassKeys.some((c) => ['curandeiro', 'paladino', 'druida', 'bardo'].includes(c));
    const hasLightHero = partyClassKeys.some((c) => ['curandeiro', 'paladino'].includes(c));
    const hasDarkHero = partyClassKeys.some((c) => ['necromante', 'assassino', 'carrasco_vazio'].includes(c));
    const isLightDarkVictory = hasLightHero && hasDarkHero;
    const isFlawlessBossVictory = hasBossSpawned && isFlawlessVictory;
    const prevStats = progressWithMissions.lineageQuestStats || {};
    const prevNoHealerStreak = prevStats.noHealerWins || 0;
    const nextNoHealerStreak =
      prevNoHealerStreak >= 15 ? prevNoHealerStreak : (isNoHealerVictory ? prevNoHealerStreak + 1 : 0);

    let newProgress: PlayerProgress = {
      ...progressWithMissions,
      unlockedLevel: nextUnlocked,
      completedLevels: completedList,
      gold: totalGold,
      rainbowCoins: totalRainbowCoins,
      unlockedClasses: finalUnlockedClasses,
      unitsState: nextUnitsState,
      activeAdventure: updatedActiveAdventure,
      adventureHistory: updatedHistory,
      discoveredItemIds: newDiscoveredItems,
      eggs: updatedEggs,
      monsterKills: updatedMonsterKills,
      lineageQuestStats: {
        ...prevStats,
        flawlessWins: (prevStats.flawlessWins || 0) + (isFlawlessVictory ? 1 : 0),
        totalGoldEarned: (prevStats.totalGoldEarned || 0) + goldReward,
        peakGold: Math.max(prevStats.peakGold || 0, totalGold),
        bossesDefeated: (prevStats.bossesDefeated || 0) + (hasBossSpawned ? 1 : 0),
        battlesWon: (prevStats.battlesWon || 0) + 1,
        fastBlitzWins: (prevStats.fastBlitzWins || 0) + (isFastBlitzVictory ? 1 : 0),
        noHealerWins: nextNoHealerStreak,
        flawlessBossWins: (prevStats.flawlessBossWins || 0) + (isFlawlessBossVictory ? 1 : 0),
        lightDarkWins: (prevStats.lightDarkWins || 0) + (isLightDarkVictory ? 1 : 0),
        comebackWins: (prevStats.comebackWins || 0) + (isComebackVictory ? 1 : 0),
      },
    };

    const newlyUnlockedLineagesOnWin = checkLineageUnlockQuests(newProgress);
    if (newlyUnlockedLineagesOnWin.length > 0) {
      newProgress = {
        ...newProgress,
        unlockedLineages: Array.from(
          new Set([...(newProgress.unlockedLineages || INITIAL_UNLOCKED_LINEAGES), ...newlyUnlockedLineagesOnWin])
        ),
      };
      setPendingUnlockLineages((prev) => Array.from(new Set([...prev, ...newlyUnlockedLineagesOnWin])));
    }

    progressRef.current = newProgress;
    setProgress(newProgress);
    savePlayerProgress(newProgress);

    if (authUserRef.current && currentLevel.id <= 50) {
      submitScore(currentLevel.id, activeParty).catch((err) =>
        console.error('Falha ao registrar no ranking:', err)
      );
    }

    setVictorySummary({
      xpGained: xpReward,
      goldGained: goldReward,
      rainbowCoinsGained: bossRainbowReward,
      survivingUnits: partyUnits,
      levelUps,
      droppedEggs: newDroppedEggs,
    });
    if (statChoiceQueue.length > 0) setPendingStatChoices(statChoiceQueue);
    if (newlyUnlocked.length > 0) setPendingUnlockClasses(newlyUnlocked);
    if (droppedItems.length > 0) setPendingLootItems(droppedItems);
  };
  handleVictoryRef.current = handleVictory;

  const handleChooseStat = (chosenStat: StatType) => {
    if (pendingStatChoices.length === 0) return;
    const currentUpgrade = pendingStatChoices[0];
    const { unit, newLevel } = currentUpgrade;
    const className = unit.className;

    setProgress((prev) => {
      const prevUnitsState = prev.unitsState || {};
      const prevUState = prevUnitsState[className] || {
        className,
        level: newLevel,
        xp: 0,
        bonusAtk: 0,
        bonusDef: 0,
        bonusHp: 0,
        bonusMag: 0,
        bonusRes: 0,
        learnedSkillIds: [],
      };
      const updatedUnitsState = {
        ...prevUnitsState,
        [className]: {
          ...prevUState,
          bonusHp: (prevUState.bonusHp || 0) + (chosenStat === 'hp' ? 15 : 0),
          bonusAtk: (prevUState.bonusAtk || 0) + (chosenStat === 'atk' ? 3 : 0),
          bonusMag: (prevUState.bonusMag || 0) + (chosenStat === 'mag' ? 3 : 0),
          bonusDef: (prevUState.bonusDef || 0) + (chosenStat === 'def' ? 3 : 0),
          bonusRes: (prevUState.bonusRes || 0) + (chosenStat === 'res' ? 3 : 0),
        },
      };
      const updatedActiveAdv = prev.activeAdventure
        ? { ...prev.activeAdventure, unitsState: updatedUnitsState }
        : null;
      const updatedProgress = {
        ...prev,
        unitsState: updatedUnitsState,
        activeAdventure: updatedActiveAdv,
      };
      progressRef.current = updatedProgress;
      savePlayerProgress(updatedProgress);
      return updatedProgress;
    });

    // 1 nova habilidade a cada 3 níveis!
    if (newLevel % 3 === 0) {
      setPendingSkillChoices((prev) => [...prev, unit]);
    }

    setPendingStatChoices((prev) => prev.slice(1));
  };

  const currentSkillChoiceUnit = useMemo(() => {
    if (pendingSkillChoices.length === 0) return null;
    const pendingUnit = pendingSkillChoices[0];
    const uState = progress.unitsState[pendingUnit.className];
    if (!uState) return pendingUnit;
    const equippedItemIds: string[] = [];
    const charEquipment = progress.activeAdventure?.equipment?.[pendingUnit.className];
    if (charEquipment) {
      Object.values(charEquipment).forEach((itemId) => {
        if (itemId) equippedItemIds.push(itemId);
      });
    }
    return createPlayerUnit(
      pendingUnit.className as any,
      pendingUnit.id,
      pendingUnit.x,
      pendingUnit.y,
      uState.level,
      uState.xp,
      uState.bonusHp,
      uState.bonusAtk,
      uState.bonusDef,
      uState.bonusMag || 0,
      uState.bonusRes || 0,
      uState.learnedSkillIds || [],
      uState.skillLevels || {},
      equippedItemIds,
      progress.itemUpgrades,
      getClassCumulativeBonus(pendingUnit.className, progress.classUpgrades?.[pendingUnit.className] || 0),
      getGlobalHeroBonus(progress),
      getEquippedSkin(pendingUnit.className, progress.equippedClassSkins)
    );
  }, [pendingSkillChoices, progress.unitsState, progress.activeAdventure?.equipment, progress.itemUpgrades, progress.classUpgrades, progress.generalUpgrades, progress.equippedClassSkins]);

  const handleLearnOrEvolveSkill = (chosenSkill: Skill, isEvolution: boolean) => {
    if (pendingSkillChoices.length === 0) return;
    const currentUnitToUpgrade = pendingSkillChoices[0];
    const className = currentUnitToUpgrade.className;
    const uState = progress.unitsState[className];
    const learnedList = uState ? [...(uState.learnedSkillIds || [])] : [];
    const skillLevels = uState?.skillLevels ? { ...uState.skillLevels } : {};

    if (isEvolution) {
      const currentLvl = skillLevels[chosenSkill.id] || 1;
      // Nível máximo de evolução por habilidade: 5
      skillLevels[chosenSkill.id] = Math.min(MAX_SKILL_LEVEL, currentLvl + 1);
    } else {
      if (!learnedList.includes(chosenSkill.id) && learnedList.length < 4) {
        learnedList.push(chosenSkill.id);
      }
      if (!skillLevels[chosenSkill.id]) {
        skillLevels[chosenSkill.id] = 1;
      }
    }

    setProgress((prev) => {
      const prevUnitsState = prev.unitsState || {};
      const prevUState = prevUnitsState[className] || uState;
      const updatedUnitsState = {
        ...prevUnitsState,
        [className]: {
          ...prevUState,
          learnedSkillIds: learnedList,
          skillLevels,
        },
      };
      const updatedActiveAdv = prev.activeAdventure
        ? { ...prev.activeAdventure, unitsState: updatedUnitsState }
        : null;
      const updatedProgress = {
        ...prev,
        unitsState: updatedUnitsState,
        activeAdventure: updatedActiveAdv,
      };
      progressRef.current = updatedProgress;
      savePlayerProgress(updatedProgress);
      return updatedProgress;
    });

    // Atualiza imediatamente o array de unidades ativas da batalha e a unidade selecionada
    setUnits((prevUnits) =>
      prevUnits.map((u) => {
        if (u.className !== className || u.faction !== 'player') return u;
        const targetLvl = skillLevels[chosenSkill.id] || 1;
        let unitSkills = [...u.skills];
        if (!isEvolution) {
          if (!unitSkills.some((s) => s.id === chosenSkill.id)) {
            const base = SKILLS[chosenSkill.id] || chosenSkill;
            unitSkills.push(getEvolvedSkill(base, 1));
          }
        }
        unitSkills = unitSkills.map((s) => {
          if (s.id === chosenSkill.id) {
            const base = SKILLS[s.id] || s;
            const evolved = getEvolvedSkill(base, targetLvl);
            const reqUses = evolved.requiredSkillUses || 0;
            return {
              ...evolved,
              currentCooldown: reqUses > 0 ? Math.max(0, reqUses - (u.skillUsesCount || 0)) : (s.currentCooldown ?? 0),
            };
          }
          return s;
        });
        return {
          ...u,
          skills: unitSkills,
        };
      })
    );

    setPendingSkillChoices((prev) => prev.slice(1));
  };

  // Select skill action handler
  const handleSelectSkill = useCallback(
    (sk: Skill) => {
      if (!selectedUnit || selectedUnit.faction !== 'player' || selectedUnit.hasAttacked || phase !== 'player_turn') {
        return;
      }
      if (selectedUnit.nefalimSkillUsedThisTurn) {
        addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Nefalim: Apenas Ataque Básico (A) disponível!', 'status', '#C084FC');
        return;
      }
      if (selectedUnit.statusEffects?.some((e) => e.type === 'stun' && e.duration > 0)) {
        addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Atordoado!', 'status', '#FACC15');
        return;
      }
      if (selectedUnit.statusEffects?.some((e) => e.type === 'silence' && e.duration > 0)) {
        addFloatingNumber(selectedUnit.x, selectedUnit.y, 'Silenciado!', 'status', '#A855F7');
        return;
      }
      const reqUses = sk.requiredSkillUses || 0;
      if (sk.currentCooldown > 0 || (reqUses > 0 && (selectedUnit.skillUsesCount || 0) < reqUses)) return;

      if (activeSkill?.id === sk.id) {
        // Toggle off
        setActiveSkill(null);
        setDamagePreview(null);
        setTargetUnitId(null);
        setTargetAoEPoint(null);
        return;
      }

      setActiveSkill(sk);
      setSelectedAction('none');
      setTargetAoEPoint(null);
      if (sk.targetType === 'self') {
        const preview = getDamagePreview(selectedUnit, selectedUnit, sk);
        if (sk.detonatesAllBarrels && grid[0]) {
          const allBarrelIds = units.filter((u) => !u.isDead && isPowderBarrelUnit(u)).map((b) => b.id);
          if (allBarrelIds.length > 0) {
            const chainPrev = previewBarrelChain(
              units,
              allBarrelIds,
              selectedUnit,
              grid[0].length,
              grid.length,
              sk.barrelChainRangeOverride || DEFAULT_BARREL_CHAIN_RANGE,
              sk.barrelChainBonusDamagePercent || 0
            );
            preview.barrelChainCount = chainPrev.chainBarrels.length;
            preview.barrelEstimatedDamage = chainPrev.estimatedDamage;
            preview.barrelEnemiesInBlast = chainPrev.enemiesHitIds.length;
          }
        }
        setDamagePreview(preview);
        setTargetUnitId(selectedUnit.id);
      } else if (sk.targetType === 'ally' && sk.rangeMax === 0 && sk.aoeRadius > 0) {
        const preview = getDamagePreview(selectedUnit, selectedUnit, sk);
        const origin = { x: selectedUnit.x, y: selectedUnit.y };
        const hitTiles = getAoETiles(
          origin,
          sk.aoeRadius,
          grid[0].length,
          grid.length,
          sk.aoeType || 'circle',
          origin
        );
        preview.aoeTargetsCount = units.filter(
          (u) =>
            u.faction === 'player' &&
            !u.isDead &&
            hitTiles.some((pt) => pt.x === u.x && pt.y === u.y)
        ).length;
        setDamagePreview(preview);
        setTargetUnitId(selectedUnit.id);
      } else {
        setDamagePreview(null);
        setTargetUnitId(null);
      }
    },
    [selectedUnit, phase, activeSkill, units]
  );

  // Wait / Pass unit turn handler
  const handleWaitUnit = useCallback(() => {
    if (!selectedUnit || selectedUnit.faction !== 'player' || phase !== 'player_turn') return;
    setUnits((prev) =>
      prev.map((u) => (u.id === selectedUnit.id ? { ...u, hasMoved: true, hasAttacked: true } : u))
    );
    setSelectedUnitId(null);
    setSelectedAction('none');
    setActiveSkill(null);
    setDamagePreview(null);
    setTargetUnitId(null);
  }, [selectedUnit, phase]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in text inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (currentView !== 'battle' || isAnimatingAction) return;

      if (e.code === 'Enter' && damagePreview) {
        e.preventDefault();
        handleConfirmAttack();
        return;
      }

      if (e.code === 'Space' && phase === 'player_turn') {
        e.preventDefault();
        if (damagePreview) return;
        handleEndPlayerTurn();
        return;
      }

      if (e.code === 'Escape') {
        e.preventDefault();
        setSelectedUnitId(null);
        setSelectedAction('none');
        setActiveSkill(null);
        setDamagePreview(null);
        setTargetUnitId(null);
        return;
      }

      if (selectedUnit && selectedUnit.faction === 'player' && phase === 'player_turn') {
        const isStunned = selectedUnit.statusEffects?.some((e) => e.type === 'stun' && e.duration > 0);
        const code = e.code;
        const key = e.key ? e.key.toLowerCase() : '';

        // 1 2 3 4 5 6 7 8 9 - Atalhos para habilidades
        const digitMatch = code.match(/^(?:Digit|Numpad)([1-9])$/) || (key >= '1' && key <= '9' ? [, key] : null);
        if (digitMatch && !selectedUnit.hasAttacked && !isStunned) {
          if (selectedUnit.nefalimSkillUsedThisTurn) {
            e.preventDefault();
            addFloatingNumber(selectedUnit.x, selectedUnit.y, '⚔️ Nefalim: Apenas Ataque Básico (A) disponível!', 'status', '#C084FC');
            return;
          }
          const index = parseInt(digitMatch[1], 10) - 1;
          const skill = selectedUnit.skills?.[index];
          const reqUses = skill?.requiredSkillUses || 0;
          if (skill && skill.currentCooldown === 0 && (reqUses === 0 || (selectedUnit.skillUsesCount || 0) >= reqUses)) {
            e.preventDefault();
            handleSelectSkill(skill);
            return;
          }
        }

        // A - Atacar
        if ((code === 'KeyA' || key === 'a') && !selectedUnit.hasAttacked && !isStunned) {
          e.preventDefault();
          setSelectedAction('attack');
          setActiveSkill(null);
          setDamagePreview(null);
          setTargetUnitId(null);
          return;
        }

        // W - Mover
        if ((code === 'KeyW' || key === 'w') && !selectedUnit.hasMoved && !isStunned) {
          e.preventDefault();
          setSelectedAction('move');
          setActiveSkill(null);
          setDamagePreview(null);
          setTargetUnitId(null);
          return;
        }

        // T - Esperar
        if (code === 'KeyT' || key === 't') {
          e.preventDefault();
          handleWaitUnit();
          return;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    currentView,
    phase,
    selectedUnit,
    handleEndPlayerTurn,
    isAnimatingAction,
    damagePreview,
    handleConfirmAttack,
    handleSelectSkill,
    handleWaitUnit,
  ]);

  // Auth gate
  if (!authChecked) {
    return (
      <div className="h-screen w-screen bg-[#10131C] flex items-center justify-center text-[#D4AD65]">
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }
  if (!authUser) {
    return (
      <>
        <AuthScreen
          onAuthenticated={syncUserCloudProgress}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenChangelog={() => setShowChangelog(true)}
        />
        {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}
        {showChangelog && <ChangelogModal onClose={() => setShowChangelog(false)} />}
      </>
    );
  }

  // View Router
  if (currentView === 'level_select') {
    return (
      <>
        <LevelSelect
          progress={progress}
          authUser={authUser}
          onStartAdventure={handleStartNewAdventure}
          onContinueAdventure={handleContinueAdventure}
          onAbandonAdventure={handleAbandonAdventure}
          onChangeParty={() => {
            setCurrentView('party_select');
          }}
          onResetProgress={handleResetProgress}
          onOpenBestiary={() => setShowBestiary(true)}
          onOpenHistory={() => setShowHistory(true)}
          onOpenEquipment={() => setShowEquipment(true)}
          onOpenItemBestiary={() => setShowItemBestiary(true)}
          onOpenBaseUpgrades={() => setShowBaseUpgrades(true)}
          onOpenChangelog={() => setShowChangelog(true)}
          onOpenPets={() => setShowPetsModal(true)}
          onOpenCoupons={() => setShowCouponModal(true)}
          onOpenTrainingMode={() => setShowTrainingModal(true)}
          onOpenClassMissions={() => handleOpenClassMissionsForClass()}
          onOpenWardrobe={() => handleOpenWardrobe()}
          onOpenSkinShop={handleOpenSkinShop}
          onOpenDailyDungeon={() => setShowDailyDungeonModal(true)}
          onOpenClassUnlockQuests={() => setShowClassUnlockQuestsModal(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenSettings={() => setShowSettings(true)}
          onLogout={handleLogout}
        />

        {showSettings && (
          <SettingsModal
            settings={audioSettings}
            onUpdateSettings={(newSets) => setAudioSettings((prev) => ({ ...prev, ...newSets }))}
            onResetProgress={handleResetProgress}
            onClose={() => setShowSettings(false)}
            authUser={authUser}
            onLogout={handleLogout}
          />
        )}

        {showDailyDungeonModal && (
          <DailyDungeonModal
            config={dailyDungeonConfig || generateDailyDungeonConfig()}
            dailyState={progress.dailyDungeon}
            onStartDailyDungeon={handleStartDailyDungeon}
            onClose={() => setShowDailyDungeonModal(false)}
          />
        )}

        {showDailyItemDraft && dailyDungeonConfig && (
          <DailyItemDraftModal
            draftRounds={dailyDungeonConfig.itemDraftRounds || []}
            onConfirmDraft={handleConfirmDailyItemDraft}
            onClose={() => setShowDailyItemDraft(false)}
          />
        )}

        {showTrainingModal && (
          <TrainingModeModal
            onStartTraining={handleStartTraining}
            onClose={() => setShowTrainingModal(false)}
          />
        )}

        {showChangelog && (
          <ChangelogModal onClose={() => setShowChangelog(false)} />
        )}
        {showLeaderboard && (
          <LeaderboardModal currentUsername={authUser.username} onClose={() => setShowLeaderboard(false)} />
        )}
        {showBestiary && (
          <BestiaryModal
            discoveredMonsterIds={progress.discoveredMonsterIds || []}
            discoveredItemIds={progress.discoveredItemIds || []}
            onClose={() => setShowBestiary(false)}
          />
        )}
        {showHistory && (
          <AdventureHistoryModal
            history={progress.adventureHistory || []}
            onClose={() => setShowHistory(false)}
          />
        )}
        {showEquipment && (
          <EquipmentModal
            partyClasses={isDailyMode ? (dailyDungeonConfig?.partyClasses || []) : (progress.activeAdventure?.partyClasses || progress.selectedPartyClasses)}
            unitsState={isDailyMode ? dailyUnitsState : (progress.activeAdventure?.unitsState || progress.unitsState)}
            equipment={isDailyMode ? dailyEquipment : (progress.activeAdventure?.equipment || {})}
            inventory={isDailyMode ? dailyInventory : (progress.activeAdventure?.inventory || [])}
            itemUpgrades={progress.itemUpgrades || {}}
            onEquipItem={isDailyMode ? handleEquipDailyItem : handleEquipItem}
            onUnequipItem={isDailyMode ? handleUnequipDailyItem : handleUnequipItem}
            onClose={() => setShowEquipment(false)}
            isDailyDungeon={isDailyMode}
          />
        )}
        {showItemBestiary && (
          <ItemBestiaryModal
            discoveredItemIds={progress.discoveredItemIds || []}
            itemUpgrades={progress.itemUpgrades || {}}
            gold={progress.gold}
            onUpgradeItem={handleUpgradeItem}
            onClose={() => setShowItemBestiary(false)}
          />
        )}
        {showBaseUpgrades && (
          <BaseUpgradeModal
            gold={progress.gold}
            classUpgrades={progress.classUpgrades || {}}
            generalUpgrades={progress.generalUpgrades || {}}
            itemUpgrades={progress.itemUpgrades || {}}
            discoveredItemIds={progress.discoveredItemIds || []}
            unlockedClasses={progress.unlockedClasses || []}
            onUpgradeClass={handleUpgradeClass}
            onUpgradeGeneral={handleUpgradeGeneral}
            onUpgradeItem={handleUpgradeItem}
            onClose={() => setShowBaseUpgrades(false)}
          />
        )}
        {showPetsModal && (
          <PetModal
            progress={progress}
            onUpdateProgress={(newProgress) => {
              progressRef.current = newProgress;
              setProgress(newProgress);
              savePlayerProgress(newProgress);
            }}
            onClose={() => setShowPetsModal(false)}
          />
        )}
        {showCouponModal && (
          <CouponModal
            isOpen={showCouponModal}
            onClose={() => setShowCouponModal(false)}
            authUser={authUser}
            onRedeemed={(_reward, newGold, newEggs, newClasses) => {
              setProgress((prev) => {
                const next = { ...prev };
                if (typeof newGold === 'number') next.gold = newGold;
                if (Array.isArray(newEggs)) next.eggs = newEggs;
                if (Array.isArray(newClasses)) {
                  next.unlockedClasses = Array.from(new Set([...(prev.unlockedClasses || []), ...newClasses]));
                }
                progressRef.current = next;
                savePlayerProgress(next);
                return next;
              });
            }}
          />
        )}
        {showClassUnlockQuestsModal && (
          <ClassUnlockQuestsModal
            progress={progress}
            onClose={() => setShowClassUnlockQuestsModal(false)}
          />
        )}
        {showClassMissionsModal && (
          <ClassMissionsModal
            progress={progress}
            initialClassKey={classMissionsInitialClass}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenWardrobe={(cKey, skinId) => handleOpenWardrobe(cKey, skinId)}
            onClose={() => {
              setShowClassMissionsModal(false);
              setClassMissionsInitialClass(undefined);
            }}
          />
        )}
        {wardrobeModalState && (
          <Wardrobe3DModal
            progress={progress}
            initialClassKey={wardrobeModalState.classKey}
            initialSkinId={wardrobeModalState.skinId}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenClassMission={(cKey) => handleOpenClassMissionsForClass(cKey)}
            onOpenSkinShop={handleOpenSkinShop}
            onClose={() => setWardrobeModalState(null)}
          />
        )}
        {showSkinShopModal && (
          <SkinShopModal
            progress={progress}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenWardrobe={(cKey, skinId) => handleOpenWardrobe(cKey, skinId)}
            onClose={() => setShowSkinShopModal(false)}
          />
        )}
      </>
    );
  }

  if (currentView === 'party_select') {
    return (
      <>
        <PartySelectionModal
          progress={progress}
          isAdventureActive={Boolean(progress.activeAdventure)}
          initialSelected={progress.activeAdventure?.partyClasses || progress.selectedPartyClasses}
          initialLineages={progress.activeAdventure?.partyLineages || progress.selectedPartyLineages || {}}
          unlockedClasses={progress.unlockedClasses || ['guerreiro', 'arqueiro', 'mago', 'curandeiro']}
          playerGold={progress.gold}
          equippedClassSkins={progress.equippedClassSkins}
          onBuyClass={handleBuyClass}
          onConfirmParty={handleConfirmParty}
          onOpenClassMissions={() => handleOpenClassMissionsForClass()}
          onOpenWardrobe={(cKey) => handleOpenWardrobe(cKey)}
          onClose={() => setCurrentView('level_select')}
        />
        {pendingUnlockLineages.length > 0 && (
          <LineageUnlockCelebrationModal
            lineageIds={pendingUnlockLineages}
            onDismiss={() => setPendingUnlockLineages((prev) => prev.slice(1))}
          />
        )}
        {pendingUnlockClasses.length > 0 && (
          <ClassUnlockModal
            unlockedClasses={pendingUnlockClasses}
            onDismiss={() => setPendingUnlockClasses((prev) => prev.slice(1))}
          />
        )}
        {showClassMissionsModal && (
          <ClassMissionsModal
            progress={progress}
            initialClassKey={classMissionsInitialClass}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenWardrobe={(cKey, skinId) => handleOpenWardrobe(cKey, skinId)}
            onClose={() => {
              setShowClassMissionsModal(false);
              setClassMissionsInitialClass(undefined);
            }}
          />
        )}
        {wardrobeModalState && (
          <Wardrobe3DModal
            progress={progress}
            initialClassKey={wardrobeModalState.classKey}
            initialSkinId={wardrobeModalState.skinId}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenClassMission={(cKey) => handleOpenClassMissionsForClass(cKey)}
            onOpenSkinShop={handleOpenSkinShop}
            onClose={() => setWardrobeModalState(null)}
          />
        )}
        {showSkinShopModal && (
          <SkinShopModal
            progress={progress}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenWardrobe={(cKey, skinId) => handleOpenWardrobe(cKey, skinId)}
            onClose={() => setShowSkinShopModal(false)}
          />
        )}
      </>
    );
  }

  const alliesCount = units.filter((u) => u.faction === 'player' && !u.isDead && !isPowderBarrelUnit(u)).length;
  const enemiesCount = units.filter((u) => u.faction === 'enemy' && !u.isDead).length;

  return (
    <div className="h-screen w-screen bg-[#10131C] text-[#F3F4F8] flex flex-col overflow-hidden font-sans select-none relative">
      <div
        className={`h-full w-full flex flex-col overflow-hidden transition-all ${isVoidColorDrainActive
          ? 'grayscale contrast-125 brightness-90 duration-75'
          : isTimeStopVisualActive
            ? 'sepia-[.35] saturate-150 contrast-110 brightness-95 duration-700'
            : isPrismaticVisualActive
              ? 'saturate-[1.55] contrast-110 brightness-105 duration-500'
              : isGlitchVisualActive
                ? 'hue-rotate-15 saturate-[1.85] contrast-125 duration-150'
                : 'duration-500'
          }`}
      >
        <TopBar
          levelNumber={isTrainingMode ? 9999 : isDailyMode ? 9000 : currentLevel?.id || 1}
          levelName={isTrainingMode ? 'Campo de Treinamento' : isDailyMode ? 'Fase Diária' : currentLevel?.name || 'Fase'}
          turnNumber={turnNumber}
          alliesCount={alliesCount}
          enemiesCount={enemiesCount}
          phase={phase}
          combatSpeed={progress.combatSpeed}
          bossUnit={bossUnit}
          onToggleSpeed={handleToggleSpeed}
          onOpenObjectives={() => setShowObjectives(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenTutorial={() => setShowTutorial(true)}
          onEndTurn={handleEndPlayerTurn}
          onOpenBestiary={() => setShowBestiary(true)}
          onOpenHistory={() => setShowHistory(true)}
          onOpenEquipment={() => setShowEquipment(true)}
          onOpenItemCatalog={() => setShowItemBestiary(true)}
          onOpenBaseUpgrades={() => setShowBaseUpgrades(true)}
          onOpenPets={() => setShowPetsModal(true)}
          onOpenClassMissions={() => setShowClassMissionsModal(true)}
          onOpenRiddle={
            currentLevel?.id === 10 && hasPedestalBeenStruck
              ? () => { setRiddleType('astaroth'); setShowSecretRiddle(true); }
              : currentLevel?.id === 25 && activatedElementalCrystals.length >= 4
                ? () => { setRiddleType('omnimago'); setShowSecretRiddle(true); }
                : undefined
          }
          onSaveAndExit={() => {
            if (isDailyMode) {
              handleExitDailyDungeon();
              return;
            }
            if (isTrainingMode) {
              handleExitTraining();
              return;
            }
            if (currentLevel && units.length > 0) {
              saveLiveBattleState(
                {
                  levelId: currentLevel.id,
                  turnNumber,
                  phase,
                  units,
                  activeBossBanner,
                  waterTornadoActive,
                  waterTornadoCenter,
                },
                true
              );
            }
            setCurrentView('level_select');
          }}
        />

        <div className="flex-1 flex overflow-hidden relative">
          {isTrainingMode && (
            <TrainingBattleHUD
              totalDamage={trainingDamageStats.totalDamage}
              highestHit={trainingDamageStats.highestHit}
              hitCount={trainingDamageStats.hitCount}
              onResetCooldowns={handleResetTrainingCooldowns}
              onHealTeam={handleHealTrainingTeam}
              onResetDummies={handleResetTrainingDummies}
              onExitTraining={handleExitTraining}
              onOpenSkillSelector={() => setShowLiveTrainingSkillPicker(true)}
            />
          )}

          {phase === 'deployment' && (
            <DeploymentBanner
              onStartBattle={handleConfirmDeployment}
              onOpenEquipment={() => setShowEquipment(true)}
            />
          )}

          {/* LEFT: Skills List Panel */}
          <SkillsPanel
            selectedUnit={selectedUnit}
            activeSkill={activeSkill}
            onSelectSkill={handleSelectSkill}
            onClearSkill={() => {
              setActiveSkill(null);
              setDamagePreview(null);
              setTargetUnitId(null);
              setTargetAoEPoint(null);
            }}
            isPlayerTurn={phase === 'player_turn'}
            equippedPet={getPetById(progress.equippedPetId)}
            activePetSkill={activePetSkill}
            onSelectPetSkill={(sk) => {
              setSelectedUnitId(null);
              setSelectedAction('none');
              setActiveSkill(null);
              setActivePetSkill(sk);
            }}
            onClearPetSkill={() => setActivePetSkill(null)}
            turnNumber={turnNumber}
            usedPetSkillIds={usedPetSkillIds}
          />

          {/* CENTER: 3D Tactical Battlefield */}
          <main className="flex-1 flex items-center justify-center p-0 md:p-2 overflow-hidden relative w-full h-full">
            {currentLevel?.id === 110 && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-950/90 border border-amber-500/80 backdrop-blur-md shadow-lg shadow-amber-900/60 text-amber-200 text-xs font-bold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                ⏳ Ponteiros de Cronos: Fique dentro da área dos ponteiros! Heróis fora ao fim do turno do boss serão atordoados.
              </div>
            )}
            {hoveredTile && currentLevel?.id === 110 && !grid[hoveredTile.y]?.[hoveredTile.x]?.corruptionTurns && !grid[hoveredTile.y]?.[hoveredTile.x]?.borderFire ? (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md border shadow-md transition-all">
                {grid[hoveredTile.y]?.[hoveredTile.x]?.isClockHandZone ? (
                  <div className="flex items-center gap-1.5 text-emerald-300 bg-emerald-950/90 border border-emerald-500/70 px-3 py-1 rounded-full">
                    <span>🛡️</span>
                    <span>Área dos Ponteiros (SEGURO contra Estase Temporal)</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-amber-300 bg-amber-950/90 border border-amber-500/70 px-3 py-1 rounded-full">
                    <span>⚠️</span>
                    <span>Fora dos Ponteiros (PERIGO: Heróis fora dos ponteiros ao fim do turno do boss serão ATORDOADOS!)</span>
                  </div>
                )}
              </div>
            ) : null}
            {hoveredTile && grid[hoveredTile.y]?.[hoveredTile.x]?.corruptionTurns ? (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950/90 border border-purple-500/60 backdrop-blur-md shadow-lg shadow-purple-900/50 text-purple-200 text-xs font-semibold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
                Poça de Corrupção ({grid[hoveredTile.y][hoveredTile.x].corruptionTurns} turnos restantes) - 10% Vida Máxima de Dano Verdadeiro
              </div>
            ) : null}
            {hoveredTile && grid[hoveredTile.y]?.[hoveredTile.x]?.antiHealPermanent ? (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-950/95 border border-purple-500/80 backdrop-blur-md shadow-lg shadow-purple-950/80 text-purple-200 text-xs font-semibold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
                ☠️ Solo Maldito: Personagens sobre esta casa NÃO PODEM SER CURADOS!
              </div>
            ) : null}
            {hoveredTile && grid[hoveredTile.y]?.[hoveredTile.x]?.borderFire ? (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-950/95 border border-orange-500/80 backdrop-blur-md shadow-lg shadow-orange-950/80 text-orange-200 text-xs font-semibold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-400"></span>
                🔥 Chamas da Borda: 10% da Vida Máxima ao iniciar o turno aqui!
              </div>
            ) : null}
            {units.some((u) => u.faction === 'player' && !u.isDead && (u.overclockActionsLeft || 0) > 0) && (() => {
              const overclockUnit = units.find((u) => u.faction === 'player' && !u.isDead && (u.overclockActionsLeft || 0) > 0);
              const left = overclockUnit?.overclockActionsLeft || 0;
              const storedHits = (overclockUnit?.overclockStoredMarks || []).reduce((sum, m) => sum + m.hits, 0);
              return (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-4 py-1.5 rounded-full bg-fuchsia-950/95 border border-pink-400/90 backdrop-blur-md shadow-lg shadow-fuchsia-900/80 text-pink-100 text-xs font-bold animate-pulse">
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-400"></span>
                  ⚡ OVERCLOCK 0 FPS: {left} {left === 1 ? 'ação AWAKENED restante' : 'ações AWAKENED restantes'}
                  {storedHits > 0 ? ` • 💥 ${storedHits} ${storedHits === 1 ? 'golpe acumulado' : 'golpes acumulados'} p/ Detonação!` : ' — Ataque para acumular a Detonação 0 FPS!'}
                </div>
              );
            })()}
            {currentLevel?.id === 50 && (() => {
              const malakor = units.find((u) => isMalakorBoss(u) && !u.isDead);
              if (!malakor) return null;
              const eraCfg = MALAKOR_ERAS[getMalakorCurrentEra(malakor)];
              const activeOrbs = units.filter((u) => isMalakorEraOrb(u) && !u.isDead).length;
              const hasSupernova = Boolean(malakor.malakorSupernovaCharging);
              const hasSeal = units.some((u) => u.faction === 'player' && !u.isDead && (u.malakorJudgmentSealTurns || 0) > 0);
              const hasChaos = grid.some((row) => row.some((c) => (c.malakorChaosTileTurns || 0) > 0));
              return (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1A0B14]/95 border border-[#EF4444]/85 backdrop-blur-md shadow-lg shadow-red-950/80 text-white text-xs font-bold">
                  <span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: eraCfg.accentColor }}></span>
                  <span style={{ color: eraCfg.accentColor }}>👑 {eraCfg.shortLabel}</span>
                  <span className="text-[#FDE047]">• 🔮 Orbes: {activeOrbs}/{MALAKOR_MAX_ACTIVE_ORBS}</span>
                  {hasSupernova && <span className="text-[#34D399] font-black animate-pulse">• ☀️ SUPERNOVA: Esconda-se atrás dos Pilares!</span>}
                  {!hasSupernova && hasSeal && <span className="text-[#FACC15] font-black animate-pulse">• ⚖️ SELO DO JUÍZO: Junte aliados em 3×3!</span>}
                  {!hasSupernova && !hasSeal && hasChaos && <span className="text-[#FCA5A5] font-black animate-pulse">• ♟️ XADREZ DO CAOS: Pise fora das casas marcadas!</span>}
                </div>
              );
            })()}
            {currentLevel?.id === 210 && grid.some((row) => row.some((c) => c.kernelNullTurns && c.kernelNullTurns > 0)) && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-950/95 border border-cyan-400/80 backdrop-blur-md shadow-lg shadow-blue-900/80 text-cyan-100 text-xs font-bold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                💀 KERNEL PANIC (BSOD): Fique nas ilhas verdes (Modo de Segurança) ou destrua o Terminal (350 HP) para desligar o BSOD e Atordoar o Null-0!
              </div>
            )}
            {hoveredTile && grid[hoveredTile.y]?.[hoveredTile.x]?.kernelNullTurns ? (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-950/95 border border-blue-400/80 backdrop-blur-md shadow-lg shadow-blue-900/80 text-blue-100 text-xs font-semibold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
                💀 Zona Nula BSOD ({grid[hoveredTile.y][hoveredTile.x].kernelNullTurns}T): Bloqueia curas e causa Dano Verdadeiro crescente (12% → 18% HP Máx) ao fim do turno!
              </div>
            ) : null}
            {hoveredTile && grid[hoveredTile.y]?.[hoveredTile.x]?.kernelSafeModeTurns ? (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/95 border border-emerald-400/80 backdrop-blur-md shadow-lg shadow-emerald-900/80 text-emerald-200 text-xs font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                🛡️ Modo de Segurança ({grid[hoveredTile.y][hoveredTile.x].kernelSafeModeTurns}T): Protegido contra o dano e bloqueio de cura do Kernel Panic!
              </div>
            ) : null}
            {hoveredTile && grid[hoveredTile.y]?.[hoveredTile.x]?.obstacle === 'time_portal' ? (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 pointer-events-none z-20 flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-950/95 border border-red-500/80 backdrop-blur-md shadow-lg shadow-red-900/60 text-red-200 text-xs font-bold animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400"></span>
                🌀 Ruptura no Tempo: Mova qualquer personagem até este Portal Vermelho para adentrar as 10 Fases Secretas do Tempo!
              </div>
            ) : null}
            <BoardRenderer3D
              ref={boardRef}
              grid={grid}
              units={units}
              selectedUnit={selectedUnit}
              reachableTiles={reachableTiles}
              attackableTiles={attackableTiles}
              aoeTiles={aoeTiles}
              deploymentZone={
                currentLevel?.deploymentZone
                  ? currentLevel.deploymentZone.filter(
                    (pt) => !grid[pt.y] || grid[pt.y][pt.x]?.obstacle === 'none'
                  )
                  : []
              }
              phase={phase}
              floatingNumbers={floatingNumbers}
              onTileClick={handleTileClick}
              onTileHover={(x, y) => setHoveredTile(y === null ? null : { x, y })}
              hoveredTile={hoveredTile}
              activeSkill={activeSkill || undefined}
              levelId={isTrainingMode || isDailyMode ? undefined : currentLevel?.id}
              onStage5GlitchClick={handleStage5GlitchClick}
            />
          </main>

          {/* RIGHT: Unit Status & Movement / Actions Panel (Desktop lg+) */}
          <SidePanel
            selectedUnit={selectedUnit}
            selectedAction={selectedAction}
            activeSkill={activeSkill}
            units={units}
            attackableTiles={attackableTiles}
            onTargetTile={(tx, ty) => handleTileClick(tx, ty)}
            onSelectAction={(act) => {
              setSelectedAction(act);
              setActiveSkill(null);
              setDamagePreview(null);
              setTargetUnitId(null);
            }}
            onWaitUnit={handleWaitUnit}
            onCancelSelection={() => {
              setSelectedUnitId(null);
              setSelectedAction('none');
              setActiveSkill(null);
              setDamagePreview(null);
              setTargetUnitId(null);
            }}
            isPlayerTurn={phase === 'player_turn'}
            turnNumber={turnNumber}
          />

          {/* MOBILE HUD (< lg screen controls) */}
          <MobileBattleHUD
            selectedUnit={selectedUnit}
            selectedAction={selectedAction}
            activeSkill={activeSkill}
            units={units}
            attackableTiles={attackableTiles}
            onTargetTile={(tx, ty) => handleTileClick(tx, ty)}
            phase={phase}
            turnNumber={turnNumber}
            onSelectAction={(act) => {
              setSelectedAction(act);
              setActiveSkill(null);
              setDamagePreview(null);
              setTargetUnitId(null);
            }}
            onSelectSkill={handleSelectSkill}
            onClearSkill={() => {
              setActiveSkill(null);
              setDamagePreview(null);
              setTargetUnitId(null);
              setTargetAoEPoint(null);
            }}
            onWaitUnit={handleWaitUnit}
            onCancelSelection={() => {
              setSelectedUnitId(null);
              setSelectedAction('none');
              setActiveSkill(null);
              setDamagePreview(null);
              setTargetUnitId(null);
            }}
            onEndTurn={handleEndPlayerTurn}
            equippedPet={getPetById(progress.equippedPetId)}
            activePetSkill={activePetSkill}
            onSelectPetSkill={(sk) => {
              setSelectedUnitId(null);
              setSelectedAction('none');
              setActiveSkill(null);
              setActivePetSkill(sk);
            }}
            onClearPetSkill={() => setActivePetSkill(null)}
            usedPetSkillIds={usedPetSkillIds}
          />
        </div>

        {damagePreview && (
          <ActionPreviewModal
            preview={damagePreview}
            turnNumber={turnNumber}
            onConfirm={handleConfirmAttack}
            onCancel={() => {
              setDamagePreview(null);
              setTargetUnitId(null);
              setTargetAoEPoint(null);
            }}
          />
        )}
        {showObjectives && currentLevel && <ObjectivesModal level={currentLevel} onClose={() => setShowObjectives(false)} />}
        {showSettings && (
          <SettingsModal
            settings={audioSettings}
            onUpdateSettings={(newSets) => setAudioSettings((prev) => ({ ...prev, ...newSets }))}
            onResetProgress={handleResetProgress}
            onClose={() => setShowSettings(false)}
          />
        )}
        {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}
        {showSecretRiddle && (
          <SecretRiddleModal
            isOpen={showSecretRiddle}
            onClose={() => setShowSecretRiddle(false)}
            riddleType={riddleType}
          />
        )}
        {activeBossBanner && (
          <BossIntroBanner
            bossName={activeBossBanner.name}
            subtitle={activeBossBanner.subtitle}
            phaseNumber={activeBossBanner.phase}
            onDismiss={() => setActiveBossBanner(null)}
          />
        )}

        {pendingStatChoices.length > 0 && (
          <StatChoiceModal
            key={`${pendingStatChoices[0].unit.id}-stat-${pendingStatChoices[0].newLevel}-${pendingStatChoices.length}`}
            unit={pendingStatChoices[0].unit}
            newLevel={pendingStatChoices[0].newLevel}
            onChooseStat={handleChooseStat}
            partyClasses={progress.activeAdventure?.partyClasses || progress.selectedPartyClasses}
            partyLineages={progress.activeAdventure?.partyLineages || progress.selectedPartyLineages}
            equippedClassSkins={progress.equippedClassSkins}
            queueRemaining={pendingStatChoices.length}
          />
        )}

        {pendingStatChoices.length === 0 && currentSkillChoiceUnit && (
          <SkillChoiceModal
            key={`${currentSkillChoiceUnit.id}-skill-${currentSkillChoiceUnit.level}-${pendingSkillChoices.length}`}
            unit={currentSkillChoiceUnit}
            unlockedClassSkillIds={progress.unlockedClassSkillIds || []}
            onChooseSkill={handleLearnOrEvolveSkill}
            onSkip={() => setPendingSkillChoices((prev) => prev.slice(1))}
            partyClasses={progress.activeAdventure?.partyClasses || progress.selectedPartyClasses}
            partyLineages={progress.activeAdventure?.partyLineages || progress.selectedPartyLineages}
            equippedClassSkins={progress.equippedClassSkins}
            queueRemaining={pendingSkillChoices.length}
          />
        )}

        {pendingStatChoices.length === 0 && pendingSkillChoices.length === 0 && pendingUnlockClasses.length > 0 && (
          <ClassUnlockModal
            unlockedClasses={pendingUnlockClasses}
            onDismiss={() => setPendingUnlockClasses((prev) => prev.slice(1))}
          />
        )}

        {pendingStatChoices.length === 0 &&
          pendingSkillChoices.length === 0 &&
          pendingUnlockClasses.length === 0 &&
          pendingLootItems &&
          pendingLootItems.length > 0 && (
            <ItemLootModal
              items={pendingLootItems}
              levelNumber={currentLevel?.id || 1}
              onSelectItem={handleSelectLootItem}
              onOpenInventory={() => setShowEquipment(true)}
            />
          )}

        {(phase === 'victory' || phase === 'defeat') &&
          currentLevel &&
          !showDailyItemDraft &&
          pendingStatChoices.length === 0 &&
          pendingSkillChoices.length === 0 &&
          pendingUnlockClasses.length === 0 &&
          !pendingLootItems && (
            <VictoryDefeatModal
              isVictory={phase === 'victory'}
              levelNumber={isDailyMode ? 9000 : currentLevel.id}
              isDailyDungeon={isDailyMode}
              summary={
                victorySummary || {
                  xpGained: currentLevel.rewards.xpPerUnit,
                  goldGained: currentLevel.rewards.gold,
                  survivingUnits: [],
                  levelUps: [],
                }
              }
              hasNextLevel={
                !isDailyMode &&
                (currentLevel.id < LEVELS.length ||
                  (currentLevel.id >= 101 && currentLevel.id <= 110) ||
                  (currentLevel.id >= 201 && currentLevel.id <= 210))
              }
              playerGold={progress.gold}
              unlockedClassesCount={progress.unlockedClasses?.length || 4}
              onNextLevel={() =>
                startLevel(currentLevel.id === 110 ? 2 : currentLevel.id === 210 ? 16 : currentLevel.id + 1)
              }
              onRetry={isDailyMode ? handleStartDailyDungeon : handleStartNewAdventure}
              onGoToMenu={() => { if (isDailyMode) { handleExitDailyDungeon(); } else { setCurrentView('level_select'); } }}
            />
          )}

        {/* Global Modals accessible anytime */}
        {showBestiary && (
          <BestiaryModal
            discoveredMonsterIds={progress.discoveredMonsterIds || []}
            discoveredItemIds={progress.discoveredItemIds || []}
            onClose={() => setShowBestiary(false)}
          />
        )}
        {showHistory && (
          <AdventureHistoryModal
            history={progress.adventureHistory || []}
            onClose={() => setShowHistory(false)}
          />
        )}
        {showEquipment && (
          <EquipmentModal
            partyClasses={isDailyMode ? (dailyDungeonConfig?.partyClasses || []) : (progress.activeAdventure?.partyClasses || progress.selectedPartyClasses)}
            unitsState={isDailyMode ? dailyUnitsState : (progress.activeAdventure?.unitsState || progress.unitsState)}
            equipment={isDailyMode ? dailyEquipment : (progress.activeAdventure?.equipment || {})}
            inventory={isDailyMode ? dailyInventory : (progress.activeAdventure?.inventory || [])}
            itemUpgrades={progress.itemUpgrades || {}}
            onEquipItem={isDailyMode ? handleEquipDailyItem : handleEquipItem}
            onUnequipItem={isDailyMode ? handleUnequipDailyItem : handleUnequipItem}
            onClose={() => setShowEquipment(false)}
            isDailyDungeon={isDailyMode}
          />
        )}
        {showItemBestiary && (
          <ItemBestiaryModal
            discoveredItemIds={progress.discoveredItemIds || []}
            itemUpgrades={progress.itemUpgrades || {}}
            gold={progress.gold}
            onUpgradeItem={handleUpgradeItem}
            onClose={() => setShowItemBestiary(false)}
          />
        )}
        {showBaseUpgrades && (
          <BaseUpgradeModal
            gold={progress.gold}
            classUpgrades={progress.classUpgrades || {}}
            generalUpgrades={progress.generalUpgrades || {}}
            itemUpgrades={progress.itemUpgrades || {}}
            discoveredItemIds={progress.discoveredItemIds || []}
            unlockedClasses={progress.unlockedClasses || []}
            onUpgradeClass={handleUpgradeClass}
            onUpgradeGeneral={handleUpgradeGeneral}
            onUpgradeItem={handleUpgradeItem}
            onClose={() => setShowBaseUpgrades(false)}
          />
        )}
        {showPetsModal && (
          <PetModal
            progress={progress}
            onUpdateProgress={(newProgress) => {
              progressRef.current = newProgress;
              setProgress(newProgress);
              savePlayerProgress(newProgress);
            }}
            onClose={() => setShowPetsModal(false)}
          />
        )}
        {showClassMissionsModal && (
          <ClassMissionsModal
            progress={progress}
            initialClassKey={classMissionsInitialClass}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenWardrobe={(cKey, skinId) => handleOpenWardrobe(cKey, skinId)}
            onClose={() => {
              setShowClassMissionsModal(false);
              setClassMissionsInitialClass(undefined);
            }}
          />
        )}
        {wardrobeModalState && (
          <Wardrobe3DModal
            progress={progress}
            initialClassKey={wardrobeModalState.classKey}
            initialSkinId={wardrobeModalState.skinId}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenClassMission={(cKey) => handleOpenClassMissionsForClass(cKey)}
            onOpenSkinShop={handleOpenSkinShop}
            onClose={() => setWardrobeModalState(null)}
          />
        )}
        {showSkinShopModal && (
          <SkinShopModal
            progress={progress}
            onUpdateProgress={handleUpdateProgressWithSkins}
            onOpenWardrobe={(cKey, skinId) => handleOpenWardrobe(cKey, skinId)}
            onClose={() => setShowSkinShopModal(false)}
          />
        )}
        {isTrainingMode && showLiveTrainingSkillPicker && (
          <TrainingSkillPickerModal
            classNameKey={
              selectedUnit?.faction === 'player'
                ? selectedUnit.className
                : units.find((u) => u.faction === 'player')?.className || 'guerreiro'
            }
            initialSkillsByClass={
              units
                .filter((u) => u.faction === 'player')
                .reduce((acc, u) => {
                  const def = CLASS_DEFINITIONS[u.className];
                  acc[u.className] = u.skills
                    .filter((s) => s.id !== def?.baseSkillId)
                    .map((s) => s.id);
                  return acc;
                }, {} as Record<string, string[]>)
            }
            heroLevel={trainingConfig?.heroLevel || 10}
            allTeamClasses={units.filter((u) => u.faction === 'player').map((u) => u.className)}
            onSaveSkills={handleSaveLiveTrainingSkills}
            onClose={() => setShowLiveTrainingSkillPicker(false)}
          />
        )}
        {showDailyItemDraft && dailyDungeonConfig && (
          <DailyItemDraftModal
            draftRounds={dailyDungeonConfig.itemDraftRounds || []}
            onConfirmDraft={handleConfirmDailyItemDraft}
            onClose={() => setShowDailyItemDraft(false)}
          />
        )}
      </div>

      {isVoidTextBannerActive && (
        <div className="fixed inset-0 z-[150] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity">
          <div className="relative flex flex-col items-center gap-3 animate-pulse">
            <span
              className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-[0.15em] text-[#C77DFF] select-none"
              style={{
                textShadow:
                  '0 0 20px rgba(168, 85, 247, 0.95), 0 0 45px rgba(147, 51, 234, 0.85), 0 0 80px rgba(88, 28, 135, 0.9), 0 4px 12px rgba(0, 0, 0, 0.95)',
              }}
            >
              O MUNDO PERDE AS CORES...
            </span>
            <div className="h-1 w-64 sm:w-96 rounded-full bg-gradient-to-r from-transparent via-[#A855F7] to-transparent shadow-[0_0_20px_#A855F7]" />
          </div>
        </div>
      )}

      {isTimeStopBannerActive && (
        <div className="fixed inset-0 z-[150] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity bg-black/35 backdrop-blur-[1.5px]">
          <div className="relative flex flex-col items-center gap-5">
            {/* Relógio Astral Animado na Tela */}
            <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-[#FBBF24]/80 shadow-[0_0_50px_rgba(245,158,11,0.75)] animate-[spin_10s_linear_infinite]" />
              <div className="absolute inset-2 rounded-full border-2 border-dashed border-[#EF4444]/80 animate-[spin_6s_linear_infinite_reverse]" />
              <svg viewBox="0 0 120 120" className="w-32 h-32 sm:w-40 sm:h-40 drop-shadow-[0_0_18px_rgba(239,68,68,0.85)]">
                <circle cx="60" cy="60" r="52" fill="rgba(16,19,28,0.85)" stroke="#FBBF24" strokeWidth="2.5" />
                <circle cx="60" cy="60" r="44" fill="none" stroke="rgba(220,38,38,0.55)" strokeWidth="1.2" strokeDasharray="3 4" />
                {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                  <line
                    key={deg}
                    x1="60"
                    y1="11"
                    x2="60"
                    y2="17"
                    stroke="#FDE68A"
                    strokeWidth={deg % 90 === 0 ? '3' : '1.5'}
                    transform={`rotate(${deg} 60 60)`}
                  />
                ))}
                {/* Ponteiro das Horas (Preto/Dourado) */}
                <line
                  x1="60"
                  y1="60"
                  x2="60"
                  y2="30"
                  stroke="#FBBF24"
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="origin-[60px_60px] animate-[spin_8s_linear_infinite]"
                />
                {/* Ponteiro dos Minutos (Vermelho Carmesim) */}
                <line
                  x1="60"
                  y1="60"
                  x2="60"
                  y2="20"
                  stroke="#EF4444"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  className="origin-[60px_60px] animate-[spin_3s_linear_infinite]"
                />
                <circle cx="60" cy="60" r="4.5" fill="#FBBF24" stroke="#DC2626" strokeWidth="1.5" />
              </svg>
            </div>
            <span
              className="text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-[0.14em] text-[#FDE68A] select-none"
              style={{
                textShadow:
                  '0 0 20px rgba(245, 158, 11, 0.95), 0 0 45px rgba(220, 38, 38, 0.85), 0 0 80px rgba(153, 27, 27, 0.9), 0 4px 12px rgba(0, 0, 0, 0.95)',
              }}
            >
              O TEMPO SE CURVA AO MEU COMPASSO...
            </span>
            <div className="h-1 w-72 sm:w-[28rem] rounded-full bg-gradient-to-r from-transparent via-[#EF4444] to-transparent shadow-[0_0_20px_#EF4444]" />
          </div>
        </div>
      )}

      {isPrismaticBannerActive && (
        <div className="fixed inset-0 z-[150] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity bg-[#0D051A]/40 backdrop-blur-[1.5px]">
          <div className="relative flex flex-col items-center gap-5">
            {/* Mandala Tetra-Elemental Animada na Tela */}
            <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-[#D946EF]/80 shadow-[0_0_55px_rgba(217,70,239,0.75)] animate-[spin_9s_linear_infinite]" />
              <div className="absolute inset-2 rounded-full border-2 border-dashed border-[#38BDF8]/80 animate-[spin_5s_linear_infinite_reverse]" />
              <svg viewBox="0 0 120 120" className="w-32 h-32 sm:w-40 sm:h-40 drop-shadow-[0_0_20px_rgba(217,70,239,0.9)]">
                <circle cx="60" cy="60" r="50" fill="rgba(16,8,30,0.85)" stroke="#E879F9" strokeWidth="2" />
                <polygon
                  points="60,12 108,60 60,108 12,60"
                  fill="none"
                  stroke="rgba(232,121,249,0.6)"
                  strokeWidth="1.6"
                  className="origin-[60px_60px] animate-[spin_12s_linear_infinite]"
                />
                <polygon
                  points="26,26 94,26 94,94 26,94"
                  fill="none"
                  stroke="rgba(56,189,248,0.5)"
                  strokeWidth="1.3"
                  className="origin-[60px_60px] animate-[spin_8s_linear_infinite_reverse]"
                />
                {/* 4 Orbes Elementais (Fogo, Gelo, Raio, Vento) */}
                <g className="origin-[60px_60px] animate-[spin_4s_linear_infinite]">
                  <circle cx="60" cy="14" r="7.5" fill="#FF5722" stroke="#FED7AA" strokeWidth="1.5" />
                  <circle cx="106" cy="60" r="7.5" fill="#06B6D4" stroke="#CFFAFE" strokeWidth="1.5" />
                  <circle cx="60" cy="106" r="7.5" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.5" />
                  <circle cx="14" cy="60" r="7.5" fill="#14B8A6" stroke="#CCFBF1" strokeWidth="1.5" />
                </g>
                {/* Núcleo Prismático */}
                <circle cx="60" cy="60" r="14" fill="rgba(217,70,239,0.35)" stroke="#F0ABFC" strokeWidth="2" />
                <circle cx="60" cy="60" r="6.5" fill="#FFFFFF" />
              </svg>
            </div>
            <span className="text-xs sm:text-sm font-black uppercase tracking-[0.28em] text-[#F0ABFC]">
              ✦ APOCALIPSE PRISMÁTICO ✦
            </span>
            <span
              className="text-2xl sm:text-5xl md:text-6xl font-black uppercase tracking-[0.12em] text-[#FDF4FF] select-none max-w-4xl"
              style={{
                textShadow:
                  '0 0 18px rgba(217, 70, 239, 0.95), 0 0 40px rgba(6, 182, 212, 0.85), 0 0 75px rgba(255, 87, 34, 0.8), 0 4px 12px rgba(0, 0, 0, 0.95)',
              }}
            >
              FOGO, GELO, VENTO E RAIO... CURVEM-SE À CONVERGÊNCIA!
            </span>
            <div className="h-1.5 w-72 sm:w-[30rem] rounded-full bg-gradient-to-r from-[#FF5722] via-[#FACC15] via-[#06B6D4] to-[#14B8A6] shadow-[0_0_24px_rgba(217,70,239,0.9)]" />
          </div>
        </div>
      )}

      {isShinobiUltBannerActive && (
        <div
          className="fixed inset-0 z-[150] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity bg-[#040814]/55 backdrop-blur-[1.5px]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(6,182,212,0.08) 0px, rgba(6,182,212,0.08) 1px, transparent 1px, transparent 4px)',
          }}
        >
          <div className="relative flex flex-col items-center gap-4">
            {/* Retícula Cyber 0-FPS Quebrada (Diamante + Split Cromático) */}
            <div className="relative w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center">
              <div className="absolute inset-2 rotate-45 border-2 border-[#22D3EE]/85 shadow-[0_0_45px_rgba(34,211,238,0.75)] animate-pulse" />
              <div className="absolute inset-4 -rotate-12 border-2 border-dashed border-[#EC4899]/85 shadow-[0_0_35px_rgba(236,72,153,0.75)]" />
              <svg viewBox="0 0 120 120" className="w-32 h-32 sm:w-40 sm:h-40 drop-shadow-[0_0_20px_rgba(6,182,212,0.9)]">
                {/* Moldura Octogonal Cyber */}
                <polygon
                  points="36,10 84,10 110,36 110,84 84,110 36,110 10,84 10,36"
                  fill="rgba(4,10,24,0.88)"
                  stroke="#06B6D4"
                  strokeWidth="2.5"
                />
                {/* Split Cromático Interno */}
                <polygon
                  points="62,18 102,60 62,102 22,60"
                  fill="none"
                  stroke="#EC4899"
                  strokeWidth="1.8"
                  opacity="0.85"
                />
                <polygon
                  points="58,18 98,60 58,102 18,60"
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="1.8"
                  opacity="0.9"
                />
                {/* Barras de Scanline Glitch */}
                <rect x="20" y="34" width="32" height="3" fill="#22D3EE" opacity="0.85" />
                <rect x="68" y="38" width="32" height="3" fill="#EC4899" opacity="0.85" />
                <rect x="24" y="81" width="28" height="3" fill="#EC4899" opacity="0.85" />
                <rect x="66" y="77" width="34" height="3" fill="#22D3EE" opacity="0.85" />
                {/* Núcleo 0 FPS */}
                <rect x="34" y="47" width="52" height="26" rx="3" fill="rgba(236,72,153,0.22)" stroke="#F472B6" strokeWidth="1.6" />
                <text
                  x="60"
                  y="65"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="15"
                  fontWeight="900"
                  fontFamily="monospace"
                  letterSpacing="1"
                >
                  0 FPS
                </text>
              </svg>
            </div>
            <span className="text-xs sm:text-sm font-black font-mono uppercase tracking-[0.26em] text-[#67E8F9]">
              ⚡ OVERCLOCK 0 FPS // RUPTURA DO SISTEMA ⚡
            </span>
            <span
              className="text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-[0.11em] text-white select-none max-w-4xl"
              style={{
                textShadow:
                  '3px 0 0 rgba(6, 182, 212, 0.95), -3px 0 0 rgba(236, 72, 153, 0.95), 0 0 38px rgba(34, 211, 238, 0.85), 0 4px 14px rgba(0, 0, 0, 0.95)',
              }}
            >
              TAXA DE QUADROS EM ZERO... ENTRE UM FRAME E OUTRO, VOCÊ JÁ CAIU!
            </span>
            <div className="h-1.5 w-72 sm:w-[30rem] rounded-full bg-gradient-to-r from-[#22D3EE] via-[#FFFFFF] to-[#EC4899] shadow-[0_0_24px_rgba(34,211,238,0.9)]" />
          </div>
        </div>
      )}

      {malakorEraBanner && (
        <div className="fixed inset-0 z-[155] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity bg-[#0B0410]/65 backdrop-blur-[2px]">
          <div
            className="relative flex flex-col items-center gap-3 px-8 py-6 rounded-2xl border-2 bg-[#120714]/92 max-w-2xl"
            style={{
              borderColor: malakorEraBanner.accentColor,
              boxShadow: `0 0 70px ${malakorEraBanner.accentColor}88`,
            }}
          >
            <span
              className="text-xs sm:text-sm font-black uppercase tracking-[0.26em]"
              style={{ color: malakorEraBanner.accentColor }}
            >
              👑 {malakorEraBanner.title} 👑
            </span>
            <span
              className="text-2xl sm:text-4xl font-black uppercase tracking-[0.09em] text-white select-none"
              style={{
                textShadow: `0 0 24px ${malakorEraBanner.accentColor}, 0 4px 12px rgba(0,0,0,0.95)`,
              }}
            >
              {malakorEraBanner.quote}
            </span>
            <span className="text-xs sm:text-sm text-[#E2E8F0] font-semibold">
              {malakorEraBanner.subtitle} • Intercepte os Orbes das Eras (300 Dano Verdadeiro fixo em Malakor)!
            </span>
            <div
              className="h-1 w-64 sm:w-96 rounded-full"
              style={{ background: `linear-gradient(90deg, transparent, ${malakorEraBanner.accentColor}, transparent)` }}
            />
          </div>
        </div>
      )}

      {isBsodBannerActive && (
        <div className="fixed inset-0 z-[155] pointer-events-none flex flex-col items-center justify-center px-6 text-left animate-fade-in transition-opacity bg-[#001871]/82 backdrop-blur-[2px]">
          <div className="relative flex flex-col gap-3 bg-[#0028A8]/95 border-2 border-[#38BDF8] px-8 py-6 rounded-xl shadow-[0_0_75px_rgba(56,189,248,0.85)] max-w-xl font-mono text-white">
            <div className="flex items-center gap-4">
              <span className="text-5xl sm:text-6xl font-black text-[#BAE6FD] select-none">:(</span>
              <div className="flex flex-col">
                <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.22em] text-[#7DD3FC]">
                  STOP CODE: KERNEL_PANIC_0x000000FF
                </span>
                <span
                  className="text-xl sm:text-3xl font-black uppercase tracking-[0.08em] text-white select-none"
                  style={{
                    textShadow: '2px 0 0 rgba(56, 189, 248, 0.9), -2px 0 0 rgba(236, 72, 153, 0.85)',
                  }}
                >
                  ERRO FATAL DO TABULEIRO
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#E0F2FE] leading-relaxed">
              O <span className="font-black text-[#F472B6]">Núcleo Null-0</span> desligou 75% da arena em <span className="font-bold text-[#7DD3FC]">Zona Nula</span> (sem cura + Dano Verdadeiro crescente ao fim do turno). Corra para as <span className="font-bold text-[#34D399]">Ilhas de Modo de Segurança</span> ou destrua o <span className="font-bold text-[#67E8F9]">Terminal de Reinicialização (350 HP)</span> para reiniciar o sistema e Atordoar o chefe!
            </p>
            <div className="h-1 w-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#34D399] to-[#38BDF8]" />
          </div>
        </div>
      )}

      {isGlitchRiftBannerActive && (
        <div className="fixed inset-0 z-[150] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity bg-fuchsia-950/35 backdrop-blur-[2px]">
          <div className="relative flex flex-col items-center gap-3 animate-pulse bg-[#090D1A]/95 border-2 border-[#06B6D4] px-8 py-6 rounded-2xl shadow-[0_0_65px_rgba(236,72,153,0.7)]">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.25em] text-[#22D3EE]">
              ⚡ ERRO CRÍTICO 0x05 — LIMITE DO MAPA ROMPIDO ⚡
            </span>
            <span
              className="text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-[0.12em] text-[#EC4899] select-none"
              style={{
                textShadow:
                  '3px 0 0 rgba(6, 182, 212, 0.95), -3px 0 0 rgba(236, 72, 153, 0.95), 0 0 35px rgba(236, 72, 153, 0.85)',
              }}
            >
              Ruptura do Código Detectada
            </span>
            <p className="text-xs sm:text-sm text-[#BAE6FD] font-semibold max-w-md">
              Você tocou o pixel corrompido fora do mapa! Entrando nos 10 Setores Secretos do Glitch... Derrote o <span className="text-[#EC4899] font-black">Núcleo Null-0</span> para despertar o <span className="text-[#22D3EE] font-black">Shinobi da Ruptura</span>!
            </p>
            <div className="h-1 w-64 sm:w-96 rounded-full bg-gradient-to-r from-[#06B6D4] via-[#EC4899] to-[#06B6D4] shadow-[0_0_20px_#EC4899]" />
          </div>
        </div>
      )}

      {isTimeRiftBannerActive && (
        <div className="fixed inset-0 z-[150] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity bg-red-950/25 backdrop-blur-[2px]">
          <div className="relative flex flex-col items-center gap-3 animate-pulse bg-[#10131C]/90 border-2 border-[#EF4444] px-8 py-6 rounded-2xl shadow-[0_0_60px_rgba(239,68,68,0.65)]">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.25em] text-[#FBBF24]">
              ⏳ ANOMALIA CRONOLÓGICA DETECTADA ⏳
            </span>
            <span
              className="text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-[0.12em] text-[#EF4444] select-none"
              style={{
                textShadow:
                  '0 0 20px rgba(239, 68, 68, 0.95), 0 0 45px rgba(220, 38, 38, 0.85), 0 0 80px rgba(153, 27, 27, 0.9), 0 4px 12px rgba(0, 0, 0, 0.95)',
              }}
            >
              Uma ruptura no tempo foi criada
            </span>
            <p className="text-xs sm:text-sm text-[#FCA5A5] font-semibold max-w-md">
              Um portal vermelho surgiu no centro do campo de batalha! Entre nele com qualquer personagem para acessar as 10 Fases Secretas do Tempo.
            </p>
            <div className="h-1 w-64 sm:w-96 rounded-full bg-gradient-to-r from-transparent via-[#EF4444] to-transparent shadow-[0_0_20px_#EF4444]" />
          </div>
        </div>
      )}

      {isClockHandBannerActive && (
        <div className="fixed inset-0 z-[150] pointer-events-none flex flex-col items-center justify-center px-6 text-center animate-fade-in transition-opacity bg-amber-950/30 backdrop-blur-[2px]">
          <div className="relative flex flex-col items-center gap-3 animate-pulse bg-[#10131C]/95 border-2 border-[#F59E0B] px-8 py-6 rounded-2xl shadow-[0_0_60px_rgba(245,158,11,0.65)]">
            <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.25em] text-[#FCD34D]">
              ⏳ REGRA DO RELÓGIO ASTRAL ⏳
            </span>
            <span
              className="text-2xl sm:text-4xl md:text-5xl font-black uppercase tracking-[0.12em] text-[#F59E0B] select-none"
              style={{
                textShadow:
                  '0 0 20px rgba(245, 158, 11, 0.95), 0 0 45px rgba(217, 119, 6, 0.85), 0 0 80px rgba(180, 83, 9, 0.9), 0 4px 12px rgba(0, 0, 0, 0.95)',
              }}
            >
              Fique dentro da área dos ponteiros
            </span>
            <p className="text-xs sm:text-sm text-[#FDE68A] font-semibold max-w-md">
              O fluxo temporal fora dos ponteiros está colapsando! Qualquer herói fora das casas iluminadas pelos ponteiros ao fim do turno do Verme Cósmico será <span className="text-[#F59E0B] font-black underline">CONGELADO NO TEMPO (Atordoado por 1 turno)</span>!
            </p>
            <div className="h-1 w-64 sm:w-96 rounded-full bg-gradient-to-r from-transparent via-[#F59E0B] to-transparent shadow-[0_0_20px_#F59E0B]" />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

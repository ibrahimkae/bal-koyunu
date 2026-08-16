export type FishTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface FishSpecies {
  id: string;
  name: string;
  tier: FishTier;
  baseSpeed: number;
  color: string;
  accentColor: string;
  points: number;
  sizeMultiplier: number;
  bodyType: 'slender' | 'round' | 'flat' | 'long' | 'predator' | 'jelly' | 'shell' | 'trash';
  isHazard?: boolean;
  isPrey?: boolean;
  isSpecial?: boolean;
}

export interface CharacterData {
  id: string;
  name: string;
  title: string;
  speed: number; // 1-5
  dash: number; // 1-5
  combo: number; // 1-5
  perk: string;
  price: number; // Pul
  unlockCondition: string;
  isUnlocked: boolean;
  primaryColor: string;
  secondaryColor: string;
  speciesName: string;
}

export type AbilityType =
  | 'magnet'
  | 'suction'
  | 'shield'
  | 'double_dash'
  | 'poison_resist'
  | 'gold_nose'
  | 'ghost'
  | 'combo_master'
  | 'echo_sonar'
  | 'lucky_scale';

export interface AbilityDefinition {
  id: AbilityType;
  name: string;
  description: string;
  icon: string;
  color: string;
  synergyWith?: AbilityType;
  synergyName?: string;
}

export interface PermanentUpgrade {
  id: string;
  name: string;
  description: string;
  currentLevel: number;
  maxLevel: number;
  effectPerLevel: string;
  costCurve: number[];
}

export interface ConsumableItem {
  id: string;
  name: string;
  description: string;
  price: number;
  icon: string;
  count: number;
}

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  rewardPul: number;
  rewardPearl?: number;
  isClaimed: boolean;
  type: 'eat_fish' | 'collect_trash' | 'reach_combo' | 'complete_level' | 'reach_tier';
}

export interface ZoneData {
  id: number;
  name: string;
  subtitle: string;
  themeColor: string;
  bgGradient: [string, string, string];
  waterTint: string;
  mechanic: string;
  musicMood: string;
  levelsCount: number;
  requiredStars: number;
}

export interface LevelConfig {
  levelNumber: number;
  zoneId: number;
  isEndlessMode?: boolean;
  targetScore: number;
  timeLimitSec: number;
  targetTier: FishTier;
  trashCount: number;
  predatorCount: number;
  hazards: ('jellyfish' | 'puffer' | 'stingray' | 'eel' | 'hook' | 'ghost_net' | 'pollution' | 'anglerfish')[];
  hasCurrent: boolean;
  currentVector?: { x: number; y: number };
  isDarkZone?: boolean;
  isBossLevel?: boolean;
  bossType?: 'giant_predator' | 'fishing_boat' | 'deep_angler';
}

export interface PlayerStats {
  pul: number;
  pearl: number;
  selectedCharacterId: string;
  unlockedCharacters: string[];
  upgrades: Record<string, number>;
  consumables: Record<string, number>;
  levelStars: Record<number, number>; // levelNumber -> stars (1-3)
  highScores: Record<number, number>;
  endlessHighScore: number;
  bestRunScore: number;
  bestStageReached: number;
  bestTierReached: FishTier;
  totalRuns: number;
  trashCollectedTotal: number;
  fishEatenTotal: number;
  totalTimePlayedSec: number;
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  controlScheme: 'drag' | 'tilt' | 'button_dash';
  accessibilityLargeButtons: boolean;
  accessibilityColorblind: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
  soundVolume: number;
  musicVolume: number;
  lastDailyQuestDate: string;
  quests: DailyQuest[];
  activeSkin: string;
  ownedSkins: string[];
  isAdFree: boolean;
}

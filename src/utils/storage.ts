import { PlayerStats, DailyQuest } from '../types/game';
import { CHARACTERS } from './constants';

const STORAGE_KEY = 'BUYUK_LOKMA_SAVE_V2';

export const INITIAL_DAILY_QUESTS: DailyQuest[] = [
  {
    id: 'quest_1',
    title: 'Çöp Temizliği',
    description: 'Denizden 5 adet plastik çöp topla',
    current: 0,
    target: 5,
    rewardPul: 250,
    isClaimed: false,
    type: 'collect_trash',
  },
  {
    id: 'quest_2',
    title: 'Combo Coşkusu',
    description: 'Tek oyunda x4 veya üzeri Combo yap',
    current: 0,
    target: 1,
    rewardPul: 300,
    isClaimed: false,
    type: 'reach_combo',
  },
  {
    id: 'quest_3',
    title: 'Derin Ziyafet',
    description: 'Toplam 30 adet balık ye',
    current: 0,
    target: 30,
    rewardPul: 400,
    rewardPearl: 2,
    isClaimed: false,
    type: 'eat_fish',
  },
];

export const INITIAL_PLAYER_STATS: PlayerStats = {
  pul: 200,
  pearl: 5,
  selectedCharacterId: 'halil',
  unlockedCharacters: ['halil'],
  upgrades: {
    dash_cooldown: 0,
    combo_window: 0,
    pul_gain: 0,
    magnet_range: 0,
    damage_resist: 0,
  },
  consumables: {
    start_boost: 1,
    extra_shield: 1,
    super_magnet: 0,
    second_chance: 1,
  },
  levelStars: {},
  highScores: {},
  endlessHighScore: 0,
  bestRunScore: 0,
  bestStageReached: 1,
  bestTierReached: 1,
  totalRuns: 0,
  trashCollectedTotal: 0,
  fishEatenTotal: 0,
  totalTimePlayedSec: 0,
  soundEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,
  controlScheme: 'drag',
  accessibilityLargeButtons: false,
  accessibilityColorblind: 'none',
  soundVolume: 0.8,
  musicVolume: 0.5,
  lastDailyQuestDate: new Date().toISOString().slice(0, 10),
  quests: INITIAL_DAILY_QUESTS,
  activeSkin: 'default',
  ownedSkins: ['default'],
  isAdFree: false,
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PLAYER_STATS;
    const parsed = JSON.parse(raw);
    const today = new Date().toISOString().slice(0, 10);

    // Günlük görev kontrolü
    if (parsed.lastDailyQuestDate !== today) {
      parsed.lastDailyQuestDate = today;
      parsed.quests = INITIAL_DAILY_QUESTS.map((q) => ({ ...q, current: 0, isClaimed: false }));
    }

    const completedLevels = Object.entries(parsed.levelStars || {})
      .filter(([, stars]) => Number(stars) > 0)
      .map(([level]) => Number(level))
      .filter((level) => level >= 1 && level <= 120);
    const migratedBestStage = Math.min(
      120,
      Math.max(1, completedLevels.length > 0 ? Math.max(...completedLevels) + 1 : 1)
    );

    return {
      ...INITIAL_PLAYER_STATS,
      ...parsed,
      upgrades: { ...INITIAL_PLAYER_STATS.upgrades, ...(parsed.upgrades || {}) },
      consumables: { ...INITIAL_PLAYER_STATS.consumables, ...(parsed.consumables || {}) },
      levelStars: parsed.levelStars || {},
      highScores: parsed.highScores || {},
      bestStageReached: parsed.bestStageReached || migratedBestStage,
      quests: Array.isArray(parsed.quests) ? parsed.quests : INITIAL_DAILY_QUESTS,
    };
  } catch {
    return INITIAL_PLAYER_STATS;
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (e) {
    console.error('Save failed:', e);
  }
}

export function triggerHaptic(type: 'light' | 'medium' | 'heavy' = 'light', enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    if (type === 'light') navigator.vibrate(20);
    else if (type === 'medium') navigator.vibrate(45);
    else if (type === 'heavy') navigator.vibrate([60, 40, 80]);
  } catch {
    // Mobil titreşim yoksa sessiz geç
  }
}

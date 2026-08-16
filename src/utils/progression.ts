import { ZONES } from './constants';

export const MAX_CAMPAIGN_LEVEL = ZONES.reduce(
  (total, zone) => total + zone.levelsCount,
  0
);

export function getTotalStars(levelStars: Record<number, number>): number {
  return Object.values(levelStars).reduce((total, stars) => total + Math.max(0, stars || 0), 0);
}

export function isLevelCompleted(
  levelNumber: number,
  levelStars: Record<number, number>
): boolean {
  return (levelStars[levelNumber] || 0) > 0;
}

export function getZoneForLevel(levelNumber: number) {
  const safeLevel = Math.min(MAX_CAMPAIGN_LEVEL, Math.max(1, levelNumber));
  let firstLevel = 1;

  for (const zone of ZONES) {
    const lastLevel = firstLevel + zone.levelsCount - 1;
    if (safeLevel <= lastLevel) return zone;
    firstLevel = lastLevel + 1;
  }

  return ZONES[ZONES.length - 1];
}

export function getFirstLevelOfZone(zoneId: number): number {
  let firstLevel = 1;
  for (const zone of ZONES) {
    if (zone.id === zoneId) return firstLevel;
    firstLevel += zone.levelsCount;
  }
  return 1;
}

export function isLevelUnlocked(
  levelNumber: number,
  levelStars: Record<number, number>,
  totalStars = getTotalStars(levelStars)
): boolean {
  if (levelNumber === 1) return true;
  if (levelNumber < 1 || levelNumber > MAX_CAMPAIGN_LEVEL) return false;

  const zone = getZoneForLevel(levelNumber);
  const hasZoneStars = totalStars >= zone.requiredStars;
  const previousLevelCompleted = isLevelCompleted(levelNumber - 1, levelStars);

  return hasZoneStars && previousLevelCompleted;
}

/**
 * Oyuncunun sıradaki mantıklı hedefini bulur. Yeni bölüm yıldız kapısına
 * takılmışsa, eksik yıldızlı en ileri bölümü tekrar önerir.
 */
export function getRecommendedLevel(levelStars: Record<number, number>): number {
  const totalStars = getTotalStars(levelStars);

  for (let level = 1; level <= MAX_CAMPAIGN_LEVEL; level += 1) {
    if (!isLevelCompleted(level, levelStars) && isLevelUnlocked(level, levelStars, totalStars)) {
      return level;
    }
  }

  for (let level = MAX_CAMPAIGN_LEVEL; level >= 1; level -= 1) {
    if (
      isLevelCompleted(level, levelStars) &&
      (levelStars[level] || 0) < 3 &&
      isLevelUnlocked(level, levelStars, totalStars)
    ) {
      return level;
    }
  }

  return MAX_CAMPAIGN_LEVEL;
}

export function getCompletedLevelCount(levelStars: Record<number, number>): number {
  return Object.values(levelStars).filter((stars) => (stars || 0) > 0).length;
}

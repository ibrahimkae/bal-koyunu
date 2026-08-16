export type FoodRelationship = 'prey' | 'neutral' | 'predator';
export type FrenzyLevel = 0 | 1 | 2;

export const EDIBLE_SIZE_RATIO = 0.92;
export const DANGEROUS_SIZE_RATIO = 1.08;
export const MAX_FRENZY_METER = 200;

export function getFoodRelationship(
  playerSize: number,
  creatureSize: number
): FoodRelationship {
  const safePlayerSize = Math.max(1, playerSize);
  if (creatureSize <= safePlayerSize * EDIBLE_SIZE_RATIO) return 'prey';
  if (creatureSize >= safePlayerSize * DANGEROUS_SIZE_RATIO) return 'predator';
  return 'neutral';
}

export function getFrenzyLevel(meter: number): FrenzyLevel {
  if (meter >= 160) return 2;
  if (meter >= 80) return 1;
  return 0;
}

export function getFrenzyMultiplier(level: FrenzyLevel): number {
  return level + 1;
}

export function preserveLargestSize(
  largestRecordedSize: number,
  candidateSize: number
): number {
  return Math.max(largestRecordedSize, candidateSize);
}

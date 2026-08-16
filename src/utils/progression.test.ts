import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLevelConfig } from './constants';
import {
  getRecommendedLevel,
  getTotalStars,
  isLevelUnlocked,
} from './progression';

test('0 yıldızlı kayıt tamamlanmış bölüm sayılmaz', () => {
  assert.equal(isLevelUnlocked(2, { 1: 0 }), false);
  assert.equal(getRecommendedLevel({ 1: 0 }), 1);
});

test('tamamlanan bölüm bir sonraki bölümü açar', () => {
  assert.equal(isLevelUnlocked(2, { 1: 1 }), true);
  assert.equal(getRecommendedLevel({ 1: 3 }), 2);
});

test('yeni bölge için önceki bölüm ve yıldız kapısı birlikte gerekir', () => {
  const twentyStars = Object.fromEntries(
    Array.from({ length: 20 }, (_, index) => [index + 1, 1])
  );
  const twentyFiveStars = {
    ...twentyStars,
    1: 2,
    2: 2,
    3: 2,
    4: 2,
    5: 2,
  };

  assert.equal(getTotalStars(twentyStars), 20);
  assert.equal(isLevelUnlocked(21, twentyStars), false);
  assert.equal(getTotalStars(twentyFiveStars), 25);
  assert.equal(isLevelUnlocked(21, twentyFiveStars), true);
});

test('sonsuz mod süre ve kampanya hedefi kullanmaz', () => {
  const config = generateLevelConfig(999);
  assert.equal(config.isEndlessMode, true);
  assert.equal(config.timeLimitSec, 0);
  assert.equal(config.isBossLevel, false);
});

test('kampanya sınır seviyeleri dengeli konfigürasyon üretir', () => {
  const first = generateLevelConfig(1);
  const final = generateLevelConfig(120);

  assert.equal(first.zoneId, 1);
  assert.equal(first.targetScore, 675);
  assert.equal(final.zoneId, 6);
  assert.equal(final.isBossLevel, true);
  assert.ok(final.targetScore < 10_000);
});

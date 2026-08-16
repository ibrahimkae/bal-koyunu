import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFoodRelationship,
  getFrenzyLevel,
  getFrenzyMultiplier,
  preserveLargestSize,
} from './foodChain';

test('görsel boy oranı av, nötr ve yırtıcı bandını belirler', () => {
  assert.equal(getFoodRelationship(100, 92), 'prey');
  assert.equal(getFoodRelationship(100, 100), 'neutral');
  assert.equal(getFoodRelationship(100, 108), 'predator');
});

test('sınır çevresindeki balık nötr kalır ve ani ölüme yol açmaz', () => {
  assert.equal(getFoodRelationship(100, 93), 'neutral');
  assert.equal(getFoodRelationship(100, 107), 'neutral');
});

test('Frenzy eşikleri x1, x2 ve x3 skor üretir', () => {
  assert.equal(getFrenzyMultiplier(getFrenzyLevel(0)), 1);
  assert.equal(getFrenzyMultiplier(getFrenzyLevel(80)), 2);
  assert.equal(getFrenzyMultiplier(getFrenzyLevel(160)), 3);
});

test('etap geçişi daha küçük bir boy adayını hiçbir zaman uygulamaz', () => {
  assert.equal(preserveLargestSize(72, 48), 72);
  assert.equal(preserveLargestSize(72, 84), 84);
});

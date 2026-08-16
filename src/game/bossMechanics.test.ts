import test from 'node:test';
import assert from 'node:assert/strict';
import { getBossTailBite } from './bossMechanics';

test('boss önden ısırıldığında hasar almaz', () => {
  const result = getBossTailBite({
    bossX: 500,
    bossY: 500,
    bossSize: 100,
    bossFacing: 1,
    playerX: 575,
    playerY: 500,
    playerSize: 45,
    playerFacing: -1,
  });
  assert.equal(result.isBehind, false);
  assert.equal(result.canDamage, false);
});

test('boss arkasındaki kuyruk ağız menzilindeyse hasar alır', () => {
  const result = getBossTailBite({
    bossX: 500,
    bossY: 500,
    bossSize: 100,
    bossFacing: 1,
    playerX: 365,
    playerY: 500,
    playerSize: 50,
    playerFacing: 1,
  });
  assert.equal(result.isBehind, true);
  assert.equal(result.canDamage, true);
});

test('arkada fakat kuyruktan uzakta olan oyuncu hasar veremez', () => {
  const result = getBossTailBite({
    bossX: 500,
    bossY: 500,
    bossSize: 100,
    bossFacing: 1,
    playerX: 260,
    playerY: 650,
    playerSize: 40,
    playerFacing: 1,
  });
  assert.equal(result.isBehind, true);
  assert.equal(result.canDamage, false);
});

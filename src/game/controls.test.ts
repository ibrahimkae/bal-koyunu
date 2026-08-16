import test from 'node:test';
import assert from 'node:assert/strict';
import { getResponsiveCanvasSize, mapPointerToWorld } from './controls';

test('yaygın mobil viewport ölçüleri kırpılmadan canvas ve dünya üretir', () => {
  assert.deepEqual(getResponsiveCanvasSize(390, 844), {
    canvasWidth: 390,
    canvasHeight: 844,
    worldWidth: 1400,
    worldHeight: 2000,
  });
  assert.deepEqual(getResponsiveCanvasSize(844, 390), {
    canvasWidth: 844,
    canvasHeight: 390,
    worldWidth: 1519,
    worldHeight: 2000,
  });
});

test('dokunmatik hedef balığın parmak altında kalmaması için yukarı ofsetlenir', () => {
  const common = {
    clientX: 195,
    clientY: 422,
    rectLeft: 0,
    rectTop: 0,
    rectWidth: 390,
    rectHeight: 844,
    canvasWidth: 390,
    canvasHeight: 844,
    cameraX: 300,
    cameraY: 500,
    worldWidth: 1400,
    worldHeight: 2000,
    playerSize: 40,
  };
  const touch = mapPointerToWorld({ ...common, inputType: 'touch' });
  const mouse = mapPointerToWorld({ ...common, inputType: 'mouse' });

  assert.equal(touch.isDirectTouch, true);
  assert.equal(mouse.isDirectTouch, false);
  assert.equal(touch.x, mouse.x);
  assert.ok(touch.y < mouse.y);
});

test('dokunmatik hedef dünya sınırlarının dışına çıkmaz', () => {
  const target = mapPointerToWorld({
    clientX: -200,
    clientY: 4000,
    inputType: 'touch',
    rectLeft: 0,
    rectTop: 0,
    rectWidth: 360,
    rectHeight: 800,
    canvasWidth: 360,
    canvasHeight: 800,
    cameraX: 0,
    cameraY: 1200,
    worldWidth: 1400,
    worldHeight: 2000,
    playerSize: 120,
  });

  assert.equal(target.x, 30);
  assert.equal(target.y, 1950);
});

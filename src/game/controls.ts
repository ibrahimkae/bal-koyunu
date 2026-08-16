export type PointerInputType = 'touch' | 'mouse' | 'pen';

interface PointerTargetInput {
  clientX: number;
  clientY: number;
  inputType: PointerInputType;
  rectLeft: number;
  rectTop: number;
  rectWidth: number;
  rectHeight: number;
  canvasWidth: number;
  canvasHeight: number;
  cameraX: number;
  cameraY: number;
  worldWidth: number;
  worldHeight: number;
  playerSize: number;
}

export function getResponsiveCanvasSize(width: number, height: number) {
  const canvasWidth = Math.max(320, Math.round(width));
  const canvasHeight = Math.max(240, Math.round(height));
  return {
    canvasWidth,
    canvasHeight,
    worldWidth: Math.max(1400, Math.round(canvasWidth * 1.8)),
    worldHeight: Math.max(2000, Math.round(canvasHeight * 2.35)),
  };
}

export function mapPointerToWorld(input: PointerTargetInput) {
  const scaleX = input.canvasWidth / Math.max(1, input.rectWidth);
  const scaleY = input.canvasHeight / Math.max(1, input.rectHeight);
  const isDirectTouch = input.inputType === 'touch' || input.inputType === 'pen';
  const fingerOffset = isDirectTouch
    ? Math.min(70, Math.max(34, input.playerSize * 0.38))
    : 0;
  const canvasX = (input.clientX - input.rectLeft) * scaleX;
  const canvasY =
    (input.clientY - input.rectTop) * scaleY - fingerOffset;

  return {
    x: Math.max(30, Math.min(input.worldWidth - 30, canvasX + input.cameraX)),
    y: Math.max(50, Math.min(input.worldHeight - 50, canvasY + input.cameraY)),
    isDirectTouch,
  };
}

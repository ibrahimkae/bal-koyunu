interface BossTailBiteInput {
  bossX: number;
  bossY: number;
  bossSize: number;
  bossFacing: 1 | -1;
  playerX: number;
  playerY: number;
  playerSize: number;
  playerFacing: 1 | -1;
}

export function getBossTailBite(input: BossTailBiteInput) {
  const tailX = input.bossX - input.bossFacing * input.bossSize * 1.08;
  const tailY = input.bossY;
  const mouthX = input.playerX + input.playerFacing * input.playerSize * 0.58;
  const mouthY = input.playerY;
  const isBehind =
    (input.playerX - input.bossX) * input.bossFacing <
    -input.bossSize * 0.18;
  const biteRadius = input.playerSize * 0.32 + input.bossSize * 0.2;
  const distanceToTail = Math.hypot(mouthX - tailX, mouthY - tailY);

  return {
    tailX,
    tailY,
    mouthX,
    mouthY,
    isBehind,
    distanceToTail,
    biteRadius,
    canDamage: isBehind && distanceToTail < biteRadius,
  };
}

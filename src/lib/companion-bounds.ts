/** Coordinates are measured from the lower left, with positive lift going up. */
export function clampCompanion(x: number, lift: number, width: number, floor: number, petWidth: number, petHeight: number) {
  return {
    x: Math.max(0, Math.min(x, Math.max(0, width - petWidth))),
    lift: Math.max(0, Math.min(lift, Math.max(0, floor - petHeight))),
  };
}

/** Keep the grab offset in stage coordinates, but use the viewport as the drag boundary. */
export function clampDrag(x: number, lift: number, stage: { left: number; bottom: number },
  screenWidth: number, screenHeight: number, petWidth: number, petHeight: number) {
  const below = screenHeight - stage.bottom;
  const point = clampCompanion(x + stage.left, lift + below, screenWidth, screenHeight, petWidth, petHeight);
  return { x: point.x - stage.left, lift: point.lift - below };
}

/** Use the body centre so a dangling foot crossing the dotted line doesn't fire the engines. */
export function needsJetpack(x: number, lift: number, width: number, petWidth: number, petHeight: number) {
  const centre = x + petWidth / 2;
  return centre < 0 || centre > width || lift < -petHeight / 2;
}

// The CPU skip. It reads the island, not the old house: draws land on
// what is left, take-outs aim to push your stone into the meltwater.
import { SHEET, distToButton, drawWeight, islandWeight } from './physics.js';

export function planCpuShot(stones, stonesLeft, hasHammer, rand, islandR) {
  const afloat = s => s.live && !s.drowned;
  const onIsland = s => distToButton(s) <= islandR + SHEET.stoneR;
  const mine = stones.filter(s => afloat(s) && s.team === 'cpu');
  const theirs = stones.filter(s => afloat(s) && s.team === 'you');
  const shot = [...mine, ...theirs].filter(onIsland)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const last = stonesLeft === 1;
  let kind = 'draw', tx = 0, ty = SHEET.houseY, extra = 0;

  if (shot && shot.team === 'you' && (last || rand() < 0.72)) {
    kind = 'take-out'; tx = shot.x; ty = shot.y; extra = 3.4;
  } else if (shot && shot.team === 'cpu' && distToButton(shot) < islandR * 0.7 && stonesLeft > 2) {
    kind = 'guard'; tx = shot.x * 0.7; ty = SHEET.houseY - 3.1;
  } else if (theirs.some(onIsland) && rand() < 0.5) {
    const t = theirs.filter(onIsland).sort((a, b) => distToButton(a) - distToButton(b))[0];
    kind = 'freeze'; tx = t.x; ty = t.y - 0.34;
  } else {
    // Draw onto the shrinking island; without the hammer and running
    // out of stones, split the island instead of chasing the button.
    tx = (rand() - 0.5) * islandR * 0.9;
    ty = SHEET.houseY + (rand() - 0.5) * islandR * 0.8;
    if (!hasHammer && stonesLeft <= 2 && !mine.some(onIsland))
      tx = (rand() < 0.5 ? -1 : 1) * islandR * 0.45;
  }
  const spin = tx >= 0 ? -1 : 1;                 // release wide, curl back
  const aimX = tx - spin * 0.55;
  const distance = ty - SHEET.hackY + extra;
  // Guards stop on dry ice; island shots pay the meltwater toll.
  const base = kind === 'guard' ? drawWeight(distance) : islandWeight(distance, islandR);
  return {
    kind, spin,
    angle: Math.atan2(aimX, ty - SHEET.hackY) + (rand() - 0.5) * 0.028,
    speed: base * (1 + (rand() - 0.5) * 0.035),
    call: {
      'take-out': 'CPU calls the take-out — into the water!',
      guard: 'CPU puts up a guard.',
      freeze: 'CPU freezes to your stone.',
      draw: islandR < 1 ? 'CPU draws for the shrinking island…' : 'CPU draws to the house.',
    }[kind],
  };
}

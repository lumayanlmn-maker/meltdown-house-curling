// Meltdown House physics: a curling sheet whose house melts a ring at a
// time. Each end the scoring island is smaller, the lost ring is open
// water, and a stone that comes to rest in that water drowns.
export const SHEET = {
  halfWidth: 2.375, length: 42, hackY: 2.2, houseY: 37.5,
  houseR: 1.83, stoneR: 0.145, hogY: 31.5, backY: 39.6,
};
// Island radius by end. End 4 is a puddle with a button in it.
export const ISLAND_RADII = [1.83, 1.35, 0.85, 0.45];
export const islandRadius = end =>
  ISLAND_RADII[Math.min(ISLAND_RADII.length - 1, Math.max(0, end - 1))];
export const meltPercent = end =>
  Math.round((1 - islandRadius(end) / SHEET.houseR) * 100);

const ICE_DRAG = 1.08;      // m/s^2, plain ice
const SWEPT_DRAG = 0.72;    // swept ice lets the stone run
const WATER_DRAG = 2.6;     // meltwater grabs hard
const CURL = 0.055;         // sideways bite at full turn

export function newStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, live: true, trail: [], drowned: false };
}
export const stoneSpeed = s => Math.hypot(s.vx, s.vy);
export const distToButton = s => Math.hypot(s.x, s.y - SHEET.houseY);
export const overWater = (s, islandR) => {
  const d = distToButton(s);
  return d > islandR && d <= SHEET.houseR + SHEET.stoneR;
};

// Release speed that stops after `distance` metres of plain ice.
export const drawWeight = distance => Math.sqrt(2 * ICE_DRAG * Math.max(0, distance));
// Release speed to stop on the island: the stone first has to punch
// through the meltwater ring, which steals speed all the way across.
export function islandWeight(distance, islandR) {
  const water = Math.max(0, SHEET.houseR - islandR);
  return Math.sqrt(drawWeight(distance) ** 2 + 2 * (WATER_DRAG - ICE_DRAG) * water);
}

export function advanceStone(s, dt, sweeping, islandR) {
  if (s.drowned || !s.live) return;
  const v = stoneSpeed(s);
  if (v <= 0.001) { s.vx = s.vy = 0; return; }
  // The turning stone curls sideways, more as it slows; sweeping
  // straightens the line while it stretches the run.
  const bite = s.spin * CURL * (1.6 - Math.min(1.2, v / 6)) * (sweeping ? 0.45 : 1);
  s.vx += -(s.vy / v) * bite * dt;
  s.vy += (s.vx / v) * bite * dt;
  const drag = overWater(s, islandR) ? WATER_DRAG : sweeping ? SWEPT_DRAG : ICE_DRAG;
  const nv = Math.max(0, stoneSpeed(s) - drag * dt);
  const m = stoneSpeed(s) || 1;
  s.vx = s.vx / m * nv; s.vy = s.vy / m * nv;
  s.x += s.vx * dt; s.y += s.vy * dt;
  if (sweeping) {
    s.trail.push({ x: s.x, y: s.y + 0.55, life: 1 });
    if (s.trail.length > 90) s.trail.shift();
  }
  if (Math.abs(s.x) > SHEET.halfWidth + 0.4 || s.y > SHEET.length + 1 || s.y < 0)
    s.live = false;
}

// Equal-mass collisions: a take-out hands almost all its weight to the
// target — enough to shove a rival off the island into the water.
// Drowned stones are wrecks; shots slide over them.
export function collideStones(stones, onHit) {
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.live || !b.live || a.drowned || b.drowned) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d === 0 || d >= SHEET.stoneR * 2) continue;
    const nx = dx / d, ny = dy / d, push = (SHEET.stoneR * 2 - d) / 2;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (closing <= 0) continue;
    const impulse = closing * 0.96;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    if (onHit) onHit(Math.min(1, closing / 4));
  }
}

export const anyStoneMoving = stones =>
  stones.some(s => s.live && !s.drowned && stoneSpeed(s) > 0.03);

// Once everything stops, stones resting in the meltwater ring drown.
// Touching the island edge counts as beached and safe.
export function drownRestingStones(stones, islandR) {
  const sunk = [];
  for (const s of stones) {
    if (!s.live || s.drowned || stoneSpeed(s) > 0.03) continue;
    const d = distToButton(s);
    if (d > islandR + SHEET.stoneR && d <= SHEET.houseR + SHEET.stoneR) {
      s.drowned = true; s.vx = s.vy = 0; sunk.push(s);
    }
  }
  return sunk;
}

// Standard curling scoring, on whatever island is left: closest team
// scores one per stone nearer than the opponent's best. Drowned stones
// are out of the count entirely.
export function scoreIsland(stones, islandR) {
  const counting = stones
    .filter(s => s.live && !s.drowned && distToButton(s) <= islandR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (!counting.length) return { team: null, points: 0, shot: null };
  const winner = counting[0].team;
  const rival = counting.find(s => s.team !== winner);
  const limit = rival ? distToButton(rival) : Infinity;
  return {
    team: winner, shot: counting[0],
    points: counting.filter(s => s.team === winner && distToButton(s) < limit).length,
  };
}

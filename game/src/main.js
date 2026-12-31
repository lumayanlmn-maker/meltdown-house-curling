// Meltdown House — a full curling match against the CPU skip, except
// the house melts. Four ends, six stones each, hammer to the team that
// did not score; the scoring island shrinks 1.83 → 1.35 → 0.85 → 0.45 m
// and stones that stop in the meltwater drown. Mouse aims, hold sets
// weight, A/D picks curl, SPACE or mouse-scrub sweeps.
import {
  SHEET, newStone, advanceStone, collideStones, anyStoneMoving,
  scoreIsland, stoneSpeed, islandWeight, islandRadius, meltPercent,
  drownRestingStones,
} from './physics.js';
import { planCpuShot } from './ai.js';
import {
  drawArena, drawStone, drawSweepers, drawBrushTrail, drawWrecks,
  drawAim, project, W, H,
} from './render.js';
import {
  startRumble, setRumble, stopRumble, clack, cheer, splash, toggleMute,
} from './audio.js';

const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let seed = Number(params.get('seed') || 7);
const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

const ENDS = 4, STONES_EACH = 6;
const G = {
  state: 'title', stones: [], end: 1, score: { you: 0, cpu: 0 }, endsWon: [],
  hammer: 'you', turn: 'you', thrown: { you: 0, cpu: 0 }, active: null,
  aimAngle: 0, spin: 1, charging: false, power: 0, powerDir: 1,
  sweeping: false, message: '', messageUntil: 0, aiTimer: 0, endTimer: 0,
  paused: false, help: false, time: 0, lastMouseX: 0, scrub: 0,
};
const say = (msg, secs = 3.2) => { G.message = msg; G.messageUntil = G.time + secs; };
const stonesLeft = team => STONES_EACH - G.thrown[team];
const islandR = () => islandRadius(G.end);

function startEnd() {
  G.stones = [];
  G.thrown = { you: 0, cpu: 0 }; G.active = null;
  G.turn = G.hammer === 'you' ? 'cpu' : 'you';   // hammer throws last
  G.state = 'aim'; G.aiTimer = 1.1;
  const pct = meltPercent(G.end);
  say(`End ${G.end} — ${G.hammer === 'you' ? 'you have' : 'CPU has'} the hammer 🔨` +
    (pct ? ` · 🌊 house melting ${pct}% — island ${islandR().toFixed(2)}m!`
         : ' · full house, for now.'), 3.8);
}
function startMatch() {
  G.score = { you: 0, cpu: 0 }; G.endsWon = []; G.end = 1; G.hammer = 'you';
  startEnd();
}
function throwStone(team, angle, speed, spin) {
  const s = newStone(team, 0, SHEET.hackY);
  s.vx = Math.sin(angle) * speed; s.vy = Math.cos(angle) * speed; s.spin = spin;
  G.stones.push(s); G.active = s; G.thrown[team]++;
  G.state = 'sliding'; G.sweeping = false;
  startRumble();
}
function settleShot() {
  stopRumble(); G.sweeping = false;
  if (G.active && G.active.live && G.active.y < SHEET.hogY) G.active.live = false;
  const sunk = drownRestingStones(G.stones, islandR());
  if (sunk.length) {
    splash();
    const mine = sunk.filter(s => s.team === 'you').length;
    say(mine === sunk.length ? '🌊 DROWNED! Your stone stopped in the meltwater.'
      : mine === 0 ? '🌊 DROWNED! The CPU stone sank in the meltwater!'
      : '🌊 Both stones drowned in the meltwater!', 3.4);
  }
  G.active = null;
  if (G.thrown.you >= STONES_EACH && G.thrown.cpu >= STONES_EACH) return settleEnd();
  G.turn = G.turn === 'you' ? 'cpu' : 'you';
  G.state = 'aim'; G.aiTimer = 1.15; G.power = 0;
  if (G.turn === 'you' && !sunk.length)
    say(stonesLeft('you') === 1 && G.hammer === 'you'
      ? 'Last stone — the hammer is yours. Land it on the island!'
      : 'Your stone. Aim, hold for weight, release.', 2.6);
}
function settleEnd() {
  const r = scoreIsland(G.stones, islandR());
  G.endsWon.push(r);
  const sunk = G.stones.filter(s => s.drowned).length;
  const next = G.end < ENDS
    ? ` 🌊 Next end the island shrinks to ${islandRadius(G.end + 1).toFixed(2)}m!` : '';
  if (r.team) {
    G.score[r.team] += r.points;
    G.hammer = r.team === 'you' ? 'cpu' : 'you';
    say((r.team === 'you' ? `You score ${r.points}! 🎉` : `CPU scores ${r.points}.`) +
      (sunk ? ` ${sunk} stone${sunk > 1 ? 's' : ''} drowned.` : '') + next, 4.5);
    if (r.team === 'you') cheer(r.points >= 3);
  } else {
    say('Blank end — nobody held the island, hammer stays.' + next, 4.5);
  }
  G.state = 'end'; G.endTimer = 4.2;
}
function update(dt) {
  G.time += dt;
  for (const s of G.stones) for (const p of s.trail) p.life -= dt * 0.25;
  if (G.paused || G.state === 'title' || G.state === 'over') return;
  if (G.state === 'end') {
    G.endTimer -= dt;
    if (G.endTimer <= 0) {
      if (G.end >= ENDS) { G.state = 'over'; if (G.score.you > G.score.cpu) cheer(true); }
      else { G.end++; startEnd(); }
    }
    return;
  }
  if (G.state === 'aim') {
    if (G.turn === 'cpu') {
      G.aiTimer -= dt;
      if (G.aiTimer <= 0) {
        const plan = planCpuShot(G.stones, stonesLeft('cpu'), G.hammer === 'cpu', rand, islandR());
        say(plan.call, 2.4);
        throwStone('cpu', plan.angle, plan.speed, plan.spin);
      }
    } else if (G.charging) {
      G.power += G.powerDir * dt * 0.85;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
    }
    return;
  }
  if (G.state === 'sliding') {
    const sweepingNow = G.active && G.active.team === 'you' && (G.sweeping || G.scrub > 0.4);
    const steps = 3, h = dt * 1.35 / steps;      // a touch faster than real time
    for (let i = 0; i < steps; i++) {
      for (const s of G.stones)
        if (s.live && stoneSpeed(s) > 0)
          advanceStone(s, h, s === G.active && sweepingNow, islandR());
      collideStones(G.stones, v => clack(v));
    }
    if (G.active) setRumble(Math.min(1, stoneSpeed(G.active) / 9), sweepingNow);
    G.scrub = Math.max(0, G.scrub - dt * 2.2);
    if (!anyStoneMoving(G.stones)) settleShot();
  }
}

// ---------- HUD ----------
function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(7,20,38,.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(127,178,229,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
}
function stonePips(x, y, team) {
  for (let i = 0; i < STONES_EACH; i++) {
    ctx.beginPath(); ctx.arc(x + i * 20, y, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = i < stonesLeft(team)
      ? (team === 'you' ? '#e53e3e' : '#f6c90e') : 'rgba(255,255,255,.18)';
    ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.stroke();
  }
}
function drawHUD() {
  panel(18, 84, 252, 166);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '900 25px system-ui';
  ctx.fillText(`END ${G.end} / ${ENDS}`, 36, 118);
  ctx.font = '800 21px system-ui'; ctx.fillStyle = '#fc8181';
  ctx.fillText(`YOU  ${G.score.you}`, 36, 150);
  ctx.fillStyle = '#f6e05e'; ctx.fillText(`CPU  ${G.score.cpu}`, 150, 150);
  ctx.font = '700 16px system-ui'; ctx.fillStyle = '#bcd6f5';
  ctx.fillText(`🔨 Hammer: ${G.hammer === 'you' ? 'YOU' : 'CPU'}`, 36, 178);
  const live = scoreIsland(G.stones, islandR());
  ctx.fillText(live.team
    ? `Shot stone: ${live.team === 'you' ? 'YOU' : 'CPU'} (+${live.points})`
    : 'Island is empty', 36, 202);
  const pct = meltPercent(G.end);
  ctx.fillStyle = '#7dd3fc'; ctx.font = '900 15px system-ui';
  ctx.fillText(`🌊 HOUSE MELTING ${pct}% · island ${islandR().toFixed(2)}m`, 36, 224);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(36, 230, 216, 7);
  ctx.fillStyle = '#1d7fd1'; ctx.fillRect(36, 230, 216 * pct / 100, 7);
  stonePips(42, 240, 'you'); stonePips(162, 240, 'cpu');
  panel(1010, 84, 252, 92);
  ctx.fillStyle = '#fff'; ctx.font = '800 16px system-ui'; ctx.fillText('ENDS', 1028, 110);
  for (let i = 0; i < ENDS; i++) {
    const r = G.endsWon[i], x = 1028 + i * 56;
    ctx.fillStyle = r
      ? (r.team === 'you' ? '#c53030' : r.team === 'cpu' ? '#b7791f' : '#4a5568')
      : 'rgba(255,255,255,.14)';
    ctx.beginPath(); ctx.roundRect(x, 122, 46, 38, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '900 19px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(r ? (r.team ? String(r.points) : '0') : '·', x + 23, 148);
    ctx.textAlign = 'left';
  }
  if (G.time < G.messageUntil && G.message) {
    ctx.font = '800 25px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(G.message).width + 44;
    panel(W / 2 - w / 2, 584, w, 46);
    ctx.fillStyle = '#fff'; ctx.fillText(G.message, W / 2, 615); ctx.textAlign = 'left';
  }
  if (G.state === 'aim' && G.turn === 'you') {
    panel(430, 640, 420, 64);
    ctx.fillStyle = '#bcd6f5'; ctx.font = '700 15px system-ui';
    ctx.fillText(`WEIGHT ${G.charging ? Math.round(G.power * 100) + '%' : '— hold mouse / SPACE'}` +
      `    CURL ${G.spin > 0 ? '↷ right (A/D)' : '↶ left (A/D)'}`, 452, 664);
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(452, 676, 376, 14);
    const grad = ctx.createLinearGradient(452, 0, 828, 0);
    grad.addColorStop(0, '#57c7ff'); grad.addColorStop(0.72, '#68d391'); grad.addColorStop(1, '#e53e3e');
    ctx.fillStyle = grad; ctx.fillRect(452, 676, 376 * G.power, 14);
    // Draw marker: weight that punches through the water to the button.
    const drawPower = (islandWeight(SHEET.houseY - SHEET.hackY, islandR()) - 4.6) / 6.4;
    ctx.fillStyle = '#fff'; ctx.fillRect(452 + 376 * drawPower - 2, 672, 4, 22);
    ctx.font = '600 12px system-ui'; ctx.fillText('draw', 452 + 376 * drawPower - 12, 702);
  }
  if (G.state === 'sliding' && G.active && G.active.team === 'you') {
    panel(415, 640, 450, 46);
    const on = G.sweeping || G.scrub > 0.4;
    ctx.fillStyle = on ? '#57c7ff' : '#fff';
    ctx.font = '900 21px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(on ? '🧹 SWEEPING! Longer + straighter' : 'Hold SPACE / scrub mouse to SWEEP!', W / 2, 670);
    ctx.textAlign = 'left';
  }
}
function drawTitle() {
  ctx.fillStyle = 'rgba(5,14,28,.55)'; ctx.fillRect(0, 0, W, H);
  panel(290, 150, 700, 420);
  ctx.textAlign = 'center'; ctx.fillStyle = '#f4b942'; ctx.font = '900 58px system-ui';
  ctx.fillText('🌊 MELTDOWN HOUSE', W / 2, 232);
  ctx.fillStyle = '#fff'; ctx.font = '800 24px system-ui';
  ctx.fillText('3D Curling — you vs the CPU skip, 4 ends', W / 2, 272);
  ctx.font = '600 20px system-ui'; ctx.fillStyle = '#dbeafe';
  [
    '🖱  Move mouse to aim · hold & release for weight',
    'A / D  choose curl direction — the stone bends as it slows',
    '🧹  Hold SPACE or scrub the mouse to sweep: longer, straighter',
    '🌊 The house melts every end: 1.83 → 1.35 → 0.85 → 0.45 m.',
    'Stop in the meltwater and your stone DROWNS — no score.',
    'Shove theirs off the island and let the water finish them!',
    'Only the closest team scores. Hammer 🔨 throws last.',
  ].forEach((l, i) => ctx.fillText(l, W / 2, 314 + i * 31));
  ctx.fillStyle = '#68d391'; ctx.font = '900 27px system-ui';
  ctx.fillText('Click or press SPACE to play', W / 2, 548);
  ctx.textAlign = 'left';
}
function drawOver() {
  ctx.fillStyle = 'rgba(5,14,28,.55)'; ctx.fillRect(0, 0, W, H);
  panel(340, 190, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4b942'; ctx.font = '900 50px system-ui';
  ctx.fillText(G.score.you > G.score.cpu ? '🏆 YOU WIN!'
    : G.score.you < G.score.cpu ? 'CPU WINS' : 'TIED MATCH', W / 2, 272);
  ctx.fillStyle = '#fff'; ctx.font = '900 44px system-ui';
  ctx.fillText(`YOU ${G.score.you} — ${G.score.cpu} CPU`, W / 2, 340);
  ctx.font = '600 20px system-ui'; ctx.fillStyle = '#dbeafe';
  ctx.fillText(G.endsWon.map((r, i) =>
    `End ${i + 1}: ${r.team ? (r.team === 'you' ? 'You' : 'CPU') + ' +' + r.points : 'blank'}`
  ).join('   '), W / 2, 392);
  ctx.fillStyle = '#68d391'; ctx.font = '900 25px system-ui';
  ctx.fillText('Press R or click for a rematch', W / 2, 462);
  ctx.textAlign = 'left';
}
function draw() {
  drawArena(ctx, G.time, islandR());
  drawWrecks(ctx, G.stones, G.time);
  drawBrushTrail(ctx, G.stones);
  if (G.state === 'aim' && G.turn === 'you') drawAim(ctx, G.aimAngle, G.power, G.spin);
  const shot = scoreIsland(G.stones, islandR()).shot;
  for (const s of [...G.stones].sort((a, b) => b.y - a.y)) drawStone(ctx, s, s === shot);
  if (G.state === 'sliding' && G.active &&
      (G.sweeping || G.scrub > 0.4 || G.active.team === 'cpu'))
    drawSweepers(ctx, G.active, G.time);
  if (G.state === 'aim' && G.turn === 'you')
    drawStone(ctx, { team: 'you', x: 0, y: SHEET.hackY, live: true }, true);
  drawHUD();
  if (G.state === 'title') drawTitle();
  if (G.state === 'over') drawOver();
  if (G.paused) {
    ctx.fillStyle = '#fff'; ctx.font = '900 40px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', W / 2, 380); ctx.textAlign = 'left';
  }
  if (G.help) {
    panel(340, 150, 600, 420); ctx.fillStyle = '#fff'; ctx.font = '700 20px system-ui';
    [
      'Mouse aim · hold/release weight · A/D curl',
      'SPACE / scrub mouse: sweep (longer, straighter)',
      'P pause · M mute · R restart · H help', '',
      'Scoring: closest stone wins the end; one point per',
      'stone closer than the opponent\'s best. Stones must',
      'cross the hog line. Hammer throws last each end.',
      '🌊 The island shrinks every end (1.83→0.45 m).',
      'Stop in the meltwater ring and the stone drowns.',
    ].forEach((l, i) => ctx.fillText(l, 380, 230 + i * 38));
  }
}

// ---------- Input ----------
function canvasPos(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
cv.addEventListener('mousemove', e => {
  const p = canvasPos(e);
  G.scrub = Math.min(1.4, G.scrub + Math.abs(p.x - G.lastMouseX) / 160);
  G.lastMouseX = p.x;
  if (G.state === 'aim' && G.turn === 'you') {
    const house = project(0, SHEET.houseY);
    G.aimAngle = Math.max(-0.09, Math.min(0.09, (p.x - house.x) / 2600));
  }
});
function press() {
  if (G.state === 'title' || G.state === 'over') return startMatch();
  if (G.state === 'aim' && G.turn === 'you' && !G.charging) {
    G.charging = true; G.power = 0; G.powerDir = 1;
  } else if (G.state === 'sliding') G.sweeping = true;
}
function releasePress() {
  if (G.state === 'aim' && G.turn === 'you' && G.charging) {
    G.charging = false;
    throwStone('you', G.aimAngle, 4.6 + G.power * 6.4, G.spin);
  }
  G.sweeping = false;
}
cv.addEventListener('mousedown', press);
window.addEventListener('mouseup', releasePress);
window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press(); }
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') G.spin = -1;
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') G.spin = 1;
  if (e.key === 'p' || e.key === 'P') G.paused = !G.paused;
  if (e.key === 'h' || e.key === 'H') G.help = !G.help;
  if (e.key === 'm' || e.key === 'M') say(toggleMute() ? 'Sound off' : 'Sound on', 1.6);
  if (e.key === 'r' || e.key === 'R') startMatch();
});
window.addEventListener('keyup', e => { if (e.code === 'Space') releasePress(); });

// ---------- Screenshot scenes (deterministic, for the dossier) ----------
function stoneAt(team, x, y, drowned = false) {
  const s = newStone(team, x, y); s.drowned = drowned;
  G.stones.push(s); return s;
}
function setupShot(kind) {
  // End 3: island down to 0.85 m, ringed by open meltwater.
  G.state = 'aim'; G.end = 3; G.score = { you: 4, cpu: 3 }; G.hammer = 'you';
  G.endsWon = [{ team: 'you', points: 2 }, { team: 'cpu', points: 3 }];
  G.thrown = { you: 4, cpu: 4 }; G.turn = 'you';
  stoneAt('you', 0.16, SHEET.houseY + 0.1);        // shot stone on the button
  stoneAt('cpu', -0.45, SHEET.houseY - 0.3);       // CPU stone on the island
  stoneAt('you', 0.55, SHEET.houseY - 0.45);       // beached on the island edge
  stoneAt('cpu', 1.25, SHEET.houseY - 0.55, true); // DROWNED in the meltwater
  stoneAt('you', -0.25, SHEET.houseY - 2.6);       // guard on dry ice
  stoneAt('cpu', 0.7, SHEET.houseY - 3.1);         // CPU guard
  if (kind === 'play') {
    const s = stoneAt('you', -0.35, 24.5); s.vy = 4; s.spin = 1;
    for (let i = 0; i < 26; i++)
      s.trail.push({ x: -0.35 - i * 0.012, y: 25.1 - i * 0.55, life: 1 - i / 30 });
    G.active = s; G.state = 'sliding'; G.sweeping = true; G.thrown.you = 5;
    say('🧹 Sweep! Punch through the meltwater onto the island…', 99);
  } else if (kind === 'end') {
    // End 4 scoring: 0.45 m island, wrecks in the water, hammer passing.
    G.end = 4; G.state = 'end'; G.endTimer = 99; G.thrown = { you: 6, cpu: 6 };
    G.stones = [];
    stoneAt('you', 0.1, SHEET.houseY + 0.08);
    stoneAt('cpu', -0.32, SHEET.houseY - 0.18);
    stoneAt('you', 0.95, SHEET.houseY - 0.7, true);
    stoneAt('cpu', -1.15, SHEET.houseY + 0.45, true);
    stoneAt('you', -0.2, SHEET.houseY - 2.7);
    stoneAt('cpu', 0.85, SHEET.houseY - 3.3);
    G.endsWon.push({ team: 'you', points: 2 }); G.score.you = 6; G.hammer = 'cpu';
    say('End 4: You score 1! 🎉 2 stones drowned — hammer passes to CPU 🔨', 99);
  } else {
    G.aimAngle = 0.012; G.spin = 1; G.charging = true; G.power = 0.68;
    say('End 3 — 🌊 house melting 54%! Land on the island or drown.', 99);
  }
}
if (shotMode) setupShot(shotMode);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shotMode) update(dt); else G.time += dt;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

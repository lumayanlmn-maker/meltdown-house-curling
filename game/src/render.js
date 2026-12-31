// Canvas renderer: a floodlit arena seen from above the sheet, the
// house melting into open water around a shrinking island, granite
// stones, two sweepers and a glowing brush trail.
import { SHEET } from './physics.js';

export const W = 1280, H = 720;
// Sheet metres (x across, y down-sheet, z up) to screen pixels. The far
// house stays big and readable; the near ice feels close.
export function project(x, y, z = 0) {
  const t = Math.max(0, Math.min(1.08, y / SHEET.length));
  const scale = 168 - 104 * Math.pow(t, 0.82);
  return { x: W / 2 + x * scale, y: 692 - 592 * Math.pow(t, 0.94) - z * scale * 0.9, scale };
}
function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function disc(ctx, x, y, r, fill) {
  const p = project(x, y);
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * p.scale, r * p.scale * 0.52, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
  return p;
}

export function drawArena(ctx, time, islandR) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1f3d'); sky.addColorStop(0.45, '#12325e'); sky.addColorStop(1, '#071426');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Stands with a dotted, shimmering crowd.
  for (const side of [-1, 1]) {
    poly(ctx, [{ x: side < 0 ? 0 : W, y: 60 }, { x: W / 2 + side * 250, y: 78 },
               { x: W / 2 + side * 330, y: 700 }, { x: side < 0 ? 0 : W, y: 720 }], '#0d2a4d');
    let seed = side < 0 ? 12345 : 67890;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let i = 0; i < 340; i++) {
      const cx = W / 2 + side * (268 + rnd() * 330), cy = 92 + rnd() * 560;
      ctx.fillStyle = ['#7fb2e5', '#e8c87a', '#d97b7b', '#9fd8c9', '#c9d6ea'][i % 5];
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time * 2 + i);
      ctx.fillRect(cx, cy, 4, 5);
    }
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4b942'; ctx.font = '900 30px system-ui';
  ctx.fillText('🌊 MELTDOWN HOUSE', W / 2, 46);
  ctx.fillStyle = '#bcd6f5'; ctx.font = '600 15px system-ui';
  ctx.fillText('T H E   H O U S E   M E L T S   E V E R Y   E N D', W / 2, 68);
  // Ice sheet, boards, lines, painted logos.
  const tl = project(-SHEET.halfWidth - 0.55, SHEET.length), tr = project(SHEET.halfWidth + 0.55, SHEET.length);
  const bl = project(-SHEET.halfWidth - 0.55, 0), br = project(SHEET.halfWidth + 0.55, 0);
  poly(ctx, [tl, tr, br, bl], '#dceef8');
  const sheen = ctx.createLinearGradient(0, 90, 0, 700);
  sheen.addColorStop(0, 'rgba(255,255,255,.55)'); sheen.addColorStop(1, 'rgba(140,190,225,.25)');
  poly(ctx, [tl, tr, br, bl], sheen);
  for (let i = 0; i < 420; i++) {
    const p = project((((i * 2246822519) % 1000) / 1000 - 0.5) * 5.4,
                      ((i * 3266489917) % 1000) / 1000 * SHEET.length);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(p.x, p.y, 2, 1.4);
  }
  for (const side of [-1, 1]) {
    const a = project(side * (SHEET.halfWidth + 0.55), 0, 0.32);
    const b = project(side * (SHEET.halfWidth + 0.55), SHEET.length, 0.32);
    const c = project(side * (SHEET.halfWidth + 0.55), SHEET.length);
    const d = project(side * (SHEET.halfWidth + 0.55), 0);
    poly(ctx, [a, b, c, d], side < 0 ? '#1c4d82' : '#173f6d');
  }
  const line = (y, color, wdt) => {
    const a = project(-SHEET.halfWidth, y), b = project(SHEET.halfWidth, y);
    ctx.strokeStyle = color; ctx.lineWidth = wdt;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  };
  const ca = project(0, 0), cb = project(0, SHEET.length);
  ctx.strokeStyle = 'rgba(40,90,150,.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(ca.x, ca.y); ctx.lineTo(cb.x, cb.y); ctx.stroke();
  line(SHEET.hogY, '#d23b3b', 5);
  line(SHEET.houseY, 'rgba(40,90,150,.6)', 2);
  line(SHEET.backY, 'rgba(40,90,150,.6)', 2);
  for (const [y, label, color] of [[9, 'MELTDOWN HOUSE', 'rgba(28,77,130,.34)'],
                                   [19, '★ DON’T DROWN ★', 'rgba(197,48,48,.30)'],
                                   [27, 'SWEEP!', 'rgba(28,77,130,.34)']]) {
    const p = project(0, y);
    ctx.fillStyle = color; ctx.font = `900 ${Math.round(p.scale * 0.34)}px system-ui`;
    ctx.fillText(label, p.x, p.y);
  }
  ctx.font = '700 13px system-ui'; ctx.fillStyle = 'rgba(28,77,130,.65)';
  for (const y of [10, 20, 30]) {
    const p = project(-SHEET.halfWidth + 0.25, y);
    ctx.fillText(`${y}m`, p.x, p.y);
  }
  const hack = project(0, SHEET.hackY);
  ctx.fillStyle = '#24425f'; ctx.fillRect(hack.x - 26, hack.y - 4, 52, 8);
  drawMeltingHouse(ctx, time, islandR);
}

// The house itself: open water where the rings used to be, foam on both
// shores, warning buoys, and the island that is left.
function drawMeltingHouse(ctx, time, islandR) {
  const full = SHEET.houseR, c = project(0, SHEET.houseY);
  if (islandR < full) {
    const water = ctx.createRadialGradient(c.x, c.y, islandR * c.scale * 0.4, c.x, c.y, full * c.scale);
    water.addColorStop(0, '#1d7fd1'); water.addColorStop(0.75, '#0f5fa8'); water.addColorStop(1, '#0a4a86');
    disc(ctx, 0, SHEET.houseY, full, water);
    ctx.strokeStyle = 'rgba(190,235,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const rr = islandR + 0.18 + ((i * 0.23 + time * 0.07) % Math.max(0.2, full - islandR - 0.1));
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rr * c.scale, rr * c.scale * 0.52, 0,
                  Math.PI * (0.15 + i * 0.22), Math.PI * (0.75 + i * 0.22));
      ctx.stroke();
    }
    for (const rr of [islandR + 0.03, full - 0.02]) {
      ctx.strokeStyle = 'rgba(240,252,255,.9)'; ctx.lineWidth = 3;
      ctx.setLineDash([9, 7]); ctx.lineDashOffset = -time * 14;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, rr * c.scale, rr * c.scale * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke(); ctx.setLineDash([]);
    }
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 + 0.4, rr = (islandR + full) / 2;
      const p = project(Math.cos(a) * rr, SHEET.houseY + Math.sin(a) * rr);
      const bob = Math.sin(time * 2.4 + i * 1.7) * 2;
      ctx.fillStyle = i % 2 ? '#f6c90e' : '#e53e3e';
      ctx.beginPath(); ctx.arc(p.x, p.y + bob, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 5, p.y + bob - 1.5, 10, 3);
    }
  }
  const rings = ['#2b6cb0', '#f7fafc', '#c53030', '#f7fafc'];
  [islandR, islandR * 0.66, islandR * 0.34, Math.max(0.07, islandR * 0.1)]
    .forEach((r, i) => disc(ctx, 0, SHEET.houseY, r, rings[i]));
  ctx.fillStyle = '#1a365d';
  ctx.beginPath(); ctx.arc(c.x, c.y, 4, 0, Math.PI * 2); ctx.fill();
}

// Ripples and rising bubbles over every wreck.
export function drawWrecks(ctx, stones, time) {
  for (const s of stones) {
    if (!s.live || !s.drowned) continue;
    const p = project(s.x, s.y), r = Math.max(20, SHEET.stoneR * p.scale * 2.6);
    for (let i = 0; i < 3; i++) {
      const rr = r * (0.55 + i * 0.3 + 0.08 * Math.sin(time * 2 + i + s.x * 5));
      ctx.strokeStyle = `rgba(200,240,255,${0.75 - i * 0.2})`; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, rr, rr * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(230,250,255,.85)';
    for (let i = 0; i < 5; i++) {
      const bx = p.x + Math.sin(time * 1.8 + i * 2.4 + s.y) * r * 0.55;
      const by = p.y - ((time * 14 + i * 9) % 22);
      ctx.beginPath(); ctx.arc(bx, by, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawBrushTrail(ctx, stones) {
  for (const s of stones) for (const p of s.trail) {
    const q = project(p.x, p.y);
    ctx.globalAlpha = 0.34 * p.life;
    ctx.fillStyle = '#57c7ff';
    ctx.beginPath();
    ctx.ellipse(q.x, q.y, 0.34 * q.scale, 0.17 * q.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawStone(ctx, s, highlight) {
  if (!s.live) return;
  const base = project(s.x, s.y), r = Math.max(13, SHEET.stoneR * base.scale * 1.45);
  ctx.fillStyle = 'rgba(20,50,80,.35)';
  ctx.beginPath();
  ctx.ellipse(base.x + r * 0.25, base.y + r * 0.22, r * 1.05, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const top = project(s.x, s.y, 0.16);
  const body = ctx.createLinearGradient(base.x - r, 0, base.x + r, 0);
  body.addColorStop(0, '#4a5568'); body.addColorStop(0.35, '#a0aec0'); body.addColorStop(1, '#2d3748');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, r, r * 0.48, 0, 0, Math.PI);
  ctx.lineTo(top.x + r, top.y);
  ctx.ellipse(top.x, top.y, r, r * 0.48, 0, 0, Math.PI, true);
  ctx.closePath(); ctx.fill();
  const dome = ctx.createRadialGradient(top.x - r * 0.3, top.y - r * 0.2, r * 0.1, top.x, top.y, r);
  dome.addColorStop(0, '#e2e8f0'); dome.addColorStop(1, '#718096');
  ctx.fillStyle = dome;
  ctx.beginPath(); ctx.ellipse(top.x, top.y, r, r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
  const color = s.team === 'you' ? '#e53e3e' : '#f6c90e';
  ctx.strokeStyle = color; ctx.lineWidth = Math.max(3, r * 0.3); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(top.x - r * 0.55, top.y);
  ctx.quadraticCurveTo(top.x, top.y - r * 0.85, top.x + r * 0.55, top.y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(top.x, top.y - r * 0.08, r * 0.34, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  if (s.drowned) {
    ctx.fillStyle = 'rgba(18,110,190,.55)';
    ctx.beginPath(); ctx.ellipse(base.x, base.y, r * 1.05, r * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(240,252,255,.95)'; ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.beginPath(); ctx.ellipse(base.x, base.y, r * 1.12, r * 0.56, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.font = `900 ${Math.max(13, r * 0.62)}px system-ui`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(4,32,64,.85)';
    ctx.strokeText('DROWNED', base.x, top.y - r * 1.15);
    ctx.fillStyle = '#bfe9ff';
    ctx.fillText('DROWNED', base.x, top.y - r * 1.15);
    ctx.textAlign = 'left';
  }
  if (highlight) {
    ctx.strokeStyle = '#57c7ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(base.x, base.y, r * 1.45, r * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// Two sweepers scrubbing ahead of the running stone.
export function drawSweepers(ctx, s, time) {
  if (!s || !s.live) return;
  for (const side of [-1, 1]) {
    const p = project(s.x + side * 0.42, s.y + 0.75);
    const h = 0.62 * p.scale, scrub = Math.sin(time * 26 + side) * 0.08 * p.scale;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#1a202c'; ctx.lineWidth = Math.max(3, p.scale * 0.045);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - h * 0.45); ctx.lineTo(p.x - side * h * 0.16, p.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p.x, p.y - h * 0.45); ctx.lineTo(p.x + side * h * 0.2, p.y); ctx.stroke();
    ctx.strokeStyle = s.team === 'you' ? '#c53030' : '#b7791f';
    ctx.lineWidth = Math.max(4, p.scale * 0.07);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - h * 0.45); ctx.lineTo(p.x + side * h * 0.14, p.y - h * 0.95); ctx.stroke();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(p.x + side * h * 0.16, p.y - h * 1.08, Math.max(3, p.scale * 0.075), 0, Math.PI * 2); ctx.fill();
    const head = project(s.x + side * 0.2, s.y + 0.42);
    ctx.strokeStyle = '#744210'; ctx.lineWidth = Math.max(2, p.scale * 0.03);
    ctx.beginPath(); ctx.moveTo(p.x + side * h * 0.1, p.y - h * 0.8); ctx.lineTo(head.x + scrub, head.y); ctx.stroke();
    ctx.fillStyle = '#f6c90e';
    ctx.fillRect(head.x + scrub - p.scale * 0.13, head.y - 3, p.scale * 0.26, 6);
  }
}

export function drawAim(ctx, angle, power, spin) {
  const from = project(0, SHEET.hackY, 0.16);
  ctx.strokeStyle = 'rgba(87,199,255,.9)'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.moveTo(from.x, from.y);
  for (let d = 2; d <= 36; d += 2) {
    const bend = spin * 0.55 * Math.pow(d / 36, 2);
    const p = project(Math.tan(angle) * d + bend, SHEET.hackY + d, 0.05);
    ctx.lineTo(p.x, p.y);
  }
  ctx.stroke(); ctx.setLineDash([]);
  const end = project(Math.tan(angle) * 35.3 + spin * 0.53, SHEET.hackY + 35.3);
  ctx.strokeStyle = '#57c7ff'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(end.x, end.y, 15 + 4 * Math.sin(power * 9), 0, Math.PI * 2); ctx.stroke();
}

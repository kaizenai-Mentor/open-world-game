'use strict';
/* Saltmere Vale — a complete open-world game in one canvas.
   Explore a hand-painted vale, talk to its people, fight its wild things,
   gather fallen star shards and relight the five beacons. */

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const VW = 1280, VH = 720;

function fitCanvas() {
  const s = Math.min(window.innerWidth / VW, window.innerHeight / VH);
  cv.style.width = Math.floor(VW * s) + 'px';
  cv.style.height = Math.floor(VH * s) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- terrain
const terrain = document.createElement('canvas');
terrain.width = WORLD.W; terrain.height = WORLD.H;
(function paintTerrain() {
  const g = terrain.getContext('2d');
  const rng = mulberry32(777);
  const blob = (x, y, r, color, alpha) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = alpha; g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
  };
  g.fillStyle = '#79a855'; g.fillRect(0, 0, WORLD.W, WORLD.H);
  // Biome washes
  blob(1750, 1050, 760, '#4d7a45', 0.85);          // pine forest floor
  blob(650, 1950, 640, '#93c25e', 0.8);            // clovermeadow
  blob(620, 1180, 520, '#8ab45e', 0.7);            // village green
  blob(3050, 700, 820, '#e3c07e', 0.95);           // amber dunes
  blob(3050, 1850, 620, '#9a9484', 0.9);           // sunken court stone
  blob(1800, 2380, 1100, '#e8d9a0', 0.85);         // shore sand
  // Frostmere: a snowy cap with a soft southern edge
  const snow = g.createLinearGradient(0, 0, 0, 760);
  snow.addColorStop(0, '#eef3f7'); snow.addColorStop(0.72, '#dde8ee'); snow.addColorStop(1, 'rgba(221,232,238,0)');
  g.fillStyle = snow;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(2050, 0);
  for (let x = 2050; x >= 0; x -= 90) g.lineTo(x, 600 + Math.sin(x * 0.006) * 90 + rng() * 40);
  g.closePath(); g.fill();
  blob(1980, 260, 520, '#79a855', 0.9);
  blob(1750, 520, 460, '#6f9f52', 0.75);
  // Dune ripples
  g.strokeStyle = 'rgba(190,150,80,.45)'; g.lineWidth = 5;
  for (let i = 0; i < 46; i++) {
    const x = 2450 + rng() * 1100, y = 120 + rng() * 1150;
    g.beginPath(); g.arc(x, y, 40 + rng() * 90, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  }
  // Grass texture flecks
  for (let i = 0; i < 9000; i++) {
    const x = rng() * WORLD.W, y = rng() * WORLD.H;
    g.fillStyle = rng() < 0.5 ? 'rgba(255,255,220,.10)' : 'rgba(30,60,30,.12)';
    g.fillRect(x, y, 3, 6);
  }
  // Roads
  for (const road of WORLD.roads) {
    for (const [w, style] of [[34, 'rgba(150,118,78,.55)'], [24, '#c8a878'], [16, '#d8bc8c']]) {
      g.strokeStyle = style; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(road[0][0], road[0][1]);
      for (let i = 1; i < road.length - 1; i++) {
        const mx = (road[i][0] + road[i + 1][0]) / 2, my = (road[i][1] + road[i + 1][1]) / 2;
        g.quadraticCurveTo(road[i][0], road[i][1], mx, my);
      }
      g.lineTo(road[road.length - 1][0], road[road.length - 1][1]);
      g.stroke();
    }
  }
  // Village plaza
  g.fillStyle = '#cbb086';
  g.beginPath(); g.ellipse(640, 1180, 190, 130, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(140,110,70,.5)'; g.lineWidth = 3;
  for (let r = 40; r < 190; r += 38) { g.beginPath(); g.ellipse(640, 1180, r, r * 0.68, 0, 0, 7); g.stroke(); }
  // Sunken Court floor
  g.fillStyle = '#a8a08e';
  g.beginPath(); g.ellipse(3050, 1850, 340, 270, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(90,84,70,.55)'; g.lineWidth = 4;
  for (let r = 60; r < 340; r += 56) { g.beginPath(); g.ellipse(3050, 1850, r, r * 0.79, 0, 0, 7); g.stroke(); }
  // Lake Lumen
  const lk = WORLD.lake;
  const lg = g.createRadialGradient(lk.x, lk.y, 40, lk.x, lk.y, lk.rx);
  lg.addColorStop(0, '#7fd4e8'); lg.addColorStop(0.75, '#3d9ec4'); lg.addColorStop(1, '#2d7ea8');
  g.fillStyle = '#e8d9a0';
  g.beginPath(); g.ellipse(lk.x, lk.y, lk.rx + 26, lk.ry + 22, 0, 0, 7); g.fill();
  g.fillStyle = lg;
  g.beginPath(); g.ellipse(lk.x, lk.y, lk.rx, lk.ry, 0, 0, 7); g.fill();
  // Sea
  const sg = g.createLinearGradient(0, WORLD.seaY, 0, WORLD.H);
  sg.addColorStop(0, '#57b8d8'); sg.addColorStop(1, '#1d6a9a');
  g.fillStyle = sg; g.fillRect(0, WORLD.seaY, WORLD.W, WORLD.H - WORLD.seaY);
  g.fillStyle = 'rgba(255,255,255,.75)';
  g.beginPath();
  for (let x = 0; x <= WORLD.W; x += 40) g.lineTo(x, WORLD.seaY + Math.sin(x * 0.02) * 7);
  g.lineTo(WORLD.W, WORLD.seaY + 16); g.lineTo(0, WORLD.seaY + 16); g.closePath(); g.fill();
})();

// ---------------------------------------------------------------- state
const G = {
  mode: 'title',           // title | play | dialog | map | pause | dead | win
  t: 0,
  clock: 9.5,              // hour of day, 0..24
  cam: { x: 640, y: 1180 },
  player: null,
  enemies: [], particles: [], floaters: [], drops: [],
  beaconsLit: new Set(),
  shardsGot: 0, chestsOpened: 0, kills: 0, coins: 12,
  talkedElder: false, bossDown: false, won: false,
  regionName: '', regionTimer: 0,
  dialog: null, toast: '', toastTimer: 0,
  channel: null, rain: 0, shake: 0,
  discovered: new Set(['Emberwick Village']),
  startedAt: 0,
};

function newPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, r: 17, face: 1, aim: 0, hp: 100, maxHp: 100,
    stamina: 100, level: 1, xp: 0, xpNext: 60, potions: 3, swing: 0, swingCd: 0,
    hurtCd: 0, walkPhase: 0, respawn: { x: 640, y: 1180 } };
}

const ENEMY_TYPES = {
  slime:   { hp: 30,  speed: 62,  dmg: 7,  xp: 14, r: 19, color: '#5fd68a', name: 'Meadow slime' },
  wolf:    { hp: 55,  speed: 138, dmg: 12, xp: 26, r: 20, color: '#7a7f8c', name: 'Pine wolf' },
  scorpion:{ hp: 48,  speed: 105, dmg: 14, xp: 30, r: 19, color: '#d8a04d', name: 'Amber scorpion' },
  wraith:  { hp: 80,  speed: 92,  dmg: 17, xp: 48, r: 21, color: '#8a7fd8', name: 'Court wraith' },
  frostimp:{ hp: 42,  speed: 118, dmg: 10, xp: 24, r: 17, color: '#a8dcf0', name: 'Frost imp' },
  warden:  { hp: 420, speed: 88,  dmg: 24, xp: 220, r: 34, color: '#4a4460', name: 'The Hollow Warden' },
};
function spawnEnemies() {
  const spots = [];
  const add = (type, x, y) => spots.push({ type, x, y });
  for (let i = 0; i < 9; i++) add('slime', 420 + i * 130, 1650 + (i % 3) * 220);
  for (let i = 0; i < 8; i++) add('wolf', 1400 + (i % 4) * 260, 760 + Math.floor(i / 4) * 520);
  for (let i = 0; i < 7; i++) add('scorpion', 2620 + (i % 4) * 240, 420 + Math.floor(i / 4) * 480);
  for (let i = 0; i < 6; i++) add('frostimp', 620 + (i % 3) * 360, 260 + Math.floor(i / 3) * 300);
  for (let i = 0; i < 7; i++) add('wraith', 2820 + (i % 4) * 170, 1620 + Math.floor(i / 4) * 420);
  add('slime', 1950, 2050); add('slime', 1250, 1420); add('wolf', 2150, 1150);
  add('warden', 3050, 1680);
  G.enemies = spots.map((s, i) => {
    const b = ENEMY_TYPES[s.type];
    return { id: i, type: s.type, x: s.x, y: s.y, homeX: s.x, homeY: s.y,
      hp: b.hp, maxHp: b.hp, vx: 0, vy: 0, phase: Math.random() * 7,
      hitCd: 0, flash: 0, dead: false, respawnAt: 0 };
  });
}

function resetGame() {
  G.player = newPlayer(640, 1240);
  G.beaconsLit = new Set();
  G.shardsGot = 0; G.chestsOpened = 0; G.kills = 0; G.coins = 12;
  G.talkedElder = false; G.bossDown = false; G.won = false;
  G.clock = 9.5; G.particles = []; G.floaters = []; G.drops = [];
  G.discovered = new Set(['Emberwick Village']);
  for (const s of WORLD.shards) s.taken = false;
  for (const c of WORLD.chests) c.opened = false;
  spawnEnemies();
  G.cam.x = G.player.x; G.cam.y = G.player.y;
  G.regionName = 'Emberwick Village'; G.regionTimer = 3;
}
resetGame();

// ---------------------------------------------------------------- input
const keys = {};
const mouse = { x: VW / 2, y: VH / 2, down: false };
let touchMove = null;

function canvasPos(e) {
  const r = cv.getBoundingClientRect();
  const cx = (e.touches ? e.touches[0].clientX : e.clientX);
  const cy = (e.touches ? e.touches[0].clientY : e.clientY);
  return { x: (cx - r.left) / r.width * VW, y: (cy - r.top) / r.height * VH };
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (keys[k]) return;
  keys[k] = true;
  SND.unlock();
  handleKey(k);
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
cv.addEventListener('mousemove', (e) => { const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; });
cv.addEventListener('mousedown', (e) => {
  SND.unlock();
  const p = canvasPos(e); mouse.x = p.x; mouse.y = p.y; mouse.down = true;
  handleClick(p.x, p.y);
});
window.addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('touchstart', (e) => {
  e.preventDefault(); SND.unlock();
  const p = canvasPos(e);
  if (G.mode === 'title' || G.mode === 'win' || G.mode === 'dead') { handleClick(p.x, p.y); return; }
  if (p.x < VW * 0.45) touchMove = { sx: p.x, sy: p.y, x: p.x, y: p.y };
  else { mouse.x = p.x; mouse.y = p.y; trySwing(); }
}, { passive: false });
cv.addEventListener('touchmove', (e) => {
  e.preventDefault();
  if (touchMove) { const p = canvasPos(e); touchMove.x = p.x; touchMove.y = p.y; }
}, { passive: false });
cv.addEventListener('touchend', (e) => { e.preventDefault(); touchMove = null; }, { passive: false });

const PLAY_BTN = { x: VW / 2 - 150, y: 528, w: 300, h: 58 };
function handleClick(x, y) {
  if (G.mode === 'title' || G.mode === 'win') {
    if (x > PLAY_BTN.x && x < PLAY_BTN.x + PLAY_BTN.w && y > PLAY_BTN.y && y < PLAY_BTN.y + PLAY_BTN.h) startPlay();
    return;
  }
  if (G.mode === 'dead') { respawn(); return; }
  if (G.mode === 'dialog') { advanceDialog(); return; }
  if (G.mode === 'play') trySwing();
}
function handleKey(k) {
  if (G.mode === 'title' && (k === 'enter' || k === ' ')) startPlay();
  else if (G.mode === 'win' && (k === 'enter' || k === 'r')) startPlay();
  else if (G.mode === 'dead' && (k === 'enter' || k === ' ')) respawn();
  else if (G.mode === 'dialog' && (k === 'e' || k === 'enter' || k === ' ')) advanceDialog();
  else if (k === 'm' && (G.mode === 'play' || G.mode === 'map')) G.mode = G.mode === 'map' ? 'play' : 'map';
  else if ((k === 'p' || k === 'escape') && (G.mode === 'play' || G.mode === 'pause' || G.mode === 'map'))
    G.mode = G.mode === 'play' ? 'pause' : 'play';
  else if (k === 'e' && G.mode === 'play') tryInteract();
  else if (k === 'q' && G.mode === 'play') drinkPotion();
  else if (k === ' ' && G.mode === 'play') trySwing();
  else if (k === 'n') { const m = SND.toggleMute(); toast(m ? 'Sound off' : 'Sound on'); }
  else if (k === 'r' && G.mode === 'play') { resetGame(); toast('A new morning in Saltmere Vale'); }
}
function startPlay() {
  resetGame();
  G.mode = 'play';
  G.startedAt = performance.now();
  toast('Talk to Elder Maren in the plaza — press E');
}
function toast(msg) { G.toast = msg; G.toastTimer = 4.2; }

// ---------------------------------------------------------------- gameplay
function solidAt(x, y, r) {
  if (x < 40 + r || y < 40 + r || x > WORLD.W - 40 - r || y > WORLD.seaY + 26) return true;
  const lk = WORLD.lake;
  if (((x - lk.x) / (lk.rx - 6)) ** 2 + ((y - lk.y) / (lk.ry - 6)) ** 2 < 1) return true;
  for (const h of WORLD.houses)
    if (Math.abs(x - h.x) < h.w / 2 + r - 6 && Math.abs(y - h.y) < h.h / 2 + r - 14) return true;
  for (const t of WORLD.trees)
    if (Math.abs(x - t.x) < 46 && Math.abs(y - t.y) < 46 && Math.hypot(x - t.x, y - t.y) < 15 * t.s + r - 6) return true;
  for (const rk of WORLD.rocks)
    if (Math.abs(x - rk.x) < 52 && Math.abs(y - rk.y) < 52 && Math.hypot(x - rk.x, y - rk.y) < 20 * rk.s + r - 8) return true;
  for (const p of WORLD.pillars)
    if (Math.hypot(x - p.x, y - p.y) < 22 + r - 6) return true;
  for (const b of WORLD.beacons)
    if (Math.hypot(x - b.x, y - b.y) < 34 + r - 8) return true;
  return false;
}
function moveActor(a, dx, dy, r) {
  if (!solidAt(a.x + dx, a.y, r)) a.x += dx;
  if (!solidAt(a.x, a.y + dy, r)) a.y += dy;
}

function burst(x, y, color, n, speed, life, size) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = (0.3 + Math.random() * 0.7) * (speed || 140);
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      life: (life || 0.6) * (0.5 + Math.random() * 0.8), maxLife: life || 0.6,
      color, size: (size || 4) * (0.6 + Math.random() * 0.9), grav: 160 });
  }
}
function floater(x, y, text, color) {
  G.floaters.push({ x, y, text, color: color || '#fff', life: 1.4 });
}

function trySwing() {
  const p = G.player;
  if (G.mode !== 'play' || p.swingCd > 0) return;
  p.swing = 0.22; p.swingCd = 0.34;
  SND.swing();
  const dmg = 16 + p.level * 4;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = dist(p, e);
    if (d > 96 + ENEMY_TYPES[e.type].r) continue;
    let da = Math.atan2(e.y - p.y, e.x - p.x) - p.aim;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > 1.25) continue;
    hurtEnemy(e, dmg + Math.floor(Math.random() * 8), Math.atan2(e.y - p.y, e.x - p.x));
  }
}
function hurtEnemy(e, dmg, angle) {
  e.hp -= dmg; e.flash = 0.15;
  e.vx += Math.cos(angle) * 260; e.vy += Math.sin(angle) * 260;
  burst(e.x, e.y - 10, ENEMY_TYPES[e.type].color, 10, 150, 0.5, 4);
  floater(e.x, e.y - 42, String(dmg), '#ffe9a8');
  SND.hit();
  if (e.hp <= 0 && !e.dead) killEnemy(e);
}
function killEnemy(e) {
  e.dead = true; e.respawnAt = G.t + (e.type === 'warden' ? 1e9 : 45);
  G.kills++;
  const b = ENEMY_TYPES[e.type];
  burst(e.x, e.y - 12, b.color, 30, 210, 0.9, 5);
  burst(e.x, e.y - 12, '#fff3c4', 14, 150, 0.7, 3);
  gainXp(b.xp);
  floater(e.x, e.y - 58, '+' + b.xp + ' XP', '#b8f0c8');
  if (Math.random() < 0.45) G.drops.push({ x: e.x + 14, y: e.y + 8, kind: 'coin', phase: Math.random() * 7 });
  if (Math.random() < 0.16) G.drops.push({ x: e.x - 14, y: e.y + 10, kind: 'heart', phase: Math.random() * 7 });
  if (e.type === 'warden') {
    G.bossDown = true;
    toast('The Hollow Warden crumbles into moths and quiet.');
    checkWin();
  }
}
function gainXp(n) {
  const p = G.player;
  p.xp += n;
  while (p.xp >= p.xpNext) {
    p.xp -= p.xpNext; p.level++; p.xpNext = Math.floor(p.xpNext * 1.45);
    p.maxHp += 14; p.hp = p.maxHp;
    burst(p.x, p.y - 20, '#ffe97a', 36, 190, 1, 4);
    floater(p.x, p.y - 70, 'LEVEL ' + p.level + '!', '#ffe97a');
    SND.level();
  }
}
function drinkPotion() {
  const p = G.player;
  if (p.potions <= 0) { toast('No potions left — Sef in the dunes can help'); return; }
  if (p.hp >= p.maxHp) { toast('Already hale and hearty'); return; }
  p.potions--; p.hp = clamp(p.hp + 55, 0, p.maxHp);
  burst(p.x, p.y - 16, '#ff9ab8', 18, 110, 0.8, 4);
  floater(p.x, p.y - 56, '+55', '#ffb8cc');
  SND.potion();
}

function nearestInteract() {
  const p = G.player;
  let best = null, bestD = 92;
  const consider = (kind, obj, label) => {
    const d = dist(p, obj);
    if (d < bestD) { bestD = d; best = { kind, obj, label }; }
  };
  for (const n of WORLD.npcs) consider('npc', n, 'E — Talk to ' + n.name);
  for (const b of WORLD.beacons)
    if (!G.beaconsLit.has(b.id)) consider('beacon', b, 'Hold E — Light the ' + b.name);
  for (const s of WORLD.shrines) consider('shrine', s, 'E — Rest at ' + s.name);
  for (const c of WORLD.chests)
    if (!c.opened) consider('chest', c, 'E — Open the weathered chest');
  return best;
}
function tryInteract() {
  const it = nearestInteract();
  if (!it) return;
  const p = G.player;
  if (it.kind === 'npc') {
    const n = it.obj;
    G.dialog = { npc: n, idx: 0 };
    G.mode = 'dialog';
    SND.talk();
    if (n.name === 'Elder Maren' && !G.talkedElder) {
      G.talkedElder = true;
      p.potions += 1;
      floater(p.x, p.y - 60, '+1 potion', '#ffb8cc');
    }
    if (n.name === 'Sef' && p.potions < 5) {
      p.potions = Math.min(5, p.potions + 2);
      floater(p.x, p.y - 60, 'Potions topped up', '#ffb8cc');
    }
  } else if (it.kind === 'shrine') {
    p.hp = p.maxHp; p.stamina = 100;
    p.respawn = { x: it.obj.x, y: it.obj.y + 46 };
    burst(it.obj.x, it.obj.y - 30, '#a8e8ff', 26, 130, 0.9, 4);
    toast(it.obj.name + ' remembers you. Health restored.');
    SND.pickup();
  } else if (it.kind === 'chest') {
    it.obj.opened = true; G.chestsOpened++;
    const coins = 18 + Math.floor(Math.random() * 22);
    G.coins += coins;
    if (Math.random() < 0.7) p.potions++;
    burst(it.obj.x, it.obj.y - 14, '#ffd76a', 26, 170, 0.8, 4);
    floater(it.obj.x, it.obj.y - 52, '+' + coins + ' coins', '#ffd76a');
    toast('The chest held ' + coins + ' coins and something fizzy.');
    SND.chest();
  } else if (it.kind === 'beacon') {
    G.channel = { beacon: it.obj, t: 0 };
  }
}
function advanceDialog() {
  if (!G.dialog) { G.mode = 'play'; return; }
  G.dialog.idx++;
  SND.talk();
  if (G.dialog.idx >= G.dialog.npc.lines.length) {
    G.dialog = null;
    G.mode = 'play';
    if (G.talkedElder && G.beaconsLit.size === 0)
      toast('Quest: light the five beacons. Press M for the map.');
  }
}
function lightBeacon(b) {
  G.beaconsLit.add(b.id);
  G.channel = null;
  burst(b.x, b.y - 90, '#ffb84d', 60, 260, 1.4, 5);
  burst(b.x, b.y - 90, '#fff3c4', 34, 180, 1.1, 4);
  G.shake = 0.35;
  SND.beacon();
  gainXp(60);
  toast(b.name + ' burns again! (' + G.beaconsLit.size + ' of 5)');
  checkWin();
}
function checkWin() {
  if (G.won) return;
  if (G.beaconsLit.size >= 5 && G.bossDown) {
    G.won = true;
    G.mode = 'win';
    SND.win();
  } else if (G.beaconsLit.size >= 5 && !G.bossDown) {
    toast('All beacons lit — now face the Hollow Warden at the Sunken Court!');
  }
}
function respawn() {
  const p = G.player;
  p.x = p.respawn.x; p.y = p.respawn.y;
  p.hp = p.maxHp; p.stamina = 100; p.hurtCd = 2;
  G.coins = Math.max(0, G.coins - 5);
  G.mode = 'play';
  toast('You wake at the shrine, smelling of rain and second chances.');
}
function hurtPlayer(dmg, fromX, fromY) {
  const p = G.player;
  if (p.hurtCd > 0 || G.mode !== 'play') return;
  p.hp -= dmg; p.hurtCd = 0.55; G.shake = Math.max(G.shake, 0.22);
  const a = Math.atan2(p.y - fromY, p.x - fromX);
  moveActor(p, Math.cos(a) * 26, Math.sin(a) * 26, p.r);
  burst(p.x, p.y - 14, '#ff8a7a', 12, 150, 0.5, 4);
  floater(p.x, p.y - 54, '-' + dmg, '#ff9a8a');
  SND.hurt();
  if (p.hp <= 0) { p.hp = 0; G.mode = 'dead'; SND.death(); }
}

function questText() {
  if (!G.talkedElder) return ['Speak with Elder Maren', 'in Emberwick plaza'];
  if (G.beaconsLit.size < 5)
    return ['Light the five beacons', G.beaconsLit.size + ' of 5 burning · shards ' + G.shardsGot + '/12'];
  if (!G.bossDown) return ['Defeat the Hollow Warden', 'at the Sunken Court, south-east'];
  return ['The vale is safe', 'Free-roam: shards ' + G.shardsGot + '/12 · chests ' + G.chestsOpened + '/6'];
}

// ---------------------------------------------------------------- update
function update(dt) {
  G.t += dt;
  if (G.toastTimer > 0) G.toastTimer -= dt;
  if (G.regionTimer > 0) G.regionTimer -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt);
  // Particles and floaters always drift, even behind menus.
  for (const pt of G.particles) {
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += pt.grav * dt; pt.vx *= 0.96;
  }
  G.particles = G.particles.filter((pt) => pt.life > 0);
  for (const f of G.floaters) { f.life -= dt; f.y -= 34 * dt; }
  G.floaters = G.floaters.filter((f) => f.life > 0);

  if (G.mode === 'title') {
    if (G.shotFreeze) return;
    // Slow aerial drift over the vale behind the title.
    G.cam.x = 1800 + Math.cos(G.t * 0.045) * 1050;
    G.cam.y = 1300 + Math.sin(G.t * 0.06) * 720;
    return;
  }
  if (G.mode !== 'play') return;

  const p = G.player;
  G.clock = (G.clock + dt / 55) % 24;               // a full day ≈ 22 minutes
  G.rain = Math.max(0, G.rain - dt * 0.02);
  if (Math.random() < dt * 0.004) G.rain = 1;

  // Movement (keyboard or touch joystick)
  let mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
  let my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
  if (touchMove) {
    mx = clamp((touchMove.x - touchMove.sx) / 55, -1, 1);
    my = clamp((touchMove.y - touchMove.sy) / 55, -1, 1);
  }
  const mag = Math.hypot(mx, my);
  const sprinting = (keys['shift'] || keys['shiftleft']) && mag > 0.1 && p.stamina > 1;
  const speed = sprinting ? 335 : 218;
  if (mag > 0.1) {
    moveActor(p, (mx / Math.max(1, mag)) * speed * dt, (my / Math.max(1, mag)) * speed * dt, p.r);
    p.face = mx < -0.1 ? -1 : mx > 0.1 ? 1 : p.face;
    p.walkPhase += dt * (sprinting ? 13 : 9.5);
    if (sprinting) p.stamina = Math.max(0, p.stamina - 26 * dt);
    if (Math.random() < dt * (sprinting ? 14 : 5))
      G.particles.push({ x: p.x + (Math.random() - 0.5) * 16, y: p.y + 16,
        vx: (Math.random() - 0.5) * 30, vy: -18, life: 0.45, maxLife: 0.45,
        color: 'rgba(230,220,190,.8)', size: 3.4, grav: -30 });
  }
  if (!sprinting) p.stamina = clamp(p.stamina + 17 * dt, 0, 100);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.swing = Math.max(0, p.swing - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  if (mouse.down && p.swingCd <= 0) trySwing();

  // Aim follows the mouse in world space.
  const wx = G.cam.x + (mouse.x - VW / 2), wy = G.cam.y + (mouse.y - VH / 2);
  p.aim = Math.atan2(wy - p.y, wx - p.x);
  if (Math.abs(Math.cos(p.aim)) > 0.25) p.face = Math.cos(p.aim) < 0 ? -1 : 1;

  // Beacon channelling: hold E beside an unlit beacon.
  if (G.channel) {
    const b = G.channel.beacon;
    if (!keys['e'] || dist(p, b) > 110) G.channel = null;
    else {
      G.channel.t += dt;
      if (Math.random() < dt * 22)
        G.particles.push({ x: b.x + (Math.random() - 0.5) * 60, y: b.y - 20,
          vx: (Math.random() - 0.5) * 24, vy: -120 - Math.random() * 90,
          life: 0.7, maxLife: 0.7, color: '#ffb84d', size: 4, grav: -60 });
      if (G.channel.t >= 1.6) lightBeacon(b);
    }
  } else if (keys['e']) {
    const it = nearestInteract();
    if (it && it.kind === 'beacon') G.channel = { beacon: it.obj, t: 0 };
  }

  // Pickups
  for (const s of WORLD.shards) {
    if (!s.taken && dist(p, s) < 42) {
      s.taken = true; G.shardsGot++;
      burst(s.x, s.y - 18, '#a8e8ff', 24, 160, 0.9, 4);
      floater(s.x, s.y - 52, 'Star shard ' + G.shardsGot + '/12', '#a8e8ff');
      gainXp(20); SND.shard();
      if (G.shardsGot === 12) { toast('Every star shard gathered — the sky approves.'); gainXp(120); }
    }
  }
  for (const d of G.drops) {
    if (dist(p, d) < 40 && !d.got) {
      d.got = true;
      if (d.kind === 'coin') { G.coins += 3; floater(d.x, d.y - 30, '+3 coins', '#ffd76a'); }
      else { p.hp = clamp(p.hp + 22, 0, p.maxHp); floater(d.x, d.y - 30, '+22', '#ffb8cc'); }
      SND.pickup();
    }
  }
  G.drops = G.drops.filter((d) => !d.got);

  // Enemies
  for (const e of G.enemies) {
    if (e.dead) {
      if (G.t >= e.respawnAt && e.type !== 'warden') {
        e.dead = false; e.hp = e.maxHp; e.x = e.homeX; e.y = e.homeY;
      }
      continue;
    }
    const b = ENEMY_TYPES[e.type];
    e.flash = Math.max(0, e.flash - dt);
    e.hitCd = Math.max(0, e.hitCd - dt);
    e.phase += dt * 6;
    const d = dist(p, e);
    const aggro = e.type === 'warden' ? 520 : 330;
    let vx = e.vx, vy = e.vy;
    e.vx *= 0.82; e.vy *= 0.82;
    if (d < aggro && d > b.r + p.r - 2) {
      const a = Math.atan2(p.y - e.y, p.x - e.x);
      const wob = e.type === 'slime' ? 0.55 + 0.45 * Math.sin(e.phase * 1.6) : 1;
      vx += Math.cos(a) * b.speed * wob;
      vy += Math.sin(a) * b.speed * wob;
    } else if (d >= aggro) {
      // Wander home, unhurried.
      const a = Math.atan2(e.homeY - e.y, e.homeX - e.x) + Math.sin(G.t * 0.5 + e.id) * 0.9;
      if (Math.hypot(e.homeX - e.x, e.homeY - e.y) > 30) {
        vx += Math.cos(a) * b.speed * 0.28; vy += Math.sin(a) * b.speed * 0.28;
      }
    }
    moveActor(e, vx * dt, vy * dt, b.r - 4);
    if (d < b.r + p.r + 4 && e.hitCd <= 0) {
      e.hitCd = 0.9;
      hurtPlayer(b.dmg, e.x, e.y);
    }
    if (e.type === 'warden' && d < 460 && Math.random() < dt * 0.5) {
      burst(e.x, e.y - 40, '#8a7fd8', 8, 120, 0.8, 4);
    }
  }

  // Region discovery banner
  const region = WORLD.regionAt(p.x, p.y);
  if (region.name !== G.regionName) {
    G.regionName = region.name;
    G.regionTimer = 3.2;
    if (!G.discovered.has(region.name)) {
      G.discovered.add(region.name);
      gainXp(15);
      floater(p.x, p.y - 74, 'Discovered: ' + region.name + '  +15 XP', '#ffe9a8');
    }
  }

  // Camera follows with a gentle lead toward the aim.
  const tx = p.x + Math.cos(p.aim) * 46, ty = p.y + Math.sin(p.aim) * 30;
  G.cam.x = clamp(lerp(G.cam.x, tx, 1 - Math.pow(0.0015, dt)), VW / 2 - 120, WORLD.W - VW / 2 + 120);
  G.cam.y = clamp(lerp(G.cam.y, ty, 1 - Math.pow(0.0015, dt)), VH / 2 - 90, WORLD.H - VH / 2 + 90);
}

// ---------------------------------------------------------------- drawing
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function shadow(x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,30,20,.28)';
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
}

function drawTree(t) {
  const s = t.s;
  shadow(t.x + 8 * s, t.y + 6 * s, 30 * s, 10 * s);
  ctx.fillStyle = '#6a4a30';
  ctx.fillRect(t.x - 5 * s, t.y - 16 * s, 10 * s, 20 * s);
  if (t.kind === 'pine' || t.kind === 'pine-snow') {
    const base = t.kind === 'pine-snow' ? '#3d6a5c' : '#2f6a3e';
    for (let i = 0; i < 3; i++) {
      const w = (46 - i * 11) * s, y = t.y - (18 + i * 26) * s;
      ctx.fillStyle = i === 2 ? '#3f8450' : base;
      ctx.beginPath();
      ctx.moveTo(t.x - w / 2, y); ctx.lineTo(t.x + w / 2, y); ctx.lineTo(t.x, y - 40 * s);
      ctx.closePath(); ctx.fill();
      if (t.kind === 'pine-snow') {
        ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.beginPath();
        ctx.moveTo(t.x - w * 0.22, y - 26 * s); ctx.lineTo(t.x + w * 0.22, y - 26 * s);
        ctx.lineTo(t.x, y - 40 * s); ctx.closePath(); ctx.fill();
      }
    }
  } else if (t.kind === 'palm') {
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.quadraticCurveTo(t.x + 10 * s, t.y - 42 * s, t.x + 22 * s, t.y - 66 * s); ctx.stroke();
    ctx.strokeStyle = '#4d9a58'; ctx.lineWidth = 6 * s;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath(); ctx.moveTo(t.x + 22 * s, t.y - 66 * s);
      ctx.quadraticCurveTo(t.x + 22 * s + Math.cos(a) * 34 * s, t.y - 66 * s + Math.sin(a) * 20 * s - 14 * s,
        t.x + 22 * s + Math.cos(a) * 52 * s, t.y - 66 * s + Math.sin(a) * 30 * s + 8 * s);
      ctx.stroke();
    }
  } else {
    const c1 = t.kind === 'blossom' ? '#f2a8c4' : '#4d8a3d';
    const c2 = t.kind === 'blossom' ? '#f8c8dc' : '#63a84d';
    const c3 = t.kind === 'blossom' ? '#e88ab0' : '#3d7434';
    for (const [dx, dy, r, c] of [[-20, -38, 27, c3], [20, -40, 28, c3], [0, -62, 32, c1], [-14, -52, 22, c2], [15, -58, 20, c2]]) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(t.x + dx * s, t.y + dy * s, r * s, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,230,.35)';
    ctx.beginPath(); ctx.arc(t.x - 10 * s, t.y - 70 * s, 12 * s, 0, 7); ctx.fill();
  }
}

function drawHouse(h) {
  const x = h.x - h.w / 2, y = h.y - h.h / 2;
  shadow(h.x + 10, h.y + h.h / 2 + 8, h.w * 0.58, 16);
  ctx.fillStyle = '#f0e2c4';
  ctx.fillRect(x, y + 22, h.w, h.h - 22);
  ctx.strokeStyle = 'rgba(120,90,60,.55)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y + 22, h.w, h.h - 22);
  // Timber beams
  ctx.fillStyle = '#8a6a48';
  for (const fx of [0.06, 0.5, 0.9]) ctx.fillRect(x + h.w * fx, y + 22, 6, h.h - 22);
  ctx.fillRect(x, y + h.h * 0.58, h.w, 6);
  // Roof
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 30); ctx.lineTo(h.x, y - 34); ctx.lineTo(x + h.w + 14, y + 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.20)';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 30); ctx.lineTo(h.x, y - 34); ctx.lineTo(h.x, y + 30);
  ctx.closePath(); ctx.fill();
  // Chimney + smoke
  ctx.fillStyle = '#9a8a7a'; ctx.fillRect(x + h.w * 0.72, y - 26, 16, 34);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  for (let i = 0; i < 3; i++) {
    const ph = (G.t * 0.35 + i / 3 + h.x * 0.001) % 1;
    ctx.beginPath();
    ctx.arc(x + h.w * 0.72 + 8 + ph * 22, y - 34 - ph * 44, 6 + ph * 10, 0, 7);
    ctx.fill();
  }
  // Door and glowing windows
  ctx.fillStyle = '#6a4a2e';
  roundRect(ctx, h.x - 14, y + h.h - 46, 28, 46, 10); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  for (const fx of [0.2, 0.74]) {
    roundRect(ctx, x + h.w * fx, y + 42, 22, 24, 4); ctx.fill();
    ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 3;
    ctx.strokeRect(x + h.w * fx, y + 42, 22, 24);
    ctx.beginPath();
    ctx.moveTo(x + h.w * fx + 11, y + 42); ctx.lineTo(x + h.w * fx + 11, y + 66);
    ctx.stroke();
  }
}

function drawBeacon(b) {
  const lit = G.beaconsLit.has(b.id);
  shadow(b.x + 8, b.y + 12, 52, 15);
  // Stone tower
  ctx.fillStyle = '#8d8574';
  ctx.beginPath();
  ctx.moveTo(b.x - 34, b.y + 12); ctx.lineTo(b.x - 22, b.y - 96);
  ctx.lineTo(b.x + 22, b.y - 96); ctx.lineTo(b.x + 34, b.y + 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a39a86';
  ctx.beginPath();
  ctx.moveTo(b.x - 34, b.y + 12); ctx.lineTo(b.x - 22, b.y - 96);
  ctx.lineTo(b.x, b.y - 96); ctx.lineTo(b.x, b.y + 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,64,52,.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const y = b.y - 14 - i * 22, w = 32 - i * 3;
    ctx.beginPath(); ctx.moveTo(b.x - w, y); ctx.lineTo(b.x + w, y); ctx.stroke();
  }
  // Brazier bowl
  ctx.fillStyle = '#4a4038';
  ctx.beginPath(); ctx.ellipse(b.x, b.y - 100, 30, 11, 0, 0, 7); ctx.fill();
  ctx.fillRect(b.x - 30, b.y - 112, 60, 13);
  if (lit) {
    const fl = 1 + Math.sin(G.t * 9 + b.x) * 0.14;
    const glow = ctx.createRadialGradient(b.x, b.y - 128, 4, b.x, b.y - 128, 190);
    glow.addColorStop(0, 'rgba(255,190,90,.55)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(b.x, b.y - 128, 190, 0, 7); ctx.fill();
    for (const [w, h, c] of [[34, 74, '#ff8a3d'], [24, 58, '#ffb84d'], [14, 40, '#fff0b0']]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(b.x - w / 2, b.y - 108);
      ctx.quadraticCurveTo(b.x - w / 2, b.y - 108 - h * 0.6, b.x + Math.sin(G.t * 7 + b.y) * 6, b.y - 108 - h * fl);
      ctx.quadraticCurveTo(b.x + w / 2, b.y - 108 - h * 0.6, b.x + w / 2, b.y - 108);
      ctx.closePath(); ctx.fill();
    }
    // Light pillar so lit beacons read across the vale
    const pil = ctx.createLinearGradient(0, b.y - 520, 0, b.y - 110);
    pil.addColorStop(0, 'rgba(255,200,110,0)'); pil.addColorStop(1, 'rgba(255,200,110,.20)');
    ctx.fillStyle = pil;
    ctx.fillRect(b.x - 13, b.y - 520, 26, 410);
  } else {
    ctx.fillStyle = '#5a5348';
    ctx.beginPath(); ctx.ellipse(b.x, b.y - 110, 22, 7, 0, 0, 7); ctx.fill();
    // A faint question of smoke
    ctx.fillStyle = 'rgba(220,220,230,.35)';
    const ph = (G.t * 0.25 + b.x * 0.002) % 1;
    ctx.beginPath(); ctx.arc(b.x + ph * 26, b.y - 124 - ph * 52, 7 + ph * 12, 0, 7); ctx.fill();
  }
  // Name plate when near
  if (dist(G.player, b) < 340) {
    ctx.font = '600 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,22,34,.72)';
    const w = ctx.measureText(b.name).width + 26;
    roundRect(ctx, b.x - w / 2, b.y + 24, w, 28, 14); ctx.fill();
    ctx.fillStyle = lit ? '#ffd76a' : '#e8e2d2';
    ctx.fillText(b.name + (lit ? '  ✦ lit' : ''), b.x, b.y + 44);
  }
}

function drawShrine(s) {
  shadow(s.x + 6, s.y + 10, 40, 12);
  ctx.fillStyle = '#b8b0a0';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 6, 42, 15, 0, 0, 7); ctx.fill();
  for (const dx of [-30, 30]) {
    ctx.fillStyle = '#9a9282'; ctx.fillRect(s.x + dx - 7, s.y - 62, 14, 68);
    ctx.fillStyle = '#c4bcac'; ctx.fillRect(s.x + dx - 10, s.y - 70, 20, 10);
  }
  ctx.fillStyle = '#8d8574'; ctx.fillRect(s.x - 44, s.y - 84, 88, 14);
  const bob = Math.sin(G.t * 2.2 + s.x) * 4;
  const glow = ctx.createRadialGradient(s.x, s.y - 38 + bob, 2, s.x, s.y - 38 + bob, 58);
  glow.addColorStop(0, 'rgba(140,225,255,.8)'); glow.addColorStop(1, 'rgba(140,225,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(s.x, s.y - 38 + bob, 58, 0, 7); ctx.fill();
  ctx.fillStyle = '#c8f2ff';
  ctx.save(); ctx.translate(s.x, s.y - 38 + bob); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-10, -10, 20, 20); ctx.restore();
}

function drawChest(c) {
  shadow(c.x + 4, c.y + 12, 30, 9);
  ctx.fillStyle = '#7a5230';
  roundRect(ctx, c.x - 26, c.y - 12, 52, 26, 5); ctx.fill();
  ctx.fillStyle = c.opened ? '#5d3f24' : '#96683c';
  if (c.opened) {
    ctx.save(); ctx.translate(c.x - 26, c.y - 12); ctx.rotate(-0.7);
    roundRect(ctx, 0, -16, 52, 17, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#3a2a18'; ctx.fillRect(c.x - 22, c.y - 14, 44, 7);
  } else {
    ctx.beginPath(); ctx.arc(c.x, c.y - 10, 26, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(c.x - 5, c.y - 16, 10, 14);
    const tw = 0.5 + 0.5 * Math.sin(G.t * 3.4 + c.id * 2);
    ctx.fillStyle = 'rgba(255,230,150,' + (0.35 + tw * 0.5) + ')';
    ctx.beginPath(); ctx.arc(c.x, c.y - 34, 3.5, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(60,40,20,.7)'; ctx.lineWidth = 3;
  ctx.strokeRect(c.x - 26, c.y - 12, 52, 26);
}

function drawPerson(x, y, opts) {
  const { face, walk, cloak, skin, hat, hatColor, lantern } = opts;
  shadow(x + 4, y + 20, 19, 7);
  const bob = walk ? Math.abs(Math.sin(walk)) * 3.4 : Math.sin(G.t * 2 + x * 0.01) * 1.1;
  const legSwing = walk ? Math.sin(walk) * 9 : 0;
  ctx.strokeStyle = '#4a3a2e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 8 - bob); ctx.lineTo(x - 5 + legSwing * face, y + 20);
  ctx.moveTo(x + 5, y + 8 - bob); ctx.lineTo(x + 5 - legSwing * face, y + 20);
  ctx.stroke();
  // Cloak / tunic
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 12 - bob);
  ctx.quadraticCurveTo(x - 16, y - 16 - bob, x, y - 20 - bob);
  ctx.quadraticCurveTo(x + 16, y - 16 - bob, x + 14, y + 12 - bob);
  ctx.quadraticCurveTo(x, y + 18 - bob, x - 14, y + 12 - bob);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.fillRect(x - 3, y - 18 - bob, 6, 30);
  // Belt
  ctx.fillStyle = '#5d4326'; ctx.fillRect(x - 13, y + 2 - bob, 26, 5);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - 3, y + 2 - bob, 7, 5);
  // Head
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(x, y - 30 - bob, 12.5, 0, 7); ctx.fill();
  // Eyes look toward facing
  ctx.fillStyle = '#2c241c';
  ctx.beginPath();
  ctx.arc(x + face * 4 - 4, y - 30 - bob, 1.9, 0, 7);
  ctx.arc(x + face * 4 + 4, y - 30 - bob, 1.9, 0, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,70,50,.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + face * 3, y - 25 - bob, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  if (hat === 'hood') {
    ctx.fillStyle = cloak;
    ctx.beginPath(); ctx.arc(x, y - 34 - bob, 15, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 34 - bob); ctx.lineTo(x, y - 56 - bob); ctx.lineTo(x + 15, y - 34 - bob);
    ctx.closePath(); ctx.fill();
  } else if (hat === 'point') {
    ctx.fillStyle = hatColor;
    ctx.beginPath(); ctx.ellipse(x, y - 40 - bob, 17, 5, 0, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 40 - bob); ctx.lineTo(x + 3, y - 68 - bob); ctx.lineTo(x + 12, y - 40 - bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(x + 3, y - 68 - bob, 3.4, 0, 7); ctx.fill();
  } else if (hat === 'cap') {
    ctx.fillStyle = hatColor;
    ctx.beginPath(); ctx.arc(x, y - 36 - bob, 13, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 13, y - 38 - bob, 26, 5);
  }
  if (lantern) {
    const lx = x - face * 20, ly = y - 2 - bob + Math.sin(G.t * 3.2) * 2;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 86);
    glow.addColorStop(0, 'rgba(255,205,110,.55)'); glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 86, 0, 7); ctx.fill();
    ctx.strokeStyle = '#4a3a26'; ctx.lineWidth = 3;
    ctx.strokeRect(lx - 6, ly - 9, 12, 17);
    ctx.fillStyle = '#ffdf8a'; ctx.fillRect(lx - 4, ly - 6, 8, 11);
  }
}

function drawPlayer() {
  const p = G.player;
  if (p.hurtCd > 0.3 && Math.floor(G.t * 18) % 2 === 0) ctx.globalAlpha = 0.55;
  drawPerson(p.x, p.y, { face: p.face, walk: (keys['w'] || keys['a'] || keys['s'] || keys['d'] || touchMove) && G.mode === 'play' ? p.walkPhase : 0,
    cloak: '#2e7a6a', skin: '#f0c8a0', hat: 'hood', lantern: true });
  ctx.globalAlpha = 1;
  // Sword: resting angle, or a bright arc mid-swing
  const hx = p.x + Math.cos(p.aim) * 16, hy = p.y - 10 + Math.sin(p.aim) * 10;
  if (p.swing > 0) {
    const prog = 1 - p.swing / 0.22;
    const a0 = p.aim - 1.15 + prog * 2.3;
    ctx.strokeStyle = 'rgba(200,240,255,.75)'; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(p.x, p.y - 10, 62, p.aim - 1.15, a0); ctx.stroke();
    ctx.strokeStyle = '#eef6ff'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(hx, hy);
    ctx.lineTo(p.x + Math.cos(a0) * 74, p.y - 10 + Math.sin(a0) * 74);
    ctx.stroke();
  } else {
    const a = p.aim + 0.55;
    ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hx, hy);
    ctx.lineTo(hx + Math.cos(a) * 42, hy + Math.sin(a) * 42); ctx.stroke();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - Math.sin(a) * 7, hy + Math.cos(a) * 7);
    ctx.lineTo(hx + Math.sin(a) * 7, hy - Math.cos(a) * 7);
    ctx.stroke();
  }
}

function drawNpc(n) {
  const p = G.player;
  const face = p.x < n.x ? -1 : 1;
  drawPerson(n.x, n.y, { face, walk: 0, cloak: n.color, skin: '#f0c8a0', hat: 'cap', hatColor: n.hat });
  if (G.mode !== 'title' && dist(p, n) < 300) {
    ctx.font = '600 16px Georgia, serif'; ctx.textAlign = 'center';
    const label = n.name;
    const w = ctx.measureText(label).width + 24;
    ctx.fillStyle = 'rgba(20,22,34,.72)';
    roundRect(ctx, n.x - w / 2, n.y - 92, w, 26, 13); ctx.fill();
    ctx.fillStyle = '#f3e9d2';
    ctx.fillText(label, n.x, n.y - 74);
    // Exclamation bob for the quest-giver
    if (n.name === 'Elder Maren' && !G.talkedElder) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.fillText('!', n.x, n.y - 104 + Math.sin(G.t * 4) * 4);
    }
  }
}

function drawEnemy(e) {
  const b = ENEMY_TYPES[e.type];
  const p = G.player;
  const face = p.x < e.x ? -1 : 1;
  const flash = e.flash > 0;
  const col = flash ? '#ffffff' : b.color;
  shadow(e.x + 4, e.y + b.r * 0.75, b.r * 0.95, b.r * 0.34);
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.type === 'slime') {
    const sq = 1 + Math.sin(e.phase * 1.6) * 0.16;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, -8, 22 * sq, 17 / sq, 0, Math.PI, 0); ctx.fill();
    ctx.fillRect(-22 * sq, -8, 44 * sq, 9);
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.ellipse(-8, -19, 7, 4.4, -0.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#20301f';
    ctx.beginPath();
    ctx.arc(face * 5 - 6, -12, 2.6, 0, 7); ctx.arc(face * 5 + 6, -12, 2.6, 0, 7); ctx.fill();
  } else if (e.type === 'wolf') {
    const run = Math.sin(e.phase * 2.2) * 6;
    ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.lineTo(-14 + run, 18);
    ctx.moveTo(12, 2); ctx.lineTo(14 - run, 18);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, -6, 27, 15, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(face * 26, -16, 13, 0, 7); ctx.fill();
    // Ears and snout
    ctx.beginPath();
    ctx.moveTo(face * 18, -26); ctx.lineTo(face * 21, -38); ctx.lineTo(face * 27, -27);
    ctx.moveTo(face * 28, -27); ctx.lineTo(face * 33, -38); ctx.lineTo(face * 36, -25);
    ctx.fill();
    ctx.beginPath(); ctx.ellipse(face * 38, -11, 9, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#2c241c';
    ctx.beginPath(); ctx.arc(face * 46, -12, 3, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.arc(face * 29, -18, 2.6, 0, 7); ctx.fill();
    // Tail
    ctx.strokeStyle = col; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-face * 25, -10);
    ctx.quadraticCurveTo(-face * 40, -20, -face * 44, -6 + Math.sin(e.phase) * 4); ctx.stroke();
  } else if (e.type === 'scorpion') {
    ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-8 + i * 8, 4); ctx.lineTo(-18 + i * 8, 16);
      ctx.moveTo(-8 + i * 8, 4); ctx.lineTo(4 + i * 8, 16);
      ctx.stroke();
    }
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(0, -4, 24, 13, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(face * 26, -6, 9, 0, 7); ctx.fill();
    // Claws
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(face * 36, -2 + s * 12, 10, 6, s * 0.6, 0, 7); ctx.fill();
    }
    // Tail over the back
    ctx.strokeStyle = col; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-face * 20, -8);
    ctx.quadraticCurveTo(-face * 40, -34, -face * 18, -44); ctx.stroke();
    ctx.fillStyle = '#8a4d2e';
    ctx.beginPath();
    ctx.moveTo(-face * 18, -52); ctx.lineTo(-face * 11, -40); ctx.lineTo(-face * 25, -40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c241c';
    ctx.beginPath(); ctx.arc(face * 16, -10, 2.4, 0, 7); ctx.arc(face * 24, -11, 2.4, 0, 7); ctx.fill();
  } else if (e.type === 'frostimp') {
    const bob = Math.sin(e.phase * 1.4) * 4;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -18 + bob, 17, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-13, -30 + bob); ctx.lineTo(-4, -50 + bob); ctx.lineTo(2, -32 + bob);
    ctx.moveTo(13, -30 + bob); ctx.lineTo(6, -52 + bob); ctx.lineTo(-2, -33 + bob);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -6 + bob, 12, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1d3a4a';
    ctx.beginPath();
    ctx.arc(face * 4 - 5, -20 + bob, 2.6, 0, 7); ctx.arc(face * 4 + 5, -20 + bob, 2.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#1d3a4a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(face * 4, -13 + bob, 4.4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  } else { // wraith and warden: tall, tattered, wrong
    const big = e.type === 'warden' ? 1.65 : 1;
    const bob = Math.sin(e.phase * 0.9) * 5;
    ctx.scale(big, big);
    const grad = ctx.createLinearGradient(0, -64 + bob, 0, 16);
    grad.addColorStop(0, col); grad.addColorStop(1, 'rgba(60,52,96,.15)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-19, 14);
    for (let i = 0; i <= 4; i++) ctx.lineTo(-19 + i * 9.5, 14 - (i % 2) * 11 + Math.sin(e.phase + i) * 2.4);
    ctx.lineTo(19, -26 + bob);
    ctx.quadraticCurveTo(17, -58 + bob, 0, -62 + bob);
    ctx.quadraticCurveTo(-17, -58 + bob, -19, -26 + bob);
    ctx.closePath(); ctx.fill();
    // Hollow face
    ctx.fillStyle = '#17142a';
    ctx.beginPath(); ctx.ellipse(face * 3, -44 + bob, 10.5, 13, 0, 0, 7); ctx.fill();
    ctx.fillStyle = e.type === 'warden' ? '#ff7a5c' : '#b8a8ff';
    ctx.beginPath();
    ctx.arc(face * 3 - 4.4, -47 + bob, 2.3, 0, 7);
    ctx.arc(face * 3 + 4.4, -47 + bob, 2.3, 0, 7);
    ctx.fill();
    if (e.type === 'warden') {
      // A crown of broken antlers
      ctx.strokeStyle = '#d8d2c2'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 9, -58 + bob);
        ctx.quadraticCurveTo(s * 24, -78 + bob, s * 30, -96 + bob);
        ctx.moveTo(s * 19, -72 + bob); ctx.lineTo(s * 30, -78 + bob);
        ctx.moveTo(s * 24, -82 + bob); ctx.lineTo(s * 36, -86 + bob);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
  // Health bar when hurt and near
  if (e.hp < e.maxHp && dist(p, e) < 430) {
    const w = e.type === 'warden' ? 96 : 52;
    const y = e.y - (e.type === 'warden' ? 178 : 62);
    ctx.fillStyle = 'rgba(16,18,28,.75)';
    roundRect(ctx, e.x - w / 2, y, w, 9, 4); ctx.fill();
    ctx.fillStyle = e.type === 'warden' ? '#ff7a5c' : '#e85d5d';
    roundRect(ctx, e.x - w / 2 + 1.5, y + 1.5, (w - 3) * clamp(e.hp / e.maxHp, 0, 1), 6, 3); ctx.fill();
    if (e.type === 'warden') {
      ctx.font = '600 16px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#f3e9d2';
      ctx.fillText('THE HOLLOW WARDEN', e.x, y - 8);
    }
  }
}

function daylight() {
  // 0 at deep night, 1 at full day; dawn ~6, dusk ~19
  const h = G.clock;
  if (h > 7.5 && h < 17.5) return 1;
  if (h >= 17.5 && h < 20) return 1 - (h - 17.5) / 2.5;
  if (h >= 4.5 && h <= 7.5) return (h - 4.5) / 3;
  return 0;
}

function drawWorld() {
  const camX = G.cam.x - VW / 2 + (G.shake > 0 ? (Math.random() - 0.5) * G.shake * 22 : 0);
  const camY = G.cam.y - VH / 2 + (G.shake > 0 ? (Math.random() - 0.5) * G.shake * 22 : 0);
  ctx.save();
  ctx.translate(-camX, -camY);
  ctx.drawImage(terrain, 0, 0);

  // Animated water sparkle on lake and sea
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  const lk = WORLD.lake;
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996, rr = 0.25 + ((i * 37) % 70) / 100;
    const x = lk.x + Math.cos(a) * lk.rx * rr + Math.sin(G.t * 1.3 + i) * 9;
    const y = lk.y + Math.sin(a) * lk.ry * rr;
    if (x < camX - 60 || x > camX + VW + 60 || y < camY - 60 || y > camY + VH + 60) continue;
    ctx.beginPath(); ctx.moveTo(x - 15, y); ctx.quadraticCurveTo(x, y - 5, x + 15, y); ctx.stroke();
  }
  for (let i = 0; i < 22; i++) {
    const x = ((i * 173 + G.t * 26) % WORLD.W);
    const y = WORLD.seaY + 34 + (i % 4) * 34;
    if (x < camX - 80 || x > camX + VW + 80 || y < camY - 40 || y > camY + VH + 40) continue;
    ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.quadraticCurveTo(x, y - 7, x + 24, y); ctx.stroke();
  }

  const inView = (x, y, pad) => x > camX - pad && x < camX + VW + pad && y > camY - pad && y < camY + VH + pad;

  // Flowers and lamps under everything else
  for (const f of WORLD.flowers) {
    if (!inView(f.x, f.y, 20)) continue;
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff6c8';
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s * 0.42, 0, 7); ctx.fill();
  }
  for (const l of WORLD.lamps) {
    if (!inView(l.x, l.y, 140)) continue;
    ctx.strokeStyle = '#4a3a26'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(l.x, l.y + 18); ctx.lineTo(l.x, l.y - 38); ctx.stroke();
    const glow = ctx.createRadialGradient(l.x, l.y - 46, 2, l.x, l.y - 46, 74);
    glow.addColorStop(0, 'rgba(255,210,120,.65)'); glow.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(l.x, l.y - 46, 74, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe2a0';
    roundRect(ctx, l.x - 7, l.y - 56, 14, 19, 4); ctx.fill();
    ctx.strokeStyle = '#4a3a26'; ctx.lineWidth = 2.6;
    ctx.strokeRect(l.x - 7, l.y - 56, 14, 19);
  }

  // Depth-sorted drawables
  const drawables = [];
  for (const h of WORLD.houses) if (inView(h.x, h.y, 240)) drawables.push({ y: h.y + h.h / 2, fn: () => drawHouse(h) });
  for (const t of WORLD.trees) if (inView(t.x, t.y, 130)) drawables.push({ y: t.y + 8, fn: () => drawTree(t) });
  for (const r of WORLD.rocks) if (inView(r.x, r.y, 90)) drawables.push({ y: r.y + 8, fn: () => {
    shadow(r.x + 5, r.y + 9, 24 * r.s, 8 * r.s);
    ctx.fillStyle = '#8d929c';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = r.a + i * Math.PI / 3;
      const px = r.x + Math.cos(a) * 24 * r.s, py = r.y + Math.sin(a) * 16 * r.s - 6 * r.s;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.ellipse(r.x - 7 * r.s, r.y - 13 * r.s, 10 * r.s, 5.5 * r.s, -0.4, 0, 7); ctx.fill();
  } });
  for (const p of WORLD.pillars) if (inView(p.x, p.y, 170)) drawables.push({ y: p.y + 8, fn: () => {
    shadow(p.x + 6, p.y + 10, 30, 10);
    ctx.fillStyle = '#a8a08e'; ctx.fillRect(p.x - 15, p.y - p.h, 30, p.h);
    ctx.fillStyle = '#c0b8a4'; ctx.fillRect(p.x - 15, p.y - p.h, 12, p.h);
    ctx.fillStyle = '#8d8574'; ctx.fillRect(p.x - 20, p.y - p.h - 10, 40, 12);
    ctx.fillRect(p.x - 20, p.y - 6, 40, 12);
    if (p.broken) {
      ctx.fillStyle = '#96907e';
      ctx.save(); ctx.translate(p.x + 30, p.y + 6); ctx.rotate(0.5);
      ctx.fillRect(-26, -9, 52, 18); ctx.restore();
    }
  } });
  for (const b of WORLD.beacons) if (inView(b.x, b.y, 420)) drawables.push({ y: b.y + 14, fn: () => drawBeacon(b) });
  for (const s of WORLD.shrines) if (inView(s.x, s.y, 180)) drawables.push({ y: s.y + 12, fn: () => drawShrine(s) });
  for (const c of WORLD.chests) if (inView(c.x, c.y, 110)) drawables.push({ y: c.y + 14, fn: () => drawChest(c) });
  for (const n of WORLD.npcs) if (inView(n.x, n.y, 170)) drawables.push({ y: n.y + 20, fn: () => drawNpc(n) });
  for (const e of G.enemies) if (!e.dead && inView(e.x, e.y, 220)) drawables.push({ y: e.y + 18, fn: () => drawEnemy(e) });
  if (G.mode !== 'title') drawables.push({ y: G.player.y + 20, fn: drawPlayer });

  // Shards and drops float above the ground layer
  for (const s of WORLD.shards) {
    if (s.taken || !inView(s.x, s.y, 120)) continue;
    const bob = Math.sin(G.t * 2.6 + s.id * 1.7) * 6;
    const glow = ctx.createRadialGradient(s.x, s.y - 26 + bob, 2, s.x, s.y - 26 + bob, 62);
    glow.addColorStop(0, 'rgba(150,225,255,.75)'); glow.addColorStop(1, 'rgba(150,225,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(s.x, s.y - 26 + bob, 62, 0, 7); ctx.fill();
    ctx.fillStyle = '#d8f6ff';
    ctx.save(); ctx.translate(s.x, s.y - 26 + bob); ctx.rotate(G.t * 1.4 + s.id);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, r = i % 2 ? 7 : 17;
      i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
    shadow(s.x, s.y + 8, 15, 5);
  }
  for (const d of G.drops) {
    if (!inView(d.x, d.y, 80)) continue;
    const bob = Math.sin(G.t * 3.4 + d.phase) * 3.4;
    if (d.kind === 'coin') {
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.ellipse(d.x, d.y - 10 + bob, 9, 11, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#c89a35'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = '#c89a35';
      ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('c', d.x, d.y - 6 + bob);
    } else {
      ctx.fillStyle = '#ff7a9a';
      ctx.save(); ctx.translate(d.x, d.y - 10 + bob); ctx.scale(1.15, 1.15);
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.bezierCurveTo(-13, -4, -7, -14, 0, -6);
      ctx.bezierCurveTo(7, -14, 13, -4, 0, 7);
      ctx.fill(); ctx.restore();
    }
  }

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Beacon objective markers at the screen's edge of knowledge: soft pillars
  // already show lit ones; unlit ones get a gentle ember mote when near.
  for (const pt of G.particles) {
    ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  for (const f of G.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = 'rgba(20,22,34,.65)';
    ctx.fillText(f.text, f.x + 1.6, f.y + 1.6);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Night / dusk tint, then rain
  const day = daylight();
  if (day < 1) {
    const warm = G.clock > 16.5 && G.clock < 20.5;
    ctx.fillStyle = warm
      ? 'rgba(255,140,70,' + ((1 - day) * 0.20) + ')'
      : 'rgba(18,24,64,' + ((1 - day) * 0.46) + ')';
    ctx.fillRect(0, 0, VW, VH);
    if (day < 0.35) {
      ctx.fillStyle = 'rgba(255,255,240,' + (0.35 - day) * 1.6 + ')';
      for (let i = 0; i < 90; i++) {
        const x = (i * 149.3) % VW, y = (i * 83.7) % (VH * 0.62);
        ctx.fillRect(x, y, 2.2, 2.2);
      }
    }
  }
  if (G.rain > 0.03) {
    ctx.strokeStyle = 'rgba(190,220,255,' + G.rain * 0.55 + ')';
    ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (i * 97.7 + G.t * 420) % (VW + 60) - 30;
      const y = (i * 61.3 + G.t * 780) % (VH + 40) - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  // Vignette
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.42, VW / 2, VH / 2, VH * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,12,24,.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
}

function panel(x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(18,21,36,' + (alpha == null ? 0.78 : alpha) + ')';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(232,214,170,.5)'; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
function bar(x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(10,12,22,.8)';
  roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0.01) {
    ctx.fillStyle = color;
    roundRect(ctx, x + 2, y + 2, Math.max(h - 4, (w - 4) * clamp(frac, 0, 1)), h - 4, (h - 4) / 2);
    ctx.fill();
  }
  ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e8';
  ctx.fillText(label, x + w / 2, y + h - 4.5);
}

function drawMinimap() {
  const w = 216, h = 156, x = VW - w - 18, y = 18;
  panel(x - 6, y - 6, w + 12, h + 12, 0.66);
  ctx.save();
  roundRect(ctx, x, y, w, h, 9); ctx.clip();
  ctx.drawImage(terrain, x, y, w, h);
  const sx = (wx) => x + wx / WORLD.W * w;
  const sy = (wy) => y + wy / WORLD.H * h;
  for (const b of WORLD.beacons) {
    ctx.fillStyle = G.beaconsLit.has(b.id) ? '#ffb84d' : '#5a5348';
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 5.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  for (const s of WORLD.shards) {
    if (s.taken) continue;
    ctx.fillStyle = '#a8e8ff';
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 2.6, 0, 7); ctx.fill();
  }
  const p = G.player;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2e7a6a'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(sx(p.x), sy(p.y));
  ctx.lineTo(sx(p.x) + Math.cos(p.aim) * 13, sy(p.y) + Math.sin(p.aim) * 13);
  ctx.stroke();
  ctx.restore();
  ctx.font = '600 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#f3e9d2';
  const hh = Math.floor(G.clock), mm = Math.floor((G.clock - hh) * 60);
  const phase = G.clock < 5 || G.clock >= 20 ? 'Night' : G.clock < 8 ? 'Dawn' : G.clock < 17 ? 'Day' : 'Dusk';
  ctx.fillText(phase + '  ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') +
    '   ·   M map', x + 2, y + h + 26);
}

function drawHud() {
  const p = G.player;
  // Vitals, top-left
  panel(16, 16, 316, 118, 0.72);
  ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#f6ecd4';
  ctx.fillText('Wayfarer of Saltmere', 32, 46);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('Level ' + p.level, 252, 46);
  bar(32, 58, 284, 19, p.hp / p.maxHp, '#e85d6a', Math.ceil(p.hp) + ' / ' + p.maxHp + ' health');
  bar(32, 83, 284, 15, p.stamina / 100, '#7ac74d', 'stamina');
  bar(32, 104, 284, 13, p.xp / p.xpNext, '#b49ae0', p.xp + ' / ' + p.xpNext + ' XP');

  // Quest tracker under vitals
  const [q1, q2] = questText();
  panel(16, 146, 316, 74, 0.66);
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif'; ctx.fillStyle = '#ffd76a';
  ctx.fillText('✦ QUEST', 32, 172);
  ctx.font = '600 18px Georgia, serif'; ctx.fillStyle = '#fff8e8';
  ctx.fillText(q1, 32, 196);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#d8e2ee';
  ctx.fillText(q2, 32, 215);

  // Compass, top-centre
  const cx = VW / 2;
  panel(cx - 150, 14, 300, 36, 0.6);
  ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
  const dirs = [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]];
  for (const [label, a] of dirs) {
    let da = a - p.aim;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > 1.35) continue;
    ctx.fillStyle = label === 'N' ? '#ff9a8a' : '#f3e9d2';
    ctx.fillText(label, cx + da * 104, 39);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(cx, 20); ctx.lineTo(cx - 6, 30); ctx.lineTo(cx + 6, 30);
  ctx.closePath(); ctx.fill();
  // Nearest unlit beacon pip on the compass
  let nb = null, nd = 1e9;
  for (const b of WORLD.beacons) {
    if (G.beaconsLit.has(b.id)) continue;
    const d = dist(p, b);
    if (d < nd) { nd = d; nb = b; }
  }
  if (nb) {
    let da = Math.atan2(nb.y - p.y, nb.x - p.x) - p.aim;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) <= 1.35) {
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath(); ctx.arc(cx + da * 104, 41, 4.4, 0, 7); ctx.fill();
    }
  }

  drawMinimap();

  // Inventory strip, bottom-left
  panel(16, VH - 76, 430, 60, 0.72);
  ctx.textAlign = 'left';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('● ' + G.coins + ' coins', 34, VH - 38);
  ctx.fillStyle = '#ffb8cc';
  ctx.fillText('♥ ' + p.potions + ' potions (Q)', 160, VH - 38);
  ctx.fillStyle = '#a8e8ff';
  ctx.fillText('✦ ' + G.shardsGot + '/12 shards', 322, VH - 38);
  // Beacon pips
  for (let i = 0; i < 5; i++) {
    const lit = G.beaconsLit.size > i;
    ctx.fillStyle = lit ? '#ffb84d' : 'rgba(255,255,255,.22)';
    ctx.beginPath(); ctx.arc(44 + i * 30, VH - 62, 8, 0, 7); ctx.fill();
    if (lit) {
      ctx.fillStyle = '#fff0b0';
      ctx.beginPath(); ctx.arc(44 + i * 30, VH - 64, 3.6, 0, 7); ctx.fill();
    }
  }
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#d8e2ee';
  ctx.fillText('beacons ' + G.beaconsLit.size + '/5', 200, VH - 57);

  // Controls hint, bottom-right
  ctx.font = '15px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(243,233,210,.92)';
  ctx.fillText('WASD move · mouse aim · click / SPACE sword', VW - 20, VH - 44);
  ctx.fillText('SHIFT sprint · E talk / light · Q potion · M map · P pause', VW - 20, VH - 20);

  // Region banner
  if (G.regionTimer > 0) {
    const a = clamp(Math.min(G.regionTimer, 3.2 - G.regionTimer + 0.6), 0, 1);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = 'italic 600 21px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('— now entering —', VW / 2, 108);
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillStyle = 'rgba(18,21,36,.55)';
    ctx.fillText(G.regionName, VW / 2 + 2.5, 152 + 2.5);
    ctx.fillStyle = '#fff8e8';
    ctx.fillText(G.regionName, VW / 2, 152);
    ctx.globalAlpha = 1;
  }
  // Toast
  if (G.toastTimer > 0 && G.toast) {
    ctx.font = '600 19px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(G.toast).width + 44;
    panel(VW / 2 - w / 2, VH - 138, w, 42, 0.82);
    ctx.fillStyle = '#fff3d0';
    ctx.fillText(G.toast, VW / 2, VH - 111);
  }
  // Interact prompt / channel bar
  if (G.mode === 'play') {
    if (G.channel) {
      const frac = G.channel.t / 1.6;
      panel(VW / 2 - 170, VH - 196, 340, 44, 0.85);
      ctx.font = '600 17px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('Kindling the ' + G.channel.beacon.name + '…', VW / 2, VH - 178);
      bar(VW / 2 - 140, VH - 170, 280, 11, frac, '#ffb84d', '');
    } else {
      const it = nearestInteract();
      if (it) {
        ctx.font = '600 18px Georgia, serif'; ctx.textAlign = 'center';
        const w = ctx.measureText(it.label).width + 40;
        panel(VW / 2 - w / 2, VH - 196, w, 40, 0.82);
        ctx.fillStyle = '#fff8e8';
        ctx.fillText(it.label, VW / 2, VH - 170);
      }
    }
  }
  if (touchMove) {
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(touchMove.sx, touchMove.sy, 52, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.arc(touchMove.x, touchMove.y, 22, 0, 7); ctx.fill();
  }
}

function drawDialog() {
  const d = G.dialog;
  if (!d) return;
  const x = 190, y = VH - 216, w = VW - 380, h = 168;
  panel(x, y, w, h, 0.92);
  // Portrait medallion
  ctx.fillStyle = d.npc.color;
  ctx.beginPath(); ctx.arc(x + 74, y + 78, 46, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(x + 74, y + 78, 44, 0, 7); ctx.clip();
  ctx.translate(x + 74, y + 104); ctx.scale(1.55, 1.55); ctx.translate(-(x + 74), -(y + 104));
  drawPerson(x + 74, y + 96, { face: 1, walk: 0, cloak: d.npc.color, skin: '#f0c8a0', hat: 'cap', hatColor: d.npc.hat });
  ctx.restore();
  ctx.textAlign = 'left';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(d.npc.name, x + 146, y + 52);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#b8c8de';
  ctx.fillText(d.npc.role, x + 146, y + 78);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = '#fff8e8';
  wrapText(d.npc.lines[d.idx], x + 146, y + 114, w - 190, 27);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.textAlign = 'right';
  ctx.fillText('E / click ▸  (' + (d.idx + 1) + '/' + d.npc.lines.length + ')', x + w - 26, y + h - 20);
}
function wrapText(text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawMap() {
  ctx.fillStyle = 'rgba(12,15,28,.82)';
  ctx.fillRect(0, 0, VW, VH);
  const w = 1020, h = 612, x = (VW - w) / 2, y = 66;
  panel(x - 14, y - 14, w + 28, h + 74, 0.95);
  ctx.save();
  roundRect(ctx, x, y, w, h, 10); ctx.clip();
  ctx.drawImage(terrain, x, y, w, h);
  ctx.restore();
  const sx = (wx) => x + wx / WORLD.W * w;
  const sy = (wy) => y + wy / WORLD.H * h;
  ctx.textAlign = 'center';
  for (const r of WORLD.regions) {
    ctx.font = 'italic 600 17px Georgia, serif';
    ctx.fillStyle = 'rgba(24,28,44,.78)';
    const tw = ctx.measureText(r.name).width + 18;
    roundRect(ctx, sx(r.x) - tw / 2, sy(r.y) - 34, tw, 25, 12); ctx.fill();
    ctx.fillStyle = '#f3e9d2';
    ctx.fillText(r.name, sx(r.x), sy(r.y) - 16);
  }
  for (const s of WORLD.shrines) {
    ctx.fillStyle = '#a8e8ff';
    ctx.save(); ctx.translate(sx(s.x), sy(s.y)); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12); ctx.restore();
  }
  for (const b of WORLD.beacons) {
    const lit = G.beaconsLit.has(b.id);
    if (lit) {
      const glow = ctx.createRadialGradient(sx(b.x), sy(b.y), 2, sx(b.x), sy(b.y), 44);
      glow.addColorStop(0, 'rgba(255,184,77,.8)'); glow.addColorStop(1, 'rgba(255,184,77,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 44, 0, 7); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffb84d' : '#6a6255';
    ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), 9, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.font = '600 15px Georgia, serif';
    ctx.fillStyle = '#fff8e8';
    ctx.fillText(b.name.replace(' Beacon', ''), sx(b.x), sy(b.y) + 28);
  }
  for (const s of WORLD.shards) {
    if (s.taken) continue;
    ctx.fillStyle = '#a8e8ff';
    ctx.beginPath(); ctx.arc(sx(s.x), sy(s.y), 3.6, 0, 7); ctx.fill();
  }
  const p = G.player;
  const pulse = 8 + Math.sin(G.t * 5) * 2.4;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), pulse, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2e7a6a'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('YOU', sx(p.x), sy(p.y) - 16);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = '#f6ecd4';
  ctx.fillText('Saltmere Vale', VW / 2, 46);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = '#d8e2ee';
  ctx.fillText('● beacon   ◆ shrine   ✦ star shard   —   press M or P to return', VW / 2, y + h + 42);
}

function drawTitle() {
  const grad = ctx.createLinearGradient(0, 0, 0, VH);
  grad.addColorStop(0, 'rgba(14,18,38,.42)');
  grad.addColorStop(0.55, 'rgba(14,18,38,.18)');
  grad.addColorStop(1, 'rgba(14,18,38,.66)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VW, VH);
  ctx.textAlign = 'center';
  ctx.font = 'italic 600 24px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('✦  an open-world adventure  ✦', VW / 2, 118);
  ctx.font = 'bold 104px Georgia, serif';
  ctx.fillStyle = 'rgba(10,12,24,.6)';
  ctx.fillText('SALTMERE VALE', VW / 2 + 4, 224);
  const tg = ctx.createLinearGradient(0, 140, 0, 230);
  tg.addColorStop(0, '#fff6dc'); tg.addColorStop(0.6, '#ffd76a'); tg.addColorStop(1, '#e89a4d');
  ctx.fillStyle = tg;
  ctx.fillText('SALTMERE VALE', VW / 2, 220);
  ctx.font = '23px Georgia, serif';
  ctx.fillStyle = '#fff8e8';
  ctx.fillText('The five beacons have gone dark and the mist is learning our names.', VW / 2, 272);
  ctx.fillText('Explore the whole vale, befriend its people, and relight the way home.', VW / 2, 304);

  // Feature chips
  const chips = ['8 regions to discover', '5 beacons to relight', '12 star shards',
    'wolves · wraiths · one Warden', 'day, dusk, night & rain'];
  ctx.font = '600 17px Georgia, serif';
  let total = 0;
  const widths = chips.map((c) => ctx.measureText(c).width + 34);
  total = widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 12;
  let cxp = VW / 2 - total / 2;
  chips.forEach((c, i) => {
    panel(cxp, 338, widths[i], 38, 0.72);
    ctx.fillStyle = '#f3e9d2';
    ctx.fillText(c, cxp + widths[i] / 2, 363);
    cxp += widths[i] + 12;
  });

  panel(VW / 2 - 430, 402, 860, 96, 0.78);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#eef2f8';
  ctx.fillText('WASD / arrows — roam      mouse — aim      click / SPACE — sword      SHIFT — sprint', VW / 2, 438);
  ctx.fillText('E — talk, rest, open, hold to light a beacon      Q — potion      M — map      P — pause', VW / 2, 470);

  const hover = mouse.x > PLAY_BTN.x && mouse.x < PLAY_BTN.x + PLAY_BTN.w &&
    mouse.y > PLAY_BTN.y && mouse.y < PLAY_BTN.y + PLAY_BTN.h;
  const bg = ctx.createLinearGradient(0, PLAY_BTN.y, 0, PLAY_BTN.y + PLAY_BTN.h);
  bg.addColorStop(0, hover ? '#ffc46a' : '#f0a84d');
  bg.addColorStop(1, hover ? '#e88a35' : '#d87a2e');
  ctx.fillStyle = bg;
  roundRect(ctx, PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 16); ctx.fill();
  ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 3;
  roundRect(ctx, PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 16); ctx.stroke();
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillStyle = '#3a2410';
  ctx.fillText('▶  Begin the journey', VW / 2, PLAY_BTN.y + 39);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(243,233,210,.9)';
  ctx.fillText('or press ENTER · sound with N · works with touch, too', VW / 2, PLAY_BTN.y + 92);
}

function drawOverlayScreen(title, lines, btnLabel) {
  ctx.fillStyle = 'rgba(12,15,28,.68)';
  ctx.fillRect(0, 0, VW, VH);
  panel(VW / 2 - 400, 128, 800, 430, 0.94);
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(title, VW / 2, 216);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = '#fff8e8';
  lines.forEach((line, i) => ctx.fillText(line, VW / 2, 272 + i * 34));
  const bg = ctx.createLinearGradient(0, PLAY_BTN.y, 0, PLAY_BTN.y + PLAY_BTN.h);
  bg.addColorStop(0, '#f0a84d'); bg.addColorStop(1, '#d87a2e');
  ctx.fillStyle = bg;
  roundRect(ctx, PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 16); ctx.fill();
  ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 3;
  roundRect(ctx, PLAY_BTN.x, PLAY_BTN.y, PLAY_BTN.w, PLAY_BTN.h, 16); ctx.stroke();
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillStyle = '#3a2410';
  ctx.fillText(btnLabel, VW / 2, PLAY_BTN.y + 38);
}

function draw() {
  ctx.clearRect(0, 0, VW, VH);
  drawWorld();
  if (G.mode === 'title') { drawTitle(); return; }
  drawHud();
  if (G.mode === 'dialog') drawDialog();
  if (G.mode === 'map') drawMap();
  if (G.mode === 'pause') {
    drawOverlayScreen('Paused', [
      'The vale holds its breath.',
      '',
      'WASD roam · mouse aim · click sword · SHIFT sprint',
      'E talk / light · Q potion · M map · N sound · R new morning',
      '',
      'Beacons lit: ' + G.beaconsLit.size + '/5 · Shards: ' + G.shardsGot + '/12 · Level ' + G.player.level,
    ], 'P — keep roaming');
  }
  if (G.mode === 'dead') {
    drawOverlayScreen('The mist takes you…', [
      '…but the shrines remember your name.',
      '',
      'You will wake where you last rested,',
      'a few coins lighter and considerably wiser.',
      '',
      'Beacons lit: ' + G.beaconsLit.size + '/5 · Shards: ' + G.shardsGot + '/12',
    ], 'Wake at the shrine');
  }
  if (G.mode === 'win') {
    const mins = Math.max(1, Math.round((performance.now() - G.startedAt) / 60000));
    drawOverlayScreen('✦ The vale is lit ✦', [
      'Five beacons burn, the Warden is moths and quiet,',
      'and Lake Lumen glows like a held breath released.',
      '',
      'Level ' + G.player.level + ' · ' + G.kills + ' wild things bested · ' + G.coins + ' coins',
      'Star shards ' + G.shardsGot + '/12 · Chests ' + G.chestsOpened + '/6 · Regions found ' + G.discovered.size + '/8',
      'Journey time: about ' + mins + ' minute' + (mins === 1 ? '' : 's'),
      '',
      'Elder Maren is already telling it taller than it was.',
    ], '▶  Journey again');
  }
}

// ---------------------------------------------------------------- shots
// Deterministic screenshot poses: ?shot=cover|village|wilds|beacon
(function applyShot() {
  const shot = new URLSearchParams(location.search).get('shot');
  if (!shot) return;
  const p = G.player;
  if (shot === 'cover') {
    G.mode = 'title'; G.shotFreeze = true;
    G.cam.x = 1050; G.cam.y = 1080; G.t = 12; G.clock = 11;
  } else if (shot === 'village') {
    G.mode = 'dialog';
    p.x = 705; p.y = 1215; p.aim = -2.6;
    G.cam.x = 680; G.cam.y = 1120; G.clock = 10.2;
    G.dialog = { npc: WORLD.npcs[0], idx: 0 };
    G.talkedElder = true; G.regionTimer = 0;
  } else if (shot === 'wilds') {
    G.mode = 'play';
    p.x = 1865; p.y = 985; p.aim = -0.35; p.level = 4; p.hp = 86; p.maxHp = 142;
    G.cam.x = 1860; G.cam.y = 925; G.clock = 18.1;
    G.talkedElder = true; G.beaconsLit = new Set(['pine', 'lumen']);
    G.shardsGot = 5; G.regionName = 'The Whispering Pines'; G.regionTimer = 3;
    G.toast = 'A pine wolf circles in the dusk…'; G.toastTimer = 4;
    p.swing = 0.14;
    burst(1880, 860, '#ffb84d', 16, 150, 0.8, 4);
  } else if (shot === 'beacon') {
    G.mode = 'play';
    p.x = 2980; p.y = 1935; p.aim = -2.2; p.level = 7; p.hp = 120; p.maxHp = 184;
    G.cam.x = 3020; G.cam.y = 1975; G.clock = 20.6;
    G.talkedElder = true;
    G.beaconsLit = new Set(['pine', 'frost', 'dune', 'lumen', 'court']);
    G.shardsGot = 11; G.coins = 148;
    G.regionName = 'The Sunken Court'; G.regionTimer = 3;
    G.toast = 'Sunken Court Beacon burns again! (5 of 5)'; G.toastTimer = 4;
    burst(3050, 1740, '#ffb84d', 40, 240, 1.2, 5);
  }
})();

// ---------------------------------------------------------------- loop
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

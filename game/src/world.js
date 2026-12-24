'use strict';
/* Saltmere Vale — world data and deterministic generation.
   Everything is original: names, places, people and quests are invented
   for this game. No assets are loaded; the land itself is painted in code. */

// Small deterministic RNG so every visit finds the same vale.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORLD = (() => {
  const W = 3600, H = 2600;
  const rng = mulberry32(20261224);
  const rand = (lo, hi) => lo + rng() * (hi - lo);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];

  const regions = [
    { name: 'Emberwick Village', x: 620, y: 1180, r: 430, kind: 'village' },
    { name: 'The Whispering Pines', x: 1750, y: 1050, r: 620, kind: 'forest' },
    { name: 'Frostmere Heights', x: 1050, y: 330, r: 720, kind: 'snow' },
    { name: 'The Amber Dunes', x: 3000, y: 700, r: 680, kind: 'desert' },
    { name: 'Lake Lumen', x: 2150, y: 1750, r: 520, kind: 'lake' },
    { name: 'Saltmere Shore', x: 1800, y: 2380, r: 900, kind: 'shore' },
    { name: 'The Sunken Court', x: 3050, y: 1850, r: 520, kind: 'ruins' },
    { name: 'Clovermeadow', x: 650, y: 1950, r: 560, kind: 'meadow' },
  ];

  const lake = { x: 2150, y: 1750, rx: 430, ry: 270 };
  const seaY = 2420;

  const houses = [
    { x: 520, y: 1050, w: 150, h: 110, roof: '#a8503c', name: "Elder Maren's cottage" },
    { x: 760, y: 1020, w: 130, h: 100, roof: '#7a5aa0', name: 'The Gilded Eel inn' },
    { x: 470, y: 1280, w: 120, h: 95, roof: '#4d7a8a', name: "Tomas the smithy" },
    { x: 800, y: 1300, w: 125, h: 95, roof: '#b07a35', name: 'Bakery of Brindle & Sons' },
    { x: 640, y: 900, w: 110, h: 85, roof: '#5d8a4d', name: 'Herbalist hut' },
    { x: 380, y: 1120, w: 100, h: 80, roof: '#8a4d5d', name: 'Net-mender cottage' },
    { x: 920, y: 1150, w: 105, h: 85, roof: '#4d6a9a', name: 'Cartographer studio' },
    { x: 1500, y: 620, w: 110, h: 85, roof: '#6a7a8a', name: 'Pinewatch cabin' },
    { x: 2720, y: 420, w: 115, h: 85, roof: '#c09a4d', name: 'Dune trader post' },
    { x: 1250, y: 2050, w: 105, h: 80, roof: '#7a8a4d', name: 'Meadow farmstead' },
  ];

  const beacons = [
    { id: 'pine', name: 'Pinewatch Beacon', x: 1750, y: 780 },
    { id: 'frost', name: 'Frostmere Beacon', x: 1050, y: 300 },
    { id: 'dune', name: 'Amber Beacon', x: 3050, y: 560 },
    { id: 'lumen', name: 'Lumen Beacon', x: 1780, y: 1580 },
    { id: 'court', name: 'Sunken Court Beacon', x: 3050, y: 1850 },
  ];

  const shrines = [
    { name: 'Emberwick Shrine', x: 640, y: 1180 },
    { name: 'Pinewatch Shrine', x: 1620, y: 980 },
    { name: 'Shore Shrine', x: 1500, y: 2280 },
    { name: 'Court Shrine', x: 2900, y: 2050 },
  ];

  const npcs = [
    { name: 'Elder Maren', role: 'Keeper of the Vale', x: 548, y: 1162, color: '#e8d8a8', hat: '#7a5aa0',
      lines: [
        'The five beacons have gone dark, wayfarer, and the mist is learning our names.',
        'Light them all, and the vale remembers the way home. Take this lantern — it likes you.',
        'Wolves hunt the pines at dusk. Slimes, bless them, hunt only ankles.',
      ] },
    { name: 'Brindle', role: 'Baker', x: 815, y: 1230, color: '#f0c8a0', hat: '#ffffff',
      lines: [
        'Fresh ember-loaf! Warm enough to argue with winter.',
        'If you find star shards, Wren at the studio pays in maps and gossip.',
        'Mind the court wraiths. They never tip.',
      ] },
    { name: 'Tomas', role: 'Smith', x: 540, y: 1225, color: '#c89878', hat: '#5a4a3a',
      lines: [
        'Your blade sings a little flat. Swing it at a slime, that tunes it.',
        'Hold SHIFT to sprint. Stamina is just courage with a meter.',
        'The Sunken Court boss, the Hollow Warden, hates bright places. Be one.',
      ] },
    { name: 'Wren', role: 'Cartographer', x: 935, y: 1090, color: '#a8d8c8', hat: '#4d6a9a',
      lines: [
        'Press M for my map. I drew every tree I could argue into place.',
        'Twelve star shards fell the night the beacons died. I marked the shiny spots.',
        'The dunes hide a trader who sells potions for compliments and coin.',
      ] },
    { name: 'Sef', role: 'Dune trader', x: 2760, y: 500, color: '#e8b888', hat: '#c09a4d',
      lines: [
        'Potions! Press Q to drink one. Press E near me and I will top you up, friend.',
        'Sand remembers every footstep. Mostly yours, lately.',
        'The Amber Beacon is east. The scorpions are also east. Choose wisely.',
      ] },
    { name: 'Old Fen', role: 'Ferryman (retired)', x: 1560, y: 2240, color: '#b8c8d8', hat: '#4d7a8a',
      lines: [
        'Lake Lumen glows when a beacon wakes. Prettiest alarm clock in the vale.',
        'Shrines mend you and remember you. Die politely and you wake at one.',
        'The sea took my boat and left me the view. Fair trade, most days.',
      ] },
  ];

  const shardSpots = [
    [420, 760], [980, 640], [1420, 420], [2050, 900], [2480, 560], [3300, 950],
    [760, 1680], [1180, 2280], [1980, 1380], [2620, 1520], [3220, 2220], [560, 2220],
  ];
  const shards = shardSpots.map(([x, y], i) => ({ id: i, x, y, taken: false }));

  const chestSpots = [
    [1350, 760], [2250, 420], [3150, 1250], [900, 2050], [2450, 2150], [1750, 1950],
  ];
  const chests = chestSpots.map(([x, y], i) => ({ id: i, x, y, opened: false }));

  // Scenery, kept clear of buildings, roads' hearts and the lake.
  function clearOf(x, y, pad) {
    for (const h of houses) if (Math.abs(x - h.x) < h.w / 2 + pad && Math.abs(y - h.y) < h.h / 2 + pad) return false;
    for (const b of beacons) if (Math.hypot(x - b.x, y - b.y) < 120 + pad) return false;
    for (const s of shrines) if (Math.hypot(x - s.x, y - s.y) < 90 + pad) return false;
    const dl = ((x - lake.x) / (lake.rx + pad)) ** 2 + ((y - lake.y) / (lake.ry + pad)) ** 2;
    if (dl < 1) return false;
    if (y > seaY - 30) return false;
    return true;
  }

  const trees = [];
  for (let i = 0; i < 900 && trees.length < 520; i++) {
    const x = rand(60, W - 60), y = rand(60, H - 160);
    // Forest is dense, dunes and snow are sparse.
    const forest = Math.hypot(x - 1750, y - 1050) < 640;
    const desert = Math.hypot(x - 3000, y - 700) < 660;
    const snow = y < 560 && x < 1900;
    const keep = forest ? 0.95 : desert ? 0.06 : snow ? 0.22 : 0.42;
    if (rng() > keep || !clearOf(x, y, 26)) continue;
    trees.push({ x, y, s: rand(0.75, 1.35), kind: snow ? 'pine-snow' : desert ? 'palm' : forest ? 'pine' : pick(['oak', 'oak', 'pine', 'blossom']),
      hue: rand(-14, 14) });
  }
  const rocks = [];
  for (let i = 0; i < 260 && rocks.length < 130; i++) {
    const x = rand(50, W - 50), y = rand(50, H - 180);
    if (!clearOf(x, y, 14)) continue;
    rocks.push({ x, y, s: rand(0.5, 1.5), a: rand(0, Math.PI * 2) });
  }
  const flowers = [];
  for (let i = 0; i < 700; i++) {
    const x = rand(40, W - 40), y = rand(40, H - 200);
    if (!clearOf(x, y, 4) || y < 480 && x < 1900) continue;
    flowers.push({ x, y, c: pick(['#f6d365', '#f28bb4', '#ffffff', '#b49ae0', '#ff9a76']), s: rand(2, 4.2) });
  }
  const pillars = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    pillars.push({ x: 3050 + Math.cos(a) * rand(210, 300), y: 1850 + Math.sin(a) * rand(170, 240),
      h: rand(46, 120), broken: rng() < 0.4 });
  }
  const lamps = [];
  for (const [x, y] of [[600, 1080], [700, 1240], [500, 1180], [860, 1180], [640, 1020], [1180, 1120], [1520, 1020]]) {
    lamps.push({ x, y });
  }

  const roads = [
    [[640, 1180], [1100, 1100], [1620, 980], [1750, 800]],
    [[640, 1180], [820, 820], [1050, 330]],
    [[1750, 800], [2350, 640], [3050, 560]],
    [[640, 1180], [900, 1500], [1400, 1620], [1780, 1580]],
    [[1780, 1580], [2400, 1700], [3050, 1850]],
    [[640, 1180], [700, 1750], [1100, 2150], [1500, 2280]],
    [[1500, 2280], [2200, 2260], [2900, 2050]],
    [[2760, 500], [3050, 560]],
  ];

  function regionAt(x, y) {
    let best = null, bestD = 1e9;
    for (const r of regions) {
      const d = Math.hypot(x - r.x, y - r.y) - r.r;
      if (d < bestD) { bestD = d; best = r; }
    }
    return bestD < 160 ? best : { name: 'Saltmere Vale', kind: 'wilds' };
  }

  return { W, H, regions, lake, seaY, houses, beacons, shrines, npcs, shards, chests,
    trees, rocks, flowers, pillars, lamps, roads, regionAt, rand, pick };
})();

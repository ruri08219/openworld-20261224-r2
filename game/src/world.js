// world.js — the map of Saffron Coast: districts, landmarks, roads, buildings.
// Everything is hand-placed data plus a seeded scatter, so the world is the
// same on every visit and the minimap always matches the ground.

export const WORLD = { w: 3600, h: 2600 };
export const SHORE_X = 330; // sea lies west of this line

export function makeRng(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const DISTRICTS = [
  { id: 'lighthouse', name: 'Lighthouse Point', x: 520, y: 430, r: 430, tint: '#a8d8a0' },
  { id: 'windmill', name: 'Windmill Hill', x: 1080, y: 520, r: 470, tint: '#b5dd96' },
  { id: 'oldtown', name: 'Old Town', x: 1620, y: 1250, r: 620, tint: '#cfe0a4' },
  { id: 'market', name: 'Lantern Market', x: 2380, y: 980, r: 540, tint: '#e3d99a' },
  { id: 'pines', name: 'Pine Observatory', x: 3050, y: 480, r: 560, tint: '#8fc79b' },
  { id: 'harbor', name: 'Gull Harbor', x: 760, y: 1980, r: 560, tint: '#b9d6a8' },
  { id: 'farm', name: 'Sunflower Farm', x: 2920, y: 1980, r: 620, tint: '#e8dc96' },
];

export const LANDMARKS = [
  { id: 'lighthouse', name: 'Saffron Lighthouse', icon: '▲', x: 470, y: 380, kind: 'lighthouse' },
  { id: 'windmill', name: 'Old Windmill', icon: '✦', x: 1060, y: 470, kind: 'windmill' },
  { id: 'clocktower', name: 'Clock Tower', icon: '◷', x: 1620, y: 1120, kind: 'clocktower' },
  { id: 'market', name: 'Lantern Arch', icon: '✿', x: 2380, y: 900, kind: 'arch' },
  { id: 'observatory', name: 'Pine Observatory', icon: '★', x: 3060, y: 430, kind: 'observatory' },
  { id: 'harbor', name: 'Gull Harbor Crane', icon: '⚓', x: 700, y: 1900, kind: 'crane' },
  { id: 'farm', name: 'Sunflower Barn', icon: '☀', x: 2900, y: 1850, kind: 'barn' },
];

// Road polylines. The route planner (route.js) builds its graph from these.
export const ROADS = [
  [[470, 460], [560, 900], [620, 1300], [700, 1720], [760, 2050], [900, 2320]],
  [[470, 460], [470, 380]],
  [[560, 900], [900, 640], [1060, 560], [1330, 760], [1600, 980]],
  [[620, 1300], [1100, 1300], [1620, 1300], [2050, 1180], [2380, 1080], [2780, 1180], [3200, 1300]],
  [[1620, 700], [1620, 1300], [1620, 1900], [1750, 2320]],
  [[2380, 1080], [2620, 760], [2900, 560], [3060, 520]],
  [[760, 2050], [1300, 2120], [1900, 2050], [2450, 2000], [2900, 1960], [3250, 2050]],
  [[2900, 1960], [2900, 1880]],
  [[3200, 1300], [3250, 1650], [3250, 2050]],
  [[700, 1720], [700, 1880]],
  [[1620, 1300], [1620, 1180]],
];

const ROOFS = ['#c96f4a', '#b8543f', '#d98a4b', '#a85b4f', '#cf7a52', '#9c6b8a', '#5f8a8b'];
const WALLS = ['#f2dfc2', '#eed3ae', '#f6ead2', '#e8cfae', '#f0dcc0'];

function building(rng, x, y, w, h, district) {
  return {
    x, y, w, h, district,
    roof: ROOFS[Math.floor(rng() * ROOFS.length)],
    wall: WALLS[Math.floor(rng() * WALLS.length)],
    floors: 1 + Math.floor(rng() * 3),
    seed: rng(),
  };
}

export function buildBuildings() {
  const rng = makeRng(20261224);
  const list = [];
  for (let gx = 0; gx < 5; gx++) {
    for (let gy = 0; gy < 5; gy++) {
      const x = 1180 + gx * 215 + rng() * 30;
      const y = 820 + gy * 205 + rng() * 26;
      if (Math.abs(x + 60 - 1620) < 120) continue;
      if (Math.abs(y + 55 - 1300) < 115) continue;
      if (Math.hypot(x - 1560, y - 1060) < 190) continue;
      list.push(building(rng, x, y, 105 + rng() * 55, 88 + rng() * 46, 'oldtown'));
    }
  }
  const marketRing = [[2050, 760], [2250, 700], [2520, 720], [2700, 830], [2680, 1160],
    [2080, 1220], [2280, 1280], [2560, 1300], [1980, 960], [2780, 1020]];
  for (const [x, y] of marketRing) list.push(building(rng, x, y, 110 + rng() * 50, 90 + rng() * 40, 'market'));
  const harbor = [[900, 1620], [1050, 1700], [920, 1920], [1080, 1980], [880, 2180], [1150, 2200], [1250, 1850]];
  for (const [x, y] of harbor) list.push(building(rng, x, y, 130 + rng() * 60, 92 + rng() * 40, 'harbor'));
  const rural = [[2550, 1620], [3180, 1620], [2620, 2280], [3150, 2280], [820, 420],
    [1280, 380], [760, 700], [2720, 380], [3300, 700], [2150, 420], [2050, 1650], [2300, 1720]];
  for (const [x, y] of rural) list.push(building(rng, x, y, 96 + rng() * 44, 80 + rng() * 36, 'rural'));
  return list;
}

export function buildTrees(buildings) {
  const rng = makeRng(777001);
  const trees = [];
  let guard = 0;
  while (trees.length < 340 && guard++ < 6000) {
    const x = 380 + rng() * (WORLD.w - 460);
    const y = 90 + rng() * (WORLD.h - 180);
    const pine = x > 2550 && y < 1050;
    if (buildings.some((b) => x > b.x - 46 && x < b.x + b.w + 46 && y > b.y - 46 && y < b.y + b.h + 46)) continue;
    if (onRoad(x, y, 62)) continue;
    if (x > 2380 && y > 1560 && y < 2400 && x < 3400) continue;
    trees.push({ x, y, r: 17 + rng() * 17, pine, hue: rng() });
  }
  return trees;
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function onRoad(x, y, pad) {
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      if (distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]) < pad) return true;
    }
  }
  return false;
}

export function shoreXAt(y) {
  return SHORE_X + Math.sin(y * 0.004) * 46 + Math.sin(y * 0.011 + 2) * 20;
}

export const STALLS = [
  [2240, 930, '#d95f4b'], [2330, 870, '#e9a13b'], [2450, 870, '#4b9e8f'],
  [2540, 940, '#7a6fc0'], [2260, 1040, '#4b9e8f'], [2480, 1050, '#d95f4b'],
  [2360, 1120, '#e9a13b'], [2560, 1130, '#5b8dd9'],
];

export const FIELDS = [
  { x: 2420, y: 1640, w: 420, h: 260, crop: '#e9b93b', name: 'sunflowers' },
  { x: 3000, y: 1640, w: 380, h: 240, crop: '#8fbf5a', name: 'greens' },
  { x: 2440, y: 2120, w: 400, h: 250, crop: '#d97b4b', name: 'pumpkins' },
  { x: 3000, y: 2120, w: 380, h: 250, crop: '#a8c95e', name: 'wheat' },
];

export const LAMPS = (() => {
  const lamps = [];
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.floor(len / 230);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        lamps.push({ x: ax + (bx - ax) * t + 44, y: ay + (by - ay) * t - 30 });
      }
    }
  }
  return lamps;
})();

export function districtAt(x, y) {
  let best = null, bestD = 1e9;
  for (const d of DISTRICTS) {
    const dist = Math.hypot(x - d.x, y - d.y);
    if (dist < d.r && dist < bestD) { best = d; bestD = dist; }
  }
  return best;
}

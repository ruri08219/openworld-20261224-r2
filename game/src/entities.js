// entities.js — the courier character, drivable vehicles, town traffic and
// pedestrians. Movement has weight: acceleration, drift and a walk cycle.

import { WORLD, shoreXAt, makeRng } from './world.js';

export function newPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, facing: 0.6, walkPhase: 0, speed: 0, inVehicle: null, carrying: false };
}

export function newVehicles() {
  return [
    { id: 'scooter', kind: 'scooter', name: 'Mint scooter', x: 1700, y: 1370, angle: -0.4, speed: 0, color: '#3fae9a' },
    { id: 'car', kind: 'car', name: 'Saffron runabout', x: 880, y: 2060, angle: 0.1, speed: 0, color: '#e9a13b' },
    { id: 'truck', kind: 'truck', name: 'Farm pickup', x: 2820, y: 2030, angle: Math.PI, speed: 0, color: '#7a9e4b' },
  ];
}

const TRAFFIC_LOOPS = [
  [[1100, 1270], [2050, 1150], [2380, 1050], [2780, 1150], [3200, 1270], [3220, 1650],
   [3220, 2020], [2450, 1970], [1900, 2020], [1300, 2090], [790, 2020], [650, 1690],
   [650, 1330], [1100, 1330]],
  [[1650, 760], [1650, 1270], [2080, 1150], [2350, 1050], [2600, 760], [2880, 580],
   [2620, 790], [2380, 1110], [2050, 1210], [1590, 1330], [1590, 760]],
  [[590, 930], [920, 670], [1080, 590], [1350, 790], [1590, 1010], [1590, 1270],
   [1100, 1330], [650, 1330], [590, 930]],
];

export function newTraffic() {
  const colors = ['#c95f4b', '#5b8dd9', '#e9e2d0', '#7a6fc0', '#4b9e8f', '#d98ab0'];
  return TRAFFIC_LOOPS.flatMap((loop, li) =>
    [0, 0.38, 0.72].map((t, i) => {
      const at = pointAlongLoop(loop, t);
      return {
        loop, dist: t * loopLength(loop), x: at.x, y: at.y, angle: at.angle,
        speed: 120 + ((li * 3 + i) % 4) * 22, color: colors[(li * 3 + i) % colors.length],
        kind: i === 2 ? 'truck' : 'car',
      };
    }));
}

function loopLength(loop) {
  let len = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    len += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return len;
}

function pointAlongLoop(loop, t) {
  const total = loopLength(loop);
  let want = ((t % 1) + 1) % 1 * total;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i], b = loop[(i + 1) % loop.length];
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (want <= seg) {
      const k = seg ? want / seg : 0;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    want -= seg;
  }
  return { x: loop[0][0], y: loop[0][1], angle: 0 };
}

export function updateTraffic(traffic, dt, player) {
  for (const car of traffic) {
    const aheadX = car.x + Math.cos(car.angle) * 120;
    const aheadY = car.y + Math.sin(car.angle) * 120;
    const blocked = Math.hypot(player.x - aheadX, player.y - aheadY) < 95;
    const target = blocked ? 0 : 150;
    car.speed += (target - car.speed) * Math.min(1, dt * 1.6);
    car.dist += car.speed * dt;
    const at = pointAlongLoop(car.loop, car.dist / loopLength(car.loop));
    car.x = at.x; car.y = at.y; car.angle = at.angle;
  }
}

const NPC_NAMES = ['Mira', 'Old Bram', 'Pia', 'Tomas', 'Wren', 'Ada', 'Silas', 'Noor', 'Fenn', 'Lio', 'Marta', 'Ivo'];
const NPC_LINES = ['Lovely light today.', 'The market smells of saffron!', 'Mind the gulls by the harbor.',
  'Best route? Follow the dashed line.', 'The windmill gears sing again.', 'Try the scooter, it flies!',
  'Compasses hide by every landmark.', 'Festival banner goes to the plaza!', 'Stars tonight over the pines.'];

export function newPedestrians() {
  const rng = makeRng(4242);
  const spots = [[1620, 1200], [1500, 1380], [1760, 1240], [2380, 980], [2300, 1080], [2500, 1000],
    [760, 1900], [860, 2020], [2900, 1920], [1060, 620], [520, 520], [3020, 580], [2050, 1120], [1300, 1240]];
  return spots.map(([x, y], i) => ({
    x, y, homeX: x, homeY: y, tx: x, ty: y, wait: rng() * 3,
    name: NPC_NAMES[i % NPC_NAMES.length],
    line: NPC_LINES[i % NPC_LINES.length],
    color: ['#c95f4b', '#5b8dd9', '#4b9e8f', '#e9a13b', '#7a6fc0', '#d98ab0'][i % 6],
    walkPhase: rng() * 6, facing: rng() * 6.28, speed: 0, rng,
  }));
}

export function updatePedestrians(npcs, dt) {
  for (const n of npcs) {
    const dx = n.tx - n.x, dy = n.ty - n.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      n.speed = 0;
      n.wait -= dt;
      if (n.wait <= 0) {
        n.tx = n.homeX + (n.rng() - 0.5) * 340;
        n.ty = n.homeY + (n.rng() - 0.5) * 260;
        n.wait = 1.5 + n.rng() * 3.5;
      }
    } else {
      n.speed = 62;
      n.facing = Math.atan2(dy, dx);
      n.x += (dx / d) * n.speed * dt;
      n.y += (dy / d) * n.speed * dt;
      n.walkPhase += dt * 9;
    }
  }
}

export function collideWorld(e, radius, buildings) {
  e.x = Math.max(shoreXAt(e.y) + radius, Math.min(WORLD.w - radius - 30, e.x));
  e.y = Math.max(radius + 30, Math.min(WORLD.h - radius - 30, e.y));
  for (const b of buildings) {
    const cx = Math.max(b.x, Math.min(b.x + b.w, e.x));
    const cy = Math.max(b.y, Math.min(b.y + b.h, e.y));
    const dx = e.x - cx, dy = e.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 < radius * radius) {
      if (d2 < 0.01) { e.x = b.x - radius; continue; }
      const d = Math.sqrt(d2);
      e.x = cx + (dx / d) * radius;
      e.y = cy + (dy / d) * radius;
    }
  }
}

export function updatePlayerOnFoot(p, axis, sprint, dt, buildings) {
  const maxSpeed = sprint ? 330 : 215;
  const accel = 1500;
  p.vx += axis.x * accel * dt;
  p.vy += axis.y * accel * dt;
  const damp = Math.exp(-7 * dt);
  if (!axis.x) p.vx *= damp;
  if (!axis.y) p.vy *= damp;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > maxSpeed) { p.vx *= maxSpeed / sp; p.vy *= maxSpeed / sp; }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.speed = Math.hypot(p.vx, p.vy);
  if (p.speed > 24) {
    p.facing = Math.atan2(p.vy, p.vx);
    p.walkPhase += dt * (6 + p.speed * 0.045);
  }
  collideWorld(p, 17, buildings);
}

export function updateDrivenVehicle(v, axis, brake, dt, buildings) {
  const topSpeed = v.kind === 'scooter' ? 560 : v.kind === 'car' ? 640 : 500;
  const reverse = -190;
  if (axis.y < 0) v.speed += 430 * dt;
  else if (axis.y > 0) v.speed -= 380 * dt;
  else v.speed -= v.speed * 0.55 * dt;
  if (brake) v.speed -= v.speed * 3.2 * dt;
  v.speed = Math.max(reverse, Math.min(topSpeed, v.speed));
  const steer = (v.kind === 'scooter' ? 2.5 : 2.0) * Math.min(1, Math.abs(v.speed) / 190);
  if (axis.x) v.angle += axis.x * steer * dt * (v.speed < 0 ? -1 : 1);
  v.x += Math.cos(v.angle) * v.speed * dt;
  v.y += Math.sin(v.angle) * v.speed * dt;
  const beforeX = v.x, beforeY = v.y;
  collideWorld(v, v.kind === 'scooter' ? 20 : 30, buildings);
  if (Math.abs(v.x - beforeX) > 2 || Math.abs(v.y - beforeY) > 2) v.speed *= 0.45;
  return Math.abs(v.speed) / topSpeed;
}

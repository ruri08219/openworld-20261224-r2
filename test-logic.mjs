// test-logic.mjs — headless checks of route planning, quests and driving.
// Run: node test-logic.mjs   (not part of the game; game/ stays static)
import { planRoute, routeDistance } from './game/src/route.js';
import { TASKS, newQuestState, currentTarget, checkQuestProgress } from './game/src/quests.js';
import { newPlayer, newVehicles, updatePlayerOnFoot, updateDrivenVehicle, newTraffic, updateTraffic } from './game/src/entities.js';
import { buildBuildings, buildTrees, LANDMARKS } from './game/src/world.js';

let failures = 0;
function check(name, ok, detail) {
  console.log((ok ? 'PASS' : 'FAIL') + ' ' + name + (detail ? ' — ' + detail : ''));
  if (!ok) failures++;
}

for (const [i, t] of TASKS.entries()) {
  const r = planRoute(t.fromX, t.fromY, t.toX, t.toY);
  check('route task ' + (i + 1), r.points.length > 3 && r.length > 600,
    Math.round(r.length) + ' world units via ' + r.points.length + ' points');
  check('route distance task ' + (i + 1), routeDistance(r, t.fromX, t.fromY) > 500);
}
const spawn = planRoute(1560, 1330, TASKS[0].fromX, TASKS[0].fromY);
check('route spawn to harbor', spawn.length > 800, Math.round(spawn.length) + ' units');

const q = newQuestState();
let now = 0, delivered = 0;
while (q.phase !== 'done' && now < 1000) {
  const target = currentTarget(q);
  now += 20;
  const ev = checkQuestProgress(q, target.x, target.y, now);
  if (ev && ev.startsWith('delivered')) delivered++;
  if (!ev) break;
}
check('quest chain completes', q.phase === 'done' && delivered === TASKS.length,
  delivered + ' deliveries, ' + q.coins + ' coins');
check('quest pays out', q.coins >= 370, q.coins + ' coins');

const buildings = buildBuildings();
const p = newPlayer(1560, 1330);
for (let i = 0; i < 120; i++) updatePlayerOnFoot(p, { x: 1, y: 0 }, true, 1 / 60, buildings);
check('player walks east', p.x > 1750, 'x=' + Math.round(p.x));
const b = buildings[0];
const p2 = newPlayer(b.x - 60, b.y + b.h / 2);
for (let i = 0; i < 240; i++) updatePlayerOnFoot(p2, { x: 1, y: 0 }, true, 1 / 60, buildings);
check('building collision holds', p2.x <= b.x - 10, 'stopped at x=' + Math.round(p2.x) + ', wall ' + Math.round(b.x));

for (const v of newVehicles()) {
  const startX = v.x, startY = v.y;
  for (let i = 0; i < 180; i++) updateDrivenVehicle(v, { x: 0.3, y: -1 }, false, 1 / 60, buildings);
  const moved = Math.hypot(v.x - startX, v.y - startY);
  check('vehicle drives: ' + v.name, moved > 250 && Math.abs(v.speed) > 40,
    Math.round(moved) + ' units, speed ' + Math.round(v.speed));
}

const traffic = newTraffic();
for (let i = 0; i < 600; i++) updateTraffic(traffic, 1 / 60, p);
check('traffic circulates', traffic.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y) && c.speed > 0),
  traffic.length + ' cars');

const trees = buildTrees(buildings);
check('world populated', buildings.length >= 40 && trees.length >= 250 && LANDMARKS.length === 7,
  buildings.length + ' buildings, ' + trees.length + ' trees, ' + LANDMARKS.length + ' landmarks');

console.log(failures ? failures + ' FAILURES' : 'ALL LOGIC TESTS PASS');
process.exit(failures ? 1 : 0);

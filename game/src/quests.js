// quests.js — the courier task chain, compass collectibles and discovery.
// Each task: pick a parcel up at one landmark, carry it across the world to
// another. The route, the beacon and the task card all read this state.

export const TASKS = [
  { item: 'a crate of lantern oil', from: 'Gull Harbor', fromX: 760, fromY: 1960,
    to: 'the Saffron Lighthouse', toX: 520, toY: 470, reward: 40 },
  { item: 'brass gears for the sails', from: 'Lantern Market', fromX: 2380, fromY: 1010,
    to: 'the Old Windmill', toX: 1090, toY: 580, reward: 55 },
  { item: 'a box of sunflower seeds', from: 'Sunflower Farm', fromX: 2900, fromY: 1960,
    to: 'Lantern Market', toX: 2380, toY: 1010, reward: 50 },
  { item: 'star charts in a tin tube', from: 'the Clock Tower', fromX: 1620, fromY: 1240,
    to: 'the Pine Observatory', toX: 3020, toY: 540, reward: 70 },
  { item: 'fresh fish for the festival', from: 'Gull Harbor', fromX: 760, fromY: 1960,
    to: 'Lantern Market', toX: 2380, toY: 1010, reward: 65 },
  { item: 'the festival banner', from: 'Lantern Market', fromX: 2380, fromY: 1010,
    to: 'the Clock Tower plaza', toX: 1620, toY: 1240, reward: 90 },
];

export const COMPASSES = [
  [570, 300], [950, 400], [1480, 1070], [2270, 790], [2950, 350], [620, 1820],
  [2790, 1730], [620, 1300], [2050, 1180], [3250, 1650], [1300, 2120], [2620, 760],
].map(([x, y], i) => ({ id: i, x, y, taken: false }));

export function newQuestState() {
  return {
    taskIndex: 0,
    phase: 'pickup',
    coins: 0,
    compasses: 0,
    discovered: new Set(),
    startedAt: 0,
    bestBonus: 0,
  };
}

export function currentTarget(q) {
  if (q.phase === 'done') return null;
  const t = TASKS[q.taskIndex];
  if (q.phase === 'pickup') return { x: t.fromX, y: t.fromY, label: t.from, verb: 'Pick up' };
  return { x: t.toX, y: t.toY, label: t.to, verb: 'Deliver to' };
}

export function taskCardText(q) {
  if (q.phase === 'done') {
    return { title: 'All deliveries done!', body: 'Free roam: find the brass compasses, visit every landmark.' };
  }
  const t = TASKS[q.taskIndex];
  if (q.phase === 'pickup') {
    return {
      title: 'Task ' + (q.taskIndex + 1) + ' of ' + TASKS.length + ' — pick up ' + t.item,
      body: 'At ' + t.from + '  ·  pays ' + t.reward + ' coins',
    };
  }
  return {
    title: 'Task ' + (q.taskIndex + 1) + ' of ' + TASKS.length + ' — deliver ' + t.item,
    body: 'To ' + t.to + '  ·  pays ' + t.reward + ' coins · fast = bonus',
  };
}

export function checkQuestProgress(q, x, y, nowSeconds) {
  const target = currentTarget(q);
  if (!target) return null;
  if (Math.hypot(x - target.x, y - target.y) > 74) return null;
  const t = TASKS[q.taskIndex];
  if (q.phase === 'pickup') {
    q.phase = 'deliver';
    q.startedAt = nowSeconds;
    return 'picked-up';
  }
  const seconds = Math.max(1, nowSeconds - q.startedAt);
  const bonus = Math.max(0, Math.round(30 - seconds / 6));
  q.coins += t.reward + bonus;
  q.bestBonus = Math.max(q.bestBonus, bonus);
  q.taskIndex += 1;
  q.phase = q.taskIndex >= TASKS.length ? 'done' : 'pickup';
  return 'delivered:' + (t.reward + bonus);
}

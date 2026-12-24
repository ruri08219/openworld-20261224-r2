// route.js — plans a route along the roads with Dijkstra over the road graph.
// The dashed route on the ground, the minimap and the big map all draw this.

import { ROADS, distToSegment } from './world.js';

function buildGraph() {
  const nodes = [];
  const edges = new Map();
  const key = (x, y) => Math.round(x) + ',' + Math.round(y);
  const idOf = (x, y) => {
    const k = key(x, y);
    let entry = edges.get(k);
    if (entry === undefined) {
      entry = { id: nodes.length, links: [] };
      nodes.push({ x, y });
      edges.set(k, entry);
    }
    return entry.id;
  };
  const link = (a, b) => {
    const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
    edges.get(key(nodes[a].x, nodes[a].y)).links.push({ to: b, w });
    edges.get(key(nodes[b].x, nodes[b].y)).links.push({ to: a, w });
  };
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.max(1, Math.round(len / 170));
      let prev = idOf(ax, ay);
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const id = idOf(ax + (bx - ax) * t, ay + (by - ay) * t);
        if (id !== prev) link(prev, id);
        prev = id;
      }
    }
  }
  const adjacency = nodes.map((n) => edges.get(key(n.x, n.y)).links);
  return { nodes, adjacency };
}

const GRAPH = buildGraph();

function nearestNode(x, y) {
  let best = 0, bestD = 1e18;
  for (let i = 0; i < GRAPH.nodes.length; i++) {
    const d = (GRAPH.nodes[i].x - x) ** 2 + (GRAPH.nodes[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

export function planRoute(fromX, fromY, toX, toY) {
  const start = nearestNode(fromX, fromY);
  const goal = nearestNode(toX, toY);
  const dist = new Array(GRAPH.nodes.length).fill(Infinity);
  const prev = new Array(GRAPH.nodes.length).fill(-1);
  const done = new Array(GRAPH.nodes.length).fill(false);
  dist[start] = 0;
  for (;;) {
    let u = -1, best = Infinity;
    for (let i = 0; i < dist.length; i++) {
      if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
    }
    if (u < 0 || u === goal) break;
    done[u] = true;
    for (const e of GRAPH.adjacency[u]) {
      if (dist[u] + e.w < dist[e.to]) { dist[e.to] = dist[u] + e.w; prev[e.to] = u; }
    }
  }
  const points = [{ x: toX, y: toY }];
  let cur = goal;
  while (cur >= 0) {
    points.push({ x: GRAPH.nodes[cur].x, y: GRAPH.nodes[cur].y });
    if (cur === start) break;
    cur = prev[cur];
  }
  points.push({ x: fromX, y: fromY });
  points.reverse();
  let length = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    length += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
  }
  return { points, length };
}

export function routeDistance(route, x, y) {
  let best = Infinity, bestAt = 0, walked = 0;
  for (let i = 0; i + 1 < route.points.length; i++) {
    const a = route.points[i], b = route.points[i + 1];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    const d = distToSegment(x, y, a.x, a.y, b.x, b.y);
    if (d < best) { best = d; bestAt = walked; }
    walked += seg;
  }
  return Math.max(0, route.length - bestAt);
}

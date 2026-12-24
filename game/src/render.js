// render.js — draws Saffron Coast: sea, districts, roads, the route, landmark
// buildings, trees, vehicles and characters, then the day-night light.

import { WORLD, DISTRICTS, LANDMARKS, ROADS, STALLS, FIELDS, LAMPS, shoreXAt } from './world.js';

export function drawWorld(ctx, view, state) {
  const { cam, zoom } = view;
  const time = state.time;
  ctx.save();
  ctx.translate(view.w / 2, view.h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  const left = cam.x - view.w / zoom / 2 - 160;
  const right = cam.x + view.w / zoom / 2 + 160;
  const top = cam.y - view.h / zoom / 2 - 160;
  const bottom = cam.y + view.h / zoom / 2 + 160;
  const seen = (x, y, pad = 0) => x > left - pad && x < right + pad && y > top - pad && y < bottom + pad;

  drawSeaAndLand(ctx, left, top, right, bottom, time);
  drawDistrictTints(ctx);
  drawFields(ctx, seen);
  drawRoads(ctx);
  drawRouteOnGround(ctx, state.route, time);
  drawPlazaAndDocks(ctx, time);
  drawStalls(ctx, seen);
  for (const b of state.buildings) if (seen(b.x, b.y, 220)) drawBuilding(ctx, b);
  for (const lm of LANDMARKS) if (seen(lm.x, lm.y, 320)) drawLandmark(ctx, lm, time, state.daylight);
  drawTrees(ctx, state.trees, seen, time);
  drawLamps(ctx, seen, state.daylight);
  drawCompasses(ctx, state.compasses, seen, time);
  if (state.target) drawQuestBeacon(ctx, state.target, time);
  if (state.waypoint) drawWaypoint(ctx, state.waypoint, time);
  for (const n of state.npcs) if (seen(n.x, n.y, 80)) drawPedestrian(ctx, n, state.player);
  for (const v of state.vehicles) if (seen(v.x, v.y, 120)) drawVehicle(ctx, v, state.player.inVehicle === v);
  for (const car of state.traffic) if (seen(car.x, car.y, 140)) drawVehicle(ctx, car, false);
  if (!state.player.inVehicle) drawCourier(ctx, state.player, true);
  drawLandmarkLabels(ctx, seen);
  ctx.restore();
  drawDaylightTint(ctx, view, state.daylight, time);
}

function drawSeaAndLand(ctx, left, top, right, bottom, time) {
  ctx.fillStyle = '#79b98a';
  ctx.fillRect(left, top, right - left, bottom - top);
  ctx.fillStyle = 'rgba(255,255,220,0.10)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 613) % WORLD.w, y = (i * 389) % WORLD.h;
    ctx.beginPath(); ctx.ellipse(x, y, 260, 130, i, 0, 6.29); ctx.fill();
  }
  const grad = ctx.createLinearGradient(0, 0, 420, 0);
  grad.addColorStop(0, '#2e7fa8'); grad.addColorStop(1, '#57b6c9');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(left, top);
  for (let y = top; y <= bottom; y += 40) ctx.lineTo(shoreXAt(y), y);
  ctx.lineTo(left, bottom);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let y = top; y <= bottom; y += 40) {
    const x = shoreXAt(y) + Math.sin(time * 1.4 + y * 0.02) * 7;
    if (y === top) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 40; i++) {
    const x = 40 + ((i * 197 + Math.floor(time * 22)) % 260);
    const y = (i * 331) % WORLD.h;
    if (x < shoreXAt(y) - 24) ctx.fillRect(x, y, 26, 3);
  }
  ctx.strokeStyle = '#ecd9a8';
  ctx.lineWidth = 34;
  ctx.beginPath();
  for (let y = top; y <= bottom; y += 40) {
    const x = shoreXAt(y) + 22;
    if (y === top) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  for (const [bx, by, c] of [[180, 900, '#c95f4b'], [140, 1650, '#e9a13b'], [210, 2250, '#5b8dd9']]) {
    const bob = Math.sin(time * 1.6 + bx) * 4;
    ctx.save(); ctx.translate(bx, by + bob); ctx.rotate(Math.sin(time + bx) * 0.06);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.moveTo(-42, 0); ctx.lineTo(42, 0); ctx.lineTo(26, 20); ctx.lineTo(-26, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, -2); ctx.lineTo(30, -2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawDistrictTints(ctx) {
  for (const d of DISTRICTS) {
    ctx.fillStyle = d.tint + '55';
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.29); ctx.fill();
    ctx.save();
    ctx.translate(d.x, d.y + d.r * 0.62);
    ctx.font = '700 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(58,74,52,0.34)';
    ctx.fillText(d.name.toUpperCase(), 0, 0);
    ctx.restore();
  }
}

function drawFields(ctx, seen) {
  for (const f of FIELDS) {
    if (!seen(f.x + f.w / 2, f.y + f.h / 2, 420)) continue;
    ctx.fillStyle = '#9a7b4f';
    ctx.fillRect(f.x - 8, f.y - 8, f.w + 16, f.h + 16);
    ctx.fillStyle = f.crop;
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = 'rgba(90,64,30,0.35)';
    ctx.lineWidth = 3;
    for (let x = f.x + 18; x < f.x + f.w; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, f.y + 6); ctx.lineTo(x, f.y + f.h - 6); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(70,50,20,0.75)';
    for (let x = f.x + 18; x < f.x + f.w; x += 34) {
      for (let y = f.y + 22; y < f.y + f.h; y += 42) {
        ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.29); ctx.fill();
      }
    }
  }
}

function strokeRoad(ctx, road, width, style, dash) {
  ctx.strokeStyle = style;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.setLineDash(dash || []);
  ctx.beginPath();
  road.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoads(ctx) {
  for (const road of ROADS) strokeRoad(ctx, road, 86, '#c9b489'); // sandy shoulder
  for (const road of ROADS) strokeRoad(ctx, road, 72, '#8d8578');
  for (const road of ROADS) strokeRoad(ctx, road, 66, '#9a9182');
  for (const road of ROADS) strokeRoad(ctx, road, 4, 'rgba(255,244,200,0.9)', [26, 30]);
}

export function drawRouteOnGround(ctx, route, time) {
  if (!route || route.points.length < 2) return;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(146,64,14,0.55)';
  ctx.lineWidth = 17;
  ctx.beginPath();
  route.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.stroke();
  ctx.strokeStyle = '#ffb02e';
  ctx.lineWidth = 10;
  ctx.setLineDash([30, 22]);
  ctx.lineDashOffset = -time * 90;
  ctx.beginPath();
  route.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPlazaAndDocks(ctx, time) {
  ctx.fillStyle = '#d9c49a';
  ctx.beginPath(); ctx.arc(1620, 1180, 150, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#b89a68'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(1620, 1180, 118, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#57b6c9';
  ctx.beginPath(); ctx.arc(1620, 1252, 34, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(1620, 1252, 22 + Math.sin(time * 3) * 3, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#8a6a48';
  for (const y of [1780, 1960, 2140]) ctx.fillRect(240, y, 330, 42);
  ctx.fillStyle = '#6f5439';
  for (const y of [1780, 1960, 2140]) {
    for (let x = 260; x < 560; x += 44) ctx.fillRect(x, y, 6, 42);
  }
  const crates = [[820, 1830], [880, 1860], [800, 2050], [940, 2100], [860, 2220]];
  for (const [x, y] of crates) {
    ctx.fillStyle = '#b0824f'; ctx.fillRect(x, y, 40, 40);
    ctx.strokeStyle = '#7d5a33'; ctx.lineWidth = 3; ctx.strokeRect(x, y, 40, 40);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40, y + 40); ctx.stroke();
  }
}

function drawStalls(ctx, seen) {
  for (const [x, y, color] of STALLS) {
    if (!seen(x, y, 140)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x - 44, y - 20, 96, 66);
    ctx.fillStyle = '#8a6a48';
    ctx.fillRect(x - 48, y - 26, 96, 58);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fff4dc' : color;
      ctx.fillRect(x - 54 + i * 18, y - 44, 18, 30);
    }
    ctx.fillStyle = '#e9b93b';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x - 34 + i * 17, y + 8, 7, 0, 6.29); ctx.fill(); }
  }
  ctx.strokeStyle = 'rgba(90,60,30,0.6)'; ctx.lineWidth = 2;
  for (const [ax, ay, bx, by] of [[2240, 900, 2540, 910], [2260, 1010, 2560, 1100], [2330, 840, 2480, 1020]]) {
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 46, bx, by); ctx.stroke();
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      const x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * (ax + bx) / 2 + t * t * bx;
      const y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * ((ay + by) / 2 + 46) + t * t * by;
      ctx.fillStyle = ['#ffb02e', '#ff7a59', '#4b9e8f'][i % 3];
      ctx.beginPath(); ctx.arc(x, y + 9, 8, 0, 6.29); ctx.fill();
    }
  }
}

function drawBuilding(ctx, b) {
  ctx.fillStyle = 'rgba(40,50,40,0.22)';
  ctx.fillRect(b.x + 12, b.y + 16, b.w, b.h);
  ctx.fillStyle = b.wall;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = b.roof;
  ctx.fillRect(b.x + 7, b.y + 7, b.w - 14, b.h - 14);
  ctx.fillStyle = 'rgba(255,235,200,0.20)';
  ctx.fillRect(b.x + 7, b.y + 7, b.w - 14, (b.h - 14) / 2);
  ctx.fillStyle = 'rgba(60,30,20,0.16)';
  ctx.fillRect(b.x + 7, b.y + b.h / 2, b.w - 14, (b.h - 14) / 2);
  ctx.strokeStyle = 'rgba(70,40,25,0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(b.x + 7, b.y + 7, b.w - 14, b.h - 14);
  ctx.strokeStyle = 'rgba(70,40,25,0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(b.x + 7, b.y + b.h / 2); ctx.lineTo(b.x + b.w - 7, b.y + b.h / 2); ctx.stroke();
  if (b.seed > 0.45) {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fff4dc' : b.roof;
      ctx.fillRect(b.x + b.w / 2 - 36 + i * 12, b.y + b.h - 6, 12, 12);
    }
  }
  ctx.fillStyle = '#8a5a48';
  ctx.fillRect(b.x + b.w * (0.2 + b.seed * 0.5), b.y + 14, 15, 15);
  ctx.fillStyle = 'rgba(255,240,190,0.95)';
  const cols = Math.max(2, Math.floor(b.w / 34));
  for (let i = 0; i < cols; i++) {
    ctx.fillRect(b.x + 14 + i * 32, b.y + b.h - 18, 13, 10);
  }
  ctx.fillStyle = '#6b4a33';
  ctx.fillRect(b.x + b.w / 2 - 10, b.y + b.h - 24, 20, 24);
}

function drawLandmark(ctx, lm, time, daylight) {
  const { x, y } = lm;
  ctx.fillStyle = 'rgba(40,50,40,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 16, y + 44, 66, 20, 0, 0, 6.29); ctx.fill();
  if (lm.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#f6ead2' : '#c9503f';
      const w = 58 - i * 6;
      ctx.fillRect(x - w / 2, y + 34 - i * 30, w, 30);
    }
    ctx.fillStyle = '#33414a';
    ctx.fillRect(x - 20, y - 138, 40, 24);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(x, y - 126, 12, 0, 6.29); ctx.fill();
    if (daylight < 0.75) {
      const a = time * 0.55;
      const grad = ctx.createRadialGradient(x, y - 126, 10, x, y - 126, 460);
      grad.addColorStop(0, 'rgba(255,215,106,0.5)');
      grad.addColorStop(1, 'rgba(255,215,106,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(x, y - 126);
      ctx.arc(x, y - 126, 460, a - 0.16, a + 0.16); ctx.closePath(); ctx.fill();
    }
  } else if (lm.kind === 'windmill') {
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(x - 44, y + 46); ctx.lineTo(x - 24, y - 84);
    ctx.lineTo(x + 24, y - 84); ctx.lineTo(x + 44, y + 46); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a85b4f';
    ctx.beginPath(); ctx.moveTo(x - 32, y - 82); ctx.lineTo(x, y - 118); ctx.lineTo(x + 32, y - 82); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 78); ctx.rotate(time * 0.7);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#f6ead2';
      ctx.fillRect(6, -11, 86, 22);
      ctx.strokeStyle = '#8a6a48'; ctx.lineWidth = 3; ctx.strokeRect(6, -11, 86, 22);
    }
    ctx.restore();
    ctx.fillStyle = '#6b4a33'; ctx.fillRect(x - 13, y + 14, 26, 32);
  } else if (lm.kind === 'clocktower') {
    ctx.fillStyle = '#e5cf9f';
    ctx.fillRect(x - 34, y - 96, 68, 140);
    ctx.fillStyle = '#5f8a8b';
    ctx.beginPath(); ctx.moveTo(x - 46, y - 94); ctx.lineTo(x, y - 156); ctx.lineTo(x + 46, y - 94); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff7e6';
    ctx.beginPath(); ctx.arc(x, y - 58, 26, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#33414a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y - 58, 26, 0, 6.29); ctx.stroke();
    const mins = (time * 2) % 60;
    ctx.beginPath(); ctx.moveTo(x, y - 58);
    ctx.lineTo(x + Math.sin(mins / 60 * 6.28) * 19, y - 58 - Math.cos(mins / 60 * 6.28) * 19);
    ctx.moveTo(x, y - 58); ctx.lineTo(x + 11, y - 66); ctx.stroke();
    ctx.fillStyle = '#6b4a33'; ctx.fillRect(x - 13, y + 12, 26, 32);
  } else if (lm.kind === 'arch') {
    ctx.fillStyle = '#b8543f';
    ctx.fillRect(x - 86, y - 40, 24, 96); ctx.fillRect(x + 62, y - 40, 24, 96);
    ctx.fillRect(x - 96, y - 74, 192, 38);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '700 25px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('LANTERN MARKET', x, y - 47);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = ['#ffb02e', '#ff7a59', '#4b9e8f'][i % 3];
      ctx.beginPath(); ctx.arc(x - 72 + i * 24, y - 24, 9, 0, 6.29); ctx.fill();
    }
  } else if (lm.kind === 'observatory') {
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath(); ctx.arc(x, y + 6, 58, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 58, y + 4, 116, 44);
    ctx.strokeStyle = '#8aa0ac'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y + 6, 58, Math.PI, 0); ctx.stroke();
    ctx.save(); ctx.translate(x + 16, y - 34); ctx.rotate(-0.7);
    ctx.fillStyle = '#33414a'; ctx.fillRect(0, -9, 84, 18);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(74, -11, 12, 22);
    ctx.restore();
    ctx.fillStyle = '#6b4a33'; ctx.fillRect(x - 13, y + 16, 26, 32);
  } else if (lm.kind === 'crane') {
    ctx.strokeStyle = '#c97b3f'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 48); ctx.lineTo(x, y - 104);
    ctx.lineTo(x - 150, y - 104); ctx.moveTo(x, y - 104); ctx.lineTo(x + 78, y - 70); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#5a4632';
    const sway = Math.sin(time * 0.9) * 14;
    ctx.beginPath(); ctx.moveTo(x - 128, y - 104); ctx.lineTo(x - 128 + sway, y - 34); ctx.stroke();
    ctx.fillStyle = '#b0824f';
    ctx.fillRect(x - 156 + sway, y - 34, 56, 44);
    ctx.strokeStyle = '#7d5a33'; ctx.strokeRect(x - 156 + sway, y - 34, 56, 44);
  } else if (lm.kind === 'barn') {
    ctx.fillStyle = '#b8543f';
    ctx.fillRect(x - 82, y - 36, 164, 92);
    ctx.fillStyle = '#8a4234';
    ctx.beginPath(); ctx.moveTo(x - 94, y - 34); ctx.lineTo(x, y - 92); ctx.lineTo(x + 94, y - 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f6ead2'; ctx.lineWidth = 6;
    ctx.strokeRect(x - 30, y - 8, 60, 64);
    ctx.beginPath(); ctx.moveTo(x - 30, y - 8); ctx.lineTo(x + 30, y + 56);
    ctx.moveTo(x + 30, y - 8); ctx.lineTo(x - 30, y + 56); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(x, y - 52, 14, 0, 6.29); ctx.fill();
  }
}

function drawTrees(ctx, trees, seen, time) {
  for (const t of trees) {
    if (!seen(t.x, t.y, 70)) continue;
    const sway = Math.sin(time * 1.3 + t.x * 0.05) * 2;
    ctx.fillStyle = 'rgba(40,60,40,0.2)';
    ctx.beginPath(); ctx.ellipse(t.x + 9, t.y + 10, t.r, t.r * 0.55, 0, 0, 6.29); ctx.fill();
    if (t.pine) {
      ctx.fillStyle = t.hue > 0.5 ? '#2f6b4f' : '#35755a';
      for (let i = 0; i < 3; i++) {
        const w = t.r * (1.25 - i * 0.3);
        ctx.beginPath();
        ctx.moveTo(t.x - w + sway * i * 0.4, t.y + 12 - i * t.r * 0.62);
        ctx.lineTo(t.x + sway * i * 0.4, t.y - t.r * (0.9 + i * 0.55));
        ctx.lineTo(t.x + w + sway * i * 0.4, t.y + 12 - i * t.r * 0.62);
        ctx.closePath(); ctx.fill();
      }
    } else {
      ctx.fillStyle = '#7d5a33';
      ctx.fillRect(t.x - 4, t.y, 8, 14);
      const greens = ['#2e7d43', '#35914e', '#27803f'];
      ctx.fillStyle = greens[Math.floor(t.hue * 3) % 3];
      ctx.strokeStyle = 'rgba(24,70,38,0.55)';
      ctx.lineWidth = 3;
      for (const [ox, oy, rr] of [[0, -10, 1], [-0.55, 2, 0.72], [0.55, 2, 0.72]]) {
        ctx.beginPath();
        ctx.arc(t.x + sway + ox * t.r, t.y + oy, t.r * rr, 0, 6.29);
        ctx.fill(); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,210,0.4)';
      ctx.beginPath(); ctx.arc(t.x - t.r * 0.35 + sway, t.y - 10 - t.r * 0.35, t.r * 0.42, 0, 6.29); ctx.fill();
      if (t.hue > 0.8) {
        ctx.fillStyle = '#ffb02e';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.arc(t.x + Math.sin(i * 2.4 + t.x) * t.r * 0.6, t.y - 10 + Math.cos(i * 2.4) * t.r * 0.5, 4, 0, 6.29);
          ctx.fill();
        }
      }
    }
  }
}

function drawLamps(ctx, seen, daylight) {
  for (const lamp of LAMPS) {
    if (!seen(lamp.x, lamp.y, 90)) continue;
    ctx.fillStyle = '#33414a';
    ctx.fillRect(lamp.x - 2, lamp.y - 22, 4, 24);
    const glow = daylight < 0.8;
    if (glow) {
      const grad = ctx.createRadialGradient(lamp.x, lamp.y - 26, 2, lamp.x, lamp.y - 26, 62);
      grad.addColorStop(0, 'rgba(255,205,100,0.55)');
      grad.addColorStop(1, 'rgba(255,205,100,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 26, 62, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = glow ? '#ffd76a' : '#e8e2cc';
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 26, 6, 0, 6.29); ctx.fill();
  }
}

function drawCompasses(ctx, compasses, seen, time) {
  for (const c of compasses) {
    if (c.taken || !seen(c.x, c.y, 80)) continue;
    const bob = Math.sin(time * 2.4 + c.id) * 4;
    ctx.save(); ctx.translate(c.x, c.y + bob);
    ctx.fillStyle = 'rgba(255,176,46,0.3)';
    ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(time * 3 + c.id) * 4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9973f';
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9503f';
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(4, 2); ctx.lineTo(-4, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#33414a';
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(4, -2); ctx.lineTo(-4, -2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawQuestBeacon(ctx, target, time) {
  const pulse = 1 + Math.sin(time * 3.2) * 0.14;
  ctx.save(); ctx.translate(target.x, target.y);
  ctx.fillStyle = 'rgba(255,176,46,0.22)';
  ctx.beginPath(); ctx.arc(0, 0, 74 * pulse, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]); ctx.lineDashOffset = -time * 60;
  ctx.beginPath(); ctx.arc(0, 0, 56 * pulse, 0, 6.29); ctx.stroke();
  ctx.setLineDash([]);
  const bob = Math.sin(time * 3) * 8;
  ctx.fillStyle = '#ffb02e';
  ctx.strokeStyle = '#8a4d08'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -58 + bob); ctx.lineTo(24, -104 + bob); ctx.lineTo(-24, -104 + bob);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5a3405';
  ctx.font = '900 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('!', 0, -76 + bob);
  ctx.restore();
}

function drawWaypoint(ctx, wp, time) {
  ctx.save(); ctx.translate(wp.x, wp.y);
  ctx.strokeStyle = '#4bc3d9'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(time * 4) * 4, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#4bc3d9';
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

export function drawVehicle(ctx, v, isPlayers) {
  ctx.save(); ctx.translate(v.x, v.y); ctx.rotate(v.angle);
  ctx.fillStyle = 'rgba(30,40,40,0.28)';
  if (v.kind === 'scooter') {
    ctx.beginPath(); ctx.ellipse(4, 8, 34, 15, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#26313a';
    ctx.beginPath(); ctx.arc(24, 0, 10, 0, 6.29); ctx.arc(-24, 0, 10, 0, 6.29); ctx.fill();
    ctx.fillStyle = v.color;
    ctx.beginPath(); ctx.ellipse(2, 0, 30, 13, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#33414a';
    ctx.fillRect(-20, -8, 22, 16);
    ctx.strokeStyle = '#33414a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(28, -14); ctx.moveTo(20, 0); ctx.lineTo(28, 14); ctx.stroke();
    if (isPlayers) drawRider(ctx);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(31, 0, 5, 0, 6.29); ctx.fill();
  } else {
    const L = v.kind === 'truck' ? 92 : 78;
    const W = v.kind === 'truck' ? 42 : 40;
    ctx.fillRect(-L / 2 + 5, -W / 2 + 7, L, W);
    ctx.fillStyle = '#26313a';
    for (const [wx, wy] of [[L / 2 - 16, -W / 2], [L / 2 - 16, W / 2], [-L / 2 + 16, -W / 2], [-L / 2 + 16, W / 2]]) {
      ctx.beginPath(); ctx.arc(wx, wy, 10, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = v.color;
    roundRect(ctx, -L / 2, -W / 2, L, W, 12); ctx.fill();
    ctx.fillStyle = 'rgba(190,230,240,0.95)';
    if (v.kind === 'truck') {
      roundRect(ctx, 6, -W / 2 + 6, 26, W - 12, 7); ctx.fill();
      ctx.fillStyle = '#8a6a48';
      ctx.fillRect(-L / 2 + 6, -W / 2 + 5, L / 2 - 4, W - 10);
      ctx.fillStyle = '#e9b93b';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-L / 2 + 18 + i * 11, 0, 7, 0, 6.29); ctx.fill(); }
    } else {
      roundRect(ctx, -16, -W / 2 + 6, 36, W - 12, 9); ctx.fill();
      ctx.fillStyle = 'rgba(51,65,74,0.85)';
      ctx.fillRect(0, -W / 2 + 6, 5, W - 12);
    }
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(L / 2 - 2, -W / 2 + 8, 5, 0, 6.29); ctx.arc(L / 2 - 2, W / 2 - 8, 5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9503f';
    ctx.beginPath(); ctx.arc(-L / 2 + 2, -W / 2 + 8, 4, 0, 6.29); ctx.arc(-L / 2 + 2, W / 2 - 8, 4, 0, 6.29); ctx.fill();
    if (isPlayers) {
      ctx.fillStyle = '#f2c79b';
      ctx.beginPath(); ctx.arc(-2, 0, 9, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#c9503f';
      ctx.beginPath(); ctx.arc(-2, 0, 10, Math.PI * 0.6, Math.PI * 1.7); ctx.fill();
    }
  }
  ctx.restore();
  if (isPlayers) {
    ctx.fillStyle = 'rgba(255,215,106,0.95)';
    ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('YOU · ' + (v.name || 'driving'), v.x, v.y - 44);
  }
}

function drawRider(ctx) {
  ctx.fillStyle = '#31556e';
  ctx.beginPath(); ctx.ellipse(-4, 0, 15, 11, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(6, 0, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c9503f';
  ctx.beginPath(); ctx.arc(6, 0, 11, Math.PI * 0.55, Math.PI * 1.75); ctx.fill();
  ctx.fillRect(12, -11, 9, 5);
  ctx.strokeStyle = '#31556e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(24, -13); ctx.moveTo(2, 8); ctx.lineTo(24, 13); ctx.stroke();
}

export function drawCourier(ctx, p, isPlayer) {
  drawPerson(ctx, p.x, p.y, p.facing, p.walkPhase, '#31556e', '#c9503f');
  if (p.carrying) {
    ctx.fillStyle = '#b0824f';
    ctx.fillRect(p.x + 10, p.y - 26, 22, 18);
    ctx.strokeStyle = '#7d5a33'; ctx.lineWidth = 2;
    ctx.strokeRect(p.x + 10, p.y - 26, 22, 18);
  }
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,215,106,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 21, 9, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#fff3cf';
    ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('YOU · courier', p.x, p.y - 40);
  }
}

function drawPedestrian(ctx, n, player) {
  drawPerson(ctx, n.x, n.y, n.facing, n.walkPhase, n.color, '#33414a');
  const near = Math.hypot(player.x - n.x, player.y - n.y) < 190;
  if (near) {
    ctx.font = '600 14px Georgia, serif';
    const label = n.name + ': ' + n.line;
    const w = ctx.measureText(label).width + 20;
    ctx.fillStyle = 'rgba(255,248,230,0.95)';
    roundRect(ctx, n.x - w / 2, n.y - 74, w, 26, 9); ctx.fill();
    ctx.fillStyle = '#33414a'; ctx.textAlign = 'center';
    ctx.fillText(label, n.x, n.y - 56);
  } else {
    ctx.fillStyle = 'rgba(255,248,230,0.85)';
    ctx.font = '600 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(n.name, n.x, n.y - 34);
  }
}

function drawPerson(ctx, x, y, facing, phase, coat, hat) {
  const swing = Math.sin(phase) * 9;
  ctx.fillStyle = 'rgba(30,40,40,0.25)';
  ctx.beginPath(); ctx.ellipse(x + 3, y + 17, 16, 7, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#33414a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 6); ctx.lineTo(x + swing * 0.7, y + 20);
  ctx.moveTo(x, y + 6); ctx.lineTo(x - swing * 0.7, y + 20);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.ellipse(x, y, 13, 16, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = coat; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 2); ctx.lineTo(x - 15, y + 8 - swing * 0.5);
  ctx.moveTo(x + 10, y - 2); ctx.lineTo(x + 15, y + 8 + swing * 0.5);
  ctx.stroke();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(x, y - 17, 10, 0, 6.29); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.arc(x, y - 19, 11, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 13, y - 20, 26, 4);
  ctx.fillStyle = '#b0824f';
  ctx.fillRect(x + 8, y + 2, 12, 10);
  void facing;
}

function drawLandmarkLabels(ctx, seen) {
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    if (!seen(lm.x, lm.y, 200)) continue;
    const label = lm.icon + '  ' + lm.name;
    ctx.font = '700 19px Georgia, serif';
    const w = ctx.measureText(label).width + 28;
    const y = lm.y - 178;
    ctx.fillStyle = 'rgba(38,52,58,0.82)';
    roundRect(ctx, lm.x - w / 2, y - 24, w, 34, 17); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.8)'; ctx.lineWidth = 2;
    roundRect(ctx, lm.x - w / 2, y - 24, w, 34, 17); ctx.stroke();
    ctx.fillStyle = '#fff3cf';
    ctx.fillText(label, lm.x, y);
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawDaylightTint(ctx, view, daylight, time) {
  if (daylight < 0.98) {
    const night = 1 - daylight;
    ctx.fillStyle = 'rgba(24,32,72,' + (night * 0.42).toFixed(3) + ')';
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.fillStyle = 'rgba(255,150,80,' + (night * (1 - night) * 0.35).toFixed(3) + ')';
    ctx.fillRect(0, 0, view.w, view.h);
  }
  const grad = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.42, view.w / 2, view.h / 2, view.h * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(20,30,35,0.26)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  void time;
}

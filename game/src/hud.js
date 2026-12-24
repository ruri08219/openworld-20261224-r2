// hud.js — task card, minimap, big map, title screen and delivery summary.
// The map the player reads is drawn from the same world data as the ground.

import { WORLD, DISTRICTS, LANDMARKS, ROADS, shoreXAt } from './world.js';
import { taskCardText, TASKS } from './quests.js';
import { roundRect } from './render.js';

export const MINIMAP = { x: 1280 - 268, y: 18, w: 250, h: 182 };

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(30,42,48,' + (alpha || 0.86) + ')';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.75)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

export function drawHud(ctx, view, state) {
  drawTaskCard(ctx, state);
  drawMinimap(ctx, state);
  drawStatusBar(ctx, view, state);
  if (state.districtBanner > 0) drawDistrictBanner(ctx, view, state);
  if (state.toast > 0) drawToast(ctx, view, state);
  if (state.nearVehicle && !state.player.inVehicle) drawUsePrompt(ctx, view, state);
  if (state.target) drawEdgeArrow(ctx, view, state);
}

function drawTaskCard(ctx, state) {
  const card = taskCardText(state.quest);
  panel(ctx, 18, 18, 470, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb02e';
  ctx.font = '900 15px Georgia, serif';
  ctx.fillText('★  COURIER TASK', 38, 46);
  ctx.fillStyle = '#fff7e6';
  ctx.font = '700 21px Georgia, serif';
  wrapText(ctx, card.title, 38, 74, 432, 24, 1);
  ctx.fillStyle = '#cfe3d8';
  ctx.font = '600 15.5px Georgia, serif';
  wrapText(ctx, card.body, 38, 100, 432, 19, 1);
  for (let i = 0; i < TASKS.length; i++) {
    ctx.fillStyle = i < state.quest.taskIndex ? '#7ed491' : i === state.quest.taskIndex ? '#ffb02e' : 'rgba(255,255,255,0.28)';
    roundRect(ctx, 38 + i * 34, 108, 26, 7, 3); ctx.fill();
  }
  if (state.route && state.target) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 17px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(Math.round(state.routeMeters) + ' m →', 470, 46);
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

function mapPoint(rect, x, y) {
  return { x: rect.x + (x / WORLD.w) * rect.w, y: rect.y + (y / WORLD.h) * rect.h };
}

export function drawMapInto(ctx, rect, state, detailed) {
  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, detailed ? 18 : 12);
  ctx.clip();
  ctx.fillStyle = '#9ccb92';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  for (const d of DISTRICTS) {
    const p = mapPoint(rect, d.x, d.y);
    ctx.fillStyle = d.tint + '88';
    ctx.beginPath(); ctx.arc(p.x, p.y, (d.r / WORLD.w) * rect.w, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#4aa8c4';
  ctx.beginPath();
  ctx.moveTo(rect.x, rect.y);
  for (let wy = 0; wy <= WORLD.h; wy += 120) {
    const p = mapPoint(rect, shoreXAt(wy), wy);
    ctx.lineTo(p.x, p.y);
  }
  ctx.lineTo(rect.x, rect.y + rect.h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f2e3ba';
  ctx.lineWidth = detailed ? 7 : 3.4;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => {
      const p = mapPoint(rect, x, y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }
  if (state.route) {
    ctx.strokeStyle = '#e07b12';
    ctx.lineWidth = detailed ? 6 : 3.6;
    ctx.setLineDash(detailed ? [14, 10] : [7, 5]);
    ctx.lineDashOffset = -state.time * 40;
    ctx.beginPath();
    state.route.points.forEach((pt, i) => {
      const p = mapPoint(rect, pt.x, pt.y);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.textAlign = 'center';
  for (const lm of LANDMARKS) {
    const p = mapPoint(rect, lm.x, lm.y);
    ctx.fillStyle = '#33414a';
    ctx.beginPath(); ctx.arc(p.x, p.y, detailed ? 13 : 7.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.font = (detailed ? '700 15px' : '700 9px') + ' Georgia, serif';
    ctx.fillText(lm.icon, p.x, p.y + (detailed ? 5 : 3));
    if (detailed) {
      ctx.font = '700 16px Georgia, serif';
      const w = ctx.measureText(lm.name).width + 16;
      const above = lm.y < 700;
      const ly = above ? p.y - 42 : p.y + 16;
      ctx.fillStyle = 'rgba(255,248,230,0.92)';
      roundRect(ctx, p.x - w / 2, ly, w, 24, 8); ctx.fill();
      ctx.fillStyle = '#33414a';
      ctx.fillText(lm.name, p.x, ly + 17);
    }
  }
  if (detailed) {
    ctx.fillStyle = 'rgba(58,74,52,0.55)';
    ctx.font = '700 19px Georgia, serif';
    for (const d of DISTRICTS) {
      const p = mapPoint(rect, d.x, d.y - d.r * 0.55);
      ctx.fillText(d.name.toUpperCase(), p.x, p.y);
    }
  }
  ctx.fillStyle = '#c9973f';
  for (const c of state.compasses) {
    if (c.taken) continue;
    const p = mapPoint(rect, c.x, c.y);
    ctx.beginPath(); ctx.arc(p.x, p.y, detailed ? 5 : 2.6, 0, 6.29); ctx.fill();
  }
  if (state.target) {
    const p = mapPoint(rect, state.target.x, state.target.y);
    drawStar(ctx, p.x, p.y, detailed ? 19 : 12, '#ffb02e');
  }
  if (state.waypoint) {
    const p = mapPoint(rect, state.waypoint.x, state.waypoint.y);
    ctx.strokeStyle = '#1287a8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, detailed ? 12 : 7, 0, 6.29); ctx.stroke();
  }
  const pp = mapPoint(rect, state.player.x, state.player.y);
  const ang = state.player.inVehicle ? state.player.inVehicle.angle : state.player.facing;
  ctx.save(); ctx.translate(pp.x, pp.y); ctx.rotate(ang);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c9503f'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(detailed ? 17 : 11, 0); ctx.lineTo(detailed ? -11 : -7, detailed ? 9 : 6);
  ctx.lineTo(detailed ? -5 : -3, 0); ctx.lineTo(detailed ? -11 : -7, detailed ? -9 : -6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,215,106,0.9)';
  ctx.lineWidth = detailed ? 4 : 3;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, detailed ? 18 : 12); ctx.stroke();
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = '#8a4d08'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}

function drawMinimap(ctx, state) {
  panel(ctx, MINIMAP.x - 8, MINIMAP.y - 8, MINIMAP.w + 16, MINIMAP.h + 44);
  drawMapInto(ctx, MINIMAP, state, false);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '800 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP', MINIMAP.x + 2, MINIMAP.y + MINIMAP.h + 28);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cfe3d8';
  ctx.font = '600 13.5px Georgia, serif';
  ctx.fillText('M = big map · click = route', MINIMAP.x + MINIMAP.w - 2, MINIMAP.y + MINIMAP.h + 28);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb02e';
  ctx.font = '900 16px Georgia, serif';
  ctx.fillText('N ↑', MINIMAP.x + MINIMAP.w - 40, MINIMAP.y + 22);
}

function drawStatusBar(ctx, view, state) {
  panel(ctx, 18, view.h - 64, 560, 48);
  ctx.textAlign = 'left';
  ctx.font = '800 18px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('● ' + state.quest.coins + ' coins', 38, view.h - 33);
  ctx.fillStyle = '#9fd8e8';
  ctx.fillText('◎ ' + state.quest.compasses + '/12 compasses', 190, view.h - 33);
  ctx.fillStyle = '#cfe3d8';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('◷ ' + formatClock(state.clockHours), 430, view.h - 33);
  panel(ctx, view.w - 470, view.h - 64, 452, 48);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '600 15.5px Georgia, serif';
  const help = state.player.inVehicle
    ? 'W/S drive · A/D steer · Space brake · E get out · H honk'
    : 'WASD walk · Shift run · E ride vehicle · click sets route';
  ctx.fillText(help, view.w - 448, view.h - 33);
  if (state.player.inVehicle) {
    const kmh = Math.round(Math.abs(state.player.inVehicle.speed) * 0.16);
    ctx.fillStyle = '#ffb02e';
    ctx.font = '900 30px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(kmh + ' km/h', view.w - 36, view.h - 84);
    ctx.textAlign = 'left';
  }
}

export function formatClock(hours) {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

function drawDistrictBanner(ctx, view, state) {
  const a = Math.min(1, state.districtBanner);
  ctx.save(); ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillStyle = 'rgba(30,42,48,0.55)';
  const name = state.districtName || '';
  const w = ctx.measureText(name).width + 64;
  roundRect(ctx, view.w / 2 - w / 2, 132, w, 54, 16); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.fillText(name, view.w / 2, 170);
  ctx.restore();
}

function drawToast(ctx, view, state) {
  const a = Math.min(1, state.toast);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = '800 22px Georgia, serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(state.toastText).width + 56;
  panel(ctx, view.w / 2 - w / 2, view.h - 150, w, 52, 0.92);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(state.toastText, view.w / 2, view.h - 116);
  ctx.restore();
}

function drawUsePrompt(ctx, view, state) {
  ctx.font = '800 20px Georgia, serif';
  ctx.textAlign = 'center';
  const text = 'Press E to ride the ' + state.nearVehicle.name;
  const w = ctx.measureText(text).width + 48;
  panel(ctx, view.w / 2 - w / 2, view.h - 212, w, 48, 0.92);
  ctx.fillStyle = '#fff3cf';
  ctx.fillText(text, view.w / 2, view.h - 181);
}

function drawEdgeArrow(ctx, view, state) {
  const dx = state.target.x - state.cam.x;
  const dy = state.target.y - state.cam.y;
  const sx = view.w / 2 + dx * state.zoom;
  const sy = view.h / 2 + dy * state.zoom;
  if (sx > 60 && sx < view.w - 60 && sy > 60 && sy < view.h - 60) return;
  const ang = Math.atan2(sy - view.h / 2, sx - view.w / 2);
  let ex = view.w / 2 + Math.cos(ang) * (view.w / 2 - 86);
  let ey = view.h / 2 + Math.sin(ang) * (view.h / 2 - 86);
  if (ex > view.w - 300 && ey < 300) ey = 312;
  if (ex < 520 && ey < 170) ey = 182;
  ex = Math.max(124, Math.min(view.w - 124, ex));
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(ang);
  ctx.fillStyle = '#ffb02e';
  ctx.strokeStyle = '#8a4d08'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-14, 16); ctx.lineTo(-6, 0); ctx.lineTo(-14, -16);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#fff3cf';
  ctx.font = '800 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(Math.round(state.routeMeters) + ' m', ex, ey + 38);
}

export function drawBigMap(ctx, view, state) {
  ctx.fillStyle = 'rgba(18,28,34,0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  const rect = { x: 90, y: 64, w: view.w - 180, h: view.h - 168 };
  panel(ctx, rect.x - 18, rect.y - 46, rect.w + 36, rect.h + 92, 0.94);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '900 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Map of Saffron Coast', rect.x, rect.y - 12);
  ctx.font = '600 16px Georgia, serif';
  ctx.fillStyle = '#cfe3d8';
  ctx.textAlign = 'right';
  ctx.fillText('orange dashed = your route · ★ = task · click map to set a waypoint · M to close', rect.x + rect.w, rect.y - 12);
  drawMapInto(ctx, rect, state, true);
  const card = taskCardText(state.quest);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb02e';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText(card.title, rect.x, rect.y + rect.h + 34);
  return rect;
}

export function drawTitle(ctx, view, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(24,42,54,0.30)');
  grad.addColorStop(0.62, 'rgba(24,42,54,0.08)');
  grad.addColorStop(1, 'rgba(24,42,54,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(30,42,48,0.72)';
  roundRect(ctx, view.w / 2 - 430, 64, 860, 196, 24); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.85)'; ctx.lineWidth = 3;
  roundRect(ctx, view.w / 2 - 430, 64, 860, 196, 24); ctx.stroke();
  ctx.fillStyle = '#ffb02e';
  ctx.font = '900 74px Georgia, serif';
  ctx.fillText('SAFFRON COAST', view.w / 2, 146);
  ctx.fillStyle = '#fff3cf';
  ctx.font = 'italic 600 24px Georgia, serif';
  ctx.fillText('an open world courier game — seven landmarks, one little coast', view.w / 2, 188);
  ctx.font = '600 18px Georgia, serif';
  ctx.fillStyle = '#cfe3d8';
  ctx.fillText('Walk or ride from the lighthouse to the sunflower farm. Follow the orange route,', view.w / 2, 222);
  ctx.fillText('deliver six parcels, and find the twelve brass compasses.', view.w / 2, 246);
  const pulse = 1 + Math.sin(state.time * 3) * 0.03;
  ctx.save();
  ctx.translate(view.w / 2, view.h - 118); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffb02e';
  roundRect(ctx, -170, -34, 340, 68, 34); ctx.fill();
  ctx.fillStyle = '#4a2c05';
  ctx.font = '900 29px Georgia, serif';
  ctx.fillText('▶  START DELIVERING', 0, 10);
  ctx.restore();
  ctx.fillStyle = '#fff3cf';
  ctx.font = '600 17px Georgia, serif';
  ctx.fillText('WASD / arrows move · E ride a vehicle · M big map · mouse click sets a route · wheel zooms', view.w / 2, view.h - 42);
}

export function drawSummary(ctx, view, state) {
  ctx.fillStyle = 'rgba(18,28,34,0.66)';
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 360, 120, 720, 440, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb02e';
  ctx.font = '900 46px Georgia, serif';
  ctx.fillText('★ Festival delivered! ★', view.w / 2, 196);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '600 22px Georgia, serif';
  ctx.fillText('All six parcels crossed Saffron Coast, on foot and by wheel.', view.w / 2, 240);
  ctx.font = '800 27px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(state.quest.coins + ' coins earned', view.w / 2, 306);
  ctx.fillStyle = '#9fd8e8';
  ctx.fillText(state.quest.compasses + ' of 12 brass compasses found', view.w / 2, 348);
  ctx.fillStyle = '#cfe3d8';
  ctx.fillText(state.quest.discovered.size + ' of 7 landmarks discovered', view.w / 2, 390);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '600 19px Georgia, serif';
  ctx.fillText('Press Enter to keep roaming the coast — the world stays open.', view.w / 2, 462);
  ctx.fillText('Find every compass and watch the lighthouse beam at dusk.', view.w / 2, 492);
}

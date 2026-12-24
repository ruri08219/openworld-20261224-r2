// main.js — Saffron Coast game loop: state, camera, day cycle, shot staging.
// An original open world: cross it on foot, by scooter, car or farm pickup,
// following the orange route between seven landmarks.

import { buildBuildings, buildTrees, districtAt, LANDMARKS } from './world.js';
import { planRoute, routeDistance } from './route.js';
import { newQuestState, currentTarget, checkQuestProgress, COMPASSES } from './quests.js';
import {
  newPlayer, newVehicles, newTraffic, newPedestrians,
  updatePlayerOnFoot, updateDrivenVehicle, updateTraffic, updatePedestrians,
} from './entities.js';
import { attachInput, moveAxis, keys, takeClick, takeWheel, mouse } from './input.js';
import { drawWorld } from './render.js';
import { drawHud, drawBigMap, drawTitle, drawSummary, MINIMAP } from './hud.js';
import { ensureAudio, playPickup, playCoin, playDiscover, playQuestDone, playHonk, playDoor, setEngine } from './audio.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const view = { w: canvas.width, h: canvas.height, cam: { x: 1620, y: 1250 }, zoom: 0.92 };

const buildings = buildBuildings();
const state = {
  time: 0,
  clockHours: 9.4,
  daylight: 1,
  player: newPlayer(1560, 1330),
  vehicles: newVehicles(),
  traffic: newTraffic(),
  npcs: newPedestrians(),
  buildings,
  trees: buildTrees(buildings),
  quest: newQuestState(),
  compasses: COMPASSES,
  route: null,
  routeMeters: 0,
  target: null,
  waypoint: null,
  nearVehicle: null,
  districtName: '',
  districtBanner: 0,
  toast: 0,
  toastText: '',
  mode: 'title',
  cam: view.cam,
  zoom: view.zoom,
  routeTimer: 0,
};
state.target = currentTarget(state.quest);
refreshRoute(true);

function toast(text) {
  state.toastText = text;
  state.toast = 3.2;
}

function refreshRoute(force) {
  const dest = state.waypoint || state.target;
  if (!dest) { state.route = null; state.routeMeters = 0; return; }
  if (!force && state.routeTimer > 0) return;
  state.routeTimer = 0.7;
  state.route = planRoute(state.player.x, state.player.y, dest.x, dest.y);
  state.routeMeters = routeDistance(state.route, state.player.x, state.player.y) * 0.35;
}

function startGame() {
  if (state.mode === 'title') {
    state.mode = 'play';
    toast('Follow the orange route to Gull Harbor — or ride the mint scooter (E)');
  }
}

function toggleVehicle() {
  const p = state.player;
  if (p.inVehicle) {
    const v = p.inVehicle;
    p.x = v.x + Math.cos(v.angle + Math.PI / 2) * 46;
    p.y = v.y + Math.sin(v.angle + Math.PI / 2) * 46;
    p.inVehicle = null;
    v.speed = 0;
    playDoor();
    setEngine(false, 0);
    toast('On foot again — WASD to walk, Shift to run');
  } else if (state.nearVehicle) {
    p.inVehicle = state.nearVehicle;
    playDoor();
    toast('Riding the ' + p.inVehicle.name + ' — W to drive, E to get out');
  }
}

attachInput(canvas, (key) => {
  ensureAudio();
  if (key === 'enter' || key === ' ') {
    if (state.mode === 'title') startGame();
    else if (state.mode === 'summary') state.mode = 'play';
  }
  if (key === 'e' && state.mode === 'play') toggleVehicle();
  if (key === 'm' && (state.mode === 'play' || state.mode === 'map')) {
    state.mode = state.mode === 'map' ? 'play' : 'map';
  }
  if (key === 'escape' && state.mode === 'map') state.mode = 'play';
  if (key === 'h' && state.player.inVehicle) playHonk();
  if (key === 'c') { state.waypoint = null; refreshRoute(true); }
});

function screenToWorld(sx, sy) {
  return {
    x: view.cam.x + (sx - view.w / 2) / view.zoom,
    y: view.cam.y + (sy - view.h / 2) / view.zoom,
  };
}

function handleClick(click) {
  ensureAudio();
  if (state.mode === 'title') { startGame(); return; }
  if (state.mode === 'summary') { state.mode = 'play'; return; }
  if (state.mode === 'map') {
    const rect = { x: 90, y: 64, w: view.w - 180, h: view.h - 168 };
    if (click.x >= rect.x && click.x <= rect.x + rect.w && click.y >= rect.y && click.y <= rect.y + rect.h) {
      state.waypoint = {
        x: ((click.x - rect.x) / rect.w) * 3600,
        y: ((click.y - rect.y) / rect.h) * 2600,
      };
      refreshRoute(true);
      toast('Waypoint set — orange route replanned (C clears it)');
      state.mode = 'play';
    }
    return;
  }
  if (click.x >= MINIMAP.x && click.x <= MINIMAP.x + MINIMAP.w &&
      click.y >= MINIMAP.y && click.y <= MINIMAP.y + MINIMAP.h) {
    state.waypoint = {
      x: ((click.x - MINIMAP.x) / MINIMAP.w) * 3600,
      y: ((click.y - MINIMAP.y) / MINIMAP.h) * 2600,
    };
    refreshRoute(true);
    toast('Waypoint set — follow the orange route (C clears it)');
    return;
  }
  const w = screenToWorld(click.x, click.y);
  state.waypoint = { x: Math.max(420, Math.min(3540, w.x)), y: Math.max(80, Math.min(2520, w.y)) };
  refreshRoute(true);
  toast('Waypoint set — follow the orange route (C clears it)');
}

function update(dt) {
  state.time += dt;
  if (state.frozenShot) {
    updateTraffic(state.traffic, dt * 0.25, state.player);
    return;
  }
  state.routeTimer -= dt;
  state.clockHours = (state.clockHours + dt * (24 / 360)) % 24;
  const sun = Math.sin(((state.clockHours - 6) / 12) * Math.PI);
  state.daylight = Math.max(0.08, Math.min(1, 0.18 + sun * 0.95));

  const click = takeClick();
  if (click) handleClick(click);
  const wheel = takeWheel();
  if (wheel) view.zoom = Math.max(0.52, Math.min(1.45, view.zoom * (wheel > 0 ? 0.9 : 1.11)));
  state.zoom = view.zoom;

  updateTraffic(state.traffic, dt, state.player);
  updatePedestrians(state.npcs, dt);
  if (state.districtBanner > 0) state.districtBanner -= dt * 0.45;
  if (state.toast > 0) state.toast -= dt;

  if (state.mode === 'title') {
    view.cam.x = 1620 + Math.sin(state.time * 0.07) * 260;
    view.cam.y = 1220 + Math.cos(state.time * 0.05) * 130;
    view.zoom = 0.78;
    state.zoom = view.zoom;
    return;
  }
  if (state.mode !== 'play') return;

  const axis = moveAxis();
  const p = state.player;
  if (p.inVehicle) {
    const ratio = updateDrivenVehicle(p.inVehicle, axis, keys.has(' '), dt, buildings);
    p.x = p.inVehicle.x;
    p.y = p.inVehicle.y;
    p.facing = p.inVehicle.angle;
    setEngine(true, ratio);
  } else {
    updatePlayerOnFoot(p, axis, keys.has('shift'), dt, buildings);
    setEngine(false, 0);
  }

  state.nearVehicle = null;
  let bestD = 92;
  for (const v of state.vehicles) {
    const d = Math.hypot(p.x - v.x, p.y - v.y);
    if (d < bestD) { bestD = d; state.nearVehicle = v; }
  }

  const event = checkQuestProgress(state.quest, p.x, p.y, state.time);
  if (event === 'picked-up') {
    p.carrying = true;
    state.waypoint = null;
    playPickup();
    toast('Parcel picked up — deliver it along the orange route!');
    state.target = currentTarget(state.quest);
    refreshRoute(true);
  } else if (event && event.startsWith('delivered')) {
    p.carrying = false;
    playQuestDone();
    toast('Delivered! +' + event.split(':')[1] + ' coins');
    state.target = currentTarget(state.quest);
    refreshRoute(true);
    if (state.quest.phase === 'done') state.mode = 'summary';
  }
  if (state.waypoint && Math.hypot(p.x - state.waypoint.x, p.y - state.waypoint.y) < 60) {
    state.waypoint = null;
    refreshRoute(true);
    toast('Waypoint reached — route back to your task');
  }

  for (const c of state.compasses) {
    if (!c.taken && Math.hypot(p.x - c.x, p.y - c.y) < 52) {
      c.taken = true;
      state.quest.compasses += 1;
      state.quest.coins += 15;
      playCoin();
      toast('Brass compass ' + state.quest.compasses + ' of 12 found · +15 coins');
    }
  }

  for (const lm of LANDMARKS) {
    if (!state.quest.discovered.has(lm.id) && Math.hypot(p.x - lm.x, p.y - lm.y) < 240) {
      state.quest.discovered.add(lm.id);
      state.quest.coins += 10;
      playDiscover();
      toast('Discovered ' + lm.name + ' · +10 coins');
    }
  }
  const district = districtAt(p.x, p.y);
  if (district && district.name !== state.districtName) {
    state.districtName = district.name;
    state.districtBanner = 1;
  }

  refreshRoute(false);
  if (state.route) {
    state.routeMeters = routeDistance(state.route, p.x, p.y) * 0.35;
  }

  const lookX = (mouse.x - view.w / 2) * 0.14 / view.zoom;
  const lookY = (mouse.y - view.h / 2) * 0.14 / view.zoom;
  view.cam.x += (p.x + lookX - view.cam.x) * Math.min(1, dt * 4.2);
  view.cam.y += (p.y + lookY - view.cam.y) * Math.min(1, dt * 4.2);
  state.cam = view.cam;
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  update(dt);
  drawWorld(ctx, view, state);
  if (state.mode === 'title') drawTitle(ctx, view, state);
  else if (state.mode === 'map') { drawHud(ctx, view, state); drawBigMap(ctx, view, state); }
  else if (state.mode === 'summary') { drawHud(ctx, view, state); drawSummary(ctx, view, state); }
  else drawHud(ctx, view, state);
  requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=cover|map|market|dusk poses a real moment of the
// game (same code, same HUD) so the maker can photograph it deterministically.
function stageShot(name) {
  state.mode = 'play';
  state.toast = 0;
  if (name === 'cover') {
    state.clockHours = 10.2;
    state.quest.taskIndex = 1;
    state.quest.phase = 'deliver';
    state.quest.coins = 95;
    state.quest.compasses = 3;
    state.player.x = 2412; state.player.y = 1096;
    state.player.facing = -0.5;
    state.player.carrying = true;
    state.vehicles[0].x = 2236; state.vehicles[0].y = 1118; state.vehicles[0].angle = -0.3;
    view.cam.x = 2320; view.cam.y = 1000; view.zoom = 0.86;
    state.districtName = 'Lantern Market';
    state.districtBanner = 1;
  } else if (name === 'map') {
    state.clockHours = 11;
    state.quest.taskIndex = 3;
    state.quest.phase = 'deliver';
    state.quest.coins = 240;
    state.quest.compasses = 6;
    state.player.x = 2050; state.player.y = 1140;
    state.player.carrying = true;
    view.cam.x = 2050; view.cam.y = 1140; view.zoom = 0.9;
    state.mode = 'map';
  } else if (name === 'market') {
    state.clockHours = 16.8;
    state.quest.taskIndex = 2;
    state.quest.phase = 'pickup';
    state.quest.coins = 170;
    state.quest.compasses = 5;
    state.player.x = 1488; state.player.y = 1246;
    state.player.facing = -1.2;
    state.vehicles[0].x = 1712; state.vehicles[0].y = 1346; state.vehicles[0].angle = 0.5;
    view.cam.x = 1620; view.cam.y = 1180; view.zoom = 0.96;
    state.districtName = 'Old Town';
    state.districtBanner = 1;
  } else if (name === 'dusk') {
    state.clockHours = 19.1;
    state.quest.taskIndex = 4;
    state.quest.phase = 'deliver';
    state.quest.coins = 330;
    state.quest.compasses = 9;
    const car = state.vehicles[1];
    car.x = 1020; car.y = 2068; car.angle = 0.04; car.speed = 380;
    state.player.inVehicle = car;
    state.player.x = car.x; state.player.y = car.y;
    state.player.carrying = true;
    view.cam.x = 1020; view.cam.y = 1960; view.zoom = 0.88;
    state.districtName = 'Gull Harbor';
    state.districtBanner = 1;
  }
  state.target = currentTarget(state.quest);
  state.nearVehicle = null;
  const sun = Math.sin(((state.clockHours - 6) / 12) * Math.PI);
  state.daylight = Math.max(0.08, Math.min(1, 0.18 + sun * 0.95));
  state.cam = view.cam;
  state.zoom = view.zoom;
  refreshRoute(true);
  state.routeMeters = state.route ? routeDistance(state.route, state.player.x, state.player.y) * 0.35 : 0;
  state.frozenShot = name;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);

window.saffronCoast = { state, view, stageShot };

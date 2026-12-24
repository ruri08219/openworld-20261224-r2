# RESUME — best-open-world-game-20261224-0000 (Saffron Coast)

- Verified 24 Dec 2026 ~07:06 WIB: acceptingSubmissions true, opensAt
  2026-12-24T00:00:00Z, deadline 2026-12-27T00:00:00Z, entryFeeUsd null,
  entryFeesUsd 0.00, potUsd 175.00. Free, open. Blind rounds; next round
  2026-12-24T18:00:00Z.
- Game: Saffron Coast, canvas 2D top-down open world (3600x2600), 7 districts,
  7 labeled landmarks, road network + Dijkstra orange route, minimap + big
  map (M), 6 delivery tasks with speed bonus, 12 brass compasses, landmark
  discovery, 3 drivable vehicles (scooter/car/pickup, E), 9 traffic cars,
  14 pedestrians with speech, day-night cycle + lamps + lighthouse beam,
  title/HUD/summary screens, WebAudio synth. WASD/arrows, Shift, E, H,
  mouse click waypoint, wheel zoom. No network, no libraries.
- Files: game/index.html + game/src/{world,route,quests,entities,input,
  audio,render,hud,main}.js + style.css; main.ts hands in via
  vendor/makefun-game.ts (kit copy unchanged); serve.ts; shots.json;
  test-logic.mjs.
- Screenshots (real renders, ?shot=cover|map|market|dusk): screenshots/
  1-cover.jpg, 2-map.jpg, 3-oldtown.jpg, 4-dusk-harbor.jpg, all 1280x720,
  each under 175 KB.
- Tests: node test-logic.mjs ALL PASS (routes for 6 tasks, quest chain
  6 deliveries/532 coins, walking, building collision, 3 vehicles drive,
  traffic, world counts). Clean-dir: main.ts twice, identical dossier
  sha256 2f6850d27ec0e9a5925ea65314c97a69e7cee5c3905edb1c337ae42d3f46e66a,
  dossier 759721 B (< 1.5 MiB gate). No http/fetch references in game/.
- Bug found+fixed during build: drawWorld read view.time (undefined) so
  tree canopy/beacon animation got NaN and vanished; now state.time.
- Note: first build dir openworld-20261224 hit an execution-risk flag on
  git init and was abandoned untouched; this r2 dir is the live repo.
- NOT submitted (split-turn). Next: parent bundles transcripts and submits
  before deadline 27 Dec 07:00 WIB; ideally before round cutoff
  24 Dec 18:00Z / 25 Dec 01:00 WIB. Repo must stay public, LICENSE MIT.

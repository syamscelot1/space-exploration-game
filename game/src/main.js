// STARFALL FRONTIER — main.js
// One job: wire everything together and run the game loop. Boot, menus,
// the per-frame update order (input -> ship -> scan -> mine -> hazards ->
// missions -> world -> HUD), docking, pause, save/load, storms, and the
// deterministic screenshot mode (?shot=cover|scan|mine|map).

import { createWorld, bodyPosition } from './world.js';
import { Ship } from './ship.js';
import { Scanner } from './scan.js';
import { Miner } from './mining.js';
import { Hazards } from './hazards.js';
import { Dock } from './upgrades.js';
import { StarMap } from './starmap.js';
import { HUD } from './hud.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { BODIES, STATIONS, WRECK, ANOMALY } from './config.js';
import {
  createFreshState, loadGame, saveGame, clearSave, applyUpgradeCaps,
} from './state.js';
import { checkMission, markStormSeen } from './missions.js';
import { stageShot } from './shots.js';

const THREE = window.THREE;
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot'); // cover | scan | mine | map
const shotMode = !!shotName;

let state = createFreshState();
let saved = loadGame();
if (saved) state = saved;
applyUpgradeCaps(state);

const world = createWorld();
const ship = new Ship(world);
const scanner = new Scanner(world);
const miner = new Miner(world);
const hazards = new Hazards(world);
const starmap = new StarMap();
const audio = new AudioEngine();
audio.setMuted(state.muted);
const input = new Input(world.renderer.domElement);

let time = 0;
let frames = 0;
let autosaveTimer = 0;
let lastDamageAt = -99;
let reserveWarned = false;
let shotReady = false;

const hooks = {
  state,
  audio,
  toast: (text, kind) => hud.toast(text, kind),
  onDiscovery: () => {
    saveGame(state);
    checkMission(state, missionHooks);
    updateNearest();
  },
  onMissionComplete: (m) => {
    saveGame(state);
    if (m.id === 'm7') setTimeout(() => showEnd(true), 1200);
  },
  onPirateDown: () => {
    checkMission(state, missionHooks);
  },
  onStormWarn: () => {
    hud.toast('⚠ SOLAR STORM INCOMING — 12 s · dock or brace', '');
    audio.alarm();
  },
  onStormStart: () => {
    markStormSeen(state);
    hud.toast('☀ SOLAR STORM — hull draining!', '');
    audio.alarm();
  },
  onStormEnd: () => {
    hud.toast('☀ Storm passed. The Reach is calm again.', 'good');
  },
  onUndock: () => {
    checkMission(state, missionHooks);
    saveGame(state);
  },
  onBuy: () => saveGame(state),
};
const missionHooks = hooks;

const dock = new Dock(hooks);
const hud = new HUD({
  state,
  onStart: () => startGame(false),
  onContinue: () => startGame(true),
  onResume: () => resumeGame(),
  onRestart: () => restartGame(),
  onHelp: () => openHelp(),
  onHelpClose: () => closeHelp(),
  onAgain: () => restartGame(),
  onMute: () => toggleMute(),
});

function startGame(continued) {
  audio.ensure();
  if (!continued) {
    state = createFreshState();
    hooks.state = state;
    dock.hooks.state = state;
    hazards.reset();
    clearSave();
    state.screen = 'playing';
    hud.toast('◈ MISSION 1 — FIRST LIGHT: scan the ocean world Thale.', 'good');
    audio.discovery();
  } else {
    state.screen = 'playing';
    hud.toast(`Welcome back, Captain. Sol ${state.sol} — the Reach kept your seat warm.`, 'good');
  }
  hud.show('playing');
  saveGame(state);
}

function resumeGame() {
  state.screen = state.prevScreen === 'help' ? 'playing' : state.prevScreen;
  hud.show('playing');
}

function restartGame() {
  state = createFreshState();
  hooks.state = state;
  dock.hooks.state = state;
  hazards.reset();
  clearSave();
  hud.show('playing');
  state.screen = 'playing';
  hud.toast('◈ New expedition. Thale awaits.', 'good');
}

function openHelp() {
  state.helpReturn = state.screen === 'paused' ? 'paused' : 'playing';
  hud.show('help');
}

function closeHelp() {
  if (state.screen === 'title') hud.show('title');
  else if (state.helpReturn === 'paused') hud.show('paused');
  else hud.show('playing');
}

function toggleMute() {
  state.muted = !state.muted;
  audio.setMuted(state.muted);
  document.getElementById('btn-mute').textContent = state.muted ? '🔇' : '🔊';
  saveGame(state);
}

function showEnd(win) {
  if (state.screen === 'over' || state.screen === 'win') return;
  state.screen = win ? 'win' : 'over';
  audio.setThrust(0);
  const mins = Math.floor(state.playSeconds / 60);
  const stats = `
    Discoveries <b>${state.discoveries}</b> · Missions <b>${state.missionsDone}/7</b><br>
    Distance flown <b>${Math.round(state.distanceFlown).toLocaleString()} u</b> · Ore mined <b>${state.minedTotal}</b><br>
    Pirates destroyed <b>${state.piratesDown}</b> · Time <b>${mins} min</b> · Sol <b>${state.sol}</b><br>
    Final cargo — He-3 <b>${state.res.he3}</b> · Ti <b>${state.res.ti}</b> · Artefacts <b>${state.res.art}</b> · Credits <b>${state.res.cr}</b>`;
  if (win) {
    hud.setEnd(true, '✦ EXPEDITION COMPLETE', 'The Whisper is answered. The monolith on Nyx falls silent — and the Reach is yours.', stats);
    audio.missionComplete();
  } else {
    hud.setEnd(false, '☠ SHIP LOST', 'The Wayfarer\'s hull gave out among the stars. The Reach keeps its secrets — for now.', stats);
    audio.explosion();
  }
  hud.show(state.screen);
  clearSave();
}

// ---- context prompt: what is E for right now? ----

function nearestStation(state) {
  let best = null;
  let bestD = Infinity;
  for (const def of STATIONS) {
    const p = bodyPosition(def, time);
    const d = Math.hypot(state.pos.x - p.x, state.pos.z - p.z) - 60;
    if (d < bestD) {
      bestD = d;
      best = { def, dist: d };
    }
  }
  return best;
}

function updateNearest() {
  if (state.screen !== 'playing') {
    hud.setPrompt('');
    return;
  }
  const station = nearestStation(state);
  if (station && station.dist < 110) {
    hud.setPrompt(`[E] DOCK AT ${station.def.name.toUpperCase()}`);
    return;
  }
  const scan = scanner.nearestScannable(state, time);
  if (scan) {
    hud.setPrompt(`[E] HOLD TO SCAN ${scan.def.name.toUpperCase()}`);
    return;
  }
  const mine = miner.nearestRock(state);
  if (mine) {
    hud.setPrompt('[E] HOLD TO MINE ASTEROID');
    return;
  }
  const any = scanner.nearestAny(state, time);
  if (any) {
    hud.setPrompt(`${any.def.name.toUpperCase()} — already charted`);
    return;
  }
  hud.setPrompt('');
}

function nearestName() {
  let best = null;
  let bestD = Infinity;
  const consider = (name, x, z) => {
    const d = Math.hypot(state.pos.x - x, state.pos.z - z);
    if (d < bestD) {
      bestD = d;
      best = name;
    }
  };
  for (const def of BODIES) {
    const p = bodyPosition(def, time);
    consider(def.name, p.x, p.z);
  }
  for (const def of STATIONS) {
    const p = bodyPosition(def, time);
    consider(def.name, p.x, p.z);
  }
  consider(WRECK.name, WRECK.x, WRECK.z);
  consider(ANOMALY.name, ANOMALY.x, ANOMALY.z);
  return best ? `${best} ${Math.round(bestD)}u` : '—';
}

// ---- the game loop ----

let lastT = performance.now();

function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = Math.min(0.05, Math.max(0.0001, (now - lastT) / 1000));
  lastT = now;
  const dt = rawDt;
  time += dt;
  frames += 1;

  // --- global keys (work on every screen) ---
  if (input.wasPressed('KeyM')) {
    if (state.screen === 'playing') {
      const open = starmap.toggle(undefined, state, time, world);
      audio.click();
    } else if (starmap.isOpen()) {
      starmap.toggle(false);
    }
  }
  if (input.wasPressed('Escape') || input.wasPressed('KeyP')) {
    if (state.screen === 'playing') {
      state.prevScreen = 'playing';
      state.screen = 'paused';
      hud.show('paused');
      audio.setThrust(0);
    } else if (state.screen === 'paused') {
      resumeGame();
    } else if (state.screen === 'docked') {
      dock.close();
    } else if (starmap.isOpen()) {
      starmap.toggle(false);
    }
  }
  if (input.wasPressed('KeyH')) {
    if (state.screen === 'playing' || state.screen === 'paused') openHelp();
    else if (!document.getElementById('help-overlay').classList.contains('hidden')) closeHelp();
  }

  // In screenshot mode the staged scene is frozen: no physics, no scan
  // progress, no storm drain — the frame the maker staged is the frame shot.
  const playing = state.screen === 'playing' && !shotMode;

  if (playing) {
    state.playSeconds += dt;
    state.clockMin += dt * 3; // 1 game hour per 20 real seconds
    if (state.clockMin >= 24 * 60) {
      state.clockMin -= 24 * 60;
      state.sol += 1;
    }

    // --- ship ---
    const { thrust, speed } = ship.step(state, input, dt);
    ship.lastThrust = thrust;
    audio.setThrust(thrust);

    // emergency reserve: never soft-lock on empty fuel
    if (state.fuel <= 0 && state.fuel < 8) {
      state.fuel = Math.min(8, state.fuel + 0.4 * dt);
      if (!reserveWarned) {
        reserveWarned = true;
        hud.toast('⚠ FUEL EMPTY — emergency reserve trickling. Limp to the nearest station!', '');
      }
    } else if (state.fuel > 8) {
      reserveWarned = false;
    }

    // shields slowly recharge when not recently hit
    if (time - lastDamageAt > 6 && state.shield < state.shieldMax) {
      state.shield = Math.min(state.shieldMax, state.shield + 1.5 * dt);
    }

    // --- dock on E press ---
    const station = nearestStation(state);
    if (input.wasPressed('KeyE') && station && station.dist < 110) {
      state.dockedAt = station.def.id;
      dock.open(station.def.name);
      input.consume();
    }

    // --- scan / mine (hold E) ---
    if (state.screen === 'playing') {
      scanner.step(state, input, time, dt, hooks);
      miner.step(state, input, dt, hooks);
      if (state.missionIndex === 2) checkMission(state, missionHooks);
    }

    // --- laser on click ---
    if (input.mousePressed) hazards.tryFireLaser(state, ship, hooks);

    // --- hazards ---
    hazards.stepPirates(state, dt, hooks);
    hazards.stepAsteroids(state, dt, hooks);
    hazards.stepStorm(state, dt, hooks);
    if (state.hull <= 0) showEnd(false);

    // --- autosave ---
    autosaveTimer += dt;
    if (autosaveTimer > 15) {
      autosaveTimer = 0;
      saveGame(state);
    }
  }

  // --- context prompt (clears itself off the playing screen) ---
  updateNearest();

  // --- world + ship visuals always run (menus show the living system) ---
  world.update(dt, time, state.pos);
  ship.render(state, dt, time);
  if (state.screen === 'title') {
    // slow cinematic orbit around the star behind the title screen
    const a = time * 0.03;
    world.camera.position.set(Math.cos(a) * 2600, 420, Math.sin(a) * 2600);
    world.camera.lookAt(0, 0, 0);
  }
  world.renderer.render(world.scene, world.camera);

  // --- HUD + maps ---
  const speed = Math.hypot(state.vel.x, state.vel.z);
  hud.update(state, speed, nearestName());
  if (!starmap.isOpen()) starmap.renderMini(state, time, world);
  else starmap.renderFull(state, time, world);

  if (shotMode && !shotReady && frames > 40) {
    shotReady = true;
    window.__shotReady = true;
  }

  input.consume();
}

// ---- boot ----

function boot() {
  document.getElementById('btn-mute').textContent = state.muted ? '🔇' : '🔊';
  window.addEventListener('resize', () => {
    world.camera.aspect = window.innerWidth / window.innerHeight;
    world.camera.updateProjectionMatrix();
    world.renderer.setSize(window.innerWidth, window.innerHeight);
  });

  if (shotMode) {
    // deterministic staging: fresh staged state, no save, no title screen
    state = createFreshState();
    hooks.state = state;
    dock.hooks.state = state;
    applyUpgradeCaps(state);
    audio.ensure = () => {};
    stageShot(shotName, {
      state, world, ship, scanner, miner, hazards, starmap, hud, time: 120,
    });
    time = 120;
    window.__shotReady = false;
    window.__game = { get state() { return state; }, get time() { return time; }, world, ship, bodyPosition };
    requestAnimationFrame(frame);
    return;
  }

  if (saved) {
    hud.setContinueVisible(true, state.sol);
    state.screen = 'title';
  }
  hud.show('title');
  window.__game = { get state() { return state; }, get time() { return time; }, world, ship, bodyPosition };
  requestAnimationFrame(frame);
}

boot();

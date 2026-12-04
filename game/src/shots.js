// STARFALL FRONTIER — shots.js
// One job: stage the game for its four screenshots. Each shot sets the ship,
// the HUD state and the log to a fixed, readable scene, then the page signals
// window.__shotReady. Nothing here edits images — these are real renders of
// the running game.

import { BODIES, STATIONS } from './config.js';
import { bodyPosition } from './world.js';

function headingToward(from, to) {
  const fx = to.x - from.x;
  const fz = to.z - from.z;
  const len = Math.hypot(fx, fz) || 1;
  return Math.atan2(-(fx / len), -(fz / len));
}

function logEntry(title, text, reward, kind) {
  return { title, text, reward: reward || '', kind: kind || 'scan', sol: 1 };
}

function prefillLog(state, entries) {
  state.log = entries;
  state.discoveries = entries.filter((e) => e.kind !== 'mission').length;
}

function placeShipNear(state, target, dist, time) {
  const p = bodyPosition(target, time);
  const a = Math.atan2(-p.z, -p.x) + 0.6; // approach from the star side
  state.pos.x = p.x + Math.cos(a) * (target.radius + dist);
  state.pos.z = p.z + Math.sin(a) * (target.radius + dist);
  state.heading = headingToward(state.pos, p);
  state.vel.x = 0;
  state.vel.z = 0;
  return p;
}

export function stageShot(name, ctx) {
  const { state, world, ship, scanner, miner, hazards, starmap, hud } = ctx;
  const time = ctx.time;
  state.screen = 'playing';
  hud.show('playing');

  if (name === 'cover') {
    // The money shot: the Wayfarer closing on Thale, full HUD, a fat log.
    const thale = BODIES.find((b) => b.id === 'thale');
    placeShipNear(state, thale, 260, time);
    state.fuel = 82;
    state.hull = 88;
    state.shield = 42;
    state.res = { he3: 128, ti: 96, art: 3, cr: 1240 };
    state.upgrades = { engine: 1, tank: 1, scanner: 1, shield: 1 };
    state.scanned = new Set(['thale', 'pell', 'halcyon', 'whisper']);
    state.missionIndex = 2;
    state.missionTi = 23;
    state.piratesDown = 0;
    prefillLog(state, [
      logEntry('DISCOVERED — THE WHISPER', 'The Whisper decoded: coordinates. Nyx. A landing grid. An invitation — or a warning.', '+20 He-3 · +8 Ti · +1 Artefact · +160 CR', 'artifact'),
      logEntry('MISSION COMPLETE — THE WHISPER', 'Next: ORE RUN — Mine 40 Titanium in the belt, then dock at Halcyon Gate to deliver it.', 'Reward: +12 He-3 · +12 Ti · +150 CR', 'mission'),
      logEntry('DISCOVERED — PELL', 'Helium-3 ice confirmed in the south crater field. A rich pocket, barely touched. Fuel secured.', '+40 He-3 · +6 Ti · +70 CR'),
      logEntry('DISCOVERED — HALCYON GATE', 'Station manifest: 412 souls, 9 docked freighters, one very nervous harbourmaster.', '+6 He-3 · +6 Ti · +60 CR'),
      logEntry('DISCOVERED — THALE', 'Deep-ocean sonar returns a structure: a perfect ring, 2 km wide, humming at 4 Hz. It is not natural.', '+18 He-3 · +12 Ti · +110 CR'),
    ]);
    state.sol = 2;
    state.clockMin = 14 * 60 + 22;
  } else if (name === 'scan') {
    // Mid-scan on the lava world, storm raging, ring filling.
    const cinder = BODIES.find((b) => b.id === 'cinder');
    placeShipNear(state, cinder, 200, time);
    state.fuel = 64;
    state.hull = 71;
    state.shield = 28;
    state.res = { he3: 74, ti: 58, art: 2, cr: 860 };
    state.upgrades = { engine: 1, tank: 0, scanner: 2, shield: 1 };
    state.scanned = new Set(['thale', 'pell', 'halcyon', 'whisper', 'meridian']);
    state.missionIndex = 4;
    state.piratesDown = 0;
    prefillLog(state, [
      logEntry('DISCOVERED — SS MERIDIAN', 'Recovered: the Meridian\'s black box. Her last entry: "It followed us from Nyx. Do not answer it."', '+16 He-3 · +22 Ti · +2 Artefact · +200 CR', 'artifact'),
      logEntry('MISSION COMPLETE — COLD SALVAGE', 'Next: STORM RIDER — Scan the lava world Cinder while a solar storm rages. Hull be damned.', 'Reward: +12 He-3 · +12 Ti · +150 CR', 'mission'),
      logEntry('DISCOVERED — THE WHISPER', 'The Whisper decoded: coordinates. Nyx. A landing grid. An invitation — or a warning.', '+20 He-3 · +8 Ti · +1 Artefact · +160 CR', 'artifact'),
    ]);
    state.scanTarget = 'cinder';
    state.scanProgress = 0.62;
    scanner.ring.visible = true;
    scanner.ring.position.set(state.pos.x, 1, state.pos.z);
    scanner.ring.scale.set(2.6, 2.6, 1);
    hazards.forceStormActive();
    state.storm = 'active';
    state.sol = 3;
    state.clockMin = 9 * 60 + 41;
  } else if (name === 'mine') {
    // In the belt, laser stripping a glowing rock, a pirate closing in.
    const rock = world.mineables[3] || world.mineables[0];
    state.pos.x = rock.position.x + 60;
    state.pos.z = rock.position.z + 90;
    state.heading = headingToward(state.pos, { x: rock.position.x, z: rock.position.z });
    state.vel.x = 0;
    state.vel.z = 0;
    state.fuel = 57;
    state.hull = 92;
    state.shield = 50;
    state.res = { he3: 96, ti: 121, art: 1, cr: 640 };
    state.upgrades = { engine: 2, tank: 1, scanner: 1, shield: 2 };
    state.scanned = new Set(['thale', 'karg', 'pell', 'halcyon']);
    state.missionIndex = 5;
    state.piratesDown = 1;
    prefillLog(state, [
      logEntry('DISCOVERED — KARG', 'Titanium veins run deep here — and so do the tunnels. Something in the deepest shaft is still powered.', '+22 He-3 · +26 Ti · +130 CR'),
      logEntry('MISSION COMPLETE — ORE RUN', 'Next: COLD SALVAGE — Reach the derelict SS Meridian in the belt and scan her black box.', 'Reward: +12 He-3 · +12 Ti · +150 CR', 'mission'),
      logEntry('DISCOVERED — PELL', 'Helium-3 ice confirmed in the south crater field. A rich pocket, barely touched. Fuel secured.', '+40 He-3 · +6 Ti · +70 CR'),
    ]);
    state.mineTarget = rock.uuid;
    state.mineProgress = 0.4;
    miner.showBeam(state, rock);
    hazards.spawnPirate(state);
    const pirate = hazards.pirates[0];
    if (pirate) {
      // place the pirate ahead of the ship, in frame, closing in
      const fx = -Math.sin(state.heading);
      const fz = -Math.cos(state.heading);
      pirate.group.position.set(state.pos.x + fx * 210 - fz * 70, 0, state.pos.z + fz * 210 + fx * 70);
      pirate.group.rotation.y = Math.atan2(state.pos.x - pirate.group.position.x, state.pos.z - pirate.group.position.z) + Math.PI;
    }
    state.sol = 3;
    state.clockMin = 18 * 60 + 5;
  } else if (name === 'map') {
    // The full star map, late expedition: most of the Reach charted.
    const nyx = BODIES.find((b) => b.id === 'nyx');
    const p = bodyPosition(nyx, time);
    state.pos.x = p.x + 500;
    state.pos.z = p.z + 300;
    state.heading = headingToward(state.pos, p);
    state.vel.x = 0;
    state.vel.z = 0;
    state.fuel = 73;
    state.hull = 95;
    state.shield = 50;
    state.res = { he3: 210, ti: 168, art: 6, cr: 2140 };
    state.upgrades = { engine: 2, tank: 2, scanner: 3, shield: 2 };
    state.scanned = new Set(['cinder', 'thale', 'karg', 'pell', 'auralis', 'ivo', 'halcyon', 'farlight', 'whisper', 'meridian']);
    state.missionIndex = 6;
    state.piratesDown = 3;
    state.distanceFlown = 48210;
    prefillLog(state, [
      logEntry('DISCOVERED — IVO', 'Geyser samples show organic molecules — the building blocks of life, frozen mid-flight.', '+26 He-3 · +10 Ti · +1 Artefact · +190 CR', 'artifact'),
      logEntry('DISCOVERED — AURALIS', 'Ring particles assayed: water ice, silicates — and a derelict probe, still beeping, wedged in the ice.', '+34 He-3 · +16 Ti · +1 Artefact · +220 CR', 'artifact'),
      logEntry('MISSION COMPLETE — PIRATE HUNT', 'Next: THE FAR SHORE — Fly to Nyx, scan the source of the Whisper, and dock at Farlight Outpost to report.', 'Reward: +12 He-3 · +12 Ti · +150 CR', 'mission'),
    ]);
    state.sol = 5;
    state.clockMin = 11 * 60 + 8;
    starmap.toggle(true, state);
    starmap.renderFull(state, time, world);
  }

  // discoveries always equals the bodies actually charted, and the mission
  // count always equals the missions already finished
  state.discoveries = state.scanned.size;
  state.missionsDone = state.missionIndex;

  // refresh the HUD immediately so the first rendered frame is complete
  hud.update(state, 0, nearestLabel(state, time));
  if (name === 'map') starmap.renderFull(state, time, world);
  else starmap.renderMini(state, time, world);
}

function nearestLabel(state, time) {
  let best = null;
  let bestD = Infinity;
  for (const def of BODIES) {
    const p = bodyPosition(def, time);
    const d = Math.hypot(state.pos.x - p.x, state.pos.z - p.z);
    if (d < bestD) {
      bestD = d;
      best = def;
    }
  }
  if (!best) return '—';
  return `${best.name} ${Math.round(bestD)}u`;
}

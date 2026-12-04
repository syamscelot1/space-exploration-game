// STARFALL FRONTIER — state.js
// One job: the single game-state object, its fresh defaults, and save/load.
// Every other module reads or mutates this object; none of them owns a copy.

import { SAVE_KEY, FLIGHT } from './config.js';

export function createFreshState() {
  return {
    // run / screen
    screen: 'title', // title | playing | paused | docked | help | over | win
    prevScreen: 'playing',
    startedAt: Date.now(),
    playSeconds: 0,
    sol: 1,
    clockMin: 6 * 60, // 06:00 on sol 1

    // ship
    pos: { x: 2050, y: 0, z: 300 },
    heading: Math.PI, // facing the star / Thale direction at start
    vel: { x: 0, y: 0, z: 0 },
    fuel: FLIGHT.tankBase,
    hull: FLIGHT.hullBase,
    shield: FLIGHT.shieldBase,
    shieldMax: FLIGHT.shieldBase,
    tankMax: FLIGHT.tankBase,

    // resources
    res: { he3: 0, ti: 0, art: 0, cr: 250 },

    // upgrades (levels 0..max)
    upgrades: { engine: 0, tank: 0, scanner: 0, shield: 0 },

    // progress
    scanned: new Set(), // body / site ids already discovered
    log: [], // discovery entries {title, text, reward, kind, sol}
    missionIndex: 0,
    missionTi: 0, // titanium mined during mission 3
    piratesDown: 0,
    missionsDone: 0,
    discoveries: 0,
    minedTotal: 0,
    distanceFlown: 0,

    // runtime (not saved)
    dockedAt: null,
    scanTarget: null,
    scanProgress: 0,
    mineTarget: null,
    mineProgress: 0,
    storm: 'calm', // calm | warn | active
    stormTimer: 0,
    stormClock: 90, // seconds until the first storm warning
    stormSeen: false, // a solar storm has raged at least once (mission 5)
    muted: false,
    helpReturn: 'playing',
  };
}

export function maxSpeed(state) {
  return FLIGHT.maxSpeedBase + FLIGHT.maxSpeedPerEngine * state.upgrades.engine;
}

export function scanRange(state) {
  return FLIGHT.scanRangeBase + FLIGHT.scanRangePerLevel * state.upgrades.scanner;
}

export function scanTime(state) {
  return Math.max(1.2, FLIGHT.scanTimeBase + FLIGHT.scanTimePerLevel * state.upgrades.scanner);
}

export function applyUpgradeCaps(state) {
  state.tankMax = FLIGHT.tankBase + FLIGHT.tankPerLevel * state.upgrades.tank;
  state.shieldMax = FLIGHT.shieldBase + FLIGHT.shieldPerLevel * state.upgrades.shield;
  if (state.fuel > state.tankMax) state.fuel = state.tankMax;
  if (state.shield > state.shieldMax) state.shield = state.shieldMax;
}

/** Damage that hits the shield first, then the hull. Returns hull damage dealt. */
export function applyDamage(state, amount) {
  let left = amount;
  if (state.shield > 0) {
    const absorbed = Math.min(state.shield, left);
    state.shield -= absorbed;
    left -= absorbed;
  }
  if (left > 0) state.hull = Math.max(0, state.hull - left);
  return left;
}

export function addReward(state, reward) {
  state.res.he3 += reward.he3 || 0;
  state.res.ti += reward.ti || 0;
  state.res.art += reward.art || 0;
  state.res.cr += reward.cr || 0;
}

export function canAfford(state, cost) {
  return (
    state.res.he3 >= (cost.he3 || 0) &&
    state.res.ti >= (cost.ti || 0) &&
    state.res.art >= (cost.art || 0) &&
    state.res.cr >= (cost.cr || 0)
  );
}

export function payCost(state, cost) {
  state.res.he3 -= cost.he3 || 0;
  state.res.ti -= cost.ti || 0;
  state.res.art -= cost.art || 0;
  state.res.cr -= cost.cr || 0;
}

export function formatReward(reward) {
  const parts = [];
  if (reward.he3) parts.push(`+${reward.he3} He-3`);
  if (reward.ti) parts.push(`+${reward.ti} Ti`);
  if (reward.art) parts.push(`+${reward.art} Artefact`);
  if (reward.cr) parts.push(`+${reward.cr} CR`);
  return parts.join(' · ');
}

// ---- save / load (localStorage; the hosted site forbids cookies, not storage) ----

export function serializeState(state) {
  return JSON.stringify({
    v: 1,
    pos: state.pos,
    heading: state.heading,
    fuel: state.fuel,
    hull: state.hull,
    shield: state.shield,
    res: state.res,
    upgrades: state.upgrades,
    scanned: [...state.scanned],
    log: state.log,
    missionIndex: state.missionIndex,
    missionTi: state.missionTi,
    piratesDown: state.piratesDown,
    missionsDone: state.missionsDone,
    discoveries: state.discoveries,
    minedTotal: state.minedTotal,
    distanceFlown: state.distanceFlown,
    playSeconds: state.playSeconds,
    sol: state.sol,
    clockMin: state.clockMin,
    stormSeen: state.stormSeen,
    muted: state.muted,
  });
}

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, serializeState(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.v !== 1) return null;
    const state = createFreshState();
    state.pos = data.pos;
    state.heading = data.heading;
    state.fuel = data.fuel;
    state.hull = data.hull;
    state.shield = data.shield;
    state.res = data.res;
    state.upgrades = data.upgrades;
    state.scanned = new Set(data.scanned);
    state.log = data.log;
    state.missionIndex = data.missionIndex;
    state.missionTi = data.missionTi;
    state.piratesDown = data.piratesDown;
    state.missionsDone = data.missionsDone;
    state.discoveries = data.discoveries;
    state.minedTotal = data.minedTotal;
    state.distanceFlown = data.distanceFlown;
    state.playSeconds = data.playSeconds;
    state.sol = data.sol;
    state.clockMin = data.clockMin;
    state.stormSeen = !!data.stormSeen;
    state.muted = !!data.muted;
    applyUpgradeCaps(state);
    return state;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // storage unavailable: nothing to clear
  }
}

// STARFALL FRONTIER — config.js
// One job: every number and name that defines the Veyra Reach star system,
// its missions, upgrades and economy. No logic lives here, only data.

export const GAME_TITLE = 'STARFALL FRONTIER';
export const SAVE_KEY = 'starfall-frontier-save-v1';
export const WORLD_RADIUS = 6200; // playable system radius in world units

// Flight tuning (VERY HIGH feel: fast thrust, visible drift, heavy inertia).
export const FLIGHT = {
  thrustAccel: 26, // units/s^2 while W is held
  brakeAccel: 34, // units/s^2 while S is held
  turnRate: 1.9, // rad/s
  maxSpeedBase: 62,
  maxSpeedPerEngine: 14,
  drag: 0.12, // gentle space drag so drift decays slowly
  fuelBurnPerSec: 0.55, // fuel units burned at full thrust
  tankBase: 100,
  tankPerLevel: 45,
  hullBase: 100,
  shieldBase: 50,
  shieldPerLevel: 40,
  scanRangeBase: 240,
  scanRangePerLevel: 90,
  scanTimeBase: 2.6, // seconds to finish a scan
  scanTimePerLevel: -0.45,
  laserRange: 520,
  laserDamage: 34,
  laserCooldown: 0.28,
};

// The star at the centre of everything.
export const STAR = {
  name: 'Veyra',
  radius: 190,
  color: 0xffa63d,
  coreColor: 0xffe9a8,
  lightColor: 0xffc46b,
  lightIntensity: 2.6,
};

// Planets, moons and fixed sites. `dist` is the orbit radius from the star,
// `angle` the starting orbit angle, `orbitSpeed` rad/s (0 = fixed).
// `reward` pays out on first scan; `tier` grows with distance from the star.
export const BODIES = [
  {
    id: 'cinder', kind: 'planet', name: 'Cinder', dist: 950, angle: 0.6, orbitSpeed: 0.006,
    radius: 78, color: 0xd84a1f, accent: 0xff7a3d, texture: 'lava',
    blurb: 'A lava world, still cooling from its birth. Rivers of molten rock glow through black basalt plains.',
    scanText: 'Magma vents mapped. Seismic tremors suggest a hollow core — something built, not born, down there.',
    reward: { he3: 14, ti: 10, art: 0, cr: 90 }, tier: 1,
  },
  {
    id: 'thale', kind: 'planet', name: 'Thale', dist: 1650, angle: 2.4, orbitSpeed: 0.0042,
    radius: 104, color: 0x2f7fd0, accent: 0x59f7ff, texture: 'ocean',
    blurb: 'An ocean world with a single storm that has raged for three centuries. Life signs, faint, under the ice caps.',
    scanText: 'Deep-ocean sonar returns a structure: a perfect ring, 2 km wide, humming at 4 Hz. It is not natural.',
    reward: { he3: 18, ti: 12, art: 0, cr: 110 }, tier: 1,
  },
  {
    id: 'karg', kind: 'planet', name: 'Karg', dist: 2450, angle: 4.1, orbitSpeed: 0.0032,
    radius: 88, color: 0x9a7b52, accent: 0xd8b36a, texture: 'rocky',
    blurb: 'A scarred mining world. Abandoned dig sites dot the canyons; the old crews left in a hurry.',
    scanText: 'Titanium veins run deep here — and so do the tunnels. Something in the deepest shaft is still powered.',
    reward: { he3: 22, ti: 26, art: 0, cr: 130 }, tier: 2,
  },
  {
    id: 'pell', kind: 'moon', parent: 'karg', name: 'Pell', dist: 210, angle: 1.2, orbitSpeed: 0.02,
    radius: 34, color: 0xb9c4d4, accent: 0xffffff, texture: 'crater',
    blurb: "Karg's grey moon. Its craters hold frozen helium-3 — the fuel that keeps this expedition flying.",
    scanText: 'Helium-3 ice confirmed in the south crater field. A rich pocket, barely touched. Fuel secured.',
    reward: { he3: 40, ti: 6, art: 0, cr: 70 }, tier: 2,
  },
  {
    id: 'auralis', kind: 'planet', name: 'Auralis', dist: 4200, angle: 5.3, orbitSpeed: 0.0021,
    radius: 168, color: 0xc98a4b, accent: 0xffd76b, texture: 'gas',
    blurb: 'A banded gas giant wearing a ring of ice. Its storms are bigger than whole planets.',
    scanText: 'Ring particles assayed: water ice, silicates — and a derelict probe, still beeping, wedged in the ice.',
    reward: { he3: 34, ti: 16, art: 1, cr: 180 }, tier: 3,
  },
  {
    id: 'ivo', kind: 'moon', parent: 'auralis', name: 'Ivo', dist: 330, angle: 3.6, orbitSpeed: 0.014,
    radius: 40, color: 0x7fd0c9, accent: 0x9fffe8, texture: 'ice',
    blurb: 'Auralis\' frozen moon. Geysers of nitrogen paint white fans across a black sky.',
    scanText: 'Geyser samples show organic molecules — the building blocks of life, frozen mid-flight.',
    reward: { he3: 26, ti: 10, art: 1, cr: 150 }, tier: 3,
  },
  {
    id: 'nyx', kind: 'planet', name: 'Nyx', dist: 5600, angle: 1.8, orbitSpeed: 0.0015,
    radius: 120, color: 0x5a6fd0, accent: 0x9fb4ff, texture: 'ice',
    blurb: 'The far ice world, where the Whisper Signal was born. Nothing here should be broadcasting. Something is.',
    scanText: 'SOURCE FOUND. A black monolith, older than the Reach itself, singing into the dark. The Whisper has a voice.',
    reward: { he3: 40, ti: 20, art: 3, cr: 300 }, tier: 4,
  },
];

export const STATIONS = [
  {
    id: 'halcyon', name: 'Halcyon Gate', dist: 2050, angle: 3.0, orbitSpeed: 0.0036,
    blurb: 'The Reach\'s trade hub. Fuel, repairs, upgrades — and gossip about the Whisper Signal.',
    scanText: 'Station manifest: 412 souls, 9 docked freighters, one very nervous harbourmaster.',
    reward: { he3: 6, ti: 6, art: 0, cr: 60 },
  },
  {
    id: 'farlight', name: 'Farlight Outpost', dist: 4900, angle: 0.4, orbitSpeed: 0.0018,
    blurb: 'The last lit window before the dark. A lonely refuelling post for ships bound for Nyx.',
    scanText: 'Outpost log: "Day 412. The signal is louder tonight. We stopped asking what it says."',
    reward: { he3: 10, ti: 8, art: 0, cr: 90 },
  },
];

// The derelict and the anomaly are fixed points, not orbits.
export const WRECK = {
  id: 'meridian', name: 'SS Meridian', x: 3050, z: -1750,
  blurb: 'A colony ship, dead in the belt for forty years. Her distress beacon still blinks.',
  scanText: 'Recovered: the Meridian\'s black box. Her last entry: "It followed us from Nyx. Do not answer it."',
  reward: { he3: 16, ti: 22, art: 2, cr: 200 },
};

export const ANOMALY = {
  id: 'whisper', name: 'The Whisper', x: -900, z: 5050,
  blurb: 'A signal with no source, repeating every 11 seconds. It sounds almost like a voice counting down.',
  scanText: 'The Whisper decoded: coordinates. Nyx. A landing grid. An invitation — or a warning.',
  reward: { he3: 20, ti: 8, art: 1, cr: 160 },
};

// Asteroid belt: a ring of rocks between Karg and Auralis.
export const BELT = {
  inner: 2900, outer: 3400, count: 150,
  mineableCount: 26, // glowing asteroids carrying ore
  orePerRock: { he3Min: 6, he3Max: 14, tiMin: 8, tiMax: 18 },
};

// The 7-mission story chain. `check` is implemented in missions.js by id.
export const MISSIONS = [
  {
    id: 'm1', name: 'FIRST LIGHT', target: 'thale',
    desc: 'Scan the ocean world Thale. Your first discovery sets the tone.',
    progress: (s) => `${s.scanned.has('thale') ? 1 : 0} / 1 scanned`,
  },
  {
    id: 'm2', name: 'THE WHISPER', target: 'whisper',
    desc: 'Investigate the Whisper Signal anomaly, far out past the belt.',
    progress: (s) => `${s.scanned.has('whisper') ? 1 : 0} / 1 scanned`,
  },
  {
    id: 'm3', name: 'ORE RUN', target: 'halcyon',
    desc: 'Mine 40 Titanium in the belt, then dock at Halcyon Gate to deliver it.',
    progress: (s) => `${Math.min(s.missionTi, 40)} / 40 Ti mined${s.missionTi >= 40 ? ' · dock at Halcyon Gate' : ''}`,
  },
  {
    id: 'm4', name: 'COLD SALVAGE', target: 'meridian',
    desc: 'Reach the derelict SS Meridian in the belt and scan her black box.',
    progress: (s) => `${s.scanned.has('meridian') ? 1 : 0} / 1 scanned`,
  },
  {
    id: 'm5', name: 'STORM RIDER', target: 'cinder',
    desc: 'Scan the lava world Cinder while a solar storm rages. Hull be damned.',
    progress: (s) => `${s.scanned.has('cinder') ? 1 : 0} / 1 scanned`,
  },
  {
    id: 'm6', name: 'PIRATE HUNT', target: 'belt',
    desc: 'Destroy 3 pirate drones hunting the asteroid belt.',
    progress: (s) => `${Math.min(s.piratesDown, 3)} / 3 drones destroyed`,
  },
  {
    id: 'm7', name: 'THE FAR SHORE', target: 'nyx',
    desc: 'Fly to Nyx, scan the source of the Whisper, and dock at Farlight Outpost to report.',
    progress: (s) => `${s.scanned.has('nyx') ? 'scanned · dock at Farlight Outpost' : '0 / 1 scanned'}`,
  },
];

export const MISSION_REWARD = { he3: 12, ti: 12, art: 0, cr: 150 };

// Upgrades, bought at stations with resources. `max` levels each.
export const UPGRADES = [
  {
    id: 'engine', name: 'ION DRIVE Mk II / III / IV', max: 3,
    desc: '+14 u/s top speed and +20% thrust per level. Reach the far planets faster — and outrun pirates.',
    cost: (lvl) => ({ he3: 10 + lvl * 12, ti: 8 + lvl * 10, art: 0, cr: 100 + lvl * 120 }),
  },
  {
    id: 'tank', name: 'FUEL TANK EXPANSION', max: 3,
    desc: '+45 fuel capacity per level. Longer legs between stations — the difference between reaching Nyx and drifting.',
    cost: (lvl) => ({ he3: 6 + lvl * 8, ti: 14 + lvl * 10, art: 0, cr: 80 + lvl * 100 }),
  },
  {
    id: 'scanner', name: 'DEEP SCANNER ARRAY', max: 3,
    desc: '+90 scan range and −0.45 s scan time per level. Scan from further away, and find what others miss.',
    cost: (lvl) => ({ he3: 8 + lvl * 10, ti: 6 + lvl * 8, art: 1, cr: 120 + lvl * 140 }),
  },
  {
    id: 'shield', name: 'AEGIS SHIELDING', max: 3,
    desc: '+40 shield capacity per level. Shields eat asteroid hits and storm damage before your hull does.',
    cost: (lvl) => ({ he3: 12 + lvl * 10, ti: 18 + lvl * 12, art: 1, cr: 150 + lvl * 150 }),
  },
];

// Economy at stations.
export const ECONOMY = {
  refuelPer25: 10, // credits per 25 fuel
  repairPer10: 8, // credits per 10 hull
  refineHe3: 10, // He-3 spent to refine
  refineFuel: 40, // fuel gained per refine
};

// Hazards.
export const HAZARDS = {
  stormEverySec: 150, // a solar storm every ~150 s
  stormWarnSec: 12, // warning before it hits
  stormDurationSec: 22,
  stormHullDps: 1.6, // hull per second during a storm (shield absorbs first)
  asteroidHitDamage: 9,
  asteroidHitCooldownSec: 1.2,
  pirateMax: 4,
  pirateSpawnEverySec: 26,
  pirateSpeed: 34,
  pirateFireRange: 420,
  pirateFireCooldownSec: 2.4,
  pirateShotDamage: 6,
  pirateSalvage: { he3: 4, ti: 6, art: 0, cr: 45 },
};

// Discovery-log starter entries shown on the title screen's world (empty in real play).
export const LOG_EMPTY_TEXT =
  'No discoveries yet. Fly close to a planet, station, wreck or anomaly and hold E to scan it. Every scan writes itself here — and pays.';

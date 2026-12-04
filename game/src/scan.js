// STARFALL FRONTIER — scan.js
// One job: scanning. Hold E near a body, station, wreck or anomaly and the
// scan fills; when it completes, the discovery lands in the ship's log with
// its story text and its resource reward, and the mission chain hears about it.

import { BODIES, STATIONS, WRECK, ANOMALY } from './config.js';
import { bodyPosition } from './world.js';
import { addReward, formatReward } from './state.js';
import { scanRange, scanTime } from './state.js';

export class Scanner {
  constructor(world) {
    this.world = world;
    // a pulsing scan ring around the ship while scanning
    this.ring = new window.THREE.Mesh(
      new window.THREE.RingGeometry(9, 10.5, 48),
      new window.THREE.MeshBasicMaterial({
        color: 0x59f7ff, transparent: true, opacity: 0.8,
        side: window.THREE.DoubleSide, blending: window.THREE.AdditiveBlending, depthWrite: false,
      }),
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.visible = false;
    world.scene.add(this.ring);
    this.tickAcc = 0;
  }

  /** Everything scannable, with its live position and distance to the ship. */
  targets(state, time) {
    const out = [];
    for (const def of BODIES) {
      const p = bodyPosition(def, time);
      out.push({ kind: def.kind, def, x: p.x, z: p.z, dist: Math.hypot(state.pos.x - p.x, state.pos.z - p.z) - def.radius });
    }
    for (const def of STATIONS) {
      const p = bodyPosition(def, time);
      out.push({ kind: 'station', def, x: p.x, z: p.z, dist: Math.hypot(state.pos.x - p.x, state.pos.z - p.z) - 60 });
    }
    out.push({ kind: 'wreck', def: WRECK, x: WRECK.x, z: WRECK.z, dist: Math.hypot(state.pos.x - WRECK.x, state.pos.z - WRECK.z) - 70 });
    out.push({ kind: 'anomaly', def: ANOMALY, x: ANOMALY.x, z: ANOMALY.z, dist: Math.hypot(state.pos.x - ANOMALY.x, state.pos.z - ANOMALY.z) - 80 });
    return out;
  }

  /** The nearest unscanned target inside scan range, or null. */
  nearestScannable(state, time) {
    const range = scanRange(state);
    let best = null;
    for (const t of this.targets(state, time)) {
      if (state.scanned.has(t.def.id)) continue;
      if (t.dist <= range && (!best || t.dist < best.dist)) best = t;
    }
    return best;
  }

  /** The nearest target of any kind (scanned or not) inside scan range. */
  nearestAny(state, time) {
    const range = scanRange(state);
    let best = null;
    for (const t of this.targets(state, time)) {
      if (t.dist <= range && (!best || t.dist < best.dist)) best = t;
    }
    return best;
  }

  /** Step the scan. Returns a discovery event or null. */
  step(state, input, time, dt, hooks) {
    const target = this.nearestScannable(state, time);
    if (state.screen !== 'playing' || !target || !input.interacting()) {
      if (state.scanTarget) {
        state.scanTarget = null;
        state.scanProgress = 0;
        this.ring.visible = false;
      }
      return null;
    }
    if (state.scanTarget !== target.def.id) {
      state.scanTarget = target.def.id;
      state.scanProgress = 0;
    }
    state.scanProgress += dt / scanTime(state);
    this.ring.visible = true;
    this.ring.position.set(state.pos.x, 1, state.pos.z);
    const s = 10 + state.scanProgress * 26;
    this.ring.scale.set(s / 10, s / 10, 1);
    this.ring.material.opacity = 0.5 + state.scanProgress * 0.5;
    this.tickAcc += dt;
    if (this.tickAcc > 0.28) {
      this.tickAcc = 0;
      hooks.audio.scanTick();
    }
    if (state.scanProgress >= 1) {
      state.scanProgress = 0;
      state.scanTarget = null;
      this.ring.visible = false;
      return this.completeDiscovery(state, target, hooks);
    }
    return null;
  }

  completeDiscovery(state, target, hooks) {
    const def = target.def;
    state.scanned.add(def.id);
    state.discoveries += 1;
    const reward = { ...def.reward };
    // distance tier bonus: further finds pay more
    if (def.tier) {
      reward.cr += (def.tier - 1) * 40;
      reward.he3 += (def.tier - 1) * 4;
    }
    addReward(state, reward);
    const entry = {
      title: `DISCOVERED — ${def.name.toUpperCase()}`,
      text: def.scanText,
      reward: formatReward(reward),
      kind: def.id === 'nyx' || def.id === 'meridian' ? 'artifact' : 'scan',
      sol: state.sol,
    };
    state.log.unshift(entry);
    if (state.log.length > 40) state.log.length = 40;
    hooks.audio.scanDone();
    hooks.audio.discovery();
    hooks.onDiscovery(entry);
    return { target: def.id, entry };
  }
}

/** Write a log entry from anywhere (missions, salvage, events). */
export function addLogEntry(state, title, text, rewardText, kind) {
  const entry = { title, text, reward: rewardText || '', kind: kind || 'scan', sol: state.sol };
  state.log.unshift(entry);
  if (state.log.length > 40) state.log.length = 40;
  return entry;
}

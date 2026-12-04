// STARFALL FRONTIER — hazards.js
// One job: everything that wants the Wayfarer dead — asteroid collisions,
// solar storms from Veyra, and the pirate drones that hunt the belt — plus
// the ship's laser that answers them.

import { HAZARDS, BELT, FLIGHT } from './config.js';
import { applyDamage } from './state.js';

const THREE = window.THREE;

export class Hazards {
  constructor(world) {
    this.world = world;
    this.pirates = [];
    this.pirateSpawnTimer = 14; // first pirate arrives 14 s in
    this.asteroidCooldown = 0;
    this.laserCooldown = 0;
    this.shots = []; // pirate projectiles {mesh, vel, life}
    this.stormClock = HAZARDS.stormEverySec;
    this.stormPhase = 'calm'; // calm | warn | active
    this.stormTimer = 0;

    const geo = new THREE.SphereGeometry(1.1, 8, 8);
    this.shotGeo = geo;
    this.shotMat = new THREE.MeshBasicMaterial({ color: 0xff4a3d });
  }

  // ---- pirates ----

  reset() {
    for (const p of this.pirates) this.world.scene.remove(p.group);
    this.pirates = [];
    for (const s of this.shots) this.world.scene.remove(s.mesh);
    this.shots = [];
    this.pirateSpawnTimer = 14;
    this.stormClock = HAZARDS.stormEverySec;
    this.stormPhase = 'calm';
    this.stormTimer = 0;
  }

  spawnPirate(state) {
    const a = Math.random() * Math.PI * 2;
    const r = BELT.inner + Math.random() * (BELT.outer - BELT.inner);
    const group = new THREE.Group();
    const hull = new THREE.Mesh(
      new THREE.ConeGeometry(3.4, 9, 6),
      new THREE.MeshStandardMaterial({ color: 0x8a1a1a, roughness: 0.4, metalness: 0.7, emissive: 0x4a0505, emissiveIntensity: 0.8 }),
    );
    hull.rotation.x = -Math.PI / 2;
    hull.castShadow = true;
    group.add(hull);
    const eye = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.world.glowTex, color: 0xff2a2a, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    eye.scale.set(12, 12, 1);
    eye.position.set(0, 0, -5);
    group.add(eye);
    group.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    this.world.scene.add(group);
    this.pirates.push({
      group, hp: 100, fireTimer: 1 + Math.random() * 2, speed: HAZARDS.pirateSpeed * (0.85 + Math.random() * 0.3),
    });
  }

  removePirate(i) {
    this.world.scene.remove(this.pirates[i].group);
    this.pirates.splice(i, 1);
  }

  /** Player laser: click fires at the nearest pirate in range and ahead. */
  tryFireLaser(state, ship, hooks) {
    if (this.laserCooldown > 0 || state.screen !== 'playing') return;
    this.laserCooldown = FLIGHT.laserCooldown;
    hooks.audio.laser();
    let best = null;
    let bestD = FLIGHT.laserRange;
    for (const p of this.pirates) {
      const d = Math.hypot(p.group.position.x - state.pos.x, p.group.position.z - state.pos.z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (!best) {
      // fire into the void ahead — still a visible tracer
      const fx = state.pos.x - Math.sin(state.heading) * 160;
      const fz = state.pos.z - Math.cos(state.heading) * 160;
      ship.fireTracer(new THREE.Vector3(state.pos.x, 0, state.pos.z), new THREE.Vector3(fx, 0, fz));
      return;
    }
    ship.fireTracer(
      new THREE.Vector3(state.pos.x, 0, state.pos.z),
      new THREE.Vector3(best.group.position.x, 0, best.group.position.z),
    );
    best.hp -= FLIGHT.laserDamage;
    if (best.hp <= 0) {
      const idx = this.pirates.indexOf(best);
      if (idx >= 0) this.removePirate(idx);
      state.piratesDown += 1;
      const salv = { ...HAZARDS.pirateSalvage };
      state.res.he3 += salv.he3;
      state.res.ti += salv.ti;
      state.res.cr += salv.cr;
      hooks.audio.explosion();
      hooks.toast(`☠ PIRATE DRONE DESTROYED · salvage +${salv.he3} He-3, +${salv.ti} Ti, +${salv.cr} CR`, 'good');
      hooks.onPirateDown();
    }
  }

  stepPirates(state, dt, hooks) {
    this.laserCooldown = Math.max(0, this.laserCooldown - dt);
    if (state.screen === 'playing') {
      this.pirateSpawnTimer -= dt;
      if (this.pirateSpawnTimer <= 0 && this.pirates.length < HAZARDS.pirateMax) {
        this.pirateSpawnTimer = HAZARDS.pirateSpawnEverySec;
        this.spawnPirate(state);
      }
    }
    for (let i = this.pirates.length - 1; i >= 0; i--) {
      const p = this.pirates[i];
      const dx = state.pos.x - p.group.position.x;
      const dz = state.pos.z - p.group.position.z;
      const d = Math.hypot(dx, dz) || 1;
      // hunt the ship, but keep a little distance
      const approach = d > 120 ? 1 : -0.4;
      p.group.position.x += (dx / d) * p.speed * approach * dt;
      p.group.position.z += (dz / d) * p.speed * approach * dt;
      p.group.rotation.y = Math.atan2(dx, dz) + Math.PI;
      if (state.screen === 'playing' && d < HAZARDS.pirateFireRange) {
        p.fireTimer -= dt;
        if (p.fireTimer <= 0) {
          p.fireTimer = HAZARDS.pirateFireCooldownSec;
          this.firePirateShot(p, state, hooks);
        }
      }
      // pirates that drift too far from the belt despawn
      const rr = Math.hypot(p.group.position.x, p.group.position.z);
      if (rr < 2400 || rr > 4200) this.removePirate(i);
    }
    // pirate projectiles
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.mesh.position.x += s.vel.x * dt;
      s.mesh.position.z += s.vel.z * dt;
      s.life -= dt;
      const d = Math.hypot(s.mesh.position.x - state.pos.x, s.mesh.position.z - state.pos.z);
      if (state.screen === 'playing' && d < 12) {
        const hullHit = applyDamage(state, HAZARDS.pirateShotDamage);
        hooks.audio.alarm();
        hooks.toast(`⚠ PIRATE FIRE — hull ${hullHit > 0 ? `-${HAZARDS.pirateShotDamage}` : 'absorbed by shields'}`, '');
        this.world.scene.remove(s.mesh);
        this.shots.splice(i, 1);
        continue;
      }
      if (s.life <= 0) {
        this.world.scene.remove(s.mesh);
        this.shots.splice(i, 1);
      }
    }
  }

  firePirateShot(p, state, hooks) {
    const mesh = new THREE.Mesh(this.shotGeo, this.shotMat);
    mesh.position.copy(p.group.position);
    const dx = state.pos.x - p.group.position.x;
    const dz = state.pos.z - p.group.position.z;
    const d = Math.hypot(dx, dz) || 1;
    const speed = 150;
    this.shots.push({ mesh, vel: { x: (dx / d) * speed, z: (dz / d) * speed }, life: 4 });
    this.world.scene.add(mesh);
    hooks.audio.laser();
  }

  // ---- asteroid collisions ----

  stepAsteroids(state, dt, hooks) {
    this.asteroidCooldown = Math.max(0, this.asteroidCooldown - dt);
    if (state.screen !== 'playing' || this.asteroidCooldown > 0) return;
    const speed = Math.hypot(state.vel.x, state.vel.z);
    if (speed < 8) return;
    for (const rock of this.world.asteroids) {
      const d = Math.hypot(state.pos.x - rock.position.x, state.pos.z - rock.position.z);
      const hitR = (rock.scale.x + rock.scale.z) / 2 + 9;
      if (d < hitR) {
        this.asteroidCooldown = HAZARDS.asteroidHitCooldownSec;
        const hullHit = applyDamage(state, HAZARDS.asteroidHitDamage);
        // bounce off the rock
        const nx = (state.pos.x - rock.position.x) / (d || 1);
        const nz = (state.pos.z - rock.position.z) / (d || 1);
        state.vel.x = nx * 22;
        state.vel.z = nz * 22;
        hooks.audio.explosion();
        hooks.toast(`💥 ASTEROID IMPACT — hull ${hullHit > 0 ? `-${HAZARDS.asteroidHitDamage}` : 'absorbed by shields'}`, '');
        break;
      }
    }
  }

  // ---- solar storms ----

  stepStorm(state, dt, hooks) {
    if (this.stormPhase === 'calm') {
      this.stormClock -= dt;
      if (this.stormClock <= 0) {
        this.stormPhase = 'warn';
        this.stormTimer = HAZARDS.stormWarnSec;
        hooks.onStormWarn();
      }
    } else if (this.stormPhase === 'warn') {
      this.stormTimer -= dt;
      if (this.stormTimer <= 0) {
        this.stormPhase = 'active';
        this.stormTimer = HAZARDS.stormDurationSec;
        hooks.onStormStart();
      }
    } else {
      this.stormTimer -= dt;
      if (state.screen === 'playing' && !state.dockedAt) {
        const hullHit = applyDamage(state, HAZARDS.stormHullDps * dt);
        if (hullHit > 0 && Math.random() < dt * 0.5) {
          hooks.toast('☀ SOLAR STORM — hull draining!', '');
        }
      }
      if (this.stormTimer <= 0) {
        this.stormPhase = 'calm';
        this.stormClock = HAZARDS.stormEverySec;
        hooks.onStormEnd();
      }
    }
    state.storm = this.stormPhase;
  }

  /** Force a storm right now (used by mission 5 staging and screenshot mode). */
  forceStormWarn() {
    this.stormPhase = 'warn';
    this.stormTimer = HAZARDS.stormWarnSec;
  }

  forceStormActive() {
    this.stormPhase = 'active';
    this.stormTimer = HAZARDS.stormDurationSec;
  }
}

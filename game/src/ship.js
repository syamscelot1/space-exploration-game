// STARFALL FRONTIER — ship.js
// One job: the SS Wayfarer — its mesh, thrust/drift flight physics, the
// chase camera, engine flame and thruster particles, and laser tracers.

import { FLIGHT } from './config.js';

const THREE = window.THREE;

export class Ship {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();

    // Hull: a sleek arrowhead built from primitives — a silhouette you know.
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xd8e2f0, roughness: 0.35, metalness: 0.75 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x59f7ff, roughness: 0.3, metalness: 0.5, emissive: 0x0a4a5a, emissiveIntensity: 0.9 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a3348, roughness: 0.5, metalness: 0.7 });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(3.2, 11, 8), hullMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = -9;
    nose.castShadow = true;
    this.group.add(nose);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.2, 10, 8), hullMat);
    body.rotation.x = Math.PI / 2;
    body.position.z = 1;
    body.castShadow = true;
    this.group.add(body);

    const cockpit = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0x0a2a4a, roughness: 0.1, metalness: 0.9, emissive: 0x1a5a8a, emissiveIntensity: 0.7 }),
    );
    cockpit.scale.set(1, 0.62, 1.5);
    cockpit.position.set(0, 1.6, -3.5);
    this.group.add(cockpit);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(9, 0.5, 5.5), darkMat);
      wing.position.set(side * 6.4, -0.4, 2.5);
      wing.rotation.y = side * 0.35;
      wing.castShadow = true;
      this.group.add(wing);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 5), accentMat);
      tip.position.set(side * 10.6, -0.2, 3.2);
      this.group.add(tip);
      const engine = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 4.5, 10), darkMat);
      engine.rotation.x = Math.PI / 2;
      engine.position.set(side * 3.4, -0.6, 5.2);
      engine.castShadow = true;
      this.group.add(engine);
    }

    const spine = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 9), accentMat);
    spine.position.set(0, 1.9, 1.5);
    this.group.add(spine);

    // Engine flame: a glowing cone that stretches with thrust.
    this.flame = new THREE.Mesh(
      new THREE.ConeGeometry(2.4, 9, 10),
      new THREE.MeshBasicMaterial({ color: 0x66d9ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    this.flame.rotation.x = -Math.PI / 2;
    this.flame.position.set(0, -0.6, 9.5);
    this.flame.visible = false;
    this.group.add(this.flame);
    const flameGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: world.glowTex, color: 0x59c8ff, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    flameGlow.position.set(0, -0.6, 10);
    flameGlow.scale.set(14, 14, 1);
    this.group.add(flameGlow);
    this.flameGlow = flameGlow;

    // Ship running light.
    const navLight = new THREE.Sprite(new THREE.SpriteMaterial({
      map: world.glowTex, color: 0x59f7ff, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    navLight.scale.set(7, 7, 1);
    navLight.position.set(0, 3.4, 2);
    this.group.add(navLight);

    world.scene.add(this.group);

    // Thruster particles: a small pool of glowing points trailing the ship.
    const pCount = 90;
    this.pGeo = new THREE.BufferGeometry();
    this.pPos = new Float32Array(pCount * 3);
    this.pLife = new Float32Array(pCount);
    this.pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    this.pMat = new THREE.PointsMaterial({
      color: 0x7fd9ff, size: 2.6, map: world.glowTex, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true,
    });
    this.particles = new THREE.Points(this.pGeo, this.pMat);
    this.particles.frustumCulled = false;
    world.scene.add(this.particles);
    this.pIndex = 0;
    for (let i = 0; i < pCount; i++) this.pPos[i * 3 + 1] = 99999;

    // Laser tracers: a pool of thin glowing lines.
    this.tracers = [];
    for (let i = 0; i < 6; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
        color: 0xff5a4a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
      }));
      line.frustumCulled = false;
      world.scene.add(line);
      this.tracers.push({ line, life: 0 });
    }
    this.tracerIndex = 0;
  }

  /** Step the physics for dt seconds. Returns thrust intensity 0..1. */
  step(state, input, dt) {
    const speedMax = FLIGHT.maxSpeedBase + FLIGHT.maxSpeedPerEngine * state.upgrades.engine;
    let thrust = 0;
    if (state.screen === 'playing') {
      if (input.turningLeft()) state.heading += FLIGHT.turnRate * dt;
      if (input.turningRight()) state.heading -= FLIGHT.turnRate * dt;
      if (input.thrusting() && state.fuel > 0) {
        const ax = -Math.sin(state.heading) * FLIGHT.thrustAccel;
        const az = -Math.cos(state.heading) * FLIGHT.thrustAccel;
        state.vel.x += ax * dt;
        state.vel.z += az * dt;
        state.fuel = Math.max(0, state.fuel - FLIGHT.fuelBurnPerSec * dt);
        thrust = 1;
      }
      if (input.braking()) {
        const sp = Math.hypot(state.vel.x, state.vel.z);
        if (sp > 0.1) {
          const nx = state.vel.x / sp;
          const nz = state.vel.z / sp;
          const dec = Math.min(sp, FLIGHT.brakeAccel * dt);
          state.vel.x -= nx * dec;
          state.vel.z -= nz * dec;
        }
      }
    }
    // gentle space drag: drift decays, never fully stops
    const dragF = Math.max(0, 1 - FLIGHT.drag * dt);
    state.vel.x *= dragF;
    state.vel.z *= dragF;
    // clamp to top speed
    const sp = Math.hypot(state.vel.x, state.vel.z);
    if (sp > speedMax) {
      state.vel.x = (state.vel.x / sp) * speedMax;
      state.vel.z = (state.vel.z / sp) * speedMax;
    }
    const prevX = state.pos.x;
    const prevZ = state.pos.z;
    state.pos.x += state.vel.x * dt;
    state.pos.z += state.vel.z * dt;
    // keep the ship inside the system
    const r = Math.hypot(state.pos.x, state.pos.z);
    if (r > 6400) {
      state.pos.x = (state.pos.x / r) * 6400;
      state.pos.z = (state.pos.z / r) * 6400;
      state.vel.x *= -0.4;
      state.vel.z *= -0.4;
    }
    // keep clear of the star's corona
    if (r < 300) {
      state.pos.x = (state.pos.x / r) * 300;
      state.pos.z = (state.pos.z / r) * 300;
    }
    const moved = Math.hypot(state.pos.x - prevX, state.pos.z - prevZ);
    state.distanceFlown += moved;
    return { thrust, speed: sp, moved };
  }

  /** Place the mesh, flame, particles and camera for this frame. */
  render(state, dt, time) {
    const bob = Math.sin(time * 1.3) * 1.2;
    this.group.position.set(state.pos.x, bob, state.pos.z);
    this.group.rotation.y = state.heading;
    const banking = (this.lastHeading ?? state.heading) - state.heading;
    this.group.rotation.z = THREE.MathUtils.clamp(banking * 6, -0.35, 0.35);
    this.lastHeading = state.heading;

    const thrusting = this.lastThrust > 0.05;
    this.flame.visible = thrusting;
    if (thrusting) {
      const s = 0.7 + Math.random() * 0.5;
      this.flame.scale.set(s, s, 0.8 + Math.random() * 0.7);
      this.flameGlow.material.opacity = 0.5 + Math.random() * 0.3;
      this.emitParticles(state, dt);
    } else {
      this.flameGlow.material.opacity = 0;
    }
    this.updateParticles(dt);

    // chase camera: behind and above the ship, looking ahead
    const cam = this.world.camera;
    const backX = Math.sin(state.heading) * 34;
    const backZ = Math.cos(state.heading) * 34;
    const targetPos = new THREE.Vector3(state.pos.x + backX, 17 + bob * 0.4, state.pos.z + backZ);
    cam.position.lerp(targetPos, 1 - Math.pow(0.0001, dt));
    const lookX = state.pos.x - Math.sin(state.heading) * 40;
    const lookZ = state.pos.z - Math.cos(state.heading) * 40;
    cam.lookAt(lookX, 1.5, lookZ);

    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt * 4;
        t.line.material.opacity = Math.max(0, t.life);
      }
    }
  }

  emitParticles(state, dt) {
    const n = Math.max(1, Math.floor(dt * 90));
    for (let i = 0; i < n; i++) {
      const idx = this.pIndex;
      this.pIndex = (this.pIndex + 1) % 90;
      const bx = Math.sin(state.heading);
      const bz = Math.cos(state.heading);
      this.pPos[idx * 3] = state.pos.x + bx * 10 + (Math.random() - 0.5) * 3;
      this.pPos[idx * 3 + 1] = (Math.random() - 0.5) * 2;
      this.pPos[idx * 3 + 2] = state.pos.z + bz * 10 + (Math.random() - 0.5) * 3;
      this.pLife[idx] = 0.5 + Math.random() * 0.4;
    }
  }

  updateParticles(dt) {
    for (let i = 0; i < 90; i++) {
      if (this.pLife[i] > 0) {
        this.pLife[i] -= dt;
        if (this.pLife[i] <= 0) this.pPos[i * 3 + 1] = 99999;
      }
    }
    this.pGeo.attributes.position.needsUpdate = true;
  }

  fireTracer(from, to) {
    const t = this.tracers[this.tracerIndex];
    this.tracerIndex = (this.tracerIndex + 1) % this.tracers.length;
    const arr = t.line.geometry.attributes.position.array;
    arr[0] = from.x; arr[1] = from.y; arr[2] = from.z;
    arr[3] = to.x; arr[4] = to.y; arr[5] = to.z;
    t.line.geometry.attributes.position.needsUpdate = true;
    t.life = 1;
    t.line.material.opacity = 1;
  }
}

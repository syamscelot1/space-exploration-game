// STARFALL FRONTIER — world.js
// One job: build the 3D Veyra Reach — star, planets, moons, stations, the
// derelict, the anomaly, the asteroid belt, stars and nebulae — and keep
// the orbits turning. Planet textures are painted procedurally on canvases
// at load: no image files, no network.

import { STAR, BODIES, STATIONS, WRECK, ANOMALY, BELT } from './config.js';

const THREE = window.THREE;

function canvasTexture(w, h, painter) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  painter(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function rand(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hexCss(hex) {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

function shade(hex, f) {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((hex >> 8) & 255) * f));
  const b = Math.min(255, Math.round((hex & 255) * f));
  return `rgb(${r},${g},${b})`;
}

/** Paint a planet surface: bands, blotches and craters per type. */
function paintPlanet(def) {
  return canvasTexture(512, 256, (ctx, w, h) => {
    const rnd = rand(def.dist * 7 + def.radius);
    ctx.fillStyle = hexCss(def.color);
    ctx.fillRect(0, 0, w, h);
    if (def.texture === 'gas') {
      for (let i = 0; i < 26; i++) {
        const y = rnd() * h;
        ctx.fillStyle = shade(def.color, 0.7 + rnd() * 0.7);
        ctx.globalAlpha = 0.35 + rnd() * 0.4;
        ctx.fillRect(0, y, w, 4 + rnd() * 18);
      }
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = shade(def.accent, 0.9);
      ctx.beginPath();
      ctx.ellipse(w * 0.68, h * 0.62, 34, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (def.texture === 'ocean') {
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = shade(def.accent, 0.8 + rnd() * 0.5);
        ctx.globalAlpha = 0.25 + rnd() * 0.45;
        ctx.beginPath();
        ctx.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 42, 5 + rnd() * 18, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = '#e8f4ff';
        ctx.globalAlpha = 0.5 + rnd() * 0.4;
        ctx.beginPath();
        ctx.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 30, 4 + rnd() * 10, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillRect(0, h - 10, w, 10);
    } else if (def.texture === 'lava') {
      ctx.fillStyle = '#1a0d08';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        ctx.strokeStyle = rnd() > 0.5 ? '#ff5a1f' : '#ffb347';
        ctx.globalAlpha = 0.5 + rnd() * 0.5;
        ctx.lineWidth = 1 + rnd() * 3;
        ctx.beginPath();
        let x = rnd() * w;
        let y = rnd() * h;
        ctx.moveTo(x, y);
        for (let j = 0; j < 5; j++) {
          x += (rnd() - 0.5) * 90;
          y += (rnd() - 0.5) * 40;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      // rocky / crater / ice: blotches + craters
      for (let i = 0; i < 70; i++) {
        ctx.fillStyle = shade(def.color, 0.6 + rnd() * 0.8);
        ctx.globalAlpha = 0.3 + rnd() * 0.4;
        ctx.beginPath();
        ctx.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 36, 4 + rnd() * 22, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 26; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        const r = 3 + rnd() * 11;
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = shade(def.color, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = shade(def.color, 1.3);
        ctx.beginPath();
        ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
}

function glowTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export function createWorld() {
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  scene.fog = new THREE.FogExp2(0x02040a, 0.000016);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 30000);
  camera.position.set(2100, 260, 700);

  // ---- lights: star point light + shadow-casting directional from the star ----
  scene.add(new THREE.AmbientLight(0x334466, 0.55));
  const starLight = new THREE.PointLight(STAR.lightColor, STAR.lightIntensity, 0, 0);
  starLight.position.set(0, 0, 0);
  scene.add(starLight);
  const sunDir = new THREE.DirectionalLight(0xffd9a0, 1.5);
  sunDir.castShadow = true;
  sunDir.shadow.mapSize.set(2048, 2048);
  sunDir.shadow.camera.left = -420;
  sunDir.shadow.camera.right = 420;
  sunDir.shadow.camera.top = 420;
  sunDir.shadow.camera.bottom = -420;
  sunDir.shadow.camera.near = 10;
  sunDir.shadow.camera.far = 2600;
  sunDir.shadow.bias = -0.0004;
  scene.add(sunDir);
  scene.add(sunDir.target);

  const glowTex = glowTexture();

  // ---- the star itself: blazing core + huge glow sprite ----
  const starGroup = new THREE.Group();
  const starMesh = new THREE.Mesh(
    new THREE.SphereGeometry(STAR.radius, 48, 32),
    new THREE.MeshBasicMaterial({ color: STAR.coreColor }),
  );
  starGroup.add(starMesh);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: STAR.color, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  starGlow.scale.set(1500, 1500, 1);
  starGroup.add(starGlow);
  const starHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xff7a3d, transparent: true, opacity: 0.35,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  starHalo.scale.set(3200, 3200, 1);
  starGroup.add(starHalo);
  scene.add(starGroup);

  // ---- background stars + nebulae ----
  const starCount = 3200;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const rndBg = rand(12345);
  const palette = [0xffffff, 0xbfe9ff, 0xffe9c4, 0xffc4c4, 0xc4d4ff];
  for (let i = 0; i < starCount; i++) {
    const r = 9500 + rndBg() * 3500;
    const th = rndBg() * Math.PI * 2;
    const ph = Math.acos(2 * rndBg() - 1);
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph) * 0.6;
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    const c = new THREE.Color(palette[Math.floor(rndBg() * palette.length)]);
    const b = 0.4 + rndBg() * 0.6;
    starCol[i * 3] = c.r * b;
    starCol[i * 3 + 1] = c.g * b;
    starCol[i * 3 + 2] = c.b * b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
    size: 3, map: glowTex, transparent: true, depthWrite: false,
    vertexColors: true, sizeAttenuation: false, fog: false,
  })));
  const nebColors = [0x3a2a7a, 0x0a4a6a, 0x6a1a3a, 0x1a3a6a, 0x4a1a6a];
  const rndNeb = rand(777);
  for (let i = 0; i < 9; i++) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: nebColors[i % nebColors.length], transparent: true,
      opacity: 0.10 + rndNeb() * 0.08, blending: THREE.AdditiveBlending, depthWrite: false, fog: false,
    }));
    const a = rndNeb() * Math.PI * 2;
    const r = 8500 + rndNeb() * 2500;
    spr.position.set(Math.cos(a) * r, (rndNeb() - 0.5) * 3500, Math.sin(a) * r);
    const s = 3500 + rndNeb() * 3500;
    spr.scale.set(s, s * 0.7, 1);
    scene.add(spr);
  }

  // ---- planets & moons ----
  const bodies = new Map();
  for (const def of BODIES) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      map: paintPlanet(def), roughness: def.texture === 'ice' ? 0.35 : 0.9, metalness: 0.05,
      emissive: def.texture === 'lava' ? 0x881100 : 0x000000,
      emissiveIntensity: def.texture === 'lava' ? 0.55 : 0,
      emissiveMap: def.texture === 'lava' ? paintPlanet(def) : null,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(def.radius, 48, 32), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    // atmosphere glow shell
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius * 1.12, 32, 24),
      new THREE.MeshBasicMaterial({
        color: def.accent, transparent: true, opacity: 0.14,
        blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
      }),
    );
    group.add(atmo);
    if (def.id === 'auralis') {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(def.radius * 1.35, def.radius * 2.3, 64),
        new THREE.MeshBasicMaterial({
          color: 0xd8c49a, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false,
        }),
      );
      ring.rotation.x = Math.PI / 2 - 0.35;
      ring.receiveShadow = true;
      group.add(ring);
    }
    // label sprite (name plate floating above the planet)
    const label = makeLabel(def.name, def.accent);
    label.position.y = def.radius + 46;
    group.add(label);
    scene.add(group);
    bodies.set(def.id, { def, group, mesh, label });
  }

  // ---- stations ----
  const stations = new Map();
  for (const def of STATIONS) {
    const group = new THREE.Group();
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 26, 60, 16),
      new THREE.MeshStandardMaterial({ color: 0x8a94a8, roughness: 0.45, metalness: 0.8 }),
    );
    hub.rotation.z = Math.PI / 2;
    hub.castShadow = true;
    group.add(hub);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(52, 7, 12, 40),
      new THREE.MeshStandardMaterial({ color: 0x59f7ff, roughness: 0.3, metalness: 0.6, emissive: 0x0a4a5a, emissiveIntensity: 0.8 }),
    );
    ring.castShadow = true;
    group.add(ring);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(10, 10, 34),
        new THREE.MeshStandardMaterial({ color: 0x6a7488, roughness: 0.5, metalness: 0.7 }),
      );
      const a = (i / 4) * Math.PI * 2;
      arm.position.set(Math.cos(a) * 52, 0, Math.sin(a) * 52);
      arm.rotation.y = -a;
      group.add(arm);
    }
    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0x59f7ff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    beacon.scale.set(90, 90, 1);
    group.add(beacon);
    const label = makeLabel(def.name, 0x59f7ff);
    label.position.y = 90;
    group.add(label);
    scene.add(group);
    stations.set(def.id, { def, group, beacon });
  }

  // ---- the derelict SS Meridian ----
  const wreckGroup = new THREE.Group();
  const wreckMat = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.85, metalness: 0.4 });
  const hullA = new THREE.Mesh(new THREE.CylinderGeometry(14, 18, 90, 10), wreckMat);
  hullA.rotation.z = Math.PI / 2.4;
  hullA.castShadow = true;
  wreckGroup.add(hullA);
  const hullB = new THREE.Mesh(new THREE.CylinderGeometry(10, 12, 55, 10), wreckMat);
  hullB.position.set(48, 14, 22);
  hullB.rotation.z = Math.PI / 1.8;
  hullB.rotation.y = 0.5;
  hullB.castShadow = true;
  wreckGroup.add(hullB);
  const wreckGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffb347, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  wreckGlow.scale.set(60, 60, 1);
  wreckGlow.position.set(10, 8, 0);
  wreckGroup.add(wreckGlow);
  wreckGroup.add(makeLabel('SS MERIDIAN', 0xffb347, 60));
  wreckGroup.position.set(WRECK.x, 0, WRECK.z);
  scene.add(wreckGroup);

  // ---- the Whisper anomaly ----
  const anomalyGroup = new THREE.Group();
  const anomCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(26, 1),
    new THREE.MeshStandardMaterial({
      color: 0x2a0a4a, roughness: 0.2, metalness: 0.9,
      emissive: 0x8a2be2, emissiveIntensity: 1.4,
    }),
  );
  anomalyGroup.add(anomCore);
  const anomRing = new THREE.Mesh(
    new THREE.TorusGeometry(52, 2.5, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xc58cff, transparent: true, opacity: 0.8 }),
  );
  anomRing.rotation.x = Math.PI / 2.3;
  anomalyGroup.add(anomRing);
  const anomGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xc58cff, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  anomGlow.scale.set(260, 260, 1);
  anomalyGroup.add(anomGlow);
  anomalyGroup.add(makeLabel('THE WHISPER', 0xc58cff, 90));
  anomalyGroup.position.set(ANOMALY.x, 0, ANOMALY.z);
  scene.add(anomalyGroup);

  // ---- asteroid belt ----
  const beltGroup = new THREE.Group();
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a6a58, roughness: 0.95, metalness: 0.05 });
  const asteroids = [];
  const rndBelt = rand(4242);
  for (let i = 0; i < BELT.count; i++) {
    const a = rndBelt() * Math.PI * 2;
    const r = BELT.inner + rndBelt() * (BELT.outer - BELT.inner);
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const s = 5 + rndBelt() * 16;
    rock.scale.set(s, s * (0.6 + rndBelt() * 0.7), s);
    rock.position.set(Math.cos(a) * r, (rndBelt() - 0.5) * 90, Math.sin(a) * r);
    rock.rotation.set(rndBelt() * 6, rndBelt() * 6, rndBelt() * 6);
    rock.castShadow = true;
    rock.receiveShadow = true;
    rock.userData.spin = (rndBelt() - 0.5) * 0.4;
    rock.userData.baseY = rock.position.y;
    beltGroup.add(rock);
    asteroids.push(rock);
  }
  // mineable rocks: glowing ore veins
  const mineables = [];
  const oreMat = new THREE.MeshStandardMaterial({
    color: 0x59f7ff, roughness: 0.3, metalness: 0.2, emissive: 0x1a8aff, emissiveIntensity: 1.6,
  });
  for (let i = 0; i < BELT.mineableCount; i++) {
    const rock = asteroids[Math.floor(rndBelt() * asteroids.length)];
    if (rock.userData.mineable) { i--; continue; }
    rock.userData.mineable = true;
    rock.userData.ore = {
      he3: BELT.orePerRock.he3Min + Math.floor(rndBelt() * (BELT.orePerRock.he3Max - BELT.orePerRock.he3Min)),
      ti: BELT.orePerRock.tiMin + Math.floor(rndBelt() * (BELT.orePerRock.tiMax - BELT.orePerRock.tiMin)),
    };
    const vein = new THREE.Mesh(new THREE.OctahedronGeometry(1.6), oreMat);
    vein.position.set(0, rock.scale.y * 0.9, 0);
    rock.add(vein);
    const marker = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: 0x59f7ff, transparent: true, opacity: 0.75,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    marker.scale.set(46, 46, 1);
    marker.position.y = rock.scale.y * 1.6;
    rock.add(marker);
    rock.userData.marker = marker;
    mineables.push(rock);
  }
  scene.add(beltGroup);

  function makeLabel(text, color, y = 0) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 8;
    ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    ctx.fillText(text, 128, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false, fog: false,
    }));
    spr.scale.set(150, 37.5, 1);
    spr.position.y = y;
    return spr;
  }

  // ---- per-frame world update ----
  function update(dt, time, shipPos) {
    starMesh.rotation.y += dt * 0.02;
    const pulse = 1 + Math.sin(time * 0.8) * 0.05;
    starGlow.scale.set(1500 * pulse, 1500 * pulse, 1);
    for (const { def, group, mesh } of bodies.values()) {
      mesh.rotation.y += dt * 0.02;
      const p = bodyPosition(def, time);
      group.position.set(p.x, 0, p.z);
    }
    for (const { def, group, beacon } of stations.values()) {
      const p = bodyPosition(def, time);
      group.position.set(p.x, 0, p.z);
      group.rotation.y += dt * 0.15;
      beacon.material.opacity = 0.55 + Math.sin(time * 3) * 0.35;
    }
    anomCore.rotation.y += dt * 0.6;
    anomCore.rotation.x += dt * 0.23;
    anomRing.rotation.z += dt * 0.4;
    const ap = 1 + Math.sin(time * 2.2) * 0.18;
    anomGlow.scale.set(260 * ap, 260 * ap, 1);
    wreckGlow.material.opacity = 0.4 + (Math.sin(time * 1.4) > 0.7 ? 0.5 : 0);
    for (const rock of asteroids) {
      rock.rotation.y += rock.userData.spin * dt;
      rock.rotation.x += rock.userData.spin * 0.6 * dt;
    }
    // shadow light follows the ship, shining from the star
    if (shipPos) {
      const dx = shipPos.x;
      const dz = shipPos.z;
      const len = Math.hypot(dx, dz) || 1;
      sunDir.position.set((dx / len) * 900, 500, (dz / len) * 900);
      sunDir.target.position.set(shipPos.x, 0, shipPos.z);
    }
  }

  return {
    scene, camera, renderer, bodies, stations, wreckGroup, anomalyGroup,
    asteroids, mineables, starGroup, update, glowTex,
  };
}

/** Current world position of an orbiting body (or station) at time `t` (seconds). */
export function bodyPosition(def, t) {
  const a = def.angle + def.orbitSpeed * t;
  if (def.parent) {
    const parent = BODIES.find((b) => b.id === def.parent);
    const pa = parent.angle + parent.orbitSpeed * t;
    return {
      x: Math.cos(pa) * parent.dist + Math.cos(a) * def.dist,
      z: Math.sin(pa) * parent.dist + Math.sin(a) * def.dist,
    };
  }
  return { x: Math.cos(a) * def.dist, z: Math.sin(a) * def.dist };
}

/** Distance from a point to a body (centre to centre, minus body radius). */
export function surfaceDistance(def, t, x, z) {
  const p = bodyPosition(def, t);
  return Math.hypot(x - p.x, z - p.z) - def.radius;
}

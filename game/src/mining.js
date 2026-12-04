// STARFALL FRONTIER — mining.js
// One job: asteroid mining. Hold E near a glowing ore rock and the laser
// strips it: Helium-3 and Titanium flow into the cargo hold, and during
// mission 3 they count toward the ore run.

export class Miner {
  constructor(world) {
    this.world = world;
    this.beam = null;
    this.tickAcc = 0;
    // the mining beam: a glowing cylinder stretched ship -> rock while mining
    const geo = new window.THREE.CylinderGeometry(0.7, 1.6, 1, 8, 1, true);
    this.beam = new window.THREE.Mesh(geo, new window.THREE.MeshBasicMaterial({
      color: 0xffc46b, transparent: true, opacity: 0.85,
      blending: window.THREE.AdditiveBlending, depthWrite: false, side: window.THREE.DoubleSide,
    }));
    this.beam.visible = false;
    world.scene.add(this.beam);
  }

  /** Nearest mineable rock with ore left, inside mining range. */
  nearestRock(state) {
    let best = null;
    let bestD = 170;
    for (const rock of this.world.mineables) {
      if (!rock.userData.ore || (rock.userData.ore.he3 <= 0 && rock.userData.ore.ti <= 0)) continue;
      const d = Math.hypot(state.pos.x - rock.position.x, state.pos.z - rock.position.z);
      if (d < bestD) {
        bestD = d;
        best = rock;
      }
    }
    return best ? { rock: best, dist: bestD } : null;
  }

  /** Step mining. Returns a mined event or null. */
  step(state, input, dt, hooks) {
    const found = this.nearestRock(state);
    if (state.screen !== 'playing' || !found || !input.interacting()) {
      if (state.mineTarget) {
        state.mineTarget = null;
        state.mineProgress = 0;
        this.beam.visible = false;
      }
      return null;
    }
    state.mineTarget = found.rock.uuid;
    // mining is fast: a rock yields ~2 units per second of beam time
    state.mineProgress += dt;
    this.showBeam(state, found.rock);
    this.tickAcc += dt;
    if (this.tickAcc > 0.22) {
      this.tickAcc = 0;
      hooks.audio.mineTick();
    }
    if (state.mineProgress >= 0.5) {
      state.mineProgress = 0;
      const ore = found.rock.userData.ore;
      let gained = { he3: 0, ti: 0 };
      if (ore.he3 > 0) {
        const take = Math.min(2, ore.he3);
        ore.he3 -= take;
        gained.he3 = take;
      }
      if (ore.ti > 0) {
        const take = Math.min(2, ore.ti);
        ore.ti -= take;
        gained.ti = take;
      }
      state.res.he3 += gained.he3;
      state.res.ti += gained.ti;
      state.minedTotal += gained.he3 + gained.ti;
      if (state.missionIndex === 2) state.missionTi += gained.ti;
      if (ore.he3 <= 0 && ore.ti <= 0) {
        found.rock.userData.marker.visible = false;
        found.rock.children.forEach((c) => {
          if (c.geometry && c.geometry.type === 'OctahedronGeometry') c.visible = false;
        });
        hooks.toast('⛏ ROCK DEPLETED — find another glowing asteroid', 'good');
      }
      return { gained, rock: found.rock };
    }
    return null;
  }

  showBeam(state, rock) {
    const from = new window.THREE.Vector3(state.pos.x, 0, state.pos.z);
    const to = new window.THREE.Vector3(rock.position.x, rock.position.y, rock.position.z);
    const mid = from.clone().add(to).multiplyScalar(0.5);
    const len = from.distanceTo(to);
    this.beam.position.copy(mid);
    this.beam.scale.set(1, len, 1);
    this.beam.lookAt(to.x, to.y, to.z);
    this.beam.rotateX(Math.PI / 2);
    this.beam.visible = true;
  }

  hideBeam() {
    this.beam.visible = false;
  }
}

// STARFALL FRONTIER — upgrades.js
// One job: the station dock. Refuel, repair, refine Helium-3 into fuel,
// and the four upgrade tracks — each bought with resources, each level
// visibly changing the ship. The dock panel is DOM; this module owns it.

import { UPGRADES, ECONOMY } from './config.js';
import { canAfford, payCost, formatReward, applyUpgradeCaps } from './state.js';

export class Dock {
  constructor(hooks) {
    this.hooks = hooks; // {state, audio, toast, onUndock, onBuy}
    this.overlay = document.getElementById('dock-overlay');
    this.titleEl = document.getElementById('dock-title');
    this.subEl = document.getElementById('dock-sub');
    this.listEl = document.getElementById('upgrade-list');
    document.getElementById('btn-refuel').addEventListener('click', () => this.refuel());
    document.getElementById('btn-repair').addEventListener('click', () => this.repair());
    document.getElementById('btn-refine').addEventListener('click', () => this.refine());
    document.getElementById('dock-close').addEventListener('click', () => this.close());
  }

  open(stationName) {
    const state = this.hooks.state;
    state.screen = 'docked';
    this.titleEl.textContent = `${stationName.toUpperCase()} STATION`;
    this.subEl.textContent = 'Docked · services available · E or UNDOCK to leave';
    this.overlay.classList.remove('hidden');
    this.refresh();
    this.hooks.audio.dock();
  }

  close() {
    const state = this.hooks.state;
    this.overlay.classList.add('hidden');
    // Mission checks run while dockedAt still names the station (m3/m7
    // complete on docking), then the ship leaves.
    this.hooks.onUndock();
    state.dockedAt = null;
    state.screen = 'playing';
  }

  refresh() {
    const state = this.hooks.state;
    const fuelMissing = Math.ceil(state.tankMax - state.fuel);
    const fuelCost = Math.ceil(fuelMissing / 25) * ECONOMY.refuelPer25;
    document.getElementById('fuel-cost').textContent = fuelMissing <= 0 ? 'FULL' : `${fuelCost} CR`;
    document.getElementById('btn-refuel').disabled = fuelMissing <= 0 || state.res.cr < fuelCost;
    const hullMissing = Math.ceil(100 - state.hull);
    const repairCost = Math.ceil(hullMissing / 10) * ECONOMY.repairPer10;
    document.getElementById('repair-cost').textContent = hullMissing <= 0 ? 'FULL' : `${repairCost} CR`;
    document.getElementById('btn-repair').disabled = hullMissing <= 0 || state.res.cr < repairCost;
    document.getElementById('btn-refine').disabled = state.res.he3 < ECONOMY.refineHe3 || state.fuel >= state.tankMax;
    this.renderUpgrades();
  }

  renderUpgrades() {
    const state = this.hooks.state;
    this.listEl.innerHTML = '';
    for (const up of UPGRADES) {
      const lvl = state.upgrades[up.id];
      const row = document.createElement('div');
      row.className = 'upgrade-row';
      const maxed = lvl >= up.max;
      const cost = maxed ? null : up.cost(lvl);
      const afford = cost ? canAfford(state, cost) : false;
      row.innerHTML = `
        <div class="up-name">${up.name}</div>
        <div class="up-desc">${up.desc}</div>
        <div class="up-foot">
          <span class="up-level">${'●'.repeat(lvl)}${'○'.repeat(up.max - lvl)} LV ${lvl}/${up.max}</span>
          <span class="up-cost">${maxed ? 'MAXED OUT' : formatReward(cost)}</span>
          <button class="btn" ${maxed || !afford ? 'disabled' : ''}>BUY</button>
        </div>`;
      const btn = row.querySelector('button');
      btn.addEventListener('click', () => this.buy(up));
      this.listEl.appendChild(row);
    }
  }

  refuel() {
    const state = this.hooks.state;
    const fuelMissing = Math.ceil(state.tankMax - state.fuel);
    const cost = Math.ceil(fuelMissing / 25) * ECONOMY.refuelPer25;
    if (fuelMissing <= 0 || state.res.cr < cost) {
      this.hooks.audio.error();
      return;
    }
    state.res.cr -= cost;
    state.fuel = state.tankMax;
    this.hooks.audio.upgrade();
    this.hooks.toast(`⛽ REFUELLED TO ${Math.round(state.fuel)} · −${cost} CR`, 'good');
    this.refresh();
  }

  repair() {
    const state = this.hooks.state;
    const hullMissing = Math.ceil(100 - state.hull);
    const cost = Math.ceil(hullMissing / 10) * ECONOMY.repairPer10;
    if (hullMissing <= 0 || state.res.cr < cost) {
      this.hooks.audio.error();
      return;
    }
    state.res.cr -= cost;
    state.hull = 100;
    this.hooks.audio.upgrade();
    this.hooks.toast(`🔧 HULL REPAIRED TO 100 · −${cost} CR`, 'good');
    this.refresh();
  }

  refine() {
    const state = this.hooks.state;
    if (state.res.he3 < ECONOMY.refineHe3 || state.fuel >= state.tankMax) {
      this.hooks.audio.error();
      return;
    }
    state.res.he3 -= ECONOMY.refineHe3;
    state.fuel = Math.min(state.tankMax, state.fuel + ECONOMY.refineFuel);
    this.hooks.audio.upgrade();
    this.hooks.toast(`⚗ REFINED 10 He-3 → +40 FUEL`, 'good');
    this.refresh();
  }

  buy(up) {
    const state = this.hooks.state;
    const lvl = state.upgrades[up.id];
    if (lvl >= up.max) return;
    const cost = up.cost(lvl);
    if (!canAfford(state, cost)) {
      this.hooks.audio.error();
      this.hooks.toast('Not enough resources for that upgrade.', '');
      return;
    }
    payCost(state, cost);
    state.upgrades[up.id] = lvl + 1;
    applyUpgradeCaps(state);
    this.hooks.audio.upgrade();
    this.hooks.toast(`⬆ ${up.name} → LV ${lvl + 1}`, 'good');
    this.hooks.onBuy(up);
    this.refresh();
  }
}

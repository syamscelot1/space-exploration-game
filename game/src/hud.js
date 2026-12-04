// STARFALL FRONTIER — hud.js
// One job: everything drawn in DOM over the 3D view — the ship bars, the
// resource figures, the mission tracker, the discovery log, the clock, the
// context prompt, toasts, and the title / pause / help / end screens.

import { LOG_EMPTY_TEXT } from './config.js';
import { currentMission, missionProgressText } from './missions.js';

export class HUD {
  constructor(hooks) {
    this.hooks = hooks; // {state, onStart, onContinue, onResume, onRestart, onHelp, onAgain, onMute}
    this.el = {
      fuel: document.getElementById('bar-fuel'),
      hull: document.getElementById('bar-hull'),
      shield: document.getElementById('bar-shield'),
      numFuel: document.getElementById('num-fuel'),
      numHull: document.getElementById('num-hull'),
      numShield: document.getElementById('num-shield'),
      speed: document.getElementById('num-speed'),
      dist: document.getElementById('num-dist'),
      missionCount: document.getElementById('mission-count'),
      missionName: document.getElementById('mission-name'),
      missionDesc: document.getElementById('mission-desc'),
      missionProgress: document.getElementById('mission-progress'),
      he3: document.getElementById('res-he3'),
      ti: document.getElementById('res-ti'),
      art: document.getElementById('res-art'),
      cr: document.getElementById('res-cr'),
      sol: document.getElementById('num-sol'),
      clock: document.getElementById('num-clock'),
      storm: document.getElementById('storm-line'),
      logList: document.getElementById('log-list'),
      logCount: document.getElementById('log-count'),
      prompt: document.getElementById('context-prompt'),
      scanRing: document.getElementById('scan-ring'),
      scanFill: document.getElementById('scan-ring-fill'),
      scanLabel: document.getElementById('scan-ring-label'),
      toasts: document.getElementById('toast-list'),
      stormBanner: document.getElementById('storm-banner'),
    };
    this.lastLogLength = -1;
    this.lastLogFirst = null;
    this.bindButtons();
  }

  bindButtons() {
    const h = this.hooks;
    document.getElementById('btn-start').addEventListener('click', () => h.onStart());
    document.getElementById('btn-continue').addEventListener('click', () => h.onContinue());
    document.getElementById('btn-resume').addEventListener('click', () => h.onResume());
    document.getElementById('btn-restart').addEventListener('click', () => h.onRestart());
    document.getElementById('btn-help').addEventListener('click', () => h.onHelp());
    document.getElementById('btn-help-close').addEventListener('click', () => h.onHelpClose());
    document.getElementById('btn-again').addEventListener('click', () => h.onAgain());
    document.getElementById('btn-mute').addEventListener('click', () => h.onMute());
  }

  show(screen) {
    for (const id of ['title-overlay', 'pause-overlay', 'help-overlay', 'end-overlay']) {
      document.getElementById(id).classList.add('hidden');
    }
    if (screen === 'title') document.getElementById('title-overlay').classList.remove('hidden');
    else if (screen === 'paused') document.getElementById('pause-overlay').classList.remove('hidden');
    else if (screen === 'help') document.getElementById('help-overlay').classList.remove('hidden');
    else if (screen === 'over' || screen === 'win') document.getElementById('end-overlay').classList.remove('hidden');
  }

  setContinueVisible(visible, sol) {
    const btn = document.getElementById('btn-continue');
    btn.classList.toggle('hidden', !visible);
    if (visible) document.getElementById('continue-sol').textContent = sol;
  }

  setEnd(win, title, sub, statsHtml) {
    document.getElementById('end-title').textContent = title;
    document.getElementById('end-sub').textContent = sub;
    document.getElementById('end-stats').innerHTML = statsHtml;
  }

  toast(text, kind) {
    const div = document.createElement('div');
    div.className = `toast${kind === 'good' ? ' good' : ''}`;
    div.textContent = text;
    this.el.toasts.appendChild(div);
    while (this.el.toasts.children.length > 3) this.el.toasts.removeChild(this.el.toasts.firstChild);
    setTimeout(() => {
      if (div.parentNode) div.parentNode.removeChild(div);
    }, 5200);
  }

  /** Full HUD refresh, called every frame (cheap DOM writes only on change). */
  update(state, speed, nearestName) {
    const setW = (el, pct) => {
      const v = `${Math.max(0, Math.min(100, Math.round(pct)))}%`;
      if (el.style.width !== v) el.style.width = v;
    };
    setW(this.el.fuel, (state.fuel / state.tankMax) * 100);
    setW(this.el.hull, state.hull);
    setW(this.el.shield, (state.shield / state.shieldMax) * 100);
    this.setText(this.el.numFuel, Math.round(state.fuel));
    this.setText(this.el.numHull, Math.round(state.hull));
    this.setText(this.el.numShield, Math.round(state.shield));
    this.setText(this.el.speed, Math.round(speed));
    this.setText(this.el.dist, nearestName || '—');
    this.setText(this.el.he3, state.res.he3);
    this.setText(this.el.ti, state.res.ti);
    this.setText(this.el.art, state.res.art);
    this.setText(this.el.cr, state.res.cr.toLocaleString());
    this.setText(this.el.sol, state.sol);
    const hh = String(Math.floor(state.clockMin / 60) % 24).padStart(2, '0');
    const mm = String(Math.floor(state.clockMin % 60)).padStart(2, '0');
    this.setText(this.el.clock, `${hh}:${mm}`);

    const m = currentMission(state);
    if (m) {
      this.setText(this.el.missionCount, `${state.missionIndex + 1} / 7`);
      this.setText(this.el.missionName, m.name);
      this.setText(this.el.missionDesc, m.desc);
      this.setText(this.el.missionProgress, missionProgressText(state));
    } else {
      this.setText(this.el.missionCount, '7 / 7');
      this.setText(this.el.missionName, 'EXPEDITION COMPLETE');
      this.setText(this.el.missionDesc, 'The Whisper is answered. The Reach is charted.');
      this.setText(this.el.missionProgress, 'All missions complete');
    }

    const stormText =
      state.storm === 'active' ? '☀ STORM ACTIVE' : state.storm === 'warn' ? '⚠ STORM INCOMING' : 'CALM';
    this.setText(this.el.storm, stormText);
    this.el.stormBanner.classList.toggle('hidden', state.storm !== 'active');

    this.renderLog(state);
    this.renderScan(state);
  }

  setText(el, value) {
    const v = String(value);
    if (el.textContent !== v) el.textContent = v;
  }

  renderLog(state) {
    if (state.log.length === this.lastLogLength && state.log[0] === this.lastLogFirst) return;
    this.lastLogLength = state.log.length;
    this.lastLogFirst = state.log[0] || null;
    this.setText(this.el.logCount, `${state.discoveries} found`);
    this.el.logList.innerHTML = '';
    if (state.log.length === 0) {
      const div = document.createElement('div');
      div.className = 'log-empty';
      div.textContent = LOG_EMPTY_TEXT;
      this.el.logList.appendChild(div);
      return;
    }
    for (const entry of state.log.slice(0, 6)) {
      const div = document.createElement('div');
      div.className = `log-entry${entry.kind === 'artifact' ? ' artifact' : entry.kind === 'mission' ? ' mission' : ''}`;
      const title = document.createElement('div');
      title.className = 'log-title';
      title.textContent = entry.title;
      const text = document.createElement('div');
      text.className = 'log-text';
      text.textContent = entry.text;
      div.appendChild(title);
      div.appendChild(text);
      if (entry.reward) {
        const rw = document.createElement('div');
        rw.className = 'log-reward';
        rw.textContent = entry.reward;
        div.appendChild(rw);
      }
      this.el.logList.appendChild(div);
    }
  }

  renderScan(state) {
    if (state.scanTarget && state.scanProgress > 0) {
      this.el.scanRing.classList.add('active');
      this.el.scanFill.style.width = `${Math.round(state.scanProgress * 100)}%`;
      this.setText(this.el.scanLabel, 'SCANNING…');
    } else if (state.mineTarget && state.mineProgress > 0) {
      this.el.scanRing.classList.add('active');
      this.el.scanFill.style.width = `${Math.round(state.mineProgress * 200)}%`;
      this.setText(this.el.scanLabel, 'MINING…');
    } else {
      this.el.scanRing.classList.remove('active');
    }
  }

  setPrompt(text) {
    this.setText(this.el.prompt, text || '');
  }
}

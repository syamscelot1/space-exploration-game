// STARFALL FRONTIER — starmap.js
// One job: the map. One 2D canvas, two sizes: the small live minimap in the
// HUD corner and the full star map overlay (M). Both draw the same picture —
// star, orbits, planets, stations, belt, wreck, anomaly, ship and target —
// top-down, so the pilot can plan a route that spends fuel wisely.

import { BODIES, STATIONS, WRECK, ANOMALY, BELT } from './config.js';
import { bodyPosition } from './world.js';
import { currentMission } from './missions.js';

const WORLD_R = 6200;

function drawSystem(ctx, w, h, state, time, world, missionTarget) {
  const cx = w / 2;
  const cy = h / 2;
  const scale = Math.min(w, h) / (WORLD_R * 2 + 300);
  const X = (x) => cx + x * scale;
  const Y = (z) => cy + z * scale;
  const labelSize = Math.min(w, h);
  ctx.clearRect(0, 0, w, h);

  // belt ring
  ctx.strokeStyle = 'rgba(150,130,100,0.35)';
  ctx.lineWidth = Math.max(2, (BELT.outer - BELT.inner) * scale);
  ctx.beginPath();
  ctx.arc(cx, cy, ((BELT.inner + BELT.outer) / 2) * scale, 0, Math.PI * 2);
  ctx.stroke();

  // orbit rings
  ctx.strokeStyle = 'rgba(89,247,255,0.18)';
  ctx.lineWidth = 1;
  const seen = new Set();
  for (const def of BODIES) {
    if (def.parent || seen.has(def.dist)) continue;
    seen.add(def.dist);
    ctx.beginPath();
    ctx.arc(cx, cy, def.dist * scale, 0, Math.PI * 2);
    ctx.stroke();
  }

  // star
  const starR = Math.max(5, 190 * scale);
  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, starR * 3);
  grad.addColorStop(0, 'rgba(255,200,100,0.95)');
  grad.addColorStop(0.4, 'rgba(255,140,50,0.45)');
  grad.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, starR * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(cx, cy, starR, 0, Math.PI * 2);
  ctx.fill();

  const drawDot = (x, z, r, color, label, scanned) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(X(x), Y(z), Math.max(2.5, r), 0, Math.PI * 2);
    ctx.fill();
    if (scanned) {
      ctx.strokeStyle = '#59f7ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(X(x), Y(z), Math.max(4.5, r + 2.5), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (label && labelSize > 300) {
      ctx.fillStyle = '#dfeaff';
      ctx.font = 'bold 13px Arial';
      ctx.fillText(label, X(x) + 8, Y(z) + 4);
    }
  };

  for (const def of BODIES) {
    const p = bodyPosition(def, time);
    const scanned = state.scanned.has(def.id);
    drawDot(p.x, p.z, def.kind === 'moon' ? 3 : 6, `#${def.color.toString(16).padStart(6, '0')}`, def.name, scanned);
  }
  for (const def of STATIONS) {
    const p = bodyPosition(def, time);
    const scanned = state.scanned.has(def.id);
    ctx.fillStyle = '#59f7ff';
    ctx.save();
    ctx.translate(X(p.x), Y(p.z));
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
    if (scanned) {
      ctx.strokeStyle = '#59f7ff';
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.z), 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (labelSize > 300) {
      ctx.fillStyle = '#dfeaff';
      ctx.font = 'bold 13px Arial';
      ctx.fillText(def.name, X(p.x) + 10, Y(p.z) + 4);
    }
  }
  // wreck + anomaly
  drawDot(WRECK.x, WRECK.z, 5, '#ffb347', labelSize > 300 ? 'SS Meridian' : null, state.scanned.has('meridian'));
  drawDot(ANOMALY.x, ANOMALY.z, 5, '#c58cff', labelSize > 300 ? 'The Whisper' : null, state.scanned.has('whisper'));

  // mission target marker
  if (missionTarget) {
    const tp = missionTargetPos(missionTarget, state, time, world);
    if (tp) {
      const pulse = 1 + Math.sin(time * 4) * 0.25;
      ctx.strokeStyle = '#ffd76b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(X(tp.x), Y(tp.z), 14 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd76b';
      ctx.beginPath();
      ctx.moveTo(X(tp.x), Y(tp.z) - 20 * pulse);
      ctx.lineTo(X(tp.x) - 5, Y(tp.z) - 30 * pulse);
      ctx.lineTo(X(tp.x) + 5, Y(tp.z) - 30 * pulse);
      ctx.closePath();
      ctx.fill();
    }
  }

  // the ship
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(X(state.pos.x), Y(state.pos.z));
  ctx.rotate(-state.heading + Math.PI);
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(6, 7);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function missionTargetPos(targetId, state, time, world) {
  if (targetId === 'belt') return { x: 3100, z: 600 };
  const body = BODIES.find((b) => b.id === targetId);
  if (body) return bodyPosition(body, time);
  const station = STATIONS.find((s) => s.id === targetId);
  if (station) return bodyPosition(station, time);
  if (targetId === 'meridian') return { x: WRECK.x, z: WRECK.z };
  if (targetId === 'whisper') return { x: ANOMALY.x, z: ANOMALY.z };
  return null;
}

export class StarMap {
  constructor() {
    this.overlay = document.getElementById('starmap-overlay');
    this.canvas = document.getElementById('starmap');
    this.ctx = this.canvas.getContext('2d');
    this.foot = document.getElementById('starmap-foot');
    this.mini = document.getElementById('minimap');
    this.miniCtx = this.mini.getContext('2d');
    document.getElementById('starmap-close').addEventListener('click', () => this.toggle(false));
  }

  toggle(open, state, time, world) {
    if (open === undefined) open = this.overlay.classList.contains('hidden');
    if (open) {
      this.overlay.classList.remove('hidden');
      if (state && time !== undefined) this.renderFull(state, time, world);
    } else {
      this.overlay.classList.add('hidden');
    }
    return open;
  }

  isOpen() {
    return !this.overlay.classList.contains('hidden');
  }

  renderFull(state, time, world) {
    const m = currentMission(state);
    const target = m ? m.target : null;
    drawSystem(this.ctx, this.canvas.width, this.canvas.height, state, time, world, target);
    if (m) {
      this.foot.innerHTML = `<b style="color:#ffd76b">◈ ${m.name}</b> — ${m.desc} &nbsp;·&nbsp; <span style="color:#8fa3c8">Scanned: ${state.discoveries} · Missions: ${state.missionsDone}/7 · Distance flown: ${Math.round(state.distanceFlown).toLocaleString()} u</span>`;
    } else {
      this.foot.innerHTML = `<b style="color:#59f7ff">✦ ALL MISSIONS COMPLETE</b> — the Reach is charted. Fly anywhere. The stars are yours.`;
    }
  }

  renderMini(state, time, world) {
    const m = currentMission(state);
    drawSystem(this.miniCtx, this.mini.width, this.mini.height, state, time, world, m ? m.target : null);
  }
}

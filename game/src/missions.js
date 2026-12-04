// STARFALL FRONTIER — missions.js
// One job: the 7-mission story chain. Each mission names a target, watches
// the state for its completion, and pays its reward with a fanfare when the
// pilot finishes it. Missions are checked after every discovery, mine, kill
// and docking.

import { MISSIONS, MISSION_REWARD } from './config.js';
import { addReward, formatReward } from './state.js';
import { addLogEntry } from './scan.js';

export function currentMission(state) {
  return MISSIONS[state.missionIndex] || null;
}

export function missionProgressText(state) {
  const m = currentMission(state);
  return m ? m.progress(state) : 'All missions complete';
}

/**
 * Check whether the current mission is complete. Dock-dependent missions
 * (m3, m7) complete only when `dockedAt` names the right station.
 * Returns the completed mission or null.
 */
export function checkMission(state, hooks) {
  const m = currentMission(state);
  if (!m) return null;
  let done = false;
  switch (m.id) {
    case 'm1': done = state.scanned.has('thale'); break;
    case 'm2': done = state.scanned.has('whisper'); break;
    case 'm3': done = state.missionTi >= 40 && state.dockedAt === 'halcyon'; break;
    case 'm4': done = state.scanned.has('meridian'); break;
    case 'm5': done = state.scanned.has('cinder') && state.stormSeen; break;
    case 'm6': done = state.piratesDown >= 3; break;
    case 'm7': done = state.scanned.has('nyx') && state.dockedAt === 'farlight'; break;
    default: done = false;
  }
  if (!done) return null;

  const reward = { ...MISSION_REWARD };
  addReward(state, reward);
  state.missionsDone += 1;
  state.missionIndex += 1;
  const entry = addLogEntry(
    state,
    `MISSION COMPLETE — ${m.name}`,
    nextBrief(state),
    `Reward: ${formatReward(reward)}`,
    'mission',
  );
  hooks.audio.missionComplete();
  hooks.toast(`◈ MISSION COMPLETE — ${m.name} · ${formatReward(reward)}`, 'good');
  hooks.onMissionComplete(m, entry);
  return m;
}

function nextBrief(state) {
  const m = currentMission(state);
  if (!m) return 'The Whisper is answered. The Reach is charted. The Wayfarer flies home a legend.';
  return `Next: ${m.name} — ${m.desc}`;
}

/** Mission 5's special rule: a storm must have been weathered at least once. */
export function markStormSeen(state) {
  if (!state.stormSeen) state.stormSeen = true;
}

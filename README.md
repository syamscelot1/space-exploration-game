# STARFALL FRONTIER

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/syamscelot1/space-exploration-game/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/syamscelot1/space-exploration-game/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

**STARFALL FRONTIER** — a complete 3D space exploration game for the
[make.fun "Make the best space exploration game" bounty](https://make.fun/c/best-space-exploration-game-20261204-1200).
Pilot the survey ship *SS Wayfarer* across the Veyra Reach star system:
scan planets, mine asteroids, survive solar storms and pirates, run cargo
for the stations, and unravel the Whisper Signal — from the lava world
Cinder out to the ice world Nyx, where the richest finds wait.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```
node serve.ts        # http://localhost:8080
```

No network, no build step. Everything the game loads is a file under `game/`.

| Key | Action |
| --- | --- |
| W / S | Thrust / brake (fuel burns while thrusting) |
| A / D | Turn the ship |
| Mouse click | Fire the mining laser / ship cannon |
| E (hold) | Scan a nearby body, mine a nearby asteroid, dock at a station |
| M | Star map |
| Esc / P | Pause |
| H | Help |
| Speaker button | Mute / unmute sound |

## Systems

- **Flight** — thrust and drift physics with inertia, engine glow, thruster particles.
- **Fuel** — every burn costs Helium-3 fuel; refuel at stations or harvest it from gas-giant moons. Routes are decisions: the far planets pay more because they cost more to reach.
- **Scanning & discovery** — every planet, moon, station, wreck and anomaly can be scanned; each discovery lands in the ship's log with a story entry and a resource reward.
- **Mining** — asteroids carry Titanium and Helium-3; hold E with the laser to strip them.
- **Missions** — 7 chained story missions, from the first scan of Thale to the final run to Nyx and back.
- **Hazards** — the asteroid belt, solar storms from Veyra, and pirate drones that hunt the belt. Hull damage is real; shields and repairs cost resources.
- **Upgrades** — at any station, spend resources on a bigger engine, a larger tank, a deeper scanner and stronger shields.
- **Save / load** — progress autosaves and persists in the browser; continue where you left off.

## Tech

Three.js r149 (vendored as `game/vendor/three.min.js`), ES modules, WebAudio
synthesis for every sound — no audio files, no images, no network. Source is
split into one-job modules under `game/src/`: `config`, `state`, `audio`,
`input`, `world`, `ship`, `scan`, `mining`, `missions`, `hazards`, `upgrades`,
`starmap`, `hud`, `shots`, `main`.

## License

MIT — see [LICENSE](LICENSE).

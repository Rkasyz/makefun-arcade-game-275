[![competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Rkasyz/makefun-arcade-game-275/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Rkasyz/makefun-arcade-game-275/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# LUMEN HARVEST

An original arcade game for the make.fun "best arcade game" bounty
(`best-arcade-game-20261201-2000`). Play it in a desktop browser from static
files — no build step, no network request, no assets to download.

## How to play

Open `game/index.html` (or serve `game/` with any static server) and play:

- **Mouse / Arrow keys / WASD** — steer the skiff
- **Space / Click** — dash (brief speed burst + invulnerability; dashing *through*
  a spike or weaver destroys it for a +25 RISK bonus)
- **P** — pause · **M** — mute · **R** — instant restart

## The game

You pilot a lumen skiff in a falling field of light. Catch **gold motes**
(+10, chained into a combo multiplier up to ×5), chase fast **ember shards**
(+50), grab a rare **golden star** (+150 and +1 life). Dodge **spikes** and,
from wave 3, **weavers** that sweep across the field — each hit costs a life.
A mote that slips past the bottom breaks your combo. Waves escalate: faster
falls, tighter spawns, new hazards. Clear a wave's spawn budget for a bonus.

The HUD shows the score at the top, lives as hearts in the top-left corner,
and the wave number top-right; game over shows the final score, the wave
reached, and the best combo. All art is drawn procedurally on canvas and all
sound is synthesized with WebAudio — the game ships zero media files.

## Files

- `game/index.html` — the page; `game/src/` — one job per file:
  `config.js` (tuning), `random.js` (seeded RNG), `audio.js` (synth SFX +
  music), `input.js` (keyboard + mouse), `entities.js` (spawn kinds +
  movement), `world.js` (rules: score, combo, lives, waves, collisions),
  `render.js` (all drawing + HUD + screens), `main.js` (loop + screens).
- `screenshots/` — 4 real renders of the game's own code in headless Chrome
  (`1-start.jpg` cover, `2-play.jpg`, `3-action.jpg`, `4-end.jpg`), staged
  deterministically with `?shot=start|play|action|end&seed=N`.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## License

MIT — see `LICENSE`.

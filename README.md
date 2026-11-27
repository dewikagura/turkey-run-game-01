[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/dewikagura/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/dewikagura/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# Gobble Dash — The Great Thanksgiving Escape

Tom the turkey wakes to the smell of the oven preheating — and bolts. Run
1500 metres from the farmyard, through the cornfield and the kitchen, to the
woods, while the farmer chases you, carving knives rain down, and the stove
tiles glow hot.

An entry for [make.fun's turkey escape game bounty](https://make.fun/bounty/turkey-run-game-01).

## How to play

Open `game/index.html` in a desktop browser (or serve the `game/` folder
with any static server — no network, no build step, no libraries).

- **← → / A D** — run
- **Space / ↑ / W** — jump (hold for a higher hop)
- **Shift** — dash
- **Hold ↓ / S** — hide in the corn or behind a haystack (the farmer loses you)
- **P** — pause · **M** — mute · **R** — run again

Grab corn (+50), golden feathers (+200) and pumpkin pie (a life back).
Three lives: the farmer's grab, a falling knife or a hot stove tile costs
one. Reach the woods and Tom lives to gobble another day.

## The game

- **Three stages, one escape:** the farmyard, the cornfield (hide in the
  rows), and the kitchen (hot tiles, more knives), then the woods.
- **A farmer with a mind of his own:** he patrols, chases when he spots
  you in the open, searches the last place he saw you, and corners you if
  you dither.
- **Real hazards:** fences and hay bales to jump, mud that slows you, and
  carving knives that telegraph their fall with a shadow first.
- **Fair tuning:** coyote time and jump buffering, a dash with a cooldown,
  a two-second breather after every hit, and a warning flash the moment
  the farmer spots you.
- **All original:** every sprite is drawn in code, every sound is
  synthesized with WebAudio — no borrowed art, music or names.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` with the
  vendored `vendor/makefun-game.ts`.
- `game/` — the playable game: `index.html`, `style.css`, and the source
  under `src/` (config, RNG, input, audio, turkey, farmer, world, render,
  main), one job per file.
- `screenshots/` — four real renders of this game's own code.

## License

MIT — see [LICENSE](LICENSE).

---
Built for make.fun — [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01) · ref `6t1r9fj9`

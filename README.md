# thunderloom
[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/7SteveJohn/thunderloom/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/7SteveJohn/thunderloom/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Thunderloom — weave living storms into stained glass.** Pilot a brass shuttle around a midnight loom. Fence drifting creatures with three pins, hold your nerve through the cinch, and turn each catch into part of a glowing glass mosaic. Original procedural Canvas art and locally synthesised WebAudio; no assets, dependencies, or network access.

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and visit `http://localhost:8080`. The game uses ordered, isolated script modules so opening the local HTML file works as well as serving it.

- **WASD / arrows:** move. **Mouse:** aim. **Left click:** place a pin within 29 units of the shuttle.
- **Three pins:** close a triangle after a visible half-second cinch. Creatures must still be inside when it closes.
- **Right click:** retract the last unfinished pin. **Space:** dash, with a short cooldown.
- **Enter:** begin / reweave after game over. **R:** fresh run. **P / Esc:** pause. **M:** mute.

Raindrops are worth 25, needle squalls 75, scissors 100, and giants 500. Each catch scores the sum of creature values × number caught × combo. Consecutive successful triangles increase the combo from ×1 to ×8; an empty triangle or a scissor cut resets it. Touching a creature costs one of three lives and grants brief invulnerability. Panes settle into harmless decoration. Clear each wave to open the next; every fourth wave contains a giant that requires three distinct triangles. The first two seals weaken it and build the chain; its capture points are awarded only on the third.

Deterministic stills: `?shot=start`, `?shot=play`, `?shot=danger`, `?shot=end`; append `&seed=your-seed` to replay a variation. Each is produced by a fixed-step rehearsal using the real movement, pin, capture, damage and wave rules, then held for capture. Enter leaves a staged scene and begins a clean run.

Package with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` after the real screenshots have been added to `screenshots/`. The packaging script preserves the output mount and calls the unchanged kit dossier builder. Screenshot capture and contest submission are separate from building the game.

Run `npm test` (no install needed) for the fixed-step mechanics, seeded rehearsal checks, Canvas API smoke checks and keyboard/mouse adapter checks. The Canvas smoke checks use a test double; they do not replace visual inspection or a desktop Chrome play-test.

The four capture URLs are frozen scenes sized for a 1280 × 480 viewport. Suggested filenames are `1-play.jpg` (cover), `2-start.jpg`, `3-danger.jpg`, `4-end.jpg`. Capture the unedited browser view, each below 256 KiB, and place those images in `screenshots/`. This source build intentionally does not borrow the starter screenshots or manufacture images when a browser is unavailable.

Licensed under MIT; see LICENSE.

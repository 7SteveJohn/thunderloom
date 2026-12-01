# Thunderloom verification

The game has no build step and no external assets. Open `game/index.html` directly or run `node serve.ts` in an environment that allows localhost listening. Node 22.18 or newer is the target; this workspace provides Node 24.22.1.

## Completed in this build

- `node --check` passes for all nine files in `game/src/`.
- `node --test --test-isolation=none tests/game.test.mjs`: **64 passed, 0 failed**.
- Coverage includes pin reach, spacing and degeneracy; half-second cinch; escaping creatures; real multi-catch scoring; combo cap/reset; scissors cutting during an unfinished stitch and during cinch; three-triangle giants; movement bounds; dash cooldown/shield; collision lives; wave advancement and enemy escalation.
- All four screenshot rehearsals have assertions across ten seeds, plus complete-state deterministic replay checks. The danger composition was additionally exercised across sixty seeds during development.
- The input/loop tests execute the real keyboard and mouse adapters, restart, pause, mute and shot freeze behavior. The renderer is exercised through a Canvas API test double; this checks execution, not pixel appearance.
- Kit `serve.ts` and `vendor/makefun-game.ts` were compared byte for byte against the starter. The anchored LICENSE was preserved.
- Post-first-version revisions improve active enemy consistency in rehearsals, prevent a title click from placing an unwanted pin, bring the danger shot's cutter near the live edge, separate flock silhouettes and vary internal glass junctions.

## Environment limits and remaining desktop checks

`node serve.ts` was run, but this sandbox denies binding `127.0.0.1:8080` with `listen EPERM`. Curl therefore returns no HTTP response (status 000). The page and JavaScript HTTP 200 checks remain to be done where localhost is permitted.

The installed Chromium executables were tried. The managed browser refuses startup without its host WebGL domain policy; the other cached browser exits on a denied Crashpad socket operation. No real screenshot was generated or substituted. Desktop Chrome visual inspection and sound audition remain outstanding.

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` was run. It copies the actual game and invokes the unchanged dossier builder, which correctly refuses because `screenshots/` has no image. **No dossier.json was produced.** This avoids handing off a dossier containing borrowed or fabricated screenshots. Add the separately captured images, then rerun the command. The packager never deletes the output mount, and removes a stale dossier if a new build is refused.

## Repository handoff

The requested `git add -A` was attempted. The environment mounts `.git` read-only and Git refuses to create `.git/index.lock` (`Read-only file system`). No new commit was created, and no push was made. The existing anchor and LICENSE commits remain intact. Once the repository metadata is writable, stage and commit this source, then push `origin master`. This build does not submit to make.fun.

## Desktop handoff

1. Open the title screen, press Enter and play several waves. Check mouse aiming, short-range pin placement, retract, dash, scissors, giant seals, life loss, pause and instant restart. Audition M mute and the pin/cinch/capture/thunder synthesis.
2. Serve with `node serve.ts`; curl `/`, `/style.css`, and every file in `game/src/` and confirm 200 responses.
3. Capture the four frozen URLs in `shots.json` in a 1280 × 480 viewport. Verify top score, lives and wave on every frame. Confirm the eight caught silhouettes and payoff text; danger's giant, approaching scissors, warning and dash; and the complete 048750 / wave 09 / best ×8 ending.
4. Save the actual unedited JPG/PNG browser captures under `screenshots/`, each below 262144 bytes. Use the payoff as `1-play.jpg`. Do not put a `.gitkeep` or the JSON manifest in that directory.
5. Run `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` twice and compare output hashes, including `dossier.json`.

No contest submission is performed by the game or packager.

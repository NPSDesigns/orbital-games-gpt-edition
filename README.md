# Orbital Games · GPT Edition

[Play the public demo](https://npsdesigns.github.io/orbital-games-gpt-edition/)

A three-planet arcade campaign. The original [Finger Flick Orbital Slingshot](https://github.com/NPSDesigns/finger-flick-orbital-slingshot) is separate and unmodified. This game borrows its seeded random generation, pull-to-launch controls, and softened-gravity physics. It does not load the original site, use its saved scores, or use its analytics.

## Fly the campaign

1. **Slingshot:** Pull back and release. Cyan dots indicate an orbit-capture path; gold dots indicate a miss or collision. Graze a gravity well without hitting it for an assist bonus. Touch the destination's orbit ring to engage automatic capture. Fewer attempts and more grazes earn a better slingshot score.
2. **Atmospheric insertion:** Bank into the teal corridor and avoid the debris. Brake reduces velocity and entry angle; dive raises both. Too shallow skips out, while too steep or too hot burns up. You go to the next planet if you miss entry. Better alignment, heat, and hull scores improve your final-stage supplies or accuracy.
3. **Hive run:** Tap a cluster, or drag to inspect the curved preview and release. The globe keeps turning. You get four passes to hit procedurally placed insectoid hives, robot cities, or crystal clusters, depending on the planet. Shots are unlimited: fire as fast as you can aim while the timer runs. Shots already in flight still count when time expires. Your first shot on the final pass is the Corebreaker. A run reaching 88% destruction with the Corebreaker fired fractures the planet. Damage persists across all passes.

### Controls

| | Touch or mouse | Keyboard |
| --- | --- | --- |
| Slingshot | Pull opposite the launch direction, then release | Left/right adjust aim, up/down set power, Space fires |
| Entry | Hold the bank, brake, or dive buttons | Left/right bank, up brakes, down dives; WASD also works |
| Hive run | Tap or drag over the planet | Arrows move the reticle, Space fires |
| Pause | Top pause button | Escape |

Open Pause to restart a mission, toggle aim/entry assist, reduce motion, or reset local progress (confirmation required). Sound starts off and can be toggled anytime. Haptics depend on browser support. A completed mission stores the next planet and the best mission score in local storage. A reload starts at the beginning of the stored mission, not mid-flight. No game accounts, telemetry, or external assets.

## Run locally

Open `index.html` in a modern browser, or run `python -m http.server 8765` from the repo and open `http://localhost:8765`. The game has no build step or runtime dependencies. `core.js` contains deterministic simulation logic, `game.js` contains visuals, input, and state, and `style.css` contains the layout.

## Next playtest

- Check real iPhone Safari touch comfort, readability during entry, and whether the 7.6–9 second pass lengths feel right.
- Consider a dedicated one-shot orbit tutorial and larger, labeled entry warnings if younger players need them.
- The physics are arcade approximations, not an orbital flight or atmospheric simulation. The visuals use a projected canvas globe; there is no full 3D terrain or screen-reader equivalent for spatial aiming.
- No cloud scores or sharing yet. Social scores can wait until after the first playtest.

See [TESTING.md](TESTING.md) for checks and hardware coverage.

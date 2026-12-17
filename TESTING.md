# Playtest verification

- `node tests/core.test.js`: Passed. Known launch vectors capture orbit on all three planets; obstacle collision, missed orbit, successful entry, burn-up, skip-out, hull loss, seeded city placement, rotation-adjusted impact, and persistent damage are covered.
- `python tests/browser.py`: Passed locally in Chromium with an iPhone 13 viewport and actual emulated touch events. Completed Vesper Hive from launch through all four passes and the Corebreaker, verified score and stored progression, entered Ferrum Nine and deliberately failed entry to confirm that the campaign advances, then captured orbit at Prism Crown. Also checked desktop keyboard launch, pause, restart, and clearing progress. No uncaught page errors.
- GitHub Pages: verified the public game returned HTTP 200 and served the released entry point. Opened the live game in a separate Chrome browser, started the campaign, and verified that keyboard input fired the first shot. Public URL: https://npsdesigns.github.io/orbital-games-gpt-edition/.
- Not checked on physical iPhone hardware, native Safari, or an actual vibration motor. The mobile emulator is Chromium, not Safari. Full live-device tuning, motion comfort, and fatigue over repeat play are left for the first playtest.

Run the browser check against a local server or pass the live URL as its first argument. Python Playwright with Chromium is only a test dependency. Set `CHROMIUM` if using a system binary.

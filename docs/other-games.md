# Stackday and Will It Clear?

## Stackday
- **Play it:** https://jr8y64bfd8-stack.github.io/stack-dimes/stackday/
- **Code:** `stackday/index.html`, one file
- Simple daily-challenge stacking game anyone can play. Built Nov 2026, parked since

## Will It Clear? (arcade)
- **Play it:** https://jr8y64bfd8-stack.github.io/stack-dimes/will-it-clear-arcade/
- **Code:** `will-it-clear-arcade/` (`watch.html` is a small-screen version)
- Endless pixel-art guess-the-clearance arcade game
- **Baseline, December 22, 2026**. The connected GitHub account listed only stack-dimes. Standalone willitclear was unavailable. Arcade on Sites was dated December 1 and the original Site November 30. The December 1 copy imported in 13dfd4d was the latest accessible source at main e74a4cf. Source parity remains unverified. Keep the Site separate until its files can be compared.

### Arcade v19

The round generator in `engine.js` picks the signed gap before the guess. Zero fits. Each half inch now equals one logical pixel. `art.js` traces the painted vehicle roof at beam height to locate impact and keeps the roof stationary during judgment. A gold reflection signals a tight pass. The dashed marker shows an inaccurate guess.

Arcade keeps its three hearts, limited peeks and streak multipliers. Results show base points and multiplier alongside the awarded total. Sudden death requires an error of at most one inch. A voided peek is refunded and no longer breaks the no-peek award. Quick Call starts with the truck visible and narrows the possible gaps as its timer shortens. Existing Quick saves retain their recipe. Arcade challenges, Daily Run and Road Trip retain their seeds. The Garage, missions, duel, replay and Watch edition remain available.

`app.js` handles input, rendering transitions and saving. Range changes settle to storage after 120 ms or on release, lock or page exit. `meta.js` owns unlocks and rewards. Sound starts muted. The speaker is the master switch, the note toggles music, and Menu → Play saves separate music and effects percentages across modes. `audio.js` synthesizes the soundtrack and cues locally.

### Release checks

- Run `node tests/clear-engine.mjs` and `python tests/clear-browser.py` from the repo root with Python Playwright and Chromium installed. The browser test serves its own loopback site.
- Serve this folder with `python -m http.server 3000`. Use `/?sw` locally to test offline caching. Update the shell list and cache version in `sw.js` and the HTML version queries on release. An older installation may need a second launch for the new worker to serve its shell.
- On iPhone Safari and Home Screen, test the smallest display and a notched device, rotation, thumb drags, ½″ reads, audio after calls and lock, saved runs, and offline relaunch. Measure frame pacing against 16.7 ms during effects, memory and heat over a long run. Verify Watch taps and text on the intended wrist browser. Chromium emulation cannot establish hardware performance.
- For iOS, bundle this folder separately with Capacitor, mark the bundled document `data-portable`, and use a cloud macOS simulator build. Connect `window.ClearNative.haptic(kind)` in the native wrapper. The browser fallback uses Vibration where supported. Safari on iPhone lacks that API. Verify bundled storage migration and challenge links before release.
- No advertising, purchases or tracking are installed. If approved later, offer optional ads between completed runs only. Keep StoreKit entitlement verification and restore in the native layer, suppress ads for paid users, and review privacy and consent before enabling any SDK.

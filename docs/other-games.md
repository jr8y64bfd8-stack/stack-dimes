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

### Arcade v21

**Cartoon blood** is on by default. Toggle it under Menu → Play. Ordinary impacts under 2″ stay clean. Larger hits use pixel droplets anchored to the original impact and short edge splashes. The pterodactyl burst starts at the bite. Water, ice cream, cement and mud retain their own colors with blood off. Reduced motion skips the camera overlay.

**Night Shift** lives in Menu → Missions. Each local day, earn one stamp and 10 bolts for three calls within 1″, correct Quick Calls or tight clears in completed Beam Rush races. Progress combines across these modes. A voided bridge does not count. Collect stamps on any three days of a Monday–Sunday week for another 50 bolts and the next permanent trail in order, Aurora, Inferno and Ultraviolet. Equip earned trails in the Garage. After all three, the weekly bonus still pays. No purchases or notifications are required.

**Daily Run** offers a 20-bolt bonus for beating yesterday’s score or matching yesterday’s perfect 2,000. The target shows on the Daily card and during play. It requires a saved score from the previous local day. Reopening results never pays twice.

Design references include [Hill Climb Racing 2](https://www.fingersoft.com/games/hill-climb-racing-2/) for weekly challenges, [Crossy Road](https://apps.apple.com/us/app/crossy-road/id924373886) for daily play and collections, and [Subway Surfers](https://apps.apple.com/us/app/subway-surfers/id512939461) for event rewards. The original Night Shift system allows skipped days. Return rates have not been measured. There is no tracking SDK.

### Arcade v20

**Beam Rush** is a separate eight-bridge sprint available from the front screen and Menu → Play. Tap Stop beam or activate the focused button with the keyboard. The marker freezes on the last rendered half-inch step. A top-to-bottom sweep shortens from 2.4 to 1 second over eight bridges. Leaving mid-sprint discards the attempt. Your underlying solo run stays intact.

- Red means a hit for zero. Gold covers flush (150 points) through 1″ (100 points above flush). A wider gap through 2″ earns 50, then 20 above 2″. Consecutive gold stops add 10 more per step. Eight flush stops score 1,480.
- Completing a sprint awards one bolt per clear and one XP per four points, rounded down. Clean Sweep rewards eight clears. Thread the Needle rewards five tight stops in one sprint. The best score and achievements save in the profile.
- The eight lights under the Arcade and Daily HUD track progress toward ×1.5, ×2 and ×3. The next multiplier appears in the instructions after a good call.
- **Midnight Overpass** is an original 32-bar synthwave track at 104 BPM in D minor. Turn on the speaker to hear it. The four levels follow streaks and Beam Rush chains. Track and effects levels are under Menu → Play.
- Scenery uses separate seeded details on cached layers. Wet pavement, textured vehicles and bridge steelwork preserve the collision geometry. Rush uses a live beam without rebuilding the background as its height changes.
- Regression coverage includes all eight sweep speeds, combo payouts and achievements, touch stops, normal and reduced motion, saved best and the stereo intro. On-device checks should include timing at high speed, speaker/headphone balance and heat over several races.

### Arcade foundations (v19)

The round generator in `engine.js` picks the signed gap before the guess. Zero fits. Each half inch now equals one logical pixel. `art.js` traces the painted vehicle roof at beam height to locate impact and keeps the roof stationary during judgment. A gold reflection signals a tight pass. The dashed marker shows an inaccurate guess.

Arcade keeps its three hearts, limited peeks and streak multipliers. Results show base points and multiplier alongside the awarded total. Sudden death requires an error of at most one inch. A voided peek is refunded and no longer breaks the no-peek award. Quick Call starts with the truck visible and narrows the possible gaps as its timer shortens. Existing Quick saves retain their recipe. Arcade challenges, Daily Run and Road Trip retain their seeds. The Garage, missions, duel, replay and Watch edition remain available.

`app.js` handles input, rendering transitions and saving. Range changes settle to storage after 120 ms or on release, lock or page exit. `meta.js` owns unlocks and rewards. Sound starts muted. The speaker is the master switch, the note toggles music, and Menu → Play saves separate music and effects percentages across modes. `audio.js` synthesizes the soundtrack and cues locally.

### Release checks

- Run `node tests/clear-engine.mjs` and `python tests/clear-browser.py` from the repo root with Python Playwright and Chromium installed. The browser test serves its own loopback site.
- Serve this folder with `python -m http.server 3000`. Use `/?sw` locally to test offline caching. Update the shell list and cache version in `sw.js` and the HTML version queries on release. An older installation may need a second launch for the new worker to serve its shell.
- On iPhone Safari and Home Screen, test the smallest display and a notched device, rotation, thumb drags, ½″ reads, audio after calls and lock, saved runs, and offline relaunch. Measure frame pacing against 16.7 ms during effects, memory and heat over a long run. Verify Watch taps and text on the intended wrist browser. Chromium emulation cannot establish hardware performance.
- For iOS, bundle this folder separately with Capacitor, mark the bundled document `data-portable`, and use a cloud macOS simulator build. Connect `window.ClearNative.haptic(kind)` in the native wrapper. The browser fallback uses Vibration where supported. Safari on iPhone lacks that API. Verify bundled storage migration and challenge links before release.
- No advertising, purchases or tracking are installed. If approved later, offer optional ads between completed runs only. Keep StoreKit entitlement verification and restore in the native layer, suppress ads for paid users, and review privacy and consent before enabling any SDK.

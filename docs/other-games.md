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

### Arcade v24: the Full Game (app only)

On branch `will-it-clear-app` until the owner OKs the merge. Rules, scoring, saves and seeds are unchanged, and the web version plays exactly as before.

**What's free**: Arcade and Daily Run. **The Full Game** (one non-consumable purchase, $0.99, product ID `com.willitclear.app.fullgame`) opens Road Trip, Beam Rush, Quick Call and Bridge Duel. Crash Reel and the Garage stay free; bolts are earned, never sold.

**How it works**: `fullgame.js` holds the list of paid modes (`PAID`), the Full Game screen (`#full` in index.html) and the purchase state. `app.js` checks `full.locked(mode)` where each paid mode starts (`startTrip`, `startQuick`, `launchRush`, `launchSide('duel')`) and opens the screen instead, then starts the mode once it's bought. Locked modes get a small lock on the front-screen buttons (`.paid`) and a Full Game button in the menu, with one FULL GAME card at the top of Menu > Play. The purchase state is remembered in `will-it-clear.full` and checked with Apple at every launch: only a refund takes it away, never a bad signal.

**The app side**: `will-it-clear-app/ios/App/App/FullGamePlugin.swift` (StoreKit 2: `status` answers at once from the device, `price` asks the App Store, `buy`, `restore`, and a `change` event for refunds and a parent's late OK). `native.js` passes it to the game as `window.ClearNative.store`.

**The web after launch**: set `STORE_URL` in `fullgame.js` to the App Store link. The web version then shows the same locks with a "Get it on the App Store" link instead of a Buy button. Until then everything stays open on the web.

**Tests**: `python tests/clear-fullgame.py` (a pretend store: locks, price, cancel, no signal, waiting on a parent, unlock, restart, refund, menu, Restore, and the web before and after launch). On GitHub's Mac, `will-it-clear-app/ios-tests/FullGameTests.swift` buys, refunds and waits on a parent's OK against Apple's practice store, pressing the game's own buttons.

### Arcade v23 and the iPhone/iPad app

Live on `main` since 2026-12-23, when the owner said "Put it live". Rules, scoring, saves and seeds are unchanged.

**Pages**: Help, Privacy, Terms and Licenses (`help.html`, `privacy.html`, `terms.html`, `licenses.html`, styled by `pages.css`), linked under the menu's hub links. Maker FW Creates, email fwcreates@icloud.com. Privacy has an Erase button that clears every `will-it-clear.` key, in the app's own storage too. All five are in the offline list (`sw.js`, cache `v23`).

**App-aware game**: `app.js` knows when it runs inside the app (`window.Capacitor`). There it hides the Install button and the Watch link, sends share links to the web address so friends without the app can play, and locks cartoon blood off when the app's age check says the player is under 13 (`window.ClearNative.ageGate`, note under the switch).

**Icon**: AI art made with Higgsfield, picked by the owner ("AI 1"). The web icons (`icon*.png`) now match the app icon. `will-it-clear-app/art/make-icons.py` remakes all of them from the app icon.

**The app**: `will-it-clear-app/` wraps this folder with Capacitor 9 for iPhone (portrait) and iPad (any way up). Its README covers how it's built. The store listing, age rating and privacy answers are in `docs/will-it-clear-store.md`, the screenshots in `will-it-clear-app/store/`. Bundle ID `com.willitclear.app`.

### Arcade v22

80s–90s synthwave all the way through. Rules, scoring, saves and seeds are unchanged. Audit and details: `docs/audits/2026-12-23-claude-will-it-clear.md`.

**Title screen** (`title.js`) shows once per visit: sunset, neon grid, a truck clearing a bridge, PRESS START (or CONTINUE · ROUND n), Sound and Daily Run chips, and the arcade hi-score. Challenge links (`#c-…`) and `?play` skip it. Its art is drawn about 200 pixels across (180 tall on wide screens) and scaled up with square pixels.

**Soundtrack** (`music.js`, all made live, no files): Neon Horizon plays on the title, Laser Rush in Beam Rush, and the tape everywhere else. The tape deck in Menu → Play picks any of the five songs, with Radio (next song after two plays) or Loop. The choice saves in the profile (`tape`, `heard`). Old song engines are released after a switch.

**Sound choice**: a player who never touched a sound button starts with sound on, but the iPhone silent switch still mutes it. Tapping any sound control saves `will-it-clear.sound.v1`, and from then on their choice wins over the switch.

**Neon themes** are Garage items (`kind:'theme'`). `themes.js` holds the palette for the title, the share picture and the Garage previews. `style.css` holds the matching cabinet colors under `html[data-theme]`. Sunset Strip is free; the others cost 150–300 bolts.

**Effects**: scanlines and vignette over the road, a crash glitch (`scene.glitch`), a neon flash on perfect calls and a beat pulse on the cabinet edge. Menu → Play has one switch for them (`profile.crt`). Reduced motion turns off the moving ones.

**Results**: game-over sting, music muffled until the results close, and a 1080×1350 share picture (`card.js`) attached when the device can share files. Awards opens on a High Scores card fed by new profile stats (`calls`, `missTenths`, `longest`, `arcadeBest`). New achievements: Mixtape, Night Stylist, Midnight Driver.

**v22.1**: both settings checkboxes (Cartoon blood, Scanlines) and the Drive animation menu follow the theme's colors. Cache `v22.1`.

**Fonts**: Arcade as before, plus Mr Dafoe (SIL Open Font License, `MrDafoe-OFL.txt`) for the neon script. Ship it unmodified: the license reserves its name, so no subsetting or renaming.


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

- Run `node tests/clear-engine.mjs`, `python tests/clear-browser.py` and `python tests/clear-fullgame.py` from the repo root with Python Playwright and Chromium installed. The browser test serves its own loopback site. It presses START on the title screen first; any new browser test should do the same, or load `?play`.
- Serve this folder with `python -m http.server 3000`. Use `/?sw` locally to test offline caching. Update the shell list and cache version in `sw.js` and the HTML version queries on release. An older installation may need a second launch for the new worker to serve its shell.
- On iPhone Safari and Home Screen, test the smallest display and a notched device, rotation, thumb drags, ½″ reads, audio after calls and lock, saved runs, and offline relaunch. Measure frame pacing against 16.7 ms during effects, memory and heat over a long run. Verify Watch taps and text on the intended wrist browser. Chromium emulation cannot establish hardware performance.
- The iPhone and iPad app (`will-it-clear-app/`) copies this folder in using the `sw.js` file list, so a new file must go in that list or the app won't have it. Its GitHub Mac build plays the opening on a simulated iPhone and iPad after every push that touches this folder. `window.ClearNative.haptic(kind)` is wired to real iPhone vibration there.
- No advertising, purchases or tracking are installed, and the App Store answers say "Data Not Collected". If approved later, offer optional ads between completed runs only. Keep StoreKit entitlement verification and restore in the native layer, suppress ads for paid users, and redo the privacy answers, `privacy.html` and `PrivacyInfo.xcprivacy` before enabling any SDK.

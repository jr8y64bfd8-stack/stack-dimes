# Handoff: read this first

This repo holds four small web games, all plain HTML and JavaScript with no build step. Edit a file, push to `main`, and GitHub Pages updates the play links in about a minute. Test on a real iPhone in Safari: that's where they get played.

Written 2026-12-20 when the work moved over from Claude. Each game's full status is in `docs/`.

## The games

| Game | Folder | Play link | Where it stands |
|---|---|---|---|
| Stack Dimes (TIG welding) | repo root | https://jr8y64bfd8-stack.github.io/stack-dimes/ | Main project. 3D test 9. First one going to the App Store |
| Don't Spook It (hold-still) | `dont-spook-it/` | https://jr8y64bfd8-stack.github.io/stack-dimes/dont-spook-it/ | Playable, with day rounds and five nights. The day and night trail is on branch `day-and-night`. iPhone package builds in `dont-spook-it-app/`. Audit brief: `dont-spook-it/AUDIT.md` |
| Stackday (daily stacking) | `stackday/` | https://jr8y64bfd8-stack.github.io/stack-dimes/stackday/ | Early web game, one file. Parked |
| Will It Clear? (arcade) | `will-it-clear-arcade/` | https://jr8y64bfd8-stack.github.io/stack-dimes/will-it-clear-arcade/ | Arcade v22 on Pages: synthwave redesign, title screen, five songs, neon themes. See docs/other-games.md |

`archive/stack-dimes-flat/` is the older flat (2D) Stack Dimes. The 3D build at the root replaces it. Kept for reference only.

## Stack Dimes file map (repo root)

- `index.html` page and UI, loads `play.js`
- `play.js` controls, machine settings, frame counter, game flow
- `logbook.js` per-device records and inspection report. Run `node --test tests/*.mjs` for model regressions
- `motion.js` and `trials.js` Steady hand controls, medals and daily streaks. `droplets.js` burn-through visuals
- `sim.js` the TIG puddle model (heat, melt, filler). No drawing, testable alone
- `fast.js`, `fastb.js` the same math as `sim.js` and `bead.js`, split into small loops because Safari runs one giant function about 8 to 10x slower. Numbers must stay identical to `sim.js`
- `bead.js` record of the frozen bead (ripples, height, heat tint)
- `deposits.js` sends the weld model to the GPU
- `scene3d.js` three.js scene: joint, torch, rod, arc, bench, camera
- `joints.js` 3D shapes of the six joints
- `tube.js`, `posit.js` exhaust tube job on a positioner (tube unrolled flat for the weld model)
- `holes.js` burn-through look (smooth rolled rim)
- `cups.js` cups and back caps in real inches
- `shop.js` blurred shop background. `sound.js` all sounds made live, no audio files. `look.js` machine-face textures
- Images: `bench.jpg crew.jpg hall.jpg shop.jpg start.jpg walk.webp icon.png`

Script tags use `?v=9` to bust the phone's cache. Bump the number on every push that changes code.

## Rules that stay

- Stack Dimes: the weld physics for the six joints stays as it is. New shapes go in their own files. Every job comes fit up and tacked; the player only welds. Generic parts only, no brand names, no real part photos
- Don't Spook It: blocky look, but no Minecraft names, characters, art or music. Not welding themed
- Keep frame rate up on iPhone. Check it on the phone, not just a desktop browser
- Nothing in this repo names the owner's employer, home address or personal phone. Keep it that way

## Waiting on the owner to test

- Stack Dimes test 8: verify pause/resume during arc, swapped controls, Weld log, exhaust tie-in and FPS. From test 7, free-weld letters were 8 FPS and the arc wouldn't start (fixed). Burn-through rebuilt as a see-through rolled rim
- Don't Spook It: acorn round drifting to one side (fixed), music made about 8 to 9 dB softer and mellower
- Don't Spook It hold-it-in-your-hand mode has never been tried. It needed its own web link for motion sensors, which it now has. iPhone needs a tap to grant motion access

## Next up

- Stack Dimes: bike frame job (coped tube), then roll cage (coped, out of position), unlocks, one full audit, then weaving and walking the cup on tube, vertical, horizontal, overhead, aluminum on AC
- Don't Spook It: daily visitor with a streak and rare animals (owl, hedgehog, bear cub, golden versions), photo mode, more animals past the first five, more round ideas (two clovers with two thumbs, catch a falling feather, pet a sleeping fox), then the iPhone app
- App Store: see `docs/app-store-setup.md`. Capacitor wrapper, built and signed on GitHub's cloud Macs, no Mac needed

## Log

Claude and ChatGPT both work in this repo, one at a time. Before you start, pull the latest and read this log. When you finish, add one dated line at the top: who, what changed, what the owner needs to test. Update the matching `docs/` file too.

- 2026-12-23 Claude brought `main` (Will It Clear? v22) into `day-and-night`, so the branch goes live cleanly when the owner OKs it. No game code changed. Plan from the owner: finish the iPhone game, get the Apple account when it's close to done, then the watch. He has an Apple Watch to test on. docs/app-store-setup.md now has the right rule for the maker name on the store: only a company account can show one, and it's set for good when the first app is added.
- 2026-12-23 Claude built the day and night trail on branch `day-and-night`, NOT live. It starts from `intro-clip`, so it has the movie and First Light too: build on this branch, not on intro-clip, until the owner OKs it for main. He said the levels felt monotonous and round 10 wasn't rewarding, and asked for night to come by itself, reasons to keep getting stronger and a screen that says what the game is for. Read "The trail" in dont-spook-it/GAME_DESIGN.md first. New files: journey-model.js, trail-ui.js, trail.css, journey-test.mjs, trail-test.py. Night strength locks are gone, saves moved to spook-journey and spook-trail-v3 (old keys are read once, never written). The title now plays the world or track you pick there. "Stroke" is "pet" everywhere, at the owner's request. Next: he plays it on his iPhone, then Codex reviews it with AUDIT.md.
- 2026-12-23 Codex added First Light to the intro and title on intro-clip. On iPhone listen through the handoff, try Play music if prompted, then check the level change and mute.
- 2026-12-23 Codex restored the Hollow to the intro-clip movie. On iPhone check the antlers moving in from the right behind Bramble around seconds 3–4. First-visit behavior is unchanged.
- 2026-12-23 Codex added a silent five-second Bramble movie on intro-clip. On iPhone check a fresh visit, tap over Play to skip, reload, return from Help, then try Reduce Motion and Low Power Mode.
- 2026-12-23 Claude: Will It Clear? v22 on main. Audited Codex's v21 (docs/audits/2026-12-23-claude-will-it-clear.md) and fixed Beam Rush paying out before the last truck, blood-off hiding ice cream and mud, the Night Shift "1/7" toast and the last-pixel scrolling. Added a title screen, five synthwave songs with a tape deck, five neon themes in the Garage, a matching neon cabinet, crash glitch and beat glow (one switch turns them off), a share picture, a High Scores card and three achievements. Sound now starts on for new players but obeys the silent switch until they choose. Rules and saves unchanged. Owner to test on iPhone: title and sound chip, silent switch, every song, buying a theme, sharing the picture, frame rate in crashes with music on.
- 2026-12-22 Claude: the simulated iPhone lost its 3D while loading and the loader never ended. The loader now also listens for failed promises (`unhandledrejection`), restarts once if the 3D context is lost, and then offers Try again. Losing 3D in the middle of a game already recovered. New checks in loading-test.py. Any clip or loader change has to keep these.
- 2026-12-22 Claude put Don't Spook It live with everything from `launch-check`: new icon, sunrise loading screen, Codex's audit fixes, legal pages (FW Creates, fwcreates@icloud.com), keyboard play and the rebuilt piano. `launch-check` and `main` are now the same. Codex is adding a five second intro clip next (the owner changed it from three): read `docs/intro-clip.md` first and build it on a side branch, because main is live. Owner to test on his iPhone: loading screen, all five nights, pausing mid-stare, the piano and the Mushroom music.
- 2026-12-22 Claude put the game's public email (fwcreates@icloud.com) on Help, Privacy and Terms on `launch-check`. Only `{{PUBLISHER}}`, the maker name, is still blank. Once the owner gives it, this branch goes to main.
- 2026-12-22 Claude swapped the Don't Spook It icon and loading screen on `launch-check`. The owner picked "Hiding in the sun": ears in tall grass, big sun, light glow. The picture was made with Higgsfield from our own rabbit. `dont-spook-it/art/dawn.webp` is the rabbit and grass cut out of it, so the loader can move a real sun behind them. The build script now copies `art/` into the app and checks that pictures exist. A failed load keeps its first message. The iPhone test build can be pointed at an Intel Mac when GitHub is short on the usual ones: `-f mac=macos-26-intel`. Owner to test: how long the loader shows on his iPhone.
- 2026-12-22 Claude added a loading screen and app icon to Don't Spook It on `launch-check`. The icon is Bramble with red eyes behind it (iPhone normal, dark and tinted, plus browser and home screen). The loader is the same rabbit: ears rise with real progress, then the eyes open and you're in. The iPhone launch image matches its first frame. Loading failures now say so and offer Try again. New loading-test.py. Owner to test: how long it shows on his iPhone, and whether he likes the icon small. Alternate icons are in the project notes.
- 2026-12-22 Claude reviewed Codex's Don't Spook It follow-up on `launch-check` and agrees with the audit. Fixed on top: every night opened with the beast frozen in the player's face until the first touch, the app could hang on the title if the save backup never answered, a thumb that slides onto the friend now counts, and the erased-in-another-tab message is styled. Merged main in. Still waiting on the game name and public email, then it goes to main. Owner to test after that: all five nights, pausing mid-stare, on his iPhone.
- 2026-12-22 Codex followed up docs/audits/2026-12-22-codex.md on launch-check. Fixed stale saves, partial restore, interrupted hunts and night cues. Added gentler retries. Test erase across tabs, pause on a stare and LET GO, and native recovery on iPhone. Publisher and email still open.
- 2026-12-22 Codex: Will It Clear? v21 fixes cartoon blood and adds a saved toggle, Night Shift weekly trails and a personal Daily Run target. Test splashes during slow motion, saved settings, weekly rollover and Garage equips on iPhone.
- 2026-12-22 Codex: Will It Clear? v20 adds Beam Rush, combo progress, layered scenery, vehicle textures and Midnight Overpass. Test gold-zone taps on bridges 7–8, stereo mix, heat and frame rate on iPhone.
- 2026-12-22 Codex: Will It Clear? v19 on main. Roof-based contact, Quick Call ramp, rescue and peek fixes, mobile layout, audio mix and regression tests. Test ½″ calls, sound interruptions, offline relaunch, frame pacing and Watch on hardware.
- 2026-12-21 Claude: launch check on branch `launch-check`, NOT on main or live. Legal pages, keyboard play, accessibility, public domain piano. Waiting on the owner's game name and public email for `{{PUBLISHER}}` and `{{EMAIL}}`, then it merges to main. Details in docs/launch-check.md. This is the one exception to main-only; don't start other branches.
- 2026-12-21 Claude: put the new night on main: five nights, five beasts, camp menu. arena.js and the hold-and-release standoff are gone. Also re-tuned later rounds, readable numbers, vibration in the app, deeper Mushroom music, and tests updated to match. Codex: next job is a review-only audit, brief in dont-spook-it/AUDIT.md, report goes in docs/audits/. Owner to test: all five nights on his iPhone, plus how dark they look and how the Mushroom music sounds.
- 2026-12-21 Claude: added the iPhone app package in dont-spook-it-app/ (Capacitor 9, icon, launch screen, privacy file, vibration and save-backup plugins). It copies the game from dont-spook-it/, so change the game only there. A GitHub workflow builds it on a Mac and opens it in a simulated iPhone after each change. Not signed, nothing sent to Apple. The live game didn't change.
- 2026-12-21 Claude: eased the Breathe easy (fox) round. Slower breaths, about twice the time to switch at full or empty, smaller penalties, a held breath lasts about 7 s, and a Let go / Hold cue above the ball. Later rounds still speed up (rate grows with q^1.35). Note for Codex: Claude is replacing the hold-and-release standoff with a new night hunt (private test build). Don't start night phases 3 to 5.
- 2026-12-21 Codex phase 2 balanced three-snack meals, limited daily strength to four per friend and required friendship hearts for new growth. Check old stages, favorites, petting and next-day reset on iPhone.
- 2026-12-21 Codex phase 1 moved woods messages above the panel, made motion opt-in and widened late-stage framing. Check Safari permission, toasts and antlers on iPhone.
- 2026-12-21 Codex added visible growth at strength 1, 3, 6 and 10 for all friends and prepared the live standoff trial. Check growth after snacks, saved stages, antler framing and release timing on iPhone.
- 2026-12-21 Codex replaced three-wave combat with feeding and one hold-and-release standoff per night. Test favorite snacks, To camp, GO timing and saved strength on iPhone.
- 2026-12-21 Codex hid Look around watchers behind shaded trees and brush. Check both edges on iPhone for blinking red eyes without a visible body.
- 2026-12-21 Codex added optional Look around and Night watch with friendship bonuses and upgrades. Clover confirmed on iPhone. Test turning, drag, red eyes, dodge, upgrade saves and returning to Play on iPhone.
- 2026-12-21 Codex made the clover draw immediately on Play and resize, with a backup until first hold. Smoke and 390/320 first-paint checks passed. Confirm a fresh Safari launch shows Hold here before touching.

- 2026-12-21 Claude: owner wants Night mode as the next Don't Spook It update (feral beasts at night, tamed friends fight them off, blocky burst on defeat). Noted in docs/dont-spook-it.md under Still to come. Remind him when planning the next update. No code changed
- 2026-12-21 Claude: Don't Spook It start screen: the thumb mode is now the main orange button labeled Play (or Play round N). The motion mode is the second button, renamed Hold your phone still, so the motion prompt only comes when chosen on purpose.
- 2026-12-21 Claude: merged Codex's branch codex/dont-spook-it-iphone into main by hand. That branch is now out of date (this session couldn't delete it): don't build on it, use main only. From Codex: pixel wordmark, pause button and pause dialog (also pauses on app switch and audio interruption), Audio panel with separate music and sound-effects sliders, two mountain ridges, themed sun/moon colors, animal head turns toward you, safe-area layout, save checks, bundled three.js in dont-spook-it/vendor/, and the docs and test scripts (AGENTS.md, TESTING.md, browser-test.py and others). Kept from main: per-world scenery and glow, Your woods, real piano, per-world nature sounds (Amb, now on the effects slider; Codex's woodlandCall is unused), pixel clover on the canvas, always-shown pad. Pixelify Sans font is now bundled in vendor/fonts (OFL), so the game needs no outside fonts. Skip moved to the feed phase only; quitting a round is Pause, then Back to the start. smoke-test.mjs passed; Chromium checks at 390 and 320 wide, all worlds, clover round, pause/resume, Audio panel and woods with no console errors. Owner still needs to test on iPhone.
- 2026-12-21 Claude: round 1 clover still missing at first on the owner's iPhone even when drawn on the challenge canvas, so the likely cause is that canvas starting hidden (display none) and iPhone Safari not painting it the first time it's shown. #pad is now always displayed and sized at load and on resize; padHide() clears it instead of hiding it. Can't reproduce in Chromium, so the owner needs to confirm on iPhone.
- 2026-12-21 Claude: Don't Spook It music now uses a real recorded piano (16 notes in dont-spook-it/piano/, CC BY 3.0, credit in the volume panel and piano/CREDITS.md; the synth piano is the fallback until they load). All songs play 30% slower with 14 to 36 seconds of quiet between pieces. New Amb class adds nature sounds per world under Sound effects: birds (Dusk), wind and creaks (Snow), rain and rustling leaves (Autumn), cave drips with echo (Mushroom), brook bubbles and frogs (Moonlight). Crickets only in Dusk and Autumn. Owner should listen on iPhone and say if the piano or nature sounds are too loud or quiet.
- 2026-12-21 Claude: Don't Spook It round 1 clover didn't show on the owner's iPhone until after a loss. The clover target was a separate page element floating over the WebGL canvas, which iPhone Safari can skip painting. It's now drawn on the challenge canvas like the other rounds (the old #cloverTarget stays hidden), and its Hold here / Follow slowly / Slide back / Freeze tag uses the game's Pixelify font. Owner should confirm the clover shows at the start on iPhone.
- 2026-12-20 Claude: Don't Spook It gets Your woods. The start screen's friends counter is now a button. In the woods, won animals wander the current world; tap one to visit, stroke it with a finger to pet, tap a snack to feed, and type to rename. Friendship is 5 hearts (pet +1 up to 10 a day, snack +2 or +6 for the favorite, 3 snacks a day). Saved in localStorage key spook-pals; names replace the defaults everywhere. While visiting, the camera's near plane cuts away scenery in front of the animal. Smoke test and a scripted visit, pet, feed and rename passed. Owner should try petting and feeding on iPhone.
- 2026-12-20 Claude: Don't Spook It worlds now differ in more than color. Each has its own trees (blossom, snowy pines, autumn oaks with bare ones, giant mushrooms, silver birches), landmarks in camera view (lanterns; snowman, frozen pond, ice crystals; carved pumpkins, hay, barn; fairy ring; crystals, glowing brook), a centerpiece behind the bush (moon gate frames the moon in Moonlight), drifting petals, leaves, spores or sparkles, northern lights in Snow and stars at night. Glows are one unfogged point draw plus a soft horizon haze. Blocks got a beveled 8px texture, stronger corner shading and more distance haze. Tapping World switches music back to that world's track. Smoke test passed. Mushroom world is about 91k triangles, so check FPS on iPhone.
- 2026-12-20 Claude: Don't Spook It bottom row was cutting off text. World, music volume and sound effects are now icon buttons (tree, speaker, paw), with a short pop-up naming the world or sound setting when tapped. Track button shows just the track name. Round 1 clover is pixel art again, with its tag above it. Smoke test passed. Owner should check the bottom row and clover on iPhone.
- 2026-12-20 ChatGPT: Stack Dimes test 9 adds Steady hand Trials, daily medals, a live dab meter, and cooling droplets. 19 automated checks passed. Check tilt trim, green timing zone and burn-through FPS in iPhone Safari.
- 2026-12-20 ChatGPT: Stack Dimes test 8 adds pause, control swapping, Weld log, detailed results, scoring and touch fixes. Ten model tests and Chromium checks passed. Check multitouch, app switching, letters, burn-through and exhaust on iPhone Safari.
- 2026-12-20 ChatGPT: enhanced ambient glow with stronger sky highlights, themed screen-space light rays, warmer directional sunlight and additive GPU particle halo shader. Existing smoke checks passed; shader compilation, appearance and FPS need real iPhone verification.
- 2026-12-20 ChatGPT: owner reported missing first-round thumb target. Added explicit DOM clover target with hold/freeze cues, slower drift, larger tolerance, full-screen challenge canvas, wider carrot path and larger mosquito/food hit areas. Existing smoke checks passed; verify visibility and touch controls on iPhone.
- 2026-12-20 ChatGPT: added independent saved music volume slider, original pink blossom canopy, lower warm sunlight, sky glow and richer pixel textures; existing smoke checks passed. Owner needs to verify volume, mobile layout, visual quality and FPS in Safari; no full bloom or volumetric shader yet.
- 2026-12-20 ChatGPT: second Don't Spook It polish: distinct biome ground/canopies, decorations and snowfall, Auto soundtracks and seventh original track Moonlit Brook, collection/UI polish, touch/wake-lock/GPU cleanup, and regression smoke test. Scripted checks passed; owner still needs to test worlds, music, touch/feeding, hand motion and FPS on iPhone.
- 2026-12-20 ChatGPT: polished Don't Spook It with five selectable forest palettes (Dusk, Snow, Autumn, Mushroom, Moonlight) and a sixth original ambient track, Mosslight; no Minecraft assets or music used. Owner needs to test world switching, all music tracks, and gameplay on iPhone.
- 2026-12-20 Claude: moved all four games into this repo, wrote this handoff and docs/. No game code changed

## How the owner likes to work

Short, plain answers. He's a 25-year welder, so skip welding basics and give real numbers. He works from an iPhone and a 2015 Mac (browser only). Don't hand him code to paste: change the files and push. Ask before anything that costs money or goes live in the App Store.

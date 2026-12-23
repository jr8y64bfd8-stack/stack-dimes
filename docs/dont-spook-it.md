# Don't Spook It status

The live game is main. An audit brief for the next reviewer is in ../dont-spook-it/AUDIT.md, and reports go in audits/.
Updated 2026-12-23

- **Play it:** https://jr8y64bfd8-stack.github.io/stack-dimes/dont-spook-it/
- **Code:** `dont-spook-it/index.html` holds the daytime game, music and screens. `journey-model.js` is the trail (days, nights, keepsakes, difficulty), `trail-ui.js` its screens. `hunt-model.js` and `hunt.js` are the night, `night-model.js` is strength and growth, `night-ui.js` is camp, `look.js` is Look around. The iPhone app is in `dont-spook-it-app/`
- **What it is:** a blocky hold-still game. Win over shy animals by day, make them strong, and stand guard together when the beasts come at night
- **Goal:** a real App Store app for iPhone and Apple Watch. Not tied to welding

## Opening on the intro-clip branch

The first visit can show a five-second movie with the First Light theme over the working sunrise loader. Bramble eats clover and looks up as the antlered Hollow crosses behind the brush. Safari may show Play music to unlock sound without skipping. Tap elsewhere to skip. First Light continues through the menu and the selected level music takes over on Play. When loading takes longer, the progress bar comes back. The title stays inactive until the movie is gone and the game is ready. See [the clip guide](intro-clip.md).

## The trail, on the day-and-night branch (not live)

The owner found the rounds monotonous and round 10 unrewarding, asked for night to come by itself, reasons to keep getting stronger, and a screen that says what the game is for. `day-and-night` answers that and also holds everything from `intro-clip`.

- Five rounds make a day. The sky darkens every round, then night falls and a beast comes. Beat all five to save the woods. Then it goes on, harder.
- A goal screen before the first round, Your trail (a map with replays), a strength bar on the win screen, an ending.
- Each day: the next forest, everyone once in a new order, and a new trick.
- Strength: no daily limit after a win, helps by day and at night, no ceiling. Friends grow at 8, 18, 30 and 45.
- Five keepsakes with permanent powers. Nights never lock.
- Why it's built this way, with all the numbers: "The trail" in `dont-spook-it/GAME_DESIGN.md`.
- Old saves carry over. Nobody loses a friend, a look or a night.

## In it now (live)
- Growth messages appear above the friend panel. The camera leaves extra space for Guardian and Legendary animals.
- Each friend earns up to 4 strength a day across both feeding paths. Favorites give +2 and leave room for other snacks (three total per win). Your woods shows missing hearts and strength. Growing, Mature, Guardian and Legendary require 1/5/12/20 strength and 1/2/3/5 hearts respectively. Existing stages stay unlocked.
- Look around (look.js) pans by drag until Use motion is tapped. Linger at either edge for blinking eyes in shadowed brush. The body stays hidden. Sensor permission is optional.
- Night: camp, then five nights with five beasts. Pet your friend to keep it calm, freeze when the beast looks, lift your thumb on LET GO. Needs 1, 3, 5, 8 and 12 strength. See dont-spook-it/GAME_DESIGN.md.
- Owner confirmed the first-play clover fix on iPhone.
- Five thumb rounds, one per animal: clover (Bramble the rabbit), breath (Ember the fox), carrot (Biscuit the fawn), skeeters (Bandit the raccoon), acorn (Hazel the squirrel). After round 5 they come back in random order and get harder
- About 25 to 30 seconds a round
- Feeding after a win. Favorites: rabbit clover, fox strawberries, fawn apples, raccoon fish, squirrel acorns
- Seven original music tracks: Dusk Woods, First Snow, Under the Roots, Paper Boats, Lantern, Mosslight, and Moonlit Brook. Auto matches the soundtrack to the forest; manual choice and music off remain available. Warmer felt-piano sound, quieter pads and longer pauses.
- Five selectable forest worlds: Dusk, Snow, Autumn, Mushroom, Moonlight. Distinct terrain, canopy, sky, lighting, small voxel decorations, and particle colors; Snow has falling flakes. Choices persist locally. World selection is available between rounds.
- Hold-it-in-your-hand mode is built but never tried. It needed its own web link for motion sensors, which it now has

- Collection counter shows friends and favorite snacks. Improved compact controls, touch cancellation, reduced-motion camera behavior, temporary GPU resource cleanup, and wake locks.

- Music volume button opens a saved 0–100% slider independent of effects; default 70%. Dusk now has pink blossom canopies, low-angle sunlight, sky glow and richer pixel textures. Lightweight atmosphere approximation, not full volumetric lighting or postprocessing bloom.

- The first clover draws synchronously on Play and resize. A stationary SVG sits beneath the canvas until first hold. The pad resolution stays stable when WebGL quality changes. Verify on iPhone Safari after a cold launch.

- Enhanced ambient glow: stronger sky highlights, themed screen-space light rays, brighter directional sunlight and additive GPU particle halo shader. No full-scene bloom or true volumetric lighting; device validation pending.

- Pause button and pause screen, Audio panel with music and sound-effect sliders, mountains, pixel title (merged from Codex, Dec 21)

## Automated checks
- Eleven tests on day-and-night, listed with what they cover in dont-spook-it/AUDIT.md. Results are in TESTING.md. Real Safari, touch, heat and sound still need a phone.

## Owner feedback so far
- Breathing locked up: fixed and confirmed
- Gameplay should be a little faster: done
- Acorn got harder to keep centered and ran off to one side: fixed, not yet tested
- Wanted different animals and music to cycle through: done
- Music should sound softer, but on the right track: made about 8 to 9 dB quieter and mellower, not yet heard
- Expanded five worlds and added Auto music and Moonlit Brook; owner still needs to check visuals, music, motion permissions, controls, feeding, and FPS on iPhone
- Bottom buttons cut off their text: world, music volume and sound effects are now icon buttons (tree, speaker, paw) with a short pop-up when tapped. Round 1 clover is pixel art again. Not yet tested on iPhone
- Worlds rebuilt as real scenes (own trees, landmarks, centerpiece, glows, drifting particles, aurora and stars), crisper beveled blocks with a glowing distance haze, and World button returns to that world's own track. Not yet tested on iPhone
- Your woods: visit, pet, feed and rename won animals; 5-heart friendship with daily limits (spook-pals in localStorage). Not yet tested on iPhone
- Real recorded piano (CC0 recordings, credited), 30% slower songs with long quiet gaps, and nature sounds for each world. Not yet heard on iPhone

- Fox breathing round: easier version confirmed as better
- Night: likes it, and the difficulty wasn't too bad (first beast only)
- Codex's First Light and intro build: smooth gameplay, music okay
- Levels felt monotonous and round 10 wasn't rewarding. Wants night to come by itself, reasons to keep getting stronger, and a screen that says what the game is for: built on day-and-night, not played yet
- "Stroke" should be "pet": done on day-and-night

## Decisions
- Blocky look, but no Minecraft names, characters, art or music
- See if it's fun before paying Apple the $99 a year

## Still to come
- Owner plays the trail on his iPhone. Then tune from what he says, and put it live when he OKs it.
- One more reason to come back each day (see ROADMAP.md)
- In-hand test on the play link
- More animals past the first five
- Signed iPhone app and TestFlight, once the Apple account is set up. He'll get it when the game is close to done (Dec 23)
- Apple Watch after the iPhone launch. He has one to test on (Dec 23)
- Other round ideas: two clovers with two thumbs, catch a falling feather, pet a sleeping fox

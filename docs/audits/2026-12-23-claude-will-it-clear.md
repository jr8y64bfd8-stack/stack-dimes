# Will It Clear? • v21 audit and v22 redesign • 2026-12-23

Claude reviewed Codex's v21 (`f87996e`, folder `will-it-clear-arcade/`) and then built v22 on top of it. Paths below start in `will-it-clear-arcade/`.

## Verdict

- v21 plays well. The engine, scoring and Codex's tests were solid: 17/17 engine tests and every browser test passed, and a 70-round soak stayed at a flat 5 MB heap with no errors.
- The scenes were already strong synthwave. Everything around them (panels, buttons, menus) looked like a different, flatter game.
- Most players would never hear the music: sound started off, and there was one 74-second loop.
- There was no front door. The game opened cold on round 1.
- v22 keeps every rule, score and save. It adds the front door, a full soundtrack, neon themes and a matching cabinet.

## Against good App Store games

| Area | v21 /10 | v22 /10 | Why |
|---|---:|---:|---|
| First 10 seconds | 5 | 8 | v22 opens on an animated title with PRESS START and a sound choice. v21 dropped you into round 1. |
| Look | 7 | 9 | Scenes were great in v21. v22 matches the cabinet to them: neon glass, chrome logo, sunset buttons, five themes. |
| Sound | 5 | 8 | Five original songs made live on the phone, a tape deck, and music that drops under water at game over. Provisional until heard on iPhone speakers. |
| Game feel | 7 | 8 | Crash glitch, perfect-call flash and a cabinet that pulses on the beat. Gameplay timing unchanged. |
| Reasons to return | 7 | 8 | Themes to buy with bolts, a High Scores card, three new achievements and a picture to share. |
| Fit on screens | 8 | 9 | v22 fixes the last pixels on a 320×568 phone, iPad mini sideways and short laptop windows. |
| Store readiness | 6 | 6 | Unchanged: still a web game. Capacitor notes in docs/other-games.md still apply. |

## Findings in v21, worst first (all fixed in v22)

### 1. Medium · Most players never hear the soundtrack
Sound started muted. A new player who never tapped the speaker heard nothing, and anyone who did heard one 74-second song on repeat.
Fix: five songs (`music.js`), a tape deck in Menu → Play, and sound on by default for players who never chose. Until a player taps a sound button themselves, the iPhone's silent switch still mutes it (`preferPlayback` is only set to playback after an explicit choice).

### 2. Medium · No title screen
The game opened on round 1 with no sense of place, and the first tap could be an accidental guess.
Fix: `title.js`. It shows once per visit. A friend's challenge link skips it.

### 3. Low · Beam Rush paid out before the last truck arrived
The reward pop-ups showed the moment the 8th beam stopped, on top of the final drive.
Evidence: `rush.js` called `finish` (save plus rewards) on the stop. Fix: the record still saves on the stop, but the pop-ups wait for that truck to arrive (`reveal`).

### 4. Low · "Cartoon blood" off also hid non-blood splats
With blood off, ice cream, water, cement and mud splats disappeared too.
Evidence: `surprises.js` `splat` and `puddle` returned early whenever blood was off. Fix: they skip only the blood palette.

### 5. Low · Night Shift toast counted to 7
The pop-up said "Stamp earned · 1/7" when the weekly goal is 3 stamps.
Fix: "Stamp 1 of 3 this week" (`meta.js`, `earnShift`).

### 6. Low · Last-pixel scrolling
320×568 scrolled 2 px while guessing, iPad mini sideways 1 px, and laptop windows 720 px tall or less scrolled up to 25 px on results.
Fix: small spacing rules at the end of `style.css`. The result quip shares the score line on short laptop windows.

## What v22 adds

- **Title screen**: sunset, neon grid and a truck that just clears a bridge. Chrome logo, PRESS START (or CONTINUE · ROUND n), Sound and Daily Run chips, hi-score, and a warp into the game.
- **Soundtrack**: Neon Horizon (title, 88 BPM, E minor), Midnight Overpass (Codex's, 104 BPM, D minor), Chrome Highway (116 BPM, A minor), Low Clearance (96 BPM, C minor), Laser Rush (Beam Rush, 128 BPM, F♯ minor). All synthesized live. No audio files.
- **Tape deck** (Menu → Play): cassette with spinning reels, previous/play/next, Radio (next song after two plays) or Loop, a track list and the volume sliders. A small VCR label shows the song when it starts.
- **Neon themes** (Garage): Sunset Strip (free), Miami Nights 150, Laser Grid 200, Vaporwave 250, Outrun Red 300 bolts. A theme recolors the cabinet, buttons, glow, title screen and share picture.
- **Effects**: scanlines and a vignette over the road, a tape glitch on crashes, a neon flash on perfect calls, and the cabinet edge pulsing with the kick drum. One switch in Menu → Play turns them off. Reduced motion turns off the moving parts.
- **Game over**: a new sting, the music muffles until you close the results, and Share attaches a 1080×1350 picture of your score when the phone can share files.
- **High Scores card** (Awards): arcade best, longest streak, perfect calls, average miss, daily best, Beam Rush, Quick Call, Road Trip stars and bridges called.
- **Achievements**: Mixtape (hear all five songs), Night Stylist (wear a theme), Midnight Driver (a call between midnight and 4 AM).
- **Watch edition**: neon buttons and logo, same layout.

## Checks run

- `node tests/clear-engine.mjs`: 17/17.
- `python tests/clear-browser.py`: all pass. It now dismisses the title, tests the title, the sound choice and challenge links, and renders all five songs.
- Claude's own suites at phone, iPad and desktop sizes: scoring, gags, voided rounds, drive timing (about 1.05 s), menus, Daily Run, challenges, Garage, Road Trip, Quick Call, offline relaunch (cache v22, 29 files), Watch at four sizes. No page errors.
- Frame cost: idle draws 71–80 canvas calls per frame (v21: 68–81). The title screen draws about 170 per frame after caching its truck and palms. Crash drives keep a 16.7 ms median frame in headless Chromium. With sound on, both v21 and v22 drop some frames there. That needs an iPhone check.

## Owner to test on iPhone

- Title: PRESS START, the Sound chip, and the silent switch (sound starts on but stays silent with the switch on, until you tap a sound button).
- Every song from the tape deck, Radio moving to the next song, the Beam Rush song, and the music muffling at game over.
- Buy a theme with bolts and check the colors.
- Share from game over: the picture should attach in Messages.
- Frame rate during crashes with music on, and heat over a long session.

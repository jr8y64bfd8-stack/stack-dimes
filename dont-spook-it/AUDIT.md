# Audit brief: Don't Spook It

For whoever didn't write the last change. Claude built what's described here and tested it, so assume Claude missed something. A blank button sat on the morning card through a full day of testing and only turned up on the last look before release.

**Review only.** Don't change game code. Write the report to `docs/audits/YYYY-MM-DD-<who>.md`, push only that file, and add one line to the HANDOFF.md log. The owner decides what gets fixed and who fixes it.

## Newest: the trail (branch `day-and-night`, not live)
Read "The trail" in GAME_DESIGN.md first. Short version: five rounds make a day, night falls by itself, five beasts to beat, strength has no ceiling, and each beast leaves a permanent power.
- **New files:** `journey-model.js` (days, nights, keepsakes, daily tricks, difficulty, no drawing), `trail-ui.js` and `trail.css` (goal screen, map, day titles, strength bar, ending).
- **Rewritten:** `night-model.js` (strength without locks, saves under `spook-trail-v3`) and `night-ui.js` (camp).
- **In `index.html`:** `Round` takes the day's trick and the keepsakes, `play`/`end`/`card` run the trail, `daylight()` moves the sun, `nightfall()`, `morning()`, `newDay()` and `finale()` join it together.
- **Where Claude is least sure:** whether the day tricks feel fair or annoying on a phone, whether 25 to 45 seconds a round still drags by day 4, whether strength shows up enough while you play, and whether days past 6 are worth playing.

## What changed before that (since da53df2)
- **Night is a new game.** The hold-and-release standoff, the arena and `arena.js` are gone. Your thumb stays on your friend. Petting calms it, moving while the beast stares gets you seen, and you lift on LET GO. Rules are in `hunt-model.js` (no drawing), the show is in `hunt.js`, the camp menu is in `night-ui.js`.
- **Five nights, five beasts:** The Hollow (walks off, comes back), The Listener (blind, hears fast petting), The Twins (take turns), The Lurker (moves only when the lantern is out), The Copycat (a dark copy of your friend that fakes its jump).
- **Start screen:** new players see Play, World and Audio. The rest appears after the first friend. Rounds past the next one are locked.
- **Readable numbers:** digits come from Jersey 15, because 5 looked like S and "first" read as "Arst" in the pixel font.
- **Vibration** on iPhone, with a switch in Audio that shows only in the app.
- **Mushroom music** is the same tune, slower and lower, with long echoes.
- **Launch check** (live since 2026-12-22): Privacy, Terms, Help and Licenses pages, keyboard play, labels, contrast, a calmer lantern, a message when there's no 3D, and the piano rebuilt from public domain originals. Read `../docs/launch-check.md`.
- **iPhone app** in `../dont-spook-it-app/`. It copies this folder's top-level html, js and css files, so test files belong in `playtest/` or end in .mjs or .py.

## Run these first
From this folder. The Python ones need Playwright and Chromium or Chrome.

| Command | Checks | Time |
|---|---|---|
| `node smoke-test.mjs` | All five daytime rounds can be won and lost, music, colors | seconds |
| `node night-test.mjs` | Meals, daily snacks, growth, old saves | seconds |
| `node journey-test.mjs` | Days, nights, keepsakes, order, old saves, and each day's trick in real rounds | seconds |
| `node hunt-test.mjs` | Night rules, and win rates for three kinds of player | under a minute |
| `python browser-test.py` | Layout at three sizes, first clover, pause, saved world | a minute |
| `python audio-test.py` | Volumes, mute and all seven tracks make sound | a minute |
| `python check-night.py` | Nightfall, camp, all five beasts, losing, pausing, feeding, growth, blank buttons | half a minute |
| `python trail-test.py` | A new player through six days, five nights and the ending with real buttons, reloads, a lost night, an old save | half a minute |
| `python loading-test.py` | Loading screen: slow, broken, no 3D, Reduce Motion, skipping, coming back | half a minute |
| `python keyboard-test.py` | The whole game by keyboard, labels, legal pages, erase | half a minute |
| `python playtest/playtest.py` | Pretend players on days 1, 3, 5 and 8, plus all 25 friend and beast pairs | half an hour, or a few minutes with `1` after it |

`SPOOK_CAPTURE_DIR=<folder>` in front of `check-night.py` or `trail-test.py` saves screenshots. In the browser console, `__spook.startHunt(0,3,{practice:true,care:{hearts:5,strength:20}})` jumps to any night without touching saves. The first number is the friend (0 to 4), the second is the night (1 to 5). `__spook.setWon(12);__spook.title()` puts you 12 rounds along the trail.

## Where to push hardest
1. **Would a stranger know what they're playing for after one minute?** And would they get the night? Besides the goal screen there's only a one-line tip at camp and short cues.
2. **Is it fair?** You should always see or hear a sign before a stare. The signs get shorter each night. Check the quick second look from the Twins and the Copycat's fake jump.
3. **Is it readable with the sound off, and in a bright room?** The nights are very dark on purpose.
4. **Are the win rates honest?** The pretend players are guesses. With exactly the strength a night asks for they put an average player at about 88, 83, 68, 73 and 69% for nights 1 to 5, half of that strength at 79, 72, 56, 64 and 59%, and twice as much at 100, 99, 95, 94 and 89%. Night 3 is the dip. Is it a wall?
5. **Is the day curve right?** Difficulty climbs all the way to day 5 or so, and strength pushes back. Check that a player who never feeds anyone feels it, and that one who feeds a lot still has to try.
6. **What brings someone back tomorrow?** Daily snacks in Your woods and an endless trail. Is that enough?
7. **Saves:** old saves, broken saves, two tabs, a friend renamed to something odd, the date rolling over in the middle of a meal.
8. **Taps at bad moments:** pausing on the lunge, switching apps in the middle of a stare, a second finger, mashing buttons on the morning card.
9. **App Store:** anything Apple would refuse, any missing credit, anything that calls the internet.
10. **Privacy page:** find anything it says that the code doesn't do, or anything the code does that it doesn't say.

## Known gaps, no need to report
- Nothing has been checked on a real iPhone for heat, battery, frame rate, vibration strength or speaker sound.
- Hold your phone still has never been tried on a phone.
- The app isn't signed and there's no store page yet.
- `index.html` is very long. Say so only if you have a split that's worth the risk.

## The report
1. Five lines: would you pay for this, would you open it tomorrow, and the one thing holding it back.
2. Ratings out of 10 against good App Store games, one line of reason each: daytime play, night play, look, sound, teaching, reasons to return, store readiness.
3. Findings, worst first. Each needs what happens, how to make it happen, file and line, and how sure you are: seen it, or think so.
4. Which test results you got, and any test that passes when it shouldn't.
5. What Claude got wrong or oversold in this file.
6. The next three changes you'd make, in order, and who should do each.

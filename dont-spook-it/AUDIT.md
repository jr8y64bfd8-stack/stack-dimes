# Audit brief: Don't Spook It

For whoever didn't write the last change. Claude built what's described here and tested it, so assume Claude missed something. A blank button sat on the morning card through a full day of testing and only turned up on the last look before release.

**Review only.** Don't change game code. Write the report to `docs/audits/YYYY-MM-DD-<who>.md`, push only that file, and add one line to the HANDOFF.md log. The owner decides what gets fixed and who fixes it.

## What changed since the version you know (da53df2)
- **Night is a new game.** The hold-and-release standoff, the arena and `arena.js` are gone. Your thumb stays on your friend. Stroking calms it, moving while the beast stares gets you seen, and you lift on LET GO. Rules are in `hunt-model.js` (no drawing), the show is in `hunt.js`, the camp menu is in `night-ui.js`.
- **Five nights, five beasts:** The Hollow (walks off, comes back), The Listener (blind, hears fast strokes), The Twins (take turns), The Lurker (moves only when the lantern is out), The Copycat (a dark copy of your friend that fakes its jump). Strength needed: 1, 3, 5, 8, 12.
- **Saves:** `night-model.js` keeps strength, meals, growth and wins, still under `spook-trail-v2`. The fight state is gone.
- **Daytime rounds 6 and up were re-tuned.** Clover got harder and doubles back. Carrot and mosquitoes got easier. Breathing (eased in bb35a50) and acorn are the same as before.
- **Start screen:** new players see Play, World and Audio. The rest appears after the first friend. Rounds past the next one are locked.
- **Readable numbers:** digits come from Jersey 15, because 5 looked like S and "first" read as "Arst" in the pixel font.
- **Vibration** on iPhone, with a switch in Audio that shows only in the app.
- **Mushroom music** is the same tune, slower and lower, with long echoes.
- **Launch check** (branch `launch-check`, not live yet): Privacy, Terms, Help and Licenses pages, keyboard play, labels, contrast, a calmer lantern, a message when there's no 3D, and the piano rebuilt from public domain originals. Read `../docs/launch-check.md`. The pages have two blanks, `{{PUBLISHER}}` and `{{EMAIL}}`, on purpose.
- **iPhone app** in `../dont-spook-it-app/`. It copies this folder's top-level html, js and css files, so test files belong in `playtest/` or end in .mjs or .py.

## Run these first
From this folder. The Python ones need Playwright and Chromium or Chrome.

| Command | Checks | Time |
|---|---|---|
| `node smoke-test.mjs` | All five daytime rounds can be won and lost, music, colors | seconds |
| `node night-test.mjs` | Meals, daily limit, growth, old saves | seconds |
| `node hunt-test.mjs` | Night rules, and win rates for three kinds of player | under a minute |
| `python browser-test.py` | Layout at three sizes, first clover, pause, saved world | a minute |
| `python audio-test.py` | Volumes, mute and all seven tracks make sound | a minute |
| `python check-night.py` | Camp, all five beasts, losing, pausing, feeding, growth, blank buttons | a few minutes |
| `python loading-test.py` | Loading screen: slow, broken, no 3D, Reduce Motion, skipping, coming back | half a minute |
| `python keyboard-test.py` | The whole game by keyboard, labels, legal pages, erase. Stops at the blanks until they're filled | a few minutes |
| `python playtest/playtest.py` | Pretend players on every daytime round, plus all 25 friend and beast pairs | many minutes |

`SPOOK_CAPTURE_DIR=<folder> python check-night.py` saves screenshots. In the browser console, `__spook.startHunt(0,3,{practice:true,care:{hearts:5,strength:20}})` jumps to any night without touching saves. The first number is the friend (0 to 4), the second is the night (1 to 5).

## Where to push hardest
1. **Would a stranger get the night without being told?** The only teaching is a one-line tip at camp and short cues on screen.
2. **Is it fair?** You should always see or hear a sign before a stare. The signs get shorter each night. Check the quick second look from the Twins and the Copycat's fake jump.
3. **Is it readable with the sound off, and in a bright room?** The nights are very dark on purpose.
4. **Are the win rates honest?** The pretend players are guesses. On a cared-for friend they put an average player at about 99, 94, 84, 53 and 52% for nights 1 to 5, and best-friend care at 99, 97, 88, 90 and 71%. Two things look off: a cared-for friend does barely better than a new one, and night 4 jumps from 53 to about 90% at best-friend care. Is middle care worth anything, and is night 4 a wall for everyone else?
5. **Slow players hit a wall by day.** At round 13 the slow player wins 0 to about 35%, depending on the round. Is that where you'd want it?
6. **What brings someone back tomorrow?** Nothing new happens after the five nights and full growth, which takes as little as five days.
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

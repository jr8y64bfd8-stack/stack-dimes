# Regression plan
Commands and what each one covers are in AUDIT.md. Run the four node tests on every change. Run browser-test.py, check-night.py and trail-test.py when screens, saves, days or the night change, loading-test.py when startup changes, audio-test.py when sound changes, and playtest/playtest.py when difficulty changes.

## By hand on an iPhone
Small and large phone if you have both.
- Start fresh. Is the goal clear before the first round? Play five rounds into the first night without being told what to do.
- Watch the movie on a truly fresh visit (a private Safari tab), once on Wi-Fi and once on cellular. Then again from Your trail, How it works, Watch the intro.
- Days 2 to 5: is each day's trick clear, and is it fun or annoying? Can you still see the animal when the lights go out on day 4, and is it still spooky?
- Day 3 has the second job for every animal. Which ones are fun, which ones are work? Breathe together most of all.
- Night 2 starts with a practice. Does it make the Listener clear?
- Turn the sound off for a whole day. The sign by your thumb should be enough.
- Tap once while the sun goes down. Camp should open without pressing a button in it.
- Play all five rounds and feed each animal. Try two fingers at once and sliding off target.
- Leave the app in the middle of a hold, a meal and a stare, answer a call, then resume.
- All five nights with the sound on, one with it off, one in a bright room.
- Fresh start and a save with all five friends. Names, favorites, strength and growth survive a restart.
- Look around: no motion prompt on Play. Allow it, deny it, then drag.
- Mute, both sliders, the vibration switch, and every world's own track.
- Ten minutes in Snow and ten at night: heat, battery and smoothness.

## 2026-12-23 intro-fix, a branch that isn't live

- The owner opened the live link and got no intro. That link skips it on purpose for anyone with saved progress. `?intro` on the end always plays it.
- First run in Safari's own engine (WebKitGTK 2.52.6 on Linux, software 3D). The live version froze on the first picture in 2 of 3 starts and then counted as seen. Without the game around it the same clip froze about half the time, so it's the engine. Fetching the whole file first: 7 of 7 starts, 1 replay, and 2 with the file 3 seconds late, all played to the end.
- Low Power Mode was simulated by refusing to play without a tap, in both engines. The button shows, the tap plays all of it.
- loading-test.py now covers a freeze halfway, a freeze on the first picture, the tap button at 320 and 390, and no tap at all.
- The rest of the game in the same engine: a new player through day 1 and night 1, days 3, 4 and 6, the ending, the start screen and the map. No errors, and everything drew right.
- All eleven checks passed. Still not checked on a real iPhone.

## 2026-12-23 trail polish, live

- All eleven checks passed on the final code. New in them: two real tabs racing for the same round and night, words that never argue with the animal (every frame, every animal, six days), animals you can see in the dark, late and missing movies, knacks, the board, the sunrise, sideways screens, and all five second jobs by keyboard.
- `node playtest/players.mjs 60` at 390x844, days 1 to 10, 9,000 rounds. Half of the rounds end within 27.4, 27.8 and 28.5 seconds for good, average and sloppy players, 90% within 30.6, 31.1 and 32.3, the longest took 39.3. 91 to 96% are between 25 and 35. Standing still is 22 to 29%. Wins: 100, 99 and 83%. At 320x568: 100, 99 and 87%, and nothing over 40 seconds.
- The sloppy player's worst first-try days are 6 (53%), 10 (67%) and 3 (76%). With the help after each loss it needs 1.7, 1.4 and 1.4 tries on average there, five at most.
- hunt-test hasn't moved: 88, 83, 68, 73 and 69% for an average player with what the night asks for.
- playtest, two games a cell: the good player won all 40, the average one 39 (one day 3 carrot lost), and all 25 careful friend and beast pairs won.
- Update from the live version at the same address: three days, three nights and two more rounds played with the live code, then this version. Same place, strength, hearts, names, keepsakes and nights. No movie for a returning player. No errors. Rerun on the exact version that went live. Saves from before the trail with 23, 31 and 40 rounds, opened once on the live version, got their dropped rounds back (18, 26 and 35).
- Work per frame is the same as the live version in every forest, under 0.3 ms of game code on the test machine. Dawn draws less than Mushroom. The page is 47 KB bigger.
- iPhone build on GitHub, run 51412862144 (the end of Phase 5): built, opened, goal screen up, first round started, 43 fps on a simulated iPhone. A second build, after the final pass, waited 15 minutes and never got a Mac (51418804073).
- Looked at every changed screen on 320x568, 390x844 and 844x390.
- Not checked: a real iPhone. See the list above.

## 2026-12-23 going live

- Reran the four node tests, browser-test, trail-test, check-night, audio-test, keyboard-test and loading-test on the exact version that went live.
- Upgrade from the old live version: the old code played ten rounds with full meals and won night one, then the new files replaced it at the same address with the phone's cache kept. No errors. All five friends, their strength (doubled), looks and night one carried over, and the next stop was Night 2. The old save keys weren't touched. No intro clip for a returning player. The goal screen showed once.

## 2026-12-23 the trail on day-and-night

- All eleven checks in AUDIT.md passed, plus the app bundle and the iPhone build on GitHub (run 51257188919: goal screen up, first round started, no errors, 38 fps on a busy machine). Work per frame is the same as the live game.
- trail-test plays a new player through six days, five nights and the ending with the real buttons. The friend that guarded every night ended at 57 strength (Guardian), the others at 28 to 31.
- Old saves: tried level and night mixes from an untouched save to level 30 with all nights won, broken JSON, and two tabs.
- hunt-test, average player, nights 1 to 5: 88, 83, 68, 73 and 69% with the strength the night asks for. Half of that: 79, 72, 56, 64 and 59%. Twice: 100, 99, 95, 94 and 89%. After six losses at half strength: 99, 94, 85, 86 and 79%.
- Every new screen looked at on 320x568, 390x844 and 844x390.
- Played once from round 5 through nightfall, camp, the night and day 2 with the real clock.
- playtest, six games a cell on days 1, 3, 5 and 8 with friends that only got their after-round meals: good and ok players won everything. The sloppy one won 67% of day 1 mosquitoes, 83% of day 3 mosquitoes and of clover on days 5 and 8, and everything else. On the live version it won 0% of carrot and mosquitoes by round 13. All 25 careful friend and beast pairs won.
- Feeding matters: at day 4 the sloppy player won 40% of clover with a friend that was never fed and 70% with a well-fed one (ten games each).
- Not checked: anything on a real iPhone. The dusk colors, how dark day 4 gets, and whether the tricks are fun are for the owner to say.

## 2026-12-23 First Light on intro-clip

- All nine audit checks passed. Playtest used two trials per cell (90 daytime attempts) plus all 25 careful friend and beast pairings, all won. The app web bundle passed the packaging check. The sunrise loader cleared in 875 ms after readiness.
- The shipped video stays muted. The game plays First Light over it via Web Audio. The standalone listening preview includes a louder AAC mix and fades out at five seconds.
- Chromium loaded the actual MP4 and continued the same Music instance onto the menu. Play switched to Dusk Woods. The slow-load test holds the Three.js requests while the movie runs. The failed-promise case now holds a module until it sees Retry so startup cannot race the test.
- Offline AudioContext verified output on First Light and all seven level tracks, saved level volume, master mute, legacy music off, music off, zero volume and continuity on the first tap. A separate Chromium run enforced user activation at 320 pixels with a simulated video start. Tapping Play music unlocked the real audio context, produced nonzero samples and kept the video open.
- Real iPhone still needed. Check first launch with sound enabled, the Play music button if offered, first note, no restart on Skip or title, volume and mute, level transition and a call followed by resume.

## 2026-12-23 first-visit movie on intro-clip

- Restored the Hollow behind the brush. Checked the encoded phone crop around 2.5, 3.3 and 4 seconds. Reran all nine audit checks. The movie-only revision used two runs per cell in the simulator (90 daytime attempts and all 25 night pairings). All pairings won.
- FFprobe found one H.264 video stream, 720 × 720 at 30 fps, 150 frames, 5.000 s and 1,914,490 bytes. No audio stream. The app web build copied it unchanged. The private preview served a byte-range request with HTTP 206.
- Chromium decoded the movie while both Three.js downloads were held. It returned to the sunrise progress bar and reached a working title after release. With the simulation competing for CPU, decoding sometimes missed the one-second limit and the sunrise took over. Run the timed loading checks separately from the simulation.
- Controlled media events checked autoplay rejection, late playback, completion before readiness, taps before and after readiness, stalled playback, retry, repeat visits and Reduce Motion. A failing HTTP response covered the missing file. Full loading checks also passed for failed scripts, lost 3D, retry, Help and no WebGL. The sunrise-only exit took 822 ms after readiness in this run.
- Node smoke, night and hunt passed. Browser, audio, night and keyboard checks passed. Checked 320, 390 and 430 CSS pixels. No unexpected console errors in browser and night checks.
- The default playtest completed 900 daytime attempts and won all 25 careful friend and beast pairings. At round 13 the slow simulated player won 0 of 20 on carrot and mosquitoes. Difficulty was unchanged.
- On iPhone use a fresh Safari session for each first-visit check. Watch for an inline start, smooth chewing and no flash before the title. Tap over Play early and late. No tap should launch a round. Reload for sunrise only. Return from Help for neither. Try Low Power Mode and Reduce Motion. No physical iPhone or signed build tested.

## 2026-12-22 Claude's review of the follow-up
- Night difficulty didn't move with the rule change: the same pretend players win within 3 points of before on every night. The lower numbers in hunt-test come from clumsier pretend players.
- Real touch events: only a press on or near your friend counts, sliding on counts, edge presses don't.
- App save backup tested answering, slow, failing and never answering.

## 2026-12-22 audit follow-up on launch-check

- Node smoke, night and hunt suites passed. Covered stale writers, interleaved saves, midnight, simulated native Preferences recovery and continuous movement at 29, 37, 38 and 39 pixels per second. The seeded average model reached charge at entry strength and two hearts in 88%, 81%, 67%, 70% and 64% of 1,500 trials per night. These are scripted reactions, not player win rates.
- Chromium browser-test and check-night passed without reported console errors. Tested widths of 320, 390 and 430. Covered the gentler carrot retry, interrupted stare and lunge, damaged friend data and erasure from a second tab. Inspected 320-wide stare and 390-wide morning captures.
- Audio passed after including the shared save helper in the isolated fixture. All seven tracks, saved volumes, silence and effects-only mix passed.
- Keyboard play won 25/25 day and 15/15 night trials. Navigation, erase and no-WebGL checks passed before the required publisher/email assertion failed on Help, Privacy and Terms. The web package build also rejects those blanks. A disposable copy with synthetic contact details passed packaging and the complete keyboard test.
- `python playtest/playtest.py 2` completed 90 day attempts and won all 25 careful friend/beast pairings. Two trials per day cell only check for regressions. The slow bot lost both standard carrot runs at rounds 10 and 13. The gentler option was tested separately.
- Still to verify on iPhone: interrupted touch and audio, native save restore and erase, comfort of the night touch area, daytime retry difficulty, and cue visibility in bright light. Browsers can still race on simultaneous localStorage writes. Interleaved writes were tested, not atomic cross-tab transactions.

## Results, 2026-12-21, on a computer with no graphics card
- smoke, night, hunt, browser, audio and check-night all pass on this version.
- playtest at 4 games a cell: good and ok players won everything through round 13. The slow player won 0 to 75% there. Four games is a crash check, not a difficulty number.
- All 25 friend and beast pairs can be won with careful play.
- Earlier the same day: no memory growth over five loops of all nights, 57 to 75 draws a frame at night, no internet requests.
- Launch check: keyboard-test passes on a copy with the two blanks filled. Accessibility scan (axe) has no violations on 16 screens and pages. Contrast measured against the 3D picture in all five worlds. Music level within 0.2 dB of the old piano on four tracks.
- Not checked: anything on a real iPhone, VoiceOver on a phone, or how the new piano sounds to a person.

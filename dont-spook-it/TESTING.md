# Regression plan
Commands and what each one covers are in AUDIT.md. Run the three node tests on every change. Run browser-test.py and check-night.py when screens, saves or the night change, loading-test.py when startup changes, audio-test.py when sound changes, and playtest/playtest.py when difficulty changes.

## By hand on an iPhone
Small and large phone if you have both.
- Play all five rounds and feed each animal. Try two fingers at once and sliding off target.
- Leave the app in the middle of a hold, a meal and a stare, answer a call, then resume.
- All five nights with the sound on, one with it off, one in a bright room.
- Fresh start and a save with all five friends. Names, favorites, strength and growth survive a restart.
- Look around: no motion prompt on Play. Allow it, deny it, then drag.
- Mute, both sliders, the vibration switch, and every world's own track.
- Ten minutes in Snow and ten at night: heat, battery and smoothness.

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

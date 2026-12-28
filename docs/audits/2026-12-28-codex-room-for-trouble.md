# 7.6/10 · Room for Trouble · 28 December 2026

- I would play the next stop for the pleasure of finding out what is behind the doors.
- I would come back for the diving boards and baggage counter.
- I would try five stops before paying.
- I would hold a paid release until the phone survives a long session with two linked doors.
- The best surprise is the luggage. The biggest missed opportunity is how rarely a moving player meets the running joke about the announcer's name.

## Findings, worst first

Audited `480f173`. Locations refer to that revision unless a fix commit is given. Severity describes player impact. An open risk needs measurement or a design decision.

| Severity · status | Where and how to reproduce | Evidence and consequence |
|---|---|---|
| High risk · open | Stop 1, face the two side walls from [0, 1.6, 1], paint directly opposite openings and look right down the link. Repeat outside facing the pair. `game.js:472–480` | Measured five passes in the hall, three outside. The counters below make this the first thermal test. A phone frame drop is unproven. |
| High · fixed in `e89f242` | Start a recording, then interrupt the audio context while leaving the page visible. `speech.js:50–68` | With a frozen test clock both halves advanced and completion could wait for the watchdog. Interruption now stops the source, removes its listener and falls back once. Tested with a simulated interruption and stale completion. |
| Medium · fixed in `d4ce104` | Start a clip while the audio clock trails wall time. `speech.js:58–66` | In loaded Chromium, clip 1's second callback arrived at audio time +3.680 s, before the earliest scheduled +3.945 s. A controlled 240 ms stall reproduced the error. Both cues now use the original scheduled start plus their own offset. A busy screen can still draw late. |
| Medium · fixed in `0304cfc` | Under load let the 7.34 s luggage clip play through. `speech.js`, completion guard | Even after cue alignment the wall-clock deadline sent this one recording to fallback. A quarter-speed synthetic clock reproduced it. The guard now tracks progress, interruption and missing completion separately. All 16 finished on replay. |
| Medium · fixed in `90ac7fd` | Fire Yellow twice before the first paint lands. `sim.js:409`, `haze.js:21` | The first shot vanished from physics after 10 ms but the ribbon still had a 64.8 ms trip. The old tip now stops where the shot was canceled. Pink keeps traveling. Verified tip, time and expiry. |
| Medium · fixed on desktop in `0911baf` | Walk the curved route of `test/perf.test.mjs:12`. `locals.js:141–175` | Both seeds exceeded the 12 MB/s limit. A slow cone got screened 13 times each step. The crew now shares one shortlist. Three focused repeats measured 11.6, 11.5 and 11.7 MB/s. Small margin. Keep monitoring. |
| Medium · open | Follow the normal route without standing still. Then try waiting in a quiet room. `pa.js:54–57,134–146` | Six of 16 idle lines mention Doris, with a 17-second stillness gate, rest period and hint priority. One of six ordinary wins mentions him. Sub-12-second wins and the finale use separate pools. None of the 16 clips tells the name joke. A fast player can miss the contradiction completely. |
| Medium · open | At 18 throw the block by hand, then try a running throw. At 23 inspect the five lights before finding the mat. `levels.js:312,405` | A partial light count can read as accumulated hits. The hints explain speed. Show a five-lamp gauge rising and immediately falling after one impact. This is a readability judgment. |
| Medium · open | Enter 21 then 22, turn away from the block, then return. `levels.js:368,386` | The player misses the defining action precisely because they looked away. A scrape and a briefly clean rectangle on the dusty floor would make the trick inferable. |
| Medium · test fixed in `182f12d` | Raise Hot floor's required airborne launches from one to two in a test copy. `test/rooms.test.mjs:9` | The old test still passed because it supplied nine. Now it counts launch events while airborne. The same mutation fails. Independent counts were 1, 1 and 2 at 11, 14 and 15. |
| Low · open | Aim through an open doorway at the far surface. `sim.js:296,312,407` | Sight can continue through a link. Paint hits the local plane. At stop 1 a one-hop look returned x=4 and the paint target stayed x=22. No second ribbon should appear under these rules. Teach this distinction before asking for fast replacements. |
| Low · open | At Home press Call and turn toward the lit building instead of the marked block. `guide.js:23–55` | The first minute communicated bringing 16 blocks home. Finding the activities depended on noticing the menu tip. Put a route diagram at the platform with a return landmark visible from the junction. |
| Low · open test issue | Run `node test/all.mjs page` with software rendering. `test/speedpage.mjs:7,16,19` | Two timeouts. A separate copy with longer waits passed. No game failure established. |

## What ran

The first pass used a landscape script to enter all stops in order, walk forward and inspect screenshots before consulting solutions. At 1 my first shot hit the train. At 3 the billboard invited a wall shot before I noticed the drop. At 4 I went straight to the machine. At 11 and 15 looking down gave me heat and almost no route information. At 18 the cracked glass was obvious, the required speed wasn't. At 21 the markings looked more trustworthy than the block. These are first-view notes. I used the supplied thumb scripts for the full solves. I did not independently discover all 25 answers or time a new human player. The inspection driver enables wall taps. Normal button controls were checked separately.

One measured solution attempt per stop below, each a win. Seconds are game time, rounded to a tenth. No hints were needed by the scripts. The last column gives a proposed hall landmark for each of the last ten. None was built.

| Stop | Seconds | Read on the puzzle | Hall idea |
|---|---:|---|---|
| 1 Mind the gap | 4.5 | Obvious once the train clears | |
| 2 Look up | 5.2 | Clear up arrow, useful reversal | |
| 3 Fall fast | 5.3 | Clever conversion of drop into speed | |
| 4 Heavy lifting | 11.1 | The machine is legible, the run-up less so | |
| 5 Boing | 28.0 | Big timing jump for a teaching stop | |
| 6 Gertie | 14.8 | Fainting doubles as a useful action | |
| 7 Duchess | 15.1 | The box feels fair once noticed | |
| 8 Flop | 6.3 | Best collision lesson | |
| 9 Tiny | 6.7 | Clean inversion of carrying | |
| 10 Everyone at once | 29.3 | Strong combination, noisy sightline | |
| 11 Hot floor | 5.6 | Marker matters more than the scenery | |
| 12 Fall forever | 9.3 | Hard to diagnose one missing loop | |
| 13 Keep going | 8.1 | The gum reads well | |
| 14 Flop Airlines | 7.8 | Fence hides the next target | |
| 15 Frequent flyer | 6.0 | Clever second shot, little preview | |
| 16 Step stool | 15.2 | Retrieval is the clever part | A window cleaner keeps raising his bucket and leaving the ladder below. |
| 17 Special delivery | 10.3 | A throw looks plausible for too long | A parcel chute bends up into a padded receiving hatch. |
| 18 Knock knock | 9.4 | Speed versus damage is ambiguous | A pendulum tests safety glass. The stand breaks first. |
| 19 Catapult | 8.6 | The plank teaches the rule | A tiny platform scale launches a ticket into a ceiling grille. |
| 20 Good kitty | 11.9 | Best reversal, zero doors needed | A paw reaches through the ticket window to push each new stamp off the desk. |
| 21 Definitely a Block | 11.8 | Clever but easy to miss | A row of luggage photos has one empty frame with fresh footprints. |
| 22 Keep an eye on him | 15.3 | The fuse competes with the main idea | Security lamps switch on in sequence all the way to the fuse box. |
| 23 Batter up | 13.9 | The red mat needs emphasis | A punch clock swings and stamps the opposite wall. |
| 24 Return to sender | 11.9 | Satisfying reversal of 19 | An overhead parcel carousel has a single human-sized hook labeled Staff. |
| 25 Moving day | 34.1 | Good combination, hard to isolate a mistake | The unclaimed suitcase from the first fall goes past on a trolley marked Management. |

A separate hunter run used four attempts per stop, seed 1. Two exits, at 1 and 13, both used the intended idea. No demonstrated skip. The other 98 failures are weak evidence about shortcuts. The no-door win at 20 uses the intended cat interaction. The brief's claim that 16–25 are still small is stale. Their repeated finishes make them feel less distinct than their layouts.

## Door, trail and phone observations

Landscape Chromium at 932 × 430 with Reduce Motion, stationary samples after drawing twice. Each cell gives calls / triangles / passes, including other views. These are scene costs, not frames per second. At 12 and 17 the same pair of aim directions did not establish a link, so they are excluded from this comparison.

| View | Before | Linked |
|---|---:|---:|
| 1, opposing views | 28 / 59,264 / 1 | 168 / 256,146 / 5 |
| 10 | 50 / 50,514 / 1 | 145 / 149,160 / 3 |
| 14 | 46 / 56,632 / 1 | 126 / 158,128 / 3 |
| 25 | 41 / 47,926 / 1 | 120 / 78,078 / 3 |
| Outside | 44 / 152,588 / 1 | 121 / 235,814 / 3 |

The first door filled with tiles. The linked pair left a rectangular rim. At 3, adjacent colors were easy to separate. Stop 1 repeated shots at the same wall point gave centers 1.325 m apart for a 1.2 m opening. A near-edge floor shot slid inward. I also checked wall, ceiling and floor placements, nearby corners via station geometry tests, and 80 rapid synthetic replacements per motion setting. Both doors reached the open state each time. Reduce Motion freezes pixel drift but keeps the opening burst. The close-up animation still deserves a comfort check. I left its appearance alone.

The shot starts from the muzzle in `game.js:353,551`. The pink ribbon was visible beside the gun at 2. Outside, alternating colors left trails that cleared by the two-second picture. The shader fades each point over 1.15 s and has four slots, so rapid bursts can recycle older haze. The ten-minute world simulation recovered from 38 falls on seed 1. I also inspected Home and tried Call outside. Free roam has enough activities. I'd fix navigation before adding acreage.

## Announcements and comedy

All 16 files decoded. Mono RMS was −20.7 to −19.2 dBFS, with the largest sample about 72% of full scale. These values don't establish intelligibility over the train. The switch noise starts immediately. The first caption targets 100 ms into each recording after the 1.1 s chime lead. The second uses each recording's own measured beat. In Chromium the simulated first tap started audio. On the final run all 16 played in sequence through the speech module with chime scheduling, without fallback. Against the recorded source start, the first callbacks were 2–45 ms late and the second 1–19 ms late. These are callback times, not measurements of when pixels reached the screen. The slider preview, silent fallback, delayed decode and cancellation were exercised. I could measure playback but could not judge the performances by ear. An actual call, app switch and first Safari tap remain phone checks.

**Five keepers, in order**

1. Land hard and wait for the suitcase after “Your luggage is still upstairs.” The player causes both the setup and the interruption.
2. Send a third bag through Returns. The counter escalates before a line has to explain it.
3. Enter 6 and look straight at the goat while the announcement denies it.
4. Hit the vending machine. “He is your change” gives the block an immediate job.
5. “The sign was already paid for.” A transit budget explains the name in six words.

**Five weaker lines and replacements** · Suggestions only.

| Cue | Weak spot | Proposed line |
|---|---|---|
| Idle, Kevin's name | A comparison without a surprise | “Doris is my work name. My work name has requested a transfer.” |
| Idle, hearing his name | Explains the joke | “I applied to be Dennis. The last two letters were out of service.” |
| Win, “Yes. That Doris.” | Assumes the player heard the setup | “Thank you for riding with Doris. I shall leave the badge for the night shift.” |
| Idle, speaker test | Predictable success | “This is a test of the left speaker. Would the right speaker please stop helping.” |
| Repeat wall, dinner | Generic teasing | “The wall has filed a second report. It has used the same dent.” |

The grandfather and single-badge stories work because the official record changes. Give one explanation on an early quiet platform, contradict it after a later win, and let a final badge change settle nothing. Keep the bureaucracy as the target. The actor's voice and gender need no explanation.

## Scores

| Area | /10 | Why |
|---|---:|---|
| Rooms | 8 | Role reversals pay off, especially 19 and 24. |
| Free roam | 8 | Diving and returns reward experiments. Finding the next place is harder than understanding it. |
| Flying | 8 | Strong momentum, little recovery information at 12. |
| Controls | 8 | Two clear colors. Tight midair turns still need real thumbs. |
| Look | 8 | Tile silhouettes read well. The late corridors need landmarks. |
| Sound | 7 | Provisional rating for playback and timing. Voice coverage drops after 15. |
| Humor | 8 | Physical callbacks land more reliably than random idle lines. |
| Teaching | 7 | Early arrows help. Five lights don't communicate the speed rule alone. |
| Store readiness | 6 | No sustained hardware run or interruption sign-off. |

## Verification

| Command or check | Before | Final |
|---|---|---|
| `node test/all.mjs` | 23/24, curved walk exceeded limit | 24/24 |
| `SEED=2 node test/all.mjs` | 23/24, same failure | 24/24 |
| `node test/all.mjs page` | 18/19, speedpage timeout after 187 s total | 18/19, speedpage timeout after 192 s total |
| `test/safari.py`, Linux WebKitGTK | Passed | Passed |

The page runner couldn't find the virtual display command in its default path. Both separate WebKit runs used a local launcher pointing the script at the installed driver. Nine scripted touch wins including 25, linked views, music only outside and no page errors. This is desktop WebKit. Chromium used software rendering. No iOS simulator or iPhone was attached.

The page runs exercised portrait and landscape, menus, pause, restart, equipment, look speed, recovery after damaged saves, blocked storage and older tabs. The final thumbs suite reported 1,240 touches. The stars suite passed eight checks including separate best time and fewest doors across runs, migration and a genuine zero-door score. Attainable by script says little about the difficulty of earning three stars with a thumb covering a landing marker.

Focused regressions failed on the previous behavior and passed after the changes. The new deliberate breaks were caught in test copies. `FIND=1 node test/breaks.mjs` matched all 260 targets. I did not execute all 260 mutations. The full rules runs used normal counts. Only the targeted mutation runner uses shortened runs.

For the isolated speedpage retry I changed only the local import path and automation waits to 240 seconds in a temporary copy. All eleven outdoor steps, all five tour stops, restoration after switching away, layout and save assertions passed. The committed timeouts are unchanged.

## Next three actions

1. **Device QA** — On an iPhone 15 Pro Max in landscape, log fps, heat and dimming at start, five and ten minutes outside with both doors open. Repeat the opposing views at 1 and the flights at 12, 14 and 17. Compare one visible door against two.
2. **Audio QA** — From a cold Safari start, tap Play once. Check the chime, both caption beats and the slider against train noise. Pause during the first clause, restart during the second, then take a call and switch apps during luggage. Check that no old clip speaks over the next stop.
3. **Level and writing team** — Watch a new player try 18 and 21 without hints. Prototype the lamp gauge and dust trace. Put the first badge explanation on an early quiet stretch and count how many players encounter a conflicting explanation before the finale.

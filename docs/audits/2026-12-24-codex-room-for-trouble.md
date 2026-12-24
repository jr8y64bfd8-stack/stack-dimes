# Room for Trouble · Codex review · 24 December 2026

I would pay for a finished version. I would wait on this build.<br>
I would come back tomorrow for the liar and the floating islands.<br>
The best moment was hearing “I weigh exactly one block” and turning around to an empty floor.<br>
The biggest problem is that the game lies even when the character doesn't.<br>
Three late rooms fell to a running throw, including two whose hints told me it wouldn't work.

## Against good paid iPhone puzzles

| Area | /10 | Why |
|---|---:|---|
| Rooms | 7 | Excellent changes of premise. Three big setups collapse to a footrace. |
| Free roam | 7 | The giant face is a terrific landmark. I learned how to fall before I learned where to deliver anyone. |
| Flying | 7 | Chaining shots feels risky even with the slowdown. After a miss I couldn't tell whether speed or aim was wrong. |
| Controls | 6 | Looking and walking together work. The most useful combination, running and throwing, is barely taught. |
| Look | 8 | Strong silhouettes and expressive faces. The little signs lose to the sky and that giant face. |
| Sound | 6 | Provisional. Call has useful text backup. I can't judge the balance on phone speakers here. |
| Humor | 8 | The liar earns the joke by moving. “Frequent faller” made the fifth fall worth it. |
| Teaching | 5 | The first prompts respond to what I do. Later hints rule out perfectly good moves. |
| Store readiness | 3 | I reproduced lost progress and a dead Play button. The finale still needs an end-to-end touch run. |

## What I played

Branch `room-for-trouble`, da6c52c. I opened the whole brief and saw its solution list before play. That spoiled the blind test. I used the supplied driver's screen controls and pictures before inspecting game logic or solution tests. Treat these as observations about execution, never evidence that someone new will discover the answers. A try is a fresh movement or shot sequence. Camera surveys and continuing the same run don't add tries. “Open” means I stopped short of the exit. Later simulation experiments are separate.

| Room | Screen tries | First approach and verdict | Later shortcut checks |
|---|---|---|---|
| 1 | 3, clear | Far wall then floor. Obvious link, awkward exit facing. A side wall, turn and sidestep worked. | None found |
| 2 | 3, clear | Shot almost vertically both ways and kept seeing the floor. Clever once I offset the ceiling shot. The hint about strips came too late to help. | None found |
| 3 | 3, open | Aimed down from the edge and high behind me. Clever speed trade. The hint explained speed but didn't help line up the pit. | None found |
| 4 | 2, open | Tried linking the sides, then grabbing at the glass. The hint that glass stops short of the ceiling was genuinely useful. Clever. | None found |
| 5 | 1, open | Ran and jumped toward the jelly. Obvious bounce, unclear how high to start. | None found |
| 12 | 1, open | Tried a vertical loop and retargeted yellow. Got “Ow. Ow. Ow.” Timing felt random. | Flight bot tested separately |
| 16 | 1, open | Tried grabbing and jumping toward the outline. Missed the pickup. Obvious destination. | None found |
| 17 | Simulation only | Tried adding a run to the throw. Obvious. | 6/6 level-ground throws cleared |
| 18 | 1, open | Walked toward the pane, tried grab and throw, had nothing in hand. Obvious target. | 4/4 running throws cleared |
| 21 | 1, open | Picked it up, dropped it and looked away. Clever, and the funniest reveal. | None found |
| 23 | 1, open | Tried turning to throw toward Flop, missed the grab. The connection between mat and pane felt random. | 4/4 cleared without Flop |
| 24 | 1, open | Jumped toward the plank. Clever reversal, unreadable launch distance. | Ordinary Drop worked in the bot route |
| 25 | 1, open | Turned right and tried to grab and throw. The pane was obvious. Sorting out the two pads from the entrance felt random. | 4/4 broke glass, separate route won 11/12 |

**Outside at one minute.** I thought I should use Call to find twelve blocks, and probably collect 28 pink things. I didn't know where to put the blocks or why I should leave a portal behind. I had already earned Frequent faller. I continued with twelve roughly 45-second circuits of turns, jumps, walking, strafing and calling. That's ten minutes on the driver's clock, including falls. Chasing voices was fun. Repeated empty returns got old. “The wall started it” was worth a detour.

## Findings in priority order

Paths below are relative to `room-for-trouble/`. Use disposable profiles for save tests. Coordinates are metres, with horizontal positions written as (x,z). The running throws used the unchanged simulation at 120 steps per second with ordinary movement, grab, forward throw and walk inputs. No repositioning or velocity edits in those shortcuts.

1. **Broken preferences erase valid progress. Seen in Chromium and WebKit.** Store a valid `rft-save` with last 11, a best time and Pip home. Put a single opening brace in `rft-set`. Reload and select room 2. I read back `{"best":{},"last":1}`. The first parse throws, the second never runs and selecting a room overwrites the good record. Parse independently and preserve unreadable data until recovery. game.js 23, 26, 631.
2. **A partial save can disable the game. Seen.** With valid settings, save `{"best":null}` and reload. Both engines threw at Object.keys and left Play disabled. Separately, pass world data with `home: {}` or `feats: 2` into begin. Both threw in Node. Validate nested fields, retain good siblings and filter seat names before indexing. game.js 23, 727–729 and world.js 141–144.
3. **Room 17's first hint is false. Seen.** Carry the block to (0,5.5), face the distant pad, run forward for about 0.72 s and throw about half a metre before the edge. Back up and walk out left. Six pitches from level to 33° up all won with zero portals. The negative test waits 0.35 s after aiming, killing the run. Keep the trick if you like it, but retire the hint and test running releases. levels.js 156–162, sim.js 426, test/blocks.test.mjs 28.
4. **One throw skips three glass puzzles. Seen.** Grab the block, stand at (0,2) in 18 or (−3,3) in 23 and face the pane squarely. In 25 use the impostor at (−1,−3), facing east. Aim level. Run and release after 0.25, 0.40, 0.55 or 0.70 s. All twelve broke glass. Walk through in 18. In 23 retrieve the block, drop it on the pad and go around it to the exit. Both rooms won at all four timings with zero shots. In 25 this skips only the opening. Walking adds 4.6 to a 9.5 throw against a 12.5 break threshold. Glass also counts sideways speed. Preserve the satisfying throw somewhere, then change the approach geometry where it kills the room's whole idea. sim.js 53–55, 158–165, 426, levels.js 169, 203–210, 221–229.
5. **The finale bot cheats. Seen in the test.** Run Moving day and follow the first pad sequence. The helper hides the held block to fire twice, can give it a corrective velocity and finally teleports the player out of the pen. Try Yellow while carrying in the actual game. It throws. The six wins don't establish that a player can get in and back out. Record a run using the same input path as the phone. test/blocks.test.mjs 13, 40–44 and game.js 541–543.
6. **The bot gets a custom throw. Seen.** Run Batter up alone, then repeat in scratch with 9.5 instead of 6.2 on line 38. Only 4/6 won. Two missed the glass. Players get 9.5 or a 1.4 drop. Return to sender also uses a 0.2 release, though replacing that with normal Drop still passed 6/6. test/blocks.test.mjs 38–39, sim.js 55, 419–426.
7. **The best outside tip arrives after the mistake. Seen.** Start outside, walk straight past the signs and press Call. The opening prompt invites shooting anything. Only after carrying someone far from home for 563 eligible frames does the HUD suggest saving a home portal. That's about 9.4 seconds at 60 fps or 18.8 at 30. The counter also survives dropping someone away from home. Put “Leave Yellow here. Bring them back through Pink” by the first shot and count elapsed time. game.js 682, 690–694 and world.js 48.
8. **Outside allocates heavily even standing still. Seen in V8, phone impact uncertain.** Run WORLD through begin, warm up 600 steps, then sample 2,400 steps with Node 24's HeapProfiler at 8 KiB including objects collected by minor and major GC. I saw about 142 MB/s idle and 73 MB/s walking in a curve (y 1, dyaw .004 per step), versus 2.0 and 2.8 MB/s moving in 18 and 25. A second run summing V8 GC allocation counters gave 122 and 70 MB/s outside. These are separate samples of allocation churn, not retained memory or proof of dropped frames. Profile contacts before rewriting all vector math. The idle run attributed about 52 MB/s to push and 30 to qRot. Walking put spin first at 20 MB/s. bodies.js 18, 55, 62 and sim.js 23.
9. **Reduced motion still steers the view. Likely comfort issue.** Start fresh with reduced motion enabled. In flight release the look finger and wait for automatic tracking. The preference defaults tumble off and removes CSS transitions. The tracking branch still changes aim. Give it its own switch. game.js 22, 511–513, sim.js 396, index.html 85.
10. **Done resumes a fall. Seen in WebKit.** Pause in midair, enter Your gear, then press Done. The menu vanishes and the next frame advances the fall. My test dropped from 2.50 to 2.397 m in one tick. Return to pause so the player can get both thumbs ready. game.js 644–646, 655 and index.html 119.
11. **The end card counts the room number as completion. Seen.** Start a clean profile, select 25 and trigger its win. “All 25 rooms done” depends only on the current index. Check distinct completed rooms before making that claim. game.js 635–636 and test/live.mjs 29, which explicitly expects this even after skipping rooms.
12. **The luck test can never fail a lucky win. Seen in code.** In test/rooms.test.mjs 41, follow the win counter to the return. It prints percentages without an assertion. A room could clear 250 times out of 250 and still print ok. Add per-room limits and print the input sequence on any unexpected clear.
13. **Music can take several seconds to come back. Seen on Linux WebKit.** Save music at zero, reload, tap Play, then raise music. test/tune.mjs 11–12 failed its 3.5-second check. In a separate run I first saw the band active at 4.11 seconds with one-second polling. Loading the tones starts on demand. Show that loading is underway and measure on hardware before treating this as permanent silence. sound.js 124–129, 144–146.

## What the tests actually establish

| Suite | Result |
|---|---|
| Node | walls.test, fly, blocks.test, world.test and luck2 passed. rooms.test also passed, with zero outside or rescued counts across all 25 rooms. Its separate 250-trial bot reported 5% wins in 18 and 3% in 11. |
| Chromium | look, menuflow, gearflow and outlive passed. The sound measurement finished with no page errors. |
| Chromium live | Failed five checks including first shot, hint and throw. A scratch rerun with touch events spaced 15 ms apart by timestamp passed everything. The original uses wall time while game.js 593 rejects taps at 260 ms. This is a timing-sensitive test result. |
| Playwright WebKit | flight, again, seam and menuflow passed. All five flying scenarios won. Outside stayed airborne for six trips with three taps. tune failed the unmute deadline. |

Initial Chromium runs hit 30-second navigation timeouts under software rendering. I extended navigation and startup waits in a scratch harness and used the same game files. The optional menus screenshot sweep and perf and perfout timed out, so I have no comparable frame times. The numbers below come from separate probes.

**Room 25 is beatable without the bot's special powers.** I reused the walking and aiming helpers with an assertion against firing while holding, used launch with travel time, and removed the position and velocity edits. After the running throw, stand near (2,0). Shoot the ceiling above the enclosed pad at (−4.5,10,−3.1), then the floor at (2,0,2.4). Fetch the real block, stand near (2,0.5), look down about 29 degrees toward the floor portal and drop. Send only the block through. Now set up the sightline, carry the impostor to the other pad and back out watching him. This won 5/6 on seed 1 and 6/6 on seed 2. One pickup failed. These were simulation inputs with exact aim, not touch runs.

**Abuse checks.** I tried a straight run with jumps and grab/throw attempts in all 25 rooms. No six-second win. In 120 staged room 1 cases I paired floor openings near an edge with floor or corner wall exits, started partly tucked into the first, turned and replaced a portal at varying ticks. There were 105 crossings and no nonfinite speeds or eyes outside the room bounds with 40 cm tolerance in 1.5 seconds. Short probes can't rule out a jam. The WebKit seam test's largest mismatch was 2.54% of pixels, ceiling to floor.

**Three deliberate breaks in scratch copies.** These are actual exit results, limited to the three suites shown.

| Change | walls.test | fly | blocks.test |
|---|---|---|---|
| Gravity 16 → 8 | passed | failed | failed |
| Player keeps just 10% of velocity through portals | passed | failed all five | passed |
| Pads always down | passed | passed | failed |

Walls checks geometry. Its passes make sense. The speed result shows why a green block suite alone says little about flying. The misleading passes are the stationary throw check and the custom moves in 23 and 25. Also, blocks.test line 5 accepts five successes out of six. luck2 line 6 allows six lucky wins in sixty.

**Rendering.** The installed browser was Chromium with software rendering. System WebKitGTK required root, so I used locally unpacked Playwright WebKit 27.2 instead of the Python Safari wrapper. Both engines drew 1, 10, 18, 19, a portal pair, outside and the cave. Both registered a touchscreen tap and placed a portal. I compared 396 × 755 pictures of room 1 and spawn side by side. The controls, exits and skyline agreed. At spawn both reported 152 calls and 139,342 triangles. Both drew after rotation and reloaded after forced WebGL loss. That reload discards the current attempt (game.js 728). The shadow pattern in land.js 80 matched exactly once in the bundled shader. A future change could silently remove that match.

**Audio.** I measured the game's six existing tracks in an offline Chromium mix, both sliders at full, one seed and 30 seconds each. Long Dark ran loudest over the first 22 seconds at −15.3 dBFS RMS, Ice Rings quietest at −18.8. Adding win, launch, jump and speech together at 22 seconds produced absolute peaks between 0.961 and 0.964. No clipped samples in those runs. This says nothing about whether a small speaker masks the voices.


**Saves and interruptions.** WebKit migrated an old numeric best to Mind the gap and the old sound-off flag to volume zero. When storage reads and writes threw, I could still start and load room 4. Saving via pause while carrying Pip, then reloading and walking outside again, put him back at (5.4,0.31,24). The save contains seated names, not a carried position. Take me home while carrying nearby Pip kept him in hand in both engines. I didn't establish how reliably a distant block follows.

**Touch and access.** Chromium's look test placed a tap within 0.00 m at displayed precision while walking and turning. The captions, named Menu button and written Pink and Yellow buttons help. The aiming cross still depends on color, the walking touch zone is fixed to the left and room tile labels omit the time or “new” shown visually (game.js 587, 638, 681 and index.html 89–104). Try a shape change for the active color and include completion state in the spoken label. I didn't test actual VoiceOver, color perception, phone calls, silent mode, background suspension, thermal slowdown or real thumbs. No Linux result establishes iPhone performance.

## What Claude oversold

- Random wandering is a poor substitute for a player trying one obvious idea repeatedly. The luck2 run found just one lucky win in 600 attempts, room 18 at 41 seconds. It missed a whole class of reliable shortcuts.
- “Real taps” in flight.mjs includes directly creating portals, moving the player and setting yaw (lines 7–10 and 18). It does test the marker. It doesn't test finding, framing and hitting the shot with a thumb covering it.
- “Closing the page” in gearflow and outlive is a reload. These tests don't kill an app mid-carry. The gear test even expects the jump straight back into action after Done.
- The render estimates at spawn were accurate. The bigger unknown is how the phone handles sustained allocation and drawing together. Measure both before changing the look.

## First three changes

1. **Claude** should split and validate the saves first. Add corrupt-settings, null-best and bad-world fixtures that check the good data survives the next write.
2. **The owner** should decide where a running throw deserves to win. I'd keep 17 as a discovery, replace the false hint and preserve the distinct tricks in 18 and 23. **Claude** should then adjust those rooms and test the full range of moving throws.
3. **Codex** should replace the special bot actions with recorded player inputs and make the luck test enforce its claim. Start with the 25 route above. **The owner** should verify it on iPhone, then compare frame rate at spawn and the Needle with zero and two portals.

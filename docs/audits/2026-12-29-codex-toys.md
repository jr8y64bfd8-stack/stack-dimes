# Room for Trouble · Free roam toys

The work starts at `513e570` on `codex/room-for-trouble-toys`. The last gameplay commit is `deb7041`. Each numbered change has its own commit. The later commit `71386ac` only touches browser tests and their regression checks. The private phone copy has not been updated.

## What to try

| Item | State | How to see it |
|---|---|---|
| 1 · Calendar | Done · `4fe33b2` | In a disposable save, merge nine later completed tickets and punch today's ticket. The active row survives, future rows go first and earned paint stays. Merge today's stamp with a later one in either order. Today's dare still counts. See the future-date cases in `test/pass.test.mjs`. |
| 2 · Daily Express | Done · `9f2a991` | Open Daily Express on an empty save. All three stops come from the first five. Once three distinct stops are available, the pool uses finished stops and the current campaign stop. Punch once, change campaign progress and reopen the same ticket. Its route stays put. |
| 3 · Flying anchor | Done · `a709ec0` | Throw a case straight up, stick the Plunger to it and hold. You stay on the ground. Item 7 gives the case the return trip. |
| 4 · Passenger policy | Done · `d99a9f8` | Pick up a lost block or Kevin and use Pause → Fast travel. The passenger gets off before departure. Repeat with luggage and it stays in your hand. |
| 5 · Arrivals | Done · `2e02cd1` | Travel while a speech bubble is up. Check the arrival at Goat Rock, Car Wash and Track 2. The view faces the activity and the old bubble and large sign are gone. Stand still at Goat Field and Goat Rock for the first 4.5 seconds. Nearby goats wait. |
| 6 · Smaller fixes | Done · `1f57f99` | Interrupt just after the last spoken word or stall the page across the second subtitle. Check for a single ending. Take the first clock and brush a wall. Throw it through linked doors repeatedly. Loose decor has a speed limit. Damaged ticket and album data go to the existing recovery store. The hang fixture supplies a door rotation and the speed test recognizes the empty album. |
| 7 · Plunger | Done · `c213c30` | In free roam equip the Plunger with empty hands. Tap Stick on a suitcase, a mounted clock or a light character. They spin toward you and the cup lets go. Try a heavy upright passenger or a wall and hold to reel yourself in. |
| 8 · Props | Done · `5b9d55f` | Throw a pot hard against the ground at Bloom Depot. It bursts and returns after three seconds. Throw a clock near a group and wait 2.6 seconds. The group jumps. Throw a radio through linked doors to bend its eight-second burst of interference. Throw a suitcase to get a squeaking duck for two seconds. A parcel springs straight up. In puzzle stops alarms leave puzzle bodies alone. |
| 9 · Cone chain | Done · `08b2a27` | From the starting platform throw the nearest cone at the red case, then try empty paving and the other cones on fresh visits. A direct hit carries farther. Nearby cones can relay the kick. |
| 10 · Stop props | Done · `6db83a4` | Compare the clock in Mind the gap, the paired suitcases in Flop Airlines, parcels in Special delivery and the packing job in Moving day. Shoot the wall fitting, then the floor under the luggage. The fittings use separate physics. The wet floor also takes its reflection during loading. |
| 11 · Wrong train | Suitcases done · `deb7041` | Take the red suitcase on Fast travel to Track 2. Walk between the platform posts to the lip. Aim low across the tracks and throw just as the train nose arrives. Watch it travel on the roof, then use Fast travel to Twins to catch the landing. The other unloading bend sends luggage to Car Wash. The optional goat ride is deferred. |

## Verification

All 30 rule suites passed on both seeds. All 23 browser suites passed across the original run and individual reruns. WebKitGTK passed separately. The original 316 mutations and two later additions were caught across two runs. A real iPhone is still needed for sustained performance and interruption testing.

- Both toy seeds passed all seven cases. The Track 2 test used player actions from the starting platform through boarding and checked the landing at the Twins. The Car Wash test started the case in contact with a car.
- All 25 intended solutions finished with props and again with the same seed and no props. All 15 rig tests passed. The projection check covers the initial camera, both handed layouts and both orientations. It cannot keep a prop clear of a button after the player turns.
- The three previously missed mutations now trip assertions under seed 2. The wall test puts a thin obstruction within the first five centimetres. The lamp mutation now hits the current lettering at its real height. The hoop test sends a player up through the rim and back down, since the ball already has a separate downward check.
- A WebKitGTK sweep at a requested 932 × 430 window sampled each stop after 30 ticks without doors. The first and second play frames peaked at 51 draw calls and 66,398 triangles in Keep going. Before priming the reflection, the first frame in Mind the gap used 134 calls and 705,804 triangles. The two free roam entrance samples stayed at 53 / 191,341 and 46 / 158,133 before and after priming.
- Forty cone throws from fresh starts used eight targets and five seeds. Eight throws launched one prop, ten launched two, seventeen launched three and five launched four. Hitting the red case launched three in all five runs. The result depends on aim, not a random bonus.
- A focused seed 2 run caught all 34 original additions. The two later tests for the simulated clock and map rotation passed under both seeds, and the seed 2 finish suite caught all seven of its mutations including those two. All 318 targets matched source text.
- Seed 2 quick reruns outside the mutation timeout passed 11 floating-jump tests, 41 room tests and 23 block tests. The room suite included all 25 bare and decorated solutions, shortcut checks and the random-play soak.
- `test/safari.py` passed with the Linux WebKitGTK driver in isolation. It checked the first frame in four stops, linked views, outside, the cave, nine touch solves, audio transitions and page errors. Two earlier runs alongside Chromium missed the 2.5 second music startup target at 4.1 and 5.6 seconds. The isolated run found music already playing at the first poll. No audio threshold was changed.
- `SEED=2 node test/breaks.mjs` exited during its baseline checks. The four-minute limit expired in float, rooms, blocks, spots, world, roam and station while other suites were running. That attempt stopped before the mutation sweep. In addition to the separate checks above, all eight placement checks and the world suite passed outside that timeout. The ten-minute simulation visited six areas and recovered from 34 falls.
- `node test/all.mjs` and `SEED=2 node test/all.mjs` passed all 30 rule suites on each seed. Each had completed 29 when the workspace stopped. The final suite, `node test/rooms.test.mjs`, was run separately on both seeds and passed all 41 checks each time. That includes 300 scripted wins across the two seeds, one bare and five dressed runs per stop per seed. All seven suites that timed out in the mutation precheck passed outside its limit.
- `node test/all.mjs page` passed the first nine Chromium suites. Gear portraits timed out under load. After reconnecting, the gear test passed with CPU-heavy tests paused, including persistence after reload. The repaired hanging-sign test also passed. Browser tests resumed individually. The free roam page reached its 30-second startup timeout during concurrent rendering and passed with longer waits.
- The full seed 2 retry caught **316 of 316** faults before the two browser timing checks were added. A temporary copy of the runner used two workers and a one-hour ceiling per test. No timeout or crash counted toward the total. Every mutation and assertion was unchanged.

- Chromium completed 1,199 simulated touches. Both rotations, free roam interactions, save recovery, menus and the full speed tour passed. The graphics benchmark stayed under its 30 MB/s allocation limit in all eight samples. Free roam with two open doors measured 18.1 MB/s normalized to 60 frames per second. The late-shader checks passed for stops 1, 2, 3, 4, 8, 13 and 22. The host used software rendering, so its draw times cannot predict phone frame rate.

### Browser timing

The first speed run reached all eleven stages but timed out taking a screenshot. A longer wait exposed a second issue. The benchmark subtracts the measured time to build a stop. The simulated browser clock originally skipped that interval and ran out of frames in the second stop. It now includes synchronous construction time once per load. The rerun completed the five-stop tour and returned to the saved stop. The empty-album comparison, background interruption and scene restoration checks passed.

The first phone rotation checks read the old nine-column map 150 milliseconds after rotation. They now wait for the portrait layout before measuring actual tile positions. Both 740 × 320 and 844 × 390 went from nine columns to five. The browser tests now use the configured `WAIT` value for slow local actions. The successful reruns used `WAIT=480000` on the software renderer. Gameplay timing is unchanged.

## Remaining checks

- Verify startup, interruptions, caption timing and the volume of simultaneous effects on an actual phone. Test the first touch after resuming from another app.
- Check sustained frame rate and heat on an iPhone 15 Pro Max, including a crowded alarm, open doors and train rides. The rendering counts above cover entrance views. They do not measure device frame time, peak effects or the cost of loading the wet floor.
- Try the luggage drop from Track 2 with touch controls. Check whether the train is easy to hit and whether a new player realizes where to look for the duck. Goat rides remain optional.

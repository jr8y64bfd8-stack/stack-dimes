# Room for Trouble · 7.4/10

I'd pay for the puzzle run after a real phone performance check.
I'd come back tomorrow for the swing over the pool and to try taking luggage around the loop.
The best surprise is discovering that a well-timed release can skip the whole pool.
The weakest moment is landing on a new island and having to sort through competing instructions.
The biggest unknown is whether a new player even discovers that the ramps are usable.

## What changed

I audited the crossings at `f9e2414` on `codex/room-for-trouble-toys`. The team tested boarding, swing releases, the coach and conflicting instructions separately. I used scripted player inputs, a browser with phone-sized views, screenshots and a simulated clock. I knew the solutions. None of this measures how quickly a new player will solve a puzzle.

| Severity | Where and how to reproduce | Evidence and disposition |
|---|---|---|
| High | Select Track 2 at the train. Walk toward the old marker. It points through the parked train. Court points across open space. Eight Express stops had no walking selection. | Seen. `routes.js:102`, `game.js:1102`. Fixed in `85b0385`. Routes include ramps, paths around obstacles, transfers and a bridge. The distance estimates the remaining route. Race gates keep their own bearings. |
| High | Ease forward at quarter stick on the zip line to Lower Deck. The old speed threshold could let you walk right off. Moving almost sideways could put you back on. | Reproduced. `crossings.js:74`. Fixed in `62b02f7`. Boarding now checks heading at any stick strength. |
| High | Carry luggage through the air lift or long swing. The old grip lagged far enough behind a fast ride to drop it. | Reproduced. `sim.js:781`. Fixed in `8dda631`. The grip accounts for ride velocity. Intentional throws still release. |
| High | Jump at the bottom of the swing, as the old guide suggested. You kept horizontal speed but usually fell short. | Reproduced. `crossings.js:99`. Fixed in `2feaa39`. A timed release redirects speed upward. An early release can still miss. Holding on takes you to the near bank. |
| High | Walk straight up to Hugs or aim paint at him from the road. The new zip sign stopped both interactions. | Reproduced. `world.js:209`. Moved the sign in `add0157`. Both seeds produced a 4.6 m rise and a 16 m flight. Tested the earlier obstruction on the Pip route too. |
| Medium | Run the curved walk in `test/perf.test.mjs`. Both runs exceeded 12 MB of allocations per simulated second. | Reproduced at 12.6–12.7 MB/s. `bodies.js:39` and `sim.js:149,890`. In `3646989` distant walls drop out early and two loops no longer allocate iterators. Immediate repeats measured 11.3–11.4 MB/s. The limit is unchanged. |
| Medium | Repaint on the exit shelf in Look up. The coach used to send you back to the first door lesson. | Reproduced. `coach.js:27`. Fixed in `0989c0b`. It recognizes the shelf and teaches again if you fall off. |
| Medium | Take the zip from Twins to Goat Rock. A nearby goat could begin a charge before the landing grace period. | Reproduced. `actors.js:40`. Fixed in `e94aec3`. Goats also wait during the crossing. |
| Medium | Arrive on Lower Deck. The old guide suggested riding right back or walking to a block across the void. Pass a ramp in a race to lose the race instruction. | Reproduced. `guide.js:60`. Fixed in `480363b`. Arrival activity, race progress and direction of travel now matter. |
| Medium | At Goat Field take the catapult to Goat Rock. In flight the nearest bank can still be behind you. Bringing Pip home, the old distance cutoff could hide the arrow outside the plaza. | Checked by player tests. `guide.js:45`. Fixed in `85b0385`. Directions wait for landing and the block has to reach the drop area. |
| Medium | Select Track 2 in landscape. The Pink button masks part of the distance. | Seen at 852 × 393. `routes.js:133`. Fixed in `678f02a`. Checked mirrored and standard layouts at 932 × 430. The label now avoids the buttons and sights. |
| Medium | In the first lesson, pause and swap hands. The text still named the opposite thumb. | Reproduced in the browser. `game.js:991`. Fixed in `af29132`. Tested both settings. |
| Medium | Walk well away from a marked path and turn guidance back on near a lamp, sign or ledge. | Open risk. `routes.js:108` chooses a nearby path without checking line of sight. A scripted lap snagged a lamp twice near Tiny before the route changes. The new tests cover marked trips, not every possible re-entry point. |
| Medium | Run the seat mutation under high load. A child killed after four minutes was credited with catching a defect. | Seen. `test/breaks.mjs:393`. Fixed in `d6a4ff3`. The repeat failed on the actual Pip assertion. |
| Low | Arrive at Lower Deck for the first time as a passenger speaks. The discovery card can cover the speech bubble. | Seen at 852 × 393. `index.html:42`. Open. Queue the bubble until the card clears. |
| Low | Start Step stool in landscape. The gun obscures part of the block while the yellow wall outline gets your attention. | Seen at 852 × 393. `levels.js:264`. Open. Trial a small change to the initial view. Keep the gun size. |

## Ratings

| Area | /10 | Why |
|---|---:|---|
| Rooms | 8 | The same falling trick takes on new jobs as the weights, animals and glass appear. |
| Free roam | 7 | It is possible to plan a physical loop now. Some landings still feel like the back of a building. |
| Flying | 8 | The release window gives the swing a second use. The lift spends part of its climb staring at the underside of the island. |
| Controls | 7 | Slow boarding feels fairer. The HUD still has to fit several competing signals. |
| Look | 8 | The wet tile, failing lights and enormous adverts sell the station. The squat pillars and signs are harder to read from the air. |
| Sound | 6 | Provisional. Timing tests can catch a lost caption. Speaker balance in a noisy room is unverified. |
| Humor | 7 | A suitcase making the whole jump with you beats another notice about the train. |
| Teaching | 7 | The shelf and handedness fixes help, but a new player can miss how to board. |
| Release readiness | 5 | The long phone session, heat and real touch accuracy remain unmeasured. |

## Puzzle check

Each of the 25 stops finished on the first scripted browser attempt. Each also passed 12 rule runs, five dressed and one bare on each of two seeds. The table shows simulated seconds and shots for the default browser controls. These are scripted attempts. The judgments below refer to the intended move. I did not run a new exhaustive shortcut search.

| Stop | Seconds | Shots | Read | What to watch for |
|---|---:|---:|---|---|
| 1 Mind the gap | 5 | 2 | Obvious | The exit makes the first goal clear. |
| 2 Look up | 5 | 2 | Clever | Repainting after landing used to undo the lesson. |
| 3 Fall fast | 6 | 2 | Clever | The billboard gives the fall a target. |
| 4 Heavy lifting | 12 | 2 | Obscure | Ramming a machine is easy to miss. |
| 5 Boing | 29 | 2 | Clever | The board needs a second hit even from behind. |
| 6 Gertie | 99 | 26 | Clever | A faint becomes a temporary weight. Watch for repeat shots. |
| 7 Duchess | 16 | 2 | Clever | The box explains the cat. |
| 8 Flop | 6 | 2 | Clever | A slap becomes propulsion. |
| 9 Tiny | 7 | 3 | Obvious | The heavy passenger is the tool. |
| 10 Everyone at once | 24 | 2 | Demanding | Timing the faint crowds the other two lessons. |
| 11 Hot floor | 6 | 3 | Obvious | The marker carries the shot. |
| 12 Fall forever | 10 | 3 | Clever | The silhouette sells the loop. Counting the falls is harder. |
| 13 Keep going | 8 | 2 | Obvious after setup | The chain plays itself. |
| 14 Flop Airlines | 8 | 2 | Clever | The fence hides the next target until the launch. |
| 15 Frequent flyer | 7 | 4 | Demanding | The corner leaves little time for the second shot. |
| 16 Step stool | 16 | 2 | Obscure | The prop is too easy to overlook. |
| 17 Special delivery | 11 | 2 | Flexible | A running throw is an accepted alternate route. |
| 18 Knock knock | 10 | 3 | Clever | The glass asks for speed instead of accuracy alone. |
| 19 Catapult | 9 | 2 | Clever | Trading places with the weight reads well. |
| 20 Good kitty | 12 | 0 | Clever | The cat undoes exactly the work you need undone. |
| 21 Definitely a Block | 12 | 2 | Clever | The impostor makes a familiar shortcut unreliable. |
| 22 Keep an eye on him | 16 | 2 | Obscure | The lights and sight line are two separate discoveries. |
| 23 Batter up | 11 | 2 | Clever | Letting somebody else hit the block is the solution. |
| 24 Return to sender | 12 | 2 | Clever | The player is now the falling weight. |
| 25 Moving day | 34 | 7 | Demanding | Several dependencies make a late mistake expensive in time. |

Gertie is the outlier. The touch script took 99 seconds and 26 shots on stop 6. Both rule seeds recorded 15 seconds and two shots. That gap deserves a first-time player test before changing the puzzle. The runs used different inputs and random sequences, so the comparison cannot isolate touch latency.

## What the checks prove

A pre-fix simulation covered 605 seconds of game time and about 4.7 km. It made 60 crossing attempts, with 52 clean trips, four recoveries after bailing out, two lamp snags and two goat incidents. The script repositioned by Express 12 times. This is a stress sample, not a continuous lap or a measurement of device heat.

The updated walking test starts at the train for each of 20 destinations and uses Express only to set up the 19 return starts. It follows directions with the stick, checks for falls and excludes door shortcuts. Needle ends at the base. Big Block view ends on the lookout. Reaching the top of either challenge still takes player input. A separate browser run followed the instructions to Track 2, turning and walking forward through the zip and lift in portrait and landscape.

The first full rules attempt failed on the curved-walk allocation check, the Hugs approach and paint reaching Hugs. The process was interrupted before the last room suite finished. The resumed checks use the same test files in a different order, starting with the failures.

- `test/thumbs.mjs` passed all 25 stops with button shooting, then five with wall taps enabled. The browser recorded 1,199 touch events. Every stop produced its finish card and saved a result.
- Both seeds passed all 33 rule suites on `add0157`, including all 43 crossing tests, 42 direction tests, 31 local character tests and 41 room tests per seed. Verified the list against `test/all.mjs`.
- All 23 browser suites passed across the two runs. The first nine passed before interruption. The other 14 ran individually on `add0157` with the same software renderer. The extra `test/bloompage.mjs` passed in both control layouts. In the final landscape screenshots, the active marker can cover part of a background sign. It clears the sights and both sets of controls.

- At the Free roam entrance the browser counted 39 draws and about 110,000 triangles. With both doors open that rose to 110 draws and about 192,000 triangles. Three repeat visits held at 98 loaded geometries. These counts describe rendering work. They cannot predict sustained phone performance.
- `test/safari.py` passed in Linux WebKitGTK, including touch solutions for stops 1, 11, 13, 15, 17, 18, 23, 24 and 25. This was before the last physics optimization and sign move. No physical phone measurements.
- The sign revision passed the performance suite on both seeds. Allocation sampling returned 10.4 and 10.6 MB/s for the walk. The optimization checks compare the new sphere and wall test with the original formula at 5,324 combinations of positions and radii and measure allocations over 12 simulated seconds.
- `FIND=1 node test/breaks.mjs` located all 346 edits. The targeted checks included crossing, direction, guide, shelf, obstruction, collision and test-runner failures. I did not execute all 346 mutations. The first guide batch hit the time limit in the unmodified world test. After isolating the checks and fixing timeout handling all 15 guide mutations were caught, including the seat failure by assertion.

The old crossing tests gave false confidence. A full-speed approach and a successful automatic touchdown said nothing about a timid thumb, jumping off low, or carrying something. The old small-screen check omitted the direction marker. The brief also describes the last ten stops as small. They already have halls. Their biggest issue is what the player sees and does in that space.

## Next three changes

1. **Level design** — Bring in three new players. Give them a suitcase at the train and ask them to get to Deep End. Count how many discover both ramps without opening a menu or being told where to turn.
2. **Gameplay** — Test one physical payoff for landing with luggage. See [the comedy notes](2026-12-31-codex-room-for-trouble-funny.md) for the tag experiment. Keep it only if someone voluntarily repeats the trip.
3. **Device testing** — Run the suitcase loop for ten minutes on the target phone, then repeat with both doors open. Record frame pacing, heat, thumb misses, release timing and audio after switching apps.

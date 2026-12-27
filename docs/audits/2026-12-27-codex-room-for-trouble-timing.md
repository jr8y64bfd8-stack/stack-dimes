# Room for Trouble · timing and play audit

I would try the first five stops for free.  
I would come back tomorrow for the diving boards.  
I would wait to pay until the phone build gets a sustained performance check.  
The best joke is a machine that takes your input a little too seriously.  
The biggest distraction is the announcer changing voices mid-journey.

## Ratings

Editorial judgments from scripted runs, staged browser scenes and code review. No fresh blind playtest or physical phone measurement this pass.

| Area | /10 | Reason |
|---|---:|---|
| Rooms | 8 | The late block puzzles reward planning and the new halls give the player room to explore. |
| Free roam | 8 | Calling, diving and throwing are funny even before earning anything. |
| Flying | 8 | The momentum puzzles ask for increasingly precise timing. |
| Controls | 7 | Separate aim and fire work. The gun gets very close to the bottom edge upright. |
| Look | 8 | Legible transit signs and oversized props work together. |
| Sound | 6 | Strong overhead speaker illusion on recordings. Device dialogue breaks it. |
| Humor | 7 | Physical reactions earn a replay. The best lines can still come too late for quick exits. |
| Teaching | 7 | The first five have a clear progression, with several hints competing for the same space. |
| Store readiness | 5 | Phone performance, interruption behavior and voice continuity still need work. |

## Findings and changes

1. **PA lockup, reproduced with a stalled decoder.** Return the recording bytes and leave decoding unresolved. The original timeout aborted a completed request while the current announcement held an infinite duration. `speech.js:72`, 34441ae, covers fetch and decode, cancels superseded work and guards playback completion. `platform.js:3` now reuses the noise and reverb buffers in each audio context.
2. **Voice changes, confirmed by inspection.** Enter stop 1 and then restart it. The second line can use the phone voice, bypassing the station speaker. See `speech.js:68` and `recordings.js:3`. Still open.
3. **False pass in the mute test, reproduced.** Disable announcements and enter another stop. The old test cleared the very queue it was supposed to inspect. A silent announcement could displace other speakers. `pa.js:110`, 27c730d, now checks the switch before scheduling.
4. **Premature subtitle, reproduced.** Reach the final three-part message with subtitles. The third field wrote the complete second phrase before its cue. `pa.js:154` and `game.js:879`, 27c730d, now expose only words that have reached their cue.
5. **Identical diving reveals, observed in code.** Dive at The Deep End. The first two cards establish the pattern. The third overshoots, heads follow and the little judge squashes on impact. `folk.js:32`, af3e18e. No change to points.
6. **Missed response to Call, observed in code.** Look at the large orange face and press Call. The first eye reacts 430 ms later and the other follows 360 ms after that. The blink resets both. `outside.js:46`, 364d388.
7. **The luggage setup had no physical ending.** Land above 15 m/s after the first second when the PA is free and off cooldown. The first eligible announcement promises the luggage is upstairs. After it finishes, ticket 002 looks up and takes a suitcase on the hat. `game.js:848`, `fares.css:39`, 5cefb79.
8. **Three failed shots used to get the same shake.** Fire at steel three times within 2.5 seconds of each preceding miss. The gun droops, snaps up, then gives a smaller twitch. Another shot cancels the pose. The sight and simulation never move. `sputter.js:1`, 82d5b8a.

## Scripted routes

One intended solution per seed, seeds 1 and 2. No failures. The classifications describe the scripted move. They cannot measure a new player's discovery time or rule out shortcuts.

| Stop | Tries | Read on the main action |
|---|---:|---|
| 1 Mind the gap | 2/2 | Direct teaching step |
| 2 Look up | 2/2 | Direct teaching step |
| 3 Fall fast | 2/2 | Direct teaching step |
| 4 Heavy lifting | 2/2 | Direct teaching step |
| 5 Boing | 2/2 | Direct teaching step |
| 6 Gertie | 2/2 | Character interaction |
| 7 Duchess | 2/2 | Character interaction |
| 8 Flop | 2/2 | Character interaction |
| 9 Tiny | 2/2 | Character interaction |
| 10 Everyone at once | 2/2 | Character interaction |
| 11 Hot floor | 2/2 | Timed flight or traversal |
| 12 Fall forever | 2/2 | Timed flight or traversal |
| 13 Keep going | 2/2 | Timed flight or traversal |
| 14 Flop Airlines | 2/2 | Timed flight or traversal |
| 15 Frequent flyer | 2/2 | Timed flight or traversal |
| 16 Step stool | 2/2 | Multi-step positioning |
| 17 Special delivery | 2/2 | Multi-step positioning |
| 18 Knock knock | 2/2 | Multi-step positioning |
| 19 Catapult | 2/2 | Multi-step positioning |
| 20 Good kitty | 2/2 | Multi-step positioning |
| 21 Definitely a Block | 2/2 | Multi-step positioning |
| 22 Keep an eye on him | 2/2 | Multi-step positioning |
| 23 Batter up | 2/2 | Multi-step positioning |
| 24 Return to sender | 2/2 | Multi-step positioning |
| 25 Moving day | 2/2 | Multi-step positioning |

## Verification and gaps

The two route sweeps used the solution and intended-idea checks from the first section of `test/rooms.test.mjs`, with one run per stop per seed. No new shortcut hunt this pass. The earlier audit brief still calls 16–25 small. That description is obsolete. Also, a bot already knows where to aim, so completing both seeds says little about teaching.

The reaction tests sample the scorecard at 24/30/45/60/120 fps and the face at 30/45/60/120 fps. Only existing meshes move. Gun timing and interruption passed at 24/30/60/120 fps. Announcer checks covered 213 written lines, disabled announcements, the final reveal and the luggage setup. The speech suite simulated stalled decoding and late completion. Browser checks used staged events in software Chromium. These are targeted checks, not complete rule or browser sweeps.

The timing choices use anticipation, staggered follow-through and a pause before the reversal. Movement continues while the joke plays. See [animation principles](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation), [comic timing](https://en.wikipedia.org/wiki/Comic_timing) and [visual equivalents for sound](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-sounds-alone/).

## Next three

1. Device QA should measure sustained frame rate in the pool and through a linked doorway on the target phone. The pool is a much heavier scene than most stations.
2. Audio production should prioritize matching repeat visits and frequently triggered responses to the approved announcer.
3. Playtesters should try the first five stops without coaching from the team. Observe whether they notice the first hard landing payoff and whether the third miss invites another try.

## Visual follow-up

The original impact hid ticket 002 completely. In 982e677 the boots and serial number stick out below the suitcase. Verified the new pose upright and sideways against dark teal. The other checks used 396 × 755 and 755 × 396 staged game cameras with a controlled animation clock. The pool view reached 52 calls and 174,684 triangles including the shadow pass. That is free roam, outside the station budget. It warrants an actual GPU trace. The new judge poses reuse the existing boxes.

The Chromium voice test passed Settings playback, muting, rotation, the opening announcement and fallback text. Commit 5ab428f adds these and the reaction checks to the standard runners.

## Follow-up on voices and free roam

The phone voice described above is gone. Only existing station recordings play. Unrecorded lines stay captioned, including the later stops. Check the transition from stop 15 to 16 with the PA on and again muted.

From Home, turn right and walk past the bench to Baggage Returns. The new 24 by 15 metre deck has a dotted throwing line. Grab a bag, parcel or radio from either counter and press Yellow or Pink while aiming into the frame. Listen for the click, then watch for the return after 0.42 seconds. The third goes overhead. Try a traffic cone from the road too. The 14 loose objects are separate from the 16 lost blocks.

Check frame rate on a phone with a portal facing the counter and another looking back at Home. The desktop allocation test measures simulation cost and cannot establish phone frame rate.

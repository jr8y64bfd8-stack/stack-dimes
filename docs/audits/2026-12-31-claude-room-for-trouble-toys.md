# Room for Trouble · independent audit of the island rides

Build `c9f0857` on `codex/room-for-trouble-toys`. Review only. No game code changed.

**7.0/10.** The last build was 6.8 on the same scale. Codex scored this one 7.4.

The puzzle rooms are good and mostly fair. The views from the rides are the best the game has looked. But the rides are elevators with great scenery, nothing except the player can use them, and the most natural thing a player does at a ramp, run and jump, sends him into space every time.

I played before reading Codex's audit or the solutions. Two reviewers worked separately, one on free roam and props, one on puzzles, tests and rendering. I repeated all four serious findings and several others with my own scripts. Those say "Mine". The rest are the reviewers' numbers.

**Everything below is simulated**: rules run in Node, pages run in a desktop browser at phone size on a computer without a graphics card. Nobody has measured this build on an iPhone, and no new player has been watched playing it.

## Scores

| Area | /10 | Why |
|---|---:|---|
| Puzzles | 8 | 25 real ideas, fair hints. A fake block in stop 17, spikes at 10 and 25, a dip at 8 to 11 |
| Free roam | 6.5 | Now a connected world. You ride each crossing once. Few of them ask anything of you |
| Physics | 6.5 | Doors, blocks and falling are solid. The rides follow a fixed curve and ignore everybody but you |
| Comedy | 6.5 | Strong words and faces. Weak consequences. Characters ignore each other, nothing builds up |
| Graphics | 7.5 | Great sky, light and rides. Ramps look alike, luggage hangs on bare walls, stops 16 to 25 blur together |
| Sound | 6 | The announcer is a hit and every new prop has a sound. A ride is a clack, silence, and a whoosh |
| Controls | 7 | No small or overlapping buttons. Jump is a trap at every ramp |
| Replayability | 5 | Stars, stunts, a ghost race and a daily ticket exist. None of them changes what you find |
| Commercial readiness | 4.5 | Needs phone numbers, new players, and the bugs below |

## Findings

Severity is about what the player loses. "Mine" means I reproduced it with my own script.

### High

**1. Jumping for a ride throws you into space.** `crossings.js:66`. Mine: run at 26 of the 28 ramps and press Jump 1.2 to 4 m before the pad. 22 leave the ground, **none board, 21 fall off the world**. Running without Jump boards 25 of 28. Boarding needs a foot on the ground within a metre of the pad, so a player in the air sails through the gate. The reviewer also found Jump on the pad itself lets go of a zip line, lift or swing at once: 57 of 64 fell. The hint during the ride says "Jump to let go", so the button works against you before and after boarding.
*Fix:* board from the air when you pass through the gate moving the right way. Ignore Jump for the first half second and until you're over the edge.

![Running and jumping at the first zip line](2026-12-31-claude/missed-ride.jpg)

**2. Stop 17 opens on a fake puzzle block.** `fittings.js:25`. Mine: a brown parcel sits in front of you while the announcer says parcels are delivered by throwing. The real block is off to the right. The parcel can land on the pad and does nothing: 9 landings in 12 throws, 0 presses. No message explains it. The real block pressed it 12 of 12. Lookalikes also stand in stops 4 and 24 (`:12`, `:32`).
*Fix:* a radio or a pot in those spots.

![Left, what you see first. Right, the real block under the card](2026-12-31-claude/fake-block.jpg)

**3. Falling always costs you what you're carrying.** `sim.js:792`. Mine: 3 of 3 (suitcase, cone, pot). Reviewer: 5 of 5. The grip gives up when the thing lags for 0.6 s, which happens above about 24 m/s. Codex fixed this for rides and missed ordinary falls. It punishes exactly the trip the guide recommends, a lap with a suitcase.
*Fix:* use the fall speed in the same grip rule, or make it a joke: he lands, then the suitcase lands on him.

**4. The arrow to the Needle points across open space.** `routes.js:104`. Mine: choose Needle at Track 2 or Tiny's Place. The arrow points straight at the tower, 129 m and 90 m away over nothing. Following it for 60 seconds gave 10 and 14 falls. Any player above 14 m counts as already on the tower.
*Fix:* check the tower's area as well as the height.

![Needle from Track 2](2026-12-31-claude/needle-arrow.jpg)

### Medium

**5. A character on a catapult pad blocks you.** Mine: 8 of 8 catapult launches with a passenger on the pad hit him and fell. The double springs were fine, 4 of 4. *Fix:* throw him too. That's idea 1 below.

**6. The arrow flickers between two answers.** `routes.js:120`. Mine: from the Well to the Greenhouse the target changed 132 times in 20 seconds and the player never left the Well's side. The reviewer found 11 of 381 pairs doing it. The tests only follow trips that start or end at the train.

**7. The arrow walks you into solids.** Car Wash to Greenhouse into a pillar (`routes.js:71`), lamps at Tiny's Place (`:65`) and the Twins (`:62`).

**8. The swing punishes a slightly late jump.** `crossings.js:102`. The assist works from 32 to 70% of the swing. From 73 to 80% you overshoot and fall, though it feels like the best moment.

**9. Stop 10 punishes bad luck.** 60 simulated runs: 1 never finished, one took 838 s, 1 in 10 took over 47 s, 43 earned the doors star. The faint is random and late in the chain. *Fix:* after two misses the next one always works. Stop 6 has a milder case, 1 of 30 gave up.

**10. Two open doors cost more drawing than they need to.** Worst views count 141 to 191 draws and up to 361,000 triangles, against Codex's 110 and 192,000. Codex's number is right for its view and isn't the worst one. Details under Rendering.

**11. The ramps look alike, and most can't be seen.** The catapult has no arm, the swing has no rope at the gate. On arrival an average of 0.57 of 15 crossings is in view, and 10 of 21 arrivals show none, including the starting point. The Car Wash swing sits behind a giant brush and the Well catapult behind the back of a billboard.

![Zip line, swing, catapult, double spring](2026-12-31-claude/ramps-look-alike.jpg)

![Two ramps you can't see](2026-12-31-claude/hidden-ramps.jpg)

**12. Luggage and clocks hang on bare walls.** Stops 15, 21, 25 and others. A suitcase stuck flat to concrete reads as a bug. Put them on a hook, shelf or trolley.

![Stops 15 and 21](2026-12-31-claude/luggage-on-walls.jpg)

### Low

**13.** Eight new rules can break without a test noticing (list under Tests).
**14.** An update that lands on a half-played day changes that day's three daily stops (`expressPass.js:61`). Two open tabs with different daily routes: the last one to save wins (`:41`).
**15.** The Plunger yanks 4 of 16 lost characters straight home from 43 to 53 m, which skips their rescue.
**16.** A thing pulled under your feet counts as ground and gives you a new jump (`plunger.js:49`, `sim.js:681`). It got the reviewer 24 m up. It's funny. I'd keep it.
**17.** A character carried up the lift to Track 2 is lost about 1 time in 80.
**18.** Speech from the platform you left follows you through a ride.

## Free roam

![Views from the rides](2026-12-31-claude/rides.jpg)

| Crossing | Verdict |
|---|---|
| Catapult | A toy. You can steer about 10 m either way and shoot a door at your landing spot in flight |
| Double spring | A toy. The small bounce before the big one is a real joke |
| Rope swing | Half a toy. One good moment. Pushing does nothing and it always lands on the same spot |
| Zip line | An elevator lying down. 3 seconds, great view, no decision except letting go |
| Air lift | An elevator. Part of it stares at the bottom of an island |
| Suspension bridge | A bridge |

- **Convincing?** At a glance. The swing tops out at 28.5 m/s where a real one would do 16 to 22, and it lands on the same centimetre every time.
- **Somewhere unexpected?** No. 480 launches never reached a third island by luck. But a door shot at the landing marker during a catapult flight works, 3 of 3, at 19 to 25 m/s. It's the deepest move in the world and nothing hints at it.
- **Repetitive?** Yes, by the second trip.
- **Leaving early:** falls in 56 of 144 zip line jumps, 62 of 144 lift jumps, 32 of 96 swing jumps. A fall costs about 6 seconds plus what you carried.
- **Arrow:** 201 of 211 legs reached. 35 of 40 starts off the path, 24 of 40 odd places (in the cave, inside the greenhouse, the bottom of the Well). Bringing a lost character home worked 10 of 16 times. It never uses your doors.
- **46 simulated minutes of trouble** across 6 seeds: no crash, no bad number, nothing stuck, all 65 loose things still there, memory flat.

## What reacts and what doesn't

Good: a thrown thing gets a line from any character it hits. Glass cracks. Gum boings. Ducks score. The train knocks things flying and carries suitcases on its roof. A ringing clock makes everybody within 10 m jump. A thrown suitcase pops open. Cones chain. Pots burst.

Should react and doesn't:

- Goats ignore everything you throw at them. Mine: cone, pot, clock, suitcase and radio at 12 m/s. He moved 0.2 m and stayed idle.
- The train doesn't care what it hits. One thud, whether it's a cone or a goat.
- The Plunger goes straight through the train. It's the one thing everybody will try to grab.
- The ray gun pushes you and moves nothing. A suitcase 4 m away moved 0.00 m.
- Clocks, radios, suitcases and parcels do something when you throw them and nothing when you hit them.
- Every ramp ignores everything but you. Seven kinds of things stood on the pads for four seconds. Nobody left.
- Characters: 132 pairs of one thrown at another gave 76 reactions, 26 nothing and 30 misses. Walking characters and goats never notice each other. Only two pairs have a relationship.
- Loose props in the 25 stops do nothing to the stop. That's correct for fairness, but then they shouldn't look like the solution.

## The 25 stops

Script is the fastest simulated run against the star goal, in seconds.

| Stop | Script / goal | Read |
|---|---:|---|
| 1 Mind the gap | 5 / 15 | Good first door |
| 2 Look up | 5 / 15 | Good |
| 3 Fall fast | 5 / 15 | Good payoff |
| 4 Heavy lifting | 11 / 25 | Fair. Has a parcel that looks like the block |
| 5 Boing | 28 / 40 | Fun, tightest star |
| 6 Gertie | 15 / 45 | Funny. Some luck. Codex's 99 seconds and 26 shots came from its touch script |
| 7 Duchess | 15 / 30 | Good |
| 8 Flop | 6 / 20 | Easy after 7 |
| 9 Tiny | 7 / 20 | Weakest idea, stop 4 with a bigger friend |
| 10 Everyone at once | 27 / 60 | Spike. Seven steps after four easy stops, with a random one near the end |
| 11 Hot floor | 6 / 15 | Easy after 10 |
| 12 Fall forever | 9 / 25 | A highlight |
| 13 Keep going | 8 / 20 | Fun to watch, little to do |
| 14 Flop Airlines | 8 / 20 | Good |
| 15 Frequent flyer | 6 / 20 | Two shots in one flight. Hard and fair |
| 16 Step stool | 15 / 35 | Fair, plain |
| 17 Special delivery | 10 / 25 | Broken first look, see finding 2 |
| 18 Knock knock | 9 / 25 | Good |
| 19 Catapult | 9 / 25 | Good |
| 20 Good kitty | 12 / 30 | No doors needed. A nice surprise |
| 21 Definitely a Block | 12 / 30 | Great impostor, the door part repeats 2 |
| 22 Keep an eye on him | 15 / 35 | Fair. The moment he leaves is only a sound. Show it |
| 23 Batter up | 14 / 30 | Good |
| 24 Return to sender | 12 / 30 | Stop 19 from the other side |
| 25 Moving day | 34 / 70 | Long and fair. A proper ending |

**Hints** are fine: in the menu at once, a button at 75 s, the announcer at 80, 155 and 230 s. **Shortcuts:** luck finishes stop 13 in 8% and stop 1 in 2% of random runs. Nothing to fix. **Later halls** are the biggest gap. Stops 16 to 25 share the same brick and steel with a color shift, and there's nothing in them to break, ride or find.

![Stops 16 to 25](2026-12-31-claude/late-stops.jpg)

## Tests

Run by me on an untouched copy of `c9f0857`:

| Command | Result |
|---|---|
| `node test/all.mjs` | 33 of 33 |
| `SEED=2 node test/all.mjs` | 33 of 33 |
| `node test/all.mjs page` | 24 of 24, including `test/safari.py` |
| `SEED=2 node test/breaks.mjs` | 346 of 346 broken rules caught, none by a timeout |

Everything passes, and findings 1 to 8 are still in the game. The gaps:

- Boarding is tested by walking and running. Never with Jump.
- The arrow is followed from the train and back to the train. Never between two other places, which is where it breaks.
- Falls with something in your hands aren't tested. Rides are.
- "Solved with props and without" proves the script knows the real block. A person doesn't.

A reviewer made 40 small breaks in the new code. The tests caught 13. Four of the rest change nothing. Eight clearly change play: an alarm clock bouncing puzzle blocks (`toys.js:19`), alarm reach (`:21`), pots bursting during Bloom Blitz (`:34`), setting a clock down gently arming it (`sim.js:561`), paint anywhere on a wall dropping its prop (`fittings.js:55`), bridge rails you walk through (`crossings.js:35`), the arrow pointing ahead when the goal is behind you (`routes.js:139`), and jumping through a door in mid-ride (`crossings.js:98`).

## Rendering

Counted at 932 × 430. Draws / triangles in thousands.

| Place | No doors | Both in view | Facing one |
|---|---:|---:|---:|
| Entrance | 43 / 153 | 129 / 246 | 166 / 320 |
| Greenhouse | 42 / 74 | 145 / 241 | 141 / 182 |
| Court | 50 / 162 | 120 / 239 | 191 / 361 |
| Bloom Depot | 49 / 101 | 133 / 248 | 168 / 217 |
| Goat Rock | 39 / 69 | 132 / 184 | 141 / 186 |

Yes, it can be improved. The first two were tried in a throwaway copy and look the same:

1. Check loose meshes and the sky pieces against the door's opening before drawing them (`game.js:413-435`). Facing one: Entrance 174 to 149, Court 198 to 139, Greenhouse 141 to 125.
2. Skip a door inside a door when it's smaller than 40 pixels (`game.js:396`, now 3). With both: 119, 112 and 99.
3. Split the pool of about 1,350 boxes by island (`game.js:164`, `parts.js:15`). About 12,000 to 15,000 fewer triangles for each door. Medium risk.

Rules cost 0.245 ms a step, about the same as before the rides. Memory made per second is 11 MB walking and 26 with toys in motion. After 10 simulated minutes the total is flat. Old saves load, and six kinds of damaged saves recover. No button is under 44 points or covers another in four sizes and both hands.

## Checking Codex's claims

| Claim | Verdict |
|---|---|
| 33 rule suites on both seeds, all browser suites, Safari's engine | **True.** I got the same, and ran Safari's engine on the final build, which Codex had not |
| Boarding is fixed | **Half.** Slow and slanted walking is fixed. Running with Jump never boards |
| Luggage survives rides | **True**, and incomplete. Any fall still takes it |
| A timed swing jump clears the pool | **True** in the middle of the swing. A little late and you fall |
| Routes include ramps, paths and transfers. Needle leads to the foot of the tower | **Wrong for Needle** from two islands. Flickers between some others |
| "It picks the nearest stretch of path when you return" | **Exaggerated.** That rule causes the flicker. Codex did list the risk |
| 39 draws at the entrance, 110 with both doors | **True for that view.** The worst views are 141 to 191 |
| All 25 stops pass dressed and bare | **True and misleading.** It missed the fake block in stop 17 |
| "The brief describes the last ten stops as small. They already have halls" | **True.** They're halls with nothing to do |
| All 316 breaks caught in an earlier run, 346 located | **True, and it holds.** I ran all 346 to the end and all were caught. The list is thin where the new code is, 27 of 40 fresh breaks got through |
| Flying 8/10 | **Too high.** 8 for the view, 5 for what you decide |
| Fast travel, date changes, beginner stops, goats on arrival, props lost in walls | **Fixed.** Checked again |

What Codex did well: real bug fixes with honest notes, no weakened tests, clear open risks, and it said plainly that nobody new has played it.

## What is stopping this from being exceptional

1. **The machines only work for you.** The best thing in the world is a catapult and you can't put a goat on it.
2. **You never see your own accidents.** You're the one thing in the game without a body, so the best falls have no picture.
3. **Nobody reacts to anybody else, and nothing builds up.** The tenth throw gets the same answer as the first.
4. **The last ten stops are rooms.** The first fifteen are places.
5. **Tomorrow looks like today.**
6. **Nobody new has been watched playing it.** Every number here comes from a script that knows the answer.

## 30 ideas, best fun for the work first

Days are rough guesses for one builder. None needs reading, points or a new menu.

| # | Idea | Fun | Days |
|---:|---|---:|---:|
| 1 | **Everybody flies.** Catapults and springs launch whatever stands on them: goats, characters, luggage. Heavier things land shorter | 10 | 1.5 |
| 2 | **Goats take the catapult.** Now and then one wanders onto a pad. You're fishing a pot out of a hole and a goat goes over | 9 | .5 |
| 3 | **Goats hit back.** Throw something at a goat and he butts it, hard, wherever he was facing. Two goats make a rally | 9 | .5 |
| 4 | **Hats.** A cone or a pot that lands on a head stays there. He carries on with his day. It's still there next visit | 9 | 1 |
| 5 | **Suitcase lands second.** Fall with a suitcase and it arrives a beat after you, on your head. Fixes finding 3 | 8 | .5 |
| 6 | **Stuck on the front.** What the train hits rides on its nose to the next platform and slides off there. Goat, giant, you | 9 | 1 |
| 7 | **Water skis.** Let the Plunger hold the train and get dragged for a lap. One character is already back there doing it badly, so you know it works | 10 | 1.5 |
| 8 | **The ray gun shoves.** Shots push loose things and spin characters. Push a suitcase onto a pad from across the platform | 8 | .5 |
| 9 | **Stampede.** A ringing clock makes goats charge the noise and everybody else run from it. Now put the clock on a catapult | 9 | 1 |
| 10 | **Goat sled.** Stick the Plunger on a charging goat and he tows you. He doesn't stop at the edge | 9 | 1 |
| 11 | **Talk while falling.** Throw a character in the middle of a sentence and the voice goes with him, past you, down, and gone. Then from above | 8 | .5 |
| 12 | **Something to land in.** Each arrival has one thing in the way: ten cones in a triangle, a pile of mattresses, a table set for dinner, a drum kit | 9 | 1.5 |
| 13 | **Duck!** Characters throw themselves flat when something flies over. The slow one never makes it | 8 | 1 |
| 14 | **Payback.** Throw the same character three times and he starts keeping his distance. At five he waits until you stand near an edge | 9 | 1.5 |
| 15 | **Too much weight.** Load the heavy end of a catapult before you step on and you overshoot everything. The giant sends you to the moon and back | 9 | 1.5 |
| 16 | **Station cameras.** After a real accident, the TV on the next platform shows the last five seconds from the ceiling. There you are, in the body you picked, going past the window | 10 | 4 |
| 17 | **The chalk outline.** A door outline drawn on a far wall, in view only from the top of a catapult. Hit it in flight and you arrive somewhere with no ramp. Three of them | 9 | 1.5 |
| 18 | **Radio parade.** A playing radio makes characters follow and march in step. Throw it off the edge and they all lean over and look | 8 | 1 |
| 19 | **The cat pushes it off.** Leave anything near an edge around the cat. She looks at you. She pushes it off | 8 | 1 |
| 20 | **A swing that swings.** Pushing pumps it. Hang on long enough and it goes over the top and wraps | 8 | 2 |
| 21 | **Oncoming traffic.** A character rides the zip line toward you. You meet in the middle and swap ends | 9 | 2 |
| 22 | **The Well mixes orders.** What falls in comes back wrong. A goat in a cone. A pot that rings. Two halves of two suitcases | 9 | 2 |
| 23 | **The impostor gets better.** Out in the world he turns into the last thing you put down. Pick up your suitcase and it runs | 8 | 1.5 |
| 24 | **The shelf run.** One long line of shelves at Bloom Depot. Tip the first one. The last one launches a pot at the next island | 8 | 1.5 |
| 25 | **The big switch.** One unmarked lever. The island across the gap turns upside down for five seconds. Everybody on it has a view about that | 9 | 2 |
| 26 | **Ruin the next hall.** Every hall from 16 to 25 gets one large thing to wreck with that stop's own trick, off the path | 8 | 3 |
| 27 | **Today's mess.** Every day one island has gone wrong and you can see it from the start: goats on the court, gum in the pool, a slow leak in the gravity. Same for everybody, gone tomorrow | 9 | 4 |
| 28 | **The pile.** Everything you broke in the stops is stacked beside the parked train and grows. You can throw it | 7 | 1 |
| 29 | **Wrong door party.** Leave two doors open on two islands and characters start using them. Come back to nine of them in the greenhouse | 8 | 2 |
| 30 | **Keep the clip.** One button under the camera TV saves the five seconds as a video. No account, no link, nothing sent. Check that the iPhone allows it first | 7 | 2 |

## The ten to build first

1. **Make Jump work at a ramp**, both ends of the ride, and widen the swing's window.
2. **Clear the other traps:** the fake blocks, items lost in a fall, the Needle arrow, the flicker, the three solids in the way.
3. **The two cheap drawing fixes**, then a 10-minute phone run with both doors open.
4. **Watch three people who have never seen it.** Say nothing. Write down where they stop smiling.
5. **Everybody flies**, with goats taking the catapult (1, 2, 15).
6. **Hits get answers:** goats, train, ray gun, hats (3, 4, 6, 8).
7. **Make rides feel like rides:** wind that rises with speed, cable noise, silence at the top, an arm on the catapult, ropes on the swing, ramps you can see from the arrival.
8. **Something to land in** (12) and **the chalk outline** (17), so a second trip is different.
9. **Station cameras** (16).
10. **One thing to wreck in halls 16 to 25** (26), then **today's mess** (27).

Don't add islands, characters, rides or lines until 1 to 6 are in.

## Would people pay, and would they come back tomorrow?

**Pay:** some would pay a few dollars for the 25 puzzles as they are. I can't claim more, since nobody outside has tried it. Free roam isn't a reason to buy yet.

**Tomorrow:** mostly no. After the stops and one ride on each crossing, the world gives the same answers. The daily ticket and the stunts are fine, but they ask you to do known things faster. People come back to see what happens when they put the goat on the catapult.

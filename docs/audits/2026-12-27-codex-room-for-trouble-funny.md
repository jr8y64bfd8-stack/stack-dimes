# The extra ticket • 30 bits for the line

The fare printer makes one extra ticket. Give it feet. Keep the passengers serious. The first thing to test is whether someone who has just missed a jump will try again to see what happens to the ticket. Nobody needs to understand its career to get out.

| Rank | Where and trigger | What happens and why it can play twice | Likely work |
|---|---|---|---|
| 1 | Finish each stop | A duplicate stamped 002 starts as a printer error, gets a uniform and ends up employing the passenger. A different incident on every receipt. | win card and fares.js, day |
| 2 | Shoot Yellow or Pink | Paint two rival subway entrances. One has a single express stripe, the other twin local stripes. Each painted window contains a passenger trying to get out. Opening the pair swings them away. | paint.js, day |
| 3 | Hit a wall at speed | The ticket flattens against the glass. Doris gets the wall's statement, then remembers the incident at the next stop. Different landings change the timing. | fares.js and pa.js, day |
| 4 | Jump three times | First two inspections are tidy. Third time the hole punch takes most of the ticket. Try to catch it in the air. | fares.js, hour |
| 5 | Bounce on gum | Ticket sticks while the boots carry on up the screen. Height depends on bounce. | fares.js, hour |
| 6 | Let Gertie faint | A pair of cardboard horns follows her down in sympathy. It happens wherever you spook her. | fares.js, hour |
| 7 | Walk into Flop | The official slap leaves a huge foam hand on the receipt. Direction alternates. | fares.js, hour |
| 8 | Land on hot flooring | A toaster pops up at the edge of the screen. Your fare is returned well done. Failure gets breakfast. | fares.js, hour |
| 9 | Fall off an island | The ticket deploys a parachute. It is holding on to the wrong end. The passenger still falls. | fares.js, hour |
| 10 | Pop balloons outside | The third one takes the inspector up with it. Set up the first two with smaller, increasingly worried balloons. | fares.js, hour |
| 11 | Pause in flight | A suspended service notice hangs at the angle of ascent or descent. The boots are still running. | pause menu, hour |
| 12 | Return to the title or wait for Play | The ticket peeks over the title and ducks when the line opens. It is early for once. | index.html, hour |
| 13 | Wander through 16 | A single shoe repair counter waits for its other customer. | halls and PA, day |
| 14 | Visit 17's parcels | A mail office decides you are the package. | halls and PA, day |
| 15 | Queue in 18 | An entire bank of empty waiting seats. Doris calls a seat. | halls and PA, day |
| 16 | Visit 19's gym | The luggage is lifting luggage. Try the spectator area. | halls and PA, day |
| 17 | Walk through customs in 20 | The inspector has seized something suspiciously fish-shaped. | halls and PA, day |
| 18 | Search lost property in 21 | An office misplaces its own counter. | halls and PA, day |
| 19 | Sneak around 22 | Security promises to wake up if anything happens. | halls and PA, day |
| 20 | Leave the field at 23 | A spectator applies for a glove. The net has seniority. | halls and PA, day |
| 21 | Climb around 24 | The strength gauge has a setting for luggage. | halls and PA, day |
| 22 | Peek behind the freight at 25 | The railway has packed the station. Check the forwarding address. | halls and PA, day |
| 23 | Miss a hoop | A much smaller hoop gets a participation ribbon. | guide.js, hour |
| 24 | Stand under a drip | Drips land in a tin cup that gets progressively fuller. | under.js, day |
| 25 | Back into the train | The departure board briefly reads ARRIVALS. | fixtures.js, hour |
| 26 | Swap cans repeatedly | The two price tags get tied in a bow. | gear.js, day |
| 27 | Stand on a block | The block asks for the upstairs fare. It counts passengers. | lines.js, hour |
| 28 | Wait for the express | Timetable tears itself off the wall and chases the train. | drift.js, day |
| 29 | Carry the cactus | A balloon discreetly leaves by another exit. | locals.js, day |
| 30 | Leave an empty scale | The scale weighs the dust and prints a receipt. | fixtures.js, day |

## Cuts worth trying

Replace “DOOR TOO” with the second route symbol. Let the passenger sell the joke. Trade “You two should get dinner” for a signed statement from the wall. Keep the directions on the buttons literal.

## Build check

Ranks 1–12 are in the branch. Stops 16–25 gained shoe repair, parcel scales, a bank, a baggage gym, cat customs, Lost Property, sleeping security cameras, a ballpark, a public hammer and a shipping warehouse. Explore the side halls and balconies for 26 announcements. The puzzle objectives and intended solutions stayed the same.

The first build of Moving day let freight interrupt the impostor's return route. The stacks moved and both focused reruns passed (60 and 67 walks). The wet floor also caused six extra reflection views on entry. Using dry floors in the ten new halls brought the sampled entrances and prop views down to at most 45 draws and 39,104 triangles in portrait and landscape Chromium. These are camera samples with warmup skipped. Measure frame rate on the phone separately.

Shortcut searches reported none in 120 attempts each for 16–19 and 21–23. Finish 20, 24 and 25 and rerun against the final revision. The three checkpoint suites are incomplete. Repeat the default rules, second seed and browser suites, including WebKit. Check stop 13's luck threshold with the full sample. Check ticket visibility during movement, pause in flight, doorway contrast and free roam frame rate on the phone.

## Spoken dialogue

Open Settings and tap Hear Doris. The voice slider, mute switch and subtitles use the existing settings save. Sounds at zero also silences voices. The Announcements switch disables Doris separately.

The first entrance at stops 1–15 uses original generated speech, loaded one clip at a time. The other entrances, reactions, hints, free roam tour and character dialogue use device speech. Voice and pronunciation depend on the browser. The game shows text when muted or speech fails. When voices compete, Doris takes priority and the other line can still appear in a bubble.

Run `node test/speech.test.mjs` and `node test/voicepage.mjs`. On a phone, check a cold start, pause during an announcement, rotation and resuming after locking the screen. Check the switch between recorded and system speech.

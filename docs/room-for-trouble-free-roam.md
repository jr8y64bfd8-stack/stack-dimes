# Free roam

## Ride between islands

From the starting point, turn right and go around the end of the parked train. Follow the turquoise arrows toward **Lower Deck**. Walk in the direction the arrows point to board. You can let go of the stick once you start moving.

Try a lap with a suitcase. Zip down to Lower Deck, swing to Deep End, walk around the pool and take the catapult to the Twins. Go around the towers to the next zip line. At Goat Rock, the orange catapult takes you home to Goat Field.

Every crossing goes both ways.

| Ride | Connections |
| --- | --- |
| Turquoise zip line | Train ↔ Lower Deck • Twins ↔ Goat Rock • Greenhouse ↔ Car Wash |
| Yellow rope swing | Lower Deck ↔ Deep End • Car Wash ↔ Well |
| Orange catapult | Deep End ↔ Twins • Goat Rock ↔ Goat Field • Tiny’s Place ↔ Greenhouse • Well ↔ Home |
| Pink double spring | Goat Rock ↔ Tiny’s Place • Escalator ↔ Court |
| Blue air lift | Lower Deck ↔ Track 2 • Greenhouse ↔ Home above the arches • Greenhouse ↔ Big Block view |
| Suspension bridge | Gum Garden ↔ Court |

Running and jumping at a ramp works too: the ride catches you in the air. Anybody standing on the pad gets thrown across first, then it's your turn.

**Jump** lets you bail out of a swing, zip line or air lift once you're past the edge. On the way from Lower Deck to Deep End, jump at the bottom of the swing to fly over the pool. Jumping before the bottom can drop you into space. Staying on gets you to the near bank. Catapults and springs ignore Jump until you land.

What you carry stays in your hands on every ride and on the way down when you fall. Let go and it drops.

Run `node test/crossings.test.mjs` for the round trip, each direction, luggage, early release and arrival checks. Run `node test/directions.test.mjs` to follow the arrow out from the train and back from the Express platforms.

## Island Express

Open **Pause → Fast travel** anywhere outside, even in midair. Tap one of the 20 stops to arrive on foot, facing the activity. Every stop is open from the start. Back returns to pause without moving you.

- Take the **Local** for the train, Home, the playground, returns and flowers. Use linked doors to carry lost blocks to the plaza.
- **Play** goes to Goat Field, Gum Garden, Deep End, Court and Escalator. Try bringing the mechanic with you.
- **Heights** goes to the Needle, Goat Rock, the Twins, Car Wash and Big Block view. The last stop overlooks the giant so you can still earn the climb onto his head.
- **Detours** takes you to the Lower Deck, Track 2, Greenhouse, Tiny’s Place and the Well.

Loose luggage and both painted doors stay with you. Lost blocks and Kevin get off before departure. A ride releases the Plunger, ends an active race and clears the navigation arrow. Other pinned dares stay active. If a platform is blocked, the train tries nearby landing spots before asking you to choose another stop.

Run `node test/transit.test.mjs` for landings, passengers and race rules. Run `node test/transitpage.mjs` for the touch menu and two trips in different orientations.

## Bloom Depot

Pause outside and choose **Bloom Depot** under **Follow the arrow**. Resume and walk right from the train toward Baggage Returns. The marker turns toward the striped garden wall as you reach the platform. The marker points to the next turn, bridge or ramp. The distance estimates the remaining route, including transfers. Ride arcs, detours and the speed of a ride can make the trip feel longer or shorter.

Try **Track 2**. Follow the arrow around the parked train, take the zip line to Lower Deck, then walk to the air lift. **Court** takes you over the suspension bridge instead. All 20 Express stops are in the list. **Needle** leads to the foot of the tower and **Big Block** leads to the lookout. You have to work out how to get up from there. The marker can point up at the goal once you reach the approach.

You can leave the route at any point. It picks the nearest stretch of path when you return. Steer around loose objects yourself and watch the edges when coming back from a detour. Select **No destination** to turn it off. Carrying a lost block or the escalator mechanic temporarily overrides a selected destination.

- Paint under a flowerpot and put the second door on a wall. The pot falls through. There are also loose pots outside the greenhouse.
- Paint behind a clock or the hanging pot. A single shot releases it. Try the clock beside the returns counter too.
- Aim at the loose clock, tap Grab and throw with Yellow or Pink. Land it on the glowing circle to start **Bloom Blitz**. Stand about five metres away and aim level.
- Land pots on the target for 30 seconds. Each scores a point. Every third pot goes extra high. Retrieve the clock to play again. The best result lasts for the visit.

The paintings, architecture and fixed signs stay in place. These activities do not change puzzle stops, rescue totals, save keys or stars.

Run `node test/freight.test.mjs` for physics and scoring and `node test/bloompage.mjs` for the phone-sized browser checks.

## Two ways to fly

Choose **Your gear → Plunger → Done** and enter Free roam. Aim high at a wall or a solid prop within 65 metres. Tap **Stick** to attach, then jump and steer sideways to swing. Hold the same button to shorten the line. Lift your thumb to stop reeling and tap **Let go** to fly on with your momentum. A moving prop carries the anchor with it. An open door under the cup breaks the seal.

Yellow and Pink still paint doors. The rope is available outside with empty hands, except during hoop runs. At puzzle stops the Plunger works as a paint gun.

Choose **Ray gun** and jump in Free roam. Shoot downward to kick upward. Each jump gives you ten charges. The dots refill on landing.

## Loose decorations

At every stop, paint the wall behind a small clock, planter or radio, or grab it yourself. Link a floor door under the flowerpot to a wall and watch the pot fly out. Throw it with Yellow or put it down with Drop. These props cannot press scales or act as steps. Restart the stop to put them back.

Run `node test/rig.test.mjs`, `node test/float.test.mjs` and `node test/plungerpage.mjs` to check the new gear and props.

# Free roam

## Island Express

Open **Pause → Fast travel** anywhere outside, even in midair. Tap one of the 20 stops to arrive on foot, facing the activity. Every stop is open from the start. Back returns to pause without moving you.

- Take the **Local** for the train, Home, the playground, returns and flowers. Use linked doors to carry lost blocks to the plaza.
- **Play** goes to Goat Field, Gum Garden, Deep End, Court and Escalator. Try bringing the mechanic with you.
- **Heights** goes to the Needle, Goat Rock, the Twins, Car Wash and Big Block view. The last stop overlooks the giant so you can still earn the climb onto his head.
- **Detours** takes you to the Lower Deck, Track 2, Greenhouse, Tiny’s Place and the Well.

Loose luggage and both painted doors stay with you. Lost blocks and Kevin get off before departure. A ride releases the Plunger, ends an active race and clears the navigation arrow. Other pinned dares stay active. If a platform is blocked, the train tries nearby landing spots before asking you to choose another stop.

Run `node test/transit.test.mjs` for landings, passengers and race rules. Run `node test/transitpage.mjs` for the touch menu and two trips in different orientations.

## Bloom Depot

Pause outside and choose **Bloom Depot** under **Follow the arrow**. Resume and walk right from the train toward Baggage Returns. The marker turns toward the striped garden wall as you reach the platform. Other islands may require linked doors. The arrow shows a bearing, not a walking route across empty space. Select **No destination** to turn it off. Carrying a lost block or the escalator mechanic temporarily overrides a selected destination.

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

# A quiet approach
The animal sets the tempo. Act while it grazes, freeze at raised ears and earn a chance to feed it. Preserve direct round selection, five animal-specific thumb challenges, and optional hand steadiness. Keep scares brief and readable without sound. Favorite snacks reward curiosity without streaks or timers. Original voxel silhouettes, seasonal light, sparse instrumentation and ambient wildlife should leave the animal easy to read.

After a loss from day 2 onward, a gentler retry keeps the same animal and round at its first-encounter pace. Winning advances normally. A regular retry brings back the same animal, and each miss in a row makes it 14% harder to spook, up to five times.

## The trail
The owner's words after playing to round 10: "it's kinda monotonous playing thru the levels... it's not rewarding getting to level 10." Rounds, feeding and nights were three separate things, so none of them led anywhere. Now they're one loop. All the numbers are in `journey-model.js`.

- **A day is five rounds, then night falls by itself.** The sun drops a little each round (`Journey.LIGHT`) and late in the day red eyes blink in the trees, so night never comes out of nowhere. The night can wait, but the next day can't start without it.
- **The goal is five beasts.** Beating the fifth saves the woods. The sun comes up over a forest you haven't seen (Dawn, with First Light playing), everybody walks in one at a time, and each friend gets 5 strength. The card before it doesn't say so yet, so the reunion gets the line to itself. If the game closes on that card, the start screen says Watch the sun come up (`Journey.sunrise`) until somebody has.
- **Every friend visits once a day.** Day 1 introduces them in order. After that the order is shuffled from the day number, so closing the game can't change who's next. Nobody keeps their place from the day before, no two follow each other twice, and nobody comes twice in a row across a night.
- **Each day has a trick and its own forest.** Quiet, sharp ears (a hurried thumb is loud, like with the Listener), double takes, dark spells, false alarms. Each one is a taste of that night's beast. None of them is just a longer wait: day 2 used to be, and half the round was standing still.
- **Strength is the thing you build.** +4 for a meal with its favorite (+3 without it), +1 for steady hands (every freeze clean, never more than half spooked), +5 for standing guard all night, and up to 4 a day per friend in Your woods. By day a strong friend takes longer to spook (35% slower at 30 strength, 50% at 100). At night it's braver and the beast takes longer to be sure.
- **Each beast leaves a keepsake that helps for good:** earlier ear twitches, gentler slips, one second chance per round, calmer nights, 1 more strength for every finished meal whatever was in it.
- **After day 5 the goal is 25.** Five friends, five beasts. When all five friends have beaten a beast its keepsake turns gold, helps about twice as much, and lights a lantern in Dawn's old tree. New nights and replays from Your trail both count, and a friend's first win against a beast pays 3 extra. Two tricks at once and the same beasts, faster, up to level 7.
- **The strongest friend isn't always the best one.** Each friend has a knack for one beast, worth 40% of what the night asks for: Bramble the Hollow, Ember the Listener, Biscuit the Twins, Bandit the Lurker, Hazel the Copycat. From night 6 a friend the beast has never met brings 25% too. Camp counts all of it and puts the best one forward. Follow its lead and every friend stands guard once in the first five nights. If you lose, the card says who has the knack.
- **Nothing locks.** What a night asks for (5, 14, 24, 35, 48, then +8) is a recommendation. A friend with the knack gets there on its own meals. Anyone else needs extra feeding or a few nights of guarding. Losing a night gives +1 strength up to three times, and each try after that is easier (`mercy`).
- **Replays from the start screen** still feed a friend, at half the strength, and don't move the trail. Old nights can be played again from Your trail for +1.

The first Play opens one screen that says all this in three pictures. It's never forced again. Your trail shows the map and has How it works.

## A round
Aim for 25 to 35 seconds, nine in ten under 45. Waiting is about a quarter of it. `node playtest/players.mjs` prints all of this for good, average and sloppy pretend players.

- **Moods.** Easygoing (5 looks), skittish (7 quick ones), bold (4 longer ones), moody (5, no two alike). They take about as long as each other, but the rhythm is different. Day 1 is all easygoing. After that nobody is in the same mood two days running, or in the same one as whoever came just before. The settle screen says who's in what mood.
- **Every animal has two jobs.** Day 1 teaches the first ones. Day 3 brings the second: chase the clover, breathe together, zigzag carrot, mind the fireflies, windy acorn. From day 6 everyone swaps daily, so no day repeats the one before.
- **Skill moves the clock.** Do the job well and it eats faster and calms down faster (`flow`). Freeze clean and the look ends sooner. Fidget and it drags on a bit, once.
- **No single mistake loses a round.** One look can fill the bar 72% at the most, less with a strong friend. Losing takes a second mistake. The card then says what went wrong in that job, not just that you fidgeted.
- **The ears always say so.** They twitch before every look (0.7 seconds on day 1, never under 0.38) and through the whole gap in a double take. Which stops get the trick is settled when the round starts, so luck never decides how long it takes.
- **Harder means sharper, not longer.** `Journey.jumpy` and `Journey.hard` climb until about day 6. Strength pushes back.
- **Breath is a skill too.** You can hold it for less time each day, so fill up while the ears twitch. In Breathe together the ring goes yellow when you slip off it and red when it starts to cost you.
- **Sharp ears let an acorn save go.** Catching it takes a quick thumb, so that job counts as 30% quieter.

## Signs
The order never changes: a look, then ears that might mean one, then everything else. `Round.tense` is true from the first twitch until the ears go up, through a double take, and for a false alarm. While it's true nothing on screen may tell you to carry on, and no job may push you to. browser-test.py checks every frame of that.
- The same thing is said three ways: the animal, the words at the top, and a sign by your thumb (`drawSign`). It has to work with the sound off.
- Dark spells hide the woods, not the animal (`moon`, `eyeShine`).
- The noise meter is the same one by day and with the Listener. Three quarters of the way along is too loud.
- Strength is blue everywhere: the number at the start of the bar, and the part of a scare it took for you (`Round.soak`). At night it's measured against a friend that was never fed.

## First Light

A rising piano fifth opens the first visit. Keep the melody going across the title reveal and Skip. Let the chosen level track take over when the player starts, and bring First Light back on returning home. No sound is required to play.

## The opening movie
Five seconds, muted, with First Light played by the game. It's for people who haven't won a round yet.
- It counts as seen once it has really been running on screen for half a second, or when somebody skips it. Starting to load it doesn't count. The first version marked it before it played, so a movie that was 0.8 seconds late was gone for good.
- The whole file is fetched before it starts. Safari's engine can freeze on the first picture of a movie that's still arriving.
- It may take 6 seconds to start, 12 for somebody who asked for it. A game that's ready first waits up to 2.5 seconds for it, and a tap goes straight in. However late it starts, it gets all five seconds, from the first frame.
- If the phone wants a tap first (Low Power Mode), there's a Play the intro button. The game waits 8 seconds for that, or a tap anywhere else.
- A picture that stands still for 2.5 seconds isn't coming, and doesn't count as seen unless three seconds of it played.
- If it can't play, the sunrise loader carries on by itself and the next visit tries again, three times at most.
- How it works has Watch the intro, and Help links to it (`?intro` in the address). Asking for it always plays it, even with Reduce Motion on. The link to send people who already have a friend is `/dont-spook-it/?intro`.

## Look around
Look around opens an optional title panorama. Start by dragging. Only Use motion requests orientation permission. Drag only turns it off. Linger toward either edge for a watcher with blinking red eyes. Center resets the camera. Sensor readings stay in memory and require no camera or location access.

## The night
Night turns the daytime rule around. By day you hold still so a shy animal trusts you. At night your friend trusts you and something else is watching. Keep your thumb on your friend. Petting brings its fear down. Moving while the beast stares pushes up how much it has noticed. When it jumps, lift your thumb and your friend charges. Care carries over: hearts slow the fear, strength gives more room to twitch. Letting go early costs, but doesn't end it.

First contact starts the night. After interruptions the game waits for contact again, then restores the same beat without a detection penalty. If the jump was interrupted it starts over. Ordinary early releases still count. Petting takes more movement than even a fully grown friend can safely make while watched. The heart ring shows calm throughout, while the top bar shows detection. The same instruction precedes both the false and real jump.

The Listener's first night opens with a lesson. Pet softly for two seconds with the meter in the green, then the clock starts. Nothing can hear you until then.

Each beast breaks one habit. The Hollow walks off and comes back. The Listener is blind and hears fast petting. The Twins take turns looking. The Lurker moves only when the lantern is out. The Copycat is a huge dark copy of your own friend and fakes its jump. Any friend can face any night. A friend that panics always gets away safely. No blood, no gore.

Any friend can stand guard. Camp offers the best one for tonight first, and says what its strength does: how much calmer it stays and how much harder it is to notice than a friend nobody ever fed.

Saves: `spook-journey` is the trail, `spook-trail-v3` is strength per friend, and `beat` in it has one bit for each beast that friend has beaten. Saves from before that only know how many nights each friend won, so those are handed out in order, starting with whoever stood guard the most. The first time a save from before the trail is opened, each friend's old strength counts double and its look is kept as the least it can be. Rounds and nights already won set the day, but never past night 5, so everyone gets to play the ending. Rounds that don't fit in that day wait in `bank` and pay for up to four of each later day's five (never all five, so every day still has a visit and a meal). `spook-level` is every round ever won, counted or waiting. `spook-trail-v2` and `spook-night-v1` are only read, never written.

One result, one step: a round or a night takes a mark when it starts (`journey.mark()`), and its result only counts if the trail is still standing there. That's settled before any strength is paid. If another tab got there first, a win is paid like a replay and a loss does nothing. A copy that's behind never writes over one that's ahead.

## Visible growth
Young, Bold at 8 strength, Strong at 18, Guardian at 30, Legendary at 45. Legendary also takes all five hearts. Past that the look stays and the number keeps going: Legendary +1 every 20. A friend that guards every night reaches a new stage about once a day, which is the point. Grown friends show up in the daytime rounds too. Ears and paws, tail fullness, antler branches, mask and body width distinguish species. High stages add pale then warm luminous markings. An animal you haven't won yet always looks young.
Guardian and Legendary visits use a wider camera to clear the title. Care messages sit above the panel.

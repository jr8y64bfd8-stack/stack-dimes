# Audit brief: Room for Trouble

For whoever didn't build it. Claude wrote this game in two days and tested it with bots, so assume Claude missed something. The owner has played the 25 rooms and free roam in their new look, and loves it. It plays better sideways, he says. He likes the five new places outside, too, and wanted more funny posters and goofy things to do there, so now there are: the twelve goofs live out there. "Keep them all", he says. He hasn't reported back on the stars or on the train you can ride. His family plays it too.

It has been through this once: [Codex's review](../docs/audits/2026-12-24-codex-room-for-trouble.md) and [what was done about it](../docs/audits/2026-12-24-claude-room-for-trouble.md). Both give away how some rooms are solved, so read them after you've played.

**Asked for a review or an audit?** Don't change game code. Write one report to `docs/audits/YYYY-MM-DD-<who>-room-for-trouble.md` on this branch, add one line to the HANDOFF.md log, and push only those two files. The owner decides what gets fixed and who fixes it.

**Asked to check and fix?** Then this:
- Make a branch of your own from `room-for-trouble`, like `codex/room-for-trouble-check`, and push only that one. No merging, no pull request into `main`. Claude goes through it and merges what holds up.
- Stops 1 to 15 are big halls now, 16 to 25 are still small. Making those big is a job of its own, see [BIG.md](BIG.md) (spoilers). Unless that's your job, leave the size and the layout of the rooms alone: `air`, `add`, `start`, `hall` and `goal` in `levels.js`, and what gets built in `stops.js`, `halls.js`, `clutter.js` and `station.js`. What's wrong there goes in the report, with the steps to see it.
- One fix per commit, the smallest one that does it. Every bug gets a test that fails without the fix. A new rule gets a line in `test/breaks.mjs`.
- Broken gets fixed. Boring, annoying, too easy or not funny goes in the report. Don't take out a joke, a goof, a room or a setting.
- The same report as for a review, plus a list of what you fixed: what happened, why, the commit.
- Funny ideas go in a file of their own, and nothing of it gets built. See "Funny stuff".

This repo is public. Anything the owner should hear privately goes to him in chat, not in the report.

## What it is

A first-person puzzle game for iPhone, sideways or upright. You spray two linked doors onto any flat wall, floor or ceiling and use them to get yourself, and a talking block, where you need to be. Two buttons shoot, wherever you look. 25 rooms with three stars each (get out, be quick, don't waste paint), then a free roam world of floating islands. It's a web page now and headed for the App Store. No ads, accounts, tracking, picture files or sound files. The only files that aren't code are three fonts, two under the Open Font License and one under Apache 2.0 (`fonts/`, licenses included). "Room for Trouble" is a working title. The code and this file call a door a portal and a stop a room.

All of it is an old subway line whose last stop drifted off into space. You carry two cans of paint. A door grows on the wall as glowing honeycomb. It's shut until there's a second one, then its tiles fly off. The way out is a train. Rooms 1 to 5 teach one thing at a time with a card, a finger and a dashed door. Some rooms drop you in from high up, chewing gum throws you where it's aimed, you can crash through billboards, and a few machines only work after a good hit. Doris from Announcements comments on what you do. Outside is the end of the line, in pieces: a street, a park, a club, a greenhouse, a pool of gelatin with three strict ducks, a car wash where trains hang out to dry, a basketball court, an escalator somebody was going to fix, trains that park and one that never stops. You can ride that one, on the roof. Twelve goofs live there, and each of them is up to something: a cactus gives hugs, a cone follows you when you look away, a goldfish drives.

These are the owner's calls, so they aren't findings:
- A portal can go anywhere there's a flat spot 1.2 m wide and 2 m tall. Raised strips, rails and beams are how rooms block them.
- Blocky look, funny characters, physics that make you laugh. The twelve goofs are soft and round, on purpose. Some of them throw you through the air. That's on purpose, too.
- The first rooms teach. After that you have to think.
- Flying rooms: go through a portal, then shoot another before you land.
- Touching the screen only looks around. "Touching a wall shoots" is a switch in Settings, and it starts switched off.
- Music plays outside and nowhere else. It's slow space ambient on purpose, no beat, no tune. In the rooms you hear drips, trains behind the wall and rats.
- Outside a jump floats for about a second. In the rooms it doesn't.
- Tools and outfits only change looks, with one exception: outside, in the middle of a jump, the ray gun kicks you the other way instead of making a door. Five times, then you have to land.
- Tile, concrete and brick take a door. Steel, glass and trains don't. At a stop nobody paints that by hand: `station.js` asks the rules about every tile. Outside, road, grass and dirt take one too, and anything that stands around doesn't. A place where the look and the rules disagree is a finding.
- What hangs on a wall is only for looks. It shrinks into the wall when a door needs the space, and comes back. Posters and graffiti are flat, so a door goes right over them.
- Every room, free roam and the fps counter are open while it's being tested. Free roam gets locked behind 15 rooms before release.

## Play first, read later

Nobody can un-know the answers, so do this part before you open the tests, the hints in `levels.js` or the spoilers at the bottom.

1. **Rooms.** Play 1 to 5 in order, then 12, then at least six of 16 to 25, using only what's on the screen. For each one write down what you tried first, how many tries it took, and whether the answer felt clever, obvious or random. Ask for a hint only when you're stuck, and say if the hint helped.
2. **Outside.** Walk out and wander for ten minutes of game time. After the first minute, write down what you think you're supposed to do.

You can play by script. Moves replay exactly, so keep adding to the list and run it again:

`node test/drive.mjs 16 "pic; tap 198 330; turn 90; tap 198 377; walk 2; pic"`

Pictures land in `shots/`. The move list is at the top of `test/drive.mjs`, and `out` in place of the room number starts you outside. Look at the pictures. The text output alone misses what a player sees.

## Checks

Run these from `room-for-trouble/`. `node test/all.mjs` runs all the rules tests, `node test/all.mjs page` everything that needs a browser. `ok` is a pass, anything else exits with 1. `SEED=2` rolls other dice, and that's worth doing: it found four bugs the first dice missed. `QUICK=1` does fewer runs of everything, `ONLY="room 17"` picks tests by name.

The rules need only Node:

| Command | What it checks | Time |
|---|---|---|
| `node test/walls.test.mjs` | No two surfaces in the same place in any room (that flickers), and the far shadows still fit this three.js | 4 s |
| `node test/station.test.mjs` | The look, in every room: steel is exactly where no door fits, an open door never goes through a wall, a post or a pane, everything hangs on something and not in anything else, what's painted on a wall lies flat and doesn't overlap, it's never pitch dark, the train opens and shuts when it should | 2 min |
| `node test/land.test.mjs` | The look outside: everything stands on something, what looks solid is solid, no door on a train, a shutter or a lit window, a door looks like the wall it's cut from, nothing hangs in front of a poster, nothing goes missing at the edge of the picture | 6 s |
| `node test/goofs.test.mjs` | The twelve goofs you can play as: they stand on the floor, nothing falls off when they move, they're light enough for a phone, and everybody has arms for every tool | 2 s |
| `node test/spots.test.mjs` | Where a portal may open: never through glass or a wall, never outside the room | 1 min |
| `node test/hands.test.mjs` | What the buttons, a tap and a swipe do, that touching a wall does nothing unless it's switched on, slow motion, calm mode | 1 s |
| `node test/guide.test.mjs` | Which tip shows up outside, and when | 5 s |
| `node test/coach.test.mjs` | Somebody who does exactly what the tutorial says, and nothing else, gets out of rooms 1 to 5. Also when he shoots in the wrong places first, falls in the gap or gets stuck behind the glass. The announcer never talks too much and never says the same thing twice in a row | 3 s |
| `node test/fly.test.mjs` | Rooms 11 to 15: the right number of taps gets you there, fewer never does | 3 s |
| `node test/saves.test.mjs` | Damaged, half missing, old and blocked saves | 1 s |
| `node test/stars.test.mjs` | Every room's three stars: they can be had with time to spare, they add up over several runs and two tabs, the card says the right thing | 7 s |
| `node test/under.test.mjs` | What you hear in the rooms: water at once, a rat and a train before long, never too much at a time. Music outside and nowhere else | 5 s |
| `node test/wholeline.test.mjs` | The one purchase in the iPhone app: what's free, and that nobody loses what he paid for | 1 s |
| `node test/parade.test.mjs` | The title screen: the way from one door to the other | 1 s |
| `node test/loose.test.mjs` | Loose things you can't see through a door aren't drawn, and nothing you can see goes missing | 3 s |
| `node test/float.test.mjs` | Floating jumps outside, and the ray gun: which way it kicks, how often, and that nothing else changed | 2 s |
| `node test/blocks.test.mjs` | Rooms 16 to 25: what has to work and what must not. Throws at every angle, standing, running and jumping | 20 s |
| `node test/perf.test.mjs` | How much memory the rules throw away, and that the same luck gives the same run | 4 s |
| `node test/world.test.mjs` | Outside: every lost block, both hoop courses, falling off, 10 minutes of running around | 20 s |
| `node test/locals.test.mjs` | The goofs who live outside, thumbs only: everybody does his thing, you can pick up, throw and drop them, they find their way home, and they have something to say about it | 20 s |
| `node test/roam.test.mjs` | Outside from the first step with thumbs only: ten blocks brought home, then three in a row | 45 s |
| `node test/places.test.mjs` | The newest places outside, thumbs only: once around on the roof of the express, three diving boards, the Car Wash with nothing but the ray gun, both hoops, Kevin and his escalator | 15 s |
| `node test/rooms.test.mjs` | All 25 rooms played fairly several times over, what each character does, blind luck with a limit for each room, six minutes of nonsense in every room | 2 min |
| `node test/breaks.mjs` | Breaks 254 rules one at a time in a copy. Every one has to be noticed. `FIND=1` only checks that each break still finds its line. `COVER=1` also lists tests that no break ever trips | 14 min |
| `node test/hunter.mjs [room] [runs] [seed]` | A pushy player looking for shortcuts. Prints the moves if it finds one | 2 min for 40 runs a room |

`player.mjs` is the player: a stick, swipes, buttons and taps, the same path the phone uses. A referee throws `CHEAT` if anything moves without one of those. `solve.mjs` has one fair way through every room, so it's one big spoiler.

The page tests need Playwright: `npm i --no-save playwright && npx playwright install chromium`. If that download is blocked, `CHROME=/path/to/chrome` uses a browser you already have. No internet after that, since three.js is in `vendor/`. Pages use port 8123 (`PORT=` changes it), so run them one at a time.

| Command | What it checks | Time |
|---|---|---|
| `node test/titlepage.mjs` | The title: everybody comes by, a poke does something, and it all fits next to the menu on five phones | 1 min |
| `node test/shoppage.mjs` | The iPhone app's locks, with a pretend App Store: buy, wait, refund, change your mind. And no locks on the web | 1 min |
| `node test/live.mjs` | Two thumbs, the buttons, the menu, the end card, and tapping with the switch on | 20 s |
| `node test/look.mjs` | Looking around: slow drags, swipes, coasting, tapping while moving, the look speed panel | 15 s |
| `node test/menuflow.mjs` | Every menu button, there and back | 15 s |
| `node test/gearflow.mjs` | The gear screen from start to finish, saved after closing the page | 90 s |
| `node test/pause.mjs` | Pausing in mid-air, leaving the app, Reduce Motion and its three switches | 20 s |
| `node test/recover.mjs` | Damaged saves, no storage, a killed page and two tabs, in the real page | 50 s |
| `node test/outlive.mjs` | Outside with thumbs: a floating jump, the ray gun, balloon, carry a block home, Call, fall off, close the page and come back | 25 s |
| `node test/thumbs.mjs [room]` | All 25 rooms with the stick and the buttons in the real page, five of them again with taps on the walls | 4 min |
| `node test/again.mjs` | Outside: keep a flight going for six trips | 10 s |
| `node test/hang.mjs` | Room 1: the wall has its tiles, the map makes room for a door and comes back, a pipe stops at a door and goes on above it | 10 s |
| `node test/seam.mjs` | The picture just before and just after a portal should match | 5 s |
| `node test/tune.mjs` | Nothing before the first touch, then drips in the rooms and music outside, never both. The sliders | 40 s |
| `node test/small.mjs` | Four screen sizes, two of them sideways: everything fits, every button can be reached, nothing on top of anything else | 1 min |
| `node test/perfpage.mjs` | Memory thrown away and work done for each picture, in eight places | 4 min |
| `node test/stuck.mjs` | Fingers the phone forgets, thumbs resting on the glass: the next swipe still turns your head and the next thumb still walks | 10 s |
| `node test/speedpage.mjs` | The speed test behind the fps counter puts everything back and saves nothing | 1 min |
| `node test/crew.mjs` | The goofs outside, on the screen: you can see everybody, nothing stalls the first time you do, the toilet paper goes from his foot to yours, nobody talks over a card | 1 min |
| `xvfb-run -a python3 test/safari.py` | Safari's engine: draws, plays nine rooms by touch, times the music (setup is at the top of the file) | 3 min |

Pictures and numbers, no pass or fail: `node test/see.mjs name 18 23:x,y,z,yaw,pitch` (rooms), `node test/out.mjs name x,y,z,yaw,pitch` (outside), `node test/jump.mjs` (both hoop courses in flight), `node test/menus.mjs` (every screen at three sizes), `node test/sound.mjs` (loudness of each sound), `node test/music.mjs name 90 3 dark` then `python3 test/hear.py name` (a track as a wav, measured), `node test/under.mjs 0 90` then `python3 test/hear.py under0` (90 seconds of rooms 1 to 5).

In a test page the clock is yours. Set `window.__roomTest = {}` before the page loads and you get `load(n)` (0 is room 1, `'out'` is outside), `go()`, `tick(dt)`, `draw()`, `tapAt(x, y)`, `s` (everything about the player, portals and blocks), `S` (the rules in sim.js), `snd`, `info()` and `flight()`.

## Files

| File | What's in it |
|---|---|
| `sim.js` | The rules: portals, player, doors, pads, glass, seesaws. No drawing |
| `hands.js` | What a tap or a button does, slow motion, the landing marker. The phone and the bots both go through it |
| `bodies.js`, `actors.js` | Tumbling blocks. Gertie the goat, Duchess the cat, Flop the tube man, Tiny the bouncer and one more |
| `levels.js`, `world.js` | Every room. Everything outside and its rules |
| `stars.js` | The goals for every room and what they add up to |
| `coach.js`, `pa.js` | The tutorial in rooms 1 to 5. Doris on the loudspeaker: when he says something, and all his lines |
| `guide.js` | The tips outside, and the way home |
| `saves.js` | Settings and progress: reading, mending, the second copy |
| `lines.js` | What everybody says |
| `game.js` | Drawing through portals, touch, menus |
| `land.js`, `drift.js`, `fair.js` | Outside: what covers the islands, and everything that stands on them. `fair.js` has the five newest places |
| `express.js`, `places.js`, `folk.js` | The train that never stops and how you ride it. What goes on at the newest places. The ducks, Kevin and the number boards |
| `sky.js`, `outside.js`, `props.js`, `parts.js`, `walls.js` | Space, balloons and hoops, models, and plain walls for a room without a look |
| `cull.js` | Leaves out what you can't see. A door is another look at the whole place, so that's most of the speed. Everything made of the same stuff is one shape (a pack), and only the stretches of it you can see get drawn, in one go |
| `station.js`, `paint.js` | The look: walls, lamps, the wet floor and the train, and the tiles, signs and graffiti (painted when the game starts) |
| `halls.js` | What makes a stop big: columns, girders, galleries, lamps on long rods, tunnels, trains, escalators, shut shops, shelves |
| `parade.js`, `letters.js`, `title.css`, `departures.js` | The title screen: a scene of its own that knows nothing about the game, the outlines of the nine letters, and the menu next to it |
| `wholeline.js` | The one purchase, only in the iPhone app. `window.TroubleApp.store` is the App Store. Without it everything is open |
| `speech.js`, `recordings.js` | Doris out loud: which lines are recorded and when each half starts. He waits for the ding-dong. The loudspeaker and the echo are in the recordings. Everybody else mumbles (`talk` in `sound.js`) |
| `freight.js`, `fares.js`, `sputter.js` | The returns desk outside. The little ticket in the corner. The gun that sneezes |
| `clutter.js` | What stands around in the big stops: skeletons, beds, hay, machines, boilers, elevators, vats |
| `stops.js`, `art.js`, `dress.js` | What's in each stop, the signs only that stop has, and the things every stop has: lamps, pipes, posters, dirt. `dress.js` finds free wall for them |
| `fixtures.js` | Things with rules: scales, thick glass, gum, billboards, broken machines, shafts |
| `doors.js` | What a portal looks like: glowing honeycomb around the hole, pixels that break loose, and the tiles in the middle that fly off when there's a second one |
| `haze.js` | The hazy trail behind a shot |
| `film.js` | From what got drawn to what you see. The place goes into a picture of its own that knows brightness over white and depth, then: shade where things touch, a lens, the colors of the line (`LOOKS`). Also the smooth edges for the title and the dressing room (`plain`). `check()` finds out at the start if the phone can do it |
| `air.js` | Lamplight in the murk, for every material at once, and which six lamps count |
| `relief.js` | How bumpy, rough and dirty every surface is, worked out from `paint.js` |
| `gear.js`, `locker.js` | Tools, who you can be, their arms, and the screen for picking them |
| `goofs.js` | The twelve goofs: how they're built, how they move, and how each one is melted into a single shape |
| `locals.js`, `crowd.js` | The goofs who live outside: what each of them does, also when something hits him (no drawing), and how they're drawn: nobody before you're close, with fewer corners from farther away |
| `posters.js` | The posters outside |
| `sound.js`, `music.js`, `pads.js` | Sounds and music, made live |
| `speed.js` | The speed test: tap the fps counter. Outside it plays the same few seconds with something else switched off every time, in a stop it looks around in all five stops of that line. Goes when the counter goes |
| `under.js` | Drips, trains, rats, pipes and lamps in the rooms, a different mix for every five |

## Where Claude is least sure

1. **Speed outside on a real iPhone.** 45 to 54 fps with two doors open, the owner says. That was 167,000 triangles and 169 draws from the start, 331,000 and 339 with two doors in front of you. Since then everything made of the same stuff gets drawn in one go, and it's cut into much smaller pieces, so less of what you can't see comes along. Now it's 96,000 triangles and 38 draws, 172,000 and 116 with two doors (sideways 149,000 and 238,000), with five more places in it, plus 30,000 triangles and six draws for the shadows in every other picture. With that he saw 55 to 60 fps sideways and 2 to 3 ms, 45 fps in the greenhouse, and the phone got a bit warm. Since then the greenhouse panes are one flat layer each instead of real glass, everything that moved goes to the phone before the first stroke instead of in the middle of the picture, and menus draw only every third picture once nothing happens. The goofs who live out there add about 5,000 triangles and four draws from the start (154,000 and 45 sideways), 16,000 and nine with two doors (255,000 and 144). He measured it: 45 to 48 fps at home, sideways, with the sharpness already at its lowest, 2.8 to 2.9 ms of our own work, and the longest picture took 50 and 63 ms. The phone is a little warm after ten minutes. Nothing here explains it, the versions before and after the goofs cost the same within 5%, so heat is the best guess: his screen has a step at 48. Tap the fps counter for a test that switches parts off one at a time (`speed.js`). What makes an iPhone warm in this game, and what could go without anybody missing it? Each door you can see draws the world again (`drawView` in game.js, up to 3 levels outside, 4 in rooms).
2. **Rooms 12, 14 and 17 on a real iPhone.** The lowest number the owner saw was 45 to 54 fps, in one of those three. Since then they cost about a quarter less to draw here. Room 1 ran at 58 to 60. The heaviest are 17 (75,000 triangles), 12 and 14 (59,000 each), with 32 to 36 draws before you open a door (it was 63 to 69).
3. **Whether you can tell where a door fits.** Tile and concrete yes, steel no. A test makes sure the look tells the truth. Nobody has checked yet if people read it that way.
4. **Whether rooms 16 to 25 make sense to a person.** The bots were told the answers. 23 and 25 are the likeliest to feel random.
5. **The newest places outside.** The view turns with the train, up to 28 degrees a second for a minute (not with "Turn the view" switched off, and Reduce Motion does that). Does that make anybody sick? Do people find the new islands, and work out what to do there without being told? Is the Car Wash fun to climb or just hard?
6. **The first minute outside.** It has been rewritten (`guide.js`, bigger signs, a painted spot, an arrow home) and has a new look, but no new player has tried it. Floating jumps and the ray gun are new out there, too. Does the ray gun take the fun out of the doors?
7. **Mid-air shots with real thumbs.** The slow motion was tuned with bots (`hands.js`), and with taps off you have to turn to the marker first.
8. **Thick glass.** Five lamps on the pane are meant to say "faster". Do they?
9. **The stars.** Somebody who knows the way has about twice as long as a bot takes. Too easy? Too hard? The goals are in `stars.js`.
10. **The tutorial.** Bots that do what it says get out every time. That doesn't mean it's clear, or that it isn't in the way.
11. **The jokes.** Nobody but Claude has read all of Doris's lines (`pa.js`), the ducks' and the goofs' (`lines.js`, some 250 of them) or the posters (`posters.js`). Say which ones to cut.
12. **The goofs outside.** Do people work out what each of them wants without opening the list? Is it still funny the second time a cactus throws you off, or in the way of whatever you were doing? Is anybody ever stuck behind one?

## Where to push hardest

1. **Portals.** Doorways at corners and edges. Two portals side by side, or on the same floor. Moving a portal while you or a block are halfway through it. Going through while holding the block, while spinning, while landing on a seesaw. Look for falling out of a room, getting stuck, speed from nowhere, or a view that jumps as you cross.
2. **Shortcuts.** Try to beat every room without its idea: throwing, stacking, standing on characters, portals from odd angles, jumping at the right moment. A trick that takes thought is fine. A lucky one isn't. `test/hunter.mjs` finds none at the moment. It only knows the moves somebody taught it.
3. **Dead ends.** Can you put the block, a character or yourself somewhere that needs Start over, in a room or outside?
4. **Safari.** The game lives on iPhone. `test/safari.py` plays nine rooms in Safari's engine on Linux. That's not a phone. Take it further: sound, a long walk outside, and pictures side by side with Chromium.
5. **Bad moments.** Pause in mid-air, in slow motion and halfway through a portal. Switch apps mid-flight. Turn the phone. Three fingers. A finger the phone forgets about (that one held the owner's view still for good, `test/stuck.mjs`): is there anything else that waits for something a phone may never say? Mash Yellow and Pink. Lose the 3D context.
6. **Saves.** Damaged, half missing, from the version before free roam, or blocked by the browser. Close the page in the middle of carrying a block home.
7. **Comfort and access.** Motion sickness: tumbling, slow motion, the view that turns by itself. Does Reduce Motion do enough? Yellow against pink for color blind players, text size, contrast, menus with VoiceOver, left-handed play.
8. **Sound.** Everything at full volume with the loudest track. Do the drips and rats get on your nerves after ten minutes? Coming back from another app, a phone call, the silent switch.
9. **The tests themselves.** `test/breaks.mjs` breaks 254 rules, all of them get noticed, and every rules test has been made to fail at least once. Find a rule that isn't on its list. The page tests have nothing like it.
10. **Would you keep playing?** Where does it get boring, where does it get annoying, and is anything actually funny?

## Funny stuff

The owner wants to laugh more. Write `docs/audits/YYYY-MM-DD-<who>-room-for-trouble-funny.md`, best first, nothing built:

1. **Up to 20 ideas.** For each one: where it is, what you do, what happens, why it's still funny the third time, how much work (an hour, a day, more) and which files. At least half of them in the 25 stops, that's where people start. Things that happen because of what you do beat things you read.
2. **Lines that don't work.** From `lines.js`, `pa.js`, `posters.js`, `stops.js` and `art.js`: the old line, and a better one or "cut it".
3. **The one bit you'd build first,** and how you'd know that it works.

What fits here: bad timing, people who take one thing way too seriously, signs that are too honest, a plan that goes exactly as far as it shouldn't, blocks and goofs flying where they don't want to go. Kids play it. So nothing mean, nothing gross, no real people, no brands, no memes that are old in a year, nothing borrowed from another game.

## Known gaps, no need to report

- The iPhone package is in `room-for-trouble-app/` since 2026-12-31: three.js, help, privacy, licenses and the icon ship inside and it plays offline. `game.js` asks `window.TroubleApp` for the few things only the app does (vibration, free roam after 15 stops). In a browser that object isn't there and nothing changes.
- The App Store text, pictures, answers and owner steps are in `docs/room-for-trouble-store.md`. Nothing has been signed or sent in.
- Lines in the code are very long. Say so only if you have a split that's worth the risk.

## The report

1. Five lines: would you pay for it, would you open it tomorrow, and the one thing holding it back.
2. Ratings out of 10 against good App Store puzzle games, one line of reason each: rooms, free roam, flying, controls, look, sound, humor, teaching, store readiness.
3. A table of the rooms you played: tries, clever, obvious or random, and any shortcut you found.
4. At most 15 findings, worst first. Each needs what happens, exact steps to see it, file and line, and how sure you are: seen it, or think so.
5. Which test results you got, and any test that passes when it shouldn't.
6. What Claude got wrong or oversold in this file.
7. The next three changes you'd make, in order, and who should do each.

## Spoilers: how each room is meant to be solved

Read this after you've played.

1. Two portals.
2. Ceilings and floors.
3. One portal at the bottom of the pit, the other high on the wall behind you. Jump in, and go out through the billboard.
4. Run into the machine to get the block out. One portal on the ceiling over the scale behind the glass, one on the floor for him.
5. Portals on the ceiling over the gum and on the floor next to it. The big fall bounces you up into the broken board. It takes two hits, the first one throws you back. Quick thumbs can use the fall they came in with, or fly over the board and run into it from behind, but then the second hit takes them down with it.
6. Block on one pad, a fainted Gertie on the other, a portal by the door.
7. Give Duchess the empty box on one pad, block on the other.
8. Flop slaps you into a low wall portal and you come up out of the floor.
9. Floor portal under Tiny, ceiling portal over the pad.
10. Duchess in the box on one pad, Gertie fainted on the other (16 seconds), Flop launches you.
11. One mid-air shot on the marker.
12. Fall twice, floor to ceiling, then shoot the pale wall. One fall isn't enough.
13. One portal on the ceiling over the big gum, one high on the wall across from the gum on the wall. Jump on the first one and it all follows.
14. Flop slaps you over a fence. Shoot the floor behind it.
15. Two shots in one flight: the floor, then a second pale wall around the corner.
16. Stand on the block, then bring him up through a portal under him.
17. Drop him in a pit portal so he flies out of the pale wall onto the far pad. Or throw him at a run. Both are fine.
18. The glass is thick. Loop him floor to ceiling until he has fallen twice, then tap the wall across from the glass.
19. A portal drops him on the high end of the seesaw with you on the low end.
20. The first door wants a block on the pad, the second wants it off. Duchess knocks it off.
21. The one on the floor is an impostor and walks off when nobody's looking. The real block is on the shelf.
22. Run into the fuse box to get the lights on. Then watch the impostor through a portal while you back out of the door.
23. Stand the block on the red mat and let Flop swat him through portals into the glass. Nothing you can throw is hard enough.
24. You fall on the seesaw and the block flies to the high pad. It's higher than you can throw.
25. All of it: loop the impostor until he's fast enough for the thick glass, drop the real block into the cage through the ceiling, then carry the impostor to the other pad and back out watching him.

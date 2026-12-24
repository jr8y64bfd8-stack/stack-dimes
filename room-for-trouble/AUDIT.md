# Audit brief: Room for Trouble

For whoever didn't build it. Claude wrote this game in two days and tested it with bots, so assume Claude missed something. Nobody but Claude has read the code. The owner has played up to room 12 at least. As of this brief he hasn't reported back on the newest half: rooms 16 to 25, free roam and five of the six music tracks.

**Review only.** Don't change game code. Write one report to `docs/audits/YYYY-MM-DD-<who>-room-for-trouble.md` on this branch, add one line to the HANDOFF.md log, and push only those two files. The owner decides what gets fixed and who fixes it.

This repo is public. Anything the owner should hear privately goes to him in chat, not in the report.

## What it is

A first-person puzzle game for iPhone, held upright. You shoot two linked portals onto any flat wall, floor or ceiling and use them to get yourself, and a talking block, where you need to be. 25 rooms, then a free roam world of floating islands. It's a web page now and headed for the App Store. No ads, accounts, tracking, picture files or sound files. "Room for Trouble" is a working title.

These are the owner's calls, so they aren't findings:
- A portal can go anywhere there's a flat spot 1.2 m wide and 2 m tall. Raised strips, rails and beams are how rooms block them.
- Blocky look, funny characters, physics that make you laugh.
- The first rooms teach. After that you have to think.
- Flying rooms: go through a portal, then shoot another before you land.
- The music is slow space ambient on purpose. No beat, no tune.
- Guns and outfits only change looks.
- Every room, free roam and the fps counter are open while it's being tested. Free roam gets locked behind 15 rooms before release.

## Play first, read later

Nobody can un-know the answers, so do this part before you open the tests, the hints in `levels.js` or the spoilers at the bottom.

1. **Rooms.** Play 1 to 5 in order, then 12, then at least six of 16 to 25, using only what's on the screen. For each one write down what you tried first, how many tries it took, and whether the answer felt clever, obvious or random. Ask for a hint only when you're stuck, and say if the hint helped.
2. **Outside.** Walk out and wander for ten minutes of game time. After the first minute, write down what you think you're supposed to do.

You can play by script. Moves replay exactly, so keep adding to the list and run it again:

`node test/drive.mjs 16 "pic; tap 198 330; turn 90; tap 198 377; walk 2; pic"`

Pictures land in `shots/`. The move list is at the top of `test/drive.mjs`, and `out` in place of the room number starts you outside. Look at the pictures. The text output alone misses what a player sees.

## Checks

Run these from `room-for-trouble/`. The first six need only Node. The rest need Playwright: `npm i --no-save playwright && npx playwright install chromium`. If that download is blocked, `CHROME=/path/to/chrome` uses a browser you already have. No internet after that, since three.js is in `vendor/`. Pages use port 8123 (`PORT=` changes it), so run them one at a time.

| Command | What it checks | Time |
|---|---|---|
| `node test/walls.test.mjs` | No two surfaces in the same place in any room (that flickers) | 2 s |
| `node test/fly.mjs` | Flying rooms 11 to 15 by hand-picked shots: which ones should win and which shouldn't | 2 s |
| `node test/blocks.test.mjs` | A bot plays 16 to 25 the intended way and tries a few ways that shouldn't work | 15 s |
| `node test/world.test.mjs` | Outside: reach every lost block, carry all twelve home, both hoop courses, falling off, 10 minutes of running around | 30 s |
| `node test/luck2.mjs` | Random stumbling in 16 to 25 | 3 min |
| `node test/rooms.test.mjs` | A bot plays 1 to 10, what each character does, random stumbling in 1 to 15, six minutes of nonsense in every room | 5 to 8 min |
| `node test/live.mjs` | Two thumbs and a tapping finger, the buttons, the menu | 15 s |
| `node test/look.mjs` | Looking around: slow drags, swipes, coasting, tapping while moving, the look speed panel | 15 s |
| `node test/menuflow.mjs` | Every menu button, there and back | 15 s |
| `node test/gearflow.mjs` | The gear screen from start to finish, saved after closing the page | 90 s |
| `node test/outlive.mjs` | Outside with thumbs: balloon, carry a block home, Call, fall off, close the page and come back | 40 s |
| `node test/flight.mjs` | All five flying rooms with taps on the marker | 2 min |
| `node test/again.mjs` | Outside: keep a flight going for six trips | 10 s |
| `node test/seam.mjs` | The picture just before and just after a portal should match | 5 s |
| `node test/tune.mjs` | Music starts on the first touch, stays off when it's off, keeps going in slow motion | 20 s |
| `xvfb-run -a python3 test/safari.py` | Starts and draws in Safari's engine: four rooms, through a portal, outside, the cave (setup is at the top of the file) | 30 s |

All of them passed on 2026-12-24. `ok` is a pass, and anything else exits with 1. In `blocks.test`, `some` means it worked in only some of its six tries. `SEED=2` in front of `blocks.test`, `world.test` or `rooms.test` rolls different dice.

Pictures and numbers, no pass or fail: `node test/see.mjs name 18 23:x,y,z,yaw,pitch` (rooms), `node test/out.mjs name x,y,z,yaw,pitch` (outside), `node test/jump.mjs` (both hoop courses in flight), `node test/menus.mjs` (every screen at three sizes), `node test/perf.mjs` and `node test/perfout.mjs` (script time a frame), `node test/sound.mjs` (loudness of each sound), `node test/music.mjs name 90 3 dark` then `python3 test/hear.py name` (a track as a wav, measured).

In a test page the clock is yours. Set `window.__roomTest = {}` before the page loads and you get `load(n)` (0 is room 1, `'out'` is outside), `go()`, `tick(dt)`, `draw()`, `tapAt(x, y)`, `s` (everything about the player, portals and blocks), `S` (the rules in sim.js), `snd`, `info()` and `flight()`.

## Files

| File | What's in it |
|---|---|
| `sim.js` | The rules: portals, player, doors, pads, glass, seesaws, flight. No drawing |
| `bodies.js`, `actors.js` | Tumbling blocks. Gertie the goat, Duchess the cat, Flop the tube man, Tiny the bouncer and one more |
| `levels.js`, `world.js` | Every room. Everything outside and its rules |
| `lines.js` | What everybody says |
| `game.js` | Drawing through portals, touch, slow motion, menus, saves |
| `walls.js`, `land.js`, `sky.js`, `outside.js`, `props.js`, `parts.js` | Turning boxes into walls and islands, space, balloons, hoops and models |
| `gear.js`, `locker.js` | Guns, outfits and the screen for picking them |
| `sound.js`, `music.js`, `pads.js` | Sounds and music, made live |

## Where Claude is least sure

1. **Speed outside on a real iPhone.** The last number from the owner's phone was 60 fps in room 12, two builds ago. There's no number for outside yet. Each portal you can see draws the world again (`drawView` in game.js, up to 3 levels outside, 4 in rooms), and the 2048 shadow map redraws every frame until the game has turned the sharpness down, then every other one. The view from the start is about 140,000 triangles and 150 draws with no portals open, and about 210,000 and 200 on the plaza with two.
2. **Garbage.** `sim.js` and `bodies.js` make new small arrays for almost every bit of vector math, 120 steps a second. That may show up as hitches on a phone. Measure how much memory gets thrown away per second and name the worst lines.
3. **Whether rooms 16 to 25 make sense to a person.** The bots were told the answers. 18, 23, 24 and 25 are the likeliest to feel random.
4. **The first minute outside.** Two short lines of text, two signs and a Call button have to explain twelve lost blocks. The trick that makes it fun is leaving one portal at home, and only a third sign and one late tip say so.
5. **Mid-air shots with real thumbs.** The slow motion was tuned with bots (`flight`, `flyOut` and `steady` in game.js).
6. **The far shadows** in `land.js` work by swapping text inside three.js's own shader. If the match ever fails, nothing complains.

## Where to push hardest

1. **Portals.** Doorways at corners and edges. Two portals side by side, or on the same floor. Moving a portal while you or a block are halfway through it. Going through while holding the block, while spinning, while landing on a seesaw. Look for falling out of a room, getting stuck, speed from nowhere, or a view that jumps as you cross.
2. **Shortcuts.** Try to beat every room without its idea: throwing, stacking, standing on characters, portals from odd angles, jumping at the right moment. A trick that takes thought is fine. A lucky one isn't. Random stumbling cleared room 18 once in 60 tries, and `test/fly.mjs` shows room 13 can be done with one mid-air shot when it's meant to take two (wall portal at about 4 m).
3. **Dead ends.** Can you put the block, a character or yourself somewhere that needs Start over, in a room or outside?
4. **Safari.** The game lives on iPhone. `test/safari.py` shows it starting and drawing in Safari's engine on Linux, and that's all it shows. Take it further: real touches, sound, a long walk outside, and pictures side by side with Chromium.
5. **Bad moments.** Pause in mid-air, in slow motion and halfway through a portal. Switch apps mid-flight. Turn the phone. Three fingers. Mash Yellow and Pink. Lose the 3D context.
6. **Saves.** Damaged, half missing, from the version before free roam, or blocked by the browser. Close the page in the middle of carrying a block home.
7. **Comfort and access.** Motion sickness: tumbling, slow motion, the view that turns by itself. Does Reduce Motion do enough? Yellow against pink for color blind players, text size, contrast, menus with VoiceOver, left-handed play.
8. **Sound.** Everything at full volume with the loudest track. Coming back from another app, a phone call, the silent switch.
9. **The tests themselves.** Break three rules on purpose in a scratch copy, for example gravity, the speed you keep through a portal, and what a pad weighs. Which tests notice?
10. **Would you keep playing?** Where does it get boring, where does it get annoying, and is anything actually funny?

## Known gaps, no need to report

- three.js loads from a web address. It has to ship inside the app, and the game doesn't work offline yet.
- No Help, Privacy or Licenses pages, no app icon, no iPhone package.
- Saves have no version number, and with two tabs open the last one to save wins.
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
3. One portal at the bottom of the pit, the other high on the wall behind you. Jump in.
4. Block in one glass booth, pad in the other.
5. A big fall onto the jelly bounces you up to the ledge.
6. Block on one pad, a fainted Gertie on the other, a portal by the door.
7. Give Duchess the empty box on one pad, block on the other.
8. Flop slaps you into a low wall portal and you come up out of the floor.
9. Floor portal under Tiny, ceiling portal over the pad.
10. Duchess in the box on one pad, Gertie fainted on the other (16 seconds), Flop launches you.
11. One mid-air shot on the marker.
12. Loop floor to ceiling until you're at top speed, then shoot the pale wall.
13. Two mid-air shots in a row.
14. Flop slaps you over a fence. Shoot the floor behind it.
15. Two shots in one flight: the floor, then a second pale wall around the corner.
16. Stand on the block, then bring him up through a portal under him.
17. Drop him in a pit portal so he flies out of the pale wall onto the far pad.
18. Loop him until he's fast, then tap the wall across from the cracked glass.
19. A portal drops him on the high end of the seesaw with you on the low end.
20. The first door wants a block on the pad, the second wants it off. Duchess knocks it off.
21. The one on the floor is an impostor and walks off when nobody's looking. The real block is on the shelf.
22. Watch the impostor through a portal while you back out of the door.
23. Flop swats the block off the mat, through portals, into the glass.
24. You fall on the seesaw and the block flies to the high pad.
25. All of it: the impostor breaks the glass, the real block goes in the walled pad, and somebody has to keep an eye on the impostor.

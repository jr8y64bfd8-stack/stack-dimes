# Room for Trouble · build brief: make the world hit back

Repo: `jr8y64bfd8-stack/stack-dimes`. Folder: `room-for-trouble/`.
Start from this branch, `claude/room-for-trouble-toys-audit`. It is `c9f0857` plus two documents and pictures. Work on a new branch, `codex/room-for-trouble-machines`.
Read first: `AGENTS.md`, `AUDIT.md`, the log in `HANDOFF.md`, and [the audit](2026-12-31-claude-room-for-trouble-toys.md). It has the numbers, lines and pictures behind everything here.

## Rules

- Don't touch `main` or the other games. Don't deploy or merge anything.
- Never change the 25 solutions, room names, or the save keys `rft-set`, `rft-save`, `rft-save-2`, `rft-odd`. Old saves must load.
- No picture or sound files in the game. Everything stays drawn and played by code, except the recorded lines that are already there.
- The repo is public. No personal names, contact details, employer or address. Say "the owner". Don't name any other game or company in code, commits or docs.
- Everything original and fine for a six year old.
- No currencies, no grinding, no new menus, no new islands, characters, rides or dialogue in this round.
- Every joke has to work with the sound off and nothing to read.
- Never loosen a test to make it pass. Say "simulated" for every number that didn't come from a phone.
- Finish and commit one phase before you start the next. Stop after any phase if you run low, and write where you are in `HANDOFF.md`.

## Phase 1. Fix what throws players off the world

For each one, write the failing test first, then fix it.

1. **Jump at a ramp.** `crossings.js:66`. Running and pressing Jump 1.2 to 4 m before the pad boards 0 of 26 and 21 fall. Board a player in the air when he passes through the gate within 1.2 m of the center line, within 60° of the ride's direction and less than 2 m above the pad. Ignore Jump for the first 0.5 s and until he's past the edge.
   *Done when:* all 28 ramps board at 4, 3, 2.5, 2, 1.6 and 1.2 m, with and without Jump, on both seeds.
2. **Swing.** `crossings.js:102`. Letting go from 73 to 80% of the swing overshoots into space. Extend the assist to 82%.
   *Done when:* every release from 32 to 82% lands on the far bank, both swings, both ways.
3. **Falling with something in your hands.** `sim.js:792`. You always lose it above about 24 m/s. Let the grip account for the player's own speed. If he lets go on purpose it still drops.
   *Done when:* suitcase, cone, pot, clock and a character are still in his hands after a fall off five different islands.
4. **Fake blocks.** `fittings.js:12`, `:25`, `:32`. Take the parcels out of stops 4, 17 and 24. Use a radio or a pot. Add a check that no loose decoration in any stop is within 20% of the block's size and shares its color.
5. **The arrow.** `routes.js:104`: only treat somebody as on the Needle inside its own area. `:120`: stick with the chosen leg until it's reached or another one is at least 4 m shorter. `:62`, `:65`, `:71`: route around the two lamps and the pillar.
   *Done when:* a script that only follows the arrow gets between every pair of the 20 places without a fall, and the target never changes more than 3 times in a second.
6. **A character on a catapult pad.** Leave the test failing. Phase 3 fixes it.
7. **The eight unprotected rules** listed under Tests in the audit. Add checks that fail when each is broken.
8. **Luggage and clocks on bare walls.** Hang each on a hook, shelf or trolley that is part of the wall.

## Phase 2. Draw less

1. `game.js:413-435`: before drawing through a door, skip loose meshes and sky pieces that can't be seen through its opening. Same test as `cull.js` uses.
2. `game.js:396`: skip a door inside a door under 40 pixels.

*Done when:* facing one of two open doors at 932 × 430 costs at most 120 draws at the entrance, 115 at the Court and 100 at the Greenhouse, and pictures before and after look the same in ten views. If you see a pop, back it off.

Write a one-page phone test for the owner: ten minutes, two doors open, where to stand, which numbers to write down.

## Phase 3. The machines work for everybody

This is the heart of the round. Take the time it needs.

1. **Catapults and springs launch whatever is on the pad.** Characters, goats, luggage, cones, lost blocks, two or three at once. Real speed from the body's weight: a cone overshoots, the giant barely clears the edge. When the player steps on, everybody else on the pad goes too. A thing that arrives on a pad sets it off after half a second. Nothing may block the player's own flight.
2. **Heavier load, farther player.** Weight on the back end before you step on adds up to 60% more. The view has to stay readable and he has to land somewhere or come back from the sky.
3. **Goats use them.** Every 40 to 90 seconds, if you're within 80 m and nothing else is going on, a goat walks onto a pad.
4. **Zip lines, lifts and swings carry loose things too.** Put a suitcase on the pad and it goes. A character holds on and waves.
5. **Goats hit back.** A thing that hits a goat gets butted the way he's facing at 14 m/s. Two goats facing each other keep it going, at most eight times.
6. **The ray gun shoves.** 6 m/s on light things, 2 on heavy ones, and a spin on characters. It still opens nothing and still kicks you in the air. It must not move a puzzle block in a stop.
7. **Hats.** A cone or pot that lands on a head stays until he's thrown or falls. Save it with the visit, not in the save file.
8. **The train.** The Plunger can hold it, and it drags you behind it. What it hits rides on the nose to the next platform. One character is always behind it on a rope, badly.
9. **Characters notice.** They look at anything flying within 12 m and duck when it's coming at them. After three throws by you the same one keeps 3 m away. After five he gives you a push if you stand within 1.5 m of an edge.

*Done when:* a test puts each kind of thing on each pad and it arrives, falls and returns, or gets caught, with nothing stuck and all 65 loose things accounted for after 30 simulated minutes on six seeds. Also record a flat ten-minute memory line and at most 28 MB a second.

Then play it yourself for ten minutes and write down the three funniest things that happened by accident. If there aren't three, change the numbers until there are.

## Phase 4. Make a ride feel like a ride

1. Wind that rises with speed, a cable that hums, a rope that creaks, and near silence at the top of a catapult. All made by code. Respect the sound switches.
2. Give each gate its own outline: a throwing arm on the catapult, visible springs, a rope and seat on the swing, a cable you can see running away on the zip line. It should be recognizable as a black shape from 30 m.
3. Make at least one ramp visible from every arrival, including the start. Move the Car Wash swing out from behind the brush and the Well catapult out from behind the billboard.
4. The swing: pushing forward and back pumps it. Different speeds land in different places on the far bank.
5. Something to land in at each of the 28 arrivals: cones in a triangle, mattresses, a stack of pots, a table that's set. It resets when you leave.
6. Three chalk door outlines that you only see from the top of a catapult. Hitting one in flight with the other door open takes you somewhere without a ramp.

## Phase 5. See your own accidents

Station cameras. Keep the last six seconds of positions for the player, the moving things and the doors in a fixed buffer. After a real accident (a butt, a fall of more than two seconds, three things hit in a row), the TV at the nearest platform shows it from a fixed camera near the ceiling, with the player in the body he picked. It plays while you walk up to it. Never take the controls away. Draw it at a low resolution, only when the TV is in view, and count what it costs.

## Phase 6. Halls 16 to 25

One large thing to wreck in each, off the solution's path, using that stop's own trick. Nobody needs it to finish. It must not press a scale, make a step or block the way. Give each of these halls its own silhouette from the door, so that a small picture of any one can't be mistaken for another.

## Before you hand it back

- `node test/all.mjs`, `SEED=2 node test/all.mjs`, `node test/all.mjs page`, `python3 test/safari.py` and `SEED=2 node test/breaks.mjs`, all to the end. If one gets interrupted, say so.
- Pictures of every ramp, every arrival and halls 16 to 25.
- A report in `docs/audits/` with what you built, what you tried and threw away, what broke, and what a simulation can't tell. Don't score yourself.
- One dated line on top of the log in `HANDOFF.md` with what the owner should try first on his phone.

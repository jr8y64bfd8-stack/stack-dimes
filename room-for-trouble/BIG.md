# Making the stops big: 1 to 15 are done, 16 to 25 are next

Spoilers in here. It says how rooms are solved.

The owner wants the stops to feel like big places. He walked around in 1 to 5 and says the size is "just right", at 55 to 60 fps. He wants all 25 like that. What makes a stop feel big, he says: more floor to walk around on, high ceilings and upper levels, long tunnels and halls to look into. He did not pick walking from one stop to the next, so don't build that.

Look at 6 (Gertie), 8 (Flop), 10 (Everyone at once) and 14 (Flop Airlines) first, in `levels.js` and in `stops.js`. They're the pattern.

## How a stop gets big

1. **The puzzle doesn't move.** Everything it needs stays at its old coordinates: `start`, `things`, `pads`, `door`, `glass`, `hall`, `goal`, and the walls and ceilings people spray on. The new hall grows around it, in `air`.
2. **Every new wall or ceiling that would open a new way through is `steel`.** Old surfaces stay as they are. A wall or ceiling the puzzle needs, but the new hall would swallow, becomes a free-standing wall (Flop) or a roof (Tiny's glass house).
3. **Whatever looks solid is solid.** Furniture you draw in `stops.js` gets a `ghost(...)` box in `add`, and `stops.js` finds it by its smallest x. That goes for old furniture in 16, 17, 18, 21 and 25, too: some of it was only a picture.
4. **Bars:** under 1.4 m they draw as a railing. `fence(...)` is a wooden fence and has to be .3 m thick, `rope(...)` is a rope line. Tall ones are gates in hallways you can look into but not walk down.
5. **Doris notices.** `nosy: { name: box }` in `levels.js`, and a line for each name in `NOSY` in `pa.js`. `range` is how far a shot goes.
6. **The look:** `dress: BIG`, `irons`, `pendant`, `bounce`, `corridor`, `column`, `girder`, `kiosk`, `bench`, `bones`, `machines` and the rest are in `stops.js`, `halls.js` and `clutter.js`. Signs only one stop has are in `art.js`. Every sign on that list has to hang somewhere. One theme per stop, and something funny you only find when you walk around.

Numbers: walking 4.6 m/s, a jump is 1.05 m high, a step .36 m, a door 1.2 by 2 m, a throw 9.5 m/s (14 at a run). A strip of wall over an opening that is exactly 2 m high confuses the door test, so make it clearly taller or lower. Stops 6 to 15 cost 35 to 59 draws and up to 79,000 triangles. Stay under that.

## What has to stay in 16 to 25, and an idea for each

| Stop | Must stay | Idea |
|---|---|---|
| 16 Step stool | Ledges at 2.2 and 4.4 m, the wall at z -2 from x 4 to 8, nothing else over 1 m to stand on near them, high walls steel | Locker room, or a shoe shop |
| 17 Special delivery | The pit floor, the pale wall at z 8 from y 12 to 19.5, the pad on the far side | Mail sorting hall |
| 18 Knock knock | The ceiling at 10 m, the wall at z 6 across from the thick glass | An old bank, with counters |
| 19 Catapult | The flat ceiling spot at 0, 10.5, 2 and the ledge at 7 m | A gym nobody uses right |
| 20 Good kitty | Both gates and the pad | Customs |
| 21 Definitely a Block | The shelf at 4 m with a ceiling at 7 m over it, the nook on the right | Lost property office |
| 22 Keep an eye on him | The wall at z 5 across from the pad and the hall. It starts in the dark | Security, asleep |
| 23 Batter up | The ceiling at 5 m with its strips, the pale walls at x 6 and z 6 | Softball hall, with nets |
| 24 Return to sender | The flat ceiling spot at 0, 17, 3.8 and the shelf at 12.4 m | A strongman tower |
| 25 Moving day | The ceiling at 10 m, the wall at x -6 across from the glass at x 6, the caged pad, the wall at z 6, both nooks | The warehouse at the end of the line, maybe with a hole in the wall and space behind it |

## One stop at a time

1. Change `levels.js`, then `node test/rooms.test.mjs` and `node test/blocks.test.mjs`. `ONLY="room 17"` picks one.
2. `node test/hunter.mjs 17 120` looks for shortcuts. It has to find none.
3. Dress it in `stops.js`, then `node test/station.test.mjs`. It finds lamps on nothing, signs over an edge, furniture you can walk through and steel that isn't.
4. Look at it: `node test/see.mjs name 17:x,y,z,yaw,pitch`, from the start, from the far end, from upstairs, sideways. Would somebody want to walk over there?
5. One commit per stop.

After every five: `node test/all.mjs`, again with `SEED=2`, then `node test/all.mjs page`.

## Still open from 6 to 15

- `test/breaks.mjs` has no line yet for the fence Gertie jumps over (`fenced`, `leap` in `sim.js` and `actors.js`), and no test says that a fence doesn't hold her.
- The page tests, Safari's engine and `breaks.mjs` haven't been run since 6 to 15 got big.

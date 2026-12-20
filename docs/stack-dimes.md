# Stack Dimes (TIG welding game) status

Updated 2026-12-20

- **Play it:** https://jr8y64bfd8-stack.github.io/stack-dimes/ (shows "3D test 7")
- **Code:** repo root, served by GitHub Pages from main
- **Older flat game:** `archive/stack-dimes-flat/`

## In it now
- Six joints: butt, V-groove, T, lap, outside corner, edge. Stringer, weave, walk the cup, multiple passes, saw cut
- Free weld on a 5x3 plate: circle, square, heart, star, blank, or a word up to 6 letters
- Jobs: exhaust tube, 2" stainless, 16 gauge, tacked and on a positioner. About 60 A, one weld all the way around, tie in about 3/16 past the start
- Pulse, six cups, three back caps, working shop, sound, stick or tilt steering

## Owner feedback so far
- Free weld letters dropped to 8 FPS on iPhone and the arc wouldn't start: fixed in test 7 (Safari ran the weld math 8x slower on big parts). Not yet tested by the owner
- Burn-through didn't look right: rebuilt in test 7 as a smooth rolled rim you can see through. Not yet tested by the owner
- Exhaust job ran about 42 FPS on his phone

## Decisions
- Every job comes already fit up and tacked. The player only welds the joint
- The weld physics for the six joints stays as it is. New shapes go in their own files
- Generic parts only, no brand names. No real part photos in the public copy

## Still to come
- Bike frame job (coped tube), then roll cage (coped and out of position)
- Unlocks
- One full audit, fix what it finds, then the 3D version replaces the flat game
- Later: weaving and walking the cup on tube, vertical, horizontal and overhead, aluminum on AC

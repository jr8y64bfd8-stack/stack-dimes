# Stack Dimes (TIG welding game) status

Updated 2026-12-20

- **Play it:** https://jr8y64bfd8-stack.github.io/stack-dimes/ (test 8, look for Weld log)
- **Code:** repo root, served by GitHub Pages from main
- **Older flat game:** `archive/stack-dimes-flat/`

## In it now
- Six joints: butt, V-groove, T, lap, outside corner, edge. Stringer, weave, walk the cup, multiple passes, saw cut
- Free weld on a 5x3 plate: circle, square, heart, star, blank, or a word up to 6 letters
- Jobs: exhaust tube, 2" stainless, 16 gauge, tacked and on a positioner. About 60 A, one weld all the way around, tie in about 3/16 past the start
- Pulse, six cups, three back caps, working shop, sound, stick or tilt steering

## Test 8 gameplay audit, December 20

- Pause freezes the weld and sound. Resume keeps the pedal and arc setting but releases the stick and filler. Swap control sides from pause, or leave a run or demo from there.
- Weld log tracks personal bests in local browser storage. The six-joint challenge is 80+ on each. A first pass needs 94% coverage without burn-through. Chalk layouts need 90% coverage without holes. All words share one record. Blank plates, demos and additional passes are practice. Exhaust retains its existing pass requirement.
- Weld details shows the actual grade components. No-rod tracing now gets full credit without dabs. Six stationary dabs no longer produce a nonnumeric score.
- Exhaust coaching checks all four tacks. The tie-in and progress ring now track travel with a live puddle. Arc-off travel cannot earn tie-in credit. The ring shows distance reached, while the final coverage grade measures the welded metal.
- Fixed missed short taps, stale input after app switches and a next-pass menu that could carry over to a fresh part. The six joint models are unchanged.

### Verification

Run `node --test tests/weld.mjs` with Node 22.12+ from the repository root. All ten checks passed. The six default stringers and exhaust demo each scored 100. These are reference runs, not a difficulty study. The no-rod letter improved from 90 to 100.

Chromium with software WebGL and simulated phone touches passed setup, touch cancellation, rotation, demo inspection, record saving and pause checks. On iPhone Safari, check tilt, audio after locking, haptics, six-letter FPS and the burn-through rim. Test a cold launch on cellular too. Three.js still loads from the CDN.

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
- Real-device playtesting and difficulty tuning after the test 8 audit
- Later: weaving and walking the cup on tube, vertical, horizontal and overhead, aluminum on AC

# Stack Dimes (TIG welding game) status

Updated 2026-12-20

- **Play it:** https://jr8y64bfd8-stack.github.io/stack-dimes/ (test 9, look for Trials)
- **Code:** repo root, served by GitHub Pages from main
- **Older flat game:** `archive/stack-dimes-flat/`

## In it now
- Six joints: butt, V-groove, T, lap, outside corner, edge. Stringer, weave, walk the cup, multiple passes, saw cut
- Free weld on a 5x3 plate: circle, square, heart, star, blank, or a word up to 6 letters
- Jobs: exhaust tube, 2" stainless, 16 gauge, tacked and on a positioner. About 60 A, one weld all the way around, tie in about 3/16 past the start
- Pulse, six cups, three back caps, working shop, sound, stick or tilt steering

## Test 9 • Steady hand

Choose Trials and a joint. Run a single stringer with rod and pulse off. Regular settings are retained. Watch it run demonstrates small corrections without earning progress. Joints keeps the original controls, grading and multipass work.

- The acorn balance in Don't Spook It inspired the two-frequency drift. A damped spring controls height and travel takes 0.11 s to pick up speed and 0.05 s to brake (time constants). Use the stick vertically to trim arc length. In Tilt, roll to travel, pitch to trim and tap the pad to recenter.
- Stackday's perfect-drop chain becomes a streak of successful filler gaps from 0.060 to 0.110 in. The meter anticipates the rod's 55 ms approach. Missed spacing, restarts, dips and stuck filler break the chain. The best uninterrupted run counts.
- Cover at least 94% without a hole. Bronze takes 65 points and three gaps, Silver 80 and six, Gold 90 and ten plus no dips and 85% of moving arc time in the 0.080–0.120 in band.
- The daily joint rotates across all six by local date. Earn any medal on it to extend a streak once per day. Trial records live in dimes.trials on this device. Ordinary records are separate.
- Stackday's falling debris and Will It Clear's staggered landings inform the six pooled 3D drops after a burn-through. Gravity is 386.09 in/s². Contacts use approximate part surfaces. The effect is cosmetic and respects reduced motion.

Run `node --test tests/*.mjs` with Node 22.12+. All 19 passed. Chromium phone-size checks covered controls, records, demo exclusion, pause and drop cleanup. A scripted T-joint run with height corrections earned Gold at 99% steady. Confirm touch feel, pitch, audio and frame rate in iPhone Safari.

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

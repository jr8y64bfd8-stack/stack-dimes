# Stack Dimes (TIG welding game) status

Updated 2026-12-23

- **Live game:** https://jr8y64bfd8-stack.github.io/stack-dimes/ (test 9, look for Trials). Code is the repo root
- **Test 10, the redesign:** https://jr8y64bfd8-stack.github.io/stack-dimes/next/ . Code is `next/`. It replaces the live game only after the owner says so
- **Play test 10 as a brand new player:** the same link with `#new` on the end. It keeps its own saves and starts clean every time the link is opened
- **Older flat game:** `archive/stack-dimes-flat/`

## Test 10 • The clipboard (in `next/`)

The owner picked a clipboard for the jobs and results, and a real machine face for anything that runs the welder.

- **Start:** one work order on a clipboard and one button. Pulse, torch cups, tilt, sound and shop are behind the slider icon.
- **Ten orders,** each opens the next at 65: First bead, Butt, T, Lap, Outside corner, Edge, V-groove, V weave, T walked, Exhaust. The first one runs the torch for you. Each order after that takes one piece of help away. Cups, medal runs, scrap plate, pulse, weave, walking and words open along the way. Rules are in `path.js`.
- **Weld test:** a T joint and a V-groove, 75 on both, opens everything. Anyone with a record or medal from the old version already has everything open.
- **Red pencil marks** every .085", drawn on the part. Tap Filler when one reaches the puddle. They go away once that order is passed, and there are none on a test or medal run.
- **Strike and Stop** replace easing the heat to zero. Stop tapers off by itself in 1.6 s. Heat still stays where it's set, with a green line at the number on the order.
- **Weave and walk run off the rocking** (`rock.js`). Rock the stick up and down, or the phone away and back, and it moves ahead about 2 to 3 in/min by itself. Left goes quicker but won't outrun the root, right slows it and then backs it up, a still thumb stops it. The owner said holding left while rocking was nearly impossible, and it was: a realistic simulated thumb passed 0 of 24 weaves. Now it's 120 of 120 across every joint that weaves or walks. The live game still has the old control
- **A finished weave looks like a weave** (`braid.js`). Every swing leaves a lobe at its toe that laps over the last one, two rows deep with an S down the middle, matched to weave and walked-cup photos the owner sent. Slow, wide rocks leave one lobe each. Quick little ones run together. Barely rocking leaves plain ripples, and ragged rocks leave ragged lobes. On a slow pulse a lobe sets on every pulse. It's the drawing only: the weld, the score and the freeze record are the same with it switched off, and a test checks that. The knobs are in `LOOK` at the top of the file
- **The Filler key says what to do:** Tap on a stringer, Hold on a weave or a walk. It flashes when the puddle is ready and when you've let go too long, and the slip says so if you let up on it. The owner didn't know he was supposed to hold it
- **Low camera** (`stand` in `joints.js`), so the cup covers far less of the bead.
- **Results:** a slip with the score, a stamp, every dab drawn to scale, and the one thing to fix. It says which way it was off, with your real in/min and amps (`coach.js`). Your best weld of each kind keeps its picture in My welds.
- **No filler can't pass.** A dry pass used to score 100. Now it tops out at 35. Free weld with no rod on purpose is still graded on tracing.
- **Pause** holds the arc until a control is touched, so a phone call doesn't burn a hole.
- **Works with no signal.** three.js and the fonts are in the folder and `sw.js` keeps a copy on the phone.
- **Tap the photo** on any order to watch it get welded, even one that's still locked.
- **Help, privacy and licenses** are one page, `about.html`. The link is at the bottom of the machine, and the game reads the page in without closing. The App Store's privacy and support links go to the same page. If the game ever saves something new, a test fails until the page says so.
- **Free to start, in the iPhone app only.** The first four orders and what they open are free (`FREE` in `path.js`), including medal runs and the daily rush order. One purchase, the full shop, opens the rest (`buy.js`). You still earn orders in order, or pass the weld test. A locked order can still be watched. The web has no till, so everything's open there. A bad signal or a blank answer from Apple never takes away what somebody bought; only a refund does
- **Vibration** goes through `buzz` in `hands.js`. In the iPhone app every dab, strike, dip, blow-through and stamp has its own weight, and on a weave or a walk you feel each rock land. In a browser it's still the little click when you tap Filler.
- **Hidden frame counter:** tap the green readout three times.

Cut: the Coming tiles, the settings panel start screen, the puddle readout, the always-on Reset view (it shows up only after you move the view), the Watch it run button (tap the photo instead).

The weld math is the live game's plus one rule in `sim.js` and `fast.js` that the owner asked for: **park the torch and it falls through.** While a stringer, a weave or a walk moves ahead, nothing changed, to the last digit. Sit still and the puddle only holds what a parked stringer holds. After 10 s on a weave or 14 s on a stringer, it holds 1.5% less every second (`park`, `parkLine` and `sag` in `K`). It only applies to the six joints. The exhaust tube and free weld keep their old rule, and lesson one never falls through while the torch waits on the player. `bead, fastb, holes, tube, motion, trials, cups, look` are byte for byte the same as the root. Tests check all of it against the live game's own model.

Seconds to a hole, parked from the strike with no filler. Feeding rod adds a few:

| Joint | Printed heat | Top of the slider |
|---|---|---|
| Butt | 17 at 100 A | 4.5 at 150 A |
| T | 27 at 130 | 20 at 150 |
| Lap | 29 at 112 | 16 at 150 |
| Outside corner | 22 at 110 | 10 at 150 |
| Edge | 30 at 95 | 24 at 150 |
| V-groove | 25 at 150 | 15 at 200 |

Steel that sat hot long enough to go gray now fades out through blue, purple and straw (`fade` in `deposits.js`). It used to have a hard outline. That's drawing only.

### Files that are new

`path.js` orders, unlocks, old saves. `rock.js` weave and walk control. `braid.js` how a weave or a walk looks. `coach.js` every word on the weld screen and slip. `state.js` saves and settings. `hands.js` filler, heat, strike, stick, tilt, keyboard. `paper.js` clipboard, slip, My welds. `machine.js` machine face. `play.js` runs the weld and grades it. `style.css`. `buy.js` the purchase screen, asleep on the web. `about.html` help, privacy, licenses. `sw.js` offline copy. `three.js` the bundle.

Saves: `dimes.path` and `dimes.set` are new. `dimes.records`, `dimes.trials` and `dimes.hand` are shared with the live game. `dimes.mc3` is read once and never written.

### When you change something

Bump `V` in `next/sw.js` and every `?v=` in `next/` to the same number, or phones keep the old copy. Add new files to the list in `sw.js`. `tests/next.mjs` fails if either gets missed.

three.js is 0.186.0, trimmed to what the game uses. To rebuild it, make `entry.js` with one `export { ... } from 'three'` line for every `THREE.` name in the code plus `OrbitControls` and `mergeGeometries` from `three/addons`, then:

`npx esbuild entry.js --bundle --minify --format=esm --target=safari15 --legal-comments=none --outfile=three.js`

### Checked

`node --test tests/*.mjs`: 48 pass, 29 of them new (rocking, lobes, Hold Filler, parking the torch, unlocks, weld test, old and damaged saves, no-filler score, advice points the right way, offline list). Played start to finish with simulated touches at 390, 402 and 320 wide and sideways: strike to results, pause, app switch, tilt allowed and refused, reduced motion, server shut off, 3D memory lost. Same look in WebKit. Math and drawing prep time match the live game, and a frame costs about 5 to 10% more to draw because the picture is bigger. The lobes add 1 to 4% of that. Stringers, letters and the exhaust draw the same as before the lobes, pixel for pixel to within 0.03%.

Simulated first-timers, median of nine: butt 78, T 74, lap 63, corner 72, edge 75, V 68. The old version had them at 36 to 49. These are made-up hands, not people.

Not checked: anything on a real iPhone.

### Putting it live, after the owner's OK

`python3 docs/stack-dimes-live.py . <next version number>` does it. It copies `next/` over the root, deletes `logbook.js` and `start.jpg`, drops the `noindex` line, renames the offline copy and bumps the version. In `next/` it leaves one small page that sends people to the root. That page matters: phones that opened the test link keep a copy of it, and without the page they'd stay on the old test version for good. The tests and the iPhone app's build find the root by themselves. Practiced Dec 23 in a scratch copy with a phone that had played both versions: old scores and streak carried over, it ran with no signal, the old test link moved, and the other three games weren't touched.

## In the live game now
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
- Real-device playtesting and difficulty tuning of test 10
- Later: weaving and walking the cup on tube, vertical, horizontal and overhead, aluminum on AC

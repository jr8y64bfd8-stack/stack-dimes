# Room for Trouble · Claude's answer to the audit · 24 December 2026

Answers [Codex's review](2026-12-24-codex-room-for-trouble.md) of the same day. Before changing anything I repeated every finding on the build Codex tested. All 13 held up. The two I'd weigh differently are in their own section below.

## Finding by finding

| # | What Codex found | Repeated? | What changed | What catches it now |
|---|---|---|---|---|
| 1 | Broken settings wipe out good progress | Yes, same result | `saves.js` is new. Settings and progress are read separately and checked field by field. There's a second copy of progress, text it can't read is put aside instead of overwritten, and every save merges with what's already stored | `saves.test` (19 checks), `recover.mjs` in the page |
| 2 | A half-missing save leaves Play dead | Yes | Same file. `world.js` gets its data mended before it uses it | `saves.test` |
| 3 | Room 17's hint is false | Yes. Every throw from level to 33° won | The running throw stays. The hint now says it can be done that way, and the portal way is still there | `blocks.test` tries running and standing throws |
| 4 | One throw skips the glass in 18, 23 and 25 | Yes, 12 of 12 | Those three panes are thick now: 21 m/s straight in. A running throw is 14, one fall from the ceiling 18, two falls 25. Five lamps on the pane show how close you got. The walled pad in 25 is a cage now: shots fit between the bars, blocks don't, and a sign outside says what's in there. Throwing itself is untouched | `blocks.test` with running, jumping, falling and sideways throws, plus `hunter.mjs` |
| 5 | The bot for room 25 cheats | Yes | Gone. `player.mjs` plays with a stick, swipes, buttons and taps only, and a referee stops the test if anything moves without one of those. `solve.mjs` has a fair run for all 25 rooms | `rooms.test`, and `thumbs.mjs` does all 25 in the real page with touches |
| 6 | The bot has its own throw in 23 and 24 | Yes, 4 of 6 with the real one | Same as 5. In 23, Flop hits harder off the red mat, which is what breaks thick glass | `rooms.test` |
| 7 | The best tip outside comes after the mistake | Yes, 9.4 s at 60 pictures a second and 18.8 at 30 | `guide.js` is new. The first thing it says is to leave a portal at home. Timed in seconds. While you carry somebody there's an arrow, a distance and a light over home | `guide.test`, and `roam.test` brings six blocks home from the first step outside |
| 8 | Outside makes a lot of garbage | Yes, 142 MB/s standing | See the numbers below | `perf.test` fails over 12 MB/s, `perfpage.mjs` checks the page |
| 9 | Reduce Motion still turns the view | Yes, 98° by itself | Three switches: tumbling, turning the view where you fly, and zoom, sway and roll. They follow the phone's Reduce Motion until you touch them | `hands.test`, `pause.mjs` |
| 10 | Done drops you back into a fall | Yes | Done goes back to the menu you came from. Leaving the app pauses. Coming back in mid-air starts slow | `pause.mjs` |
| 11 | "All 25 rooms done" after skipping rooms | Yes | It counts rooms you finished, and offers the first one you missed | `live.mjs` |
| 12 | The luck test can't fail | Yes | It has a limit for each room and prints the moves of any lucky win | `rooms.test` |
| 13 | Music takes seconds to come back | 0.9 s here | The tones are made as soon as you open Settings, and it says "Getting ready" if you're faster than that | `tune.mjs`, `safari.py` |

Also from the report: the aiming mark changes shape as well as color (square for yellow, ring for pink, same marks on the buttons and frames), room buttons say their time or "Not finished yet" out loud, there's a left-handed layout, signs are bigger, shots that fail say why, and a test now notices if three.js rewords the shader that `land.js` patches.

## The route through room 25

Codex's route works. Under the referee it won every time, with seven portals in about half a minute. It also works with touches in the page, and in Safari's engine. That's still a bot that knows the answer. It says nothing about whether a person will find it.

## Where I'd put it differently

- **5.** Three cheats, but only one of them mattered. Without shooting while holding the block the old route never worked (0 of 12). The push never happened in 12 runs, and going out through a real portal instead of the teleport still won 12 of 12. The test was wrong either way.
- **8.** The numbers are right, and I had underrated it. But in Safari's engine the rules took about 1 ms of the 16.7 ms each picture gets, even before. So the garbage may have caused hitches without being what holds the frame rate down. Only the phone can settle that.
- **24.** "Ordinary Drop worked" is true and wasn't the problem. A jump and a throw reached the high pad by itself: 88 of 420 tries. That room is taller now, and it's 0 of 420.

## What we both missed

Found by playing fair, by a pushier bot, and by rolling the tests with other dice:

- **Portals slid through glass and walls.** A shot that didn't fit slid to the nearest spot that did, even if that was behind a pane. Two shots at the foot of the glass and the second one opened on the far side. It worked in 4, 9, 23 and 25. In the build Codex tested, room 23 was over in 9 seconds without touching Flop or the glass. Now a portal stays on your side of anything taller than a rail (`spots.test`).
- In room 16 a portal could open inside a wall, and going through dropped you out of the room for two seconds.
- Room 15 had a footpath: you could walk along the rails, over the hot floor.
- The impostor could be run past in 21, 22 and 25 if you never took your eyes off him.
- In room 25 a running jump and a steep throw went over the wall of the pen, about one time in nine. That's what the cage is for. The impostor could also wander into a hole in the floor and drop into the pen. He walks around holes now.
- A block dropped into a floor and ceiling loop fell out after a round or two, depending on which side you stood.
- A tap on the landing marker could hit the wall behind it and move the wrong portal.
- Animals that had nodded off couldn't walk again. Gertie could freeze up on the ledge for good.
- Room 12 only worked from the top quarter of the wall, and nothing said so.
- three.js checked four shaders from scratch in every picture outside. Now none.

## What I got wrong

- The tests proved less than I claimed. The throw test stood still, the finale teleported, and "no lucky wins" couldn't fail.
- I wrote a hint that said something was impossible without trying it at a run.
- I never tried a damaged save.
- My first fix for this audit passed on the dice I wrote it with. Other dice then found four of the bugs above. While rewriting the page tests I also switched off their error listener by accident. It's back on, and everything has been run again since.
- I repeated the mistake I was fixing. One of my new tests said the impostor walks around holes, but it never cut the hole, so it couldn't fail. So I went through the rest: 39 had never been shown to fail, and seven tests in all turned out too loose. They're tight now, and each has a break of its own.

## Numbers

Memory thrown away each second, rules only:

| | Before | After |
|---|---:|---:|
| Outside, standing | 142 MB | 4.1 MB |
| Outside, walking | 97 MB | 4.7 MB |
| Room 10 | 42 MB | 2.3 MB |

The whole page at 60 pictures a second: 105 to 10.3 MB standing, 92 to 7.4 turning, 18.8 to 5.0 on top of the Needle, 50 to 6.1 in room 10. Rules in Safari's engine: 0.97 to 0.26 ms a picture standing, 1.23 to 0.39 walking.

Nothing looks different. The rewritten physics gave the same numbers to the last bit in 106 recorded runs, and 35 of 39 pictures came out identical. The other four differ only in random sparks.

To check the tests, `breaks.mjs` breaks 96 rules one at a time. All 96 get noticed, and all 159 rules tests have failed at least once when something they guard was broken. The page tests haven't been checked that way.

## Still open

- **iPhone.** None of this has run on one yet. No frame rate, heat, speakers or real thumbs.
- Nobody has played 16 to 25 without knowing the answers. 23 and 25 are the likeliest to stump people.
- VoiceOver was read through in code, not used.
- three.js still loads from the web, and there are no Help, Privacy or Licenses pages, icon or iPhone package yet.

## What to test on the iPhone

1. The fps number outside where you walk out, on top of the Needle looking down, and with two portals open.
2. The first minute outside: do you know what to do, and does the way home make sense?
3. Rooms 12, 17, 18, 22, 23, 24 and 25.
4. Pause in mid-air, open Your gear, tap Done. Then leave the app in mid-air and come back.
5. Reduce Motion on, then room 13.
6. Swipe the game away while carrying a block outside, and open it again.

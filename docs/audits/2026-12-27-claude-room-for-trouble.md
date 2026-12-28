# Room for Trouble: independent audit of 66c1d1a

Sunday, December 27, 2026. Claude, with two helpers: one played ten stops and free roam without seeing the code, one only reviewed the code. No game code was changed. **Spoilers** from "The 10 biggest problems" on.

**Fixed the same day on `room-for-trouble`, after this was written:** problems 1, 2 and 4, all red suites, two bags melting into one, and the sound slider that didn't turn the announcer down. The rest is still open.

## Verdict

**6 out of 10.** The physics and the characters can be really funny. Most of what got added this round isn't: it's captions, and a small drawing in the corner. The ten new halls are one hall ten times. One of them has a shortcut, and five of the 24 rule suites fail on this commit. All five passed on the version before it (48f47b6).

Would I download it? Yes, for the first three stops and the characters outside. Would I keep playing? Until about stop 6, then only if somebody told me it gets better. Would I recommend it? Not yet. In a year, for the right reasons, maybe.

| | /10 | Why |
|---|---:|---|
| Gameplay | 6 | Strong ideas in 3, 9 and 23. Several rooms don't tell you why it didn't work |
| Comedy | 6 | 8 when bodies fly, 4 when you have to read |
| Controls | 6 | Aim, walk and shoot are sound. The Pink button can move the yellow door in mid-air, and nothing says so |
| Visuals | 7 | Doors, light and signs are great. The new halls are bare |
| Audio | 4 | 16 good recordings, 216 silent lines, and every character has gone quiet |
| Originality | 7 | The painted doors with a passenger in the window are its own thing now |
| Free roam | 7 | Big and pretty, with real characters. Almost nothing reacts to what you throw |
| Performance | 6 | Light on paper. Nobody has measured this version on a phone |
| Replayability | 5 | Stars and lost blocks, but few reasons to try something silly twice |

## How this was checked

- **Seen** means reproduced here. **Think so** means it isn't proven.
- All 24 rule suites, seeds 1 and 2. All browser suites. Safari's engine, nine rooms by touch. The solver on all 25 stops, inside the rooms suite. The shortcut hunter on 16 to 25, 60 runs each.
- One fresh player, by script, upright, ten stops (1, 3, 6, 9, 11, 16, 19, 21, 23, 25) and outside. **Not all 25 were played by somebody who didn't know the answers.** A bot walked the rest.
- **Not checked:** a real phone, frame rate, heat, real thumbs, or how the sound feels to an ear. Sound was measured, not heard. All draw and triangle counts come from a browser without a graphics chip.

## Test results

| Suite | 66c1d1a | Before (48f47b6) |
|---|---|---|
| Rules, 24 suites, seeds 1 and 2 | **19 pass, 5 fail**, the same five both times | The five pass |
| station | FAIL: stop 23, a door at 6, 1, -2.19 swings .58 m into something solid | pass |
| spots | FAIL: stop 16, the strip under the second ledge isn't where the test aims | pass |
| fly | FAIL: "rails are not a footpath" finds only 2 places to check | pass |
| world | FAIL: the fall-off test walks into the new returns desk instead of off the edge | pass |
| roam | FAIL: "bring Lint home" with thumbs only, never got him to a seat in 62 s | pass |
| Browser: small | FAIL: Settings has to scroll at 375 x 548, 396 x 700 and 740 x 320 | pass |
| Browser: outlive | FAIL: falling off, and the to-do list | pass |
| Browser: perfpage | FAIL: no door in room 13 | **also fails, that one is Claude's** |
| Other browser suites, voicepage, yardpage | pass | |
| Safari's engine | pass | |
| Hunter, 16 to 25 | no shortcuts, but see problem 1 | |
| breaks, find only | 3 lines point at code that's gone | 1 |

Some of these are tests that no longer fit the new layout (world, fly, likely spots). They still have to be fixed, because a suite that's always red hides the next real bug.

## The 10 biggest problems, worst first

1. **Stop 16 can be beaten without the block. Seen, 60 of 60.** The new hall's floor takes doors and the new balcony is 4.5 m up. Pink on the floor at about 3.2, 0, -1.4. Yellow under the balcony at about -1.5, 0, 14. Climb the stairs, hop on the rail, jump in. Your feet come out as high as 6.4 m, and the ledge is at 4.4. `levels.js:262`. The hunter can't find it, because it doesn't know "jump off the balcony". The other new halls weren't searched by hand for this.
2. **Every character is mute. Seen.** Blocks, goofs, Tiny and Kevin used to grumble. Phone voices replaced that, then phone voices were taken out and the grumble never came back. `talk()` in `sound.js:203` has no caller left. The characters are the best joke in the game, and they lost half of it.
3. **The ten new halls are one hall. Seen.** Same columns, same lamps, same steel floor, same balcony, same stairs. In 19 to 25 the hall hangs off the side of the old small room, and the puzzle still happens in the small room. Two or three places to find, where 6 to 15 have four. Three to ten solid pieces of furniture in 770 to 1,120 m² of floor. See [16 to 20](2026-12-27-claude/halls-16-20.jpg) and [21 to 25](2026-12-27-claude/halls-21-25.jpg). It's walking, not playing.
4. **The game doesn't care what you throw. Seen.** A bag thrown at 11 m/s into each of the 13 characters outside: a thud, and they slide a bit. Ten say nothing, three say one of their usual lines, none about being hit. That's the exact moment somebody is waiting for a laugh.
5. **The new running joke is in the wrong place. Seen.** Ticket 002 is a flat drawing, about 70 pixels, at the left edge, for 1.4 seconds, exactly when you're looking at the middle because you just hit a wall. [Third picture down, left edge](2026-12-27-claude/sideways.jpg). It isn't in the world, you can't touch it, and most people will never see it.
6. **The announcer is a voice for 16 lines and a caption for 216. Seen.** At stops 1 to 15 the first visit talks, the second one is text, the third talks again. Stops 16 to 25 never talk. A recorded line hides its caption, because subtitles start switched off. With the phone's silent switch on there may be neither (think so, needs a phone).
7. **Failure doesn't explain itself.** Stop 19: the block fell, no launch, and the game repeated the hint. Stop 9: a door right next to Tiny does nothing, so a right idea feels wrong. Stop 6: the block starts out of view. Stop 11: the marker you're told to shoot went unnoticed in flight. The fresh player got out of 3 of 10. Scripted aiming is part of that, but not all of it.
8. **The announcer is hard to understand. Measured.** A speech recognizer got nearly every word of the dry recordings. After the loudspeaker effect it got almost none ("Your luggage is still upstairs" became "your lunch it on stands"). That's a machine, not a person, but the echo is long and strong (send .58, 1.7 s). The paint shot also peaks at .96 while the voice peaks at about .47.
9. **Too much on the screen outside. Seen.** Three counters, a tip, Call, the menu, a banner and up to three speech bubbles, some of them right over the crosshair. Nobody explained what 0/42 means.
10. **The Pink button can move the yellow door. Seen.** In mid-air the game picks the door for you (`hands.js:31`). It's meant as help, and it's Claude's. To a player it looks like a bug. If it stays, the button has to show it.

Smaller, seen: two bags returned in the same instant melt into one (`freight.js`). The sound slider doesn't turn the announcer down unless it's at zero. Pausing starts her line over. The returns tip stays up as long as you hold a bag near home and hides other tips. Stop 25 has a blank brown wall standing in the hall. The next-stop board cuts names off ("EXT STOP: KEEP A").

## What Codex got right

- **The doors.** Two shapes, two colors, two passengers in the window who swing away with the leaf. You can tell them apart without color. Best change of the round, and nobody else's look. [Picture](2026-12-27-claude/doors.jpg)
- **The writing.** "The small umbrella has been claimed. Its mother came for it." is as good as anything in the game. "Please lift with your knees. Your suitcase has no knees."
- **The bag that comes back.** Throw it in, it comes back out, the third time over your head. Right idea: you do it, it answers, then it breaks the pattern.
- **The eyes of the big face** on Call, one after the other. Small, physical, well timed.
- **No phone voices left.** Checked in the code. All 16 recordings match their scripts, and the pause before each punchline is .5 to .7 s, which is right.
- **Careful engineering in places.** Free roam rules got about a third cheaper with 14 more objects in it (one noisy run). Nothing gets lost in 350 random drops. Saves move over correctly. No existing check was loosened.

## What Codex got wrong

- Built ten halls from one template and called them ten themes.
- Put physical comedy into a picture beside the world.
- Took out phone voices without putting back what they had replaced.
- Added a hoop, and nothing around it that cares.
- Never ran the full suites on the last commit, and `yardpage.mjs` isn't in any list, so nothing ever runs it.

## What Codex made worse

- Stop 16 lost its puzzle.
- Stop 23's door cuts into something.
- Settings no longer fits a small phone.
- Characters are silent.
- Five rule suites and two browser suites went from green to red.

## Claimed finished, but isn't

- "Stops 16 to 25 are big halls." Next to the puzzle, not around it.
- "Shortcut searches reported none" for 16. There is one.
- "Ranks 1 to 12 are in the branch." They are, as 1.4-second drawings.
- The speech test passes with no sound at all, with the volume ignored, with most recordings deleted and with the same recording for every line. It proves timeouts, not talking. The freight test passes with bags ten times heavier.
- The timing audit did say its checks weren't complete. That was honest.

## What Claude got wrong, earlier

- The rusty steel in the big stops looks like camouflage. It was meant as old metal. It covers most of every wall now.
- The big halls at 6 to 15 went out with the browser tests never run on them. Room 13's check was already broken.
- Many announcements, few consequences: this started before Codex.
- The mid-air door choice in problem 10.
- The handover said "bigger" and gave numbers for size and none for what there is to do there. So size is what came back.

## Every joke Codex added

| Joke | Verdict |
|---|---|
| Doors with passengers | Keep. Let them react: one waves, one is asleep, one is late |
| Bag returns | Keep, build on it. The return could be a different thing than you threw in |
| Scorecard that flies off at the diving boards | Keep. Physical, and it's in the world |
| Big face, late double take | Keep |
| Gun sneezes after three misses | Keep. Give it a sound |
| Luggage line, then a suitcase | Good pair. Drop a real suitcase next to the player |
| Ticket career on the win cards | Keep. The only running story, and it ends well ("You're its first ticket") |
| Ticket peeking over the title | Keep, harmless |
| Ticket flattened, punched, toasted, parachute, balloon, gum, slapped, goat horns | Cut as drawings, build the best two as a real thing in the world |
| "Service suspended" when you pause in the air | Fine once |
| "The wall has withdrawn its complaint" | Keep. A callback, the kind there should be more of |
| 26 new announcements in 16 to 25 | About half are great. They need something to happen, too |
| Toasts after a return | "Upgraded to air mail" works. The other two are filler |

Forced or worn out: "The floor said no", Gertie's MEHs, and Nub and Hugs saying the same thing twice within a minute.

**What made the fresh player smile**, unprompted: the hole in your shape in the insurance ad, Tiny falling through the floor with his list, Flop batting the block through the window with 47 to 0 on the board, the cactus who hugs, the cone that yells when it's thrown. All five are things you do. None is a caption.

## Free roam

- **Big enough?** Yes. Don't add land. It needs more to do per step.
- **Alive?** The characters are. Everything between them isn't: hydrant, bench, bin and newspaper did nothing when the fresh player walked up to them.
- **Own fun?** Half. You can carry, throw, stack and send things through doors. But a thing only counts if the game answers.
- **Baggage Returns:** 14 objects, and one trick. They come in four kinds (cone, case, parcel, radio), and they all act the same.
- **Should react:** hydrant (gets you or a block wet and up in the air), trash can (spits things back), phone booth (rings when you leave), benches (tip over), parking meter (wants a bag), street lamps (sway, then blink), shop shutters (somebody knocks back).

## More to touch in all 25 stops, without breaking a puzzle

1. Loose objects get a flag: too light for a pad or a seesaw, can't break glass, too small to stand on. The bots already know how to prove that: add ten to every stop and run the solver and the hunter.
2. They live in the hall, not in the puzzle room. If one gets near the train, somebody sweeps it out.
3. At most eight awake at once, the rest sleep.
4. Every object does one thing of its own. No two that only fall over.

## What works in games like this

From talks and interviews by people who made funny or physical games (links went to the owner in chat):

- The best laughs come from tools, not lines. Give players systems and let them make the joke.
- One person who cares about one object is worth more than a crowd.
- Failing has to feel like finding something.
- On a small screen a joke has to be big and easy to read.
- Players miss any line that depends on them standing still.
- Commit to the joke, and be friendly about it.

## 30 things that could happen, best first

1. **Hit somebody with something.** Everybody outside has his own answer. Nub catches it and keeps it. Tiny writes you up. Pete returns it, harder.
2. **Doris wants it back.** Send her loudspeaker through a door, and from then on she announces from wherever it lands.
3. **Suitcase with legs.** One bag in fourteen doesn't want to be returned. It walks back out.
4. **The wrong bag.** Throw in a radio, get a goat's bag back. Third time, you get Gertie.
5. **Your own back.** Two doors in line: throw a block and it knocks you over from behind. Somebody claps.
6. **The understudy.** Leave a cone on the scale at Tiny's gate. He weighs it, asks for its ticket and lets it through instead of you.
7. **Domino bench.** A row of eleven benches. The last one hits the bell.
8. **Skeletons in line.** Take the place of one and the whole line moves up. Forever.
9. **Vending machine argument.** Hit it, it drops a can. Hit it again, it drops two. Third time, it hits back.
10. **Gertie eats evidence.** Any paper on the floor. Then the sign it came from is wrong.
11. **Duchess and the edge.** Put anything on any ledge near her, and she pushes it off, looking at you.
12. **Flop plays anything.** Bags, cones, you. The board counts them all.
13. **Cone parade.** Put one cone in front of Detour, and the others line up behind it.
14. **Wet floor sign that means it.** Walk on it and you slide through the whole hall, past everybody.
15. **The phone.** It rings when you walk off. It's always for the block.
16. **Tip jar.** Throw a parcel in. The band next to it stops. All of them look at you.
17. **Elevator music.** The stuck elevator plays only while you stand in it. Jump, and it skips.
18. **Lost umbrella.** It opens when you fall with it, for exactly one second.
19. **Paint the guard.** The sleeping guard gets a door on his hut, and he wakes up in another stop.
20. **Trash can returns.** Throw something in, and it comes out of a different can.
21. **Photo booth.** It fires when something hits it, and the picture shows up on a wall at the next stop.
22. **Revolving block.** Leave the block in a loop of two doors and walk off. He starts counting.
23. **Gum on your shoe.** Everything light you walk past sticks. Tiny weighs you again.
24. **Security beds.** Jump on one and the guard on the other goes up.
25. **Prize hammer.** It's as big as a train and falls over if you as much as touch it. Very slowly.
26. **Speaking tube.** Drop something in at one end of the hall, and it hits somebody at the other end.
27. **Late passenger.** One of the door passengers gets out when both doors are open and runs for the train.
28. **Lost and found and lost.** Put a thing on the counter, get a receipt, and the thing gets lost.
29. **Balloon mix-up.** Tie a balloon to any object. Kevin, too.
30. **The last bag.** At stop 25 everything you ever broke stands packed in boxes with your name on it.

## The 30 best improvements, by impact

1. Everybody reacts to being hit, carried through a door or dropped (the first idea above, one day).
2. Give the characters their voices back.
3. Close the shortcut in 16, and teach the hunter to use balconies.
4. Pull the puzzles of 19 to 25 out into their halls, or make the halls half as big and full.
5. One big thing you can set off in every hall.
6. Watch five people play stops 1 to 9 without a word. Before anything else gets built.
7. Say why it failed: "Almost under him", "You were off the end", with a mark where it should be.
8. Get all suites green, and run them before every push.
9. Record the 25 second-visit lines, the 10 first lines of 16 to 25 and the 20 most frequent reactions.
10. Subtitles on from the start.
11. Take the ticket out of the corner and make him a passenger you meet.
12. Less echo on the loudspeaker, and paint a bit quieter while she talks.
13. Half the clutter outside: counters only after you find something, one bubble at a time, never over the crosshair.
14. Measure 15 minutes on the phone: fps, heat, two doors open at the returns desk.
15. Four kinds of cargo, four behaviors: the radio plays, the parcel rattles, the case bursts open, the cone yells.
16. Start stops 6 and 21 looking at what matters.
17. A marker in 11 to 15 that nobody can miss in flight.
18. New steel. Clean plates with rust at the edges, and fewer of them.
19. A color and one shape for each of the 25 halls, visible from the start.
20. The button shows which door it moves in mid-air.
21. Make things in free roam answer: hydrant, trash can, phone, benches.
22. A place to show off: "Watch that again" after a great flight, to save as a clip.
23. A daily odd job outside, one line, one laugh.
24. Loose objects in all 25 stops, under the rules above.
25. No line twice in ten minutes.
26. Load the next stop's announcement before it's needed.
27. Tests that fail when the sound doesn't play, and the returns page test in the list.
28. Settings back on one screen.
29. The next-stop boards show the whole name.
30. Write down where the voice comes from and what its license allows, before the App Store asks.

## If this were my game

I'd stop building places for two weeks. I'd take the five funniest moments the fresh player found and make each one happen in ten more spots. I'd cut two of the late stops if they can't be moved into their halls. Then I'd put it in front of five strangers and change what they didn't get.

**What keeps it from feeling like a finished iPhone game:** the first hour isn't tested on people, half of the cast is silent, the late stops look the same, things don't answer when you touch them, and nobody can say how it runs on a phone after 15 minutes. It still loads three.js from the web, too, and has no icon, no help page and no package.

## Speed, measured and guessed

| | Draws | Triangles | |
|---|---:|---:|---|
| Stops 16 to 25, 20 views, no doors | 25 to 46 | 27,900 to 53,300 | Measured. Inside the budget of 59 and 79,000 |
| Stop 18, two doors in view | 124 | 75,900 | Measured, 3 passes. **Over 59 draws.** The budget never said whether doors count |
| Returns desk, sideways | 40 to 46 | 66,000 to 168,000 | Measured. The high one is looking back home |
| Frame rate, heat, battery | | | **Not measured.** The last phone numbers are from before all of this |

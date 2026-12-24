# Answers for App Store Connect

Drafted 2026-12-23. Check each one against the form when it's filled in, because Apple rewords them.

| Question | Answer | Why |
|---|---|---|
| Age rating | None to everything, so 4+ | No violence, no gambling, no web browsing, no chat, no ads, no user posts, no medical content |
| App Privacy | Data Not Collected | Nothing leaves the phone. Same as `PrivacyInfo.xcprivacy` and `about.html` |
| In-app purchases | Yes, one, paid once | See `in-app-purchase.md` |
| Encryption | No | Already set in `Info.plist`, so it won't ask |
| Third-party content | No | Art, sound and text made for the game. three.js, Capacitor and the fonts are licensed and listed in the app |
| Made for kids | No | |
| Sign-in needed for review | No | |
| Countries | Start with the United States | Selling in the EU makes the seller's address and phone public |

Age laws: Texas makes app makers read the age group Apple reports, for every app sold there (in force since June 4, 2026), and California starts January 1, 2027. This game is the same for every age and Apple already asks a parent before a kid buys anything, so nothing is built for it yet. Will It Clear? has an age check that could be copied in (`will-it-clear-app/`). What a game like this has to do is a lawyer question.

Left out on purpose: "made by a welder". It would help sell it, but the owner wants FW Creates kept separate from the welding business. Ask him.
No other app or brand names anywhere on the page. Apple rejects for that.

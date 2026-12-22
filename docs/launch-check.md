# Don't Spook It: launch check

2026-12-21, Claude. A practical check, not legal advice. Covers the web version and the iPhone app package.

## Blanks to fill before this goes live
- `{{PUBLISHER}}`: the game name the owner is setting up. It should match the Apple developer account.
- `{{EMAIL}}`: a new public address for the game.
Both are in help.html, privacy.html and terms.html. `keyboard-test.py` and the app build fail while a blank is left. Never put the owner's employer, home address or personal phone on these pages.

## What the game collects
The game does not upload saves or sensor readings. The web version requests its assets from GitHub Pages. Following an external policy link opens that site. No game cookies, accounts, ads or analytics. Saves and settings sit in local storage under `spook-*`, with a second copy in the iPhone app. Motion readings are used and dropped. GitHub logs visitor IP addresses for the web page.
If any of that changes, change privacy.html, the App Store privacy answers and PrivacyInfo.xcprivacy first.

## Done
- Privacy, Terms, Help and Licenses pages, linked on the title screen. Cookie notice is part of Privacy. No banner, because storage holds only the player's own saves and settings.
- Erase button on the Privacy page. It invalidates older open game tabs in the same browser. In the app it clears Preferences before local storage. Independent browsers and device backups remain separate.
- Motion: the game says what the sensor is for before the phone asks.
- Naming a friend: a real label, and a note that the name stays on the device.
- Whole game playable with a keyboard. Text contrast measured in all five worlds. Automated accessibility scan clean on every screen.
- Lantern flicker on night 4 cut to under three flashes a second, and off with Reduce Motion.
- Message instead of a dead Play button when a browser has no 3D.
- Piano rebuilt from the public domain originals (piano/CREDITS.md).
- Test numbers and the "test build" blurb no longer show to players.

## Rights
- Animals, worlds, icon, launch screen, pixel art and music: made for this game.
- Piano notes: VSCO 2 Community Edition, CC0.
- Pixelify Sans and Jersey 15: SIL Open Font License, included in licenses.html.
- three.js and Capacitor: MIT, included in licenses.html.
Don't use any other game's name in the store page, keywords, ads or video titles.

## Claims
No prices, reviews, results or "best" claims anywhere in the game. Don't add these to the store page without proof: calming or good for anxiety, educational, player counts, ratings.

## Not done
- Age signals. Texas is in force for new Apple accounts, and California starts 2027-01-01. The app doesn't read Apple's Declared Age Range yet.
- App Store age rating answers (cartoon fright, dark scenes).
- EU trader status in App Store Connect.
- Screen readers can't do the clover, carrot or night well. The Help page says so.

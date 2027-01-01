# Room for Trouble: iPhone app

The iPhone package (Capacitor 9). The game itself lives in `../room-for-trouble`. Change the game there, never in `www/`.

- `npm ci && npm run sync` copies the game in and updates the Xcode project. Needs Node 24.
- `.github/workflows/room-for-trouble-ios.yml` checks the quick rules, builds the app on a GitHub Mac, lets it play by itself on a simulated iPhone (`demo.js`) and builds the release version. Pictures are under the run's "app-screens". Run it by hand with "Send to TestFlight" ticked to send a signed build to Apple (needs four secrets, see `../docs/room-for-trouble-store.md`).
- `native.js` runs before the game. It puts back saves iOS cleared, keeps a second copy of them in the app's own storage, and turns hits into vibration.
- One purchase, The Whole Line: stops 1 to 8 are free, it opens the rest. `ios/App/App/WholeLinePlugin.swift` talks to the App Store, `../room-for-trouble/wholeline.js` has the locks and the card. `ios-tests/` buys, refunds and waits for a parent in the real app against Apple's practice store, on the GitHub Mac.
- In the app free roam opens after 15 stops (`roamAfter` in `native.js`). On the web it's open from the start.
- `about.html` is Help, Privacy and Credits. It's in the app under Settings, and it's the support and privacy page for the App Store once it's on the web. `licenses.txt` has every license in full.
- Icon and launch picture: `art/icon.js`, Gertie coming through a pink door, drawn in code. The owner picked it out of eight. `node art/make-icons.mjs` makes the pictures.
- App ID `com.roomfortrouble.app` can still change. After the first upload to Apple it can't.
- iPhone only, upright and sideways, iOS 16 or later. No tracking, no data collected, no internet needed.

What's left before the App Store is in `../docs/room-for-trouble-store.md`.

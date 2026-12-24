# Stack Dimes: iPhone app

The iPhone package (Capacitor 9). The game itself lives in `../next` (or the repo root once it's live). Change the game there, never in `www/`.

- `npm ci && npm run sync` copies the game in and updates the Xcode project. Needs Node 24. The list of files comes from the game's own `sw.js`.
- `.github/workflows/stack-dimes-ios.yml` builds it on a GitHub Mac after every change. It builds the real app, then a copy that plays itself on a simulated iPhone and iPad. Pictures are under the run's "iphone-screens".
- `native.js` keeps a second copy of the scores and settings in the app's own storage and puts them back if iOS clears the first one. The build wipes the web saves on purpose to check that.
- `demo.js` only goes in the self-playing test copy. The build fails if it ever gets into the real app.
- `TillPlugin.swift` sells the one thing there is to buy, with Apple's StoreKit. The game's side is `buy.js`. The build buys, restores and refunds it against Apple's practice store (`ios-tests/`), pressing the game's own buttons.
- Vibration: `buzz` in the game's `hands.js`.
- To send it to TestFlight: Actions > "Stack Dimes app" > Run workflow, tick "Send to TestFlight". Same four Apple secrets as Will It Clear?. Not tried yet, because it needs the Apple account. The button only shows once this file is on `main`.
- App ID `com.stackdimes.app` can still change. After the first upload to Apple it can't.
- iPhone only, portrait only, iOS 16 or later. No tracking, no data collected, no internet needed.

## Store page
`store/` has everything for the App Store page: text (`metadata/`), pictures (`screenshots/`, 1320 x 2868, real frames from the game), notes for Apple's reviewer and the answers to its forms. The folders are laid out the way fastlane reads them, so a build can upload it all with the same Apple key.

## Left before the App Store
1. The new version has to be the live game first. The store's help and privacy links go to `about.html` at the repo root
2. Apple Developer account, $99 a year (owner)
3. The four Apple secrets in GitHub (owner enters them), then the first TestFlight build
4. Play it on a real iPhone: frame rate, heat, sound, vibration, tilt, saves after a restart
5. Paid Apps agreement, tax form and bank account (owner). Make the purchase in App Store Connect: `store/in-app-purchase.md`
6. Submit the app and the purchase together

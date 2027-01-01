# Don't Spook It: iPhone app

The iPhone package (Capacitor 9). The game itself lives in `../dont-spook-it`. Change the game there, never in `www/`.

- `npm ci && npm run sync` copies the game in and updates the Xcode project. Needs Node 24.
- `.github/workflows/dont-spook-it-ios.yml` builds it on a GitHub Mac after every change and opens it in a simulated iPhone. Screenshots are under the run's "iphone-screens".
- `native.js` keeps a second copy of the saves in the app's own storage.
- App ID `com.dontspookit.app` can still change. After the first upload to Apple it can't.
- iPhone only, portrait only, iOS 16 or later. No tracking, no data collected, no internet needed.

## Left before the App Store
1. Apple Developer account, $99 a year (owner)
2. Signing and TestFlight upload, added to the workflow as GitHub secrets (owner enters them)
3. Play on a real iPhone: heat, battery, frame rate, touch, sound, vibration, saves after a restart
4. Store page: name check, screenshots, 15 to 30 second video, description, age rating answers, support page, privacy page
5. Read `../docs/launch-check.md`: name and email for the legal pages, age signals, EU trader status

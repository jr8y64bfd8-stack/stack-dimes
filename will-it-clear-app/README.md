# Will It Clear?: iPhone and iPad app

The app package (Capacitor 9). The game itself lives in `../will-it-clear-arcade`. Change the game there, never in `www/`.

- `npm ci && npm run sync` copies the game in and updates the Xcode project. Needs Node 24.
- `.github/workflows/will-it-clear-ios.yml` builds it on a GitHub Mac after every change, opens it on a simulated iPhone and iPad and plays the opening by itself. Pictures are under the run's "app-screens". Run it by hand with "Upload to TestFlight" ticked to send a signed build to Apple (needs the four secrets below).
- `native.js` starts the game. It puts back any saves iOS cleared, keeps a second copy of them in the app's own storage, and hooks up vibration, the share sheet and the age check.
- `ios/App/App/AgeSignal.swift` asks Apple for an age range, only where the law requires it (Texas and a few other states). Under 13, or not shared there, cartoon blood stays off.
- Icon: AI art made with Higgsfield and picked by the owner on 2026-12-23 (`AppIcon-512@2x.png`). `art/make-icons.py` makes the dark and tinted versions from it.
- Launch image: the title screen's sunset without the words, made by `art/make-splash.py`.
- App ID `com.willitclear.app` can still change. After the first upload to Apple it can't.
- iPhone (portrait) and iPad (any way up), iOS 16 or later. No tracking, no data collected, no internet needed.

## Left before the App Store
1. Apple Developer account, $99 a year (owner)
2. Register the App ID `com.willitclear.app` with "Declared Age Range" ticked, then make the app in App Store Connect (owner)
3. Add four GitHub secrets for the upload: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`, `APPLE_TEAM_ID`. Steps are in `../docs/will-it-clear-store.md`
4. Play the TestFlight build on a real iPhone and iPad: sound, vibration, sharing, saves after a restart
5. Store page: everything to paste is in `../docs/will-it-clear-store.md`, pictures in `store/`

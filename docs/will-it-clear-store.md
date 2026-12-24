# Will It Clear?: App Store page

2026-12-23, Claude (Full Game purchase added 2026-12-24). Everything to paste into App Store Connect, and the owner's steps in order. A practical check, not legal advice.

The app package is `will-it-clear-app/` (read its README). GitHub's Macs build it: workflow "Will It Clear? app" in `.github/workflows/will-it-clear-ios.yml`.

## Owner steps, in order
1. **Apple Developer account**, $99 a year. Who enrolls decides the name under the app: see "Decide before enrolling" in `docs/app-store-setup.md`.
2. **API key and GitHub secrets.** Steps 2 and 4 in `docs/app-store-setup.md`. The key needs Admin access. The four secrets: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`, `APPLE_TEAM_ID`.
3. **Register the App ID.** developer.apple.com > Certificates, IDs & Profiles > Identifiers > + > App IDs > App. Description: Will It Clear. Explicit bundle ID: `com.willitclear.app`. In the Capabilities list, tick **Declared Age Range**. The bundle ID can't change after this.
4. **Make the app.** App Store Connect > Apps > + > New App: iOS, name "Will It Clear?", English (U.S.), bundle ID `com.willitclear.app`, SKU `willitclear1`. If the name is taken, Apple says so here (verify; none found in a search on 2026-12-23).
5. **Agreements, so you can sell the Full Game.** App Store Connect > Business: accept the Paid Apps agreement, then add the tax form (W-9) and a bank account. Needed for any purchase, even in a free app. Then join the Small Business Program (free, developer.apple.com/app-store/small-business-program/enroll) so Apple keeps 15% instead of 30%.
6. **Make the Full Game purchase.** App Store Connect > the app > Monetization > In-App Purchases > +:
   - Type: Non-Consumable. Reference Name: Full Game. Product ID: `com.willitclear.app.fullgame` (exactly this, it can't change)
   - Price: $0.99. Availability: all countries the app is in
   - App Store localization (English U.S.): Display Name "Full Game", Description "Road Trip, Beam Rush, Quick Call and Bridge Duel. Pay once."
   - Review information: screenshot `will-it-clear-app/store/iap-review.jpg`, notes "Tap Beam Rush on the game screen, or Menu > Full Game."
   - It sits at "Ready to Submit" until it goes in with the first version (step 10)
7. **Put the pages live.** Done 2026-12-23: the owner said "Put it live" and the branch is merged into `main`, so the support and privacy links below work.
8. **TestFlight.** GitHub > Actions > "Will It Clear? app" > Run workflow > tick "Send to TestFlight" > Run. About 25 minutes, then Apple takes 5 to 30 minutes to process it. App Store Connect > the app > TestFlight > add yourself as an internal tester, then open it in the TestFlight app on the iPhone and iPad. No review needed for this. Buying the Full Game in a TestFlight build uses Apple's sandbox, so it doesn't charge you. Try Buy, then delete the app, reinstall and use Restore.
9. **Store page.** Paste in the sections below, upload the screenshots, answer age rating and privacy.
10. **Submit.** App Store tab > version 1.0.0 > pick the build. Under In-App Purchases on the same page, add Full Game, so it's reviewed with the app. Add for Review > Submit. Usually a day or two (verify). If it comes back rejected, paste the message to the AI.

## App information
- **Name:** Will It Clear?
- **Subtitle:** Eyeball the gap, make the call
- **Category:** Games. Subcategories: Casual and Puzzle. Apple's game list has no Arcade.
- **Content rights:** No, it doesn't contain, show or access third-party content
- **Copyright:** 2026 FW Creates
- **Support URL:** https://jr8y64bfd8-stack.github.io/stack-dimes/will-it-clear-arcade/help.html
- **Privacy Policy URL:** https://jr8y64bfd8-stack.github.io/stack-dimes/will-it-clear-arcade/privacy.html
- **Marketing URL:** leave blank
- **Made for Kids:** No
- **Mac and Apple Vision Pro:** under Pricing and Availability, untick making the iPhone/iPad app available on them for 1.0. It hasn't been tried there

## Price: free, with a 99 cent Full Game
The owner picked these on 2026-12-23. The download is free (Pricing and Availability > Price > Free). Arcade and Daily Run are free to play. One non-consumable purchase, the Full Game at $0.99, opens Road Trip, Beam Rush, Quick Call and Bridge Duel for good.
- Apple keeps 15% in the Small Business Program, so about 84 cents of each sale comes to you (verify on the first payout).
- No ads, no subscription. Bolts are earned in play and never sold.
- The web version stays whole and free until the app is out. Then set `STORE_URL` in `will-it-clear-arcade/fullgame.js` to the App Store link, and the web version shows the same locks with a link to the App Store. Arcade challenge links keep working, because Arcade is free.
- **Europe:** selling the Full Game makes you a "trader" there. Apple shows a trader's address, phone and email on the EU page, so use a P.O. box and a business number, or leave the EU countries off.

## Store text
In the owner's voice. Fine to edit.

**Promotional text** (170 max, can change any time without a review):

A truck, a low bridge and your best guess. Call the gap to the half inch and see if you were right. Arcade and Daily Run are free, with new Daily Run bridges every day.

**Description:**

A truck rolls up to a low bridge. You eyeball the gap and make the call. Slide left if it's going to hit, right if it'll clear, lock it in and watch.

Get it exact and it's 100 points. Every half inch off costs you. Stay within an inch to build a streak that multiplies your score. Big misses cost a heart and you only get 3.

Free to play:
Arcade, endless bridges until your hearts run out
Daily Run, the same 10 bridges for everyone today

The Full Game, one purchase that opens the rest for good:
Road Trip, 8 routes with up to 3 stars a bridge
Beam Rush, stop a moving beam right above the roof
Quick Call, just HIT or CLEAR against the clock
Bridge Duel, two players taking turns on one device

Every run pays bolts. Spend them in the Garage on rides, paint jobs, horns, trails and neon themes. Bolts are earned, never sold.

Share an Arcade score and the link lets a friend play your exact bridges.

Synthwave pixel art, a tape deck with five songs the game plays live, and no signal needed. No ads, no account, nothing tracked.

Crashes come with cartoon blood. You can turn it off in the menu.

**Keywords** (100 max): `truck,bridge,clearance,guess,gap,estimate,inch,low,synthwave,retro,pixel,arcade,daily,crash,height`

The description leaves the price out on purpose: Apple shows it on the page in each country's money. If ads go in later, cut "No ads" and redo the privacy answers first.

## Screenshots
- iPhone 6.9" (1320 x 2868): `will-it-clear-app/store/iphone/1-title.jpg` to `6-modes.jpg`
- iPad 13" (2064 x 2752): `will-it-clear-app/store/ipad/1-title.jpg` to `6-modes.jpg`
- Apple shrinks these for smaller iPhones and iPads, so these two sets are all it needs (verify in the upload page).
- Real game screens with a caption on top, as a new player sees them: the Full Game card and the locks show, and the modes caption says four of the six are in the Full Game (Apple wants paid parts marked). Cartoon blood is off in the crash picture.
- `will-it-clear-app/store/iap-review.jpg` is the Full Game screen, for the in-app purchase's review screenshot.
- To remake them after the game changes: `python3 will-it-clear-app/store/make-store-shots.py`
- A 15 to 30 second app preview video is optional. Skipped for 1.0.

## Age rating answers
Apple works out the rating from these.

In-app controls: Parental Controls **No**. Age Assurance **Yes** (the app uses Apple's Declared Age Range where the law requires it).
Capabilities: Unrestricted Web Access **No** (links open Safari). User-Generated Content **No**. Messaging and Chat **No** (sharing uses the iPhone's share sheet). Advertising **No**.
Mature themes: Profanity or Crude Humor **Infrequent** (the Number Two semi and its flying toilet). Horror or Fear **None**. Alcohol, Tobacco or Drugs **None**.
Medical or wellness: **None** for both.
Sexuality or nudity: **None** for both.
Violence: Cartoon or Fantasy Violence **Frequent**, see below. Realistic Violence **None**. Graphic or sadistic violence **None**. Guns or Other Weapons **Infrequent** (the cartoon missile surprise).
Chance: Gambling **No**. Simulated Gambling **None**. Contests **None**. Loot Boxes **No** (bolts buy exact items, nothing random).

**Cartoon violence is Frequent, so the game is 13+.** The owner picked this on 2026-12-23. Crashes happen on a lot of rounds and cartoon blood starts on, so it's the honest answer, and Apple can't reject it as rated too low. If 9+ ever matters: make cartoon blood start off for everyone (a small game change), then answer Infrequent.

## App Privacy
**Data Not Collected.** No analytics, ads, accounts or servers. The Full Game is bought through Apple: the app only asks Apple whether it's owned, and sends nothing anywhere. Saves and settings stay on the device, with a second copy in the app's own storage. The age range answer stays in memory and is never saved or sent. `PrivacyInfo.xcprivacy` in the app says the same: no tracking, no collected data, and UserDefaults used only by the app itself (reason CA92.1).

## App Review notes
Paste into App Review Information > Notes. Sign-in required: **No**. Contact details there are only for Apple; use the business email.

No account or sign-in. The whole game is inside the app and works offline. It vibrates on iPhone when you move the slider and when each call lands, uses the share sheet for scores, and keeps a second copy of the saves in the app's own storage.

To play: tap PRESS START, drag the slider to your guess for the gap between the vehicle's roof and the striped beam, then tap LOCK IN GUESS. Menu (top right) has the other modes, the Garage and the settings.

Age range: only where Apple reports the law requires it, the app asks for the player's age range with the Declared Age Range API, using one age gate (13). If the player is under 13 or doesn't share, the cartoon blood setting is turned off and locked. The answer isn't saved or sent anywhere. Everywhere else the app doesn't ask.

Sharing a score opens the iOS share sheet with a link to the free web version of the game, so a friend without the app can play the same bridges.

One in-app purchase, Full Game (com.willitclear.app.fullgame, non-consumable). Arcade and Daily Run are free. To see it, tap Beam Rush or Bridge Duel on the game screen, or open Menu > Full Game. Restore purchase is on the same screen. A refund locks the four modes again.

No ads, no analytics, no data collected.

## Encryption
`Info.plist` sets ITSAppUsesNonExemptEncryption to NO, so App Store Connect won't ask the export compliance questions.

## Version numbers
- The App Store version is `MARKETING_VERSION` in `will-it-clear-app/ios/App/App.xcodeproj/project.pbxproj` (1.0.0 now, both Debug and Release). Raise it for each new App Store version, like 1.0.1.
- The build number is the workflow's run number, so every TestFlight upload is higher than the last without touching anything.

## Not checked yet (needs the account or a real device)
- The signed TestFlight upload has never run. The release archive is built and checked on every push, so what's left to prove is Apple's signing and the upload itself. If the first run fails, the log's last lines say why.
- Sound, vibration, the share sheet, saves after a restart and heat, on a real iPhone and iPad.
- The age range prompt itself can only show for an Apple Account in a state that requires it. On the simulated iPhone and iPad (no Apple Account, unsigned) Apple's age check never answered, even 40 seconds in. The game doesn't wait for it, so play is unaffected, and a late answer still locks cartoon blood off. Whether it answers on a real device can't be seen from Indiana, where the answer should be "not required". Worth asking the lawyer along with the rest of the age-law question.

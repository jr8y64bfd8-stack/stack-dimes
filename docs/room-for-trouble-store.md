# Room for Trouble: App Store page

2026-12-31, Claude. Everything to paste into App Store Connect, and the owner's steps in order. A practical check, not legal advice.

The app package is `room-for-trouble-app/` (read its README). GitHub's Macs build it: workflow "Room for Trouble app" in `.github/workflows/room-for-trouble-ios.yml`.

## Before sending it in
The open ones can't be done from here.

- [x] **Ten minutes on a real iPhone** in free roam. Done 2026-12-31 by the owner on an iPhone 15 Pro Max, in the browser copy: 58 to 60 fps, 2.0 ms, the phone stayed cool
- [ ] **Three people who have never seen it** play the first five stops while somebody watches and says nothing
- [ ] **A lawyer's look** at the name and the game before it's sold. Questions are at the bottom
- [x] **The price.** Free to start, $1.99 for the rest. The owner picked it on 2026-12-31 (see Price)
- [ ] **The name.** A web search on 2026-12-31 found no game called Room for Trouble in the App Store. That isn't a trademark check, and App Store Connect has the last word

## Owner steps, in order
1. **Apple Developer account**, $99 a year, covers every app. Who enrolls decides the name under the app: see "Decide before enrolling" in `docs/app-store-setup.md`.
2. **API key and GitHub secrets.** Steps 2 and 4 in `docs/app-store-setup.md`. The key needs Admin access. The four secrets: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`, `APPLE_TEAM_ID`. Same four for every game.
3. **Register the App ID.** developer.apple.com > Certificates, IDs & Profiles > Identifiers > + > App IDs > App. Description: Room for Trouble. Explicit bundle ID: `com.roomfortrouble.app`. No capabilities to tick. The bundle ID can't change after this.
4. **Make the app.** App Store Connect > Apps > + > New App: iOS, name "Room for Trouble", English (U.S.), that bundle ID, SKU `roomfortrouble1`.
5. **Put the support and privacy page live.** It's `room-for-trouble-app/about.html`. Merging the app folder into `main` does it. Needs the owner's OK. The game itself doesn't have to go on the web for that.
6. **TestFlight.** GitHub > Actions > "Room for Trouble app" > Run workflow > tick "Send to TestFlight" > Run. Apple takes 5 to 30 minutes to process it. App Store Connect > the app > TestFlight > add yourself as an internal tester, then open it in the TestFlight app on the iPhone. No review needed for this.
7. **Agreements. Needed, because there's something to buy.** App Store Connect > Business: accept the Paid Apps agreement, add the tax form (W-9) and a bank account. Then join the Small Business Program (free) so Apple keeps 15% instead of 30%.
8. **Store page.** Make the in-app purchase (see Price), paste in the sections below, upload the screenshots, answer age rating and privacy.
9. **Submit.** App Store tab > version 1.0.0 > pick the build > Add for Review > Submit. Usually a day or two (verify). If it comes back rejected, paste the message to the AI.

## App information
- **Name:** Room for Trouble
- **Subtitle** (30 max): Paint a door. Walk through it.
- **Category:** Games. Subcategories: Puzzle and Adventure
- **Content rights:** No, it doesn't contain, show or access third-party content
- **Copyright:** 2026 FW Creates
- **Support URL:** https://jr8y64bfd8-stack.github.io/stack-dimes/room-for-trouble-app/about.html#help (works after step 5)
- **Privacy Policy URL:** https://jr8y64bfd8-stack.github.io/stack-dimes/room-for-trouble-app/about.html#privacy (works after step 5)
- **Marketing URL:** leave blank
- **Made for Kids:** No
- **Mac and Apple Vision Pro:** under Pricing and Availability, untick making the iPhone app available on them for 1.0. It hasn't been tried there

## Price
The app is free. Stops 1 to 8 are free, and one purchase opens stops 9 to 25, free roam and the Daily Express for good. $1.99, about $1.69 to the owner on the Small Business Program. Free roam still waits for 15 finished stops, and the card says so before anybody pays.

**In-app purchase** (App Store Connect > the app > In-App Purchases > +):
- Type: Non-Consumable. Reference name: The Whole Line
- Product ID: `com.roomfortrouble.app.wholeline`. It has to match `WholeLinePlugin.swift`, and it can't be used again once it's made
- Price: $1.99 (United States), let Apple fill in the other countries. Family Sharing: off (it can be turned on later, never off again)
- Display name: The Whole Line
- Description (45 max): Stops 9 to 25, free roam and the Daily.
- Review screenshot: `room-for-trouble-app/store/purchase.jpg`
- Review note: Tap All stops, then stop 9. The same card shows after stop 8, on Free roam and on the Daily Express. Restore purchase is on the card.
- Submit it together with version 1.0.0: on the version page, under In-App Purchases, tick it. The first one only gets reviewed along with an app version

Moving the line or the price later: the number of free stops is `FREE` in `room-for-trouble/wholeline.js`. The price lives in App Store Connect and the game asks for it, so it's never written in the app.

- Selling in Europe makes you a "trader" there. Apple shows a trader's address, phone and email on the EU page, so use a P.O. box and a business number, or leave the EU countries off.

## Store text
In the owner's voice. Fine to edit.

**Promotional text** (170 max, can change any time without a review):

An old subway broke loose and drifted into space. Nobody told the staff. Paint two doors on any wall and find your way out of 25 stops.

**Description:**

You have two cans of spray paint. Spray a yellow door on one wall and a pink door on another, and walk in one and out the other.

Works on walls, floors and ceilings. Speed comes along with you, so if you fall into a door in the floor you come flying out of the one on the wall. Most of the game is working out how to use that.

25 stops. The first few show you how the doors work. After that you get a goat that faints, a cat that sits in any empty box, a tube man who slaps you across the room and a block that isn't really a block.

Finish 15 stops and the exit opens up. Outside there's a pile of islands floating in space with catapults, zip lines, rope swings and a train you can ride on the roof of. There are 16 lost blocks to bring home, balloons to pop and a lot to throw.

Doris from Announcements talks over all of it. He isn't much help.

Stars for being quick and not wasting paint. A daily ticket with three stops on it.

The first 8 stops are free. One purchase opens all 25, free roam and the daily ticket for good. No subscription.

No ads, no account, nothing tracked. Works with no signal. Play it upright or sideways, sideways is better.

If it makes you dizzy there are switches for that in Settings.

**Keywords** (100 max): `puzzle,physics,first person,doors,subway,goat,funny,3d,brain,space,train,ragdoll,offline,jump,fly`

Keep other games' names out of the page, the keywords and every ad. Apple rejects for that and it invites trouble.

## Screenshots
- iPhone 6.9", sideways (2868 x 1320): `room-for-trouble-app/store/1-doors.jpg` to `6-gear.jpg`
- Apple shrinks these for smaller iPhones, so this one set is all it needs (verify on the upload page).
- Real game screens with a caption on top. To remake them: `node room-for-trouble-app/store/make-shots.mjs`, then `python3 room-for-trouble-app/store/captions.py`
- A 15 to 30 second app preview video is optional and has to be footage of the game itself. This game moves, so it's worth making one for 1.1.

## Age rating answers
Apple works out the rating from these. Expect 9+ (verify).

In-app controls: Parental Controls **No**. Age Assurance **No**.
Capabilities: Unrestricted Web Access **No** (links open Safari). User-Generated Content **No**. Messaging and Chat **No**. Advertising **No**.
Mature themes: Profanity or Crude Humor **Infrequent** (giant underpants on a clothesline, a plunger, toilet paper). Horror or Fear **None**. Alcohol, Tobacco or Drugs **None**.
Medical or wellness: **None** for both.
Sexuality or nudity: **None** for both.
Violence: Cartoon or Fantasy Violence **Infrequent** (goats butt you, a tube man slaps you, characters get thrown and bounce). Realistic Violence **None**. Graphic or sadistic violence **None**. Guns or Other Weapons **None** (the tools shoot paint, a toy ray gun is one of the looks).
Chance: Gambling **No**. Simulated Gambling **None**. Contests **None**. Loot Boxes **No**.

## App Privacy
**Data Not Collected.** No analytics, ads, accounts or servers. Saves and settings stay on the phone, with a second copy in the app's own storage. `PrivacyInfo.xcprivacy` in the app says the same: no tracking, no collected data, and UserDefaults used only by the app itself (reason CA92.1).

## App Review notes
Paste into App Review Information > Notes. Sign-in required: **No**. Contact details there are only for Apple. Use the business email.

No account or sign-in. The whole game is inside the app and works offline. Stops 1 to 8 are free. One non-consumable purchase, The Whole Line, opens stops 9 to 25, free roam and the Daily Express. To see it: All stops, then stop 9. Restore purchase is on the same card. It vibrates when something hits, keeps a second copy of the saves in the app's own storage, and plays upright or sideways.

To play: tap Play. The left thumb walks and the right thumb looks around. Point at a wall and press Yellow, point at another one and press Pink, then walk into one of the two doors. The first five stops show each step. With the purchase, All stops on the title screen opens any stop. Free roam opens after 15 finished stops.

The announcer's recorded lines and the other voices are computer made. No ads, no analytics, no data collected.

## Encryption
`Info.plist` sets ITSAppUsesNonExemptEncryption to NO, so App Store Connect won't ask the export compliance questions.

## Rights
- Code, rooms, characters, icon and sounds: made for this game with AI help. How much of that can be protected is a lawyer question.
- Announcer: 16 recorded lines made with Higgsfield. Its help page says it doesn't claim ownership of what users make and doesn't limit commercial use (read 2026-12-31). The rest is the phone's own voice.
- three.js and Capacitor are MIT. The fonts are Apache 2.0 and the SIL Open Font License. All licenses are in the app.

## Version numbers
- The App Store version is `MARKETING_VERSION` in `room-for-trouble-app/ios/App/App.xcodeproj/project.pbxproj` (1.0.0 now, both Debug and Release).
- The build number is the workflow's run number, so every TestFlight upload is higher than the last.

## Checked against Apple's review rules on 2026-12-31
- Fine: newest Xcode on GitHub's Macs, scene lifecycle, privacy manifest inside the app target, no permissions asked for, no capabilities, nothing loaded from a website, help and privacy inside the app, real game screens in the pictures, one purchase that goes through Apple and can be restored, no account, no loot boxes, no other game or platform named.
- Would stop it today: the support and privacy links aren't live yet (owner step 5).
- Judgment call by the reviewer: originality (guideline 4.1). The place, people, sounds, text, tools and every room are this game's own. Don't describe it by naming another game anywhere.

## Not checked yet (needs the account or a real phone)
- The signed TestFlight upload has never run for this app.
- The app itself on a real iPhone: vibration, sound, the phone's own voice, saves after a restart, and the frame rate there. (The browser copy ran at 58 to 60 fps and stayed cool.)

## Lawyer questions
1. Is "Room for Trouble" clear to use for a game, and worth registering?
2. Texas and California age-signal laws: what must a game with no accounts and the same content for every age actually do?
3. Which entity should own and publish it?

# App Store setup, no Mac (GitHub cloud Macs)

Updated 2026-12-23 (Will It Clear? added)

GitHub's cloud Macs build, sign and upload the apps. The owner's part is web pages (any computer browser, a 2015 Mac's is fine) and his iPhone. The AI writes the code and the build setup.

## Cost
- Apple Developer: $99/yr, covers every app. The only must-pay.
- GitHub cloud Mac builds: free, no limit, on public repos (this one is public). A private repo uses the monthly free allowance, roughly 200 Mac minutes (verify), about 15 to 20 builds.

## Decide before enrolling
- **Who enrolls decides the name on the store.**
  - As yourself: your legal name shows under every app. A maker name isn't possible. No D-U-N-S number, fastest.
  - As a company: it has to be a legal entity. Needs a free D-U-N-S number (up to 5 business days, then up to 2 more before Apple sees it), a working public website and a work email on that site's domain. Apple won't enroll a DBA by itself, but a company account can show a registered DBA as its developer name. The legal name is still listed as the seller.
  - The developer name goes in the Company Name field when the very first app is added, and can't be changed later. So whichever game goes first has to use the maker name.
- **When.** Before the final testing, not after it: the account is what puts the real app on an iPhone through TestFlight. Apple gives no promised time for checking a company, so allow about a month (our estimate). A company pays the $99 after Apple approves it, not before.
- **Selling in Europe.** A paid app or Remove Ads in the EU makes you a "trader". Apple then shows an address or P.O. box, phone and email on your EU listing. Use a P.O. box and a business number, or leave EU countries off at first.

## Steps
1. **Join Apple (owner).** Apple Developer app on iPhone > Account > Enroll. Two-factor on the Apple ID, photo ID, $99. Wait for the approval email.
2. **API key (owner, on a computer).** The key file downloads only once.
   - App Store Connect > Users and Access > Integrations > App Store Connect API > Request Access
   - Team Keys > Generate API Key. Name: GitHub builds. Access: Admin (lower roles fail at signing)
   - Download the .p8 file. Copy the Key ID and Issuer ID
3. **Register each app (owner, 5 min each).**
   - developer.apple.com > Certificates, IDs & Profiles > Identifiers > + > App IDs > App. Explicit bundle ID, can't change later. Suggested: com.stackdimes.app, com.dontspookit.app and com.willitclear.app. For com.willitclear.app also tick Declared Age Range under Capabilities
   - App Store Connect > Apps > + > New App: iOS, name, English (U.S.), that bundle ID, any SKU (stackdimes1). If the name is taken, add a word
4. **Give GitHub the key (owner, per repo).** Repo > Settings > Secrets and variables > Actions > New repository secret:
   - ASC_KEY_ID
   - ASC_ISSUER_ID
   - ASC_KEY_P8 (open the .p8 in Notepad or TextEdit, paste all of it)
   - APPLE_TEAM_ID (developer.apple.com > Account > Membership details)
5. **App setup (AI).** Capacitor wrapper with the game files inside the app, real haptics, icon, privacy file, no-encryption flag. Build workflow on macOS 26 / Xcode 26, signs with the API key, uploads to TestFlight. Owner taps Actions > the game's workflow > Run workflow.
   - Will It Clear? is the first one with the upload in place: Actions > "Will It Clear? app" > Run workflow, tick "Send to TestFlight". The archive is built unsigned and Apple's cloud certificate signs it at upload, so there are no certificates to manage and no new one each run. Its full store checklist: `docs/will-it-clear-store.md`
6. **Test (owner).** TestFlight app on iPhone. App Store Connect > app > TestFlight > add yourself as an internal tester. No review needed.
7. **Store page.** AI: description, keywords, 1320x2868 screenshots from the cloud simulator, privacy policy and support page on GitHub Pages, age rating and App Privacy answers ("Data Not Collected" with no ads or analytics). Owner: paste it in, set price and countries. To charge: Business > Paid Apps agreement, W-9, bank account.
8. **Submit (owner).** Pick the build > Add for Review > Submit. Usually a day or two (verify). If rejected, paste the message to the AI.

## Notes
- Apple Watch (Don't Spook It): ship iPhone first, add the native watch app in a later update through the same pipeline.
- If cloud signing fails: Codemagic, 500 free Mac minutes a month (verify), signs from the same key.
- Order: Stack Dimes first to prove the pipeline, Don't Spook It once it's proven fun. Will It Clear? (iPhone and iPad) is packaged and ready to go first if the owner wants.
- Never put the .p8 key or any secret in the repo itself. Only in GitHub Secrets.

# Don't Spook It: five second intro clip

Live since 2026-12-23, in `dont-spook-it/index.html`. The movie is `dont-spook-it/art/intro.mp4`. It uses the launch meadow and our own Bramble and Hollow models. The Hollow passes behind Bramble and the brush with no red eyes. The game plays First Light through Web Audio alongside the muted movie. The same score continues on the menu. Play switches to the level track. The skip and Play music buttons are live HTML.

First Light uses the same piano and volume controls as the other tracks. The game respects saved mute settings. With sound enabled, Safari may need a tap on Play music before the first note. That button leaves the scene playing. A tap on the rest of the screen skips as before.

The loader requests the movie after queuing the game scripts for preload. The one-second startup limit and five-second cutoff run from the playback request. `spook-intro-seen` records the first opportunity, including blocked playback and Reduce Motion. An existing `spook-world` save also counts as a prior visit. No storage means sunrise only. Use a fresh browser profile to retest without erasing saves.

## What it has to match
- **First frame:** the meadow before sunrise. The iPhone launch image and the loader's first frame are the same picture, so the clip has to start there or it will jump.
  Launch image: `dont-spook-it-app/ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png`
- **Last frame:** sun up behind Bramble's ears, eyes lit, or a clean cut to the title.
- **Art:** `dont-spook-it/art/dawn.webp` is the rabbit and grass on a clear background. The sky and sun are CSS. Icon: `dont-spook-it/icons/icon-512.png`.
- **Frame:** square art, centered, filling the longer side of the screen (`100vmax`). A phone shows about the middle 46% of the width. Keep everything important there.

## Rules
1. **Five seconds is the most a new player ever waits for it.** The game loads behind the clip. When the clip ends and the game is ready, the title appears.
   - A tap skips it at any moment. Show a small "Tap to skip" after the first second.
   - Skipped or finished before the game is ready? Show the sunrise loader with its progress bar until it is.
   - Put the hook in the first two seconds, because many people will skip.
2. **First visit only.** Not once a day. At five seconds it gets old fast. After that, the sunrise loader alone. Coming back from Help skips both.
3. **The sunrise loader stays** as the fallback. iPhones block autoplay in Low Power Mode, and the clip can be slow or missing. If the clip hasn't started within about a second, don't show it. The game files come first, so a slow connection never waits on the clip.
4. **Muted and inline:** `muted playsinline autoplay`, no controls, no sound track. The separate music can start after a gesture if the browser blocks autoplay.
5. **Small:** H.264 MP4, 1080x1920 or smaller, 30 fps, under 2.5 MB. Put it in `dont-spook-it/art/`. The app build copies that folder by itself.
6. **Reduce Motion:** skip the clip.
7. The first seconds are busy with 3D setup, so check on a real iPhone that the clip doesn't stutter. If it does, build the woods after the clip ends.
8. Our own animals and art only. No other game's characters, names or music.
9. No red eyes or blood in the opening. The icon and store pictures have to fit a 4+ rating.
10. Keep the loader's safety net: `boot.fail`, `boot.retry`, the 12 and 25 second messages, and `boot.done()` as the only way out. If the clip breaks, the game still has to open.

## Before pushing
- Bump `?v=` in index.html, run every test in `dont-spook-it/AUDIT.md`, and add checks to `loading-test.py`: clip blocked, clip missing, clip slow, tap to skip before and after the game is ready, clip finished before the game is ready, second visit, Reduce Motion.
- Main is live. Work on a side branch until the owner has seen the change on his iPhone.

# Room for Trouble artwork

The opening poster and browser icon share the conductor drawn in `room-for-trouble/conductor.js`. The game uses Sunrise. Bubblegum and Midnight are alternate exports. The title screen keeps the current stop, star count and ticket punches visible. Tap the cab three times and watch the destination sign. With Reduce Motion on, the sign still changes while the train and flowerpot stay still.

## Export the icons

From `room-for-trouble/`, with Playwright and its Chromium browser installed, run `node tools/icons.mjs /tmp/trouble-icons`. To use an existing browser, set `CHROME` to its executable path. Keep the generated files outside the repo.

Each palette gets a vector master, square PNGs from 16 to 1024 pixels and an importable `.appiconset` folder with a size map for phones and tablets. The 1024 master has an opaque background. Leave the corner mask to the device.

## Check on the phone

The page builds the tab icon and a 180-pixel Home Screen image in memory. Run `node test/passpage.mjs` to check the two images decode, the poster fits both ways, and the ticket, whistle and Play still work.

After updating the private copy, add it to the Home Screen on a real phone. Check whether the conductor appears after closing the browser and reopening from the shortcut. Some browsers ignore an in-memory icon or reuse a cached one. If packaging the game, use the exported PNG at the size the package needs.

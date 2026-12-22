# Build path
The web game is plain static files. No bundler, no CDN. The iPhone app is in ../dont-spook-it-app and copies every top-level html, js and css file here plus vendor/ and piano/, so test files go in playtest/ or end in .mjs or .py. The copy step fails if the page loads anything from the internet.

.github/workflows/dont-spook-it-ios.yml runs the node tests, builds an unsigned app on a GitHub Mac and opens it in a simulated iPhone after every push that touches this folder or the app. Results show as notes on the run. Signing, TestFlight and upload aren't set up. They wait on the owner's Apple account. Check Apple's current SDK minimum at https://developer.apple.com/news/upcoming-requirements/ before the first upload.

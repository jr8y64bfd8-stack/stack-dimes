// Copies the game from ../room-for-trouble into www/ and gets it ready for the iPhone app. Change the game there, never in www/.
// Only what the player needs goes in: no tests, no notes.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), game = process.env.GAME_DIR || join(here, '../room-for-trouble'), www = join(here, 'www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
for (const f of readdirSync(game)) if (/\.(html|js|css)$/.test(f)) cpSync(join(game, f), join(www, f));
for (const d of ['vendor', 'fonts', 'announcements']) cpSync(join(game, d), join(www, d), { recursive: true });
cpSync(join(here, 'native.js'), join(www, 'native.js')); cpSync(join(here, 'about.html'), join(www, 'about.html')); cpSync(join(here, 'licenses.txt'), join(www, 'licenses.txt'));

let html = readFileSync(join(www, 'index.html'), 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw Error('Expected this once in index.html: ' + a); html = html.replace(a, () => b); };
swap('<head>', '<head>\n<script src="native.js"></script>');
swap('content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"', 'content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"');
html = html.replace(/<meta name="claude:[^>]*>\n?/g, '');
// three.js comes along in the app instead of from a website
swap('https://cdn.jsdelivr.net/npm/three@0.184.0/build/three.module.min.js', './vendor/three.module.min.js');
// The speed line is for testing. In the app there's a link to Help and privacy there instead
swap('</style>', '#fps{display:none!important}\n#about{display:block;margin:12px auto 0;color:inherit;font:600 14px/1.3 system-ui,sans-serif;opacity:.8;text-decoration:underline;text-underline-offset:3px;padding:8px;min-height:44px;background:none}\n</style>');
swap('<button class="big alt back" id="setBack">Back</button>', '<button id="about" onclick="location.href=\'about.html\'">Help, privacy and credits</button>\n    <button class="big alt back" id="setBack">Back</button>');
// The game reads its saves as it loads, so it waits until the app has put back anything the phone cleared
const tag = html.match(/<script type="module" src="(\.\/game\.js[^"]*)"[^>]*><\/script>/); if (!tag) throw Error("Can't find where index.html starts the game");
swap(tag[0], `<script type="module">await window.TroubleApp.restored; try { await import('${tag[1]}'); } catch (e) { console.error('The game did not start: ' + (e?.stack || e)); play.textContent = "Didn't load"; err.hidden = false; err.textContent = 'Close the app and open it again. If that does not help, restart your iPhone.'; }</script>`);
if (process.env.DEMO) swap('</body>', `<script type="module">${readFileSync(join(here, 'demo.js'), 'utf8')}</script>\n</body>`);
writeFileSync(join(www, 'index.html'), html);

// Everything has to be inside the app. Stop the build if a page points at a website or at something that isn't there
for (const f of ['index.html', 'about.html']) for (const m of readFileSync(join(www, f), 'utf8').matchAll(/<(?:script|link|img)[^>]+(?:src|href)="([^"?#]+)/g)) { if (/^\w+:/.test(m[1])) throw Error('Loads from the internet: ' + m[1]); if (!existsSync(join(www, m[1]))) throw Error('Missing: ' + m[1]); }
for (const f of readdirSync(www).filter(f => f.endsWith('.js'))) for (const m of readFileSync(join(www, f), 'utf8').matchAll(/(?:from|import\()\s*['"](\.\/[^'"]+)['"]/g)) if (!existsSync(join(www, m[1]))) throw Error(`${f} needs ${m[1]}, which isn't in the app`);
if (/https?:\/\//.test(html.replace(/xmlns="[^"]+"/g, ''))) throw Error('index.html still has a web address in it');
console.log('www ready: ' + readdirSync(www).length + ' files');

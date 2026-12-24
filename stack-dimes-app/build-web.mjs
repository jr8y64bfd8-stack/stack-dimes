// Copies the game into www/ and gets it ready for the iPhone app. The game itself lives in ../next (or the repo root once it's live). Never edit www/.
// What to copy comes from the game's own offline list in sw.js, so there's only one list to keep right.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), www = join(here, 'www'), game = process.env.GAME_DIR || [join(here, '../next'), join(here, '..')].find(d => existsSync(join(d, 'about.html')));
const files = [...readFileSync(join(game, 'sw.js'), 'utf8').match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1].split('?')[0]).map(f => f === './' ? 'index.html' : f);
rmSync(www, { recursive: true, force: true }); mkdirSync(www);
for (const f of [...files, 'three.LICENSE.txt', 'fonts/LICENSE.txt']) if (f !== 'icon.png') { mkdirSync(dirname(join(www, f)), { recursive: true }); cpSync(join(game, f), join(www, f)); }
cpSync(join(here, 'native.js'), join(www, 'native.js'));

// The browser tab icon and the "don't list this page" tag are for the web version
for (const f of ['index.html', 'about.html']) writeFileSync(join(www, f), readFileSync(join(www, f), 'utf8').replace(/<link rel="(?:icon|apple-touch-icon)"[^>]*>\n?/g, '').replace(/<meta name="robots"[^>]*>\n?/, ''));
let html = readFileSync(join(www, 'index.html'), 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw Error('Expected this once in index.html: ' + a); html = html.replace(a, () => b); };
const [tag, src] = html.match(/<script type="module" src="(play\.js\?v=\d+)"><\/script>/) || []; if (!tag) throw Error('Can’t find where index.html starts the game');
swap('<head>', '<head>\n<script src="native.js"></script>');
// The game reads its saves as it loads, so it waits until the app has put back anything the phone cleared
swap(tag, `<script type="module">await window.dimesRestore; await import('./${src}');</script>`);
if (process.env.DEMO) swap('</body>', `<script type="module">${readFileSync(join(here, 'demo.js'), 'utf8')}</script>\n</body>`);
writeFileSync(join(www, 'index.html'), html);

// Everything has to be inside the app. Stop the build if a page points anywhere else or at something that isn't there
for (const m of html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="([^"?]+)/g)) { if (/^\w+:/.test(m[1])) throw Error('Loads from the internet: ' + m[1]); if (!existsSync(join(www, m[1]))) throw Error('Missing: ' + m[1]); }
console.log(`www ready: ${files.length} files from ${game}`);

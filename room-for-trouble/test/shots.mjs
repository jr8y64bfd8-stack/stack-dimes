// opens the game in a pretend phone for the page tests. Needs Playwright: npm i --no-save playwright && npx playwright install chromium
// env: SITE another copy of the game, PORT, BROWSER chromium | webkit | firefox, CHROME path to a browser you already have
import { createRequire } from 'node:module';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = process.env.SITE || path.join(here, '..'), port = +(process.env.PORT || 8123), mime = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };
process.chdir(path.join(here, '..')); fs.mkdirSync('shots', { recursive: true }); // pictures land in room-for-trouble/shots, which git ignores
let pw; for (const from of [here, process.cwd(), '/opt/npm-tools/node_modules', path.join(process.execPath, '../../lib/node_modules')]) for (const name of ['playwright', 'playwright-core']) if (!pw) try { pw = createRequire(from + '/')(name); } catch {}
if (!pw) { console.log('Playwright is missing. Run: npm i --no-save playwright && npx playwright install chromium'); process.exit(1); }
const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(port);
const kind = process.env.BROWSER || 'chromium', own = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(f => fs.existsSync(f));
async function start() { // Playwright's own browser first, then one that's already on the machine
  const o = kind === 'chromium' ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] } : {}; if (process.env.CHROME) o.executablePath = own;
  try { return await pw[kind].launch(o); } catch (e) { if (kind !== 'chromium' || !own) throw e; return pw.chromium.launch({ ...o, executablePath: own }); }
}
// live: the page runs its own clock. seed: same luck every time. reduce: the phone has Reduce Motion on.
// init: a script that runs before the game. stuck: don't wait for the game to start, it won't.
// store: what's in the phone's storage before the game opens. again: open another tab on the same phone (hand it a page's context)
export async function open(w, h, { dpr = 1, live = false, seed = 0, reduce = false, store = null, again = null, init = '', stuck = false } = {}) {
  const b = again ? again.browser() : await start(), c = again || await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, reducedMotion: reduce ? 'reduce' : 'no-preference', ...(kind === 'firefox' ? {} : { isMobile: true }) });
  const p = await c.newPage(), errs = []; if (+process.env.WAIT > 0) p.setDefaultTimeout(+process.env.WAIT); p.setDefaultNavigationTimeout(+(process.env.WAIT || 120000)); /* drawing in software is slow */ p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && errs.push(m.text())); p.on('pageerror', e => errs.push('' + e));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.184.0/**', r => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(here, '../vendor', path.basename(r.request().url()))) })); // no internet needed
  if (init) await p.addInitScript(init);
  if (!live) await p.addInitScript(() => { window.__roomTest = {}; }); // hands the clock to the test
  if (seed) await p.addInitScript(q => { Math.random = () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }, seed); // same luck every time
  if (store) await p.addInitScript(o => { if (!sessionStorage.stocked) { sessionStorage.stocked = 1; for (const k in o) localStorage.setItem(k, o[k]); } }, store);
  await p.goto(`http://localhost:${port}/`); if (stuck) return { b, p, errs }; try { await p.waitForFunction(() => !document.getElementById('play').disabled, null, { timeout: +(process.env.WAIT || 90000) }); } catch (e) { console.log('PAGE DID NOT START', errs.slice(0, 5)); await b.close(); srv.close(); process.exit(1); }
  return { b, p, errs };
}
export const done = () => srv.close();
// some stops drop you in. This waits until you're standing
export const land = p => p.evaluate(() => { const t = __roomTest; for (let i = 0; i < 500 && !(t.s.p.ground && t.s.time > .3); i++) t.tick(1 / 60); for (let i = 0; i < 40; i++) t.tick(1 / 60); t.draw(); });

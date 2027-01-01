// Draws the app icon and the launch picture from icon.js. Needs Playwright: node make-icons.mjs
import http from 'node:http'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, extname, join } from 'node:path';
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..'), to = join(here, '../ios/App/App/Assets.xcassets'), TYPE = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, r) => { const f = join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); }).listen(8477);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const draw = async wall => { const p = await b.newPage({ viewport: { width: 1024, height: 1024 } }); p.on('pageerror', e => console.log(e.message)); await p.goto(`http://localhost:8477/room-for-trouble-app/art/icon.html?s=2048&wall=${wall}`); await p.waitForFunction(() => document.title === 'ready', null, { timeout: 120000 }); const d = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png')); await p.close(); return d; };
const full = await draw(1), bare = await draw(0), page = await b.newPage();
// how: css for the picture. box: how much of the square it fills. paper: what's behind it ('' is see-through)
const save = async (name, src, size, { how = '', box = 1, paper = '' } = {}) => { await page.setViewportSize({ width: size, height: size }); await page.setContent(`<style>html,body{margin:0;background:${paper || 'transparent'}}img{position:absolute;inset:0;margin:auto;width:${box * 100}vw;height:${box * 100}vh;${how}}</style><img src="${src}">`); await page.waitForFunction(() => document.images[0].complete); await page.screenshot({ path: join(to, name), omitBackground: !paper }); };
await save('AppIcon.appiconset/AppIcon-512@2x.png', full, 1024, { paper: '#2b1a80' });
await save('AppIcon.appiconset/AppIcon-dark.png', bare, 1024);
await save('AppIcon.appiconset/AppIcon-tinted.png', bare, 1024, { how: 'filter:grayscale(1) brightness(1.1)', paper: '#000' });
// The launch picture is filled to the screen both ways up, so only the middle is safe. The color is the title screen's
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) await save('Splash.imageset/' + f, bare, 2732, { box: .25, paper: '#0a4a50' });
await b.close(); srv.close();

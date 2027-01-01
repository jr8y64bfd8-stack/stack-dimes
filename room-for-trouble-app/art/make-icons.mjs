// Draws the app icon and the launch picture from icon.html. Needs Playwright: node make-icons.mjs
import { fileURLToPath, pathToFileURL } from 'node:url'; import { dirname, join } from 'node:path';
const { chromium } = await import('playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const here = dirname(fileURLToPath(import.meta.url)), to = join(here, '../ios/App/App/Assets.xcassets'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
await p.goto(pathToFileURL(join(here, 'icon.html')).href); const shot = (f, o = {}) => p.screenshot({ path: join(to, f), ...o });
await shot('AppIcon.appiconset/AppIcon-512@2x.png');
await p.addStyleTag({ content: 'html,body{background:transparent!important}.bg{display:none}' }); await shot('AppIcon.appiconset/AppIcon-dark.png', { omitBackground: true });
await p.addStyleTag({ content: 'html,body{background:#000!important}svg{filter:grayscale(1) brightness(1.08)}' }); await shot('AppIcon.appiconset/AppIcon-tinted.png');
// The launch picture is filled to the screen both ways up, so only the middle is safe. The colors are the title screen's
const q = await b.newPage({ viewport: { width: 2732, height: 2732 } }); await q.goto(pathToFileURL(join(here, 'icon.html')).href);
await q.addStyleTag({ content: 'body{height:2732px;display:grid;place-items:center;background:linear-gradient(135deg,#0d1b3d,#16113a 55%,#2b1244)}.bg{display:none}svg{width:620px;height:620px}' });
for (const f of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) await q.screenshot({ path: join(to, 'Splash.imageset', f) });
await b.close();

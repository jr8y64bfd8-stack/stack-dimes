// Keeps a copy of the game on the phone so it opens with no signal.
// Change a file? Bump V here and every ?v= to the same number, or phones keep the old one. tests/next.mjs checks that they match and that nothing is missing.
const V = 6, KIND = 'stack-dimes-next-', NAME = KIND + V;
const FILES = [
  './', 'about.html?v=6', 'style.css?v=6', 'bead.js?v=6', 'braid.js?v=6', 'coach.js?v=6', 'cups.js?v=6', 'deposits.js?v=6', 'droplets.js?v=6',
  'fast.js?v=6', 'fastb.js?v=6', 'hands.js?v=6', 'holes.js?v=6', 'joints.js?v=6', 'look.js?v=6', 'machine.js?v=6', 'motion.js?v=6', 'paper.js?v=6',
  'path.js?v=6', 'play.js?v=6', 'posit.js?v=6', 'rock.js?v=6', 'scene3d.js?v=6', 'shop.js?v=6', 'sim.js?v=6', 'sound.js?v=6', 'state.js?v=6',
  'three.js?v=6', 'trials.js?v=6', 'tube.js?v=6', 'fonts/barlow-500.woff2', 'fonts/barlow-600.woff2', 'fonts/barlow-700.woff2', 'fonts/hand.woff2',
  'fonts/led.woff2', 'bench.jpg', 'crew.jpg', 'hall.jpg', 'icon.png', 'shop.jpg', 'walk.webp', 'parts/butt.jpg', 'parts/corner.jpg', 'parts/edge.jpg',
  'parts/lap.jpg', 'parts/tee.jpg', 'parts/tube.jpg', 'parts/vee.jpg'
];
const MINE = new Set(FILES.map(f => new URL(f, self.registration.scope).href)), HOME = new URL('./', self.registration.scope);

// All of it or none of it, so a half finished download never replaces a good copy
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith(KIND) && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const kept = u => caches.open(NAME).then(c => c.match(u));
// The page itself comes off the internet first, so a new version shows up right away. No answer in 3 seconds and it uses the copy
async function page() {
  const net = fetch(HOME.href, { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r; });
  try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 3000))]); } catch { return await kept(HOME.href) || net; }
}
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url); u.hash = '';
  if (e.request.mode === 'navigate') { if (u.origin === HOME.origin && (u.pathname === HOME.pathname || u.pathname === HOME.pathname + 'index.html')) e.respondWith(page()); return; }
  if (MINE.has(u.href)) e.respondWith(kept(u.href).then(r => r || fetch(e.request)));      // anything else on the site is none of its business
});

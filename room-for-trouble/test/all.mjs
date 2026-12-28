// Runs the tests one after another and says how each one went.
//   node test/all.mjs           the rules, no browser needed (about 4 minutes. QUICK=1 for about 1)
//   node test/all.mjs page      the game in a browser: buttons, thumbs, menus, pictures, sound
//   node test/all.mjs breaks    does anything notice when a rule breaks?
//   node test/all.mjs everything
import { spawn, spawnSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs';
const home = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), what = process.argv[2] || 'rules';
const RULES = ['speech.test', 'sputter.test', 'freight.test', 'reactions.test', 'walls.test', 'station.test', 'land.test', 'goofs.test', 'spots.test', 'hands.test', 'guide.test', 'coach.test', 'fly.test', 'saves.test', 'stars.test', 'under.test', 'blocks.test', 'perf.test', 'float.test', 'rig.test', 'world.test', 'places.test', 'locals.test', 'roam.test', 'rooms.test'], PAGE = ['plungerpage', 'voicepage', 'yardpage', 'live', 'look', 'menuflow', 'gearflow', 'pause', 'recover', 'again', 'outlive', 'tune', 'seam', 'small', 'hang', 'perfpage', 'thumbs', 'crew', 'stuck', 'speedpage'];
const list = { rules: RULES, page: PAGE, breaks: ['breaks'], everything: [...RULES, ...PAGE, 'breaks'] }[what]; if (!list) { console.log('rules, page, breaks or everything?'); process.exit(1); }
const jobs = list.map(n => [n, process.execPath, [path.join('test', n + '.mjs')]]); if (what === 'page' || what === 'everything') { if (spawnSync('which', ['xvfb-run']).status === 0) jobs.push(['safari', 'xvfb-run', ['-a', 'python3', 'test/safari.py']]); else console.log('no xvfb-run here, so not the Safari one'); }
const run = ([n, cmd, args]) => new Promise(done => { const t0 = Date.now(), p = spawn(cmd, args, { cwd: home }); let out = ''; for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d; }); p.on('error', e => { out += '\n' + e; }); p.on('close', code => done({ n, out, bad: code !== 0, s: Math.round((Date.now() - t0) / 1000) })); });
let bad = 0; for (const j of jobs) { const r = await run(j), last = r.out.trim().split('\n').filter(l => !/^\[agent|^ *$/.test(l)); bad += r.bad; console.log(r.bad ? 'FAIL' : 'ok  ', r.n.padEnd(12), String(r.s).padStart(4) + ' s  ', r.bad ? '' : (last.at(-1) || '').slice(0, 90)); if (r.bad) console.log(last.filter(l => /FAIL|rror/.test(l)).slice(0, 6).map(l => '       ' + l.slice(0, 200)).join('\n')); }
console.log(bad ? `${bad} of ${jobs.length} failed` : `all ${jobs.length} fine`); process.exitCode = bad ? 1 : 0;

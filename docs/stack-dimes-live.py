#!/usr/bin/env python3
"""Puts Stack Dimes test 10 (next/) live at the repo root. Only after the owner says so.
python3 docs/stack-dimes-live.py . <next version number>
Touches Stack Dimes files only, and doesn't commit or push. Then: run the tests, fix the file list in HANDOFF.md, add a log line, delete this file."""
import os, re, shutil, sys, pathlib
repo, ver = pathlib.Path(sys.argv[1]), int(sys.argv[2]); nx = repo / 'next'
assert (nx / 'path.js').exists(), 'next/ is not there, so this was already done'
old = re.search(r'const V = (\d+)', (nx / 'sw.js').read_text()).group(1); assert ver > int(old)
def sub(p, *prs):
    s = p.read_text()
    for a, b in prs: assert s.count(a) == 1, (str(p), s.count(a), a[:90]); s = s.replace(a, b)
    p.write_text(s)
for f in nx.rglob('*'):
    if f.is_file(): t = repo / f.relative_to(nx); t.parent.mkdir(exist_ok=True); shutil.copy2(f, t)
for f in ('logbook.js', 'start.jpg'): (repo / f).unlink()
mine = [repo / f.relative_to(nx) for f in nx.rglob('*') if f.suffix in ('.js', '.html', '.css') and f.name != 'three.js']
for f in mine: f.write_text(f.read_text().replace(f'?v={old}', f'?v={ver}'))
sub(repo / 'sw.js', (f"const V = {old}, KIND = 'stack-dimes-next-'", f"const V = {ver}, KIND = 'stack-dimes-'"))
for f in ('index.html', 'about.html'):
    p = repo / f; s = re.sub(r'<meta name="robots"[^>]*>\n?', '', p.read_text()); p.write_text(s)
shutil.rmtree(nx); nx.mkdir()
# Phones that saved the test link kept a copy of it. This lets go of that copy and sends them to the real one
(nx / 'index.html').write_text('''<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Stack Dimes</title>
<p style="font:16px/1.5 system-ui;margin:2em"><a href="../">Stack Dimes moved here</a></p>
<script type="module">
try { for (const r of await navigator.serviceWorker.getRegistrations()) if (new URL(r.scope).pathname.endsWith('/next/')) await r.unregister(); } catch { }
try { for (const k of await caches.keys()) if (k.startsWith('stack-dimes-next-')) await caches.delete(k); } catch { }
location.replace('../' + location.hash);
</script>
''')
print(f'live at the root as version {ver}')

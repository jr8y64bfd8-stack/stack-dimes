// Room for Trouble: cuts every wall, floor and bar into tiles, ready to draw. No drawing in here.
// Where two boxes share the same surface (a bar whose top is level with the floor), only the bigger one draws it.
// Two surfaces in exactly the same place flicker against each other, because the phone can't tell which one is in front.
const E = 1e-4;
// lines from the middle outward, both ways. step(distance): how far to the next one
const ruler = (step, lo, hi) => { const v = [0]; for (const [end, s] of [[hi, 1], [-lo, -1]]) for (let d = 0; d < end;) v.push(s * (d += step(d + E))); return v; };

// boxes: everything solid. open(point): is this spot in the room and not inside something?
// cell: tile size. One number, or one for each direction (x, y, z), or a function that says how big they get that far from the middle:
// down a long tunnel nobody can count tiles. Every box uses the same lines, so two walls that touch always match up.
// marks: areas that get their own color (hot floor, launch wall, the lit hall), so tiles stop at their edges
export function cutTiles(boxes, open, cell, marks = []) {
  const out = [], lines = [0, 1, 2].map(q => typeof cell[q] === 'function' && ruler(cell[q], Math.min(...boxes.map(b => b.min[q])), Math.max(...boxes.map(b => b.max[q]))));
  boxes.forEach((b, k) => {
    for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) {
      const i = (ax + 1) % 3, j = (ax + 2) % 3, at = sg > 0 ? b.max[ax] : b.min[ax], size = (b.max[i] - b.min[i]) * (b.max[j] - b.min[j]);
      const meets = o => o.min[ax] < at + .03 && o.max[ax] > at - .03 && o.min[i] < b.max[i] - E && o.max[i] > b.min[i] + E && o.min[j] < b.max[j] - E && o.max[j] > b.min[j] + E;
      const near = boxes.filter((o, m) => m !== k && meets(o)), edges = [...near, ...marks.filter(meets)];
      // the same surface, drawn by a bigger box (or an earlier one the same size)
      const twins = boxes.filter((o, m) => { if (m === k || !near.includes(o) || Math.abs((sg > 0 ? o.max[ax] : o.min[ax]) - at) > .002) return false; const z = (o.max[i] - o.min[i]) * (o.max[j] - o.min[j]); return z > size + E || (Math.abs(z - size) <= E && m < k); });
      const cuts = q => {
        const lo = b.min[q], hi = b.max[q], v = [lo, hi], w = cell[q] || cell; if (lines[q]) { for (const x of lines[q]) if (x > lo + E && x < hi - E) v.push(x); } else for (let x = Math.ceil((lo + E) / w) * w; x < hi - E; x += w) v.push(x);
        for (const o of edges) for (const x of [o.min[q], o.max[q]]) if (x > lo + E && x < hi - E) v.push(x);
        return v.sort((x, y) => x - y).filter((x, n, a) => !n || x - a[n - 1] > .002);
      };
      const I = cuts(i), J = cuts(j), n = [0, 0, 0]; n[ax] = sg;
      for (let a = 0; a + 1 < I.length; a++) for (let c = 0; c + 1 < J.length; c++) {
        const spot = (x, y) => { const v = [0, 0, 0]; v[ax] = at; v[i] = x; v[j] = y; return v; }, x = (I[a] + I[a + 1]) / 2, y = (J[c] + J[c + 1]) / 2, mid = spot(x, y), probe = mid.map((v, q) => v + n[q] * .02);
        if (!open(probe) || twins.some(o => o.min[i] < x && o.max[i] > x && o.min[j] < y && o.max[j] > y)) continue;
        out.push({ b, ax, sg, n, i, j, mid, probe, at: [spot(I[a], J[c]), spot(I[a + 1], J[c]), spot(I[a + 1], J[c + 1]), spot(I[a], J[c + 1])], x0: I[a], x1: I[a + 1], y0: J[c], y1: J[c + 1] });
      }
    }
  });
  return out;
}

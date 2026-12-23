// Stackday's daily rotation and perfect-drop combo, adapted to measured filler
// contacts. Never award points for a button press that missed the puddle.
export function daily(date, joints) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  return { day, key: joints[day % joints.length] };
}

export class Rhythm {
  last = null;
  chain = 0;
  longest = 0;
  moving = 0;
  steady = 0;
  sample(m) {
    if (!m.on || Math.abs(m.v) < .01) return;
    this.moving++;
    if (m.gap >= .08 && m.gap <= .12) this.steady++;
  }
  get hold() { return this.moving ? Math.floor(100*this.steady/this.moving) : 0; }
  mark(x) {
    if (this.last !== null) {
      const gap = x - this.last;
      this.chain = gap >= .060 && gap <= .110 ? this.chain + 1 : 0;
      this.longest = Math.max(this.longest, this.chain);
    }
    this.last = x;
  }
  breakRun() { this.last = null; this.chain = 0; }
  // The rod needs about 55 ms to travel from rest to the leading edge.
  distance(m) {
    return this.last == null ? 0 : m.front - .022 - this.last + .055 * m.v;
  }
  medal(r) {
    if (r.hole || !(r.part >= .94) || !(r.total >= 65) || this.longest < 3) return 0;
    if (r.total >= 90 && this.longest >= 10 && this.hold >= 85 && !r.dips) return 3;
    return r.total >= 80 && this.longest >= 6 ? 2 : 1;
  }
}

export const medals = ['No medal', 'Bronze', 'Silver', 'Gold'];
export function record(book, key, result, rhythm, today) {
  const rank = rhythm.medal(result);
  if (!rank) return rank;
  const old = book[key] || {};
  book[key] = { rank: Math.max(old.rank || 0, rank),
    score: Math.max(old.score || 0, result.total), chain: Math.max(old.chain || 0, rhythm.longest) };
  if (key === today.key && (book.day == null || book.day < today.day)) {
    book.streak = book.day === today.day - 1 ? book.streak + 1 : 1;
    book.day = today.day;
  }
  return rank;
}

// Passenger 002 travels on the receipts. No history or scoring is stored here.
export const journey = [
  'One fare paid. Two tickets came out.',
  'The spare ticket has grown feet.',
  'It outran the train.',
  'It has checked a suitcase. Size zero.',
  'It bounced into first class.',
  'The goat ate its return half.',
  'The cat hired what was left.',
  'First shift. One very firm handshake.',
  'It punched the inspector’s ticket.',
  'It punched the inspector’s lunch.',
  'It now has a desk. Still warm.',
  'Its desk has passed us six times.',
  'It has filed for mileage.',
  'Expenses approved. By itself.',
  'It bought the airline.',
  'It has ordered two thousand shoes.',
  'All left feet. Delivered personally.',
  'It bought the bank for exact change.',
  'It has lifted the fare limit.',
  'It declared an entire railway.',
  'It has found the deed to this line.',
  'Security waved it through.',
  'It has knocked the price out of the park.',
  'The board has been replaced by paper.',
  'Ticket 002 owns the line. You’re its first ticket.'
];

export function passenger(hat = false) {
  return `<svg class="fare" viewBox="0 0 100 104" aria-hidden="true" fill="#172727" stroke="#172727" stroke-width="4" stroke-linejoin="round">
    <path d="M35 78v16H19q-3-9 16-8m29-8v16h17q3-9-17-8"/>
    <path fill="#ffe6a6" d="M12 22h76v25a8 8 0 0 0 0 16v19H12V63a8 8 0 0 0 0-16z"/>
    <path stroke="#be4226" stroke-dasharray="5 3" stroke-width="2" d="M15 61H85"/>
    <g class="eyes"><ellipse cx="36" cy="44" rx="2" ry="5"/><ellipse cx="64" cy="44" rx="2" ry="5"/></g>
    <text x="50" y="77" font-size="16" font-weight="900" font-family="monospace" text-anchor="middle" stroke="none">002</text>
    ${hat ? '<path fill="#226554" d="M17 20L9 11Q50-6 91 11L83 21Z"/><path d="M17 21h66q-30 13-66 0"/><circle fill="#ffd339" stroke-width="2" cx="50" cy="15" r="6"/>' : ''}
  </svg>`;
}

export function receipt(el, room) {
  el.innerHTML = passenger(room >= 6) + '<span></span>';
  el.lastChild.textContent = journey[room];
}

// One short cutaway at a time, off the sight line. Count actions per visit.
// Never consume simulation RNG, move a body or put a timer on the game clock.
export function inspector(el) {
  let visit, counts, hide;
  function clear() {
    clearTimeout(hide);
    el.replaceChildren();
    el.hidden = true;
  }
  function start(s) {
    clear();
    visit = s;
    counts = new Map();
  }
  function react(s, e, calm) {
    if (s !== visit) start(s);
    let scene;
    const count = () => {
      const n = (counts.get(e.k) || 0) + 1;
      counts.set(e.k, n);
      return n;
    };
    switch (e.k) {
      case 'pop':
        if (s.out) {
          const n = count();
          if (n <= 3) scene = [n === 3 ? 'escape' : 'float', passenger(n > 1) +
            prop(`<path d="M77 68Q102 56 90 14" fill="none"/><ellipse cx="88" cy="5" rx="${12*n}" ry="${14*n}" fill="#ff598b"/><path d="M79 1L84-6" stroke="white"/>`)];
        }
        break;
      case 'wrap':
        if (s.out && count() <= 3) scene = ['chute', passenger(true) +
          prop('<path fill="none" d="M25 52L-2 17L48 52L100 17L77 52"/><path fill="#ff8152" d="M-4 19Q-4-23 49-23Q100-23 102 19Q77 6 50 19Q24 6-4 19Z"/><path d="M29 10Q28-9 48-21Q68-9 68 10L50 19Z"/>')];
        break;
      case 'ouch':
        scene = ['toast', passenger().replace('#ffe6a6', '#e69549') +
          prop('<path d="M2 98V70Q2 64 9 64H90Q97 64 97 70V98Z" fill="#7cc4bc"/><path d="M8 99H92M12 71H86M98 77H107V66"/><circle cx="82" cy="84" r="6" fill="#e94c29"/>')];
        break;
      case 'slapped':
        if (!s.out && !e.who) scene = [count() % 2 ? 'slap' : 'slap left', passenger(true) +
          prop('<path fill="#ed623d" d="M22 70L4 42Q1 30 13 34L23 45V12Q30 3 37 12V35V3Q44-6 51 3V35V8Q58-1 65 9V39V20Q73 12 79 23V55Q76 77 62 81L62 91H30V81Z"/><path fill="none" stroke="#fff1be" d="M33 50Q50 61 66 47"/>')];
        break;
      case 'faint':
        if (!s.out && count() === 1) scene = ['goat', passenger() +
          prop('<path d="M15 24Q0 18 8-9Q11 7 34 20ZM85 24Q100 18 92-9Q89 7 66 20Z"/><path fill="#fff" d="M36 55L50 74L64 55Z"/>')];
        break;
      case 'boing':
        if (!s.out && e.who === 'you' && count() <= 2) {
          scene = ['gum', passenger().replace('<path', '<path class="boots"') +
            prop('<path fill="#ff70a1" d="M9 69Q-7 60 16 52Q27 36 57 62Q92 43 96 68Q92 86 13 78Z"/>')];
          el.style.setProperty('--hop', -Math.min(100, e.v * 5) + '%');
        }
        break;
      case 'baggage':
        scene = ['baggage', passenger(true) + prop(
          '<path d="M39 52V40H61V52" fill="none" stroke-width="6"/>' +
          '<rect x="6" y="49" width="88" height="36" rx="6" fill="#c65c32"/>' +
          '<path d="M23 50V84M76 50V84" stroke="#ffcf58" stroke-width="7"/>' +
          '<path d="M34 59h31v16H34z" fill="#fff3ce"/>' +
          '<text x="50" y="71" font-size="12" font-weight="900" text-anchor="middle" fill="#172727" stroke="none">002</text>')];
        break;
      case 'jump': {
        if (s.out) break;
        const n = count();
        if (n <= 3) scene = ['punch', punched(n)];
      }
        break;
      case 'splat':
        if (e.v > 11 && !s.out) scene = ['press', passenger(true)];
        break;
    }
    if (!scene) return;
    clear();
    const [name, drawing] = scene;
    el.className = name + (calm ? ' still' : '');
    el.innerHTML = drawing;
    el.hidden = false;
    hide = setTimeout(clear, 1450);
  }
  return { start, react };
}

function punched(n) {
  // Mask the paper itself so the station is visible through the missing bite.
  const bites = [24, 76, 50].slice(0, n).map((x, j) =>
    `<circle cx="${x}" cy="${j === 2 ? 50 : 29}" r="${j === 2 ? 32 : 6}" fill="black"/>`).join('');
  return passenger().replace('<path', `<mask id="holes"><rect width="100" height="104" fill="white"/>${bites}</mask><g mask="url(#holes)"><path`).replace('</svg>', '</g></svg>');
}

function prop(shapes) {
  return `<svg viewBox="0 0 100 104" fill="#ffe6a6" stroke="#172727" stroke-width="4" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;
}

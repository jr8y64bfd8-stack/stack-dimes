// The same driver is on the cab, the tab and the Home Screen. No artwork fetch.
const stationArt = (() => {
  const ink = '#0b1428';
  const shades = `<defs>
    <linearGradient id="mint" x2=".29" y2="1"><stop stop-color="#dcffbe"/><stop offset=".34" stop-color="#64f9c8"/><stop offset="1" stop-color="#19c4b5"/></linearGradient>
    <linearGradient id="hat" x2=".28" y2="1"><stop stop-color="#ff984f"/><stop offset=".27" stop-color="#ff574e"/><stop offset=".78" stop-color="#f22752"/><stop offset="1" stop-color="#961447"/></linearGradient>
    <linearGradient id="visor" x2="0" y2="1"><stop stop-color="#476590"/><stop offset="1" stop-color="#182441"/></linearGradient>
    <linearGradient id="gold" x2=".25" y2="1"><stop stop-color="#fffac4"/><stop offset=".5" stop-color="#ffda3e"/><stop offset="1" stop-color="#ff8721"/></linearGradient>
    <path id="glint" d="M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13" fill="#fffde7" stroke="none"/>
  </defs>`;
  // The face occupies roughly (-90,-80) to (90,125).
  const driver = `<g stroke="${ink}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#057080" d="M-89 2Q-96 -30 -59 -32L40 -36Q87 -40 88 -4L89 90Q89 116 54 118L-44 121Q-79 121 -82 96Z"/>
    <path fill="url(#mint)" d="M-89 2Q-91 -21 -55 -23L39 -25Q70 -24 69 4L69 86Q69 108 44 109L-55 111Q-80 111 -81 86Z"/>
    <path d="M-76 33L-72 76Q-71 95 -54 96" stroke="#b6ffe3" stroke-width="6" fill="none"/>
    <path d="M-80 23Q-30 34 67 1L66 -22 -83 -16Z" fill="#008682" stroke="none" opacity=".5"/>
    <g fill="#fffdeb" stroke-width="5">
      <ellipse cx="-35" cy="42" rx="28" ry="33" transform="rotate(9 -35 42)"/>
      <ellipse cx="20" cy="37" rx="29" ry="40" transform="rotate(-7 20 37)"/>
    </g>
    <g fill="${ink}" stroke="none">
      <ellipse cx="-25" cy="46" rx="12" ry="18"/><ellipse cx="24" cy="43" rx="14" ry="21"/>
      <g fill="#fff"><circle cx="-28" cy="38" r="4.5"/><circle cx="20" cy="34" r="5.5"/></g>
      <path d="M-20 90C-21 74 12 70 14 88C17 105 -18 106 -20 90Z"/>
      <path d="M-12 96Q-6 84 8 91C6 98 -5 100 -12 96" fill="#ff6873"/>
    </g>
    <path d="M-61 78l-4 6m15 -4l-4 6m97 -13l-4 6m14 -9l-4 6" stroke="#07867c" stroke-width="4"/>
    <g transform="rotate(-8 0 -16)">
      <path fill="url(#hat)" d="M-82 -5L-98 -48Q-105 -70 -77 -81Q-11 -110 76 -75Q102 -65 91 -42L70 -2Z"/>
      <path fill="none" stroke="#ffbc72" stroke-width="5" d="M-87 -55Q-90 -69 -54 -77M-44 -80l7 -1"/>
      <path fill="#a21141" stroke="none" d="M68 -74Q95 -39 32 -31L70 -12L88 -50Q91 -66 68 -74"/>
      <path fill="url(#visor)" d="M-90 -24Q-23 -52 86 -23L78 1Q24 -9 -79 4Z"/>
      <path fill="url(#gold)" stroke-width="3" d="M-84 -19Q-14 -42 81 -18L79 -10Q-14 -32 -80 -10Z"/>
      <path d="M-78 -7Q-25 -27 52 -7C31 8 -38 15 -101 8Q-114 4 -78 -7Z" fill="url(#visor)"/>
      <path d="M-95 3Q-69 -7 -40 -8" fill="none" stroke="#8ba4c9" stroke-width="3"/>
      <circle cx="64" cy="-11" r="8" stroke-width="4" fill="url(#gold)"/>
      <path d="M-37 -55H-65L-50 -34L-31 -32M-4 -55H24L12 -34L-10 -32" fill="url(#gold)" stroke-width="4"/>
      <path d="M-21 -76L4 -51L-20 -23L-46 -49Z" fill="url(#gold)" stroke-width="5"/>
      <path d="M-21 -62L-10 -50L-21 -38L-32 -50Z" fill="${ink}" stroke="none"/>
    </g>
  </g>`;
  const colors = {
    sunrise:['#fff880','#ffad16','#fc6227','#e92268'],
    midnight:['#446fbc','#132a50','#0a142d','#4affda'],
    bubblegum:['#ffb498','#fc4588','#b21d64','#ffdd49']
  };
  function icon(theme='sunrise', size=1024) {
    const [light,mid,dark,accent]=colors[theme];
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-128 -128 256 256">
    ${shades}
    <defs>
      <radialGradient id="sky" cx=".35" cy=".44" r=".77"><stop stop-color="${light}"/><stop offset=".62" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
      <pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle r="1.7" cx="3" cy="3" fill="${dark}"/></pattern>
    </defs>
    <path fill="url(#sky)" d="M-128 -128h256v256h-256z"/>
    <path d="M-128 -128h256v86L-128 -8z" fill="url(#dots)" opacity=".36"/>
    <path d="M-128 34L-36 63 -128 60ZM-128 77L80 69 -128 127ZM128 -37L58 41 128 7ZM128 29L43 72 128 56Z" fill="${light}"/>
    <path d="M-128 89L128 38V128H-128Z" fill="${accent}"/>
    <path d="M-128 120L128 66V80L-128 126Z" fill="${light}"/>
    <g transform="translate(4 -2) rotate(-7) scale(1.035)">${driver}</g>
    <g transform="rotate(-7)" stroke="${ink}" stroke-width="8">
      <path d="M-155 111L150 97V160H-155Z" fill="url(#gold)"/>
      <path d="M-146 117L151 103" stroke="#fff5b7" stroke-width="5"/>
    </g>
    <use href="#glint" x="-105" y="14"/><use href="#glint" x="93" y="-81"/>
    </svg>`;
  }
  return {driver,shades,icon,colors};
})();

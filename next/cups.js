// Cups and back caps, real inches. o = outside of the cup: [up from the rim, radius]. ri = inside radius at the mouth, len = rim to the insulator,
// lens = how far up inside the gas lens screen sits (0 = plain collet body). gas = shielding the weld model gets. walk = wide enough to walk on flat plate.
export const CUPS = {
  std: { name: '#6 alumina', note: 'Best view of the puddle. Least gas, so watch your color.', gas: .42, ri: .188, lens: 0, len: 1.50, o: [[0, .250], [.012, .262], [.30, .284], [.70, .322], [.93, .346], [.97, .372], [1.30, .378], [1.34, .362], [1.50, .355]], col: [.66, .26, .20], in: [.42, .12, .09] },
  s8: { name: '#8 stubby', note: 'Short gas lens cup. Easy to see around, and the smallest that walks on flat plate.', walk: 1, gas: .45, ri: .250, lens: .18, len: .92, o: [[0, .322], [.012, .334], [.26, .346], [.52, .350], [.56, .384], [.84, .388], [.87, .366], [.92, .355]], col: [.74, .70, .61], in: [.46, .40, .33] },
  lava: { name: '#10 lava', note: 'Good all-around cup for walking.', walk: 1, gas: .49, ri: .3125, lens: .22, len: 1.10, o: [[0, .382], [.014, .396], [.25, .402], [.58, .394], [.82, .366], [.98, .350], [1.10, .345]], col: [.235, .125, .088], in: [.15, .065, .045], rough: .82 },
  glass: { name: '#12 glass', note: 'You can see right through it. Not for walking, and a dip cracks it.', gas: .52, glass: 1, ri: .392, lens: .40, len: 1.00, o: [[0, .418], [.010, .428], [.40, .430], [.76, .428], [.88, .408], [1.00, .385]] },
  big: { name: '#16 gas lens', note: 'More gas, less color. Walks with big steps.', walk: 1, gas: .56, ri: .520, lens: .25, len: 1.36, o: [[0, .572], [.012, .583], [.20, .588], [.42, .590], [.50, .582], [.66, .50], [.80, .405], [.90, .362], [1.02, .347], [1.36, .342]], col: [.62, .20, .46], in: [.40, .055, .20] },
  bowl: { name: '#20 bowl', note: 'Big glass bowl, most gas there is. Not for walking, and a dip cracks it.', gas: .63, glass: 1, ri: .612, lens: .52, len: 1.06, o: [[0, .634], [.012, .645], [.13, .676], [.29, .688], [.46, .668], [.62, .596], [.76, .492], [.88, .418], [1.06, .385]] }
};
for (const k in CUPS) CUPS[k].R = CUPS[k].o[1][1];
export const CAPS = { long: { name: 'Long', note: 'full 7" tungsten' }, short: { name: 'Short', note: 'half a tungsten' }, button: { name: 'Button', note: 'tight spots' } };
// how far the tungsten sticks out of this cup on this joint. A smaller cup gets in closer, so it needs less
export const stick = (S, c, walk) => { const k = c.R / .583; return Math.max(.19, (S.key === 'vee' ? .13 + (S.st - .13) * k : S.st * k) - (walk ? (.583 - c.R) * .24 : 0)); };      // walking pulls a small cup in a touch more, so it can lay back on the plate
export const walks = (J, c) => !!J.walk && (!!c.walk || !!J.cup6 && c === CUPS.std);      // a #6 only walks where the joint cradles it

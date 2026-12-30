import { serviceDay } from './expressPass.js';
// Only keep a personal best. Four integers per sample, tenths of a metre
// and the number of doors crossed so a ghost never flies across a warp.
export const PERIOD = .1, LIMIT = 180;
export const souvenir = ['Signal lime',0xbcff33];
export const cards = {
  chain: ['Cone orchestra','Throw a cone at the luggage by the train. Launch three props in one chain.'],
  flower: ['Express florist','Link a wall to the floor under a flowerpot at Bloom Depot.'],
  tow: ['Tow away','Equip the Plunger. Hold Stick to reel yourself five metres in one pull.'],
  luggage: ['Air mail','Throw three items into the yellow frame at Baggage Returns.'],
  passenger: ['Special delivery','Send a wandering goof through a pair of doors.'],
  lap: ['Last train','Finish the platform race. Doors and gadgets are fair game.'],
  secret: ['Unlisted stop','Look where passengers never board the parked train.']
};
const rotation = ['chain','tow','flower','lap','passenger','luggage'];
export const daily = day => rotation[day % rotation.length];
export const weeks = [
  ['Rubber luggage','Bags, pots and radios bounce three times.'],
  ['Air freight','Throw bags, pots and radios sky high.'],
  ['Wrong address','Bags, pots and radios spring back to you.']
];
export const weekly = day => Math.floor((day+3)/7) % weeks.length;

function validLap(lap) {
  return lap && Number.isFinite(lap.time) && lap.time>0 && lap.time<=LIMIT &&
    Array.isArray(lap.path) && lap.path.length===4*(Math.floor(lap.time/PERIOD)+1) &&
    lap.path.every(n=>Number.isInteger(n) && Math.abs(n)<100000);
}
export function readBook(book,bad) {
  const out=combineBooks(book);
  const object=v=>v && typeof v==='object' && !Array.isArray(v);
  if (!object(book) || (book.chain!==undefined && book.chain!==out.chain) ||
      (book.best!=null && !out.best) || (book.stamps!==undefined &&
      (!object(book.stamps) || Object.keys(book.stamps).some(k=>!Object.hasOwn(out.stamps,k))))) bad();
  return out;
}
export function combineBooks(...books) {
  const now=serviceDay();
  const rank=d=>d>now ? -d : d;
  const out = { stamps:{}, chain:0, best:null };
  for (const book of books) {
    if (!book) continue;
    if (Number.isInteger(book.chain) && book.chain<=100) out.chain=Math.max(out.chain,book.chain);
    for (const id of Object.keys(cards)) {
      const day=book.stamps?.[id];
      if (Number.isInteger(day) && day>0 && day<1000000 && (!out.stamps[id] || rank(day)>rank(out.stamps[id]))) out.stamps[id]=day;
    }
    if (validLap(book.best) && (!out.best || book.best.time<out.best.time)) out.best=book.best;
  }
  return out;
}

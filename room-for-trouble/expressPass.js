// Use the local calendar date, including on 23 and 25 hour days.
export const serviceDay = (date = new Date()) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;

export const prizes = [
  { tickets:1, name:'Platform mint', color:0x58ffd4 },
  { tickets:3, name:'Electric pink', color:0xff408b },
  { tickets:7, name:'Orbit ice', color:0x76dcff }
];

// One short opener, one with company, then a stunt or a puzzle.
// These cycles cover all 25 stops and don't repeat a whole route for 455 days.
export function lineup(day) {
  return [day * 3 % 5, 5 + day * 5 % 7, 12 + day * 7 % 13];
}

// Keep just the latest runs and the dates of completed tickets. Merge both
// copies by fastest split so another tab cannot erase a punch or a prize.
export function readPass(pass,bad) {
  const object=v=>v && typeof v==='object' && !Array.isArray(v);
  if(!object(pass) || (pass.dates!==undefined && (!Array.isArray(pass.dates) ||
    pass.dates.some(n=>!Number.isInteger(n) || n<0 || n>=1e6))) ||
    (pass.runs!==undefined && !object(pass.runs)) ||
    (pass.routes!==undefined && !object(pass.routes))) bad();
  return collect(serviceDay(),[pass],bad);
}
export const combinePasses = (...copies) => collect(serviceDay(),copies);
function collect(active,copies,bad=()=>{}) {
  const runs = {}, routes={}, dates = new Set();
  const valid = day => /^\d{1,6}$/.test(day);
  for (const pass of copies) {
    if (Array.isArray(pass?.dates)) for (const d of pass.dates) {
      if (Number.isInteger(d) && valid(d)) dates.add(d);
    }
    for (const [day, times] of Object.entries(pass?.runs || {})) {
      if (!valid(day) || !Array.isArray(times)) { bad(); continue; }
      if(times.length!==3 || times.some(t=>!Number.isFinite(t) || t<0 || t>=1e8)) bad();
      const route=pass.routes?.[day];
      if (Array.isArray(route) && route.length===3 && new Set(route).size===3 &&
          route.every(n=>Number.isInteger(n) && n>=0 && n<25)) {
        if (routes[day] && routes[day].some((n,i)=>route[i]!==n)) continue;
        routes[day]=route;
      } else if(route!==undefined) bad();
      const row = runs[day] ||= [0,0,0];
      for (let i=0; i<3; i++) {
        const t = times[i];
        if (Number.isFinite(t) && t>0 && t<1e8 && (!row[i] || t<row[i])) row[i]=t;
      }
      if (row.every(Boolean)) dates.add(+day);
    }
  }
  // A clock correction must never evict the ticket in hand. Keep earned dates separately.
  const now=serviceDay();
  const rank=d=>d===active ? Infinity : d>now ? -d : d;
  const ordered=Object.keys(runs).map(Number).sort((a,b)=>rank(b)-rank(a));
  for (const d of ordered.slice(7)) { delete runs[d]; delete routes[d]; }
  return {runs, ...(Object.keys(routes).length && {routes}), dates:[...dates].sort((a,b)=>a-b)};
}

export const earned = saved => saved.express?.dates.length || 0;
function available(saved,day,names) {
  const played=names.flatMap((name,n)=>saved.best?.[name] || n===saved.last ? [n] : []);
  if (played.length===25) return lineup(day);
  const pool=played.length<3 ? [0,1,2,3,4] : played;
  return [0,1,2].map(i=>pool[(day+i)%pool.length]);
}

export function ticketFor(saved, day, names=[]) {
  const times = saved.express?.runs[day] || [0,0,0];
  return { stops:saved.express?.routes?.[day] ?? available(saved,day,names), times, count:times.filter(Boolean).length,
    total:times.reduce((a,b)=>a+b,0) };
}

export function punch(saved, day, stop, seconds, names) {
  const before = ticketFor(saved,day,names), i = before.stops.indexOf(stop);
  if (i<0 || !Number.isFinite(seconds) || seconds<=0) return;
  const row = [0,0,0], old = earned(saved);
  row[i] = seconds;
  saved.express = collect(day,[saved.express, {runs:{[day]:row},routes:{[day]:before.stops}}]);
  return { ...ticketFor(saved,day), previous:before.times[i],
    prize:earned(saved)>old && prizes.find(p=>p.tickets===earned(saved)) };
}

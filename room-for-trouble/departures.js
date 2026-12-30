// The punched ticket at the entrance and the timetable behind it.
import { earned, prizes, serviceDay, ticketFor } from './expressPass.js';
import { seconds, total } from './stars.js';

const el = id => document.getElementById(id);

export function departures(names, saved, ride, whistle) {
  let day, honks = 0;
  function refresh() {
    day = serviceDay();
    const ticket = ticketFor(saved,day,names);
    el('boarding').textContent = 'Stop ' + (saved.last + 1) + ' · ' + names[saved.last];
    el('tallyStars').textContent = '★ ' + total(names,saved) + ' / ' + names.length*3;
    el('dailyInfo').textContent = ticket.count===3 ? 'Best total · ' + seconds(ticket.total)
      : ticket.count ? ticket.count + ' of 3 stamped' : 'Three stops · One ticket';
    el('punches').innerHTML = ticket.times.map(t=>t ? '<i class="punched"></i>' : '<i></i>').join('');
    const tickets = earned(saved);
    const date = new Date(day*86400000).toLocaleDateString('en',{month:'short',day:'numeric',timeZone:'UTC'});
    el('schedule').textContent = date + ' · ' + (ticket.count===3
      ? 'Best times add up to ' + seconds(ticket.total) + '. Race your own record.'
      : 'Finish all three in any order. Retry as often as you like.');
    el('passBook').textContent = tickets ? tickets + (tickets===1?' ticket collected':' tickets collected') + ' · Paints in Your gear' :
      'Finish a ticket to earn paint for your gear.';
    el('rewards').replaceChildren(...prizes.map(p=>{
      const swatch = document.createElement('div');
      swatch.style.setProperty('--inkpot','#'+p.color.toString(16));
      swatch.classList.toggle('earned',tickets>=p.tickets);
      swatch.innerHTML = p.name + '<small>' + (tickets>=p.tickets ? '✓ Yours' : p.tickets + (p.tickets===1?' ticket':' tickets')) + '</small>';
      return swatch;
    }));
    const legs = el('legs');
    legs.replaceChildren();
    ticket.stops.forEach((n,i)=>{
      const t = ticket.times[i], b = document.createElement('button');
      b.classList.toggle('stamped',!!t);
      b.innerHTML = '<b>' + (n+1) + '</b>' + names[n] + '<span>' + (t ? '✓ '+seconds(t) : 'Ride →') + '</span>';
      b.onclick = () => {
        if (day!==serviceDay()) return refresh();
        ride(n,day);
      };
      legs.append(b);
    });
  }
  // The third whistle has been withdrawn from service.
  el('whistle').onclick = () => {
    honks = (honks+1)%4;
    el('headsign').textContent = ['ON TIME','STILL ON TIME','VERY ON TIME','YESTERDAY'][honks];
    const car = document.querySelector('.orbit');
    car.classList.remove('honk');
    car.getBoundingClientRect();
    car.classList.add('honk');
    whistle(honks===3);
  };
  document.querySelector('.coachCar').onanimationend = () => document.querySelector('.orbit').classList.remove('honk');
  function checkDay(){
    if ((!el('start').hidden || !el('daily').hidden) && day!==serviceDay()) refresh();
  }
  document.addEventListener('visibilitychange',checkDay);
  setInterval(checkDay,30000);
  return refresh;
}

export function stampResult(day, ticket, names, time) {
  const i = ticket.times.indexOf(0);
  const live = day===serviceDay();
  el('missBtn').hidden = true;
  el('wHead').textContent = 'Daily Express · ' + ticket.count + '/3';
  el('wTop').textContent = ticket.previous && time<ticket.previous ?
    'Faster by ' + seconds(ticket.previous-time) : 'Best total · ' + seconds(ticket.total);
  el('wNote').textContent = ticket.prize ? ticket.prize.name + ' paint unlocked in Your gear!' :
    !live ? 'New timetable. Your last ride still counts.' :
    i===-1 ? 'Ticket complete. Please keep it away from the goat.' : 'Next up · ' + names[ticket.stops[i]];
  el('nextBtn').textContent = i===-1 || !live ? 'See ticket' : 'Next express stop';
  el('dailyLink').textContent = i===-1 || !live ? 'Title screen' : 'See ticket';
}

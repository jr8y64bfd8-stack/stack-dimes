import { serviceDay } from './expressPass.js';
import { cards, daily, weekly, weeks } from './clubBook.js';
import { pin, toggleWeek } from './stunts.js';

const el = id=>document.getElementById(id);
export function board(s,start,back) {
  const c=s.out.club, book=c.book, day=serviceDay(), task=daily(day);
  const choose=id=>{
    pin(s,id);
    start(id);
  };
  const race=c.race;
  el('raceName').textContent=race ? 'Restart race' : book.best ? 'Race your ghost' : 'Last train';
  el('raceInfo').textContent=book.best ? 'Best · '+book.best.time.toFixed(2)+' s · Follow the gold rings' : 'Run the gold rings. Record a ghost.';
  el('raceBtn').onclick=()=>choose('lap');
  el('dareName').textContent=cards[task][0];
  el('dareInfo').textContent=cards[task][1];
  el('dareLabel').textContent=book.stamps[task]===day ? '✓ Done today' : 'Daily dare';
  el('dareBtn').onclick=()=>choose(task);
  const change=()=>{
    const active=c.twist!==null;
    const [name,info]=weeks[c.twist ?? weekly(serviceDay())];
    el('weekName').textContent=name;
    el('weekInfo').textContent=info;
    el('weekBtn').setAttribute('aria-pressed',active);
    el('weekLabel').textContent='This week · '+(active?'On':'Off');
  };
  change();
  el('weekBtn').onclick=()=>{ toggleWeek(s); change(); };
  el('bookCount').textContent=Object.keys(book.stamps).length+'/'+Object.keys(cards).length;
  el('collection').replaceChildren(...Object.entries(cards).map(([id,[name,hint]],i)=>{
    const b=document.createElement('button'), got=!!book.stamps[id];
    b.classList.toggle('got',got);
    if(id==='secret' && !got) name='???';
    if(id==='chain' && book.chain) name+=' ×'+book.chain;
    if(id==='secret' && got) hint='Signal lime paint is in Your gear.';
    b.innerHTML='<i>'+(got?'✓':i+1)+'</i><span>'+name+'</span>';
    b.setAttribute('aria-label',name+'. '+hint);
    b.onclick=()=>{
      el('cardHint').textContent=hint;
      el('cardGo').hidden=id==='secret' && got;
      el('cardGo').onclick=()=>choose(id);
      for (const child of el('collection').children) child.setAttribute('aria-pressed',child===b);
    };
    return b;
  }));
  el('collection').children[Object.keys(cards).indexOf(c.pin || 'chain')].click();
  el('cancelStunt').hidden=!c.pin;
  el('cancelStunt').onclick=()=>choose(null);
  el('clubBack').onclick=back;
}

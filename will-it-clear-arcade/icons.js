const sprites={
  zoom:['...ffff.......','..ff..ff......','.ff....ff.....','.f......f.....','.f......f.....','.ff....ff.....','..ff..fff.....','...fffffff....','........fff...','.........fff..','..........ff..'],
  flag:['..dd............','..df............','..dfoooo..oooo..','..dfoyyoddooyo..','..dfyfooooyyoo..','..dfoyyooooyyo..','..dfooyyddoooo..','..df....dd......','..df............','..df............','..df............','..dd............'],
  star:['.......yy.......','......yffy......','......yffy......','.yyyyyffffyyyyy.','.yfffffffffffsy.','..yffhffffffsy..','...yhhfffffsy...','....yffffffy....','...yfffyyfffy...','...yffy..yssy...','...yyy....yyy...'],
  trophy:['....yyyyyyyy....','..yyffffffffyy..','.yysyffffffysy.','.y.syffffffy.sy.','..yyyyffffyyyy..','.....yffffy.....','......yssy......','.......yy.......','......yffy......','....yyyssyyy....','....yffffffy....','....ssssssss....'],
  pin:['....yyyy....','...yffffy...','..yffssffy..','..yfs..sfy..','..yfs..sfy..','..yffssffy..','...yffffy...','....yffy....','.....yy.....'],
  infinity:['................','..ppp......ppp..','.p...p....p...p.','p.....p..p.....p','p......pp......p','p.....p..p.....p','.p...p....p...p.','..ppp......ppp..','................'],
  mute:['.......f........','......ff........','.....fff........','..fffffff.......','..fffffff..f...f','..fffffff...f.f.','..fffffff....f..','..fffffff...f.f.','.....fff...f...f','......ff........','.......f........'],
  volume:['.......f....f...','......ff.....f..','.....fff..f...f.','..fffffff..f..f.','..fffffff..f...f','..fffffff..f...f','..fffffff..f...f','..fffffff..f..f.','.....fff..f...f.','......ff.....f..','.......f....f...'],
  help:['....ffffff....','..ff......ff..','.f...ffff...f.','.f..f....f..f.','f.......f....f','f......f.....f','f.....ff.....f','f.....f......f','.f..........f.','.f....ff....f.','..ff......ff..','....ffffff....'],
  play:['..dd........','..dddd......','..dddddd....','..dddddddd..','..dddddddddd','..dddddddd..','..dddddd....','..dddd......','..dd........'],
  heart:['.........','.dd...dd.','drrd.drrd','drhrdrrrd','drrrrrrkd','.drrrrkd.','..drrkd..','...dkd...','....d....'],
  heartHalf:['.........','.dd...gg.','drrd.g..g','drhrd...g','drrrd...g','.drrd..g.','..drd.g..','...dkg...','....d....'],
  heartEmpty:['.........','.gg...gg.','g..g.g..g','g...g...g','g.......g','.g.....g.','..g...g..','...g.g...','....g....'],
  flame:['....o....','...oo....','...ooo...','..oooyo..','..oyyoo..','.ooyyyoo.','.oyhhyyo.','.oyhhhyo.','..oyhyo..','...ooo...'],
  note:['....ffffffff','....ffffffff','....f......f','....f......f','....f......f','..fff....fff','.ffff...ffff','.fff....fff.'],
  noteOff:['....gggggggg','....gggggggg','....g......g','....g......g','....g......g','..ggg....ggg','.gggg...gggg','.ggg....ggg.'],
  share:['.....f.....','....fff....','...f.f.f...','.....f.....','.....f.....','.ff..f..ff.','.f.......f.','.f.......f.','.fffffffff.'],
  retry:['...ffff....','..f....f.f.','.f......ff.','.f.....fff.','.f.........','.f......f..','..f....f...','...ffff....'],
  menu:['............','.ffffffffff.','.ffffffffff.','............','.ffffffffff.','.ffffffffff.','............','.ffffffffff.','.ffffffffff.','............'],
  bolt:['...gggggg...','..gvvvvvvg..','.gvvvvvvvvg.','gvvvgddgvvvg','gvvgd..dgvvg','gvvgd..dgvvg','gvvvgddgvvvg','.gpvvvvvvpg.','..gppppppg..','...gggggg...'],
  calendar:['..f.....f...','.rfrrrrrfrr.','.rrrrrrrrrr.','.ffffffffff.','.f........f.','.f.dd.dd..f.','.f........f.','.f.dd.dd.hf.','.f.......hf.','.ffffffffff.'],
  target:['...rrrrrr...','..rffffffr..','.rffrrrrffr.','rffrffffrffr','rfrffrrffrfr','rfrfrhhrfrfr','rfrfrhhrfrfr','rfrffrrffrfr','rffrffffrffr','.rffrrrrffr.','..rffffffr..','...rrrrrr...'],
  lock:['...gggg...','..g....g..','..g....g..','.gggggggg.','.gppppppg.','.gppddppg.','.gppddppg.','.gppppppg.','.gggggggg.'],
  check:['..........e','.........ee','........ee.','.e.....ee..','.ee...ee...','..ee.ee....','...eee.....','....e......'],
  next:['..dd......dd','..dddd....dd','..dddddd..dd','..dddddddddd','..dddddddddd','..dddddd..dd','..dddd....dd','..dd......dd'],
  tape:['.dddddddddd.','dppppppppppd','dpffffffffpd','dpfyyffyyfpd','dpfdyffydfpd','dpfyyffyyfpd','dpffffffffpd','dppprrrrpppd','.dddddddddd.'],
  pause:['............','..fff..fff..','..fff..fff..','..fff..fff..','..fff..fff..','..fff..fff..','..fff..fff..','..fff..fff..','..fff..fff..'],
  palette:['...ffffff...','.ffffffffff.','ffrfffffcfff','fffffffffff.','ffyfff..ff..','fffff....f..','ffefff..ff..','.ffffffff...','..ffffff....'],
  film:['pppppppppppp','pfppfppfppfp','pppppppppppp','pccccppccccp','pccccppccccp','pccccppccccp','pppppppppppp','pfppfppfppfp','pppppppppppp']
};
sprites.nextL=sprites.next.map(r=>r.replace(/d/g,'f'));
sprites.prevL=sprites.nextL.map(r=>[...r].reverse().join(''));
sprites.playL=sprites.play.map(r=>r.replace(/d/g,'f'));
const palette={e:'#8ff0b0',n:'#d08a4a',v:'#d6dde6',c:'#9ff3ff',r:'#ec6a5c',k:'#b3434a',g:'#6c6884',d:'#322d40',o:'#dd7950',y:'#ecb454',f:'#fff0cc',s:'#b47843',h:'#ffe39e',p:'#a8a4c9'};
// Medal sprites share one shape; only the metal color changes.
const medalShape=['..rr....rr..','..rk....kr..','...rk..kr...','....kmmk....','...mmmmmm...','..mmfmmmmm..','..mmfmmmmm..','..mmmmmmmm..','...mmmmmm...','....mmmm....'];
for(const [k,c] of [['B','n'],['S','v'],['G','y'],['P','c']])sprites['medal'+k]=medalShape.map(r=>r.replace(/m/g,c));
export function icon(el,name){
  const lines=sprites[name];if(!lines)return;
  const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');c.width=Math.max(...lines.map(a=>a.length));c.height=c.width;
  const ctx=c.getContext('2d'),off=Math.round((c.width-lines.length)/2);
  lines.forEach((line,y)=>Array.from(line).forEach((letter,x)=>{if(palette[letter]){ctx.fillStyle=palette[letter];ctx.fillRect(x,y+off,1,1);}}));
  el.replaceChildren(c);el.dataset.icon=name;el.setAttribute('aria-hidden','true');
}

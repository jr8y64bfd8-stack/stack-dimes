/* Pretend players for the five daytime rounds. Loaded by playtest.py, never by the game.
   good, ok and sloppy differ in reaction time, hand noise and how often they miss a signal.
   They are rough: use them to compare versions, not to predict real people.
   lv counts straight through the trail: day 2 starts at 5. */
window.bots=(lv,skill,n=24,force=-1,strength=5*Math.floor(lv/5))=>{const s=__spook,T=s.touch,DT=1/60,S={good:{r:.24,n:.5,err:.02,tap:.42},ok:{r:.34,n:1.1,err:.09,tap:.6},sloppy:{r:.52,n:2.2,err:.28,tap:.85}}[skill];let win=0,time=0,at=0,why={},slips={},peak=0,over=0;
 for(let k=0;k<n;k++){s.setMode('thumb');
  /* the day this round belongs to, with a friend that only ever got its after-round meals, and no kindness for losing */
  s.fails=0;Object.assign(s.journey,{nights:Math.floor(lv/5),step:lv%5});s.night.team.forEach(t=>{t.strength=strength});s.play(lv,force);const G=s.game,W=innerWidth,cx=W/2,cy=innerHeight*.755;let x,y,sx=0,sy=0,heard=[],vx=0,vy=0,wait=0,tgt=.8,hist=[],nap=0,pk=0;
  if(G.id==='clover')[x,y]=G.spot();else{x=cx;y=cy}if(G.id!=='bugs')s.press(x,y);else{T.touched=true}
  for(let i=0;i<12000;i++){const rd=s.round,m=rd.mood,al=m==='alert',tw=rd.warned&&m==='graze';heard.push(al||tw?1:0);const h=Math.max(0,heard.length-1-Math.round(S.r*60)),stop=heard[h]&&!nap;if(nap>0)nap-=DT;if(al&&rd.left>0&&!heard[heard.length-2]&&Math.random()<S.err)nap=.4;
   if(G.id==='clover'){hist.push([G.lx,G.ly]);const q=hist[Math.max(0,hist.length-1-Math.round(S.r*.5*60))];const dx=q[0]+(G.lx-q[0])*.4-x,dy=q[1]+(G.ly-q[1])*.4-y;vx+=(dx*60-vx*13)*DT;vy+=(dy*60-vy*13)*DT;x+=vx*DT;y+=vy*DT;if(Math.random()<S.err*.4/60){sx=(Math.random()-.5)*60;sy=(Math.random()-.5)*60}sx*=.9;sy*=.9;s.drag(x+sx+(Math.random()-.5)*S.n,y+sy+(Math.random()-.5)*S.n)}
   if(G.id==='breath'){const L=G.L;wait-=DT;let want=T.down;if(stop)want=al?true:L<.9-S.n*.04;else if(wait<=0){if(L>tgt)want=false;else if(L<.45+S.r*.3)want=true}if(nap>0)want=false;if(want!==T.down){if(want)s.press(x,y);else s.lift();wait=S.r+Math.random()*.15;tgt=.8+(Math.random()-.5)*S.n*.12}}
   if(G.id==='carrot'){const[x0,x1]=G.span(),go=stop&&!nap?0:({good:88,ok:105,sloppy:140}[skill])*(.8+Math.random()*.4),u=Math.min(1,Math.max(0,(G.x+G.dir*14-x0)/(x1-x0)));vx+=(go*G.dir-vx)*DT*9;const want=(G.mid(u)-G.y)*6+(Math.random()-.5)*S.n*160;vy+=((stop?0:want)-vy)*DT*(13-S.r*10);s.drag(T.x+vx*DT,T.y+vy*DT)}
   if(G.id==='bugs'){wait-=DT;if(wait<=0&&G.list.length&&(!stop||Math.random()<S.err*.02)){const b=[...G.list].sort((a,b)=>b.p-a.p)[0];if(b.p>.12){const[a,c]=G.at(b);s.press(a+(Math.random()-.5)*S.n*26,c+(Math.random()-.5)*S.n*26);s.lift();wait=S.tap*(.8+Math.random()*.5)}}}
   if(G.id==='acorn'){const R=G.reach(),want=Math.max(-1,Math.min(1,-(G.a*1.5+G.v*1.1)))+(Math.random()-.5)*S.n*.16;hist.push(want);const q=hist[Math.max(0,hist.length-1-Math.round(S.r*60))];const aim=stop?(tw&&!al?cx:T.x):cx+q*R;vx+=((aim-T.x)*9-vx)*DT*16;s.drag(T.x+vx*DT,T.y)}
   const was=rd.nerve;s.tick(DT);pk=Math.max(pk,rd.nerve);if(rd.nerve-was>.05){const w=(rd.why||'move').slice(0,22);slips[w]=(slips[w]||0)+1}else if(rd.nerve>was)over+=rd.nerve-was;const p=s.s.phase;if(p==='feed'||p==='won'||p==='lost')break}
  if(s.s.phase==='feed')win++;else{const w=s.round.why||('moved:'+s.round.cause);why[w]=(why[w]||0)+1}peak+=pk;time+=s.round.t;at+=s.round.at/s.round.stops}
 const sl=Object.entries(slips).map(e=>e[0]+' '+(e[1]/n).toFixed(1)).join(', ');
 return`${skill.padEnd(6)} win ${String(Math.round(win/n*100)).padStart(3)}% ${(time/n).toFixed(0)}s far ${Math.round(at/n*100)}% peak ${(peak/n).toFixed(2)} drift ${(over/n).toFixed(2)} [${sl}]  `+Object.entries(why).sort((a,b)=>b[1]-a[1]).slice(0,2).map(e=>e[0].slice(0,34)+' x'+e[1]).join(' | ')}

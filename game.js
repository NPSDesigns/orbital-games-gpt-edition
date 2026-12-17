'use strict';
const {W,H,DT,TAU,worlds,clamp}=C, $=id=>document.getElementById(id), cv=$('play'),ctx=cv.getContext('2d');
const key='og-gpt-local-v1';
const initial=()=>({best:0,index:0,sound:false,motion:matchMedia('(prefers-reduced-motion: reduce)').matches,assist:true});
let save=initial();try{Object.assign(save,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
let idx=clamp(Number(save.index)||0,0,2),w=worlds[idx],phase='launch',paused=false,panel='',nextAction;
let scale=1,ox=0,oy=0,dpr=1,cw=0,ch=0,time=0,shot=null,shots=0,orbit=0,flight=[],entry=null,entryPts=0,hull=0,pts=0;
let attack=null,fx=[],shake=0,aim=null,preview=null,drag=null,keys={},held=new Map(),ac,scoreAnim=null,fade=0,resetArmed=false;
const rng=makeRng(hashString('orbital background v1')), stars=Array.from({length:120},()=>[rng()*W,rng()*H,.35+rng()*1.6,.18+rng()*.57]);
function persist(){try{localStorage.setItem(key,JSON.stringify(save))}catch{}}
function resize(){const b=cv.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);cw=cv.width=Math.max(1,Math.round(b.width*dpr));ch=cv.height=Math.max(1,Math.round(b.height*dpr));scale=Math.min(cw/W,ch/H);ox=(cw-W*scale)/2;oy=(ch-H*scale)/2;}
new ResizeObserver(resize).observe(cv);resize();
function label(id,s){const e=$(id);if(e.textContent!==s)e.textContent=s;}
function buzz(pattern){if(!save.motion)try{navigator.vibrate?.(pattern)}catch{}}
function tone(freq,end,d,type='triangle',volume=.13){
 if(!save.sound)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac||=new A();ac.resume().catch(()=>{});const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(freq,ac.currentTime);o.frequency.exponentialRampToValueAtTime(end,ac.currentTime+d);g.gain.setValueAtTime(volume,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch{}
}
const fmt=n=>Math.round(n).toLocaleString('en-US');
function hud(){label('mission',String(idx+1).padStart(2,'0')+' / 03');label('stage',phase==='launch'?'01 · SLINGSHOT':phase==='entry'?'02 · ATMOSPHERE':phase==='attack'?'03 · HIVE RUN':'MISSION REPORT');label('score',fmt(pts)+' PTS');label('best','BEST '+fmt(save.best));$('controls').hidden=phase!=='entry';$('pause').disabled=!!panel&&panel!=='pause';$('pause').textContent=paused?'▶':'Ⅱ';$('sound').setAttribute('aria-pressed',save.sound);label('sound',save.sound?'Sound on':'Sound off');$('motion').setAttribute('aria-pressed',save.motion);label('motion',save.motion?'Reduced motion on':'Reduce motion');$('assist').setAttribute('aria-pressed',save.assist);label('assist',save.assist?'Assist on':'Assist off');}
function hint(t){label('hint',t)}
function clearInput(){drag=null;preview=null;keys={};held.clear()}
function close(){panel='';paused=false;resetArmed=false;$('overlay').hidden=true;cv.focus({preventScroll:true});hud()}
function show(type,k,title,copy,button,fn, rows=[]){clearInput();panel=type;paused=type==='pause';resetArmed=false;nextAction=fn;label('kicker',k);label('headline',title);label('copy',copy);label('action',button);label('reset','Reset progress');
 $('results').replaceChildren(...rows.flatMap(([a,b])=>{const d=document.createElement('dt'),v=document.createElement('dd');d.textContent=a;v.textContent=b;return [d,v]}));$('restart').hidden=!['pause','report'].includes(type);$('reset').hidden=!['title','pause','report'].includes(type);$('motion').hidden=$('assist').hidden=!['title','pause'].includes(type);$('overlay').hidden=false;hud();$('action').focus({preventScroll:true});}
function start(n){idx=n;w=worlds[n];save.index=n;persist();phase='launch';ang=-Math.PI/2;power=90;clearInput();shot=null;shots=0;orbit=0;entryPts=0;hull=0;pts=0;entry=null;attack=null;flight=[];fx=[];fade=.42;close();hint('Pull back and release. Follow the dotted line to the orbit ring.');}
function finishOrbit(){const graze=shot.grazed.toString(2).replaceAll('0','').length;orbit=Math.max(150,1000-(shots-1)*135)+graze*320;pts+=orbit;phase='entry';entry=C.entry(w);tone(280,860,.38);buzz(24);
 show('brief','ORBIT CAPTURED', 'Into the atmosphere','Bank into the marked corridor. Brake to cool down; dive if your angle gets too shallow. The dots preview your path.','Begin descent',()=>{close();fx=[];fade=.4;hint('Hold ◀ or ▶ to bank. Keep speed, angle, and heat in check.');},[['Slingshot score',fmt(orbit)],['Gravity assists',graze]]);}
function endEntry(result){hull=Math.max(0,Math.round(entry.hull));entryPts=Math.round(entry.quality*70+hull*4+Math.max(0,45-entry.heat)*4);if(result!=='entry'){entryPts=Math.floor(entryPts/4);pts+=entryPts;return report(result);}
 pts+=entryPts;phase='attack';attack={t:0,cities:C.galaxy(w),shots:0,hit:0,kills:0,chain:0,pass:1,core:false,clearedAt:null,pending:[],rings:[],nextShot:0,radius:entryPts>=900?.28:.23,snap:orbit>=950?28:24};aim={x:225,y:306};tone(160,700,.5);buzz(20);
 show('brief','ENTRY COMPLETE','The hive is in range','Fire as fast as you can aim. You have unlimited shots until the four passes are up. Your first shot on pass four is the Corebreaker.','Start first pass',()=>{close();fx=[];fade=.42;hint('Tap a glowing cluster, or drag to line up your shot.');},[['Hull',hull+'%'],['Ammo','UNLIMITED']]);}
function report(reason){phase='report';clearInput();const a=attack,percent=a?Math.round(a.kills/a.cities.length*100):0,accuracy=a?.shots?Math.round(a.hit/a.shots*100):0;
 const broken=percent>=88&&a.core;const record=pts>save.best;save.best=Math.max(save.best,pts);save.index=(idx+1)%worlds.length;persist();scoreAnim={t:0,end:pts};
 if(broken){const p={x:200,y:305};boom(p.x,p.y,'#fff49a',true);tone(170,38,.9,'sawtooth',.18);}
 show('report',record?'NEW PERSONAL BEST':w.name,reason?reason:broken?'Planet fractured':percent>=60?'Hive network shattered':'Mission complete',reason?'The planet survived. Your next mission is ready.':broken?'The Corebreaker split the crust. That one goes in the flight log.':'The dust is settling on '+w.name+'.',idx<2?'Next planet':'Play campaign again',()=>start(save.index),
 [['Slingshot',fmt(orbit)],['Atmospheric entry',fmt(entryPts)],['Hull remaining',hull+'%'],['Shots fired',a?a.shots:'0'],['Hit rate',accuracy+'%'],['Clusters destroyed',a?a.kills+' / '+a.cities.length:'0'],['Chain bonuses',a?a.chain:'0'],['Planet damage',percent+'%'],['Mission total','0']]);
 hint('Personal best: '+fmt(save.best)+' points');}
function boom(x,y,color,big=false){shake=save.motion?0:big?15:7;const n=save.motion?7:big?48:20;
 for(let i=0;i<n;i++){const angle=Math.random()*TAU,s=30+Math.random()*(big?250:130);fx.push({x,y,vx:Math.cos(angle)*s,vy:Math.sin(angle)*s,t:.45+Math.random()*.55,color,size:1+Math.random()*(big?4:2)});}if(fx.length>260)fx.splice(0,fx.length-260);}
const rot=()=>attack.t*w.spin;
function target(p){if(!attack||!p)return null;const delay=attack.pass===4&&!attack.core?.60:.46;const rr=Math.hypot(p.x-200,p.y-305);if(rr>154)return null;
 const x=rr>140?200+(p.x-200)*140/rr:p.x,y=rr>140?305+(p.y-305)*140/rr:p.y;
 const loc=C.landing(x,y,rot(),w.spin,delay);
 if(!loc)return null;
 // Assist lightly snaps near a bright cluster on its predicted arrival position.
 if(save.assist){let best=attack.snap;for(const c of attack.cities){if(!c.alive)continue;const v=C.project(c.lon,c.lat,rot()+w.spin*delay);const d=Math.hypot(x-v.x,y-v.y);if(v.z>.1&&d<best){best=d;loc.lon=c.lon;loc.lat=c.lat;}}}
 return {...loc,delay};}
function orbitShip(){const theta=attack.t/w.pass*TAU+.3;return {x:200+171*Math.cos(theta),y:305+189*Math.sin(theta)}}
function fire(p){if(panel||phase!=='attack'||attack.t<attack.nextShot||attack.t>=4*w.pass||attack.clearedAt!==null)return;
 const hit=target(p);if(!hit)return;const origin=orbitShip(),big=attack.pass===4&&!attack.core;
 if(big)attack.core=true;attack.pending.push({...hit,origin,age:0,big});attack.shots++;attack.nextShot=attack.t+.10;
 buzz(big?[22,20,40]:14);tone(big?105:360,big?650:120,big?.5:.18,'triangle');}
function update(){if(paused||panel&&panel!=='report')return;time+=DT;fade=Math.max(0,fade-DT);shake*=.94;
 for(const p of fx){p.x+=p.vx*DT;p.y+=p.vy*DT;p.t-=DT;}fx=fx.filter(p=>p.t>0);
 if(panel==='report'){if(attack)attack.scene=(attack.scene||0)+DT;if(scoreAnim){scoreAnim.t+=DT;const row=$('results').lastElementChild;if(row)row.textContent=fmt(scoreAnim.end*(save.motion?1:1-Math.pow(1-clamp(scoreAnim.t/1.1,0,1),3)));if(scoreAnim.t>=1.1)scoreAnim=null;}return;}
 if(phase==='launch'&&shot){const r=C.fly(shot,w);if(Math.round(shot.t/DT)%5===0){flight.push([shot.x,shot.y]);if(flight.length>35)flight.shift();}
 if(r==='orbit')finishOrbit();else if(r){boom(shot.x,shot.y,'#ffb771');buzz(22);tone(130,42,.25,'sawtooth',.07);shot=null;flight=[];hint(r==='impact'?'Too close! Pull again and aim around the gravity well.':'Missed orbit. Pull again and line up the ring.');}}
 if(phase==='entry'){const before=entry.hull, r=C.descend(entry,w,keys,save.assist);if(entry.hull<before-8){boom(entry.x,350,'#ffac6b');buzz(18);tone(135,68,.18);}
 if(r)endEntry(r);}
 if(phase==='attack'){const a=attack;a.t+=DT;const pass=Math.min(4,1+Math.floor(a.t/w.pass));if(pass!==a.pass){a.pass=pass;tone(340,620,.20);hint(pass===4?'FINAL PASS · Your first shot is the Corebreaker.':'New pass · Keep firing while the world turns.');}
 for(const s of a.pending){s.age+=DT;if(s.age<s.delay)continue;
 const h=C.blast(a.cities,s,s.big?.73:a.radius);a.kills+=h.count;a.chain+=h.chain;a.hit+=h.count>0?1:0;pts+=h.count*180+h.chain*150;
 a.rings.push({lon:s.lon,lat:s.lat,big:s.big,t:0});const p=C.project(s.lon,s.lat,rot());if(p.z>0)boom(p.x,p.y,s.big?'#fff285':w.light,s.big);buzz(s.big?[45,20,40]:h.count?20:9);tone(s.big?170:117,s.big?36:55,s.big?.65:.22,'sawtooth',s.big?.17:.075);}
 a.pending=a.pending.filter(s=>s.age<s.delay);
 for(const rr of a.rings)rr.t+=DT;a.rings=a.rings.filter(rr=>rr.t<(rr.big?2.4:1.15));
 if(a.kills===a.cities.length&&!a.pending.length&&a.pass<4){a.t=3*w.pass;}
 if(a.kills===a.cities.length&&a.core&&a.clearedAt===null&&!a.pending.length){a.clearedAt=a.t;hint('All clusters cleared!');}
 if((a.t>=4*w.pass&&!a.pending.length)||(a.clearedAt!==null&&a.t-a.clearedAt>.9))report();
 }
}
function circle(x,y,r,fill,stroke,width=1){ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,TAU);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(x,y,a,b,col,width=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();}
function text(t,x,y,sz=13,col='#c7d4f0',align='center'){ctx.fillStyle=col;ctx.font='800 '+sz+'px ui-monospace,monospace';ctx.textAlign=align;ctx.fillText(t,x,y);}
function glow(x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');circle(x,y,r,g);}
function jet(x,y,a,plasma=false){ctx.save();ctx.translate(x,y);ctx.rotate(a);if(plasma)glow(-6,0,40,'#ff623fb0');else glow(-9,0,18,'#44f9d19a');ctx.beginPath();ctx.moveTo(-12,-4);ctx.lineTo(-29,0);ctx.lineTo(-12,4);ctx.closePath();ctx.fillStyle=plasma?'#ffad64':'#69ffe4';ctx.fill();ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-8,-10);ctx.lineTo(-4,-3);ctx.lineTo(-12,0);ctx.lineTo(-4,3);ctx.lineTo(-8,10);ctx.closePath();ctx.fillStyle='#f3fdff';ctx.fill();circle(1,0,3,'#546ade');ctx.restore();}
function planet(x,y,r,color){glow(x,y,r*1.85,color+'52');const g=ctx.createRadialGradient(x-r*.32,y-r*.38,r*.03,x,y,r*1.05);g.addColorStop(0,color);g.addColorStop(.7,'#243053');g.addColorStop(1,'#10172e');circle(x,y,r,g,color,1.2);}
function plotLaunch(){
 const t=w.target;ctx.setLineDash([4,6]);circle(t[0],t[1],57,null,'#79ffe9',1.5);ctx.setLineDash([]);planet(t[0],t[1],25,w.color);text(w.name.toUpperCase(),t[0],t[1]-70,13,'#f0d4ff');text('ORBIT CAPTURE RING',t[0],t[1]+80,10,'#8bfff0');
 w.wells.forEach(([x,y,r],i)=>{circle(x,y,r*2.25,null,'#659ffc42');planet(x,y,r,['#65aaff','#ffa072','#c682fa'][i]);ctx.save();ctx.translate(x,y);ctx.rotate(-.35);ctx.beginPath();ctx.ellipse(0,0,r*1.37,r*.34,0,0,TAU);ctx.strokeStyle='#afe0ffa0';ctx.stroke();ctx.restore()});
 if(preview?.length){for(let i=0;i<preview.length;i++){const p=preview[i];circle(p[0],p[1],i%4===0?2.55:1.7,preview.good?'#9dffe7':'#fdd69b');}}
 if(drag&&phase==='launch')line(drag.a.x,drag.a.y,drag.b.x,drag.b.y,'#a4ddff7a',2);
 flight.forEach(([x,y],i)=>circle(x,y,1+i/18,'#62ffe3'+Math.round(25+200*i/Math.max(1,flight.length)).toString(16).padStart(2,'0')));
 const p=shot||{x:w.start[0],y:w.start[1]};jet(p.x,p.y,shot?Math.atan2(shot.vy,shot.vx):-Math.PI/2);
 if(!shot&&!drag)text('↓  PULL BACK',p.x,p.y+43,12,'#9fb6de');
}
function meter(name,v,max,x,col){text(name+' '+Math.round(v),x,47,11,col,'left');ctx.fillStyle='#252d50';ctx.fillRect(x,56,75,5);ctx.fillStyle=col;ctx.fillRect(x,56,75*clamp(v/max,0,1),5);}
function plotEntry(){const e=entry;const gradient=ctx.createLinearGradient(0,65,0,650);gradient.addColorStop(0,'#0c1230');gradient.addColorStop(1,'#521e4c');ctx.fillStyle=gradient;ctx.fillRect(0,68,W,H);
 ctx.beginPath();for(let side of [-1,1]) for(let i=0;i<=29;i++){const j=side===-1?i:29-i,y=570-j*16,x=C.corridor(w,e.t+(350-y)/170)+side*w.corridor/2;if(!i&&side===-1)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.closePath();ctx.fillStyle='#6cf4e51f';ctx.fill();ctx.strokeStyle='#7dffe3a0';ctx.lineWidth=1.5;ctx.stroke();
 for(const o of e.obs){const y=350-(o.t-e.t)*170;if(o.hit||y<82||y>590)continue;ctx.save();ctx.translate(o.x,y);ctx.rotate(o.t+(save.motion?0:e.t));ctx.fillStyle='#a18ac2';ctx.fillRect(-o.r*.62,-o.r*.62,o.r*1.24,o.r*1.24);ctx.strokeStyle='#e8cbff';ctx.strokeRect(-o.r*.62,-o.r*.62,o.r*1.24,o.r*1.24);ctx.restore();}
 const bank=(keys.right?1:0)-(keys.left?1:0);for(let i=1;i<13;i++){let t=i/18,x=clamp(e.x+(e.vx*.24+bank*82*t)*t+e.vx*t*.48,28,372);circle(x,350-t*180,1.9,'#b2ffe9')}
 jet(e.x,350,-Math.PI/2+e.vx*.005,true);text('SAFE ENTRY CORRIDOR',200,624,11,'#a8ffe5');meter('SPEED',e.speed,115,20,'#9dfbff');meter('ANGLE',e.angle,42,115,'#f3c7ff');meter('HEAT',e.heat,100,210,'#ffb589');meter('HULL',e.hull,100,305,'#b4ffb0');
}
function curve(start,end,t,big,draw=false){const mx=(start.x+end.x)/2+(start.y-end.y)*.18,my=(start.y+end.y)/2-(big?99:63);if(draw){ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.quadraticCurveTo(mx,my,end.x,end.y);ctx.stroke();}return {x:(1-t)**2*start.x+2*(1-t)*t*mx+t*t*end.x,y:(1-t)**2*start.y+2*(1-t)*t*my+t*t*end.y};}
function plotAttack(){const a=attack,r=rot(), p=orbitShip();
 if(phase==='report'&&a.core&&a.kills/a.cities.length>=.88&&a.scene>.13){
 const d=save.motion?17:Math.min(a.scene*18,31);
 for(const sign of [-1,1]){ctx.save();ctx.translate(sign*d,sign*d*.38);ctx.beginPath();
 const seam=[[174,140],[217,219],[186,282],[225,335],[193,395],[237,467]];
 ctx.moveTo(...seam[0]);for(const pt of seam.slice(1))ctx.lineTo(...pt);ctx.lineTo(sign<0?0:400,467);ctx.lineTo(sign<0?0:400,140);ctx.closePath();ctx.clip();
 planet(200,305,142,w.color);for(const q of a.cities){const z=C.project(q.lon,q.lat,r);if(z.z>0)circle(z.x,z.y,3,q.alive?w.light:'#ff855b');}ctx.restore();
 for(let i=1;i<seam.length;i++){const f=seam[i-1],g=seam[i];line(f[0]+sign*d,f[1]+sign*d*.38,g[0]+sign*d,g[1]+sign*d*.38,'#ffc688',2);}
 }return;
 }
 glow(200,305,170,w.color+'81');planet(200,305,142,w.color);
 ctx.save();ctx.beginPath();ctx.arc(200,305,142,0,TAU);ctx.clip();
 for(let band=-4;band<=4;band++){ctx.beginPath();for(let i=0;i<=28;i++){const l=-Math.PI/2+i*Math.PI/28-r, pos=C.project(l,band*.25+Math.sin(l*3+band)*.06,r);if(i)ctx.lineTo(pos.x,pos.y);else ctx.moveTo(pos.x,pos.y);}ctx.strokeStyle='#a0c6fc43';ctx.lineWidth=1;ctx.stroke();}
 for(const c of a.cities){const v=C.project(c.lon,c.lat,r);if(v.z<0)continue;const q=2+c.h*4*v.z;if(c.alive){glow(v.x,v.y,q*4,w.light+'aa');ctx.fillStyle=w.light;if(w.kind==='robotic')ctx.fillRect(v.x-q/2,v.y-q/2,q,q);else if(w.kind==='crystalline'){ctx.save();ctx.translate(v.x,v.y);ctx.rotate(Math.PI/4);ctx.fillRect(-q/2,-q/2,q,q);ctx.restore();}else{circle(v.x,v.y,q,w.light);circle(v.x,v.y,q*.44,'#513b68');}}else{circle(v.x,v.y,4+v.z*3,'#16162d','#ee80617a',1);}}
 for(const o of a.rings){const v=C.project(o.lon,o.lat,r);if(v.z<0)continue;const size=6+o.t*(o.big?138:53);ctx.globalAlpha=clamp(1-o.t/(o.big?2.4:1.15),0,1);circle(v.x,v.y,size,null,o.big?'#fff396':'#ffb682',o.big?4:2);circle(v.x,v.y,size*.7,null,'#ff765e',2);if(o.big)for(let i=0;i<7;i++){let z=i*TAU/7, x=v.x+size*Math.cos(z),y=v.y+size*Math.sin(z);line(v.x,v.y,(v.x+x)/2+7,(v.y+y)/2-5,'#ffe7a0',2);line((v.x+x)/2+7,(v.y+y)/2-5,x,y,'#ff875a');}ctx.globalAlpha=1;}
 ctx.restore();
 if(phase==='report'&&a.core&&a.kills/a.cities.length>=.88){ctx.beginPath();ctx.moveTo(170,167);ctx.lineTo(214,224);ctx.lineTo(181,283);ctx.lineTo(228,337);ctx.lineTo(197,396);ctx.lineTo(241,440);ctx.strokeStyle='#fff4ac';ctx.lineWidth=4;ctx.shadowBlur=19;ctx.shadowColor='#ff8b48';ctx.stroke();ctx.shadowBlur=0;}
 if(panel==='report')return;
 ctx.beginPath();ctx.ellipse(200,305,171,189,0,0,TAU);ctx.strokeStyle='#8effeb4a';ctx.setLineDash([3,7]);ctx.stroke();ctx.setLineDash([]);
 jet(p.x,p.y,Math.atan2((p.x-200)*1.12,-(p.y-305)));
 const b=target(aim);if(b&&a.t<4*w.pass&&a.clearedAt===null){const dest=C.project(b.lon,b.lat,r+w.spin*b.delay);const big=a.pass===4&&!a.core;ctx.strokeStyle=big?'#ffe16d':'#a6ffe8';ctx.lineWidth=1.5;ctx.setLineDash([4,5]);curve(p,dest,0,big,true);ctx.setLineDash([]);circle(dest.x,dest.y,big?37:17,null,ctx.strokeStyle,1.4);circle(dest.x,dest.y,3,ctx.strokeStyle);}
 for(const s of a.pending){const dest=C.project(s.lon,s.lat,r+w.spin*Math.max(0,s.delay-s.age)),pt=curve(s.origin,dest,clamp(s.age/s.delay,0,1),s.big);glow(pt.x,pt.y,s.big?31:13,s.big?'#ffdf69':'#81fff3');circle(pt.x,pt.y,s.big?8:3,'#fff9d1');}
 text('PASS '+a.pass+' / 4',20,46,16,'#b5fff0','left');text(a.shots+' FIRED · ∞ AMMO',380,46,13,'#eff6ff','right');
 ctx.fillStyle='#283d63';ctx.fillRect(20,61,360,5);ctx.fillStyle=a.pass===4?'#ffdc74':'#84ffed';ctx.fillRect(20,61,360*clamp(a.pass-a.t/w.pass,0,1),5);
 text(a.pass===4&&!a.core?'COREBREAKER READY':a.kills+' / '+a.cities.length+' CLUSTERS DOWN',200,562,14,a.pass===4?'#ffe290':'#a6ffe8');
}
function draw(){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#080b1d';ctx.fillRect(0,0,cw,ch);ctx.setTransform(scale,0,0,scale,ox,oy);ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
 let g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#151839');g.addColorStop(.55,'#0a1026');g.addColorStop(1,'#171137');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);for(const [x,y,r,a] of stars){ctx.globalAlpha=a;circle(x,y,r,'#bcd5ff')}ctx.globalAlpha=1;
 if(shake>.2&&!save.motion)ctx.translate(Math.sin(time*115)*shake,Math.cos(time*97)*shake);
 if(phase==='launch')plotLaunch();else if(phase==='entry'||phase==='report'&&!attack){if(entry)plotEntry();}else if(attack)plotAttack();
 for(const p of fx){ctx.globalAlpha=Math.min(1,p.t*1.6);circle(p.x,p.y,p.size,p.color);}ctx.globalAlpha=1;
 if(fade>0&&!save.motion){ctx.fillStyle='rgba(190,220,255,'+fade*.8+')';ctx.fillRect(0,0,W,H);}ctx.restore();}
function point(e){const b=cv.getBoundingClientRect();return {x:((e.clientX-b.left)*dpr-ox)/scale,y:((e.clientY-b.top)*dpr-oy)/scale}}
function predict(dx,dy){const v=C.launch(dx,dy);if(!v){preview=null;return;}const s=C.ship(w,v),p=[];for(let i=0;i<630;i++){const r=C.fly(s,w);if(i%8===0)p.push([s.x,s.y]);if(r){p.good=r==='orbit';break;}}preview=p;}
function release(v){if(!v||shot)return;shot=C.ship(w,v);shots++;tone(240,630,.24);buzz(14);hint('Shot '+shots+' · Reach the ring without hitting a gravity well.');}
cv.addEventListener('pointerdown',e=>{if(panel||drag||e.button!==0)return;const p=point(e);if(phase==='launch'&&shot||phase!=='launch'&&phase!=='attack')return;cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,a:p,b:p};if(phase==='attack')aim=p;});
cv.addEventListener('pointermove',e=>{const p=point(e);if(!panel&&phase==='attack'&&(!drag||drag.id===e.pointerId))aim=p;if(!drag||drag.id!==e.pointerId)return;drag.b=p;if(phase==='launch')predict(drag.a.x-p.x,drag.a.y-p.y);});
cv.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const p=point(e),a=drag.a;drag=null;preview=null;if(panel)return;if(phase==='launch')release(C.launch(a.x-p.x,a.y-p.y));if(phase==='attack')fire(p);});
for(const evt of ['pointercancel','lostpointercapture'])cv.addEventListener(evt,e=>{if(drag?.id===e.pointerId){drag=null;preview=null}});
for(const id of ['left','right','brake','dive']){const b=$(id);b.addEventListener('pointerdown',e=>{if(panel)return;b.setPointerCapture(e.pointerId);held.set(e.pointerId,id);keys[id]=true;});for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,e=>{if(held.get(e.pointerId)===id){held.delete(e.pointerId);keys[id]=[...held.values()].includes(id);}});b.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();keys[id]=true;}});b.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){keys[id]=false;}});}
function togglePause(){if(panel==='pause')close();else if(!panel)show('pause','FLIGHT PAUSED','Catch your breath','Your mission is frozen until you resume.','Resume',close);}
$('pause').onclick=togglePause;$('action').onclick=()=>{tone(310,540,.14);nextAction?.()};$('restart').onclick=()=>start(idx);
$('sound').onclick=()=>{save.sound=!save.sound;persist();hud();tone(430,680,.16)};
$('motion').onclick=()=>{save.motion=!save.motion;persist();hud()};
$('assist').onclick=()=>{save.assist=!save.assist;persist();hud()};
$('reset').onclick=()=>{if(!resetArmed){resetArmed=true;label('reset','Confirm clear local progress');return;}const {sound,motion,assist}=save;save={...initial(),sound,motion,assist};persist();start(0);title()};
let ang=-Math.PI/2,power=90;
const keymap={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'brake',w:'brake',ArrowDown:'dive',s:'dive'};
addEventListener('keydown',e=>{if(e.key==='Escape'){togglePause();return;}if(panel||e.target.tagName==='BUTTON')return;
 const k=keymap[e.key];
 if(!k&&e.code!=='Space')return;e.preventDefault();
 if(phase==='entry'&&k)keys[k]=true;
 if(phase==='launch'&&!shot){if(e.code==='Space'&&!e.repeat){preview=null;release(C.launch(Math.cos(ang)*power,Math.sin(ang)*power));return;}if(k==='left')ang-=.075;if(k==='right')ang+=.075;if(k==='brake')power=clamp(power+5,15,126);if(k==='dive')power=clamp(power-5,15,126);predict(Math.cos(ang)*power,Math.sin(ang)*power);}
 if(phase==='attack'){if(k==='left')aim.x-=9;if(k==='right')aim.x+=9;if(k==='brake')aim.y-=9;if(k==='dive')aim.y+=9;aim.x=clamp(aim.x,61,339);aim.y=clamp(aim.y,166,444);if(e.code==='Space'&&!e.repeat)fire(aim);}
});
addEventListener('keyup',e=>{if(keymap[e.key])keys[keymap[e.key]]=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(!panel)togglePause();}});
function title(){w=worlds[idx];show('title','THREE-STAGE ARCADE CAMPAIGN','Orbital Games','Slingshot into orbit, ride the plasma through reentry, and take on three fantastical worlds. Your progress stays on this device.',idx?'Continue campaign':'Launch campaign',()=>start(idx));hint('Touch or mouse · Arrow keys + Space · Esc pauses');}
let last=performance.now(),acc=0,ui=0;function loop(now){acc+=Math.min(.07,(now-last)/1000);last=now;while(acc>=DT){update();acc-=DT;}draw();if(now-ui>100){hud();ui=now;}requestAnimationFrame(loop);}
title();requestAnimationFrame(loop);

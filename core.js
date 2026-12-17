'use strict';
// Hash, seeded RNG, pull/release, and softened gravity adapted from Finger Flick Orbital Slingshot.
    function hashString(str) {
      let h = 2166136261 >>> 0;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return h >>> 0;
    }

      function makeRng(seed) {
        let a = seed >>> 0;
        return function() {
          a |= 0; a = a + 0x6D2B79F5 | 0;
          let t = Math.imul(a ^ a >>> 15, 1 | a);
          t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
          return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
      }
const C=(()=>{
const W=400,H=650,DT=1/120,TAU=2*Math.PI, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), len=Math.hypot;
const worlds=[
 {name:'Vesper Hive',kind:'insectoid',color:'#9863ff',light:'#ffd36d',seed:'vesper',start:[200,538],target:[200,133],wells:[[106,330,33,6500]],corridor:102,pass:9,spin:.39},
 {name:'Ferrum Nine',kind:'robotic',color:'#2e95e3',light:'#74ffe3',seed:'ferrum',start:[133,538],target:[265,132],wells:[[168,353,34,10800],[304,252,26,6500]],corridor:87,pass:8,spin:.46},
 {name:'Prism Crown',kind:'crystalline',color:'#d34a91',light:'#b9edff',seed:'prism',start:[243,539],target:[129,134],wells:[[287,454,24,4500],[125,326,30,9500],[295,259,37,12000]],corridor:73,pass:7.6,spin:.54}
];
function launch(dx,dy){let d=len(dx,dy);if(d<10)return null;let speed=Math.min(d,126)*4.1;return {vx:dx/d*speed,vy:dy/d*speed};}
function fly(s,w){let ax=0,ay=0;
 for(const [x,y,r,m] of [...w.wells,[...w.target,25,14500]]){
 const dx=x-s.x,dy=y-s.y,q=dx*dx+dy*dy,d=Math.sqrt(q)||1;
 const f=m*38/Math.max(q,r*r*1.1);ax+=dx/d*f;ay+=dy/d*f;
 }
 s.vx+=ax*DT;s.vy+=ay*DT;s.x+=s.vx*DT;s.y+=s.vy*DT;s.t+=DT;
 w.wells.forEach(([x,y,r],i)=>{if(len(x-s.x,y-s.y)<r*2.25)s.grazed|=1<<i});
 if(w.wells.some(([x,y,r])=>len(x-s.x,y-s.y)<r+5))return 'impact';
 const dist=len(s.x-w.target[0],s.y-w.target[1]);
 if(dist<26) return 'impact';
 if(dist<57 && s.t>.45)return 'orbit'; // arcade orbit-insertion autopilot
 if(s.x<-45||s.x>445||s.y<-65||s.y>705||s.t>9)return 'lost';
 return '';
}
const ship=(w,v={vx:0,vy:0})=>({x:w.start[0],y:w.start[1],...v,t:0,grazed:0});
function corridor(w,t){return 200+Math.sin(t*.78)*w.corridor*.52+Math.sin(t*1.68)*10;}
function entry(w){let rng=makeRng(hashString(w.seed+'debris')), obs=[];for(let i=0;i<9;i++)obs.push({t:1.45+i*.64,x:92+rng()*216,r:11+rng()*8,hit:false});
 return {t:0,x:200,vx:0,angle:14,speed:77,heat:6,hull:100,quality:0,obs};}
function descend(e,w,keys,assist){e.t+=DT;
 const bank=(keys.right?1:0)-(keys.left?1:0);
 e.vx+=(105*bank-e.vx)*DT*4;
 e.x=clamp(e.x+e.vx*DT,28,372);
 e.angle=clamp(e.angle+((keys.dive?14:0)-(keys.brake?10:0)+(14-e.angle)*(assist?.32:.10))*DT,0,42);
 e.speed=clamp(e.speed+((keys.dive?13:0)-(keys.brake?24:0)-2+(e.angle-14)*.33)*DT,28,115);
 const off=Math.abs(e.x-corridor(w,e.t)), safe=off<w.corridor/2;
 e.heat=clamp(e.heat+((e.angle-15)*1.45+(e.speed-60)*.16+(safe?-4:7))*DT,0,115);
 if(!safe)e.hull-=DT*(assist?6:10);else e.quality+=DT;
 for(const o of e.obs)if(!o.hit&&Math.abs(e.t-o.t)<.11&&Math.abs(e.x-o.x)<o.r+10){o.hit=true;e.hull-=assist?15:23;e.heat+=7}
 if(e.heat>=100||e.angle>34)return 'Burned up';
 if(e.t>1&&e.angle<3)return 'Skipped out';
 if(e.hull<=0)return 'Hull lost';
 if(e.t>=7.5)return e.angle<7?'Skipped out':e.angle>25||e.speed>102?'Burned up':'entry';
 return '';
}
function galaxy(w){const random=makeRng(hashString(w.seed+'cities'));
 return Array.from({length:36},(_,i)=>({lon:(i/36)*TAU+(random()-.5)*.22,lat:(random()-.5)*2.25,h:.55+random()*.45,alive:true}));}
function project(lon,lat,rot,r=142){return {x:200+r*Math.cos(lat)*Math.sin(lon+rot),y:305-r*Math.sin(lat),z:Math.cos(lat)*Math.cos(lon+rot)};}
function landing(x,y,rot,spin,delay){let nx=(x-200)/142,ny=(305-y)/142;
 if(nx*nx+ny*ny>.994)return null;
 const lat=Math.asin(ny),lon=Math.asin(clamp(nx/Math.cos(lat),-1,1))-rot-delay*spin;return {lon,lat};}
function blast(cities,at,r){let count=0,chain=0;const hit=(a,b)=>Math.acos(clamp(Math.sin(a.lat)*Math.sin(b.lat)+Math.cos(a.lat)*Math.cos(b.lat)*Math.cos(a.lon-b.lon),-1,1));const near=[];
 for(const c of cities)if(c.alive&&hit(c,at)<r){c.alive=false;count++;near.push(c)}
 for(const c of cities)if(c.alive&&near.some(n=>hit(c,n)<.20)){c.alive=false;count++;chain++}
 return {count,chain};}
return {W,H,DT,TAU,clamp,worlds,launch,fly,ship,corridor,entry,descend,galaxy,project,landing,blast};
})();
if(typeof module!=='undefined')module.exports=C;

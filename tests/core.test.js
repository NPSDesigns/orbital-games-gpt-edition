'use strict';
const assert=require('node:assert/strict'), C=require('../core');
const steps=(fn,n=1200)=>{for(let i=0;i<n;i++){const r=fn();if(r)return r;}return ''};
assert.equal(C.launch(2,2),null);
assert.ok(Math.abs(Math.hypot(...Object.values(C.launch(0,-999)))-126*4.1)<1e-8);
for(const [i,w] of C.worlds.entries()){
 const a=[-1.69,-1.15,-1.87][i],p=121;
 const s=C.ship(w,C.launch(Math.cos(a)*p,Math.sin(a)*p));
 assert.equal(steps(()=>C.fly(s,w)),'orbit');assert.ok(s.grazed);
 const e=C.entry(w);assert.equal(steps(()=>C.descend(e,w,{},true)),'entry');
 assert.ok(e.hull<100&&e.hull>0);
 const up=C.entry(w),down=C.entry(w);
 assert.equal(steps(()=>C.descend(up,w,{dive:true},false)),'Burned up');
 assert.equal(steps(()=>C.descend(down,w,{brake:true},false)),'Skipped out');
 const loss=C.entry(w);loss.hull=1;loss.x=30;assert.equal(steps(()=>C.descend(loss,w,{},false)),'Hull lost');
 const cities=C.galaxy(w);assert.deepEqual(cities,C.galaxy(w));
 assert.equal(C.landing(0,0,0,w.spin,.4),null);
 const location=C.landing(211,305,.3,w.spin,.46), projected=C.project(location.lon,location.lat,.3+w.spin*.46);
 assert.ok(Math.abs(projected.x-211)<1e-8);
 const aim={lon:cities[0].lon,lat:cities[0].lat};
 assert.ok(C.blast(cities,aim,.73).count>0);assert.equal(C.blast(cities,aim,.73).count,0);
}
const w=C.worlds[0],impact=C.ship(w,{vx:-190,vy:-415});
assert.equal(steps(()=>C.fly(impact,w)),'impact');
const miss=C.ship(w,{vx:0,vy:510});assert.equal(steps(()=>C.fly(miss,w)),'lost');
console.log('Core assertions passed: orbit routes, collision, exit, all entry outcomes, seeded cities, rotated landing, and persistent damage.');

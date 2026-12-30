'use strict';
// Vary individual jump / record button times around a known route. Do not
// interpret the count as an estimate of what real players can do.
const assert=require('node:assert/strict');
const g=require('../source/post.js')(require('../inputs/route.json'));
const runs=require('./keys.json').runs;
let seed=423641;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const results={seed,cases:[],totals:{attempts:0,signed:0,missed:0},signedWithFewerStamps:0};
for(let i=0;i<runs.length;i++){
 const route=runs[i].flatMap(([n,b])=>Array(n).fill(b));
 const triggers=route.map((b,k)=>b&12?k:-1).filter(k=>k>=0);
 function outcome(changes){
   const m=g.begin(i),input=route.map(b=>b&3);
   for(const t of triggers)input[Math.max(0,t+changes[t])]|=route[t]&12;
   for(const b of input){g.step(m,b);if(m.falls||m.phase==='signed')break}
   return {sent:m.phase==='signed',count:g.sealCount(m)}
 }
 for(const spread of [3,6,10]){
   let signed=0;
   for(let trial=0;trial<200;trial++){
     const changes={};
     for(const t of triggers)changes[t]=Math.floor(random()*(2*spread+1))-spread;
     const o=outcome(changes);
     signed+=Number(o.sent);
     if(o.sent&&o.count<3)results.signedWithFewerStamps++;
   }
   if(spread<=6)assert.equal(signed,200);
   results.cases.push({station:i+1,spread,attempts:200,signed});
   results.totals.attempts+=200;results.totals.signed+=signed;results.totals.missed+=200-signed;
 }
}
console.log(JSON.stringify(results,null,2));

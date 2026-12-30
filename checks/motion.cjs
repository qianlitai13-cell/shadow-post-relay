'use strict';
const assert=require('node:assert/strict');
const S=require('../inputs/route.json'), make=require('../source/post.js'),g=make(S),{runs,negative}=require('./keys.json');
const flatten=c=>c.flatMap(([n,k])=>Array(n).fill(k));
const act=(m,n,k)=>{for(let i=0;i<n;i++)g.step(m,k)};
const state=m=>[m.p.x,m.p.y,m.p.vx,m.p.vy,m.p.floor,m.p.grace,m.p.hold,m.seals,m.pressAge,m.serial,m.falls,m.phase];
const result={tickHz:S.clockHz,rates:[30,60,120],runs:[],negative:[],agreementTicks:0};
const id=(i,m)=>i+':'+m.room.name;
for(let i=0;i<3;i++){
  const buttons=flatten(runs[i]),base=g.begin(i),seq=[],events=[];
  for(const b of buttons){
    g.step(base,b);seq.push(state(base));
    if(base.effects.length)events.push({tick:seq.length,x:+base.p.x.toFixed(3),feet:+base.p.y.toFixed(3),floor:base.p.floor,event:[...base.effects]});
    if(base.phase==='signed')break;
  }
  assert.equal(base.phase,'signed',id(i,base));assert.equal(base.falls,0);assert.equal(g.sealCount(base),3);
  assert.equal(seq.length,[403,538,634][i]);assert.equal(base.moves,[4,4,5][i]);
  if(i)assert.ok(base.echo&&g.stampPlate(base.room,base.ghost));
  const s={name:base.room.name,ticks:seq.length,stamps:g.sealCount(base),jumps:base.moves,
    fallbacks:base.falls,echoFrames:base.echo?.length||0,events,frameCounts:[]};
  for(const hz of [...result.rates,0]){
    let j=0,frames=0,m=g.begin(i);
    while(m.phase==='active'&&j<buttons.length){
      const chunk=hz===0?[10,25,33,7,4,44,19,11,8][frames%9]:1000/hz;
      frames++;
      g.advance(m,chunk,()=>buttons[j++],o=>{
        assert.deepEqual(state(o),seq[j-1],'divergence '+i+' hz '+hz+' tick '+j);
        result.agreementTicks++;
      });
    }
    assert.equal(j,seq.length);s.frameCounts.push({hz:hz||'variable',frames});
    assert.equal(m.phase,'signed');
  }
  result.runs.push(s);
  let m=g.begin(i);
  for(const b of flatten(negative[i])){g.step(m,b);if(m.falls)break}
  assert.equal(m.phase,'active');assert.equal(m.falls,1);assert.equal(m.p.x,m.room.point[0]);
  assert.equal(m.ghost,null);assert.equal(m.pressAge,-1);
  result.negative.push({name:m.room.name,falls:m.falls,finish:m.phase,respawn:m.p.x});
}
// Isolated mechanics. No positions are injected into the three positive runs.
const trial=()=>g.begin(0);
{
  let m=trial(),peak=m.p.y,touch=0;
  const start=m.p.y;
  g.step(m,4);
  while(m.p.floor<0&&touch<154){peak=Math.min(peak,m.p.y);act(m,1,4);touch++}
  assert.equal(m.moves,1);assert.equal(m.p.floor,0);
  const a=S.gravity,j=S.jump,h=1/S.clockHz;
  const n=Math.floor(j/(a*h));
  const theory=n*j*h-.5*a*h*h*n*(n+1);
  const arc=m.room.point[1]-peak;
  assert.ok(Math.abs(arc-theory)<1e-9);
  assert.equal(touch+1,Math.ceil(2*j/(a*h)-1));
  result.jump={apexTick:n,lift:arc,formula:theory,landingTick:touch+1,start};
}
{
  const runOff=()=>{const m=trial();for(let i=0;i<120&&m.p.floor>=0;i++)g.step(m,2);return m};
  for(const wait of [0,1,10,11,12,13,20]){
    let m=runOff();act(m,wait,2);act(m,1,6);
    assert.equal(m.moves,Number(wait<S.grace),'grace boundary '+wait);
  }
  for(let n of [12,13,14,15,16]){
    let m=trial();act(m,1,4);act(m,result.jump.landingTick-n-1,0);
    g.step(m,4);act(m,n,0);
    assert.equal(m.moves,1+Number(n<S.buffer),'buffer boundary '+n);
  }
  let m=trial();act(m,80,3);assert.equal(m.p.vx,0);assert.equal(m.p.x,m.room.point[0]);
  act(m,123,1);assert.equal(m.p.x,S.bodyWidth/2);
  const pl=m.room.ledges[1];
  Object.assign(m.p,{x:375,y:pl[3]+12,vy:-510,floor:-1});
  act(m,10,0);assert.ok(m.p.y<pl[3]&&m.p.floor===-1);
  act(m,82,0);assert.equal(m.p.y,pl[3]);assert.equal(m.p.floor,1);
  Object.assign(m.p,{x:375,y:pl[3]-1,vy:S.terminal,floor:-1});
  act(m,1,0);assert.equal(m.p.floor,1);
  result.edges={grace:S.grace,buffer:S.buffer,oneWay:true,fastLanding:true};
}
{
  let m=g.begin(2);const commands=flatten(runs[2]);
  act(m,1,8);assert.equal(m.echo,null);assert.ok(m.effects.includes('need-plate'));
  const original=[];
  for(const b of commands){g.step(m,b);if(m.echo)break;
    original.push([m.p.x,m.p.y,m.p.dir,m.p.vx,m.p.vy,m.p.stride,m.p.floor])}
  assert.ok(m.echo.length>100);assert.deepEqual(m.echo.slice(1),original.slice(0,m.echo.length-1));
  const frozen=m.echo.map(f=>f.slice());
  for(let t=1;t<m.echo.length;t++){
    g.step(m,0);assert.deepEqual(m.ghost,m.echo[t]);
    if(t===42){
      const before=JSON.stringify(m);m.paused=true;g.advance(m,730,()=>2);m.paused=false;
      assert.equal(JSON.stringify(m),before)
    }
  }
  const planks=m.room.ledges.slice(-2);
  assert.equal(m.pressAge,0);let active=[0,0],together=0;
  for(let i=0;i<2*S.pulsePeriod;i++){
    let [a,b]=planks.map(t=>g.solid(m,t));
    const u=i%498;
    assert.equal(a,u>=0&&u<254);assert.equal(b,u>=100&&u<381);
    active[0]+=+a;active[1]+=+b;together+=Number(a&&b);g.step(m,0)
  }
  assert.deepEqual(active,[508,562]);assert.equal(together,308);
  const keep=m.seals;
  for(let t=0;t<200&&!m.falls;t++)g.step(m,2);
  assert.equal(m.falls,1);assert.equal(m.seals,keep);assert.deepEqual(m.echo,frozen);
  assert.equal(m.frames,0);assert.equal(m.ghost,m.echo[0]);
  assert.equal(m.p.x,m.room.point[0]);
  result.relay={period:S.pulsePeriod,activePerCycle:active.map(n=>n/2),overlapPerCycle:together/2,restart:true,pause:true};
  const m2=g.begin(1);
  act(m2,2,1);act(m2,S.recordCap+131,0);
  for(const b of flatten(runs[1])){g.step(m2,b);if(m2.echo)break}
  assert.ok(m2.echo&&m2.echo.length<=S.recordCap+1);assert.ok(g.stampPlate(m2.room,m2.echo.at(-1)));
  act(m2,1800,0);assert.equal(g.solid(m2,m2.room.ledges[4]),true);
  result.rollingCap=S.recordCap;
}
// Even a late departure with the full grace window cannot span the ravine directly.
for(let n of [1,2]){
  let probes=0;
  for(let wait=0;wait<=89;wait++){
    const m=g.begin(n);act(m,wait,2);act(m,1,6);
    for(let k=0;k<165&&!m.falls;k++){
      g.step(m,2);
      assert.ok(m.p.floor!==3&&!(n===1&&m.p.floor===2));assert.equal(m.phase,'active');
    }
    assert.ok(m.falls>0);probes++;
  }
  result.negative[n].noEchoAttempts=probes;
}
// Collecting the middle seal is optional. Counts below are one-based.
{
 const jumpSteps=[24,114,193,307],m=g.begin(0);
 let step=0;
 while(m.phase==='active'&&step<450){step++;g.step(m,jumpSteps.includes(step)?6:2)}
 assert.equal(m.phase,'signed');assert.equal(m.falls,0);assert.equal(m.seals,5);assert.equal(g.sealCount(m),2);
 result.optional={station:1,jumpSteps,rightThroughout:true,deliveredAt:step,seals:g.sealCount(m),mask:m.seals};
}
console.log(JSON.stringify(result,null,2));

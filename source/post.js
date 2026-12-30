'use strict';
// All dimensions are world units. A courier is located by the midpoint of the soles.
// Time is always an integer count of 1/120 s. No wall clock or draw code in this module.
function mountainPost(spec){
  const C=spec, dt=1/C.clockHz, half=C.bodyWidth/2;
  const L=1,R=2,J=4,X=8;
  const approach=(v,t,a)=>v<t?Math.min(v+a,t):Math.max(v-a,t);
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const mark=p=>[p.x,p.y,p.dir,p.vx,p.vy,p.stride,p.floor];
  function begin(index){
    if(!Number.isInteger(index)||!C.rooms[index])throw Error('路线编号超出范围');
    const m={index, room:C.rooms[index],moves:0,frames:0,phase:'active',scarves:0,
      elapsed:0,seals:0,falls:0,pressAge:-1,echo:null,ghost:null,trail:null,last:0,started:false,
      effects:[],paused:false,clockCarry:0,serial:0};
    stand(m);
    return m;
  }
  function stand(m){
    const [x,y]=m.room.point;
    m.p={x,y,vx:0,vy:0,dir:m.index?-1:1,floor:0,grace:C.grace,hold:0,stride:0};
    m.frames=0;m.pressAge=-1;m.started=!!m.echo;
    m.ghost=m.echo?m.echo[0]:null;
    m.record=[mark(m.p)];m.oldest=0;m.recording=false;m.serial++;
  }
  function pack(m,frame){
    if(m.record.length<C.recordCap+1)m.record.push(frame);
    else{m.record[m.oldest]=frame;m.oldest=(m.oldest+1)%m.record.length}
  }
  function stampPlate(room,frame){
    const j=room.plate;
    return !!(j&&frame&&frame[6]>=0&&frame[0]>=j[0]&&frame[0]<=j[1]&&Math.abs(frame[1]-j[2])<1e-5);
  }
  function canEcho(m){return m.phase==='active'&&stampPlate(m.room,mark(m.p))}
  function pulse(m){
    return m.pressAge<0?-1:m.pressAge%C.pulsePeriod;
  }
  function solid(m,plank){
    if(plank.length===4)return true;
    const t=pulse(m);
    return t>=0&&(plank[5]===0||(t>=plank[4]&&t<plank[5]));
  }
  function weight(m){
    const down=canEcho(m)||stampPlate(m.room,m.ghost);
    const previous=m.pressAge;
    m.pressAge=down?previous+1:-1;
    if(down&&previous===-1)m.effects.push('plate');
    if(m.index===2&&m.pressAge>=0&&[0,100].includes(pulse(m)))m.effects.push('bell');
  }
  function leave(m){
    if(!canEcho(m)){m.effects.push('need-plate');return false}
    // Trim the final wait on the plate, not the approach. The last contact stays pressed.
    const t=m.record.slice(m.oldest).concat(m.record.slice(0,m.oldest));
    if(t.length===0||!stampPlate(m.room,t[t.length-1]))t.push(mark(m.p));
    while(t.length>1&&stampPlate(m.room,t[t.length-2]))t.pop();
    m.echo=t;m.scarves++;stand(m);
    m.effects.push('copy');return true;
  }
  function sealCount(m){return Number(!!(m.seals&1))+Number(!!(m.seals&2))+Number(!!(m.seals&4))}
  function horizontal(x,plank){return x+half>plank[1]+1&&x-half<plank[2]-1}
  function step(m,buttons){
    m.effects.length=0;
    if(m.paused||m.phase!=='active')return;
    const down=buttons&~m.last;m.last=buttons;
    if((down&X)&&m.room.plate&&leave(m))return;
    if(!m.started&&!(buttons&(L|R|J)))return;
    m.started=true;m.elapsed++;m.frames++;
    if(m.echo)m.ghost=m.echo[Math.min(m.frames,m.echo.length-1)];
    weight(m);
    const p=m.p;
    if(p.floor>=0){
      const on=m.room.ledges[p.floor];
      if(!solid(m,on))p.floor=-1;
    }
    const dir=Number(!!(buttons&R))-Number(!!(buttons&L));
    if(dir)p.dir=dir;
    p.vx=approach(p.vx,dir*C.run,dt*(dir?C.acceleration:C.brake));
    if(down&J)p.hold=C.buffer;
    if(p.floor!==-1)p.grace=C.grace;
    if(p.hold>0&&p.grace>0){
      p.vy=-C.jump;p.floor=-1;p.grace=0;p.hold=0;m.moves++;m.effects.push('leap');
    }
    if(p.hold>0)p.hold--;
    const preX=p.x,preY=p.y,was=p.floor;
    p.x=clamp(p.x+p.vx*dt,half,C.width-half);
    if(p.x===half&&p.vx<0||p.x===C.width-half&&p.vx>0)p.vx=0;
    p.vy=Math.min(C.terminal,p.vy+C.gravity*dt);
    const possible=preY+p.vy*dt;
    let at=Infinity,found=-1;
    // Only a downward crossing can catch a tread. Check at the interpolated point
    // so a falling courier cannot skip a narrow ledge between two ticks.
    if(p.vy>0){
      for(const ledge of m.room.ledges){
        const top=ledge[3];
        if(!solid(m,ledge)||preY>top+1e-7||possible<top-1e-7)continue;
        const fraction=clamp((top-preY)/(possible-preY),0,1);
        const x=was===ledge[0]?p.x:preX+(p.x-preX)*fraction;
        if(horizontal(x,ledge)&&fraction<at){at=fraction;found=ledge[0]}
      }
    }
    if(found>=0){
      if(was===-1&&p.vy>130)m.effects.push('land');
      p.floor=found;p.vy=0;p.y=m.room.ledges[found][3];p.grace=C.grace;
      p.stride=(p.stride+Math.abs(p.x-preX)*.063)%(Math.PI*2);
    }else{
      p.y=possible;p.floor=-1;
      if(was===-1)p.grace=Math.max(0,p.grace-1);
    }
    if(p.y>C.height+90){m.falls++;stand(m);m.effects.push('return');return}
    for(let i=0;i<m.room.seals.length;i++){
      const [x,y]=m.room.seals[i];
      if(!(m.seals&(1<<i))&&Math.hypot(p.x-x,p.y-C.bodyHeight*.6-y)<46){
        m.seals|=1<<i;m.effects.push('stamp'+i);
      }
    }
    if(m.room.plate){
      if(!m.recording&&(dir||p.vy||p.x!==m.room.point[0]))m.recording=true;
      if(m.recording)pack(m,mark(p));
    }
    const [gx,gy]=m.room.goal;
    if(p.floor>=0&&p.y===gy&&Math.abs(p.x-gx)<=42&&(!m.index||m.echo)){
      m.phase='signed';m.effects.push('signed');
    }
  }
  // Advance by elapsed milliseconds from the UI or a reproducible control track.
  // No dropping simulation steps in the model. On suspension the UI explicitly pauses.
  function advance(m,ms,getInput,afterTick=()=>{}){
    if(m.paused||m.phase!=='active')return;
    if(!Number.isFinite(ms)||ms<0||ms>2000)throw RangeError('不支持的时间步');
    m.clockCarry+=ms*C.clockHz;
    while(m.clockCarry>=1000-1e-7&&m.phase==='active'&&!m.paused){
      m.clockCarry-=1000;
      if(m.clockCarry<0)m.clockCarry=0;
      step(m,getInput());afterTick(m);
    }
  }
  return {begin,step,advance,solid,pulse,canEcho,sealCount,stampPlate,keys:{L,R,J,X}};
}
if(typeof module!=='undefined'&&module.exports)module.exports=mountainPost;

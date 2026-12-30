'use strict';
const {chromium}=require('playwright');
const {resolve,join}=require('node:path'),{pathToFileURL}=require('node:url');
const {mkdirSync,writeFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {runs,negative}=require('./keys.json');
const dest=resolve(process.argv[2]||'valley-test');
mkdirSync(dest,{recursive:true});
const trace={screens:[],evidence:[],steps:[],errors:[],network:[],touch:'Chromium simulated touch with pointer hold, not a physical phone'};
let url=pathToFileURL(resolve(__dirname,'../index.html')).href;
const check=(name,ok)=>{assert.ok(ok,name);trace.steps.push(name)};
const tick=(p,n)=>p.evaluate(n=>window.stepVideo(n),n);
const read=(p,id)=>p.locator('#'+id).textContent();
async function snap(p,label){
  await p.screenshot({path:join(dest,label+'.png'),fullPage:true});
  trace.evidence.push(label+'.png');
}
async function pageAt(b,width,height,fixed=true,touch=false){
  const p=await b.newPage({viewport:{width,height},hasTouch:touch,deviceScaleFactor:1,offline:true});
  p.setDefaultTimeout(5800);
  p.on('console',msg=>{if(msg.type()==='error')trace.errors.push(msg.text().slice(0,96))});
  p.on('pageerror',err=>trace.errors.push(err.message.slice(0,96)));
  p.on('request',req=>{if(!req.url().startsWith('file:'))trace.network.push(req.url().split(':')[0])});
  if(fixed)await p.addInitScript(()=>{
    // Supply only a deterministic presentation clock. No access to scene state.
    let stamp=0,id=0,batch=new Map();
    window.requestAnimationFrame=fn=>{batch.set(++id,fn);return id};
    window.cancelAnimationFrame=i=>batch.delete(i);
    window.stepVideo=n=>{
      do{
        const dt=Math.min(12,n);stamp+=dt*1000/120;n-=dt;
        const a=batch;batch=new Map();a.forEach(fn=>fn(stamp));
      }while(n>0);
    }
  });
  await p.goto(url);
  if(fixed)await tick(p,0);
  else await p.waitForFunction(()=>document.getElementById('state').textContent.length>0);
  check(width+' boot '+fixed,(await read(p,'stop'))==='风起台'&&await p.locator('#call').isDisabled());
  return p
}
async function inspect(p,label){
  const data=await p.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const range=document.documentElement;
    const controls=Array.from(document.querySelectorAll('main button')).map(n=>n.getBoundingClientRect());
    const clipped=controls.some(r=>r.left<-.5||r.right>innerWidth+.5||r.top<-.5||r.bottom>innerHeight+.5);
    const clash=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
    const collisions=[];
    for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++)if(clash(controls[i],controls[j]))collisions.push(i+'-'+j);
    for(const pair of [['#badge','#timeline'],['#timeline','#tally'],['#prompt','#rise'],['#prompt','#call'],['#prompt','#east'],['.brand','#legs'],['nav','#legs']])if(clash(...pair.map(rect)))collisions.push(pair.join('/'));
    const canvas=rect('#valley');
    const pixels=document.getElementById('valley').getContext('2d').getImageData(0,0,Math.floor(canvas.width),Math.floor(canvas.height)).data;
    const set=new Set();
    for(let i=0;i<pixels.length;i+=236)set.add((pixels[i]>>4)*256+(pixels[i+1]>>4)*16+(pixels[i+2]>>4));
    return {width:innerWidth,height:innerHeight,w:range.scrollWidth,h:range.scrollHeight,clipped,collisions,
      game:[canvas.width,canvas.height],sampledColours:set.size};
  });
  trace.screens.push({...data,label});
  const k=data.width+' '+label;
  check(k+' fits',data.w<=data.width+1&&data.h<=data.height+1&&!data.clipped);
  check(k+' readable controls '+data.collisions.join(','),data.collisions.length===0);
  check(k+' picture',data.sampledColours>46&&data.game[0]>265&&data.game[1]>210);
}
async function hit(p,id,touch=false){
  const d=await p.locator('#'+id).boundingBox();
  if(!d)throw Error('hidden '+id);
  const x=d.x+d.width/2,y=d.y+d.height/2;
  if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y);
}
async function run(p,chunks,touch=false,after=null){
  let prev=0,step=0;
  for(const [frames,buttons] of chunks){
    const turn=buttons&3;
    if(prev!==turn){
      if(touch){
        if(prev)await p.mouse.up();
        if(turn){
          const bb=await p.locator(turn===2?'#east':'#west').boundingBox();
          await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);
          await p.mouse.down();
        }
      }else{
        if(prev)await p.keyboard.up(prev===1?'ArrowLeft':'ArrowRight');
        if(turn)await p.keyboard.down(turn===1?'ArrowLeft':'ArrowRight');
      }
      prev=turn;
    }
    if(buttons&4){
      if(touch)await hit(p,'rise',true);else await p.keyboard.press('Space');
    }
    if(buttons&8){
      if(touch)await hit(p,'call',true);else await p.keyboard.press('x');
    }
    await tick(p,frames);
    if(after)await after(step,p);
    step++
  }
  if(prev){
    if(touch)await p.mouse.up();else await p.keyboard.up(prev===1?'ArrowLeft':'ArrowRight');
  }
}
async function full(b,mobile){
  const p=await pageAt(b,mobile?390:1440,mobile?844:900,true,mobile);
  const device=mobile?'phone':'desk';
  await inspect(p,'start');
  await snap(p,device+'-start');
  await hit(p,'help',mobile);check(device+' guide',(await read(p,'headline')).includes('指南'));
  await hit(p,'resume',mobile);await tick(p,0);
  await run(p,negative[0],mobile);
  check(device+' miss',/落空|崖边/.test(await read(p,'note')));
  await hit(p,'reset',mobile);await tick(p,0);
  await hit(p,'pauseBtn',mobile);
  check(device+' pause',await p.locator('#sheet').isVisible()&&await read(p,'headline')==='暂停投递');
  await hit(p,'resume',mobile);await tick(p,0);
  for(let i=0;i<3;i++){
    if(i===1){
      if(mobile)await hit(p,'call',true);else await p.keyboard.press('x');
      await tick(p,1);check(device+' plate required',(await read(p,'note')).includes('踏板'));
      await hit(p,'reset',mobile);await tick(p,0);
    }
    await run(p,runs[i],mobile,async(step,p)=>{
      if(i===1&&step===5){
        check(device+' echo started',await p.locator('#timeline').isVisible());
        await hit(p,'pauseBtn',mobile);
        const a=await p.locator('#timeline').getAttribute('style');
        await tick(p,700);
        check(device+' echo paused',a===await p.locator('#timeline').getAttribute('style'));
        await hit(p,'resume',mobile);await tick(p,0)
      }
      if(i===1&&step===6){
        check(device+' permanent bridge',(await read(p,'relay')).includes('压住'));
        await inspect(p,'echo');if(!mobile)await snap(p,'shadow');
      }
      if(i===2&&step===7)check(device+' relay active',(await read(p,'relay')).includes('周期'));
      if(i===2&&step===10){
        await inspect(p,'relay');await snap(p,device+'-relay')
      }
    });
    await tick(p,106);
    check(device+' station '+i+' receipt',await p.locator('#sheet').isVisible());
    const value=await read(p,'bodyText');
    check(device+' stamps '+i,value.includes(i===2?'9 / 9':'3 / 3')&&value.includes('跌落0 次'));
    if(i===2){
      check(device+' all letters',value.includes('13 次')&&(await read(p,'headline')).includes('三封信'));
      if(!mobile)await snap(p,'receipt')
    }
    await hit(p,'resume',mobile);await tick(p,0)
  }
  check(device+' fresh trip',(await read(p,'done'))==='0 / 3'&&await read(p,'stop')==='风起台'&&await p.locator('.found').count()===0);
  await p.close()
}
async function suite(b){
  await full(b,false);await full(b,true);
  for(const [w,h] of [[1366,768],[1024,768],[960,620],[820,1180],[768,1024],[744,965],[670,840],[844,390],[667,375],[568,320],[430,932],[375,667],[360,740],[320,568]]){
    const p=await pageAt(b,w,h,true,true);
    await inspect(p,'adjust');
    await run(p,runs[0],true);await tick(p,84);
    await hit(p,'resume',true);await tick(p,0);
    await run(p,runs[1].slice(0,7),true);
    check('stage 2 '+w,await p.locator('#timeline').isVisible());
    await inspect(p,'replay');
    if(w===320||w===844)await snap(p,'test-'+w);
    await p.close();
  }
  const live=await pageAt(b,1280,800,false,false);
  await live.keyboard.down('ArrowRight');
  await live.waitForFunction(()=>document.querySelector('#east').classList.contains('held'));
  await live.waitForTimeout(150);
  await live.keyboard.up('ArrowRight');
  await live.keyboard.press('Escape');
  check('escape pauses',await live.locator('#sheet').isVisible());
  await live.keyboard.press('Escape');await live.locator('#sheet').waitFor({state:'hidden'});
  await live.keyboard.press('r');
  check('live restart',await read(live,'done')==='0 / 3');
  await live.close();
  check('no runtime errors',!trace.errors.length);check('no off-page requests',!trace.network.length)
}
(async()=>{
  const b=await chromium.launch({headless:true});
  try{trace.chromium=b.version();await suite(b);trace.status='pass';console.log('pass',trace.steps.length)}
  finally{writeFileSync(join(dest,'play.json'),JSON.stringify(trace,null,2));await b.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})

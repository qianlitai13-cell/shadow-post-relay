'use strict';
(function delivery(){
  const by=id=>document.getElementById(id);
  const cfg=ROUTE;
  const game=mountainPost(cfg);
  const scene=paintValley(by('valley'),cfg,game);
  const sheet=by('sheet'),tally=Array.from(by('tally').children);
  const legs=Array.from(by('legs').children);
  const touch=new Map(),held=new Set();
  const bindings={ArrowLeft:1,KeyA:1,ArrowRight:2,KeyD:2,Space:4,ArrowUp:4,KeyW:4,KeyX:8};
  const controls=Array.from(document.querySelectorAll('[data-key]'));
  let m,last=null,queued=0,stages=[],notice='',until=0,wall=0,screen='',sentDelay=0;
  const write=(id,s)=>{let x=by(id);if(x.textContent!==s)x.textContent=s};
  function signal(key){
    let answer=false;
    for(const code of held)if(bindings[code]===key)answer=true;
    for(const value of touch.values())if(value===key)answer=true;
    return answer
  }
  function reflect(){
    for(const btn of controls)btn.classList.toggle('held',signal(+btn.dataset.key));
  }
  function push(value){if(value===4||value===8)queued|=value;reflect()}
  function release(){touch.clear();held.clear();queued=0;reflect()}
  function inputs(){
    let b=queued;queued=0;
    for(const k of held)b|=bindings[k]||0;
    for(const k of touch.values())b|=k;
    return b;
  }
  function flash(msg,n=1700){notice=msg;until=wall+n}
  function update(){
    const active=game.canEcho(m),recorded=!!m.echo;
    let line=m.room.note;
    const bar=by('timeline');
    const count=game.sealCount(m);
    if(active)line='按 X 或点留影，回到起点。';
    else if(recorded){
      if(m.pressAge<0)line='影子正往左走，准备向右跳。';
      else if(m.index===1)line='影子会压住踏板，向右过桥。';
      else{
        const t=game.pulse(m),early=t<200;
        line=early?'第一座桥已亮，向右连跳！':t<381?'第二座桥还在，起跳去邮筒。':'桥即将重开，等第一座亮起。';
      }
    }
    if(m.p.x>948&&m.p.floor>=0)line='走到红邮筒旁，投递信件。';
    if(wall<until)line=notice;
    if(m.phase==='signed')line='投递成功！';
    write('note',line);
    by('prompt').classList.toggle('go',active||m.phase==='signed');
    bar.hidden=!recorded;
    if(recorded){
      const waiting=m.pressAge<0,percent=waiting?Math.min(.999,m.frames/Math.max(1,m.echo.length-1)):m.index===1?1:1-game.pulse(m)/cfg.pulsePeriod;
      write('relay',waiting?'脚步回放中':m.index===1?'踏板已压住':game.pulse(m)>=381?'桥面重置中':'接力桥周期');
      bar.style.setProperty('--part',(percent*100).toFixed(2)+'%');
    }
    for(let i=0;i<tally.length;i++)tally[i].classList.toggle('found',!!(m.seals&(1<<i)));
    by('tally').setAttribute('aria-label','本站邮戳 '+count+' / 3');
    write('hint',m.index===0?'下站解锁留影':active?'踏板已就绪':!recorded?'先到左侧踏板':m.index===1?'影子会为你守桥':'两座桥依次亮起');
    by('call').parentElement.classList.toggle('ready',active);
    write('done',(m.index+Number(m.phase==='signed'))+' / 3');
    by('call').disabled=!m.index;
    write('action',recorded?'重录':'留影');
    const label=by('call').querySelector('b');
    if(label.textContent!==(recorded?'重录':'留影'))label.textContent=recorded?'重录':'留影';
    by('call').setAttribute('aria-label',recorded?'重录':'留影');
    write('state',m.room.name+'，'+line+' 已收邮戳 '+count+' 枚。');
  }
  function start(n){
    release();m=game.begin(n);last=null;sentDelay=0;until=0;
    write('stop',m.room.name);write('num','0'+(n+1)+' / 03');
    legs.forEach((el,i)=>{el.className=i===n?'current':i<n?'sent':''});
    scene.updateSize();scene.paint(m,0,true);update();
    if(document.activeElement!==document.body)by('valley').focus({preventScroll:true});
  }
  function open(type){
    if(sheet.open||m.phase==='signed'&&type!=='sent')return;
    release();m.paused=true;screen=type;
    const final=m.index===2;
    let title='暂停投递',sub=m.room.name+' · 第 '+(m.index+1)+' 站',markup='<p>'+by('note').textContent+'</p>',cta='继续投递';
    if(type==='help'){
      title='投递指南';
      markup='<p><strong>跑起来再跳。</strong> 按住左右方向键或 A、D 移动。接近崖边时按空格或上键。手机可用两根手指同时按住方向和跳跃。</p>'+
        '<p><strong>让刚才的你帮忙。</strong> 第二站起先向左跳到铜踏板，再按 X 或点留影。信差回到起点，青色影子会重走最后 9 秒内的路线，停在踏板上。</p>'+
        '<p><strong>看准桥面。</strong> 第二站的桥持续开启。第三站的两座桥依次开启，底下的短条代表各自的剩余时间。等第一座亮起再出发，错过可以等下一轮。</p>'+
        '<p><strong>走到红邮筒前投信。</strong> 每站可顺路收三枚邮戳。跌落会保留邮戳和影子。按 R 重玩本站会清空本站进度。按 P 或 Esc 暂停。</p>';
    }else if(type==='sent'){
      stages[m.index]={stamps:game.sealCount(m),moves:m.moves,falls:m.falls,frames:m.elapsed};
      legs[m.index].className='sent';
      let part=final?stages:[stages[m.index]];
      const sum=k=>part.reduce((tot,r)=>tot+r[k],0);
      sub=final?'山地邮路 · 全程签收':'第 '+(m.index+1)+' 站 · 已签收';
      title=final?'三封信，都送到了':m.room.name+'投递成功';
      const msg=final?'翻过山谷的脚步留在了路上。再走一遍，试试一枚邮戳也不落下。':m.index===0?'下一站往左走。跳上铜踏板，按留影键，刚才的你会留下来守桥。':'最后一站，两座桥先后亮起。影子压住踏板后，向右连跳过桥。';
      markup='<p>'+(!final||sum('stamps')<9?msg:'从风起台到晚霞关，九枚邮戳和三封回执都收齐了。')+'</p><div class="total"><span>邮戳<b>'+sum('stamps')+' / '+(final?9:3)+'</b></span><span>跳跃<b>'+sum('moves')+' 次</b></span><span>跌落<b>'+sum('falls')+' 次</b></span><span>用时<b>'+(sum('frames')/cfg.clockHz).toFixed(1)+' 秒</b></span></div>';
      cta=final?'从第一站出发':'前往'+cfg.rooms[m.index+1].name;
    }
    write('headline',title);write('category',sub);write('cta',cta);by('bodyText').innerHTML=markup;
    by('dismiss').hidden=type==='sent';by('again').hidden=type==='help';
    sheet.dataset.mode=type;sheet.showModal();sheet.scrollTop=0;by('resume').focus({preventScroll:true})
  }
  function resume(action){
    if(!sheet.open)return;
    const before=screen;
    sheet.close();release();screen='';m.paused=false;last=null;
    if(action==='again'){start(m.index);return}
    if(before==='sent'){if(m.index===2)stages=[];start((m.index+1)%3);return}
    by('valley').focus({preventScroll:true})
  }
  function stop(){
    if(!sheet.open)open('pause');else if(screen!=='sent')resume();
  }
  sheet.addEventListener('cancel',e=>{e.preventDefault();if(screen!=='sent')resume()});
  by('dismiss').onclick=()=>resume();
  by('resume').onclick=()=>resume();
  by('again').onclick=()=>resume('again');
  by('help').onclick=()=>open('help');
  by('pauseBtn').onclick=stop;
  by('reset').onclick=()=>{if(!sheet.open&&m.phase==='active')start(m.index)};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const code=e.code;
    if(sheet.open){
      if(code==='KeyP'&&!e.repeat&&screen!=='sent')resume();
      return;
    }
    if(code==='Space'&&e.target?.tagName==='BUTTON'&&!e.target.dataset.key)return;
    if(['KeyP','Escape','KeyR'].includes(code)){
      e.preventDefault();if(e.repeat||m.phase!=='active')return;
      if(code==='KeyR')start(m.index);else stop();
      return
    }
    const key=bindings[code];
    if(!key||m.phase!=='active')return;
    e.preventDefault();
    if(!held.has(code)&&!e.repeat){held.add(code);push(key)}
  });
  window.addEventListener('keyup',e=>{held.delete(e.code);reflect()});
  for(const button of controls){
    button.addEventListener('pointerdown',e=>{
      if(e.button!==0||button.disabled||sheet.open||m.phase!=='active')return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      const key=+button.dataset.key;touch.set(e.pointerId,key);push(key);
    });
    for(const kind of ['pointerup','pointercancel','lostpointercapture']){
      button.addEventListener(kind,e=>{touch.delete(e.pointerId);reflect()});
    }
    button.addEventListener('contextmenu',e=>e.preventDefault());
    button.addEventListener('click',e=>{if(e.detail===0&&!sheet.open)queued|=+button.dataset.key})
  }
  function suspend(){
    release();last=null;
    if(m&&m.phase==='active'&&m.started&&!sheet.open)open('pause')
  }
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  function resize(){scene.updateSize();if(m)scene.paint(m,0,true)}
  window.addEventListener('resize',resize);
  if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(by('valley'));
  function stepEvents(){
    if(!m.effects.length)return;
    scene.emit(m);
    for(const a of m.effects){
      if(a==='need-plate')flash('要站到左边的铜踏板上才能留影。');
      if(a==='return')flash(m.echo?'落空了，影子和你一起重来。':'快到崖边时，按住方向再起跳。',1400);
      if(a==='copy')until=0;
    }
  }
  function frame(t){
    let ms=last===null?0:Math.max(0,t-last);last=t;
    if(!sheet.open){
      if(ms>500&&m.started&&m.phase==='active'){suspend();ms=0}
      ms=Math.min(ms,500);wall+=ms;
      if(m.phase==='active')game.advance(m,ms,inputs,stepEvents);
      scene.paint(m,ms);update();
      if(m.phase==='signed'){sentDelay+=ms;if(sentDelay>=590)open('sent')}
    }
    requestAnimationFrame(frame)
  }
  start(0);requestAnimationFrame(frame)
})();

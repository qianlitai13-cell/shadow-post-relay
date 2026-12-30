'use strict';
function paintValley(view,config,post){
  const ctx=view.getContext('2d',{alpha:false}),tau=Math.PI*2;
  const themes=[
    ['#67b5bf','#ffe7aa','#f6ba77','#fff6c5','#da9370','#a0abad','#718b8d','#397071','#164f50','#113b3b','#d5b45a','#f7d674'],
    ['#5178a5','#d3dce0','#efbd95','#fff6d7','#ac8b8d','#828fa5','#456d82','#275268','#163b50','#142f40','#8abdb7','#e8c67d'],
    ['#70527c','#fa9a79','#f9c260','#ffe6a7','#bc6c73','#925975','#5d4e74','#39365b','#242646','#191e36','#d38256','#ffc474']
  ];
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,p)=>a+(b-a)*p;
  function rng(n){return ()=>{n=Math.imul(1664525,n)+1013904223|0;return (n>>>0)/4294967296}}
  let c=ctx,index=-1,theme,camera=0,W=1200,H=600,back,middle,near,ground,front,time=0,serial=-1;
  let confetti=[],sweep=[],pings=[],aspect=2,unit=1;
  function dot(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  function oval(x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,r,0,tau);c.fill()}
  function box(x,y,w,h,color,r=0){c.fillStyle=color;if(r){c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}else c.fillRect(x,y,w,h)}
  function segment(x,y,u,v,ink,w=1){
    c.lineCap='round';c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function route(d,paint,stroke,width){
    const p=new Path2D(d);
    if(paint){c.fillStyle=paint;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width||1;c.lineJoin='round';c.lineCap='round';c.stroke(p)}
  }
  function poly(points,col,edge,width){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1]);
    c.closePath();c.fillStyle=col;c.fill();
    if(edge){c.strokeStyle=edge;c.lineWidth=width||1;c.stroke()}
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,2*r,2*r,g)
  }
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
  }
  function isolate(x,y,z,f,rotation=0){
    c.save();c.translate(x,y);c.scale(z,z);c.rotate(rotation);f();c.restore()
  }
  function text(s,x,y,col,size,weight=700,align='center'){
    c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';
    c.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';c.fillText(s,x,y)
  }
  function raster(f,w=1200,h=600,q=1.6){
    const o=document.createElement('canvas'),last=c;
    o.width=Math.ceil(w*q);o.height=Math.ceil(h*q);c=o.getContext('2d');
    c.scale(q,q);c.lineJoin='round';c.lineCap='round';f();c=last;return o
  }
  function pine(x,y,h,col,r){
    const w=h*(.13+.11*r());
    box(x-w*.07,y-h,w*.14,h,col);
    for(let i=0;i<5;i++){
      const t=y-h*(1-.154*i),a=w*(.4+i*.16),j=h*(.23+.08*r());
      poly([x,t-2,x-a*.83,t+j*.78,x-a*.53,t+j*.71,x-a,t+j,x,t+j*.87,x+a,t+j,x+a*.69,t+j*.65,x+a*.91,t+j*.76],col)
    }
  }
  function island(r,x,y,width,height,ink,shadow,woods){
    const points=[x-width*.6,610,x-width*.51,y+.83*height,x-width*.45,y+.36*height,x-width*.28,y+.13*height,x-width*.21,y+.08*height,x-width*.16,y+.01*height,x+width*.07,y,x+width*.11,y+.08*height,x+width*.26,y+.145*height,x+width*.3,y+.31*height,x+width*.38,y+.37*height,x+width*.52,610];
    poly(points,ink);
    poly([x+width*.1,y+.062*height,x+width*.26,y+.145*height,x+width*.30,y+.31*height,x+width*.38,y+.37*height,x+width*.52,610,x-width*.24,610,x-width*.1,y+.66*height,x+width*.12,y+.45*height,x+width*.05,y+.39*height,x+width*.16,y+.33*height],shadow);
    for(let i=0;i<7;i++)box(x+width*(r()-.65)*.48,y+height*(.25+r()*.65),width*(.005+r()*.013),10+r()*height*.32,shadow);
    for(let k=0;k<woods;k++)pine(x+(r()-.7)*width*.225,y+height*.04,6+r()*height*.17,ink,r)
  }
  function drifting(x,y,z,tint){
    isolate(x,y,z,()=>route('M-168 6 Q-164 3 -98 1 Q-82 -8 -52 -6 Q-45 -13 -25 -10 Q-9 -34 13 -25 Q25 -23 28 -18 Q56 -18 61 -10 Q88 -12 104 0 Q125 -1 146 5 L53 6 L80 10 H-91 L-45 6Z',tint))
  }
  function postTower(x,y,size,ink,light){
    isolate(x,y,size,()=>{
      for(let k=0;k<2;k++){
        const level=-58*k;
        box(-26,level-46,52,47,ink);
        box(-16,level-39,9,17,light);box(4,level-39,9,17,light);
        segment(-37,level-10,37,level-10,ink,4);
        route('M-47 '+(level-55)+' q18 4 41 -17 h13 q21 21 40 17 l-14 10 h-67Z',ink)
      }
      segment(0,-125,0,-150,ink,4);dot(0,-143,4,ink);dot(0,-151,3,ink)
    })
  }
  function paperTexture(r){
    const size=184,speck=document.createElement('canvas');speck.width=size;speck.height=size;
    const b=speck.getContext('2d'),d=b.createImageData(size,size);
    for(let i=0;i<d.data.length;i+=4){
      const tone=r()<.52?255:25;
      d.data[i]=tone;d.data[i+1]=tone;d.data[i+2]=tone;d.data[i+3]=r()*13;
    }
    b.putImageData(d,0,0);box(0,0,1200,600,c.createPattern(speck,'repeat'))
  }
  function createBackground(){
    const p=theme,r=rng(39+index*149),sunX=[856,768,836][index],sunY=[123,132,129][index];
    back=raster(()=>{
      box(0,0,1200,600,grad(0,450,p[0],p[1],p[2]));glow(sunX,sunY,300,'#fff2a39e');
      for(let i=0;i<48;i++){
        const y=r()*207+9,x=r()*1200,w=11+r()*198;
        box(x,y,w,.3+r()*1.8,'#fff2cd1a',2)
      }
      dot(sunX,sunY,84,'#ffefa527');dot(sunX,sunY,70,'#fff6b42c');dot(sunX,sunY,56,p[3]);
      drifting(sunX+55,sunY+31,1.06,'#ffebbec7');drifting(295,113,.79,'#fff5d48a');drifting(52,90,.8,'#fffad65e');
      for(let j=-1;j<9;j++){
        const x=j*180+r()*56,y=183+r()*86,h=357;
        poly([x-178,y+h,x-97,y+58,x-66,y+72,x,y,x+22,y+31,x+60,y+42,x+142,y+165,x+167,y+h],p[4]+'71');
        poly([x,y,x+22,y+31,x+60,y+42,x+82,y+65,x+31,y+53,x+13,y+42,x+9,y+29,x-11,y+43],p[3]+'56')
      }
      for(let i=0;i<9;i++)drifting(153*i+26,220+r()*82,.27+r()*.83,p[3]+'72');
      for(let k=0;k<9;k++){
        const y=185+r()*124;
        island(r,65+144*k,y,145+r()*225,600-y,p[5],p[6]+'6c',4)
      }
      box(0,180,1200,306,grad(180,306,p[1]+'00',p[1]+'a8',p[1]));
      paperTexture(r)
    },1200,600,1.32);
    middle=raster(()=>{
      const list=[[-20,171,258],[171,311,220],[340,224,156],[546,330,257],[734,275,167],[980,220,336],[1210,142,250]];
      for(let [x,y,w] of list){
        y+=index?r()*62-29:0;
        island(r,x,y,w,600-y,p[6],p[7]+'6f',8);
        if(x===340||x===980)postTower(x-13,y+5,x===340?.39:.45,p[6],p[3]);
        if(x===734){
          const q=grad(y,186,'#f9eedbc2',p[1]+'11');
          for(let k=0;k<4;k++)box(x-13+k*3.4,y+4,r()*4+1,170,q)
        }
      }
      for(let k=0;k<13;k++)drifting(112*k+r()*30,318+r()*60,.35+r()*.66,p[1]+'66');
      box(0,241,1200,241,grad(241,241,p[1]+'00',p[1]+'75',p[1]));
      const ink=p[7]+'cc';
      route('M-30 190 Q140 359 367 277 Q602 429 818 270 Q1003 386 1240 176',null,ink,1.7);
      for(let [x,y] of [[366,277],[817,270]]){
        poly([x-10,460,x-2,y,x+2,y,x+10,460],ink);segment(x-14,y,x+14,y,ink,4);
        segment(x-8,y+2,x,y+12,ink,2);segment(x+8,y+2,x,y+12,ink,2)
      }
      for(let i=0;i<3;i++){
        const u=.2+i*.26;
        const x=367*(1-u)**2+2*602*(1-u)*u+818*u*u,y=277*(1-u)**2+2*429*(1-u)*u+270*u*u;
        segment(x,y,x,y+15,ink,2);box(x-10,y+13,20,17,ink,4);box(x-7,y+16,5,6,p[2]);box(x+1,y+16,5,6,p[2]);
      }
    },1200,600,1.16);
    near=raster(()=>{
      for(let k=0;k<9;k++){
        const y=366+Math.sin(k*1.3)*28+r()*107;
        island(r,k*155,y,160+r()*240,600-y,p[7],p[8]+'7d',11);
      }
      box(0,352,1200,248,grad(352,248,p[0]+'00',p[1]+'4c',p[7]));
      for(let k=0;k<62;k++)pine(k*20,645,60+r()*143,p[8],r)
    },1200,600,1.16);
    front=raster(()=>{
      for(let i=0;i<57;i++){
        const x=1200*r(),h=65+52*r()+Math.max(0,140-Math.min(x,1200-x))*.84;
        pine(x,660,h,p[9],r)
      }
      box(0,463,1200,137,grad(463,137,'#061b2600','#061b266b','#091f2ee8'))
    },1200,600,1.14)
  }
  function grass(x,y,k,ink){
    isolate(x,y,k,()=>{
      route('M0 0Q-7 -14 -17 -12 Q-14 -3 0 0 M0 0 Q2 -16 -5 -22 Q-10 -13 0 0 M0 0 Q9 -14 15 -8 Q12 -2 0 0',ink);
    })
  }
  function cliffs(room){
    const r=rng(3812+index),p=theme;
    ground=raster(()=>{
      for(const [i,l,h,y] of room.ledges){
        if(room.ledges[i].length>4)continue;
        const w=h-l;
        if(i===0||i===3&&index||i===4&&!index){
          const stone=p[9];
          for(let k=0;k<w;k+=20)pine(l+k,y+10,32+r()*115,stone+'76',r);
          for(let j=0;j<5;j++)grass(l+18+r()*(w-36),y,r()+.85,p[8])
        }
        const depth=620-y;
        poly([l-1,y+10,h,y+10,h-7,y+depth*.26,h-20,y+depth*.38,h-16,y+depth*.52,h-26,620,l+18,620,l+24,y+depth*.59,l+13,y+depth*.51,l+12,y+depth*.28,l+5,y+depth*.22],grad(y,depth,'#35494a',p[9],'#142933'));
        const ns=Math.round(w/39);
        for(let j=0;j<ns;j++){
          const a=l+j*w/ns,v=(j+1)*w/ns+l,b=y+16+y%39+r()*95;
          const fade=['#4b5d54','#3c5754','#465858','#48685e','#3e4850'][Math.floor(r()*5)];
          poly([a+4,y+7,v+2,y+8,v-3,b-13,v-11,b-2,a+12,b+12,a+3,b-16],grad(y,b-y,fade,'#304044'));
          poly([a+4,y+11,a+13,y+17,a+14,b-17,a+7,b-24],'#8a97774d');
          poly([a+17,y+18,v+4,y+13,v-1,b-15,a+17,b-9],p[9]+'77');
          box(a+11,b+22,3,35,'#5d756145')
        }
        for(let j=0;j<w;j+=8){
          let x=l+j;
          const z=10+r()*18;
          box(x,y+1,12,z,'#21433d',5);
          if(r()<.38){
            let len=24+r()*95;
            route('M'+x+' '+y+' q-8 27 1 '+len,null,'#577d55',2);
            for(let v=0;v<len-15;v+=9)oval(x-4+(v%2?3:-2),y+v+14,4,7,r()<.3?'#9baf64':'#517a51',v%2?-.59:.59)
          }
        }
        box(l-3,y-2,w+6,15,'#334436',5);
        for(let u=0;u<Math.floor(w/17);u++){
          const x=l+u*17;box(x,y+3,14+r()*4,6+r()*6,'#898550',3)
        }
        box(l-3,y-1,w+6,8,'#acb55a',4);box(l-2,y-4,w+4,6,p[11],4);
        for(let j=0;j<w;j+=3+r()*6){
          const x=l+j,m=r();
          poly([x-2,y-1,x+4,y-5-10*m,x+3,y],m<.45?'#7f9b4c':p[11]);
          if(m>.79)grass(x,y-2,.28+r()*.31,r()<.4?'#9ead56':'#e8b757');
          if(m<.125){dot(x,y-9,2,'#f7edbf');dot(x+2,y-12,2,'#f3ad87')}
        }
        const x=h-20;
        if(i!==1||index===0){
          for(let j=0;j<3;j++)poly([x-j*9-5,y+8,x-j*9-1,y+4,x-j*9+3,y+4,x-j*9-1,y+8],'#fff5bf')
        }
      }
      // An actual starting shelter, behind the courier.
      const [sx,sy]=room.point;
      const px=sx+(index?56:-53);
      isolate(px,sy,.93,()=>{
        box(-21,-91,42,91,'#5b4937');box(-17,-68,34,63,'#95623e');
        box(-12,-60,24,32,'#312e2b',2);box(-9,-56,18,23,'#ffc272',2);
        segment(0,-58,0,-31,'#563a2e',3);segment(-11,-46,10,-46,'#563a2e',3);
        route('M-38 -73L-1 -101L38 -73L31 -67H-30Z','#4b3930');
        route('M-40 -75L-3 -106L38 -77L33 -71L-2 -94L-37 -67Z','#b8462f');
        route('M-39 -75L-3 -106L38 -77',null,'#ffbd64',3);
        box(-25,-8,50,8,'#4b4433',2);box(-26,-15,52,9,'#906139',2);
        dot(0,-82,5,'#f2bd61')
      });
    },1200,600,1.55)
  }
  function flag(x,y,z){
    isolate(x,y,z,()=>{
      box(-1.5,-103,3,108,'#493b38',2);dot(0,-105,4,'#ffcc70');
      let q=4*Math.sin(time*3.3+x);
      route('M0 -101 Q-18 '+(-99+q)+' -44 '+(-106-q)+' L-34 -94 L-44 '+(-83-q)+' Q-28 '+(-78+q)+' 0 -82Z','#c7452c');
      route('M-4 -98 Q-27 '+(-94+q)+' -36 '+(-101-q)+' L-31 -94 Q-23 -91 -3 -94Z','#f77746')
    })
  }
  function goal(room){
    let [x,y]=room.goal;
    isolate(x,y,1,()=>{
      flag(26,0,1.06);
      oval(0,-1,51,6,'#392c274d');
      box(-30,-12,60,11,'#654f3f',3);box(-22,-33,44,24,'#8c382c',4);
      box(-27,-71,54,52,'#5a342b',6);box(-26,-73,50,50,'#cb4228',6);
      box(-25,-70,7,40,'#f9763d',3);box(14,-69,10,43,'#ac3224',2);
      route('M-32 -68Q-31 -86 -8 -87H11Q29 -85 32 -68Z','#f15d30','#6d3829',2);
      segment(-28,-70,29,-70,'#ffbf69',3);
      box(-17,-62,32,9,'#7d281f',2);box(-17,-63,32,6,'#341c22',2);
      parcel(-1,-39,1,'#ffdda0');
      dot(17,-31,2.2,'#f8cd82');
      for(let j=0;j<3;j++)dot(0,-99-j*8-Math.sin(time*3)*2,1.7,'#fffad5')
    })
  }
  function parcel(x,y,z,col){
    isolate(x,y,z,()=>{
      box(-10,-6.5,20,13,col,2);
      route('M-9 -5 L0 1 L9 -5',null,'#9c4a30',1.7)
    })
  }
  function stamp(x,y,spin){
    isolate(x,y,1,()=>{
      glow(0,0,39,'#ffc753bd');
      c.scale(.82+.18*Math.cos(spin),1);
      const edge=[];
      for(let i=0;i<32;i++){
        const a=i*tau/32,rad=i%2?14.5:16.5;
        edge.push(Math.cos(a)*rad,Math.sin(a)*rad);
      }
      poly(edge,'#f4b448','#fff2a9',1.8);dot(0,0,11.7,'#bd652b');dot(0,0,10,'#ffcb56');
      route('M-7 0L-4 -3L-1 -1L2 -6L3 -2L8 -4L4 1L0 5L-5 4Z','#884325');
      route('M-10 -11 l1 -5 1 5 5 1-5 1 -1 5-1 -5-5-1Z','#ffffd6')
    },Math.sin(spin)*.17)
  }
  function mechanism(m){
    if(!m.room.plate)return;
    const [l,r,y]=m.room.plate,x=(l+r)/2,active=m.pressAge>=0;
    isolate(x,y,1,()=>{
      const a=active?'#73f2df':'#ffba49';
      box(-40,-8,80,11,'#4a322b',3);box(-37,-10,74,8,'#946344',3);
      box(-36,active?-5:-10,72,6,a,3);
      if(active)glow(0,-8,60,'#65ffe789');
      for(let j=-1;j<=1;j++)dot(j*22,-2,2,'#fff4af');
      segment(-38,-15,-38,-58,'#57472e',4);
      box(-50,-69,25,25,'#284342',5);
      route('M-44 -61L-38 -54L-32 -61',null,a,3);
      if(!active)route('M-12 -82l12 12 12 -12M-7 -66l7 7 7 -7',null,'#fff9d8',3.5)
    });
    for(const ledge of m.room.ledges){
      if(ledge.length<=4)continue;
      let [i,lo,hi,Y,delay,off]=ledge;
      const activeNow=post.solid(m,ledge),age=post.pulse(m),w=hi-lo;
      if(!activeNow){
        c.save();c.setLineDash([6,7]);segment(lo,Y,hi,Y,'#15333888',7);segment(lo,Y,hi,Y,'#cafdf0',2);c.restore();
        for(let h of [lo,hi]){dot(h,Y,7,'#143b43');dot(h,Y,4,'#7cddcc')}
      }else{
        glow((lo+hi)/2,Y+2,w*.7,'#b3fff34d');
        for(let h of [-1,1]){
          const u=h===1?hi:lo;
          box(u-3,Y-19,6,41,'#35403c',2);dot(u,Y-20,4,'#7cebd7')
        }
        route('M'+lo+' '+(Y-19)+' q'+w*.5+' 26 '+w+' 0',null,'#8cefe1',2);
        box(lo,Y,w,16,'#203c40',3);box(lo,Y+13,w,4,'#87d1be',1);
        const slots=Math.round(w/14);
        for(let j=0;j<slots;j++)box(lo+j*w/slots,Y-2,w/slots-1,11,j%2?'#417372':'#62a099',2);
        box(lo,Y-3,w,5,'#b4fff0',2)
      }
      if(off){
        const pos=(lo+hi)/2;
        const life=age<0?0:clamp((off-age)/(off-delay),0,1);
        box(pos-39,Y+24,78,22,'#122d39d9',9);
        text(i===4?'Ⅰ':'Ⅱ',pos-27,Y+36,'#fff6d8',14);
        box(pos-14,Y+33,44,5,'#709292',3);
        if(activeNow)box(pos-14,Y+33,44*life,5,life<.32?'#ffae70':'#7cecd6',3);
      }
    }
  }
  function courier(p,isGhost){
    const [x,y,dir,vx,vy,stride,floor]=p;
    const walking=floor>=0&&Math.abs(vx)>5,air=floor<0,flying=vy<0;
    let tilt=air?-.09:walking?.075:Math.sin(time*2)*.022;
    const step=walking?Math.sin(stride):0;
    const jump=air?(flying?-1:1):0;
    const bob=air?-2:walking?-Math.abs(Math.cos(stride))*3:Math.sin(time*3)*1.04;
    const line=isGhost?'#59dddb':'#2d282a',boot=isGhost?'#114652':'#4a372f';
    c.save();
    if(floor>=0)oval(x,y,21,3.7,isGhost?'#6ffdd943':'#1e17186b');
    if(isGhost){glow(x,y-40,61,'#55deedc3');c.globalAlpha=.86}
    c.translate(x,y);c.scale(dir,1);
    for(let leg of [-1,1]){
      const dx=leg*(5+step*9),dy=-1-(walking?Math.max(0,leg*Math.cos(stride))*9:0);
      const endX=air?(leg>0?11:-13):dx,endY=air?(leg>0?(flying?-10:-2):(flying?-3:-9)):dy;
      const kneeX=air?(leg>0?13:-6):mix(leg*4,dx,.62)+3;
      const kneeY=air&&leg>0?-17:(endY-16)/2;
      route('M'+leg*4+' '+(-18+bob)+' L'+kneeX+' '+kneeY+' L'+endX+' '+(endY-2),null,line,8);
      box(endX-4,endY-6,12,6,boot,2);box(endX-3,endY-.8,11,1.4,isGhost?'#78ffff':'#daa765',1);
    }
    c.translate(0,bob-16);c.rotate(tilt);
    const scarf=isGhost?'#55fff7':'#e74729',coat=isGhost?'#36b4bd':'#ee6935',skin=isGhost?'#c6fffc':'#ffca90';
    // Three bends keep the scarf attached to the shoulder while running.
    let v=Math.sin(time*10)*4,travel=Math.min(1,Math.abs(vx)/200);
    const tip=-35-travel*16;
    route('M-4 -22 Q-23 '+(-27+v)+' '+tip+' '+(-18+v-9*travel)+' l8 3 -2 6 Q-17 -19 -3 -11Z',scarf,line,1.5);
    route('M-3 -16Q-18 -14 -25 -2L-22 -10L-31 -9Q-23 -19 -3 -22Z',scarf);
    isolate(-14,-9,1,()=>{
      box(-9,-10,16,22,line,4);box(-7,-9,13,18,isGhost?'#287b88':'#8c5134',3);
      box(-9,-10,15,7,isGhost?'#6ae4db':'#d39752',2);box(-4,-6,3,6,'#ffda8e',1)
    },-.09);
    const arm=air?(flying?-24:-12):-6+step*9;
    segment(6,-13,15,arm,line,8);dot(15,arm,4,skin);
    route('M-9 -21Q1 -24 9 -17L14 -1Q4 5 -13 1L-11 -13Z',coat,line,2.1);
    route('M-9 -17L11 -2L9 1L-11 -13Z',boot);box(2,-7,8,6,'#f4aa55',1);
    const backArm=air?-5:-5-step*9;
    segment(-6,-14,-13,backArm,line,10);segment(-6,-14,-13,backArm,coat,6);
    dot(-13,backArm+2,3.6,skin);
    isolate(0,-31,1,()=>{
      route('M-14 -1Q-12 -14 4 -14Q18 -14 18 -2C18 6 14 12 4 12Q-11 12 -14 -1Z',skin,line,2);
      dot(-8,-2,7,line);dot(-7,2,4,skin);
      oval(12,3,3,1.6,isGhost?'#55eae6':'#ee9264');
      if(time%4.37<.11)segment(7,0,12,0,line,1.8);else oval(10,0,1.8,2.7,line);
      route('M-16 -4Q-17 -20 -3 -21Q13 -24 16 -8L22 -7Q27 -5 18 -3L-13 0Z',isGhost?'#167685':'#234d49',line,2);
      route('M-15 -9L14 -12L15 -8L-16 -5Z',isGhost?'#b5fff2':'#e4a34c');
      dot(2,-13,5,line);dot(2,-13,4,isGhost?'#65fbfb':'#ffd483');
      route('M-8 -19L-9 -21L3 -22L10 -18',null,isGhost?'#affff9':'#9ac0a1',1.6)
    },-.025);
    route('M-12 -23Q2 -17 11 -21L12 -16Q4 -11 -11 -15Z',scarf,line,1.4);
    c.restore();
    if(isGhost){
      c.save();c.globalAlpha=.45;c.setLineDash([5,6]);segment(x-26,y+2,x+26,y+2,'#d9fff4',2);c.restore()
    }
  }
  function updateSize(){
    let w=view.clientWidth,h=view.clientHeight;
    if(w<=0||h<=0)return;
    const dpr=Math.min(devicePixelRatio||1,2);
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
    if(view.width!==cw||view.height!==ch){view.width=cw;view.height=ch}
    aspect=cw/ch;W=Math.min(1200,600*aspect);H=600;unit=ch/H;
    if(aspect>2)unit=cw/1200;
  }
  function emit(m){
    for(let a of m.effects){
      const at=a.startsWith('stamp')?m.room.seals[Number(a.slice(-1))]:null;
      if(a==='copy'||a==='return'||at||a==='signed'||a==='land'||a==='leap'){
        let x=at?at[0]:m.p.x,y=at?at[1]:m.p.y-5;
        const shade=a==='copy'?'#79e8e1':at?'#ffdf71':a==='return'?'#fff5c6':'#ffda89';
        const count=at?17:a==='signed'?55:a==='copy'?22:7;
        for(let i=0;i<count;i++){
          const v=i*2.4,scale=60+Math.random()*110;
          confetti.push({x,y,vx:Math.cos(v)*scale,vy:Math.sin(v)*scale*.65-(a==='signed'?265:95),
            t:0,l:a==='signed'?1.22:at?.44:.34,size:Math.random()*3+1,shade:a==='signed'?['#F17434','#FFE183','#86efdf'][i%3]:shade})
        }
        if(at)pings.push({x,y,t:0});
      }
    }
  }
  function animate(ms){
    const dt=Math.min(.05,ms*.001);
    confetti=confetti.filter(q=>{
      q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=500*dt;return q.t<q.l
    });
    pings=pings.filter(q=>{q.t+=dt;return q.t<.63});
    time+=dt
  }
  function paint(m,ms,snap=false){
    const {room,p}=m;
    if(index!==m.index){
      index=m.index;theme=themes[index];createBackground();cliffs(room);
      serial=-1;time=0;
    }
    if(serial!==m.serial||snap&&m.elapsed===0){
      serial=m.serial;snap=true;confetti=[];sweep=[];pings=[];
    }
    if(!m.paused)animate(ms);
    const look=p.dir*Math.min(58,W*.094);
    const dest=clamp(p.x-W/2+look,0,1200-W);
    camera=snap?dest:mix(camera,dest,1-Math.exp(-Math.min(66,ms)*.0085));
    c=ctx;c.setTransform(unit,0,0,unit,0,0);c.lineCap='round';c.lineJoin='round';
    const layer=(pic,n)=>{c.drawImage(pic,-(1200-W)*.5-(camera-(1200-W)*.5)*n,0,1200,H)};
    layer(back,.15);
    for(let i=0;i<4;i++)drifting(((i*378+time*8)%(W+500))-250,104+(i%3)*38,.42+i*.095,'#ffffee53');
    for(let i=0;i<6;i++){
      const q=time*2+i*.4;
      const x=((i*43+time*15+W*.29)%(W+250))-100;
      const y=113+16*Math.sin(i*1.65+time*.39)+i*5,dy=Math.sin(q*3)*6-2;
      route('M'+(x-7)+' '+(y+dy)+'q5 -1 7 '+(-dy)+'q3 '+dy+' 7 '+dy,null,theme[8]+'ab',1.55)
    }
    layer(middle,.42);layer(near,.72);
    c.save();c.translate(-camera,0);c.drawImage(ground,0,0,1200,H);
    flag(room.point[0]+(index?76:-33),room.point[1]-85,.64);
    goal(room);
    mechanism(m);
    room.seals.forEach(([sx,sy],i)=>{
      if(!(m.seals&(1<<i)))stamp(sx,sy+Math.cos(time*3+i)*4,time*2.6+i)
    });
    if(m.ghost){
      const g=m.ghost;
      if(!m.paused)sweep.push([g[0],g[1]-25]);
      if(sweep.length>14)sweep.shift();
      for(let i=0;i<sweep.length;i++)dot(sweep[i][0],sweep[i][1],i*.45,'#9ffff648');
      courier(g,true)
    }
    courier([p.x,p.y,p.dir,p.vx,p.vy,p.stride,p.floor],false);
    for(const v of confetti){
      c.globalAlpha=clamp(1-v.t/v.l,0,1);isolate(v.x,v.y,1,()=>box(-v.size,-v.size/2,2*v.size,v.size,v.shade),v.t*8)
    }
    for(const q of pings){c.globalAlpha=clamp(2-3*q.t,0,1);text('+1',q.x,q.y-q.t*72,'#fffbe5',21,900)}
    c.globalAlpha=1;c.restore();
    layer(front,1);
    for(let i=0;i<29;i++){
      const q=i*18.64,x=(q*91+time*(9+i*.4))%(W+80)-40,y=93+(i*113)%410+11*Math.sin(q+time*.79);
      oval(x,y,i%3+1.8,1.03,i%2?'#fff2beaa':'#ffd06c8b',Math.sin(time+q))
    }
    if(W<1070){
      const target=m.index&&!m.echo?room.plate[0]+42:room.goal[0];
      if(target<camera||target>camera+W){
        const right=target>camera+W,x=right?W-50:50,y=198;
        box(x-39,y-18,78,36,'#133536c7',16);
        text(right?'邮筒 ›':'‹ 踏板',x,y+1,'#fff6d5',18)
      }
    }
    const v=grad(0,110,'#0c2b362d','#0c2b3600');
    box(0,0,W,110,v);
  }
  return {paint,updateSize,emit};
}

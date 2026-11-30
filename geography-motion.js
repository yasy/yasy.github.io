(function () {
  'use strict';

  const id = name => document.getElementById(name);
  const all = selector => [...document.querySelectorAll(selector)];
  const RAD = Math.PI / 180, TAU = Math.PI * 2;
  const EARTH_TILT = 23.44, DAY = 1440;
  const clamp = (x, a, b) => Math.min(b,Math.max(a,x));
  const stages = {
    spring:{name:'三月分点', sign:0, sun:[0,0,1], orbit:[0,-1]},
    summer:{name:'六月至日', sign:1, sun:[1,0,0], orbit:[-1,0]},
    autumn:{name:'九月分点', sign:0, sun:[0,0,-1], orbit:[0,1]},
    winter:{name:'十二月至日', sign:-1, sun:[-1,0,0], orbit:[1,0]}
  };
  const places = {'22.8':'南宁','53':'漠河','-34':'34°S','0':'赤道'};
  const axis = { tilt:EARTH_TILT, date:'summer', yaw:.52,pitch:.17, records:new Map() };
  const sky = { date:'summer', latitude:22.8, minute:720, records:new Map(), play:false, resume:false, frame:0 };
  const orbitCanvas = id('orbit-canvas'), globeCanvas = id('globe-canvas'), skyCanvas = id('sky-canvas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let moduleName = 'axis', drawRequest = 0, earthPixels = null, orbitHit = [];
  const worldUp = [0,1,0], prime = [0,0,1];

  function solarVector(latitude, declination, minute) {
    const p = latitude*RAD, d = declination*RAD, h = (minute-720)/4*RAD;
    return [
      -Math.cos(d)*Math.sin(h),
      Math.cos(p)*Math.sin(d)-Math.sin(p)*Math.cos(d)*Math.cos(h),
      Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(h)
    ];
  }
  function altitude(point) { return Math.asin(clamp(point[2],-1,1))/RAD; }
  function dayMinutes(latitude, declination) {
    const horizon = -Math.tan(latitude*RAD)*Math.tan(declination*RAD);
    return Math.acos(clamp(horizon,-1,1))*DAY/Math.PI;
  }
  const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function northAxis() { return [Math.sin(axis.tilt*RAD),Math.cos(axis.tilt*RAD),0]; }
  function dateDelta(date,tilt=EARTH_TILT) { return stages[date].sign*tilt; }
  function clock(minutes) {
    const total=Math.round(clamp(minutes,0,DAY));
    return String(Math.floor(total/60)).padStart(2,'0')+':'+String(total%60).padStart(2,'0');
  }
  function span(minutes) {
    const total=Math.round(minutes);
    return Math.floor(total/60)+' 小时'+(total%60 ? ' '+total%60+' 分':'');
  }
  function degrees(value) {
    const n = Math.round(value*10)/10;
    return (Object.is(n,-0)?'0.0':n.toFixed(1))+'°';
  }
  function latitudeLabel(value) { return value ? Math.abs(value)+'°'+(value>0?'N':'S'):'0° 赤道'; }
  function setText(node,text) { if (node.textContent!==text) node.textContent=text; }
  function pressed(selector,data,value) {
    all(selector).forEach(button=>button.setAttribute('aria-pressed',String(button.dataset[data]===String(value))));
  }

  function frame(canvas) {
    const w=canvas.clientWidth,h=canvas.clientHeight, ratio=Math.min(devicePixelRatio||1,1.7);
    if (!w||!h) return null;
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if (canvas.width!==width || canvas.height!==height) {
      canvas.width=width; canvas.height=height;
    }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    return {ctx,w,h,ratio};
  }
  function text(ctx,value,x,y,style={}) {
    ctx.save();
    ctx.fillStyle=style.color||'#eaf5ff';
    ctx.font=(style.bold?'700 ':'400 ')+(style.size||13)+'px "Microsoft YaHei", sans-serif';
    ctx.textAlign=style.align||'center';
    ctx.textBaseline='middle';
    if (style.outline) {
      ctx.lineWidth=3.5;
      ctx.strokeStyle='#142c3f';
      ctx.strokeText(value,x,y);
    }
    ctx.fillText(value,x,y);
    ctx.restore();
  }
  function line(ctx,points,stroke,width=1,dash=[]) {
    ctx.save();
    ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.setLineDash(dash);
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.stroke(); ctx.restore();
  }
  function circle(ctx,x,y,r,fill,stroke) {
    ctx.beginPath();ctx.arc(x,y,r,0,TAU);
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.stroke(); }
  }

  function backdrop(ctx,w,h) {
    const field=ctx.createLinearGradient(0,0,w,h);
    field.addColorStop(0,'#152b3f');field.addColorStop(.65,'#0f2535');field.addColorStop(1,'#1b3e52');
    ctx.fillStyle=field; ctx.fillRect(0,0,w,h);
    for (let i=1;i<=55;i++) {
      const x=(Math.sin(i*128.31)*57319.3%1+1)%1*w;
      const y=(Math.sin(i*46.79)*32112.6%1+1)%1*h;
      const opacity=(i%4)/10+.13;
      circle(ctx,x,y,i%11===0?1.1:.57,'rgba(192,220,238,'+opacity+')');
    }
  }
  function sunDisk(ctx,x,y,r) {
    const aura=ctx.createRadialGradient(x,y,r*.2,x,y,r*2.6);
    aura.addColorStop(0,'#ffdf9df0');aura.addColorStop(.35,'#ffbc53aa');aura.addColorStop(1,'#f6953400');
    circle(ctx,x,y,r*2.6,aura);
    const surface=ctx.createRadialGradient(x-r*.31,y-r*.29,r*.12,x,y,r);
    surface.addColorStop(0,'#fff3c3');surface.addColorStop(.61,'#ffd478');surface.addColorStop(1,'#f39337');
    circle(ctx,x,y,r,surface);
  }

  function drawOrbit() {
    const scene=frame(orbitCanvas);
    if (!scene) return;
    const {ctx,w,h}=scene;
    backdrop(ctx,w,h);
    const x=w*.50,y=h*.51,rx=w*.315,ry=h*.274;
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);
    ctx.strokeStyle='#719aaf';ctx.lineWidth=1.23;ctx.stroke();
    const [ox,oy]=stages[axis.date].orbit;
    const vx=x+rx*ox,vy=y+ry*oy;
    line(ctx,[[x,y],[vx,vy]],'#ffc979',2,[6,4]);
    sunDisk(ctx,x,y,Math.min(w,h)*.079);
    text(ctx,'太阳',x,y+Math.min(w,h)*.14,{size:w<300?11:13});
    const radians=axis.tilt*RAD, r=Math.min(w,h)*.053;
    const screenAxis=[Math.sin(radians),-Math.cos(radians)*.82];
    orbitHit=[];
    for (const [name,stage] of Object.entries(stages)) {
      const px=x+stage.orbit[0]*rx,py=y+stage.orbit[1]*ry;
      const active=name===axis.date;
      if (active) circle(ctx,px,py,r*1.46,'#164954','#ffc979');
      const shading=ctx.createRadialGradient(px-r*.25,py-r*.45,1,px,py,r);
      shading.addColorStop(0,'#89e5e7');shading.addColorStop(.46,'#418a9d');shading.addColorStop(1,'#1a4257');
      circle(ctx,px,py,r,shading,'#88cada');
      line(ctx,[[px-screenAxis[0]*r*1.51,py-screenAxis[1]*r*1.51],
        [px+screenAxis[0]*r*1.51,py+screenAxis[1]*r*1.51]],active?'#ffc979':'#d0e8ef',1.65);
      const nameGap=stage.orbit[1]<0?r*2.05:r*1.91;
      const ty=py+(stage.orbit[1]<0?-nameGap:nameGap);
      text(ctx,stage.name,px,ty,{bold:active,size:w<300?10:12,color:active?'#ffe0a2':'#d5e8f8',outline:true});
      orbitHit.push({key:name,x:px,y:py,r:Math.max(23,r*1.7)});
    }
    text(ctx,'四处地轴保持平行',x,h-17,{size:w<290?10:12,color:'#b9d6e7'});
  }
  orbitCanvas.addEventListener('pointerup', event=>{
    const bounds=orbitCanvas.getBoundingClientRect();
    const hit=orbitHit.find(p=>Math.hypot(event.clientX-bounds.left-p.x,event.clientY-bounds.top-p.y)<=p.r);
    if (hit) setAxisDate(hit.key);
  });

  const earthSurface=document.createElement('canvas');
  const sourceCanvas=document.createElement('canvas');
  const source=sourceCanvas.getContext('2d',{willReadFrequently:true});
  if (window.planetImages?.earth) {
    const image=new Image();
    image.addEventListener('load',()=>{
      if (!source) return;
      sourceCanvas.width=1024; sourceCanvas.height=512;
      source.drawImage(image,0,0,1024,512);
      earthPixels=source.getImageData(0,0,1024,512).data;
      scheduleDraw();
    },{once:true});
    image.src=window.planetImages.earth;
  }
  function globeBasis() {
    const c=Math.cos(axis.yaw),s=Math.sin(axis.yaw), cp=Math.cos(axis.pitch),sp=Math.sin(axis.pitch);
    return { right:[c,0,-s], up:[-s*sp,cp,-c*sp], front:[s*cp,sp,c*cp] };
  }
  function drawEarthPixels(ctx,rad,x,y,basis,north,sun,ratio) {
    const size=Math.ceil(rad*2*Math.min(1.45,ratio));
    if (earthSurface.width!==size || earthSurface.height!==size) {
      earthSurface.width=size; earthSurface.height=size;
    }
    const sc=earthSurface.getContext('2d');
    const bitmap=sc.createImageData(size,size), out=bitmap.data;
    const equator=cross(north,prime);
    const sourceLR=earthPixels;
    const lightX=dot(sun,basis.right), lightY=dot(sun,basis.up), lightZ=dot(sun,basis.front);
    const northX=dot(north,basis.right), northY=dot(north,basis.up), northZ=dot(north,basis.front);
    const eastX=dot(equator,basis.right), eastY=dot(equator,basis.up), eastZ=dot(equator,basis.front);
    const primeX=dot(prime,basis.right), primeY=dot(prime,basis.up), primeZ=dot(prime,basis.front);
    for (let j=0;j<size;j++) {
      const v=1-2*(j+.5)/size;
      for (let i=0;i<size;i++) {
        const u=2*(i+.5)/size-1, sq=u*u+v*v;
        if (sq>=1) continue;
        const z=Math.sqrt(1-sq);
        const incidence=u*lightX+v*lightY+z*lightZ;
        const shine=incidence>=0?.83+Math.sqrt(incidence)*.37:.30+.03*clamp((incidence+1),0,1);
        const ix=(j*size+i)*4;
        if (sourceLR) {
          const east=u*eastX+v*eastY+z*eastZ, reset=u*primeX+v*primeY+z*primeZ;
          const lambda=Math.atan2(east,reset), latitude=Math.asin(clamp(u*northX+v*northY+z*northZ,-1,1));
          const lon=Math.floor((.25+lambda/TAU+1)%1*1024);
          const lat=Math.min(511,Math.floor((.5-latitude/Math.PI)*512));
          const at=(lat*1024+lon)*4;
          out[ix]=sourceLR[at]*shine+10;
          out[ix+1]=sourceLR[at+1]*shine+19;
          out[ix+2]=sourceLR[at+2]*shine+28;
        } else {
          out[ix]=42*shine+10;out[ix+1]=111*shine+19;out[ix+2]=170*shine+28;
        }
        out[ix+3]=Math.min(255,(1-sq)*size*255);
      }
    }
    sc.putImageData(bitmap,0,0);
    ctx.drawImage(earthSurface,x-rad,y-rad,rad*2,rad*2);
  }
  function drawGlobe() {
    const scene=frame(globeCanvas);
    if (!scene) return;
    const {ctx,w,h,ratio}=scene;
    backdrop(ctx,w,h);
    const x=w*.50,y=h*.49,rad=Math.min(w*.325,h*.369), basis=globeBasis();
    const n=northAxis(),sun=stages[axis.date].sun,east=cross(n,prime);
    const project=a=>[x+rad*dot(a,basis.right),y-rad*dot(a,basis.up)];
    const atmosphere=ctx.createRadialGradient(x,y,rad*.81,x,y,rad*1.12);
    atmosphere.addColorStop(0,'#326d887f');atmosphere.addColorStop(.66,'#65b9d43f');atmosphere.addColorStop(1,'#6fcbef00');
    circle(ctx,x,y,rad*1.12,atmosphere);

    const sx=dot(sun,basis.right),sy=-dot(sun,basis.up),scale=Math.hypot(sx,sy);
    if (scale>.16) {
      const direction=[sx/scale,sy/scale],normal=[-direction[1],direction[0]];
      for (const offset of [-.54,0,.54]) {
        const tip=[x+rad*(direction[0]*1.04+normal[0]*offset),y+rad*(direction[1]*1.04+normal[1]*offset)];
        const start=[tip[0]+direction[0]*w*.48,tip[1]+direction[1]*w*.48];
        line(ctx,[start,tip],'#ffe19b9f',1.3);
        line(ctx,[[tip[0]+direction[0]*7+normal[0]*3.5,tip[1]+direction[1]*7+normal[1]*3.5],tip,
          [tip[0]+direction[0]*7-normal[0]*3.5,tip[1]+direction[1]*7-normal[1]*3.5]],'#ffe1a0',1.4);
      }
      text(ctx,'太阳光',clamp(x+direction[0]*rad*1.41,36,w-33),clamp(y+direction[1]*rad*1.27,47,h-63),
        {size:w<340?11:13,color:'#ffd891',outline:true});
    }
    drawEarthPixels(ctx,rad,x,y,basis,n,sun,ratio);
    circle(ctx,x,y,rad,null,'#9bdaeb');
    function sphereCurve(fn,color,width,dash=[],litOnly=false) {
      ctx.save();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();
      let down=false;
      for (let i=0;i<=160;i++) {
        const point=fn(i*TAU/160),visible=dot(point,basis.front)>=0 && (!litOnly||dot(point,sun)>=0);
        if (!visible) { down=false;continue; }
        const [px,py]=project(point);
        if (down) ctx.lineTo(px,py);else ctx.moveTo(px,py);
        down=true;
      }
      ctx.stroke();ctx.restore();
    }
    const parallel=latitude=>angle=>{
      const vertical=Math.sin(latitude*RAD), radius=Math.cos(latitude*RAD);
      return n.map((value,i)=>vertical*value+radius*(Math.cos(angle)*prime[i]+Math.sin(angle)*east[i]));
    };
    sphereCurve(parallel(0),'#e7f2faac',.85,[3,3]);
    for (const [latitude,color] of [[40,'#a7ffff'],[-40,'#ffc997']]) {
      sphereCurve(parallel(latitude),color+'6a',.8,[3,3]);
      sphereCurve(parallel(latitude),color,1.5,[],true);
    }
    const e0=cross(worldUp,sun),e1=cross(sun,e0);
    sphereCurve(a=>e0.map((v,i)=>v*Math.cos(a)+e1[i]*Math.sin(a)),'#faffffd4',1.05,[3,4]);
    const top=project(n.map(v=>v*1.24)), bottom=project(n.map(v=>v*-1.24));
    const verticalTop=project([0,1.22,0]), verticalBottom=project([0,-1.22,0]);
    if (axis.tilt>0) line(ctx,[verticalBottom,verticalTop],'#b5d6e083',.95,[3,5]);
    line(ctx,[top,bottom],'#fada9a',1.4,[6,4]);
    circle(ctx,...project(n),3.2,'#ffe0a3');
    text(ctx,'北端',clamp(top[0]+8,22,w-22),clamp(top[1]-7,16,h-20),{size:w<320?10:12,color:'#ffe6a8',outline:true});
    const [px,py]=project(sun);
    if (dot(sun,basis.front)>.012) {
      circle(ctx,px,py,5.2,null,'#ffcb78');
      circle(ctx,px,py,2.3,'#ffe1aa');
    }
    text(ctx,'青线 40°N    橙线 40°S    虚线  晨昏线',Math.max(9,w*.027),h-16,
      {align:'left',size:w<365?9:11,color:'#d2eaf9',outline:true});
  }

  function drawSky() {
    const scene=frame(skyCanvas);
    if (!scene) return;
    const {ctx,w,h}=scene;
    const delta=dateDelta(sky.date), p=solarVector(sky.latitude,delta,sky.minute);
    const bright=clamp((p[2]+.17)*1.29,0,1);
    const noonColor=ctx.createLinearGradient(0,0,0,h);
    function graduated(a,b) {
      return 'rgb('+a.map((value,i)=>Math.round(value+(b[i]-value)*bright)).join(',')+')';
    }
    noonColor.addColorStop(0,graduated([12,25,42],[25,74,112]));
    noonColor.addColorStop(.69,graduated([31,52,76],[83,137,167]));
    noonColor.addColorStop(1,graduated([49,64,84],[135,177,186]));
    ctx.fillStyle=noonColor;ctx.fillRect(0,0,w,h);
    const horizonAt=h*.70;
    const rad=Math.min(w*.402,h*.633), ox=w*.50, oy=horizonAt;
    const yaw=.58,pitch=.33,c=Math.cos(yaw),s=Math.sin(yaw);
    const project=(east,north,up)=>[ox+rad*(c*east+s*north),
      oy-rad*(Math.sin(pitch)*(-s*east+c*north)+Math.cos(pitch)*up)];
    const location=(a,r,alt)=>project(r*Math.sin(a),r*Math.cos(a),alt);
    const angles=Array.from({length:121},(_,i)=>i*TAU/120);
    const horizon=angles.map(a=>location(a,1,0));
    ctx.beginPath();
    horizon.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.fillStyle='#183a4bc2';ctx.closePath();ctx.fill();
    for (const radius of [.25,.50,.75]) line(ctx,angles.map(a=>location(a,radius,0)),'#abcada56',.7,[4,4]);
    for (const az of [0,45,90,135,180,225,270,315]) line(ctx,[[ox,oy],location(az*RAD,1,0)],'#b1d2e063',.7,[4,4]);
    line(ctx,horizon,'#dbedf6ba',1.35);
    const zenith=project(0,0,1);
    line(ctx,[[ox,oy],zenith],'#d1e7ef80',.9,[4,5]);
    for (const level of [30,60]) {
      const radians=level*RAD;
      const shelf=angles.map(a=>location(a,Math.cos(radians),Math.sin(radians)));
      line(ctx,shelf,'#cae4ef63',.8,[4,4]);
      const [x,y]=location(75*RAD,Math.cos(radians),Math.sin(radians));
      text(ctx,level+'°',x+10,y-2,{size:w<410?10:12,color:'#f1fbff',outline:true});
    }
    for (const bearing of [0,90,180,270]) {
      const meridian=Array.from({length:25},(_,i)=>{
        const a=i*Math.PI/48;
        return location(bearing*RAD,Math.cos(a),Math.sin(a));
      });
      line(ctx,meridian,'#d1e7ef52',.9);
    }
    function track(date,color,pattern,thin) {
      const decl=dateDelta(date), half=dayMinutes(sky.latitude,decl)/2, rise=720-half;
      const trail=Array.from({length:145},(_,i)=>{
        const [e,n,u]=solarVector(sky.latitude,decl,rise+2*half*i/144);
        return project(e,n,Math.max(0,u));
      });
      if (!thin) line(ctx,trail,'#2f3942bd',4.4);
      line(ctx,trail,color,thin?1.8:2.55,pattern);
      if (!thin) {
        circle(ctx,...trail[0],3.4,'#ffdfab','#5b6d78');
        circle(ctx,...trail[trail.length-1],3.4,'#ffdfab','#5b6d78');
      }
    }
    const counterpart=sky.date==='summer'?'winter':'summer';
    const otherSeen=sky.records.has(sky.latitude+'|'+counterpart);
    if (otherSeen) track(counterpart,'#a0f6f6',[7,5],true);
    track(sky.date,'#ffe093',[],false);
    for (const [bearing,char] of [[0,'北'],[90,'东'],[180,'南'],[270,'西']]) {
      const [x,y]=location(bearing*RAD,1.13,0);
      text(ctx,char,clamp(x,12,w-12),clamp(y,21,h-15),{bold:true,outline:true,size:w<480?13:16});
    }
    text(ctx,'天顶',zenith[0]+9,Math.max(14,zenith[1]-8),{align:'left',size:w<480?10:12,color:'#d5ecf6',outline:true});
    circle(ctx,ox,oy,3.6,'#edf7ff','#315669');
    text(ctx,'观测点',ox+9,oy+12,{align:'left',size:w<480?10:12,color:'#d5ecf6',outline:true});
    if (p[2]>-1e-8) {
      const [x,y]=project(...p);
      const [gx,gy]=project(p[0],p[1],0);
      line(ctx,[[x,y],[gx,gy]],'#fff1d5b7',.95,[4,4]);
      const radius=w<450?6:8.6;
      sunDisk(ctx,x,y,radius);
      text(ctx,clock(sky.minute),x+radius+4,y-5,{align:'left',color:'#fff5de',size:w<450?10:12,outline:true});
    } else {
      text(ctx,'此刻太阳在地平线下',15,h-17,{align:'left',color:'#daebfa',size:w<450?11:13,outline:true});
    }
    setText(id('sky-legend'),otherSeen?'黄线 当前节气 · 青虚线 已记录的'+stages[counterpart].name:'黄线表示日出至日落的视运动');
  }

  function updateAxis() {
    const delta=dateDelta(axis.date,axis.tilt);
    setText(id('declination'),latitudeLabel(delta));
    setText(id('north-day'),span(dayMinutes(40,delta)));
    setText(id('south-day'),span(dayMinutes(-40,delta)));
    pressed('[data-tilt]','tilt',axis.tilt);
    pressed('[data-orbit]','orbit',axis.date);
    scheduleDraw();
  }
  function updateSky() {
    const delta=dateDelta(sky.date), sun=solarVector(sky.latitude,delta,sky.minute);
    const arc=dayMinutes(sky.latitude,delta), rise=720-arc/2, set=720+arc/2;
    const local=clock(sky.minute);
    const azimuth=Math.hypot(sun[0],sun[1])<1e-9?null:(Math.atan2(sun[0],sun[1])/RAD+360)%360;
    const directions=['北','东北','东','东南','南','西南','西','西北'];
    setText(id('cur-alt'),degrees(altitude(sun)));
    setText(id('cur-az'),sun[2]<-1e-8?'地平线下':azimuth===null?'天顶':directions[Math.round(azimuth/45)%8]+' '+degrees(azimuth));
    setText(id('noon-alt'),degrees(altitude(solarVector(sky.latitude,delta,720))));
    setText(id('sky-daylength'),span(arc));
    setText(id('clock-label'),local);
    setText(id('sunrise-set'),'日出 '+clock(rise)+' · 日落 '+clock(set));
    setText(id('sky-meta'),places[String(sky.latitude)]+' · '+(sky.date==='spring'?'分点':stages[sky.date].name));
    id('local-time').value=sky.minute;
    id('local-time').setAttribute('aria-valuetext',local);
    id('day-lit').style.left=100*rise/DAY+'%';
    id('day-lit').style.width=100*arc/DAY+'%';
    id('day-marker').style.left=100*sky.minute/DAY+'%';
    pressed('[data-latitude]','latitude',sky.latitude);
    pressed('[data-sky-season]','skySeason',sky.date);
    scheduleDraw();
  }
  function scheduleDraw() {
    if (!drawRequest) drawRequest=requestAnimationFrame(()=>{
      drawRequest=0;
      if (moduleName==='axis') {drawOrbit();drawGlobe();}
      else drawSky();
    });
  }

  function clearAnswer(form,id) {
    form.reset();
    const message= document.getElementById(id);
    message.textContent='';
    delete message.dataset.result;
  }
  function blankRow(tbody,columns,placeholder) {
    const row=document.createElement('tr'), cell=document.createElement('td');
    cell.colSpan=columns;cell.textContent=placeholder;cell.className='micro';row.append(cell);tbody.append(row);
  }
  function insertRows(tbody,rowValues) {
    for (const values of rowValues) {
      const row=document.createElement('tr');
      for (const value of values) {
        const cell=document.createElement('td');
        cell.textContent=value;row.append(cell);
      }
      tbody.append(row);
    }
  }
  const solstices=['summer','winter'];
  function renderAxisRecords() {
    const rows=id('axis-rows');
    rows.replaceChildren();
    const values=[];
    for (const tilt of [EARTH_TILT,0]) {
      for (const date of solstices) {
        const record=axis.records.get(tilt+'|'+date);
        if (record) values.push([tilt+'°',stages[date].name,latitudeLabel(record.delta),span(record.north),span(record.south)]);
      }
    }
    if (!values.length) blankRow(rows,5,'选择两个至日，分别记录两种倾角。');
    else insertRows(rows,values);
    setText(id('axis-count'),values.length+' / 4');
    id('axis-check').hidden=values.length<4;
  }
  function renderSkyRecords() {
    const rows=id('sky-rows'), values=[];
    rows.replaceChildren();
    for (const date of solstices) {
      const record=sky.records.get(sky.latitude+'|'+date);
      if (record) values.push([latitudeLabel(sky.latitude),stages[date].name,degrees(record.noon),span(record.day)]);
    }
    if (!values.length) blankRow(rows,4,'同一纬度记录两个至日，比较正午和日出日落。');
    else insertRows(rows,values);
    setText(id('sky-count'),values.length+' / 2');
    id('sky-check').hidden=values.length<2;
  }
  function setAxisDate(value) { axis.date=value;updateAxis(); }

  all('[data-tilt]').forEach(button=>button.addEventListener('click',()=>{
    axis.tilt=Number(button.dataset.tilt);
    updateAxis();
  }));
  all('[data-orbit]').forEach(button=>button.addEventListener('click',()=>setAxisDate(button.dataset.orbit)));
  id('axis-record').addEventListener('click',()=>{
    if (!solstices.includes(axis.date)) {
      setText(id('axis-message'),'分点可以观察。请把两个至日记入对照表。');
      return;
    }
    const delta=dateDelta(axis.date,axis.tilt);
    axis.records.set(axis.tilt+'|'+axis.date,{delta,north:dayMinutes(40,delta),south:dayMinutes(-40,delta)});
    renderAxisRecords();
    setText(id('axis-message'),axis.records.size===4?'四组已齐。先定倾角、横向比日期，再核对解释。':
      '已记录 '+axis.tilt+'° · '+stages[axis.date].name+'。');
  });
  id('axis-clear').addEventListener('click',()=>{
    axis.records.clear();clearAnswer(id('axis-check'),'axis-feedback');setText(id('axis-message'),'');renderAxisRecords();
  });
  id('axis-check').addEventListener('submit',event=>{
    event.preventDefault();
    const choice=new FormData(event.currentTarget).get('axis-answer'), reply=id('axis-feedback');
    if (choice==='tilt') {
      reply.dataset.result='ok';
      setText(reply,'0° 时两个至日南北都各 12 小时。现实地轴的倾斜，随公转让半球轮流朝向太阳，直射纬度和昼长随之改变。');
    } else {
      reply.dataset.result='retry';
      setText(reply,choice==='distance'?'圆轨道上的日地间距相同。看两处地轴方向与太阳光的关系。':
        '两组都按每天自转一周。对比公转位置一换，哪个半球更朝向太阳。');
    }
  });

  function resetOrbitView() { axis.yaw=.52;axis.pitch=.17;scheduleDraw(); }
  function rotate(azimuth,elevation=0) {
    axis.yaw=(axis.yaw+azimuth)%TAU;
    axis.pitch=clamp(axis.pitch+elevation,-.68,.68);
    scheduleDraw();
  }
  let drag=null;
  globeCanvas.addEventListener('pointerdown',event=>{
    if ((event.pointerType==='mouse'&&event.button!==0)||drag) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    globeCanvas.setPointerCapture(event.pointerId);
  });
  globeCanvas.addEventListener('pointermove',event=>{
    if (drag?.id!==event.pointerId) return;
    rotate((drag.x-event.clientX)*.009,(event.clientY-drag.y)*.008);
    drag.x=event.clientX;drag.y=event.clientY;
  });
  globeCanvas.addEventListener('lostpointercapture',()=>{drag=null;});
  globeCanvas.addEventListener('pointercancel',()=>{drag=null;});
  globeCanvas.addEventListener('keydown',event=>{
    const delta={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,.14],ArrowDown:[0,-.14]}[event.key];
    if (delta) rotate(...delta);
    else if (event.key==='Home') resetOrbitView();
    else return;
    event.preventDefault();
  });
  all('[data-rotate]').forEach(button=>button.addEventListener('click',()=>rotate(Number(button.dataset.rotate)*.25)));
  id('reset-view').addEventListener('click',resetOrbitView);

  all('[data-latitude]').forEach(button=>button.addEventListener('click',()=>{
    const newLatitude=Number(button.dataset.latitude);
    if (newLatitude!==sky.latitude) {
      clearAnswer(id('sky-check'),'sky-feedback');
      setText(id('sky-message'),'');
    }
    sky.latitude=newLatitude;renderSkyRecords();updateSky();
  }));
  all('[data-sky-season]').forEach(button=>button.addEventListener('click',()=>{
    sky.date=button.dataset.skySeason;updateSky();
  }));
  function stopSky() {
    sky.play=false;
    if (sky.frame) cancelAnimationFrame(sky.frame);
    sky.frame=0;
    setText(id('play-day'),sky.resume&&sky.minute<DAY?'继续播放':'播放一日');
    id('play-day').setAttribute('aria-pressed','false');
  }
  function setSkyTime(minute) { sky.resume=false;stopSky();sky.minute=minute;updateSky(); }
  id('local-time').addEventListener('input',event=>setSkyTime(Number(event.target.value)));
  all('[data-sky-time]').forEach(button=>button.addEventListener('click',()=>setSkyTime(Number(button.dataset.skyTime))));
  id('play-day').addEventListener('click',()=>{
    if (sky.play) {stopSky();return;}
    if (!sky.resume || sky.minute>=DAY) sky.minute=0;
    sky.play=true;
    sky.resume=true;
    setText(id('play-day'),'暂停');
    id('play-day').setAttribute('aria-pressed','true');
    let before=0,elapsed=0;
    function time(now) {
      if (!sky.play) return;
      if (before) elapsed+=Math.min(120,now-before)*(reduced.matches?.16:.24);
      before=now;
      if (elapsed>=15) {
        const steps=Math.floor(elapsed/15);
        elapsed%=15;
        sky.minute=Math.min(DAY,sky.minute+steps*15);
        updateSky();
      }
      if (sky.minute<DAY) sky.frame=requestAnimationFrame(time);
      else stopSky();
    }
    updateSky();
    sky.frame=requestAnimationFrame(time);
  });
  id('sky-record').addEventListener('click',()=>{
    if (!solstices.includes(sky.date)) {
      setText(id('sky-message'),'分点适合观察，请记录两个至日作对照。');
      return;
    }
    const d=dateDelta(sky.date), key=sky.latitude+'|'+sky.date;
    sky.records.set(key,{noon:altitude(solarVector(sky.latitude,d,720)), day:dayMinutes(sky.latitude,d)});
    renderSkyRecords();scheduleDraw();
    setText(id('sky-message'),id('sky-check').hidden?'已记 '+stages[sky.date].name+'。固定纬度，再记录另一个至日。':
      '同一纬度两条轨迹已齐。比较最高点与白昼时长。');
  });
  id('sky-clear').addEventListener('click',()=>{
    sky.records.clear();clearAnswer(id('sky-check'),'sky-feedback');setText(id('sky-message'),'');renderSkyRecords();scheduleDraw();
  });
  id('sky-check').addEventListener('submit',event=>{
    event.preventDefault();
    const choice=new FormData(event.currentTarget).get('sky-answer'), reply=id('sky-feedback');
    if (choice==='both') {
      reply.dataset.result='ok';
      setText(reply,'看最高点读正午高度。看轨迹两端与地平线相交的时刻，两者相减才是白昼。');
    } else {
      reply.dataset.result='retry';
      setText(reply,'12:00 都是当地正午。还要观察日出、日落和正午高度这几处。');
    }
  });
  function showModule() {
    moduleName=location.hash==='#sky'?'sky':'axis';
    const active=moduleName==='axis';
    id('axis-module').hidden=!active;id('sky-module').hidden=active;
    if (active) {
      id('axis-button').setAttribute('aria-current','page');id('sky-button').removeAttribute('aria-current');
      setText(id('question'),'地轴不倾斜，南北昼长还会交换吗？');
      stopSky();updateAxis();
    } else {
      id('axis-button').removeAttribute('aria-current');id('sky-button').setAttribute('aria-current','page');
      setText(id('question'),'太阳在天空怎么走？');
      updateSky();
    }
  }
  window.addEventListener('hashchange',showModule);

  const lesson=id('lesson'), full=id('full'), rest=[document.querySelector('.site-header'),document.querySelector('.page-foot')];
  let fallback=false;
  function syncFull() {
    const on=fallback||document.fullscreenElement===lesson;
    lesson.classList.toggle('fullscreen-mode',on);
    lesson.classList.toggle('fullscreen-fallback',fallback);
    document.body.classList.toggle('has-geography-fullscreen',on);
    setText(full,on?'退出全屏':'全屏演示');
    full.setAttribute('aria-pressed',String(on));
    rest.forEach(node=>{node.inert=on;});
    scheduleDraw();
  }
  full.addEventListener('click',async()=>{
    if (fallback) fallback=false;
    else if (document.fullscreenElement===lesson) await document.exitFullscreen();
    else {
      try {
        if (!document.fullscreenEnabled) throw new Error('fullscreen unavailable');
        await lesson.requestFullscreen();
      } catch {
        fallback=true;
      }
    }
    syncFull();
  });
  document.addEventListener('fullscreenchange',syncFull);
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape'&&fallback) {
      fallback=false;syncFull();full.focus();
    }
  });
  const observer=new ResizeObserver(scheduleDraw);
  [orbitCanvas,globeCanvas,skyCanvas].forEach(element=>observer.observe(element));
  renderAxisRecords();renderSkyRecords();showModule();
})();

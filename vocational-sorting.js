(function () {
  'use strict';

  const byId = id => document.getElementById(id);
  const clamp = (x, min = 0, max = 1) => Math.min(Math.max(x, min), max);
  const lerp = (a, b, x) => a + (b - a) * x;
  const elapsedFormat = value => Math.round(value) + ' ms';
  const sameSpeed = (a,b) => Math.abs(a-b) < .00001;
  const MODEL = Object.freeze({ distance: .60, actuation: 150, tolerance: 80 });
  const LINE = Object.freeze({ start: -5.3, sensor: -2.7, pusher: 1.8, straight: 6.5, sort: 3.25 });
  const OUTCOME = { success: '分流成功', early: '过早漏分', late: '过晚漏分' };
  const maxTime = 2000;

  function calculate(speed, delay, phase) {
    const arrival = MODEL.distance / speed * 1000;
    const push = delay + MODEL.actuation;
    const delta = push - arrival;
    const result = Math.abs(delta) <= MODEL.tolerance + .001 ? 'success' : delta < 0 ? 'early' : 'late';
    const entry = (LINE.start - LINE.sensor) / (LINE.pusher - LINE.sensor) * arrival;
    const intercept = Math.max(arrival,push);
    const exit = (LINE.straight - LINE.sensor) / (LINE.pusher - LINE.sensor) * arrival;
    const finish = Math.max((result === 'success' ? intercept : exit) + 550, push + 190);
    let letter = '补测';
    if (phase === 2) letter = 'C';
    else if (delay === 900 && sameSpeed(speed,.60)) letter = 'A';
    else if (delay === 900 && sameSpeed(speed,.80)) letter = 'B';
    return { speed, delay, arrival, push, delta, result, entry, intercept, exit, finish, letter };
  }

  function machinePose(trial, time) {
    if (!trial) return { x:LINE.start, z:0, y:0, corner:0, rod:0, beam:false, belt:0, outcome:'' };
    const travel = (LINE.pusher - LINE.sensor) / trial.arrival;
    const crossing = LINE.sensor + time * travel;
    let x = clamp(crossing,LINE.start,LINE.straight), z = 0, y = 0, corner = 0;
    if (trial.result === 'success' && time >= trial.intercept) {
      const progress = clamp((time - trial.intercept) / 480);
      x = lerp(LINE.sensor + trial.intercept * travel, LINE.pusher, progress);
      z = LINE.sort * progress;
      y = -1.31 * clamp((progress - .31) / .69);
      corner = progress * .57;
    }
    if (trial.result !== 'success' && time >= trial.exit) {
      y = -.96 * clamp((time - trial.exit) / 360);
      corner = -.27 * clamp((time - trial.exit) / 280);
    }
    const at = time - trial.delay;
    const rod = at < MODEL.actuation ? clamp(at / MODEL.actuation) : clamp(1 - (at - MODEL.actuation - 100) / 180);
    return {
      x, z, y, corner, rod, belt:(time - trial.entry) * travel,
      beam:time >= 0 && time * travel < .65,
      outcome:time >= (trial.result === 'success' ? trial.intercept + 390 : trial.exit + 250) ? trial.result : ''
    };
  }

  const canvas = byId('machine-view');
  const flat = byId('machine-flat');
  const anchorNames = ['sensor', 'gate', 'pass', 'reject'];

  function positionTag(name, x, y) {
    const el = byId(name+'-tag');
    el.style.left = clamp(x, .09, .91) * 100 + '%';
    el.style.top = clamp(y, .11, .94) * 100 + '%';
  }

  function createMachine3D() {
    const T = window.WeduGardenThree;
    if (!T) return null;
    const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    const scene = new T.Scene(), machine = new T.Group();
    const camera = new T.PerspectiveCamera(36,1,.1,65);
    scene.add(machine);
    const light = new T.DirectionalLight(0xd8f7ff,2.6);
    light.position.set(-4.2,8.6,7);
    const edge = new T.DirectionalLight(0x63b7f9,.94);
    edge.position.set(3,2,-6);
    scene.add(light,edge,new T.HemisphereLight(0xa3c2e3,0x20344c,1.18));
    const plain = new T.BoxGeometry(1,1,1), bevel = new T.RoundedBoxGeometry(1,1,1,2,.074);
    const cylinder = new T.CylinderGeometry(1,1,1,20);
    const material = (color,roughness=.65,options={}) => new T.MeshStandardMaterial({color,roughness,...options});
    const frame = material(0x4a6279,.57,{metalness:.25});
    const rail = material(0x809cab,.50,{metalness:.24});
    const steel = material(0xa6b8bc,.45,{metalness:.23});
    const black = material(0x1c252e,.83);
    const foot = material(0x273544,.90);
    const beltSurface = material(0x24384a,.88);
    const strip = material(0x3a5565,.92);
    const warning = material(0xde9b35,.57);
    const sensorCase = material(0x28889b,.53);
    const sensorLens = material(0x75edf3,.46,{emissive:0x2dc9d4,emissiveIntensity:.65});
    const highlight = material(0xffcd6a,.65,{emissive:0x9f620c,emissiveIntensity:.42});
    const beamMaterial = material(0x4cbcdf,.70,{emissive:0x1b9fcf,emissiveIntensity:.8,transparent:true,opacity:.75});
    const servo = material(0x3388ae,.44);
    const sorted = material(0x488d75,.68);
    const missed = material(0xaa6f4a,.69);
    const sticker = material(0xbacedd,.71);
    const ink = material(0x466779,.66);
    const kraft = material(0xb67845,.88);
    const tape = material(0xe2b467,.72);
    const floorMark = material(0x48627a,.9);
    const terminalWhite = material(0x9cbac8,.75);
    function place(geometry,surface,x,y,z,sx,sy,sz,parent=machine) {
      const item = new T.Mesh(geometry,surface);
      item.position.set(x,y,z);
      item.scale.set(sx,sy,sz);
      parent.add(item);
      return item;
    }
    const box = (m,x,y,z,sx,sy,sz,parent) => place(bevel,m,x,y,z,sx,sy,sz,parent);
    const bare = (m,x,y,z,sx,sy,sz,parent) => place(plain,m,x,y,z,sx,sy,sz,parent);
    const tube = (m,x,y,z,r,length,parent) => {
      const item = place(cylinder,m,x,y,z,r,length,r,parent);
      item.rotation.x = Math.PI / 2;
      return item;
    };

    const floor = new T.Mesh(new T.PlaneGeometry(110,86),material(0x1b3449,.95,{
      transparent:true,opacity:.80
    }));
    floor.position.set(0,-1.28,0);
    floor.rotation.x=-Math.PI/2;
    machine.add(floor);
    for (let i=-10;i<=10;i++) {
      bare(floorMark,i,-1.271,0,.014,.004,19.7);
      bare(floorMark,0,-1.269,i,22,.004,.015);
    }
    for (const x of [-5.0,-2.1,0.9,4.8]) {
      for (const z of [-.85,.85]) {
        box(frame,x,-.53,z,.19,1.41,.19);
        box(foot,x,-1.13,z,.50,.19,.46);
        box(steel,x,-.85,z,.237,.075,.237);
      }
      box(frame,x,-.54,0,.12,.13,1.83);
    }
    box(black,-.35,.10,0,11.55,.30,2.20);
    box(beltSurface,-.35,.27,0,11.44,.08,2.00);
    for (const x of [-5.93,5.27]) {
      tube(rail,x,.215,0,.19,2.42);
      tube(steel,x,.215,1.20,.115,.25);
      tube(steel,x,.215,-1.20,.115,.25);
    }
    for (const z of [-1.06,1.06]) {
      box(frame,-.32,.21,z,11.68,.37,.17);
      bare(rail,-.32,.391,z,11.55,.043,.098);
      for (let i=0;i<12;i++) {
        const boltY=.27;
        box(steel,-5.62+i*.97,boltY,z*1.08,.073,.073,.048);
      }
    }
    const slats=[];
    for (let i=0;i<41;i++) slats.push(bare(strip,0,.313,0,.026,.017,1.98));
    for (const z of [-.91,.91]) {
      bare(rail,-.30,.32,z,11.30,.014,.038);
    }

    for (const z of [-1.285,1.285]) {
      box(steel,LINE.sensor,.60,z,.18,1.04,.185);
      box(sensorCase,LINE.sensor,1.13,z,.31,.27,.32);
      const lens=tube(sensorLens,LINE.sensor,1.12,z*.88,.085,.075);
      lens.rotation.z=Math.PI/2;
    }
    const beam=tube(beamMaterial,LINE.sensor,1.112,0,.012,2.26);
    bare(sensorLens,LINE.sensor,.32,0,.07,.012,1.97);

    box(frame,LINE.pusher,.28,-1.53,.69,.39,1.01);
    box(servo,LINE.pusher,.72,-1.71,.57,.47,.84);
    box(rail,LINE.pusher,.75,-1.28,.57,.39,.16);
    box(terminalWhite,LINE.pusher,.955,-1.72,.36,.025,.38);
    const rod=tube(steel,LINE.pusher,.72,-.938,.081,.73);
    const plate=box(warning,LINE.pusher,.72,-.62,.59,.34,.12);
    const lamp=box(sensorLens,LINE.pusher,1.036,-1.77,.18,.14,.20);
    for (const side of [-1,1]) bare(highlight,LINE.pusher+side*.34,.32,0,.044,.015,1.96);

    function bin(x,z,w,d,tone) {
      box(tone,x,-1.00,z,w,.21,d);
      box(black,x,-.874,z,w*.89,.10,d*.86);
      for (const side of [-1,1]) {
        box(tone,x+w*.48*side,-.658,z,.16,.73,d);
        box(tone,x,-.658,z+d*.48*side,w,.73,.16);
        box(steel,x+w*.48*side,-.277,z,.183,.052,d);
        box(steel,x,-.277,z+d*.48*side,w,.052,.195);
      }
    }
    bin(LINE.pusher,LINE.sort,1.69,1.82,sorted);
    bin(LINE.straight,.014,1.69,2.21,missed);
    const chute = box(rail,LINE.pusher,-.08,1.87,1.07,.096,1.62);
    chute.rotation.x=.48;
    for (const w of [-.59,.59]) {
      const edge = box(sorted,LINE.pusher+w,-.003,1.89,.13,.105,1.66);
      edge.rotation.x=.48;
    }
    const runner = box(rail,5.65,.04,0,1.07,.10,2.09);
    runner.rotation.z=-.39;

    const parcel=new T.Group();
    machine.add(parcel);
    box(kraft,0,0,0,.81,.58,.72,parcel);
    bare(tape,0,.291,0,.79,.023,.17,parcel);
    bare(tape,-.400,.145,0,.018,.297,.17,parcel);
    bare(tape,.400,.145,0,.018,.297,.17,parcel);
    box(sticker,.06,.028,.362,.35,.19,.013,parcel);
    for (let i=0;i<8;i++) bare(ink,-.075+i*.033,.036,.372,i%3===0?.015:.008,.096,.017,parcel);
    const markers = {
      sensor:new T.Vector3(LINE.sensor,1.31,-1.24),
      gate:new T.Vector3(LINE.pusher,1.18,-1.73),
      pass:new T.Vector3(LINE.pusher,.40,LINE.sort+.39),
      reject:new T.Vector3(LINE.straight,.25,.23)
    };

    let prevWidth=0, prevHeight=0;
    return pose => {
      const { clientWidth: width, clientHeight: height }=canvas;
      if (!width || !height) return;
      if (prevWidth !== width || prevHeight !== height) {
        prevWidth=width; prevHeight=height;
        camera.aspect=width/height;
        const distance=13.24 * Math.max(.92,2.18/camera.aspect);
        camera.position.set(.24*distance,.51*distance,.83*distance);
        camera.lookAt(.28,-.44,.73);
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.7));
        renderer.setSize(width,height,false);
        camera.updateMatrixWorld();
        for (const name of anchorNames) {
          const p=markers[name].clone().project(camera);
          positionTag(name,(p.x+1)/2,(1-p.y)/2);
        }
      }
      parcel.position.set(pose.x,.625+pose.y,pose.z);
      parcel.rotation.y=pose.corner;
      if (pose.rod === 0) beamMaterial.opacity=pose.beam?.14:.61;
      else beamMaterial.opacity=pose.beam?.14:.45;
      plate.position.z=-.62+pose.rod*1.00;
      rod.position.z=-.938+pose.rod*.50;
      rod.scale.y=.73+pose.rod;
      lamp.material=pose.rod>.97?highlight:sensorLens;
      slats.forEach((item,i)=>{ item.position.x=-5.92+((i*11.2/41+pose.belt)%11.2); });
      renderer.render(scene,camera);
    };
  }

  function drawFlat(pose) {
    const {clientWidth:w,clientHeight:h}=flat;
    if (!w || !h) return;
    const ratio=Math.min(devicePixelRatio||1,1.7);
    if (flat.width !== Math.round(w*ratio) || flat.height !== Math.round(h*ratio)) {
      flat.width=Math.round(w*ratio);
      flat.height=Math.round(h*ratio);
    }
    const c=flat.getContext('2d');
    if (!c) return;
    c.setTransform(ratio,0,0,ratio,0,0);
    c.clearRect(0,0,w,h);
    const unit=Math.min(w/15.9,h/7.6), ox=w*.47, oy=h*.40;
    const px=x=>ox+x*unit, py=y=>oy+y*unit;
    const fill=(x,y,width,height,color)=>{ c.fillStyle=color; c.fillRect(px(x),py(y),width*unit,height*unit); };
    c.strokeStyle='#56708952';
    c.lineWidth=1;
    c.beginPath();
    for (let x=-10;x<=10;x++){ c.moveTo(px(x),0); c.lineTo(px(x),h); }
    for (let y=-5;y<=6;y++){ c.moveTo(0,py(y)); c.lineTo(w,py(y)); }
    c.stroke();
    fill(-6.15,-1.13,11.53,2.25,'#8097ac');
    fill(-5.98,-.94,11.17,1.89,'#1a2c3f');
    for (let i=0;i<35;i++) fill(-5.93+(i*11.1/35+pose.belt)%11.1,-.90,.035,1.80,'#3e6274');
    fill(LINE.straight-.83,-.95,1.66,1.90,'#b27554');
    fill(LINE.straight-.64,-.74,1.28,1.48,'#513a38');
    fill(LINE.pusher-.56,.97,1.12,1.54,'#739aab');
    fill(LINE.pusher-.83,LINE.sort-.86,1.66,1.72,'#529378');
    fill(LINE.pusher-.65,LINE.sort-.69,1.30,1.38,'#244d49');
    fill(LINE.sensor-.11,-1.39,.22,2.75,pose.beam?'#2f5868':'#7cdef2');
    for (const z of [-1.49,1.13]) fill(LINE.sensor-.23,z,.46,.39,'#55a8b7');
    for (const right of [-.33,.31]) fill(LINE.pusher+right,-.98,.045,1.97,'#ddad64');
    fill(LINE.pusher-.30,-2.01,.60,.80,'#3691ba');
    fill(LINE.pusher-.065,-1.31,.13,.69+pose.rod,'#b6cbd6');
    fill(LINE.pusher-.27,-.67+pose.rod,.54,.18,'#e5a347');
    c.save();
    c.translate(px(pose.x),py(pose.z));
    c.rotate(pose.corner);
    c.fillStyle='#d69b64';
    c.fillRect(-.39*unit,-.34*unit,.78*unit,.68*unit);
    c.fillStyle='#f8ce8c'; c.fillRect(-.39*unit,-.08*unit,.78*unit,.16*unit);
    c.restore();
    [
      [LINE.sensor,-1.50],[LINE.pusher,-2.1],[LINE.pusher,LINE.sort+.55],[LINE.straight,.93]
    ].forEach(([x,y],i)=>positionTag(anchorNames[i],px(x)/w,py(y)/h));
  }

  let paintMachine=drawFlat;
  function flatMode() {
    canvas.hidden=true;
    flat.hidden=false;
    paintMachine=drawFlat;
  }
  try {
    const render=createMachine3D();
    if (!render) throw new Error('local 3d renderer unavailable');
    paintMachine=render;
    flat.hidden=true;
  } catch {
    flatMode();
  }

  const settings=byId('settings'), speed=byId('belt-speed'), wait=byId('delay');
  const transport=byId('transport'), runButton=byId('run'), pauseButton=byId('pause'), stepButton=byId('step');
  const panes=[...document.querySelectorAll('[data-pane]')], steps=[...document.querySelectorAll('[data-stage]')];
  const compareForm=byId('cause'), tuneButton=byId('start-tuning'), records=[];
  let stage=0, unlocked=0, active=null, shown=null, rewatch=null, guess='', causeConfirmed=false;
  let clock=0, raf=0, paused=false, lastFrame=0;

  function preview() {
    const pose=machinePose(shown,clock);
    paintMachine(pose);
    const running=shown && clock < shown.finish;
    let state='待机', kind='';
    if (shown && !running) {
      state=OUTCOME[shown.result]; kind=shown.result;
    } else if (shown) {
      if (pose.outcome) { state=OUTCOME[pose.outcome]; kind=pose.outcome; }
      else if (clock >= Math.max(shown.arrival,shown.push)) state='到达与推出均已记录';
      else if (clock >= shown.push) state='推杆有效推出';
      else if (clock >= shown.arrival) state='纸箱到达推杆位';
      else if (clock >= shown.delay) state='控制输出，推杆动作';
      else if (clock >= 0) state='光电门已检测';
      else state='纸箱进入输送带';
    }
    const status=byId('machine-status');
    if (status.textContent !== state) status.textContent=state;
    status.dataset.kind=kind;
  }

  const timeIds=['command-time','arrival-time','push-time','timing-delta'];
  const timeWindow=byId('time-window'), arrivalMark=byId('time-arrival'), triggerMark=byId('time-trigger'), playhead=byId('playhead');
  const pos=value=>clamp(value/maxTime)*100+'%';
  function setLabel(id,text) {
    const node=byId(id);
    if (node.textContent !== text) node.textContent=text;
  }
  function deltaText(delta) {
    const n=Math.round(delta);
    if (!n) return '0 ms';
    return (n>0?'+':'−') + Math.abs(n) + ' ms';
  }
  function timeline() {
    const hasTime=shown && clock >= 0;
    timeWindow.hidden=!hasTime;
    arrivalMark.hidden=!hasTime || clock < shown.arrival;
    triggerMark.hidden=!hasTime || clock < shown.push;
    playhead.hidden=!hasTime || !active;
    if (!hasTime) {
      timeIds.forEach(id=>setLabel(id,'—'));
      return;
    }
    timeWindow.style.left=pos(shown.arrival-MODEL.tolerance);
    timeWindow.style.width=pos(MODEL.tolerance*2);
    arrivalMark.style.left=pos(shown.arrival);
    triggerMark.style.left=pos(shown.push);
    playhead.style.left=pos(clock);
    setLabel('command-time',clock>=shown.delay?elapsedFormat(shown.delay):'—');
    setLabel('arrival-time',clock>=shown.arrival?elapsedFormat(shown.arrival):'—');
    setLabel('push-time',clock>=shown.push?elapsedFormat(shown.push):'—');
    setLabel('timing-delta',clock>=Math.max(shown.arrival,shown.push)?deltaText(shown.delta):'—');
  }

  function render() {
    preview();
    timeline();
  }

  const log=byId('log'), rows=byId('log-rows');
  function drawRecords() {
    log.hidden=stage===0;
    rows.replaceChildren();
    for (const record of records) {
      const row=document.createElement('tr');
      row.dataset.result=record.result;
      if (rewatch===record) row.setAttribute('aria-current','true');
      const columns=[
        record.letter + ' · ' + record.number,
        record.speed.toFixed(2)+' m/s',
        elapsedFormat(record.delay),
        elapsedFormat(record.arrival),
        elapsedFormat(record.push),
        deltaText(record.delta),
        OUTCOME[record.result]
      ];
      columns.forEach((text,i)=>{
        const cell=document.createElement('td');
        if (i===6) cell.className='outcome';
        cell.textContent=text;
        row.append(cell);
      });
      const action=document.createElement('td'), button=document.createElement('button');
      button.className='button';
      button.type='button';
      button.textContent='回看';
      button.setAttribute('aria-label','回看试验 '+record.letter+' '+record.number);
      button.disabled=Boolean(active);
      button.addEventListener('click',()=>{
        rewatch=record;
        shown=record; clock=record.finish;
        render();
        drawRecords();
        rows.querySelector('[aria-current] button')?.focus({preventScroll:true});
      });
      action.append(button);
      row.append(action);
      rows.append(row);
    }
    if (records.length===0) {
      const row=document.createElement('tr'), cell=document.createElement('td');
      cell.colSpan=8;
      cell.textContent='每跑完一件，记录一次。';
      row.append(cell); rows.append(row);
    }
    const passed=records.filter(record=>record.result==='success').length;
    setLabel('pass-count',String(passed));
    setLabel('miss-count',String(records.length-passed));
    setLabel('trial-count','已记录 '+records.length+' 件');
  }

  const guessCopy={success:'仍能分流',early:'推杆过早',late:'推杆过晚'};
  function updatePhase() {
    steps.forEach((button,i)=>{
      button.disabled=i>unlocked || (Boolean(active) && i !== stage);
      if (i===stage) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    panes.forEach((pane,i)=>{pane.hidden=i!==stage;});
    settings.hidden=stage===0;
    transport.hidden=stage===0;
    byId('reset').hidden=stage===0;
    byId('reset').disabled=Boolean(active);
    speed.disabled=stage===2 || Boolean(active);
    wait.disabled=Boolean(active);
    byId('delay-down').disabled=Boolean(active);
    byId('delay-up').disabled=Boolean(active);
    byId('load-a').disabled=Boolean(active);
    byId('load-b').disabled=Boolean(active);
    runButton.disabled=Boolean(active);
    pauseButton.disabled=!active;
    stepButton.disabled=!active;
    pauseButton.textContent=paused?'继续':'暂停';
    setLabel('delay-value',elapsedFormat(Number(wait.value)));
    const a=records.some(record=>record.letter==='A'), b=records.some(record=>record.letter==='B');
    const loaded=calculate(Number(speed.value),Number(wait.value),stage);
    setLabel('compare-status',
      '你的预测 '+(guessCopy[guess] || '待记录')+'。当前 '+loaded.letter+'。A '+(a?'已记':'待跑')+' · B '+(b?'已记':'待跑')+'。');
    compareForm.hidden=!(a && b);
    tuneButton.hidden=!causeConfirmed;
    const passingAtCurrentSettings=item=>item && item.letter==='C' && sameSpeed(item.speed,.80) &&
      item.delay===Number(wait.value) && item.result==='success';
    let count=0;
    if (passingAtCurrentSettings(records.at(-1))) {
      count=passingAtCurrentSettings(records.at(-2))?2:1;
    }
    byId('reflect').hidden=count<2;
    setLabel('verify-status',count===2?'同一设置连续两件分流成功。':'复检 '+count+' / 2。');
    drawRecords();
  }

  function changeStage(i) {
    if (i>unlocked||active) return;
    stage=i;
    if (i===2) speed.value='.80';
    updatePhase();
    panes[i].querySelector('h2')?.focus({preventScroll:true});
  }
  function setTrial(speedValue,waitValue) {
    if (active) return;
    speed.value=speedValue;
    wait.value=waitValue;
    shown=null; clock=0; rewatch=null;
    updatePhase();
    render();
  }
  function startTrial() {
    if (active || !stage) return;
    const speedValue=stage===2?.80:Number(speed.value);
    const trial=calculate(speedValue,Number(wait.value),stage);
    active=trial; shown=trial; rewatch=null; clock=trial.entry; paused=false; lastFrame=0;
    updatePhase();
    render();
    if (!raf) raf=requestAnimationFrame(frame);
  }
  function endTrial() {
    if (!active) return;
    clock=active.finish;
    shown={...active,number:records.length+1};
    active=null; paused=false; rewatch=shown;
    records.push(shown);
    updatePhase();
    render();
    if (document.activeElement===document.body) runButton.focus({preventScroll:true});
  }
  function frame(now) {
    raf=0;
    if (!active || paused) return;
    if (lastFrame) clock += Math.min(70,now-lastFrame)*Number(byId('playback-rate').value);
    lastFrame=now;
    if (clock>=active.finish) {
      endTrial();
      return;
    }
    render();
    raf=requestAnimationFrame(frame);
  }
  function freeze() {
    paused=true;
    if (raf) cancelAnimationFrame(raf);
    raf=0;
    lastFrame=0;
    pauseButton.textContent='继续';
  }
  function advance() {
    if (!active) return;
    freeze();
    const marks=[0,active.delay,active.arrival,active.push,active.finish].sort((a,b)=>a-b);
    const next=marks.find(point=>point>clock+.001);
    if (next===undefined||next===active.finish) endTrial();
    else { clock=next; render(); }
  }
  function replay() {
    if (!active) return;
    if (!paused) freeze();
    else {
      paused=false;
      lastFrame=0;
      pauseButton.textContent='暂停';
      if (!raf) raf=requestAnimationFrame(frame);
    }
  }

  byId('predict').addEventListener('submit',event=>{
    event.preventDefault();
    guess=new FormData(event.currentTarget).get('guess');
    if (!guess) return;
    unlocked=Math.max(unlocked,1); changeStage(1); setTrial('.60',900);
  });
  byId('load-a').addEventListener('click',()=>setTrial('.60',900));
  byId('load-b').addEventListener('click',()=>setTrial('.80',900));
  compareForm.addEventListener('submit',event=>{
    event.preventDefault();
    const option=new FormData(event.currentTarget).get('cause');
    if (!option) return;
    if (option==='arrival') {
      causeConfirmed=true;
      setLabel('cause-feedback','两次都检测并等待 900 ms。B 提前到达，推出比 B 到达晚 300 ms，超过 80 ms。');
      tuneButton.hidden=false;
    } else {
      setLabel('cause-feedback',option==='sensor'?'A、B 都有检测记录。比较「到达」和「推出」。':'两次控制等待同为 900 ms。请再比纸箱到达时间。');
    }
  });
  tuneButton.addEventListener('click',()=>{
    unlocked=2;
    changeStage(2);
    setTrial('.80',900);
  });
  byId('reflect').addEventListener('submit',event=>{
    event.preventDefault();
    const answer=new FormData(event.currentTarget).get('transfer');
    if (!answer) return;
    setLabel('reflect-feedback',answer==='1050'
      ?'正确。0.60 ÷ 0.50＝1.20 秒，扣掉推杆动作的 150 ms，控制器等 1050 ms。'
      :'先用距离除以速度得到 1200 ms，再扣掉推杆动作的 150 ms。');
  });
  steps.forEach((button,i)=>button.addEventListener('click',()=>changeStage(i)));
  runButton.addEventListener('click',startTrial);
  pauseButton.addEventListener('click',replay);
  stepButton.addEventListener('click',advance);
  function updateInputs() {
    if (active) return;
    setTrial(speed.value,wait.value);
  }
  function changeDelay(amount) {
    if (wait.disabled) return;
    wait.value=clamp(Number(wait.value)+amount,Number(wait.min),Number(wait.max));
    updateInputs();
  }
  wait.addEventListener('input',updateInputs);
  speed.addEventListener('change',updateInputs);
  byId('delay-down').addEventListener('click',()=>changeDelay(-50));
  byId('delay-up').addEventListener('click',()=>changeDelay(50));
  byId('reset').addEventListener('click',()=>{
    document.querySelectorAll('form').forEach(form=>form.reset());
    records.length=0;
    unlocked=0; guess=''; causeConfirmed=false;
    setLabel('cause-feedback',''); setLabel('reflect-feedback','');
    changeStage(0); setTrial('.60',900);
  });

  canvas.addEventListener('webglcontextlost',()=>{
    flatMode();
    render();
  });
  new ResizeObserver(()=>{
    if (!raf) render();
  }).observe(byId('machine-stage'));

  const lesson=byId('lesson'), fullscreen=byId('fullscreen-toggle');
  const surroundings=document.querySelectorAll('.site-header,.intro,.page-foot');
  let cssFull=false;
  function syncFullscreen() {
    const open=cssFull || document.fullscreenElement===lesson;
    lesson.classList.toggle('fullscreen-mode',open);
    lesson.classList.toggle('fullscreen-fallback',cssFull);
    document.body.classList.toggle('has-fullscreen',open);
    surroundings.forEach(element=>{element.inert=open;});
    fullscreen.textContent=open?'退出全屏':'全屏演示';
    fullscreen.setAttribute('aria-pressed',String(open));
    render();
  }
  fullscreen.addEventListener('click',async()=>{
    if (cssFull) cssFull=false;
    else if (document.fullscreenElement===lesson) await document.exitFullscreen();
    else {
      try {
        if (!document.fullscreenEnabled) throw new Error('unavailable');
        await lesson.requestFullscreen();
      } catch {
        cssFull=true;
      }
    }
    syncFullscreen();
  });
  document.addEventListener('fullscreenchange',syncFullscreen);
  document.addEventListener('keydown',event=>{
    if (!cssFull||event.key!=='Escape') return;
    cssFull=false; syncFullscreen(); fullscreen.focus();
  });
  updatePhase();
  render();
})();

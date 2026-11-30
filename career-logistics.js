(() => {
  'use strict';

  const points = {
    D: [1.6, 6], W: [5.4, 6], X: [12.2, 6], AisleA: [12.2, 2.6], A: [19.2, 2.6],
    AisleB: [12.2, 9.4], B: [19.2, 9.4], OuterA: [5.4, 1.5], GateA: [19.2, 1.5],
    OuterB: [5.4, 10.5], GateB: [19.2, 10.5]
  };
  const lanes = {
    A: ['D', 'W', 'X', 'AisleA', 'A'], B: ['D', 'W', 'X', 'AisleB', 'B'],
    outerA: ['D', 'W', 'OuterA', 'GateA', 'A'], outerB: ['D', 'W', 'OuterB', 'GateB', 'B']
  };
  const loads = [[10,4], [4,10]];
  const deadline = 164;
  const maximumDistance = 315;
  const maximumWait = 34;
  const speedMps = 1;
  const zoneColors = { A: '#66e1e7', B: '#ffae79' };
  const isShared = (from, to) => (from === 'X' && to === 'W') || (from === 'W' && to === 'X');
  const distance = (from, to) => Math.hypot(points[to][0] - points[from][0], points[to][1] - points[from][1]);

  function createCarts(inputs, wave) {
    const assignments = [inputs.aCarts, 4 - inputs.aCarts];
    const batchSize = inputs.mode === 'batch' ? 2 : 1;
    return ['A','B'].flatMap((zone, index) => {
      const divert = inputs.bypass === zone || inputs.bypass === 'both';
      const path = lanes[divert ? 'outer' + zone : zone];
      const carts = Array.from({length: assignments[index]}, (_, number) => ({
        id: zone + (number + 1), zone, steps: [], cursor: 0, available: 0, track: []
      }));
      let remaining = wave[index];
      for (let i = 0; remaining > 0; i++) {
        const count = Math.min(remaining, batchSize);
        remaining -= count;
        const task = carts[i % carts.length].steps;
        for (let j = 1; j < path.length; j++) task.push({ from: path[j - 1], to: path[j], kind: 'move' });
        task.push({ from: zone, to: zone, kind: 'pick', seconds: 4 + 3 * count });
        for (let j = path.length - 1; j > 0; j--) task.push({ from: path[j], to: path[j - 1], kind: 'move' });
        task.push({ from: 'D', to: 'D', kind: 'dispatch', seconds: count === 1 ? 2 : 4, count });
      }
      return carts;
    });
  }

  function simulate({ inputs, scenarioIndex }) {
    const carts = createCarts(inputs, loads[scenarioIndex]);
    let freeTunnel = 0;
    let travel = 0;
    let queue = 0;
    const deliveries = [];
    while (true) {
      const next = carts.filter(cart => cart.cursor < cart.steps.length)
        .sort((a,b) => a.available - b.available || a.id.localeCompare(b.id))[0];
      if (!next) break;
      const { from, to, kind, seconds, count } = next.steps[next.cursor++];
      let start = next.available;
      const shared = isShared(from,to);
      if (shared && start < freeTunnel) {
        next.track.push({kind:'wait', from, to:from, start, end:freeTunnel});
        queue += freeTunnel - start;
        start = freeTunnel;
      }
      const metres = kind === 'move' ? distance(from,to) : 0;
      const end = start + (seconds || metres / speedMps);
      travel += metres;
      if (shared) freeTunnel = end;
      next.track.push({kind, from, to, start, end});
      if (kind === 'dispatch') deliveries.push({zone:next.zone, end, count});
      next.available = end;
    }
    const total = loads[scenarioIndex][0] + loads[scenarioIndex][1];
    const onTime = deliveries.filter(item => item.end <= deadline + 1e-8).reduce((sum,item) => sum + item.count,0);
    const finalTime = Math.max(...carts.map(cart => cart.available));
    const onSchedule = onTime === total;
    const waitOK = queue <= maximumWait + 1e-8;
    const distanceOK = travel <= maximumDistance + 1e-8;
    const pass = onSchedule && waitOK && distanceOK;
    const issues = [];
    if (!onSchedule) issues.push('仍有订单超时');
    if (!waitOK) issues.push('会车等候过多');
    if (!distanceOK) issues.push('路线总里程超限');
    const feedback = `在 ${deadline} 秒前交付 ${onTime}/${total} 单。所有车合计行驶 ${travel.toFixed(1)} 米，共享通道前合计等待 ${queue.toFixed(1)} 秒。`;
    return {
      pass, carts, deliveries, finalTime,
      metrics: [
        { label: deadline + '秒内交付', value: onTime + '/' + total + ' 单', ok:onSchedule },
        { label: '总行驶距离', value: travel.toFixed(1) + ' 米', ok:distanceOK },
        { label: '合计等候', value: queue.toFixed(1) + ' 秒', ok:waitOK },
        { label: '末单交付时刻', value: finalTime.toFixed(1) + ' 秒' }
      ],
      feedback: (issues.length ? issues.join('。') + '。' : '满足本波发运条件。') + feedback
    };
  }

  function panel(ctx,x,y,w,h,fill,stroke,r=8) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function label(ctx,value,x,y,size,color='#eafaff',weight=600,align='left') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value,x,y);
  }

  function scaleMap(width,height) {
    const scale = Math.min((width - 20) / 23.5, (height - 90) / 12);
    const x = (width - scale * 23.5) / 2;
    const y = 34 + (height - 88 - 12 * scale) / 2;
    return { scale, x, y, project: ([a,b]) => [x + a * scale,y + b * scale] };
  }

  function route(ctx,coords,color,width,dash=[]) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    coords.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.stroke();
    ctx.restore();
  }

  function draw(ctx,frame) {
    const { width,height,inputs,progress,scenarioIndex } = frame;
    const result = frame.result || simulate(frame);
    const map = scaleMap(width,height);
    const {scale:s,x,y,project} = map;
    const narrow = width < 580;
    const time = progress * result.finalTime;
    const wave = loads[scenarioIndex];
    const tone = ctx.createLinearGradient(0,0,width,height);
    tone.addColorStop(0,'#0b1a28');
    tone.addColorStop(1,'#13283e');
    ctx.fillStyle = tone;
    ctx.fillRect(0,0,width,height);
    const pad = Math.max(11,width*.025);
    const caption = scenarioIndex === 0 ? '首波 · A 区订单集中' : '复验 · B 区订单集中';
    label(ctx,'仓内调度',pad,22,narrow?16:23,'#f3fcff',700);
    label(ctx,caption,width-pad,22,narrow?10:15,'#abd4e0',600,'right');
    panel(ctx,x,y,23.5*s,12*s,'#162b3d','#345266',narrow?7:12);
    for (let a=1; a<23; a++) {
      for (let b=1; b<12; b++) {
        ctx.fillStyle = '#759ab32b';
        ctx.fillRect(x+a*s,y+b*s,1.05,1.05);
      }
    }

    for (const [name,path] of Object.entries(lanes)) {
      route(ctx,path.map(key => project(points[key])),'#27465b',s*.60);
      route(ctx,path.map(key => project(points[key])),'#70939953',1,[3,4]);
      const zone = name.at(-1);
      const useDetour = inputs.bypass === zone || inputs.bypass === 'both';
      if (name.startsWith('outer') === useDetour) {
        route(ctx,path.map(key => project(points[key])),zoneColors[zone]+'96',Math.max(1.4,s*.11),useDetour?[3,4]:[]);
      }
    }

    ['A','B'].forEach((zone,index) => {
      const zoneY = index ? 7.24 : .65;
      const [left,top] = project([13.7,zoneY]);
      const fill = index ? '#4c3936' : '#26484f';
      const depth = s*.3;
      for (let i=0; i<5; i++) {
        const boxX = left + (.25 + i * 1.52)*s;
        const yBias = index ? 1.18 : 2.16;
        const topFace = top + yBias*s - depth;
        panel(ctx,boxX,topFace,1.36*s,.68*s,fill,zoneColors[zone]+'80',2);
        ctx.fillStyle = '#ffffff15';
        ctx.fillRect(boxX+1,topFace+1,1.36*s-2,3);
        ctx.fillStyle = '#00000035';
        ctx.fillRect(boxX+1,topFace+.68*s-3,1.36*s-2,2);
      }
      const titleWidth = 7.4*s;
      const titleHeight = Math.max(15,s*.82);
      panel(ctx,left,top,titleWidth,titleHeight,fill,zoneColors[zone]+'66',4);
      const carts = index ? 4-inputs.aCarts : inputs.aCarts;
      label(ctx,`${zone}区 ${wave[index]}单 · ${carts}车`,left+titleWidth/2,top+titleHeight/2,narrow?10:14,zoneColors[zone],700,'center');
    });

    const hub = project(points.D);
    panel(ctx,hub[0]-.66*s,hub[1]-.61*s,1.32*s,1.22*s,'#2e3d59','#b8cced',4);
    label(ctx,'发运台',hub[0],hub[1]+Math.min(28,s*1.12),narrow?10:14,'#d7e4fd',700,'center');
    const waiting = result.carts.reduce((num,cart) => num + (cart.track.some(segment => segment.kind === 'wait' && segment.start <= time && time < segment.end) ? 1 : 0),0);
    const gateW = project(points.W);
    const gateX = project(points.X);
    if (waiting) {
      route(ctx,[gateW,gateX],'#ff8c6266',s*.68);
      route(ctx,[gateW,gateX],'#ffb080',2,[4,4]);
    }
    const zoneLabel = waiting ? `等候 ${waiting} 台` : '共享通道';
    label(ctx,zoneLabel,(gateW[0]+gateX[0])/2,gateW[1]-Math.max(11,.52*s),narrow?10:14,waiting?'#ffc4a3':'#cddde4',700,'center');

    result.carts.forEach((cart,index) => {
      const event = cart.track.find(item => item.start <= time && time < item.end);
      const from = points[event?.from || 'D'];
      const to = points[event?.to || 'D'];
      const fraction = event ? (time-event.start)/(event.end-event.start) : 0;
      const [cx,cy] = project(from.map((n,i) => n + (to[i]-n)*fraction));
      const offset = (index-1.5)*Math.max(1.6,s*.15);
      const size = Math.max(7,s*.64);
      if (event?.kind==='wait') {
        ctx.beginPath();
        ctx.arc(cx,cy+offset,size,0,Math.PI*2);
        ctx.fillStyle = '#ffb36e38';
        ctx.fill();
      }
      panel(ctx,cx-size*.5,cy+offset-size*.5,size,size,zoneColors[cart.zone],event?.kind==='wait'?'#fff0aa':'#102b3a',3);
      if (!narrow && size>=12) label(ctx,cart.id,cx,cy+offset,Math.min(12,size*.56),'#14233a',700,'center');
    });
    const shipped = result.deliveries.filter(item => time >= item.end - 1e-8).reduce((sum,item) => sum + item.count,0);
    const footerY = y+12*s+15;
    label(ctx,'点 A 区或 B 区调入 3 台车',x,footerY,narrow?9:13,'#bfd6e5');
    label(ctx,`仿真 ${Math.round(time)} 秒`,x+23.5*s*.59,footerY,narrow?9:13,'#bfd6e5',600,'center');
    label(ctx,`已交付 ${shipped}/14 单`,x+23.5*s,footerY,narrow?10:14,'#89f1d6',700,'right');
    panel(ctx,x,footerY+13,23.5*s,5,'#3c5162',null,2);
    const timelineX = x + 23.5*s*progress;
    if (progress>0) panel(ctx,x,footerY+13,timelineX-x,5,'#59d9cb',null,2);
    if (result.finalTime > deadline) {
      const cut = x + 23.5*s*deadline/result.finalTime;
      panel(ctx,cut,footerY+10,2,11,'#fac48a',null,1);
    }
  }

  function pick({ x,y,width,height }) {
    const map = scaleMap(width,height);
    const localX = (x-map.x)/map.scale;
    const localY = (y-map.y)/map.scale;
    if (localX < 13.5 || localX > 21.7) return null;
    if (localY >= .5 && localY <= 4.6) return { aCarts:3 };
    if (localY >= 7 && localY <= 11) return { aCarts:1 };
    return null;
  }

  function scenario({ second, defaults }) {
    const zone = second ? 'B' : 'A';
    const other = second ? 'A' : 'B';
    return {
      title: second ? '第二波 · B 区订单增多' : '第一波 · A 区订单较多',
      brief: `共 14 单，${zone} 区 10 单，${other} 区 4 单。4 台拣选车按区域分配。可逐单往返，也可把同区订单每两单合拣。用旁路能绕开共享通道，但会增加里程。`,
      limits: [`${deadline} 秒内交齐 14 单`, `合计行程不超过 ${maximumDistance} 米`, `共享通道合计等候不超过 ${maximumWait} 秒`],
      defaults,
      prediction: {
        question: `哪一区更需要调入车辆？有必要核对其他条件吗？`,
        options: [`${zone} 区订单更多，先试着配更多车，再查准时与拥堵`, `${other} 区订单少，所以应一直占用 3 台车`, '分配以后，只看最后一单到达时间就够了']
      },
      verification: second ? {
        question: '为什么要在第二波调整车辆分配？',
        options: ['A 区原来的做法适用于所有订单', '需求集中到了 B 区，旧分配会积压该区任务，仍需核对等待与里程', '只要换区，不必再核对总里程'],
        answer:1,
        feedback:'第二波任务转移到 B 区。根据负载调度后，仍需用准时交付、通道等候和里程共同验收。',
        retry:'比较两波各区单量和回放，找出为什么前一波的分配需要改变。'
      } : {
        question: '同区合拣通常能减少哪种工作？',
        options: ['两单共用一次往返，可以减少重复行程', '每单都再跑一次，会减少总行程', '旁路一定比共享通道更短'],
        answer:0,
        feedback:'把两单放在同一车次，减少往返次数。你还要留意车辆会不会在共享路段等候。',
        retry:'在路线回放中比较两单逐单往返和两单合拣的出车次数。'
      }
    };
  }

  window.WeduCareerCases ||= {};
  window.WeduCareerCases.logistics = {
    title: '仓库订单换区，车该怎么调？',
    subject: '智能物流技术',
    level: 'vocational',
    code: '530809',
    description: '动态回放四车拣选、共享通道排队和两波订单，调配车辆后验收行程与按时交付。',
    sources: [
      { label: '教育部 · 高职智能物流技术专业教学标准', url: 'https://www.moe.gov.cn/s78/A07/zcs_ztzl/2017_zt06/17zt06_bznr/bznr_zyjyzyjxbz/gdzyjy_zk/zk_cjsmdl/cjsmdl_wll/202502/P020250207542961145488.pdf' }
    ],
    note: '仓库、订单、时限均为课堂模拟。车辆按 1 米/秒匀速，每单完成以返回发运台并确认交付为准。中央共享段一次只允许一车，先到先过，同到按车辆编号。其余路段省略会车冲突、加减速和周转耗电。',
    controls: [
      { key: 'aCarts', label: 'A 区车数（余车配 B 区）', type:'range', min:1, max:3, step:1, unit:'台' },
      { key: 'mode', label: '拣选策略', type:'select', options:[{value:'single',label:'逐单拣选'},{value:'batch',label:'同区两单合拣'}] },
      { key: 'bypass', label: '使用旁路', type:'select', options:[{value:'none',label:'各区均用共享通道'},{value:'A',label:'A 区绕行'},{value:'B',label:'B 区绕行'},{value:'both',label:'两区均绕行'}] }
    ],
    scenarios: [
      scenario({second:false, defaults:{aCarts:2,mode:'single',bypass:'none'}}),
      scenario({second:true, defaults:{aCarts:3,mode:'batch',bypass:'B'}})
    ],
    duration:8,
    simulate,
    draw,
    pick
  };
})();

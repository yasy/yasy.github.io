(() => {
  'use strict';

  const names = ['确认需求','搭建展台','制作展板','合并验收'];
  const tasks = ['A','B','C','D'];
  const colors = { white:'#eaf4ff', muted:'#a8bdce', line:'#49647b', active:'#ffc578', other:'#7bbbd2' };
  const scenarios = [
    {
      title:'方案 A · 展台工期较长', days:[2,4,3,2], deadline:7, budget:2,
      brief:'会签后，展台搭建与展板制作可以同时进行。两项都结束后才能合并验收。',
      limits:'7 天内交付，加急经费最多 2 个单位。B 每缩短 1 天花 2 个单位，C 每缩短 1 天花 1 个单位。',
      defaults:{accelerate:'none',amount:1},
      prediction:{question:'加急哪个任务，最可能让这个项目提前？',options:['缩短 B 搭建展台','缩短 C 制作展板','只要任意任务缩短，项目都能提前']},
      verification:{question:'为什么只加急展板不能让方案 A 提前？',options:['制作展板和搭建展台串行进行','验收要等两个并行任务都完成，搭建展台是较长分支','加急总会把验收用时增加'],
        answer:1,feedback:'验收要等较慢的分支。缩短 B 后两条分支同在第 5 天完成，项目第 7 天交付。',retry:'找到 D 的两个前置任务。D 最早何时可以开始？'}
    },
    {
      title:'方案 B · 展板增加复核', days:[2,3,5,2], deadline:7, budget:2,
      brief:'新展台改用预制部件，展板增加内容复核。交付日与加急预算仍然相同。',
      limits:'7 天内交付，加急经费最多 2 个单位。先重新找出拖住验收的分支。',
      defaults:{accelerate:'B',amount:1},
      prediction:{question:'沿用方案 A 的加急做法，这次能按期吗？',options:['能，继续加急搭建展台','不能，先核对哪条分支变长','预算用完就算按期']},
      verification:{question:'这次加急 2 天之后，哪两条路径决定最终工期？',options:['只有 A—B—D','只有 A—C—D','A—B—D 与 A—C—D 同长'],
        answer:2,feedback:'两条路径都变为 7 天。随后只缩短 B 或 C，另一条路径仍需 7 天。',retry:'分别把两条路径的任务天数相加，再比较长短。'}
    }
  ];

  function simulate({inputs,scenario}) {
    const days = [...scenario.days];
    const index = tasks.indexOf(inputs.accelerate);
    const amount = index === -1 ? 0 : Number(inputs.amount);
    if (amount) days[index] -= amount;
    const branch = Math.max(days[1],days[2]);
    const cost = amount * (index === 1 ? 2 : 1);
    const total = days[0] + branch + days[3];
    const critical = [true,days[1]===branch,days[2]===branch,true];
    const pass = total <= scenario.deadline && cost <= scenario.budget;
    const paths = [days[0]+days[1]+days[3],days[0]+days[2]+days[3]];
    const feedback = total > scenario.deadline ? '先看网络和甘特图。交付要等两个分支都结束，目前较长分支仍拖住验收。'
      : cost > scenario.budget ? '工期已达标，但加急预算超限。找一套能同时满足两个约束的方案。'
        : '工期和预算都达标。比较两条路径的天数，再核对验收依据。';
    return {
      pass,days,critical,total,cost,starts:[0,days[0],days[0],days[0]+branch],
      metrics:[
        {label:'项目工期',value:total+' 天',ok:total<=scenario.deadline},
        {label:'加急费用',value:cost+' 单位',ok:cost<=scenario.budget},
        {label:'A—B—D',value:paths[0]+' 天'},
        {label:'A—C—D',value:paths[1]+' 天'}
      ], feedback
    };
  }

  function layout(width,height) {
    const compact = width < 520;
    const margin = compact ? 12 : 24;
    const cardWidth = compact ? Math.min(105,width*.27) : Math.min(168,width*.23);
    const cardHeight = compact ? 38 : 55;
    const midY = height * .27;
    const offset = Math.max(cardHeight*.61,height*.09);
    const nodes = [[margin+cardWidth/2,midY],[width/2,midY-offset],[width/2,midY+offset],[width-margin-cardWidth/2,midY]];
    return {compact,margin,cardWidth,cardHeight,nodes};
  }

  function words(ctx,text,x,y,size,color,align='left',weight=400) {
    ctx.font = weight + ' ' + size + 'px "Microsoft YaHei", sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text,x,y);
  }
  function box(ctx,x,y,w,h,fill,outline,radius=7) {
    if (w <= 0 || h <= 0) return;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  function route(ctx,start,end,active) {
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.lineTo(...end);
    ctx.strokeStyle = active ? colors.active : colors.line;
    ctx.lineWidth = active ? 2 : 1.2;
    ctx.stroke();
    const angle = Math.atan2(end[1]-start[1],end[0]-start[0]);
    ctx.beginPath();
    ctx.moveTo(...end);
    ctx.lineTo(end[0]-7*Math.cos(angle-.45),end[1]-7*Math.sin(angle-.45));
    ctx.lineTo(end[0]-7*Math.cos(angle+.45),end[1]-7*Math.sin(angle+.45));
    ctx.closePath();
    ctx.fillStyle = active ? colors.active : colors.line;
    ctx.fill();
  }
  function draw(ctx,{width,height,progress,inputs,result,scenario}) {
    const {compact,margin,cardWidth,cardHeight,nodes} = layout(width,height);
    const background=ctx.createLinearGradient(0,0,width,height);
    background.addColorStop(0,'#142a3c');
    background.addColorStop(1,'#091725');
    ctx.fillStyle=background;
    ctx.fillRect(0,0,width,height);
    words(ctx,'交付计划 · 点 B 或 C 选择加急',margin,compact?17:24,compact?13:19,colors.white,'left',700);
    words(ctx,'金色为关键路径',width-margin,compact?17:24,compact?10:13,colors.active,'right');
    for(const [from,to,branch] of [[0,1,1],[0,2,2],[1,3,1],[2,3,2]]){
      route(ctx,[nodes[from][0]+cardWidth/2,nodes[from][1]],[nodes[to][0]-cardWidth/2,nodes[to][1]],result.critical[branch]);
    }
    const elapsed = progress * result.total;
    nodes.forEach(([x,y],index)=>{
      const task = tasks[index];
      const color = result.critical[index] ? colors.active : colors.other;
      const completed = elapsed >= result.starts[index] + result.days[index];
      box(ctx,x-cardWidth/2,y-cardHeight/2,cardWidth,cardHeight,completed?'#285343':'#192f42',
        task===inputs.accelerate ? '#9cf3d9' : color);
      words(ctx,task+' '+names[index],x,y-7,compact?10:15,colors.white,'center',700);
      words(ctx,result.days[index]+' 天',x,y+9,compact?10:14,color,'center');
    });

    const chartTop = height * .52;
    const chartLeft = margin + (compact ? 39 : 79);
    const chartEnd = width-margin;
    const lane = (height-chartTop-24)/4;
    const dayWidth = (chartEnd-chartLeft)/Math.max(result.total,scenario.deadline+1);
    words(ctx,'甘特图',margin,chartTop-9,compact?11:15,colors.white,'left',700);
    const deadline = chartLeft + scenario.deadline*dayWidth;
    words(ctx,'交付线',deadline,chartTop-9,compact?10:12,colors.active,'center');
    for(let d=0;d*dayWidth<=chartEnd-chartLeft+.1;d++){
      const x=chartLeft+d*dayWidth;
      ctx.fillStyle='#c4d8ec18';
      ctx.fillRect(x,chartTop,1,4*lane);
      words(ctx,String(d),x,height-11,compact?9:11,colors.muted,'center');
    }
    tasks.forEach((task,index)=>{
      const y=chartTop+index*lane+3;
      const color=result.critical[index] ? colors.active : colors.other;
      words(ctx,compact?task:task+' '+names[index],margin,y+lane*.37,compact?11:12,colors.muted);
      const x=chartLeft+result.starts[index]*dayWidth;
      box(ctx,x,y,result.days[index]*dayWidth,lane*.64,'#243e53',color,3);
      const advanced=Math.max(0,Math.min(result.days[index],elapsed-result.starts[index]));
      box(ctx,x,y,advanced*dayWidth,lane*.64,color,null,3);
    });
    ctx.fillStyle=colors.active;
    ctx.fillRect(deadline,chartTop,1,4*lane);
    if(progress>0){
      ctx.fillStyle='#ecfff3';
      ctx.fillRect(chartLeft+elapsed*dayWidth,chartTop,2,4*lane);
    }
  }

  function pick({x,y,width,height}) {
    const {nodes,cardWidth,cardHeight}=layout(width,height);
    for(const index of [1,2]){
      const [cx,cy]=nodes[index];
      if(Math.abs(cx-x)<=cardWidth/2&&Math.abs(cy-y)<=cardHeight/2)return {accelerate:tasks[index]};
    }
    return null;
  }

  window.WeduCareerCases ??= {};
  window.WeduCareerCases['uni-management'] = {
    title:'加快一项任务，项目就会提前吗？',
    subject:'管理科学',discipline:'管理学',code:'120101',level:'university',
    description:'点任务节点加急，对照网络图、甘特图和交付预算，换工况重找关键路径。',
    sources:[
      {label:'教育部 · 2026 年普通高校本科专业目录',url:'https://www.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/t20260427_1434931.html'},
      {label:'NASA · 网络进度与关键路径',url:'https://www.nasa.gov/reference/6-1-technical-planning/'}
    ],
    note:'教学模型采用固定任务时长。B、C 可在会签后同时开始，人员互不占用。只允许在一个分支加急。费用、任务和截止时间均为课堂设定。',
    controls:[
      {key:'accelerate',label:'选择加急任务',type:'select',options:[{value:'none',label:'维持原方案'},{value:'B',label:'B 搭建展台'},{value:'C',label:'C 制作展板'}]},
      {key:'amount',label:'缩短选中任务',type:'range',min:1,max:2,step:1,unit:'天'}
    ],
    scenarios,duration:7,simulate,draw,pick
  };
})();

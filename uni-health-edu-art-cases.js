(() => {
  'use strict';

  const courses = (window.WeduCareerCases ||= {});
  const directory = {
    label: '教育部 · 普通高等学校本科专业目录（2026年）',
    url: 'https://www.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/W020260427440749576927.pdf'
  };
  const font = '"Microsoft YaHei", sans-serif';
  const color = { light: '#e9f6f9', mute: '#9cbbc7', panel: '#102735', line: '#2d505e', cyan: '#6ee3d2', amber: '#ffca82', lilac: '#d0b9fc' };
  const limit = (number, min, max) => Math.max(min, Math.min(max, number));
  const hit = (x,y,r) => x >= r.x && x <= r.x+r.w && y >= r.y && y <= r.y+r.h;

  function label(ctx, text, x, y, size, fill = color.light, align = 'left', weight = 400) {
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text,x,y);
  }
  function card(ctx, x, y, w, h, fill = color.panel, stroke = color.line, radius = 8) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  function rule(ctx, x1,y1,x2,y2, stroke = color.line, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function background(ctx, width,height,title,detail,accent) {
    const shade = ctx.createLinearGradient(0, 0, width,height);
    shade.addColorStop(0,'#0a2532');
    shade.addColorStop(1,'#141b30');
    ctx.fillStyle = shade;
    ctx.fillRect(0,0,width,height);
    const narrow = width < 530;
    const edge = narrow ? 12 : 26;
    label(ctx,title,edge,narrow ? 18 : 25,narrow ? 15 : 21,accent,'left',700);
    label(ctx,detail,edge,narrow ? 38 : 51,narrow ? 10 : 13,color.mute);
    return { edge, narrow, contentY: narrow ? 52 : 72 };
  }
  const pct = number => number.toFixed(1) + '%';
  const denominatorOptions = [
    { value:'all', label:'全体受检者' },
    { value:'positive', label:'所有筛查阳性者' },
    { value:'condition', label:'所有实际有目标状况者' }
  ];
  const population = 1000;
  const healthTargets = [1,20];

  function screen({inputs, scenarioIndex}) {
    const attributed = population * Number(inputs.prevalence) / 100;
    const tp = attributed * 9 / 10;
    const fn = attributed - tp;
    const fp = (population-attributed) / 10;
    const tn = population-attributed-fp;
    const denominators = {all:population,positive:tp+fp,condition:attributed};
    const amount = denominators[inputs.basis];
    const predicted = 100 * tp / amount;
    const correctInput = Number(inputs.prevalence) === healthTargets[scenarioIndex];
    const correctBasis = inputs.basis === 'positive';
    return {
      pass:correctInput && correctBasis, tp,fp,fn,tn,amount,predicted,
      metrics:[
        {label:'模拟状态',value:inputs.prevalence+'% 有目标状况',ok:correctInput},
        {label:'筛查阳性',value:tp+' 真阳性 + '+fp+' 假阳性'},
        {label:'筛查阴性',value:fn+' 假阴性 + '+tn+' 真阴性'},
        {label:'选定分母',value:amount+' 人',ok:correctBasis},
        {label:'真阳性 ÷ 选定分母',value:pct(predicted),ok:correctBasis}
      ],
      feedback:!correctInput
        ? '先让基线比例与情境一致。灵敏度和特异度都设为 90%，人数随基线比例改变。'
        : !correctBasis
          ? '题目问阳性结果中有多少是真阳性。先圈出得到阳性结果的人，再计算其中有目标状况的人占比。'
          : '本次模拟有 '+tp+' 人真阳性和 '+fp+' 人假阳性。两组都是筛查阳性，真阳性占 '+pct(predicted)+'。'
    };
  }

  function screenGrid(width,height) {
    const narrow = width < 530;
    const edge = narrow ? 12 : 26;
    const top = narrow ? 75 : 113;
    const left = edge + (narrow ? 58 : 100);
    const bottom = height - (narrow ? 44 : 62);
    const dw = (width-edge-left-8)/2;
    const dh = (bottom-top-8)/2;
    return [0,1,2,3].map(i => ({
      x:left+(i%2)*(dw+8),y:top+Math.floor(i/2)*(dh+8),w:dw,h:dh
    }));
  }
  function drawHealth(ctx,{width,height,progress,result,inputs}) {
    const {edge,narrow} = background(ctx,width,height,'筛查联合频数','每组 1,000 人 · 灵敏度与特异度固定在 90%',color.cyan);
    const cells = screenGrid(width,height);
    const [start,next,,last] = cells;
    const headY = start.y - 13;
    label(ctx,'有目标状况',start.x+start.w/2,headY,narrow?10:14,color.mute,'center');
    label(ctx,'无目标状况',next.x+next.w/2,headY,narrow?10:14,color.mute,'center');
    for (const [i,row] of ['阳性','阴性'].entries()) {
      const c = cells[i*2];
      label(ctx,'筛查'+row,edge,c.y+c.h/2,narrow?10:15,i===0?color.cyan:color.mute,'left',700);
    }
    const values = [result.tp,result.fp,result.fn,result.tn];
    const selected = inputs.basis==='positive' ? [0,1] : inputs.basis==='condition' ? [0,2] : [0,1,2,3];
    const shades = [color.cyan,color.amber,'#e7abd8','#8fb1d7'];
    const categories = ['真阳性','假阳性','假阴性','真阴性'];
    const revealed = limit((progress-.05)/.6,0,1);
    for (const [index,rect] of cells.entries()) {
      const {x,y,w,h} = rect;
      const focus = selected.includes(index);
      card(ctx,x,y,w,h,focus?'#183846':'#172b39',focus?'#6090a3':color.line);
      label(ctx,categories[index],x+10,y+h*.23,narrow?10:13,shades[index],'left',700);
      label(ctx,Math.floor(values[index]*revealed)+' 人',x+10,y+h*.53,narrow?16:25,color.light,'left',700);
      const pad = 10;
      ctx.fillStyle = '#294653';
      ctx.fillRect(x+pad,y+h*.78,w-pad*2,narrow?3:5);
      ctx.fillStyle = shades[index];
      ctx.fillRect(x+pad,y+h*.78,(w-pad*2)*values[index]/population*revealed,narrow?3:5);
    }
    const denominator = denominatorOptions.find(item=>item.value===inputs.basis).label;
    const selectText = '分母 · ' + denominator + (revealed >= 1 ? ' ' + result.amount + ' 人' : '');
    label(ctx,selectText,edge,last.y+last.h+(narrow?14:19),narrow?11:14,color.cyan,'left',700);
    label(ctx,'点阳性格选择阳性组，点左下格选择有目标状况组。',edge,height-(narrow?10:15),narrow?9:12,color.mute);
  }
  function screenPick({x,y,width,height}) {
    const cell = screenGrid(width,height).findIndex(box=>hit(x,y,box));
    if (cell < 0) return null;
    return {basis:cell<2?'positive':cell===2?'condition':'all'};
  }

  courses['uni-health'] = {
    level:'university',subject:'预防医学',discipline:'医学',code:'100401K',
    title:'筛查阳性，有多少是真阳性？',
    description:'改变模拟人群的基线比例，圈出阳性组，核对阳性预测值。',
    duration:7,
    note:'此处每组均为合成的 1,000 人。灵敏度、特异度均固定为 90%，只比较不同基线比例对阳性预测值的影响。实际筛查的检验性能可能随研究对象、检验阈值等变化。模型仅用于课堂计算练习。',
    sources:[
      directory,
      {label:'FDA · 灵敏度、特异度与阳性预测值定义',url:'https://www.fda.gov/regulatory-information/search-fda-guidance-documents/statistical-guidance-reporting-results-studies-evaluating-diagnostic-tests-guidance-industry-and-fda'}
    ],
    controls:[
      {key:'prevalence',label:'模拟人群有目标状况者占比',type:'range',min:1,max:20,step:1,unit:'%'},
      {key:'basis',label:'计算占比时的分母',type:'select',options:denominatorOptions}
    ],
    scenarios:[
      {
        title:'人群 A · 校内随机样本',brief:'一组虚拟抽样中，目标状况占 1%。找出筛查阳性者中真正有该状况的人占比。',limits:'固定 1,000 人，固定两项检验性能，使用人群 A 的占比。',
        defaults:{prevalence:12,basis:'all'},
        prediction:{question:'在人群 A 中，哪类筛查阳性人数更可能多？',options:['真阳性','假阳性','两类刚好一样多']},
        verification:{question:'为什么高灵敏度不等于阳性预测值高？',options:['灵敏度和阳性预测值的分母不同。目标状况少见时，很多无状况者中仍可能出现不少假阳性。','灵敏度高说明每个阳性结果都可信。','人群有目标状况者占比决定了检验灵敏度。'],answer:0,
          feedback:'这里是 9 ÷（9 + 99），约 8.3%。阳性预测值的分母是所有阳性结果。',retry:'比较“所有实际有目标状况者”和“所有筛查阳性者”两个分母，再核对人数。'}
      },
      {
        title:'人群 B · 富集样本',brief:'新的虚拟样本中，目标状况占 20%。检测条件保持相同，用相同的统计口径复算。',limits:'固定 1,000 人。只改变人群基线比例，分母仍是所有筛查阳性者。',
        defaults:{prevalence:1,basis:'positive'},
        prediction:{question:'两组灵敏度和特异度相同，阳性预测值会怎样？',options:['一定不变','在人群 B 增高','在人群 B 降低']},
        verification:{question:'几项数据共同解释了哪种现象？',options:['形成阳性的人数变多，灵敏度因此变高。','真阳性从 9 人升到 180 人，假阳性从 99 人降到 80 人，所以真阳性占所有阳性的比例升高。','人群 B 中没有假阳性。'],answer:1,
          feedback:'阳性预测值升至约 69.2%。灵敏度和特异度保持不变。',retry:'把两组的真阳性和假阳性分别列出来，合并后才是阳性预测值的分母。'}
      }
    ],
    simulate:screen,draw:drawHealth,pick:screenPick
  };

  const spacingData = [
    { delay:'7 天后', needed:10, scores:{'0':[86,65],'1':[84,72],'2':[82,76],'7':[78,69]} },
    { delay:'21 天后', needed:12, scores:{'0':[85,49],'1':[83,50],'2':[82,55],'7':[80,62]} }
  ];
  const gapOptions = [0,1,2,7].map(days=>({value:String(days),label:days ? '相隔 '+days+' 天' : '同一次完成'}));
  const sampleOptions = [{value:'whole',label:'全部参与者'},{value:'early',label:'先答完的小样本'}];
  const timeOptions = [{value:'instant',label:'即时测验'},{value:'delay',label:'延迟测验'}];

  function study({inputs,scenarioIndex}) {
    const model = spacingData[scenarioIndex];
    const whole = inputs.sample==='whole';
    const delay = inputs.endpoint==='delay';
    const baseline = model.scores['0'];
    const plan = model.scores[inputs.gap];
    // This optional small subset has different supplied scores. It is not a random sample.
    const groups = whole ? [baseline,plan] : [
      [baseline[0]+2,baseline[1]+3],
      [plan[0]+5,plan[1]+8+(inputs.gap==='7'?5:0)]
    ];
    const diff = groups[1][delay?1:0]-groups[0][delay?1:0];
    const difference = (diff>0?'+':'')+diff+' 分';
    return {
      pass:whole&&delay&&diff>=model.needed, groups, delay, whole, difference, model,
      metrics:[
        {label:'每组总练习时间',value:'20 分钟'},
        {label:'每组计入人数',value:(whole?24:6)+' 人',ok:whole},
        {label:'集中练习均分',value:groups[0][delay?1:0]+' 分'},
        {label:'所选方案均分',value:groups[1][delay?1:0]+' 分'},
        {label:'计入的主要读数',value:delay?model.delay:'即时测验',ok:delay},
        {label:'所选方案相对差值',value:difference,ok:delay&&diff>=model.needed}
      ],
      feedback:!whole ? '先答完的同学只占每组四分之一。切到全部参与者，重新估计课程方案。'
        : !delay ? '题目关心多少内容能保留。请把延迟测验作为主要读数，仍保留即时测验供对照。'
          : diff<model.needed ? '这一间隔在指定终点的优势未达到课堂任务设定的 '+model.needed+' 分。试另一个间隔。'
            : '到指定测验日，该方案在本组完整模拟数据中的均分优势为 '+difference+'。即时与延迟的排序可能不同。'
    };
  }

  function studyPanels(width,height) {
    const narrow = width < 530;
    const edge = narrow ? 12 : 26;
    const y = narrow ? 67 : 92;
    const gap = narrow ? 7 : 15;
    const w = (width-edge*2-gap)/2;
    const h = height-y-(narrow?34:53);
    return [0,1].map(index=>({x:edge+index*(w+gap),y,w,h}));
  }
  function drawEducation(ctx,{width,height,progress,inputs,result}) {
    const {edge,narrow} = background(ctx,width,height,'即时与延迟测验','两组各练习 20 分钟 · '+(result.whole?'每组 24 人':'每组只纳入 6 人'),color.lilac);
    const panels = studyPanels(width,height);
    const barFill = limit(progress / .74,0,1);
    const barColors = ['#74bce7','#c9b0fa'];
    const groups = ['集中练习','所选间隔'];
    for (const [index,p] of panels.entries()) {
      const selected = index===Number(result.delay);
      card(ctx,p.x,p.y,p.w,p.h,selected?'#1c2f47':'#122939',selected?'#a893d0':color.line);
      label(ctx,index===0?'练完即测':result.model.delay,p.x+p.w/2,p.y+(narrow?16:25),narrow?12:17,selected?color.lilac:color.light,'center',700);
      const left=p.x+(narrow?10:16);
      const track = p.w-(narrow?20:32);
      for (const [row,values] of result.groups.entries()) {
        const middle = p.y+p.h*(.44+row*.32);
        label(ctx,groups[row],left,middle-(narrow?10:6),narrow?10:13,color.mute);
        const value = Math.round(values[index]*barFill);
        label(ctx,value+' 分',p.x+p.w-(narrow?10:16),middle-(narrow?10:6),narrow?11:15,barColors[row],'right',700);
        const barY = middle+(narrow?2:10);
        ctx.fillStyle = '#2c465a';
        ctx.fillRect(left,barY,track,narrow?8:13);
        if (value) {
          ctx.fillStyle = barColors[row];
          ctx.fillRect(left,barY,track*value/100,narrow?8:13);
        }
      }
    }
    const gap = Number(inputs.gap) ? '间隔 '+inputs.gap+' 天' : '连续练习';
    const selection = '所选方案 · '+gap+'　点任一张图选择主要读数';
    label(ctx,selection,edge,height-(narrow?16:23),narrow?10:13,color.mute);
  }
  function studyPick({x,y,width,height}) {
    const index=studyPanels(width,height).findIndex(p=>hit(x,y,p));
    return index<0?null:{endpoint:index===0?'instant':'delay'};
  }

  courses['uni-education'] = {
    level:'university',subject:'教育技术学',discipline:'教育学',code:'040104',
    title:'练完分数高，过一周还记得吗？',
    description:'保持练习总时长，用即时和延迟测验比较间隔安排，识别样本偏差。',
    duration:7,
    note:'各间隔和观察口径的分数为预先编制的模拟数据，供学生练习设置评价终点、控制总学习时间和检查取样。评估真实课堂时，需另外取得测验成绩，并核对分组、样本和实施条件。',
    sources:[directory,{label:'美国教育科学研究所 · 组织教学与分散练习',url:'https://ies.ed.gov/ncee/WWC/PracticeGuide/1/Published'}],
    controls:[
      {key:'gap',label:'两次 10 分钟练习的间隔',type:'select',options:gapOptions},
      {key:'sample',label:'纳入数据',type:'select',options:sampleOptions},
      {key:'endpoint',label:'作为判断依据的测验',type:'select',options:timeOptions}
    ],
    scenarios:[
      {
        title:'比较 A · 下周小测',brief:'保持两组练习时间相同，为一周后的模拟小测选择间隔。比较练完即测与 7 天后的均分。',limits:'两组各练习 20 分钟，必须查看每组全部 24 人。7 天后均分至少比集中练习高 10 分。',
        defaults:{gap:'7',sample:'early',endpoint:'instant'},
        prediction:{question:'若一组在刚练完时领先，能据此判断一周后的结果吗？',options:['可以，领先关系一定持续','需要比较一周后的两组测验','只要先答完的同学领先就够了']},
        verification:{question:'本情境中，选择间隔 2 天的依据是什么？',options:['其全部参与者的 7 天后均分 76 分，比集中练习的 65 分高 11 分。','其即时均分比 86 分还高。','间隔 2 天对所有教学内容都最好。'],answer:0,
          feedback:'即时均分仍是集中练习更高，指定的延迟测验支持这个模拟方案。',retry:'切换两张图，分别对照两组。工单规定的依据是全样本 7 天后均分。'}
      },
      {
        title:'比较 B · 三周后复习',brief:'新课把目标放到 21 天后。同样只是安排两次练习，先试上次的间隔，再找满足新目标的方案。',limits:'两组各练习 20 分钟。看全部参与者的 21 天测验，均分至少比集中练习高 12 分。',
        defaults:{gap:'2',sample:'whole',endpoint:'delay'},
        prediction:{question:'评价时间换了，上批的间隔能直接照搬吗？',options:['当然，练习总时间不变就够了','需要确认间隔在新时点的效果','选择即时测验最高的一组即可']},
        verification:{question:'要检验这种间隔是否也适用于另一门课，还需要什么？',options:['把本组模拟分数直接用于新课。','在新课做可比的分组，保持练习总时长一致，采集目标日期的测验数据。','只需询问刚练完的几位最快同学。'],answer:1,
          feedback:'在本组模拟数据中，间隔 7 天带来 13 分优势。换班级、内容或时点，应重新取得证据。',retry:'虚拟情境的分数不足以预测另一门课。把新内容、练习时间和延迟测验条件一并列入设计。'}
      }
    ],
    simulate:study,draw:drawEducation,pick:studyPick
  };

  const backdropColors = [[245,238,224],[23,39,56]];
  const rgb = values=>'rgb('+values.join(',')+')';
  const gray = level=>[level,level,level];
  function luminance(values) {
    const linear = values.map(value=>{
      const channel = value/255;
      return channel<=.04045 ? channel/12.92 : ((channel+.055)/1.055)**2.4;
    });
    return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722;
  }
  function contrast(a,b) {
    const luma1=luminance(a),luma2=luminance(b);
    return (Math.max(luma1,luma2)+.05)/(Math.min(luma1,luma2)+.05);
  }
  const ratioText=ratio=>Math.floor((ratio+1e-8)*100)/100+':1';
  function wayfinding({inputs,scenarioIndex}) {
    const surface=backdropColors[scenarioIndex];
    const text=gray(Number(inputs.ink));
    const mark=gray(Number(inputs.mark));
    const textRatio=contrast(surface,text),markRatio=contrast(surface,mark);
    const readable=textRatio>=4.5,visible=markRatio>=3;
    return {
      pass:readable&&visible,surface,text,mark,textRatio,markRatio,readable,visible,
      metrics:[
        {label:'正文与底色对比度',value:ratioText(textRatio),ok:readable},
        {label:'必要箭头与底色对比度',value:ratioText(markRatio),ok:visible}
      ],
      feedback:readable&&visible
        ? '普通字号正文和指向所需的箭头都达到本任务指定的对比度。'
        : !readable
          ? '普通字号正文至少需 4.5:1。先调整文字灰阶，与底色拉开明度差，再核对箭头。'
          : '普通字号正文已经达标。箭头是辨认方向所需的图形，仍需达到 3:1。'
    };
  }

  function rampRows(width,height) {
    const narrow = width < 530;
    const edge = narrow ? 12 : 26;
    const gap=narrow?8:20;
    const w=(width-2*edge-gap)/2;
    return [0,1].map(i=>({x:edge+i*(w+gap),y:height-(narrow?66:104),w,h:narrow?58:88}));
  }
  function arrow(ctx,x,y,size,fill) {
    ctx.beginPath();
    ctx.moveTo(x,y-size*.11);
    ctx.lineTo(x+size*.51,y-size*.11);
    ctx.lineTo(x+size*.51,y-size*.33);
    ctx.lineTo(x+size,y);
    ctx.lineTo(x+size*.51,y+size*.33);
    ctx.lineTo(x+size*.51,y+size*.11);
    ctx.lineTo(x,y+size*.11);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
  }
  function drawDesign(ctx,{width,height,progress,inputs,result,scenarioIndex}) {
    const {edge,narrow,contentY}=background(ctx,width,height,'屏幕导视 · 对比度',scenarioIndex===0?'日间底色 · 配色预览':'夜间底色 · 配色预览',color.amber);
    const ramps=rampRows(width,height);
    const panelHeight=ramps[0].y-contentY-(narrow?9:16);
    const inner=width-edge*2;
    // Frames and floor guide lines show the screen as an object within a corridor.
    card(ctx,edge,contentY,inner,panelHeight,'#264151','#3d6171');
    const frameW=inner*(narrow?.94:.82),frameH=panelHeight*.77;
    const left=(width-frameW)/2,top=contentY+panelHeight*.095;
    rule(ctx,edge,contentY+panelHeight*.98,left,top+frameH,'#4f6572',1.5);
    rule(ctx,width-edge,contentY+panelHeight*.98,left+frameW,top+frameH,'#4f6572',1.5);
    card(ctx,left,top,frameW,frameH,rgb(result.surface),'#687f8d',narrow?5:9);
    const caption=rgb(result.text);
    label(ctx,'东楼 · 学术报告厅',left+frameW*.07,top+frameH*.31,narrow?17:Math.min(39,frameW*.064),caption,'left',700);
    label(ctx,'二楼入口　EAST HALL',left+frameW*.07,top+frameH*.68,narrow?11:Math.min(22,frameW*.038),caption);
    arrow(ctx,left+frameW*.73,top+frameH*.53,Math.min(frameW*.18,frameH*.62),rgb(result.mark));
    const reads=[result.textRatio,result.markRatio],pass=[result.readable,result.visible];
    for(const [i,p] of ramps.entries()) {
      card(ctx,p.x,p.y,p.w,p.h);
      const value=Number(i===0?inputs.ink:inputs.mark);
      const topY=p.y+(narrow?12:17);
      label(ctx,i===0?'文字灰阶':'箭头灰阶',p.x+8,topY,narrow?10:14,color.light,'left',700);
      label(ctx,ratioText(reads[i]),p.x+p.w-8,topY,narrow?11:15,pass[i]?color.cyan:color.amber,'right',700);
      const start=p.x+8,track=p.w-16,barY=p.y+(narrow?26:35),barH=narrow?11:17;
      const fill=ctx.createLinearGradient(start,0,start+track,0);
      fill.addColorStop(0,'#000'); fill.addColorStop(1,'#fff');
      ctx.fillStyle=fill;
      ctx.fillRect(start,barY,track,barH);
      const thumb=start+limit(value/255*track,2,track-2);
      const pulse=1+Math.sin(progress*Math.PI);
      rule(ctx,thumb,barY-3*pulse,thumb,barY+barH+3*pulse,'#62e2d5',3);
      label(ctx,'点灰阶条 · 至少 '+(i===0?'4.5:1':'3:1'),start,p.y+p.h-(narrow?9:16),narrow?9:11,color.mute);
    }
  }
  function designPick({x,y,width,height}) {
    const rows=rampRows(width,height);
    const index=rows.findIndex(box=>hit(x,y,box));
    if(index<0) return null;
    const box=rows[index];
    const value=Math.round(255*limit((x-box.x-8)/(box.w-16),0,1)/5)*5;
    return index===0?{ink:value}:{mark:value};
  }

  courses['uni-design'] = {
    level:'university',subject:'视觉传达设计',discipline:'艺术学',code:'130502',
    title:'电子导视换底色，还看得清吗？',
    description:'调文字和箭头的灰阶，回看电子屏，分别验算两类信息的对比度。',
    duration:6,
    note:'这是网页屏幕导视样机。按 WCAG 2.2 的普通字号文字阈值 4.5:1 和必要非文字图形阈值 3:1 练习。先将 sRGB 线性化，按 0.2126、0.7152、0.0722 求相对亮度，用 (亮方 + 0.05) ÷ (暗方 + 0.05) 得对比度。实际判定保留完整精度。真实场馆标牌还需检查环境照明、观看距离等。',
    sources:[
      directory,
      {label:'W3C · WCAG 2.2 文字对比度',url:'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html'},
      {label:'W3C · WCAG 2.2 非文字对比度',url:'https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html'}
    ],
    controls:[
      {key:'ink',label:'文字灰阶（0 黑，255 白）',type:'range',min:0,max:255,step:5},
      {key:'mark',label:'箭头灰阶（0 黑，255 白）',type:'range',min:0,max:255,step:5}
    ],
    scenarios:[
      {
        title:'导视 A · 日间浅色底',brief:'检查报告厅导视样机。滑动或点两条灰阶，改变正文和表示方向的箭头。',limits:'统一使用普通字号文字要求 4.5:1，箭头是必要图形，要求 3:1。',
        defaults:{ink:165,mark:170},
        prediction:{question:'两项信息里，哪一项需要的最低对比度更高？',options:['普通字号文字','必要箭头','两项要求完全相同']},
        verification:{question:'为什么还要验算箭头？',options:['正文达标会自动让任何箭头达标。','箭头承担方向信息，要按它与底色的相对亮度独立验算。','箭头只要换一个颜色名称就达到阈值。'],answer:1,
          feedback:'正文和箭头承担不同的信息职责，分别达标才能完成这张模拟导视。',retry:'分别对照两条独立读数，箭头的指向不能由正文对比度替代。'}
      },
      {
        title:'导视 B · 夜间深色底',brief:'把同一张网页导视改为夜间主题。旧的深色文字和箭头被带入新底色，试着把信息救回来。',limits:'屏幕只换底色，判读阈值仍是正文 4.5:1、必要箭头 3:1。',
        defaults:{ink:35,mark:65},
        prediction:{question:'夜间底色改变后，原配色通过的结果还有效吗？',options:['身为同一页面就继续有效','需要重新算两组对比度','只要箭头有形状就不会受影响']},
        verification:{question:'对比度改变的直接原因是什么？',options:['换背景使灰阶控制的 0 到 255 定义变了。','计算使用前景和相邻底色的相对亮度，更换底色就会改变比值。','深色皮肤只需要检查文字的颜色名称。'],answer:1,
          feedback:'深色底上采用更亮的文字和箭头，重新检查新底色与各前景。',retry:'对比度依赖成对颜色。打开浅底和深底时，必须分别核对前景与相邻底色。'}
      }
    ],
    simulate:wayfinding,draw:drawDesign,pick:designPick
  };
})();

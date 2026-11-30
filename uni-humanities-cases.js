(() => {
  'use strict';

  const courses = window.WeduCareerCases ||= {};
  const palette = {
    paper: '#112637', border: '#415b70', grid: '#37536a', text: '#eef7ff',
    muted: '#aac4d8', teal: '#77edc9', amber: '#ffc978', violet: '#bdaaff', warn: '#ff969a'
  };
  const majors = 'https://www.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/t20260427_1434931.html';
  const number = new Intl.NumberFormat('zh-CN');
  const money = amount => number.format(amount) + ' 元';

  function label(ctx, value, x, y, size, color = palette.text, align = 'left', width) {
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    ctx.fillStyle = color;
    ctx.font = '600 ' + size + 'px "Microsoft YaHei", sans-serif';
    if (width) ctx.fillText(value, x, y, width);
    else ctx.fillText(value, x, y);
  }

  function panel(ctx, x, y, w, h, fill = palette.paper, stroke = palette.border) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 7);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function line(ctx, x1, y1, x2, y2, ink, thickness = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = thickness;
    ctx.stroke();
  }

  function dot(ctx, x, y, radius, ink) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = ink;
    ctx.fill();
  }

  function backdrop(ctx, width, height, name, sceneNote, color) {
    const tight = width < 520;
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0b1b2b');
    bg.addColorStop(.56, '#112d42');
    bg.addColorStop(1, '#132732');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    const margin = tight ? 12 : 21;
    label(ctx, name, margin, tight ? 21 : 26, tight ? 15 : 23, palette.text, 'left', width * .65);
    label(ctx, sceneNote, width - margin, tight ? 21 : 26, tight ? 10 : 13, color, 'right', width * .34);
    line(ctx, margin, tight ? 37 : 49, width - margin, tight ? 37 : 49, palette.border);
  }

  // Economics: one demand curve per audience. Only price changes within a run.
  const revenueScenarios = [
    {
      title: '学生专场 · 首次定价',
      brief: '剧场基准票价 20 元。先判断提高票价的收入，再调整试验票价，争取让售票收入高于基准。',
      limits: '假设每份购票需求都能成交。场地、观众偏好和其他条件在专场内不变。',
      defaults: {price: 25}, demand: {intercept: 140, slope: 4},
      prediction: {question: '本专场从 20 元涨到 25 元，售票收入会怎样？', options: ['价格提高，所以收入一定增加', '销量减少，收入可能下降', '所有票价的收入都一样']},
      verification: {question: '为什么本专场适度降价可以增加收入？', options: ['销量的相对增幅超过票价的相对降幅', '总收入只由售票张数决定', '较低票价提高了演出质量'], answer: 0,
        feedback: '在有效试验区间内，需求价格弹性的绝对值大于 1，销量的相对增幅超过价格降幅。',
        retry: '把两轮收入分别写成票价乘销量，再看区间弹性。'}
    },
    {
      title: '社区专场 · 换一批观众',
      brief: '基准票价仍为 20 元，潜在观众换成社区居民。试一试把上一场的降价方案照搬过来，再改价并复验。',
      limits: '观众结构改变了需求曲线。每轮仍假设供票充足，收入只计算票款。',
      defaults: {price: 18}, demand: {intercept: 130, slope: 2},
      prediction: {question: '上一场降价有效，这一场照搬会怎样？', options: ['降价在两场都必然有效', '应比较这批观众的销量反应', '两场基准票价相同，所以收入相同']},
      verification: {question: '为什么上一场的降价策略在社区专场失效？', options: ['两个专场票价相同', '社区专场需求曲线不同，降价带来的销量增加不足以抵消价格下降', '社区专场没有任何观众愿意购买'], answer: 1,
        feedback: '先确定面对的是哪条需求曲线，再比较试验区间内的价格、销量和总收入。',
        retry: '对照两场的曲线与基准点。价格相同，并不能推出销量对价格同样敏感。'}
    }
  ];

  const basePrice = 20;
  const maxPrice = 50;
  const maxQuantity = 150;
  function quantity(demand, price) {
    return Math.max(0, demand.intercept - demand.slope * price);
  }

  function simulateRevenue({inputs, scenario}) {
    const price = Number(inputs.price);
    const baselineQuantity = quantity(scenario.demand, basePrice);
    const sold = quantity(scenario.demand, price);
    const baseline = baselineQuantity * basePrice;
    const revenue = sold * price;
    const impact = revenue - baseline;
    const elasticity = price === basePrice ? null : Math.abs(
      ((sold - baselineQuantity) / ((sold + baselineQuantity) / 2)) / ((price - basePrice) / ((price + basePrice) / 2))
    );
    return {
      pass: impact > 0,
      metrics: [
        {label:'预计成交',value:sold + ' 张'},
        {label:'售票收入',value:money(revenue),ok:impact > 0},
        {label:'相对基准',value:(impact > 0 ? '+' : '') + money(impact)},
        {label:'区间弹性绝对值',value:elasticity === null ? '同一价格' : elasticity.toFixed(2)}
      ],
      feedback: impact > 0 ? '试验票价的收入更高。对照基准矩形、试验矩形与区间弹性。'
        : '售票收入未超过基准。沿需求曲线选另一个价格，查看票价与销量联动。若需求正好降到零，选择仍有观众购买的价格再比较。',
      price, sold, baselineQuantity, revenue, baseline, elasticity
    };
  }

  function demandLayout(width, height) {
    const tight = width < 520;
    return {
      tight, left:tight ? 38 : 60, right:tight ? width - 20 : width * .61,
      top:tight ? 59 : 75, bottom:height - (tight ? 68 : 49)
    };
  }

  function drawDemand(ctx, {width,height,result,progress,scenario}) {
    backdrop(ctx, width,height,'票价与售票收入','需求曲线',palette.teal);
    const {tight,left,right,top,bottom} = demandLayout(width,height);
    const x = sold => left + sold / maxQuantity * (right - left);
    const y = price => bottom - price / maxPrice * (bottom - top);
    const small = tight ? 10 : 12;
    for (const value of [0,30,60,90,120,150]) {
      line(ctx,x(value),top,x(value),bottom,palette.grid);
      label(ctx,value,x(value),bottom+14,small,palette.muted,'center');
    }
    for (const value of [0,10,20,30,40,50]) {
      line(ctx,left,y(value),right,y(value),palette.grid);
      label(ctx,value,left-10,y(value),small,palette.muted,'right');
    }
    label(ctx,'票价（元）',left,top-11,small,palette.muted);
    label(ctx,tight?'销量（张）':'预估成交量（张）',right,bottom+30,small,palette.muted,'right');
    const shownPrice = basePrice + (result.price - basePrice) * progress;
    const shownSold = quantity(scenario.demand,shownPrice);
    ctx.fillStyle = '#63e6c532';
    ctx.fillRect(left,y(shownPrice),x(shownSold)-left,bottom-y(shownPrice));
    ctx.save();
    ctx.setLineDash([4,4]);
    line(ctx,left,y(basePrice),x(result.baselineQuantity),y(basePrice),palette.amber);
    line(ctx,x(result.baselineQuantity),y(basePrice),x(result.baselineQuantity),bottom,palette.amber);
    ctx.restore();
    line(ctx,x(scenario.demand.intercept),bottom,
      x(quantity(scenario.demand,maxPrice)),y(Math.min(maxPrice,scenario.demand.intercept / scenario.demand.slope)),palette.teal,2.5);
    const chokePrice = scenario.demand.intercept / scenario.demand.slope;
    if (chokePrice < maxPrice) line(ctx,left,y(chokePrice),left,top,palette.teal,2.5);
    dot(ctx,x(result.baselineQuantity),y(basePrice),tight?3:4,palette.amber);
    dot(ctx,x(shownSold),y(shownPrice),tight?4:6,palette.teal);
    if (tight) {
      panel(ctx,12,height-29,width-24,21);
      label(ctx,'基准 '+money(result.baseline)+'  ·  回放 '+money(Math.round(shownPrice*shownSold)),width/2,height-19,11,palette.text,'center',width-38);
    } else {
      const leftCard = right + 22;
      const cardWidth = width-leftCard-22;
      panel(ctx,leftCard,top,cardWidth,bottom-top,'#0d425149');
      label(ctx,'收入对照',leftCard+13,top+26,16);
      const bars = [result.baseline,Math.round(shownPrice*shownSold)];
      bars.forEach((revenue,index) => {
        const sectionY = top + (bottom-top)*(.30+.34*index);
        label(ctx,index?'回放收入':'基准收入',leftCard+13,sectionY-18,13,index?palette.teal:palette.amber);
        label(ctx,money(revenue),leftCard+13,sectionY+6,19);
        ctx.fillStyle = index?palette.teal:palette.amber;
        ctx.fillRect(leftCard+13,sectionY+24,(cardWidth-28)*Math.min(1,revenue/2200),7);
      });
      label(ctx,'点击纵轴附近调整票价',leftCard+13,bottom-17,11,palette.muted,'left',cardWidth-24);
    }
  }

  courses['uni-economics'] = {
    title:'票价降了，收入就会涨吗？', subject:'经济学', discipline:'经济学', code:'020101', level:'university',
    description:'拖动票价，对照销量、收入与需求弹性，再换一批观众复验。',
    sources:[{label:'教育部本科专业目录',url:majors},{label:'OpenStax · 弹性与定价',url:'https://openstax.org/books/principles-economics-3e/pages/5-3-elasticity-and-pricing'}],
    note:'两条线性需求曲线和所有读数均为模拟。区间弹性按两点中点法计算并取绝对值，售票收入等于票价乘成交量。未计成本、产能和外部竞争。',
    controls:[{key:'price',label:'试验票价',type:'range',min:10,max:50,step:1,unit:'元'}],
    scenarios:revenueScenarios,duration:6,simulate:simulateRevenue,draw:drawDemand,
    pick({x,y,width,height}) {
      const box = demandLayout(width,height);
      if(x < box.left-22 || x > box.right || y < box.top || y > box.bottom) return null;
      return {price:Math.max(10, Math.min(maxPrice, Math.round((box.bottom-y)/(box.bottom-box.top)*maxPrice)))};
    }
  };

  // Law: a click, a success receipt and payment are three different events.
  const eventKinds = {
    click:{label:'点击提交',evidence:'screen',color:palette.muted},
    first:{label:'首次成功',evidence:'server',color:palette.teal},
    failed:{label:'提交失败',evidence:'server',color:palette.warn},
    retry:{label:'重试成功',evidence:'server',color:palette.teal},
    paid:{label:'完成付款',evidence:'payment',color:palette.amber}
  };
  const lawScenarios = [
    {
      title:'案一 · 提交成功后付款',
      brief:'虚构网店货品的信息符合要约条件，双方没有另约。回放记录，认定买卖合同成立的时点。',
      limits:'本案按《民法典》第491条第2款讨论合同成立。各记录真实并指向同一交易。',
      defaults:{when:'paid',evidence:'payment'}, target:'first', events:[
        {time:'09:01',kind:'click',detail:'买家点击提交按钮，终端尚未显示成功。'},
        {time:'09:02',kind:'first',detail:'服务器返回提交成功及对应订单号。'},
        {time:'09:06',kind:'paid',detail:'同一订单的付款凭证入账。'}
      ],
      prediction:{question:'在这张交易记录里，哪个时点最可能成立合同？',options:['点击按钮时','提交订单成功时','付款入账时']},
      verification:{question:'在本案设定下，为什么用 09:02 作为成立时点？',options:['支付凭证证明合同只能在付款时成立','成功回执证明订单已经提交成功，商品信息也符合要约条件','点击按钮本身就等同于提交成功'],answer:1,
        feedback:'从商品信息、提交成功记录和约定三个方面核对。付款是之后的另一事件。',
        retry:'先找能证明「提交成功」的材料，再回看商品信息和约定。'}
    },
    {
      title:'案二 · 首次提交失败',
      brief:'另一笔购物也符合本条款的适用前提。第一次点击后没有成功回执，原因需要从系统日志核对。',
      limits:'系统回执、终端和付款记录已给定。只判断此次交易的成立时点。',
      defaults:{when:'first',evidence:'server'}, target:'retry', events:[
        {time:'10:01',kind:'click',detail:'首次点击，终端只显示处理中。'},
        {time:'10:02',kind:'failed',detail:'服务器日志显示首次提交失败，未生成订单。'},
        {time:'10:05',kind:'retry',detail:'买家重试，服务器返回提交成功及订单号。'},
        {time:'10:09',kind:'paid',detail:'支付凭证指向重试成功后生成的订单号。'}
      ],
      prediction:{question:'终端截图只显示处理中，能否用它确认合同已成立？',options:['能，显示处理中就意味着订单成功','需要核对同一交易的成功回执','只有付款凭证才能证明任何合同成立']},
      verification:{question:'如何用时间轴解释为何选择 10:05？',options:['第一次提交失败，重试时才出现同一交易的成功回执','任意截图上最早显示的时间都有效','付款在后，因此要倒推到最早的点击'],answer:0,
        feedback:'10:02 的失败日志排除了首次尝试，10:05 的成功回执确定了本案的成立时点。',
        retry:'对照首次失败日志和后来成功回执。两张材料的证明对象不同。'}
    }
  ];
  const timeOptions = [
    {value:'click',label:'首次点击提交时'},
    {value:'first',label:'第一次尝试成功时'},
    {value:'retry',label:'重试提交成功时'},
    {value:'paid',label:'完成付款时'}
  ];
  const evidenceOptions = [
    {value:'screen',label:'点击截图'},
    {value:'server',label:'服务器提交日志或回执'},
    {value:'payment',label:'付款凭证'}
  ];

  function simulateLaw({inputs,scenario}) {
    const success = scenario.events.find(event => event.kind===scenario.target);
    const whenOK = inputs.when===scenario.target;
    const evidenceOK = inputs.evidence==='server';
    return {
      pass:whenOK&&evidenceOK,
      metrics:[
        {label:'成功回执时间',value:success.time},
        {label:'时点判断',value:timeOptions.find(option=>option.value===inputs.when)?.label,ok:whenOK},
        {label:'已选依据',value:evidenceOptions.find(option=>option.value===inputs.evidence)?.label,ok:evidenceOK}
      ],
      feedback:whenOK&&evidenceOK ? '时点与提交日志相符。用证据解释成功回执的作用。'
        : !whenOK ? '沿时间线重放，找产生成功回执且与本交易匹配的那一刻。'
        : '时点已匹配。再选能证明提交状态和时间的直接材料。'
    };
  }

  function evidenceLayout(width,height,events) {
    const tight=width<520;
    const rail=height*.48;
    const points=events.map((event,index)=>{
      const x=width*(.13+.74*index/(events.length-1));
      const y=tight ? (index%2===0 ? rail-48 : rail+47) : rail-58;
      return {event,x,y};
    });
    return {tight,rail,points};
  }

  function drawLaw(ctx, {width,height,progress,inputs,scenario}) {
    backdrop(ctx,width,height,'订单证据时间线','虚构交易',palette.violet);
    const {tight,rail,points}=evidenceLayout(width,height,scenario.events);
    const cardWidth=Math.min(tight?82:150,(width-18)/points.length-.9);
    line(ctx,points[0].x,rail,points.at(-1).x,rail,palette.grid,2);
    const beam=points[0].x+(points.at(-1).x-points[0].x)*progress;
    line(ctx,points[0].x,rail,beam,rail,palette.violet,2);
    let current = -1;
    points.forEach(({event,x,y},index)=>{
      const kind=eventKinds[event.kind];
      const active=progress>=index/points.length+.055;
      const chosen=inputs.when===event.kind;
      const color=active?kind.color:palette.muted;
      if(active) current=index;
      line(ctx,x,rail,x,y,color);
      dot(ctx,x,rail,chosen?5:3.5,chosen?palette.amber:color);
      panel(ctx,x-cardWidth/2,y-17,cardWidth,35,active?'#122e42':'#0d2133',chosen?palette.amber:palette.border);
      label(ctx,event.time,x,y-6,tight?10:13,color,'center');
      label(ctx,active?kind.label:'待回放',x,y+7,tight?11:14,palette.text,'center',cardWidth-4);
    });
    const detail = current<0 ? '运行后，按时序查看点击、系统状态和付款。'
      : points[current].event.detail;
    const top=height-(tight?49:68);
    panel(ctx,12,top,width-24,tight?35:47,'#102a3c');
    label(ctx,detail,width/2,top+(tight?17:23),tight?12:15,palette.text,'center',width-42);
  }

  courses['uni-law'] = {
    title:'点击、回执、付款，合同何时成立？',subject:'法学',discipline:'法学',code:'030101K',level:'university',
    description:'回放两笔虚构的网络购物记录，用成功回执区分点击、下单和付款。',
    sources:[{label:'教育部本科专业目录',url:majors},{label:'国家法律法规数据库 ·《民法典》第491条',url:'https://wb.flk.npc.gov.cn/flfg/PDF/bd53dd912c1048f2aecbaa229238334b.pdf'}],
    note:'讨论限定在《民法典》第491条第2款的给定前提。页面信息符合要约条件，双方未另约，材料真实性与交易关联性作为课堂设定。真实交易仍须另行核对证据、条款与适用规则。',
    controls:[{key:'when',label:'成立时点',type:'select',options:timeOptions},{key:'evidence',label:'主要依据',type:'select',options:evidenceOptions}],
    scenarios:lawScenarios,duration:7,simulate:simulateLaw,draw:drawLaw,
    pick({x,y,width,height,scenario,progress}) {
      const {points}=evidenceLayout(width,height,scenario.events);
      const index=points.findIndex(where=>Math.abs(x-where.x)<35&&Math.abs(y-where.y)<17);
      if(index<0 || progress<index/points.length+.055) return null;
      const key=points[index].event.kind;
      return {when:key==='failed'?'first':key,evidence:eventKinds[key].evidence};
    }
  };

  // Journalism: two forwarding paths can converge to one original recording.
  const headlines = [
    {value:'unconfirmed',label:'线索不足，暂缓下结论'},
    {value:'old',label:'只确认画面来自旧视频'},
    {value:'confirmed',label:'发布已核对的事件与时空'}
  ];
  const newsScenarios = [
    {
      title:'消息一 · 今天停电了吗？',
      brief:'三个账号都说东翼教学楼今天停电，配了同一段黑暗走廊视频。追溯原帖，再用另一类记录查影片日期和地点。',
      limits:'核验对象是这段画面。各材料、来源和地点均为虚构。',
      defaults:{trace:false,verify:false,claim:'confirmed'}, correct:'old', thirdRepost:true, original:'往年演练影像', independent:'档案借阅记录',
      originalDetail:'原文件是 2024 年 9 月的演练录像，地点为东翼。',
      independentDetail:'独立存放的演练登记与视频的时间、地点相符。',
      prediction:{question:'三个号都发同一段影片，能当三个独立来源吗？',options:['能，账号数就是信源数','回到最初素材，再看是否另有独立材料','只看转发量就够了']},
      verification:{question:'为什么只能确认画面较旧？',options:['档案能用来核对这段旧视频的时空，今天是否停电仍需新证据','转发账号数量越多，说明今天停电无疑','旧视频证明今天一定没有停电'],answer:0,
        feedback:'保留证据能支持的边界。旧画面不能为关于今天的事件提供现场证明。',
        retry:'核验的是视频日期、地点，还是今天的电力状态？两种断言所需资料不同。'}
    },
    {
      title:'消息二 · 图书馆临时闭馆',
      brief:'两条转发都引自同一张闭馆现场照片。编辑部收到原照片，以及独立记录出入口状态的值班簿。',
      limits:'只报道虚构材料共同证实的临时闭馆，不猜测原因或持续时间。',
      defaults:{trace:true,verify:false,claim:'old'}, correct:'confirmed', original:'当日现场照片', independent:'门岗当日记录',
      originalDetail:'原照片拍于当日 14:00，含北门入口及闭馆提示。',
      independentDetail:'独立门岗值班簿记载北门 14:00 停止入馆。',
      prediction:{question:'现场照片和独立门岗记录都指向北门 14:00。可以写什么？',options:['可以写两条资料共同证实的临时闭馆','可以推断闭馆原因','旧视频案例需要暂缓，所以今天也一定不能发布']},
      verification:{question:'怎样陈述结论才与证据范围相称？',options:['发布所有转述中的推测','报道两种原始资料共同支持的北门闭馆时间','用账号的关注数替代对照'],answer:1,
        feedback:'现场照片和独立值班簿相互印证时空，发布时保留范围，不外推原因与持续时间。',
        retry:'对照照片和门岗记录的共同信息。哪部分没有得到这两份材料的支持？'}
    }
  ];

  function simulateNews({inputs,scenario}) {
    const complete=Boolean(inputs.trace&&inputs.verify);
    const scopeOK=inputs.claim===scenario.correct;
    return {
      pass:complete&&scopeOK,
      metrics:[
        {label:'素材来源',value:inputs.trace?'转帖汇到同一原帖':'待查原帖',ok:Boolean(inputs.trace)},
        {label:'独立核验材料',value:inputs.verify?scenario.independent:'未核对',ok:Boolean(inputs.verify)},
        {label:'报道边界',value:headlines.find(item=>item.value===inputs.claim)?.label,ok:complete&&scopeOK}
      ],
      feedback:!inputs.trace ? '先追溯素材。账号数量无法替代原始采集来源数量。'
        : !inputs.verify ? '再用不同来源的记录核对时间和地点。'
        : !scopeOK ? '对照两类材料，重选它们能够支持的报道表述。'
        : '原始素材和独立材料对照完成，报告范围符合本情境证据。'
    };
  }

  function newsLayout(width,height) {
    const tight=width<520;
    const bw=Math.min(width*(tight?.275:.255),230);
    return {
      tight,bw,bh:tight?38:55,
      points:{original:[width*.18,height*.33],sourceA:[width*.51,height*.24],sourceB:[width*.51,height*.46],
        sourceC:[width*.51,height*.68],independent:[width*.18,height*.65],desk:[width*.82,height*.57]}
    };
  }

  function drawNews(ctx,{width,height,progress,inputs,scenario}) {
    backdrop(ctx,width,height,'新闻线索关系图','独立来源核验',palette.amber);
    const {tight,bw,bh,points}=newsLayout(width,height);
    const edges=[['original','sourceA',inputs.trace],['original','sourceB',inputs.trace],['sourceA','desk',true],
      ['sourceB','desk',true],['independent','desk',inputs.verify]];
    if (scenario.thirdRepost) edges.push(['original','sourceC',inputs.trace],['sourceC','desk',true]);
    edges.forEach(([from,to,on])=>{
      const [x,y]=points[from], [endX,endY]=points[to];
      ctx.save();
      ctx.setLineDash(on?[]:[4,4]);
      const color=on ? from==='independent'?palette.teal:palette.violet : palette.grid;
      line(ctx,x,y,endX,endY,color,on?1.7:1.1);
      ctx.restore();
      if(on && progress>0) {
        const travel=(progress*.8+(from==='sourceB'?.23:0))%1;
        dot(ctx,x+(endX-x)*travel,y+(endY-y)*travel,3,color);
      }
    });
    const cards=[
      ['original','原帖 / 影像',inputs.trace?scenario.original:'点击追溯素材',Boolean(inputs.trace)],
      ['sourceA','转发甲',inputs.trace?'来自同一原帖':'重复传播',true],
      ['sourceB','转发乙',inputs.trace?'来自同一原帖':'重复传播',true],
      ['independent','独立资料',inputs.verify?scenario.independent:'点击核对时空',Boolean(inputs.verify)],
      ['desk','报道判断',inputs.claim==='old'?'仅标注旧画面':inputs.claim==='confirmed'?'发布核对结果':'暂缓结论',Boolean(inputs.trace&&inputs.verify)]
    ];
    if (scenario.thirdRepost) cards.push(['sourceC','转发丙',inputs.trace?'来自同一原帖':'重复传播',true]);
    cards.forEach(([key,title,detail,on])=>{
      const [x,y]=points[key];
      const ink=key==='independent'?palette.teal:palette.amber;
      panel(ctx,x-bw/2,y-bh/2,bw,bh,on?'#15364a':'#142637',on?ink:palette.border);
      label(ctx,title,x,y-bh*.16,tight?11:17,palette.text,'center',bw-8);
      label(ctx,detail,x,y+bh*.19,tight?10:13,on?ink:palette.muted,'center',bw-8);
    });
    const subtext=inputs.verify && progress>=.62 ? scenario.independentDetail
      : inputs.trace && progress>=.26 ? scenario.originalDetail
      : '点原帖追溯素材，点独立资料核对发生时间与地点。';
    panel(ctx,12,height-(tight?43:60),width-24,tight?31:43);
    label(ctx,subtext,width/2,height-(tight?28:39),tight?11:15,palette.text,'center',width-39);
  }

  courses['uni-journalism'] = {
    title:'三个账号都在说，算三条证据吗？',subject:'新闻学',discipline:'文学',code:'050301',level:'university',
    description:'点图追溯消息原帖，与独立资料核对时空，再决定能发表哪一句。',
    sources:[{label:'教育部本科专业目录',url:majors},{label:'UNESCO · 新闻核验课堂单元',url:'https://www.unesco.org/mil4teachers/en/module2/unit4'},{label:'UNESCO · 新闻核验手册',url:'https://www.unesco.org/en/articles/journalism-fake-news-disinformation?hub=66903'}],
    note:'全部材料均为虚构。模拟把素材溯源与原始记录核验分开，重复转发保留传播节点，但仍指向同一原始影像。教学只核对记录可以支持的时空断言。',
    controls:[
      {key:'trace',label:'追溯原帖和影片',type:'toggle'},
      {key:'verify',label:'核对独立时空记录',type:'toggle'},
      {key:'claim',label:'拟发布表述',type:'select',options:headlines}
    ],
    scenarios:newsScenarios,duration:8,simulate:simulateNews,draw:drawNews,
    pick({x,y,width,height,inputs}) {
      const {points,bw,bh}=newsLayout(width,height);
      for(const key of ['original','independent']) {
        const [cx,cy]=points[key];
        if(Math.abs(x-cx)>bw/2 || Math.abs(y-cy)>bh/2) continue;
        return key==='original'?{trace:!inputs.trace}:{verify:!inputs.verify};
      }
      return null;
    }
  };
})();

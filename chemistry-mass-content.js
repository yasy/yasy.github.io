(() => {
  'use strict';

  const open = { id: 'open', title: '开放系统', tone: '#ffd09b', dark: '#714a26', tab: '气体可离开' };
  const closed = { id: 'closed', title: '封闭系统', tone: '#92e7e2', dark: '#245c68', tab: '气体留在范围内' };
  const startingMass = 1200;
  const escapedGas = 6;
  const openEndMass = startingMass - escapedGas;
  const grams = tenths => (tenths / 10).toFixed(1) + ' g';

  function rect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function text(ctx, value, x, y, size, color, weight = 400, align = 'left') {
    ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function circle(ctx, x, y, radius, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function drawBackground(ctx) {
    const shade = ctx.createLinearGradient(0, 0, 900, 500);
    shade.addColorStop(0, '#122738');
    shade.addColorStop(1, '#071624');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 900, 500);

    ctx.beginPath();
    for (let x = 24; x < 900; x += 24) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 500);
    }
    for (let y = 24; y < 500; y += 24) {
      ctx.moveTo(0, y);
      ctx.lineTo(900, y);
    }
    ctx.strokeStyle = '#3070852b';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  function drawScale(ctx, center, reading, tone) {
    const shelf = ctx.createLinearGradient(0, 305, 0, 386);
    shelf.addColorStop(0, '#5d7888');
    shelf.addColorStop(1, '#243b50');
    ctx.beginPath();
    ctx.ellipse(center, 386, 133, 21, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#020a1266';
    ctx.fill();
    rect(ctx, center - 126, 300, 252, 17, 5, '#627e8f', '#a1b9c8');
    rect(ctx, center - 118, 317, 236, 64, 13, shelf, '#6b8697');
    rect(ctx, center - 78, 327, 156, 42, 7, '#071a22', '#7192a0');
    circle(ctx, center + 97, 348, 6, tone, '#9fb8c0');
    text(ctx, reading || '待称量', center, 348, reading ? 26 : 19, reading ? tone : '#a1b7c5', 700, 'center');
  }

  function drawVessel(ctx, center, isAfter, elapsed) {
    const glass = ctx.createLinearGradient(center - 63, 0, center + 63, 0);
    glass.addColorStop(0, '#6ebbc7ab');
    glass.addColorStop(.4, '#9de1d639');
    glass.addColorStop(1, '#498999c4');
    const fluid = ctx.createLinearGradient(0, 223, 0, 295);
    fluid.addColorStop(0, '#a3e1a7');
    fluid.addColorStop(1, '#286f65');
    rect(ctx, center - 66, 192, 132, 106, 12, glass, '#bbebe5');
    rect(ctx, center - 59, 230, 118, 60, 10, fluid);
    ctx.beginPath();
    ctx.ellipse(center, 232, 59, 10, 0, 0, 2 * Math.PI);
    ctx.fillStyle = '#b6ebc9b0';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(center, 194, 65, 11, 0, 0, 2 * Math.PI);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#b8e6e4';
    ctx.stroke();
    line(ctx, center - 49, 204, center - 49, 278, '#d1faf2ab', 3);

    if (isAfter) {
      for (let index = 0; index < 11; index++) {
        const progress = ((elapsed * (0.35 + (index % 3) * 0.11) + index * 0.16) % 1);
        const x = center - 47 + index * 9.6 + Math.sin(progress * 10 + index) * 3.5;
        circle(ctx, x, 280 - progress * 61, 3 + (index % 4) * .7, '#d9f7cd8c', '#e4fbdf');
      }
    }
  }

  function drawBoundary(ctx, center, model, phase, elapsed) {
    const color = model.tone;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([6, 6]);
    rect(ctx, center - 105, 126, 210, 173, 13, '#273d4655', color);
    ctx.setLineDash([]);
    text(ctx, '称量范围', center - 99, 116, 15, color, 700);

    if (model.id === 'closed') {
      const pane = ctx.createLinearGradient(center - 99, 135, center + 99, 292);
      pane.addColorStop(0, '#a6eee04f');
      pane.addColorStop(.4, '#79c7c223');
      pane.addColorStop(1, '#6bcdd63d');
      ctx.lineWidth = 2.2;
      rect(ctx, center - 96, 136, 192, 160, 9, pane, '#9de4dc');
      line(ctx, center - 90, 145, center + 90, 145, '#d6fcf0', 2);
      line(ctx, center - 85, 154, center - 85, 284, '#c1ede680', 2);
      line(ctx, center + 86, 158, center + 86, 285, '#64afb6', 2);
    }

    if (phase === 'after') {
      const leaving = model.id === 'open';
      const gasY = leaving ? 112 : 158;
      for (let index = 0; index < 7; index++) {
        const p = ((elapsed * 0.4 + index * 0.17) % 1);
        const x = center + 8 + (index % 5 - 2) * 19 + 6 * Math.sin(7 * p + index);
        circle(ctx, x, 192 - p * (192 - gasY), 4 + index % 3, model.dark, color);
      }
      if (leaving) {
        line(ctx, center + 46, 161, center + 87, 108, color, 2);
        line(ctx, center + 87, 108, center + 74, 114, color, 2);
        line(ctx, center + 87, 108, center + 85, 122, color, 2);
        text(ctx, '离开', center + 104, 110, 18, color, 700);
      }
    }
  }

  function drawExperiment(ctx, model, x, active, phase, elapsed) {
    const after = phase === 'after';
    const value = phase === 'before' ? startingMass : model.id === 'open' ? openEndMass : startingMass;
    const tone = model.tone;
    const center = x + 202;
    ctx.lineWidth = active ? 2.4 : 1.4;
    rect(ctx, x, 60, 404, 382, 20, active ? '#102c3e' : '#0e2334', active ? tone : '#3e6276');
    rect(ctx, x + 17, 77, 8, 28, 4, tone);
    text(ctx, model.title, x + 37, 91, 26, '#edfafc', 700);
    const label = phase === 'before' ? '反应前' : after ? '反应后' : '等待读数';
    text(ctx, label, x + 386, 91, 18, tone, 600, 'right');
    drawBoundary(ctx, center, model, phase, elapsed);
    drawVessel(ctx, center, after, elapsed);
    drawScale(ctx, center, phase ? grams(value) : '', tone);
    text(ctx, after ? model.tab : '同一反应 · 模拟称量', center, 410, 19, after ? tone : '#b6ccd8', 600, 'center');
  }

  function drawAccounting(ctx, activityId) {
    const whole = activityId === 'whole';
    const selected = activityId === 'tray' || whole;
    ctx.lineWidth = 2;
    rect(ctx, 38, 60, 824, 382, 20, '#102b3d', '#4e7a8a');
    text(ctx, '开放系统 · 反应后', 70, 101, 26, '#eaf9fe', 700);
    text(ctx, '同一反应前读数  ' + grams(startingMass), 832, 101, 19, '#c4dce3', 600, 'right');

    rect(ctx, 86, 148, 410, 121, 13, selected ? '#1a535e' : '#153748', '#68cbc8');
    rect(ctx, 581, 148, 234, 121, 13, whole ? '#734a2b' : '#273747', whole ? '#ffc593' : '#6d8590');
    text(ctx, '留在称量范围', 291, 179, 22, '#a4eeee', 700, 'center');
    text(ctx, selected ? grams(openEndMass) : '待查看', 291, 224, 36, '#eafafd', 700, 'center');
    text(ctx, '离开范围的气体', 698, 179, 22, whole ? '#ffdcaf' : '#aebec8', 700, 'center');
    text(ctx, whole ? grams(escapedGas) : '待查看', 698, 224, 35, whole ? '#fff0d7' : '#aebec8', 700, 'center');
    text(ctx, '+', 537, 206, 33, whole ? '#ffd09b' : '#627f90', 700, 'center');

    const amount = whole ? grams(startingMass) : grams(openEndMass);
    const result = selected ? (whole ? '合计  ' : '天平读数  ') + amount : '切换核算范围';
    rect(ctx, 86, 306, 729, 76, 12, '#071d2a', '#5b8596');
    text(ctx, result, 450, 345, 34, whole ? '#ffcfa1' : '#bcf6f1', 700, 'center');
    text(ctx, whole ? '把离开称量范围的气体也算进去' : '留意这次计入了哪部分物质', 450, 409, 20, '#c3d9e1', 400, 'center');
  }

  function draw(ctx, { width, height, evidenceId, stage, elapsed, activityId, observedActivities }) {
    ctx.fillStyle = '#102738';
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / 900, height / 500);
    ctx.save();
    ctx.translate((width - 900 * scale) / 2, (height - 500 * scale) / 2);
    ctx.scale(scale, scale);
    drawBackground(ctx);
    text(ctx, '同一种产气反应', 38, 31, 23, '#effbff', 700);
    text(ctx, '模拟数据', 862, 31, 18, '#b9d5de', 600, 'right');
    if (evidenceId === 'boundary') {
      drawAccounting(ctx, activityId);
    } else {
      const phaseFor = model => stage === 0 ? '' : observedActivities?.[model.id] || (evidenceId === model.id ? activityId : '');
      drawExperiment(ctx, open, 37, evidenceId === 'open', phaseFor(open), elapsed);
      drawExperiment(ctx, closed, 459, evidenceId === 'closed', phaseFor(closed), elapsed);
    }
    const footer = stage === 0
      ? '先判断两种情况下的天平读数'
      : '虚线表示称量范围，气体跨界会改变天平计入的质量';
    text(ctx, footer, 450, 471, 20, '#aac6d2', 500, 'center');
    ctx.restore();
  }

  window.WeduReadingLesson = {
    lesson: '质量守恒定律',
    context: '初中九年级上册·化学',
    title: '有气泡，天平读数一定会变吗？',
    statement: '同一种会产生气体的反应，用开放和封闭两种称量范围来观察。读数与气体质量均为理想模型中的模拟值。',
    theme: 'chemistry',
    sceneTitle: '质量守恒模拟台',
    sceneTag: '模拟数据',
    quoteSource: '仿真实验记录',
    sources: [
      { label: '人教社九年级上册课程目录', url: 'https://www.pep.com.cn/products/jc/czjks/201510/t20151026_1250692.shtml' },
      { label: 'ACS 反应与质量守恒', url: 'https://www.acs.org/middleschoolchemistry/lessonplans/chapter6/lesson2.html' }
    ],
    prediction: {
      prompt: '两组都发生同一种产气反应，小安认为只要冒出气泡，秤上的质量就一定会少。你怎么想？',
      options: [
        { id: 'both-drop', text: '两组都会变轻，气泡一出现就少了质量。' },
        { id: 'open-drop', text: '开放组会变轻，封闭组的读数可以不变。' },
        { id: 'neither-drops', text: '两组读数都不变，因为质量守恒。' }
      ],
      placeholder: '我先猜……，我的理由是……'
    },
    evidence: {
      title: '观察模拟，记录数据',
      observationLabel: '观察到什么',
      prompt: '先读反应前后两次称量，再核算离开的气体。把能回答开头问题的记录选入证据。',
      items: [
        {
          id: 'open',
          title: '开放组称量',
          quote: '开放组 · 气体可以离开称量范围',
          observation: '每次读数采用同一称量范围。切换时间点，观察读数和气泡位置。',
          thinking: '反应后，天平还计入离开范围的气体吗？',
          sceneCaption: '左侧是开放组。切换反应前后以比较质量，虚线标出称量范围。',
          activity: {
            prompt: '按时间点查看开放组',
            choices: [
              { id: 'before', text: '反应前', readout: '天平读数 ' + grams(startingMass) },
              { id: 'after', text: '反应后', readout: '天平读数 ' + grams(openEndMass) + '，可见气体离开称量范围' }
            ],
            required: ['before', 'after']
          }
        },
        {
          id: 'closed',
          title: '封闭组称量',
          quote: '封闭组 · 生成的气体留在称量范围内',
          observation: '本组与开放组采用同样的反应物和起始称量读数，区别在于气体能否跨越称量范围。',
          thinking: '看到气泡时，天平的读数变了吗？',
          sceneCaption: '右侧是封闭组。切换反应前后，观察气泡是否离开虚线标出的范围。',
          activity: {
            prompt: '按时间点查看封闭组',
            choices: [
              { id: 'before', text: '反应前', readout: '天平读数 ' + grams(startingMass) },
              { id: 'after', text: '反应后', readout: '天平读数 ' + grams(startingMass) + '，气体留在称量范围内' }
            ],
            required: ['before', 'after']
          }
        },
        {
          id: 'boundary',
          title: '核算气体质量',
          quote: '开放组反应后 · 切换核算范围',
          observation: '模型把秤上质量和逸出气体质量分开记账，忽略其余物质的进出。',
          thinking: '把离开的气体也算上，反应前后的质量怎样对应？',
          sceneCaption: '两个数据块分别表示留在秤上的质量和离开称量范围的气体质量。',
          activity: {
            prompt: '比较两种核算范围',
            choices: [
              { id: 'tray', text: '只看秤上', readout: '反应后天平只计入 ' + grams(openEndMass) },
              { id: 'whole', text: '算上逸出气体', readout: grams(openEndMass) + ' ＋ ' + grams(escapedGas) + ' ＝ ' + grams(startingMass) }
            ],
            required: ['tray', 'whole']
          }
        }
      ],
      requiredGroups: [
        { ids: ['open'], hint: '先记录开放组反应前后两次读数。' },
        { ids: ['closed'], hint: '再记录封闭组反应前后两次读数，两组才能比较。' },
        { ids: ['boundary'], hint: '核算一次开放组的质量。气体离开后，哪部分没有被天平计入？' }
      ],
      solution: `开放组读数由 ${grams(startingMass)} 降为 ${grams(openEndMass)}，封闭组仍为 ${grams(startingMass)}。算上开放组逸出的 ${grams(escapedGas)} 气体，反应前后的数值相等。反应中参加反应的各物质的质量总和，等于生成的各物质的质量总和。`
    },
    writing: {
      prompt: '给小安写两三句话。比较两组数据，再说明开放组少称的质量去了哪里。',
      placeholder: '两组都有……。开放组的读数从……到……，封闭组……。我用……解释这个差别。',
      model: `两组都产生气体。开放组由 ${grams(startingMass)} 降到 ${grams(openEndMass)}，因为 ${grams(escapedGas)} 气体离开了称量范围。封闭组的气体仍在范围内，读数一直是 ${grams(startingMass)}。把逸出气体也算上，开放组反应前后的质量同样相等。`,
      criteria: [
        '分别写出开放组和封闭组的前后读数。',
        '指出开放组少称了逸出的气体，并用数据核算。',
        '解释为什么两组都冒泡，天平读数却可以不同。'
      ]
    },
    transfer: {
      passage: '在另一个模型中，一份金属与空气里的氧结合，生成留在称量台上的固体。反应前天平只称金属，读数为 20.0 g。反应后天平只称生成的固体，读数为 21.2 g。模型忽略其余物质的进出。',
      question: '这次读数增加了 1.2 g。哪种解释能说明新增的质量从哪里来？再选一条最能支撑它的证据。',
      options: [
        { id: 'created', text: '反应过程中凭空产生了 1.2 g 物质。', feedback: '请先找一找反应前天平的称量范围外有没有参加反应的物质。' },
        { id: 'oxygen', text: '一部分氧进入称量的固体，质量也被计入。', feedback: '这里是物质从称量范围外进入，所以方向与前面气体离开时相反。' },
        { id: 'no-change', text: '质量守恒，天平读数应该还等于 20.0 g。', feedback: '比较反应前后称到了哪些物质，再判断能否直接把两次读数当作反应总质量。' }
      ],
      correct: 'oxygen',
      evidence: [
        { id: 'numbers', text: '两个读数的差恰好是 1.2 g。', feedback: '这能算出增量。要说明增量来自哪里，还需知道哪种物质进入了称量范围。' },
        { id: 'platform', text: '反应前后都用同一台天平。', feedback: '仪器没换只说明称量工具相同，不能解释质量从哪里来。' },
        { id: 'outside-oxygen', text: '起初只称金属，后来称到含外来氧的固体。', feedback: '这条交代了氧原先在称量范围外，随后进入固体，直接支持对增重的解释。' }
      ],
      correctEvidence: 'outside-oxygen',
      closing: '解释读数变化时，先画出称量范围，再追踪物质有没有进入或离开，最后核对质量。'
    },
    animated: true,
    draw
  };
})();

(() => {
  'use strict';

  const ink = '#1d392f';
  const dark = '#112f29';
  const soft = '#faf2db';
  const textGreen = '#51675a';
  const warm = '#edbd65';
  const actionQuote = '蹲下身子翻看着土壤';
  const records = {
    model: '小林的三次试装全部通过，全班合格率达到100%。',
    note: '周四下午，装配实训课上，小林第三次试装时卡扣没有扣合。他俯身查看卡扣位置，调整后再试装。',
    trial: '小林前三次初测：前两次通过，第三次未通过。调整后，第三次对应的复测通过。',
    class: '现场未组织全班统一测试，实训台账没有全班成绩。'
  };

  function rect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  function text(ctx, words, x, y, size, color, weight = 400, align = 'left') {
    ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(words, x, y);
  }

  function oval(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function polygon(ctx, points, color) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function curve(ctx, color, width, coordinates) {
    ctx.beginPath();
    ctx.moveTo(...coordinates.slice(0, 2));
    ctx.bezierCurveTo(...coordinates.slice(2));
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function badge(ctx, x, y, width, words, background, foreground) {
    rect(ctx, x, y, width, 35, 17, background);
    text(ctx, words, x + width / 2, y + 17.5, 20, foreground, 700, 'center');
  }

  function reporter(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    oval(ctx, 0, 7, 66, 13, '#1f352c54');
    curve(ctx, '#283c31', 24, [14, -50, 19, -24, 5, -10, -18, 1]);
    curve(ctx, '#263831', 18, [-8, -29, -23, -18, -28, -7, -37, 1]);
    curve(ctx, '#2b5c57', 32, [8, -48, 20, -62, 9, -79, -12, -86]);
    curve(ctx, '#48716b', 12, [-8, -86, -19, -73, -23, -46, -31, -27]);
    curve(ctx, '#dbab7c', 10, [-30, -26, -37, -19, -46, -13, -56, -13]);
    oval(ctx, -20, -101, 13, 15, '#d2a476');
    oval(ctx, -19, -110, 13, 9, '#344336');
    curve(ctx, '#354536', 5, [-8, -103, -20, -108, -26, -108, -35, -105]);
    ctx.restore();
  }

  function terraces(ctx) {
    const sky = ctx.createLinearGradient(0, 45, 0, 382);
    sky.addColorStop(0, '#293f39');
    sky.addColorStop(0.52, '#657d6b');
    sky.addColorStop(1, '#e4c38e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 540);
    oval(ctx, 215, 145, 45, 44, '#ffdb9e77');
    oval(ctx, 215, 145, 33, 32, '#fae2aa');
    ctx.beginPath();
    ctx.moveTo(0, 259);
    ctx.bezierCurveTo(103, 117, 158, 292, 307, 202);
    ctx.bezierCurveTo(473, 81, 544, 166, 658, 204);
    ctx.bezierCurveTo(765, 228, 843, 113, 960, 171);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fillStyle = '#587867';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 290);
    ctx.bezierCurveTo(150, 208, 247, 337, 407, 239);
    ctx.bezierCurveTo(615, 121, 729, 330, 960, 215);
    ctx.lineTo(960, 540);
    ctx.lineTo(0, 540);
    ctx.fillStyle = '#355b4e';
    ctx.fill();
    for (let band = 0; band < 7; band++) {
      const y = 273 + band * 36;
      ctx.beginPath();
      ctx.moveTo(0, y + 36);
      ctx.bezierCurveTo(143, y + 8, 202, y + 60, 393, y - 10);
      ctx.bezierCurveTo(630, y - 79, 754, y + 18, 960, y - 39);
      ctx.lineTo(960, 540);
      ctx.lineTo(0, 540);
      ctx.closePath();
      ctx.fillStyle = ['#7c8d62', '#b4a16c', '#557660', '#9f9762', '#587652', '#77754b', '#3d5a49'][band];
      ctx.fill();
      curve(ctx, '#efe7af8b', 2.3, [0, y + 36, 143, y + 8, 202, y + 60, 393, y - 10]);
    }
    for (let index = 0; index < 260; index++) {
      const x = index * 41 % 950;
      const y = 335 + index * 53 % 205;
      oval(ctx, x, y, 1.1 + index % 4 * 0.6, 0.6, index % 3 ? '#223d2f50' : '#ffe7ac55');
    }
    for (let index = 0; index < 18; index++) {
      const x = 22 + index * 25;
      const y = 407 + Math.cos(index * 0.47) * 23;
      curve(ctx, '#293e32', 2, [x, y + 16, x + 2, y + 9, x - 3, y + 1, x - 6, y - 5]);
      curve(ctx, '#c4ae76aa', 1.6, [x, y + 14, x + 4, y + 7, x + 7, y + 1, x + 10, y - 3]);
    }
    reporter(ctx, 385, 400, 1.1);
    reporter(ctx, 471, 378, 0.56);

    const haze = ctx.createLinearGradient(0, 179, 0, 299);
    haze.addColorStop(0, '#e5ead700');
    haze.addColorStop(0.53, '#e5ead73b');
    haze.addColorStop(1, '#e5ead700');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 179, 960, 120);
  }

  function notebook(ctx, x, y, height) {
    rect(ctx, x + 9, y + 10, 396, height, 20, '#081e19a8');
    rect(ctx, x, y, 396, height, 20, soft);
    rect(ctx, x + 18, y + 19, 360, height - 38, 12, '#fffaea', '#d8caa4');
    for (let line = y + 135; line < y + height - 28; line += 48) {
      curve(ctx, '#c2b59049', 1, [x + 35, line, x + 100, line, x + 265, line, x + 356, line]);
    }
  }

  function drawField(ctx, stage, activityId) {
    terraces(ctx);
    const x = 528;
    const y = 123;
    notebook(ctx, x, y, 319);
    if (stage === 0) {
      text(ctx, '报道编辑台', x + 38, y + 71, 39, ink, 700);
      const steps = ['课文里的动作', '实训里的现场', '数字的出处'];
      steps.forEach((word, index) => {
        const line = y + 126 + index * 57;
        oval(ctx, x + 51, line, 14, 14, index === 1 ? '#e7b86d' : '#cbd7ba');
        text(ctx, String(index + 1), x + 51, line, 18, ink, 700, 'center');
        text(ctx, word, x + 82, line, 29, ink, 600);
      });
      badge(ctx, 34, 438, 164, '课文场景示意', '#213e35db', '#f1e4bb');
      return;
    }
    const concrete = activityId === 'detail';
    const general = activityId === 'praise';
    badge(ctx, x + 37, y + 36, 152, '课文动作', '#d5dfc0', ink);
    const lines = concrete ? ['蹲下身子', '翻看着土壤'] : general ? ['工作十分认真', '值得大家学习'] : ['留意人物动作', '说出你能看到的'];
    const lineColor = general ? '#815d41' : ink;
    for (let index = 0; index < lines.length; index++) {
      text(ctx, lines[index], x + 38, y + 114 + index * 70, 35, lineColor, 700);
    }
    text(ctx, concrete ? '课文短引' : general ? '课堂示例' : '从课文开头找细节', x + 38, y + 256, 24, textGreen, 600);
    if (concrete) {
      ctx.strokeStyle = '#f4d68a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(350, 371, 77, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function workshop(ctx) {
    const background = ctx.createLinearGradient(0, 80, 550, 540);
    background.addColorStop(0, '#295754');
    background.addColorStop(1, '#173734');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 960, 540);
    for (let index = 0; index < 7; index++) {
      rect(ctx, 28 + index * 140, 99, 113, 139, 12, index % 2 ? '#33635d' : '#3b6b5e');
      curve(ctx, '#90b59c3b', 2, [28 + index * 140, 133, 56 + index * 140, 133, 101 + index * 140, 133, 141 + index * 140, 133]);
    }
    polygon(ctx, [[41, 298], [521, 279], [578, 450], [15, 474]], '#b89462');
    polygon(ctx, [[15, 474], [578, 450], [575, 473], [18, 497]], '#5d4f39');
    polygon(ctx, [[122, 330], [421, 315], [456, 425], [93, 441]], '#809380');
    polygon(ctx, [[152, 349], [351, 341], [371, 400], [133, 412]], '#3b5450');
    polygon(ctx, [[173, 357], [340, 350], [356, 389], [158, 401]], '#d7a452');
    polygon(ctx, [[132, 322], [322, 316], [340, 350], [173, 357]], '#edc47b');
    curve(ctx, '#273e36', 6, [237, 343, 247, 331, 241, 310, 236, 297]);
    curve(ctx, '#4d7975', 25, [378, 218, 343, 251, 286, 259, 246, 316]);
    curve(ctx, '#dfaf79', 16, [247, 316, 233, 326, 224, 328, 222, 336]);
    curve(ctx, '#4d7975', 26, [439, 207, 447, 248, 427, 273, 412, 293]);
    curve(ctx, '#dfaf79', 15, [412, 293, 401, 304, 390, 311, 373, 314]);
    oval(ctx, 408, 190, 34, 36, '#d2a071');
    oval(ctx, 414, 177, 37, 22, '#303e35');
    polygon(ctx, [[353, 207], [370, 200], [423, 218], [437, 265], [386, 276]], '#4d7975');
  }

  function drawWorkshop(ctx, activityId) {
    workshop(ctx);
    const x = 528;
    const y = 123;
    const readNote = activityId === 'notes';
    const readModel = activityId === 'ai';
    notebook(ctx, x, y, 319);
    badge(ctx, x + 38, y + 36, 148, readNote ? '现场笔记' : readModel ? 'AI摘要' : '实训现场', '#dedcc1', ink);
    const lines = readNote ? ['卡扣未扣合', '查看位置', '调整后再试装'] : readModel ? ['三次全部通过', '全班合格率100%'] : ['对照AI摘要', '和原始现场笔记'];
    lines.forEach((line, index) => {
      text(ctx, line, x + 39, y + 104 + index * 59, 31, readModel ? '#805239' : ink, 700);
    });
    text(ctx, '原创模拟实训记录', x + 39, y + 274, 22, textGreen, 600);
    if (readNote) {
      ctx.beginPath();
      ctx.arc(238, 339, 46, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffe396';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function drawLedger(ctx, activityId) {
    const background = ctx.createLinearGradient(0, 0, 960, 540);
    background.addColorStop(0, '#2a5953');
    background.addColorStop(1, '#152d2a');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 960, 540);
    rect(ctx, 42, 108, 876, 348, 20, soft);
    text(ctx, '装配实训台账', 74, 156, 35, ink, 700);
    text(ctx, '原创模拟数据', 881, 155, 23, textGreen, 600, 'right');
    if (!activityId) {
      text(ctx, '查一查每个数字对应的记录', 480, 272, 36, ink, 600, 'center');
      return;
    }
    if (activityId === 'class') {
      rect(ctx, 65, 213, 830, 158, 14, '#e9dec2');
      text(ctx, '未汇总全班成绩', 480, 271, 43, ink, 700, 'center');
      text(ctx, '台账只记录小林本次的试装情况', 480, 333, 27, textGreen, 400, 'center');
      return;
    }
    const checks = [
      ['初测①', '通过', '#d4e4c8'],
      ['初测②', '通过', '#d4e4c8'],
      ['初测③', '未通过', '#f0d5ac'],
      ['③ 复测', '通过', '#d4e4c8']
    ];
    checks.forEach(([label, result, fill], index) => {
      const x = 65 + index * 208;
      rect(ctx, x, 208, 198, 133, 13, fill);
      text(ctx, label, x + 99, 242, 25, textGreen, 600, 'center');
      text(ctx, result, x + 99, 299, 34, ink, 700, 'center');
    });
    text(ctx, '初测与复测分别记，试装人：小林', 75, 400, 28, ink, 600);
  }

  function draw(ctx, { width, height, evidenceId, stage, activityId, observedActivities = {} }) {
    const scale = Math.min(width / 960, height / 540);
    ctx.fillStyle = dark;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate((width - 960 * scale) / 2, (height - 540 * scale) / 2);
    ctx.scale(scale, scale);
    const selection = activityId || observedActivities[evidenceId];
    if (evidenceId === 'record') drawWorkshop(ctx, selection);
    else if (evidenceId === 'numbers') drawLedger(ctx, selection);
    else drawField(ctx, stage, selection);
    rect(ctx, 0, 0, 960, 82, 0, '#112f29e8');
    text(ctx, '从稻田到实训台', 33, 42, 34, '#ffedc4', 700);
    text(ctx, stage === 0 ? '人物通讯' : '核对报道材料', 927, 42, 25, '#c8dfcf', 600, 'right');
    rect(ctx, 0, 82, 960, 3, 0, warm);
    ctx.restore();
  }

  window.WeduReadingLesson = {
    lesson: '喜看稻菽千重浪',
    context: '中职一年级·语文',
    title: 'AI能写报道，现场还要看什么？',
    statement: '读沈英甲怎样用可见的动作写袁隆平，再用现场笔记和原始台账改写一则校园实训报道。',
    theme: 'field',
    sceneTitle: '从稻田到实训台',
    sceneTag: '人物通讯',
    quoteSource: '课文文字与原创练习材料已标注',
    sources: [
      { label: '高教社中职语文基础模块上册目录', url: 'https://xuanshu.hep.com.cn/front/book/findBookDetails?bookId=6847134fe119ac972902f887' },
      { label: '人教社高中语文同篇选文与田间片段', url: 'https://www.pep.com.cn/rjdt/mtbd/202503/t20250317_1998922.shtml' }
    ],
    prediction: {
      prompt: '校园编辑让 AI 整理一则实训报道。它写道：“小林表现出色，装配实训全班一次通过。”这句话能直接发布吗？',
      options: [
        { id: 'publish', text: '能，写得清楚，听起来也合理。' },
        { id: 'style', text: '只要把“出色”换成一个更准确的词，就能发。' },
        { id: 'verify', text: '先找现场动作和原始记录，再决定怎样写。' }
      ],
      placeholder: '我先判断……，因为……'
    },
    evidence: {
      title: '核对细节，选证据',
      observationLabel: '核对什么',
      prompt: '先读课文里的动作，再核对原创模拟实训的笔记与数字。每张卡的两条记录都要看。',
      items: [
        {
          id: 'field',
          title: '课文动作',
          quote: '沈英甲《喜看稻菽千重浪》开头',
          sourceLabel: '统编中职语文基础模块上册第五单元，短引与转述',
          observation: '通讯开头写记者跟随袁隆平到试验田的场景。',
          thinking: '哪种写法让读者看得见人物在做什么？',
          sceneCaption: '课文场景示意图。画面是薄雾中的田野与蹲在田边查看的劳动者。',
          activity: {
            prompt: '对比课文短引和笼统评价',
            choices: [
              { id: 'detail', text: '具体动作', readout: `课文短引：“${actionQuote}”。写的是现场能看见的动作。` },
              { id: 'praise', text: '笼统评价', readout: '课堂示例：“工作十分认真，值得大家学习。”给了评价，读者还需要知道当事人做了什么。' }
            ],
            required: ['detail', 'praise']
          }
        },
        {
          id: 'record',
          title: '实训现场',
          quote: '原创课堂模拟：装配实训课',
          observation: '比较 AI 生成的句子和采访笔记。写报道时写下能看见的动作。',
          thinking: '小林发现了什么问题？怎样处理？',
          sceneCaption: '原创装配实训台示意图。选择现场笔记时，画面圈出卡扣位置。',
          activity: {
            prompt: '比较一份摘要和一条现场笔记',
            choices: [
              { id: 'ai', text: 'AI摘要', readout: records.model },
              { id: 'notes', text: '现场笔记', readout: records.note }
            ],
            required: ['ai', 'notes']
          }
        },
        {
          id: 'numbers',
          title: '数字出处',
          quote: '原创课堂模拟：同一场实训的台账',
          observation: '查看试装人的记录、测试次数和是否汇总了全班成绩。',
          thinking: '初测和复测分别是什么结果？这些数字能写到多大范围？',
          sceneCaption: '装配实训模拟台账。选择试装台账可查看个人初测与复测，选择整班统计可核对统计范围。',
          activity: {
            prompt: '分别核对个人试装和整班统计',
            choices: [
              { id: 'trial', text: '试装台账', readout: records.trial },
              { id: 'class', text: '整班统计', readout: records.class }
            ],
            required: ['trial', 'class']
          }
        }
      ],
      requiredGroups: [
        { ids: ['field'], hint: '从课文里选入一条能看见的动作。' },
        { ids: ['record'], hint: '对照摘要与现场笔记，核实小林做了什么。' },
        { ids: ['numbers'], hint: '查看数字出自哪一份记录，分清初测、复测和统计范围。' }
      ],
      solution: '课文用可见的动作写现场。写实训报道时，也用初测和复测的原始记录核对结果。台账能说明小林参加的这次实训，截至记录所示，整班成绩还未统计。'
    },
    writing: {
      prompt: '为校园新闻栏写60–100字的实训报道。写出小林的一个现场动作，交代初测和复测的结果。提交初稿后再看修订提示。',
      placeholder: '周四下午，在……。小林……。实训台账显示……。',
      model: '周四下午，在装配实训台前，小林试装时发现第三次卡扣没有扣合。他俯身查看卡扣位置，调整后再试装。实训台账显示，他的三次初测有两次通过，第三次调整后复测通过。',
      criteria: [
        '用现场笔记把小林的动作写具体，让读者看见他怎样检查和调整。',
        '标明结果来自实训台账，分开写初测和复测。',
        '把报道范围限定在有记录的人与事。'
      ]
    },
    transfer: {
      passage: '实训室准备报道餐盒分装练习。班级宣传稿写：“首轮称重，10份餐盒全部达标。”原始称重表显示：首轮8份合格，另2份补配后复称达标。活动照片只拍到了摆好的10份餐盒。',
      question: '哪一句适合写进报道？选出最能支持它的证据。',
      options: [
        { id: 'first-all', text: '分装练习首轮称重，10份全部达标。', feedback: '首轮与补配复称是两次记录，先找称重表里的首轮结果。' },
        { id: 'qualified', text: '首轮8份达标，另2份补配后复称达标。', feedback: '两次结果各有对应的记录。这样写交代了过程，也限定了统计范围。' },
        { id: 'final-eight', text: '分装练习结束时，只有8份达标。', feedback: '8份是首轮结果。再查看另外2份后来有没有达标。' }
      ],
      correct: 'qualified',
      evidence: [
        { id: 'spread', text: '班级宣传稿的首轮结果', feedback: '这正是待核对的说法。要确认称重结果，应查原始记录。' },
        { id: 'photo', text: '摆好10份餐盒的照片', feedback: '照片可以看到餐盒数量，称重结果和先后顺序要查表。' },
        { id: 'log', text: '分别记录首轮与复称的原始称重表', feedback: '这张表直接记录了两次称重的结果。' }
      ],
      correctEvidence: 'log',
      closing: '写现场报道，先记读者能想象的动作，再注明数字来自哪张记录，最后核对用词有没有超出记录。'
    },
    draw
  };
})();

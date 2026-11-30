(function () {
  'use strict';

  const violet = '#332553';
  const light = '#fff8eb';
  const lilac = '#e0d2fc';
  const mint = '#ade7d1';
  const muted = '#c7b9de';

  const routes = [
    {
      id: 'direct', text: '直接发布', minutes: 4, note: '发现两处日期错误', color: '#ffb6a1',
      readout: '处理12张展签共4分钟。事后检查发现其中2处日期与活动总表不符。'
    },
    {
      id: 'checked', text: '核对后发布', minutes: 10, note: '改正这两处错误', color: mint,
      readout: '使用同一批AI初稿，逐张对照活动总表，共10分钟。发布前已改正这2处日期错误。'
    }
  ];

  function panel(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function text(ctx, value, x, y, size, color, weight = 600, align = 'left') {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px "Microsoft YaHei", sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function path(ctx, points, color, width = 2) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function background(ctx) {
    const wash = ctx.createLinearGradient(0, 0, 900, 500);
    wash.addColorStop(0, '#302449');
    wash.addColorStop(.64, '#201a33');
    wash.addColorStop(1, '#172b35');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 900, 500);
    for (let x = 23; x < 900; x += 24) {
      for (let y = 16; y < 500; y += 24) {
        ctx.fillStyle = (x + y) % 4 === 3 ? '#ffffff22' : '#ffffff10';
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }
  }

  function sceneHeader(ctx, heading, badge) {
    text(ctx, heading, 42, 42, 25, light, 700);
    panel(ctx, 695, 24, 162, 37, 18.5, '#ffffff14', '#ffffff3f');
    text(ctx, badge, 776, 43, 16, lilac, 600, 'center');
  }

  function deskScene(ctx) {
    sceneHeader(ctx, '科技节校刊编辑台', '原创课堂情境');

    panel(ctx, 56, 97, 482, 294, 17, '#141320', '#ba9fe6');
    panel(ctx, 73, 114, 448, 260, 12, '#eeebfb');
    panel(ctx, 73, 114, 448, 47, [12, 12, 0, 0], '#3e2f65');
    text(ctx, '展签草稿', 97, 139, 22, '#fff2ff', 700);
    text(ctx, 'AI 辅助生成', 498, 139, 16, '#f1e4ff', 600, 'right');

    const cards = [
      { title: '太阳能车', x: 93, icon: 'wheel' },
      { title: '桥梁模型', x: 234, icon: 'bridge' },
      { title: '星空导览', x: 375, icon: 'stars' }
    ];
    for (const card of cards) {
      panel(ctx, card.x, 180, 126, 148, 8, '#fffcf7');
      panel(ctx, card.x + 11, 191, 104, 68, 5, '#dcd2ee');
      const center = card.x + 63;
      if (card.icon === 'wheel') {
        path(ctx, [[center - 34, 226], [center - 24, 217], [center - 4, 217], [center + 6, 207], [center + 21, 207], [center + 34, 225]], violet, 4);
        for (const axle of [center - 19, center + 19]) {
          ctx.beginPath();
          ctx.arc(axle, 229, 7, 0, 2 * Math.PI);
          ctx.fillStyle = violet;
          ctx.fill();
        }
      }
      if (card.icon === 'bridge') {
        path(ctx, [[center - 40, 237], [center + 40, 237]], violet, 4);
        path(ctx, [[center - 37, 235], [center - 20, 215], [center - 2, 235], [center + 17, 215], [center + 36, 235]], violet, 3);
      }
      if (card.icon === 'stars') {
        for (const [dx, dy] of [[-23, 7], [0, -9], [24, 6]]) {
          path(ctx, [[center + dx, 222 + dy - 7], [center + dx, 222 + dy + 7]], violet, 3);
          path(ctx, [[center + dx - 7, 222 + dy], [center + dx + 7, 222 + dy]], violet, 3);
        }
      }
      text(ctx, card.title, center, 277, 17, violet, 700, 'center');
      panel(ctx, card.x + 20, 298, 86, 5, 2, '#d4c6e5');
      panel(ctx, card.x + 27, 308, 72, 5, 2, '#e3d9ec');
    }
    text(ctx, '同一批展签待发', 297, 348, 16, '#625377', 700, 'center');
    panel(ctx, 270, 391, 53, 31, 5, '#756587');
    panel(ctx, 226, 419, 141, 13, 6.5, '#9d8ab6');

    ctx.save();
    ctx.translate(677, 270);
    ctx.rotate(.08);
    panel(ctx, -95, -116, 220, 244, 6, '#9d8ab6');
    panel(ctx, -108, -129, 220, 244, 6, light);
    text(ctx, '活动总表', -81, -94, 26, violet, 700);
    panel(ctx, -81, -67, 162, 25, 4, '#564674');
    text(ctx, '展品', -70, -54, 14, '#fff8ef', 600);
    text(ctx, '活动日期', 22, -54, 14, '#fff8ef', 600);
    for (const [index, width] of [58, 53, 62, 41].entries()) {
      const top = -26 + index * 25;
      panel(ctx, -81, top, width, 5, 2, '#beaed2');
      panel(ctx, 20, top, 52, 5, 2, '#beaed2');
      path(ctx, [[-81, top + 15], [79, top + 15]], '#eadfdb', 1);
    }
    ctx.restore();

    text(ctx, '一边是生成的作品，一边是可以核对的原始材料。', 450, 465, 21, muted, 600, 'center');
  }

  function readingScene(ctx, concept) {
    sceneHeader(ctx, '读《“探界者”钟扬》', '人物通讯取证');
    panel(ctx, 45, 87, 372, 349, 14, light);
    text(ctx, '“科学队长”部分', 74, 127, 18, '#736083');
    text(ctx, concept ? '典型事例' : '采访证词', 74, 197, 48, violet, 700);
    path(ctx, [[75, 234], [381, 234]], '#d9cce9', 2);
    panel(ctx, 74, 261, 308, 55, 9, '#ede2fa');
    text(ctx, concept ? '参与撰写科普展板' : '学生回忆推敲译文', 228, 289, 21, violet, 700, 'center');
    text(ctx, concept ? '回读通讯，找人物行动。' : '回读通讯，辨认谁在讲述。', 74, 365, 19, '#685776');

    const ideas = concept
      ? [['写了什么', '为自然博物馆撰写图文展板'], ['怎样理解', '用具体作品表现他的科普实践']]
      : [['谁在说', '学生赵佳媛回忆老师译书'], ['说了什么', '推敲译法，也接受不同意见']];
    for (const [i, [tag, explanation]] of ideas.entries()) {
      const y = 101 + i * 169;
      panel(ctx, 451, y, 405, 142, 12, i ? '#25493f' : '#413361', i ? '#6ca991' : '#8c71b5');
      text(ctx, tag, 479, y + 39, 22, i ? mint : lilac, 700);
      text(ctx, explanation, 479, y + 90, 21, light, 600);
    }
    text(ctx, '阅读任务：说清事例的来源和它能支持的判断。', 450, 467, 20, muted, 600, 'center');
  }

  function trialScene(ctx, active) {
    sceneHeader(ctx, '同一批展签的两份试发记录', '原创模拟数据');
    const y = 106;
    panel(ctx, 47, y, 806, 48, 8, '#ffffff14');
    text(ctx, '共同条件：12张科技节展签、同一批AI初稿、同一份活动总表', 450, y + 24, 20, light, 600, 'center');
    for (const [i, route] of routes.entries()) {
      const x = 47 + i * 411;
      const selected = active === route.id;
      panel(ctx, x, 173, 395, 250, 12, selected ? '#392e50' : '#29243c', selected ? route.color : '#6c5d83');
      text(ctx, route.text, x + 24, 210, 27, light, 700);
      panel(ctx, x + 24, 290, 341, 13, 6.5, '#655775');
      if (selected) {
        panel(ctx, x + 24, 290, 341 * route.minutes / 12, 13, 6.5, route.color);
        text(ctx, route.minutes + ' 分钟', x + 25, 258, 31, route.color, 700);
      } else {
        text(ctx, '切换查看', x + 25, 258, 23, muted);
      }
      for (const tick of [0, 6, 12]) text(ctx, String(tick), x + 24 + tick * 341 / 12, 321, 15, muted, 500, 'center');
      text(ctx, selected ? route.note : '选择发布方式查看这条记录', x + 25, 371, 21, selected ? route.color : muted, 600);
    }
    text(ctx, '记录这批展签的用时和已发现的问题，再判断能说到哪一步。', 450, 465, 20, muted, 600, 'center');
  }

  function draw(ctx, { width, height, evidenceId, stage, activityId, observedActivities }) {
    ctx.fillStyle = '#21182e';
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / 900, height / 500);
    ctx.save();
    ctx.translate((width - 900 * scale) / 2, (height - 500 * scale) / 2);
    ctx.scale(scale, scale);
    background(ctx);
    if (!stage) deskScene(ctx);
    else if (evidenceId === 'trial') trialScene(ctx, observedActivities?.trial || activityId);
    else readingScene(ctx, evidenceId === 'concept');
    ctx.restore();
  }

  window.WeduReadingLesson = {
    lesson: '“探界者”钟扬',
    context: '高一语文 · 统编必修上册',
    title: 'AI能加快工作，人的判断还重要吗？',
    statement: '科技节临近，校刊要发布一批用AI生成初稿的展签。从叶雨婷的人物通讯找事例和来源，再根据试发记录给校刊写一则短评。展签场景及数据均为原创模拟。',
    theme: 'craft',
    sceneTitle: '科技节校刊编辑台',
    sceneTag: '原创课堂情境',
    quoteSource: '人物通讯与原创课堂情境，出处见各卡',
    sources: [
      { label: '人教社高中语文必修上册目录', url: 'https://www.pep.com.cn/xw/zt/hd/zjywjytbskjc/201909/t20190906_1945033.html' },
      { label: '叶雨婷原刊《中国青年报》', url: 'https://zqb.cyol.com/html/2018-03/26/nw.D110000zgqnb_20180326_1-04.htm' }
    ],
    prediction: {
      prompt: '科技节马上开幕。AI已生成展签初稿，一位同学主张直接发出，省下校对时间。你目前怎样看？先写下理由，再回到课文和记录。',
      options: [
        { id: 'fast', text: '能省时间，就可以直接用 AI 初稿。' },
        { id: 'manual', text: '要把活儿做好，就得从头手写。' },
        { id: 'quality', text: '先看发布成品的质量，再判断能省下哪一步。' }
      ],
      placeholder: '我现在倾向……，因为……'
    },
    evidence: {
      title: '分清人物事例和试发事实',
      observationLabel: '这条证据',
      prompt: '先看通讯如何选事例、引证词，再对照校刊的两种发布方式。说清人物事例和试发记录各能说明什么。',
      items: [
        {
          id: 'concept', title: '写展板', quote: '钟扬参与撰写上海自然博物馆的图文展板。',
          sourceLabel: '《“探界者”钟扬》原刊 · 事例转述',
          observation: '作者先呈现一块展板的文字，再交代参与写作的人和写作场合，用具体作品表现钟扬的科普实践。',
          thinking: '如果报道只写“他热爱科普”，会少掉哪一项可辨认的事实？',
          sceneCaption: '人物通讯事例卡显示钟扬参与撰写自然博物馆图文展板。'
        },
        {
          id: 'quality', title: '采访证词', quote: '赵佳媛回忆，钟扬会同大家讨论译法，也愿意接受不同意见。',
          sourceLabel: '《“探界者”钟扬》原刊 · 采访内容转述',
          observation: '这是学生赵佳媛对钟扬翻译《大流感》时的回忆。记者交代了讲述人和具体行为，让读者知道判断来自哪里。',
          thinking: '这条采访能支持怎样的人物判断？为什么不能用它推断每一块展板的制作过程？',
          sceneCaption: '采访证词卡分别标出讲述人赵佳媛和涉及的译文讨论。'
        },
        {
          id: 'trial', title: '校刊试发', quote: '同一批初稿，比较两种发布方式',
          sourceLabel: '原创课堂情境 · 模拟记录',
          observation: '原创模拟。校刊组用同一批12张科技节展签比较用时和日期准确性，核对依据是活动总表。',
          thinking: '赶时间的理由在哪一项数据上成立？用这一次记录推到所有 AI 任务，还缺什么？',
          sceneCaption: '两张试发比较卡共用0至12分钟刻度，数据为教学模拟。用按钮查看不同发布方式。',
          activity: {
            prompt: '分别读完两种方式的用时和结果。',
            choices: routes.map(({ id, text, readout }) => ({ id, text, readout })),
            required: ['direct', 'checked']
          }
        }
      ],
      requiredGroups: [
        { ids: ['concept'], hint: '先选入「写展板」，找出能表现钟扬科普工作的具体事例。' },
        { ids: ['quality'], hint: '再选入「采访证词」，分清谁的回忆能支持哪项判断。' },
        { ids: ['trial'], hint: '读完并选入「校刊试发」，比较用时和日期准确性。' }
      ],
      solution: '人物通讯用展板事例表现科普实践，用具名回忆呈现推敲译文的细节。短评可以学习这种用事实支撑判断的方式。模拟记录只支持讨论本次展签发布的时间与日期取舍。'
    },
    writing: {
      prompt: '给校刊写一则80–130字短评。回应“赶时间就直接发”，联系一条通讯事例或证词，用试发记录解释这批展签的发布取舍。',
      placeholder: '赶时间的理由是……。通讯中的一条事例提醒我……。试发记录显示……。就这批展签而言，我主张……',
      model: '直接发只用4分钟，赶时间有道理。赵佳媛回忆钟扬推敲译法、接受不同意见，提醒我成稿还要经得起核对。试发的12张展签有两处日期错误，对照活动总表后才改正。就这次发布，我建议保留AI初稿，核清日期再发。',
      criteria: [
        '先说出赶时间的合理处，再用两种发布方式的记录说明取舍。',
        '写出通讯中的具体事例或具名证词，说明它怎样启发你核对这批展签。',
        '用“这一批”“这次试发”等语句划定结论范围，给读者一个可执行的发布建议。'
      ]
    },
    transfer: {
      passage: '图书馆要发布新书推荐卡。AI用6分钟生成了20张介绍卡。馆员逐一对照图书版权页，发现3张卡写错了作者，修改后才发布。试用记录没有统计其他信息的差错。小文认为：“6分钟就能生成全部卡片，以后直接发布就行。”',
      question: '哪个建议最能回应小文？再选一条能直接支持这项建议的证据。',
      options: [
        { id: 'publish', text: '6分钟生成了20张，今后可以直接发布。', feedback: '用时和数量能说明生成初稿的速度，发布前仍要考虑作者信息的准确性。' },
        { id: 'check', text: '保留生成初稿的速度，发布前核对作者。', feedback: '这项建议保留了工具的作用，也落实了这次试用暴露出的质量要求。' },
        { id: 'ban', text: '有3张写错作者，今后所有推荐卡都必须手写。', feedback: '证据指出一个可核对的差错，无法推出所有推荐卡都得采用哪种制作方式。' }
      ],
      correct: 'check',
      evidence: [
        { id: 'time', text: '6分钟生成了20张推荐卡。', feedback: '这能说明初稿生成速度。请再找一条涉及作者信息可靠性的记录。' },
        { id: 'pages', text: '逐一核对版权页时发现3张卡写错了作者。', feedback: '版权页能核对作者，3张卡的差错说明发布前需要这一步。' },
        { id: 'unmeasured', text: '试用记录没有统计其他信息的差错。', feedback: '这提示你限制结论范围，但它没有直接交代作者为什么要核对。' }
      ],
      correctEvidence: 'pages',
      closing: '写新闻短评时，先认真回应对方的合理顾虑，再以具体事实说明取舍，并把判断限定在证据支撑的范围内。'
    },
    draw
  };
})();

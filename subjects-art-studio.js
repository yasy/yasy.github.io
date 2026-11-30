(() => {
  'use strict';

  const cases = window.WeduSubjectCases ||= {};
  const font = '"Microsoft YaHei", sans-serif';
  const colors = {
    canvas: '#183737',
    border: '#527574',
    highlight: '#ffd88e',
    paper: '#ffefd2',
    caption: '#d9e8de'
  };
  const fir = { x: .69, y: .805, size: 1, palette: ['#245254', '#397270', '#699289'] };
  const birch = { x: .28, y: .805, size: 1, palette: ['#aa6136', '#d98e49', '#ffd085'] };
  const variants = {
    overlap: [
      { id: 'apart', label: '两树并排', birch, fir },
      { id: 'layered', label: '局部遮挡', birch: { ...birch, x: .57 }, fir }
    ],
    size: [
      { id: 'equal-size', label: '画成等大', birch, fir },
      { id: 'smaller', label: '缩小青松', birch, fir: { ...fir, size: .58 } }
    ],
    position: [
      { id: 'equal-height', label: '树脚等高', birch, fir },
      { id: 'uphill', label: '抬高青松', birch, fir: { ...fir, y: .646 } }
    ]
  };
  const captions = {
    overlap: '只横移金树',
    size: '只改青松大小',
    position: '只改青松位置'
  };

  function rounded(ctx, x, y, w, h, radius, fill, outline) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (outline) {
      ctx.strokeStyle = outline;
      ctx.stroke();
    }
  }

  function label(ctx, copy, x, y, size, color, align = 'left', weight = 600) {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(copy, x, y);
  }

  function polygon(ctx, points, fill) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function line(ctx, points, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function seedNoise(n) {
    const value = Math.sin(n * 73.383 + 41.37) * 43573.821;
    return value - Math.floor(value);
  }

  function hills(ctx, coordinates, color, base = 1) {
    ctx.beginPath();
    ctx.moveTo(...coordinates[0]);
    for (let i = 1; i < coordinates.length; i++) {
      const [previousX, previousY] = coordinates[i - 1];
      const [x, y] = coordinates[i];
      ctx.bezierCurveTo((previousX + x) / 2, previousY, (previousX + x) / 2, y, x, y);
    }
    ctx.lineTo(1, base);
    ctx.lineTo(0, base);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function tree(ctx, { x, y, size, palette }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.beginPath();
    ctx.ellipse(0, .002, .076, .023, -.12, 0, Math.PI * 2);
    ctx.fillStyle = '#183f3c33';
    ctx.fill();
    const branches = [
      [[-.102, -.126], [-.045, -.227], [0, -.275], [.053, -.221], [.102, -.11], [.057, -.097], [0, -.117], [-.06, -.097]],
      [[-.075, -.184], [-.032, -.272], [0, -.318], [.04, -.266], [.071, -.179], [.033, -.161], [0, -.175], [-.04, -.161]],
      [[-.044, -.23], [-.013, -.312], [0, -.351], [.017, -.314], [.044, -.23], [0, -.217]]
    ];
    polygon(ctx, [[-.011, 0], [.014, 0], [.012, -.205], [-.004, -.205]], '#684c38');
    for (const [level, points] of branches.entries()) {
      polygon(ctx, points, palette[level]);
      for (let i = 0; i < 17; i++) {
        const tip = points[2][1];
        const tail = points[0][1];
        const height = tip + (tail - tip) * (.38 + .6 * seedNoise(level * 45 + i));
        const shift = (seedNoise(level * 63 + i + 116) - .5) * Math.abs(points[0][0]) * (height - tip) / (tail - tip);
        line(ctx, [[shift, height], [shift + .012, height -.014]], '#fff1d531', .0038);
      }
    }
    line(ctx, [[-.004, -.028], [.002, -.093]], '#e7bd8559', .004);
    ctx.restore();
  }

  function landscape(ctx, x, y, w, h, option, showGuide, drawObject = tree, pathColor = '#edc986') {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, .57);
    sky.addColorStop(0, '#f0b27c');
    sky.addColorStop(.54, '#f6cf9a');
    sky.addColorStop(1, '#fae7bb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1, .64);
    const sunX = .754;
    const sunY = .226;
    const aspect = w / h;
    ctx.beginPath();
    ctx.ellipse(sunX, sunY, .07 / Math.max(aspect, 1), .07, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5cc';
    ctx.fill();
    line(ctx, [[.12, .269], [.27, .269], [.29, .254], [.41, .254]], '#fff9d55f', .0055);
    line(ctx, [[.69, .321], [.87, .321]], '#fff9d59f', .004);
    hills(ctx, [[0, .43], [.13, .34], [.27, .41], [.43, .265], [.56, .368], [.67, .321], [.83, .44], [1, .34]], '#acaa93');
    hills(ctx, [[0, .464], [.18, .395], [.29, .475], [.46, .373], [.58, .438], [.79, .392], [1, .479]], '#819e8d');
    hills(ctx, [[0, .52], [.20, .468], [.37, .516], [.55, .458], [.75, .52], [1, .477]], '#689488');
    const meadow = ctx.createLinearGradient(0, .552, 0, 1);
    meadow.addColorStop(0, '#91ad86');
    meadow.addColorStop(.57, '#bcca81');
    meadow.addColorStop(1, '#d0c47d');
    ctx.fillStyle = meadow;
    ctx.fillRect(0, .552, 1, .448);
    ctx.beginPath();
    ctx.moveTo(.46, .552);
    ctx.bezierCurveTo(.42, .654, .68, .737, .53, .829);
    ctx.bezierCurveTo(.48, .903, .32, .944, .36, 1);
    ctx.lineTo(.57, 1);
    ctx.bezierCurveTo(.48, .948, .614, .875, .613, .832);
    ctx.bezierCurveTo(.68, .742, .45, .655, .477, .552);
    ctx.closePath();
    ctx.fillStyle = pathColor;
    ctx.fill();
    line(ctx, [[0, .552], [1, .552]], '#5b806d9a', .005);
    for (let i = 0; i < 135; i++) {
      const grassX = seedNoise(i * 3 + 61);
      const grassY = .56 + seedNoise(i * 3 + 62) * .44;
      const lift = (grassY - .51) * .087;
      if (grassX > .42 && grassX < .61) continue;
      line(ctx, [[grassX, grassY], [grassX -.010, grassY - lift * .55], [grassX, grassY], [grassX + .012, grassY - lift]], i % 5 ? '#55684040' : '#fff1b371', .003);
    }
    if (showGuide) {
      ctx.setLineDash([.017, .013]);
      line(ctx, [[.06, .552], [.95, .552]], '#fff9d8f5', .006);
      ctx.setLineDash([]);
    }
    drawObject(ctx, option.fir);
    drawObject(ctx, option.birch);
    ctx.restore();
  }

  function geometry(width, height) {
    const narrow = width < 525;
    const padding = narrow ? 10 : 21;
    const gap = narrow ? 9 : 20;
    const portraitCanvas = width / height < 1.36;
    const top = narrow ? 33 : 55;
    const panelHeight = Math.max(38, height - top - (narrow ? 10 : 20));
    const panelWidth = (width - gap - 2 * padding) / 2;
    return { narrow, padding, gap, top, panelHeight, panelWidth, portraitCanvas };
  }

  function draw(ctx, { width, height, evidenceId, stage, activityId }) {
    const backdrop = ctx.createLinearGradient(0, 0, width, height);
    backdrop.addColorStop(0, colors.canvas);
    backdrop.addColorStop(1, '#284c48');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    const frame = geometry(width, height);
    const compare = variants[evidenceId];
    const { narrow, padding, gap, top, panelHeight, panelWidth } = frame;
    label(ctx, '山野构图画室', padding, narrow ? 17 : 29, narrow ? 15 : 25, colors.paper, 'left', 700);
    label(ctx, captions[evidenceId] || '同一片山野', width - padding, narrow ? 17 : 29, narrow ? 11 : 17, colors.caption, 'right');
    if (!compare || stage === 0) {
      rounded(ctx, padding - 1, top - 1, width - (padding - 1) * 2, panelHeight + 2, 7, colors.border);
      landscape(ctx, padding + 2, top + 2, width - (padding + 2) * 2, panelHeight - 4, { birch, fir }, false);
      return;
    }
    compare.forEach((option, index) => {
      const panelX = padding + index * (panelWidth + gap);
      const active = option.id === activityId;
      const inner = narrow ? 4 : 7;
      const footer = narrow ? 26 : 38;
      rounded(ctx, panelX, top, panelWidth, panelHeight, 10, active ? '#3f5946' : '#244544', active ? colors.highlight : colors.border);
      landscape(ctx, panelX + inner, top + inner, panelWidth - inner * 2, panelHeight - inner - footer, option, evidenceId === 'position');
      label(ctx, `${index === 0 ? 'A' : 'B'}  ${option.label}`, panelX + inner + 4, top + panelHeight - footer * .49, narrow ? 12 : 19, active ? colors.highlight : colors.caption, 'left', active ? 700 : 600);
      if (active && !frame.portraitCanvas) {
        ctx.beginPath();
        ctx.arc(panelX + panelWidth - inner - 8, top + panelHeight - footer * .49, narrow ? 2.8 : 4.8, 0, Math.PI * 2);
        ctx.fillStyle = colors.highlight;
        ctx.fill();
      }
    });
  }

  function interact(canvas, { selectObservation, getState }) {
    canvas.addEventListener('click', event => {
      const { stage, evidenceId } = getState();
      const compare = variants[evidenceId];
      if (stage !== 1 || !compare) return;
      const rect = canvas.getBoundingClientRect();
      const frame = geometry(rect.width, rect.height);
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (y < frame.top || y > frame.top + frame.panelHeight) return;
      const index = compare.findIndex((_, i) => {
        const start = frame.padding + i * (frame.panelWidth + frame.gap);
        return x >= start && x <= start + frame.panelWidth;
      });
      if (index >= 0) selectObservation(compare[index].id);
    });
  }

  function tower(ctx, { x, y, size, palette, name }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    polygon(ctx, [[-.077, 0], [.077, 0], [.058, -.07], [-.059, -.07]], palette[0]);
    polygon(ctx, [[-.05, -.066], [.049, -.066], [.036, -.268], [-.036, -.268]], palette[1]);
    for (const [level, halfWidth] of [[-.103, .08], [-.168, .073], [-.232, .066]]) {
      polygon(ctx, [[-halfWidth, level], [-.028, level - .044], [.024, level - .044], [halfWidth, level]], palette[0]);
      line(ctx, [[-halfWidth, level], [halfWidth, level]], '#fcddb7', .007);
    }
    polygon(ctx, [[-.057, -.266], [0, -.329], [.057, -.266]], palette[0]);
    ctx.restore();
    label(ctx, name, x, y + .059, .083, '#21413d', 'center', 700);
  }

  function drawTransfer(ctx, { width, height }) {
    const left = { x: .27, y: .80, size: 1, palette: ['#9b5137', '#d18c64'], name: '甲' };
    const right = { x: .73, y: .80, size: 1, palette: ['#234d50', '#588282'], name: '乙' };
    const plans = [
      ['A 方案', left, { ...right, y: .66, size: .64 }],
      ['B 方案', left, { ...right, y: .66, size: 1.18 }],
      ['C 方案', { ...left, x: right.x }, { ...right, x: left.x }]
    ];
    const narrow = width < 525;
    const padding = narrow ? 8 : 18;
    const gap = narrow ? 5 : 12;
    const panelWidth = (width - 2 * (padding + gap)) / 3;
    const header = narrow ? 28 : 43;
    ctx.fillStyle = colors.canvas;
    ctx.fillRect(0, 0, width, height);
    plans.forEach(([name, birch, fir], index) => {
      const x = padding + index * (panelWidth + gap);
      label(ctx, name, x + 2, header / 2, narrow ? 12 : 18, colors.paper, 'left', 700);
      landscape(ctx, x, header, panelWidth, height - header - padding, { birch, fir }, true, tower, '#8bc3c4');
    });
  }

  cases['art-depth'] = {
    lesson: '构图里的空间线索',
    level: 'middle',
    subject: '美术',
    context: '初中 · 美术',
    title: '同一组景物，怎样让画面有远近？',
    description: '点画面对比遮挡、大小和位置，给同一片山野重新安排远近。',
    sceneTitle: '山野构图画室',
    sceneTag: '原创绘画练习',
    statement: '给校园写生展画一张山野图。用同样的金树、青松和底图，让观众觉得青松更远。',
    quoteSource: '原创构图练习',
    sources: [
      { label: '教育部 · 义务教育艺术课程标准', url: 'https://hudong.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html' },
      { label: '盖蒂博物馆 · 风景画的空间表现', url: 'https://www.getty.edu/education/teachers/classroom_resources/curricula/landscapes/background2.html' }
    ],
    draw,
    interact,
    prediction: {
      prompt: '不能换景物或颜色，只能调整树在图上的大小和摆放。你想先动哪里，让青松显得更远？',
      options: [
        { id: 'relative-size', text: '让青松看起来比金树小。' },
        { id: 'higher', text: '让青松的树脚向地平线靠。' },
        { id: 'cover', text: '让金树遮住青松的一小部分。' },
        { id: 'unsure', text: '我想先比较画面，再选一种做法。' }
      ],
      placeholder: '我猜把……调成……会让青松显得更远。'
    },
    evidence: {
      title: '点画面，一次只换一个条件',
      observationLabel: '观察方法',
      prompt: '逐卡看 A、B。可直接点画面，也可用下方按钮。想一想，哪一处可见的差异让你觉得青松在后面？',
      items: [
        {
          id: 'overlap',
          title: '谁挡住了谁',
          quote: '金树从左向右横移，两树的大小和树脚高度保持相同。',
          observation: '比一比两张图里青松左侧的轮廓，有没有被另一棵树截断。',
          thinking: '如果把青松的轮廓画在金树前面，谁会看起来在前面？',
          sceneCaption: '左图两树并排，右图金树遮住青松左侧的一部分。可点击任一幅图来记录，也可以用下方同名按钮。',
          activity: {
            prompt: '各选一次，记下哪棵树的轮廓断开。',
            choices: [
              { id: 'apart', text: 'A 两树并排', readout: '两树轮廓都完整。只看遮挡，不能判断哪棵在前。' },
              { id: 'layered', text: 'B 局部遮挡', readout: '金树轮廓连贯，青松左侧被金树挡住。画里金树在青松前面。' }
            ],
            required: ['apart', 'layered']
          }
        },
        {
          id: 'size',
          title: '树在图上多大',
          quote: '两树互不遮挡，树脚位置保持不动，只改青松画得有多大。',
          observation: '看两张图的树顶和树冠轮廓。设想这两棵树在真实场景里本来差不多大。',
          thinking: '如果你知道青松是一棵小树苗，还能只凭纸上的大小判断远近吗？',
          sceneCaption: '左图两棵树画成等大，右图青松缩小，两个树脚原位不动。',
          activity: {
            prompt: '对照两张图中青松的高度与宽度。',
            choices: [
              { id: 'equal-size', text: 'A 画成等大', readout: '两棵树画得一样大。图上大小没有提供远近差异。' },
              { id: 'smaller', text: 'B 缩小青松', readout: '青松在图上变小。若两树实际大小相近，青松容易被看成更远。' }
            ],
            required: ['equal-size', 'smaller']
          }
        },
        {
          id: 'position',
          title: '树脚离地平线多远',
          quote: '设定草地平坦。两树的大小和横向位置保持不变，只把青松向上移。',
          observation: '白色虚线标出这块平地的地平线。找树干落到地面的地方，别用树顶来比。',
          thinking: '如果一棵树长在山坡高处，还能直接用这条线索判断远近吗？',
          sceneCaption: '同一块平地，白色虚线表示地平线。左图两棵树的树脚等高，右图青松树脚更靠近虚线。',
          activity: {
            prompt: '找两树脚，比较它们与虚线的距离。',
            choices: [
              { id: 'equal-height', text: 'A 树脚等高', readout: '两树脚离地平线一样远，这一线索不能区分前后。' },
              { id: 'uphill', text: 'B 抬高青松', readout: '青松的树脚更贴近地平线。平地和固定视角下，容易被看成更远。' }
            ],
            required: ['equal-height', 'uphill']
          }
        }
      ],
      requiredGroups: [
        { ids: ['overlap'], hint: '先对比两树的轮廓有无遮挡，再选入这组记录。' },
        { ids: ['size'], hint: '保持树脚不动，比较青松画大、画小的效果。' },
        { ids: ['position'], hint: '保持大小不变，比较青松树脚与地平线的距离。' }
      ],
      solution: '让金树遮住青松，可以明确哪棵在前。画小青松也能帮助表现远处，但要考虑真实大小。平地上把青松树脚往地平线靠，还能增加远处的感觉。'
    },
    writing: {
      prompt: '给写生展选一种画法。说清楚你动了什么、图上看到什么、怎样表现青松更远，再写出判断成立的条件。',
      placeholder: '我会把……。在 A、B 的对照里，我看到……，因此……。这个判断需要……。',
      model: '我会先让金树遮住青松。对照中，金树轮廓连贯，青松左侧的轮廓断开，因此金树显得在前。如果再把青松画小，要先想清两树的真实大小是否相近。树脚贴近地平线的线索，也要在同一平地上判断。',
      criteria: [
        '从一组对照里指出两幅图的具体变化。',
        '解释这处变化为什么支持自己选的画法。',
        '若使用大小或位置判断，写明真实大小、地面或视角条件。'
      ]
    },
    transfer: {
      passage: '设计小组要画一张溪畔导览图。两座石塔的实际高度一样，都立在同一片平坦的河滩上。要让观众一眼看出乙塔在远处。两座塔的形状与颜色已经定好。',
      question: '你会采用哪个方案？哪条证据最能说明方案有效？',
      draw: drawTransfer,
      options: [
        { id: 'far', text: 'A 方案：把乙塔画小，塔脚靠近地平线。', feedback: '真实高度相同，地面平坦。图上大小和塔脚位置两条线索都指向乙塔较远。' },
        { id: 'tall', text: 'B 方案：把乙塔画大，塔脚也靠近地平线。', feedback: '塔脚看起来更远，但是乙塔画得更大。两条线索指向不同，容易读不清。' },
        { id: 'swap', text: 'C 方案：只把两座塔左右互换，大小和塔脚高度不变。', feedback: '左右调了位置，两塔仍等大且同样离地平线远，图上没有新增远近线索。' }
      ],
      correct: 'far',
      evidence: [
        { id: 'cues', text: '乙塔在图上较小，塔脚也更靠近地平线。', feedback: '两处画面差异都符合给定的真实高度和地面条件。' },
        { id: 'shape', text: '塔的形状和颜色已经定好。', feedback: '这是两稿都要满足的要求，还不能说明哪个画法让乙塔更远。' },
        { id: 'left', text: '乙塔在画面的左半边。', feedback: '画在左边本身不表示远近。再看两塔的大小或塔脚。' }
      ],
      correctEvidence: 'cues',
      closing: '在自己的画上试一处遮挡。再换成大小或位置线索，看看换了条件后，画面是否还会让人读出同样的远近关系。'
    }
  };
})();

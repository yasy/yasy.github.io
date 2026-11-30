(() => {
  'use strict';

  const cases = window.WeduCareerCases ||= {};
  const directory = {
    label: '教育部·普通高等学校本科专业目录（2026 年）',
    url: 'https://hudong.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/W020260427440749576927.pdf'
  };
  const colors = {
    ink: '#f0f6ff', muted: '#b4cbd9', grid: '#244154', teal: '#5ce0c1',
    blue: '#82b4ff', amber: '#ffd085', red: '#ff9f8e'
  };
  const fonts = '"Microsoft YaHei", sans-serif';
  const round = (number, digits = 1) => Number(number.toFixed(digits));
  const percent = value => round(value * 100) + '%';
  const metric = (label, value, ok) => ({ label, value, ...(ok === undefined ? {} : { ok }) });
  const choice = (value, label) => ({ value, label });
  const ranged = (key, label, min, max, step, unit) => ({ key, label, type: 'range', min, max, step, unit });
  const options = (key, label, entries) => ({ key, label, type: 'select', options: entries.map(pair => choice(...pair)) });

  function label(ctx, value, x, y, size = 13, color = colors.ink, align = 'left', weight = 500) {
    ctx.fillStyle = color;
    ctx.font = weight + ' ' + size + 'px ' + fonts;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function shape(ctx, x, y, w, h, fill, stroke, radius = 6) {
    if (w <= 0 || h <= 0) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function path(ctx, points, stroke, width = 1, fill) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function background(ctx, width, height, bottom) {
    const paint = ctx.createLinearGradient(0, 0, width, height);
    paint.addColorStop(0, '#102334');
    paint.addColorStop(1, bottom);
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, width, height);
  }

  const studies = [
    {
      title: '情境一 · 基础题与进阶题', groups: ['基础题', '进阶题'],
      counts: [[[9, 10], [80, 100]], [[60, 100], [5, 10]]], weight: 50,
      brief: '比较两种练习方案的通过率。两组的原始通过人数和总人数保留在图中。下一次测试的基础题与进阶题各占一半。',
      limits: '用下一次测试的题型比例，对两种方案分别重新加权。',
      defaults: { mix: 80, basis: 'raw' },
      prediction: {
        question: '直接合计通过人数，两种方案的排序会与分组排序一样吗？',
        options: ['一样，分组领先就能保证总计领先', '可能反转，先核对各组人数和通过率']
      },
      verification: {
        question: '为什么方案甲两组都领先，原样本总率却较低？',
        options: ['甲在通过率更低的进阶组人数占比更高', '计算总率时每一组都被赋予等权重', '通过率高的一组总人数越少就越可能领先'],
        answer: 0, feedback: '甲的进阶组占比为 100/110，乙为 10/110。用共同权重后，甲为 75.0%，乙为 65.0%。',
        retry: '对照两个方案的进阶组分母，再看总率用了哪些样本。'
      }
    },
    {
      title: '情境二 · 换一批样本与新题型比例', groups: ['基础题', '进阶题'],
      counts: [[[93, 100], [19, 20]], [[7, 20], [40, 100]]], weight: 30,
      brief: '换一批样本。甲在分组内的通过率和原样本总率出现另一种反转。下一次测试基础题占 30%，进阶题占 70%。',
      limits: '按照新的题型比例比较，报告在这个目标人群下的通过率。',
      defaults: { mix: 50, basis: 'standard' },
      prediction: {
        question: '在这批样本中，即使甲的汇总率更高，能直接沿用上一情境的判断吗？',
        options: ['可以，原样本总率更高即代表更好', '先看组内关系，并使用新题型的共同权重']
      },
      verification: {
        question: '为什么同一批样本可以给出相反排序？',
        options: ['更改权重也更改了每组的通过人数', '原汇总回答各自样本如何，共同权重回答同一题型结构下如何'],
        answer: 1, feedback: '按基础题占 30% 比较，甲为 52.4%，乙为 56.5%。组内率没有改变，变的是总体的定义。',
        retry: '观察权重变化时，上方每组通过人数是否发生变化。'
      }
    }
  ];

  function calculateStudy({ inputs, scenario }) {
    const rates = scenario.counts.map(row => row.map(([passing, total]) => passing / total));
    const raw = [0, 1].map(column => {
      const [a, b] = scenario.counts.map(row => row[column]);
      return (a[0] + b[0]) / (a[1] + b[1]);
    });
    const weight = inputs.mix / 100;
    const standardized = [0, 1].map(column => weight * rates[0][column] + (1 - weight) * rates[1][column]);
    const useTarget = inputs.basis === 'standard';
    const correctWeight = inputs.mix === scenario.weight;
    const selected = useTarget ? standardized : raw;
    const pass = useTarget && correctWeight;
    return {
      rates, raw, standardized, selected, pass,
      metrics: [
        metric('甲原样本总率', percent(raw[0])),
        metric('乙原样本总率', percent(raw[1])),
        metric('甲报告率', percent(selected[0])),
        metric('乙报告率', percent(selected[1])),
        metric('报告口径', useTarget ? '共同权重' : '各自样本', useTarget),
        metric('基础题权重', inputs.mix + '%', correctWeight)
      ],
      feedback: pass ? '已按目标题型结构比较。核对分组和总率为什么会给出相反排序。'
        : useTarget ? '已统一权重。现在的比例与任务给出的基础题占比还不一致。'
          : '两种方案的样本组成不同。切换报告口径并采用同一个目标权重。'
    };
  }

  const studyRow = height => Math.max(33, height * .155);

  function drawStudy(ctx, { width, height, inputs, result, scenario, progress }) {
    background(ctx, width, height, '#172c46');
    const compact = width < 510;
    const edge = compact ? 12 : 26;
    const left = edge + (compact ? 42 : 74);
    const cell = (width - left - edge - 9) / 2;
    label(ctx, '分组通过率', edge, 22, compact ? 16 : 21, colors.ink, 'left', 700);
    label(ctx, '甲', left + cell / 2, 43, 13, colors.teal, 'center', 700);
    label(ctx, '乙', left + cell * 1.5 + 9, 43, 13, colors.blue, 'center', 700);
    const rowHeight = studyRow(height);
    scenario.counts.forEach((group, row) => {
      const y = 53 + rowHeight * row;
      label(ctx, scenario.groups[row], edge, y + rowHeight * .46, compact ? 11 : 14, colors.muted);
      group.forEach(([passing, total], col) => {
        const x = left + col * (cell + 9);
        const shade = col === 0 ? colors.teal : colors.blue;
        const value = result.rates[row][col];
        shape(ctx, x, y, cell, rowHeight - 4, '#162d45', '#365570');
        label(ctx, passing + '/' + total + '   ' + percent(value), x + 8, y + (rowHeight - 4) * .33, compact ? 12 : 17, shade);
        shape(ctx, x + 8, y + (rowHeight - 4) * .64, cell - 16, 6, '#2b4862');
        shape(ctx, x + 8, y + (rowHeight - 4) * .64, (cell - 16) * value, 6, shade);
      });
    });

    const low = 58 + 2 * rowHeight;
    const track = width - 2 * edge;
    label(ctx, '共同结构 · 基础题 ' + inputs.mix + '%', edge, low + 10, compact ? 12 : 15, colors.muted);
    label(ctx, '点选权重', width - edge, low + 10, compact ? 11 : 14, colors.muted, 'right');
    shape(ctx, edge, low + 22, track, 10, '#445d79');
    shape(ctx, edge, low + 22, track * inputs.mix / 100, 10, colors.teal);
    const summaryWidth = (track - 10) / 2;
    const summaryHeight = Math.max(48, height - low - 50);
    [[result.raw, '原样本总率', 'raw'], [result.standardized, '共同权重', 'standard']].forEach(([rates, caption, key], index) => {
      const x = edge + index * (summaryWidth + 10);
      const active = inputs.basis === key;
      const y = low + 43;
      shape(ctx, x, y, summaryWidth, summaryHeight, '#132a3e', active ? colors.teal : '#3c5675');
      label(ctx, caption, x + 9, y + summaryHeight * .26, compact ? 11 : 14, active ? colors.teal : colors.muted);
      label(ctx, percent(rates[0]) + ' / ' + percent(rates[1]), x + 9,
        y + summaryHeight * .67, compact ? 15 : 22, colors.ink, 'left', 700);
      if (active && progress > 0) shape(ctx, x + 8, y + summaryHeight - 8, (summaryWidth - 16) * progress, 2, colors.teal);
    });
  }

  cases['uni-stat'] = {
    title: '分组都占优，汇总为何落后？', description: '对照原样本和统一权重下的通过率，解释辛普森悖论。',
    subject: '统计学', discipline: '理学', code: '071201', level: 'university',
    sources: [directory, { label: 'Simpson · 列联表交互（1951）', url: 'https://rss.onlinelibrary.wiley.com/doi/10.1111/j.2517-6161.1951.tb00088.x' }],
    note: '所有通过人数均为模拟。原样本总率依各方案实际样本构成计算，共同权重采用任务给出的目标题型结构。两个比率回答不同问题，分组比较本身不足以证明练习方案的因果效果。',
    controls: [ranged('mix', '基础题共同权重', 0, 100, 5, '%'), options('basis', '报告口径', [['raw', '各自样本总率'], ['standard', '共同权重比较']])],
    scenarios: studies, duration: 5, simulate: calculateStudy, draw: drawStudy,
    pick({ x, y, width, height }) {
      const edge = width < 510 ? 12 : 26;
      const slider = 85 + 2 * studyRow(height);
      if (x < edge || x > width - edge || Math.abs(y - slider) > 12) return null;
      return { mix: Math.round((x - edge) / (width - 2 * edge) * 20) * 5 };
    }
  };

  const loads = [
    {
      title: '工况一 · 左支座余量较低', force: 30, max: [16, 20],
      brief: '一根 6 m 的简支梁承受 30 kN 竖向点载荷。移动载荷并查看两端反力和内力图。',
      limits: '课堂校核限值为左支反力不超过 16 kN，右支反力不超过 20 kN。',
      defaults: { position: 1 },
      prediction: {
        question: '载荷靠近左端时，哪端支反力更大？',
        options: ['左端更大', '右端更大', '始终平分']
      },
      verification: {
        question: '向右移动同一个点载荷时，两端反力怎样变化？',
        options: ['两端同时增大', '左端减小，右端增大，合力保持不变', '左端增大，右端减小'],
        answer: 1, feedback: '右端承担 P × a / L，载荷离左端越远，右端反力越大。竖向平衡要求两端总和仍为 P。',
        retry: '先对左支座取矩，再核对两端反力之和。'
      }
    },
    {
      title: '工况二 · 更重载荷与右端限值变化', force: 36, max: [22, 17],
      brief: '载荷增到 36 kN，右支座课堂限值变为 17 kN。上一工况可选的 3.5 m 位置，现在需要重新校核。',
      limits: '课堂校核限值为左支反力不超过 22 kN，右支反力不超过 17 kN。',
      defaults: { position: 3.5 },
      prediction: {
        question: '载荷先放在 3.5 m，哪端超出新限值？',
        options: ['左端', '右端', '都在限值内']
      },
      verification: {
        question: '把载荷移到 2.5 m 后，怎样验证新方案？',
        options: ['只看剪力图的跳变方向', '两端反力分别对照限值，并验证反力之和等于 36 kN'],
        answer: 1, feedback: '左端 21 kN、右端 15 kN，分别低于 22 kN 和 17 kN。两端反力合计 36 kN。',
        retry: '上一情境合格的方案在这里改变了哪项边界条件？'
      }
    }
  ];
  const span = 6;

  function calculateBeam({ inputs, scenario }) {
    const right = scenario.force * inputs.position / span;
    const left = scenario.force - right;
    const moment = left * inputs.position;
    const ok = [left <= scenario.max[0], right <= scenario.max[1]];
    const pass = ok.every(Boolean);
    return {
      left, right, moment, pass, ok,
      metrics: [
        metric('左支反力', round(left) + ' / ' + scenario.max[0] + ' kN', ok[0]),
        metric('右支反力', round(right) + ' / ' + scenario.max[1] + ' kN', ok[1]),
        metric('最大正弯矩', round(moment) + ' kN·m')
      ],
      feedback: pass ? '两端反力均达标。结合受力图和力矩平衡解释载荷位置的影响。'
        : (!ok[0] ? '左端反力超限。' : '右端反力超限。') + '调整载荷位置，再读两端反力。'
    };
  }

  function arrow(ctx, x, start, end, color) {
    const side = end > start ? -1 : 1;
    path(ctx, [[x, start], [x, end]], color, 2);
    path(ctx, [[x - 5, end + side * 7], [x, end], [x + 5, end + side * 7]], color, 2);
  }

  function drawBeam(ctx, { width, height, inputs, result, scenario, progress }) {
    background(ctx, width, height, '#101d33');
    const compact = width < 510;
    const edge = compact ? 38 : 73;
    const left = edge, right = width - edge, range = right - left;
    const loadX = left + range * inputs.position / span;
    const beamY = height * .28 + 12;
    for (let i = 0; i <= 6; i++) {
      const x = left + range * i / 6;
      path(ctx, [[x, 48], [x, height - 16]], colors.grid);
    }
    label(ctx, '简支梁 · 受力与内力', compact ? 12 : 26, 22, compact ? 16 : 21, colors.ink, 'left', 700);
    label(ctx, '点梁移动载荷', width - (compact ? 12 : 26), 22, compact ? 11 : 14, colors.muted, 'right');
    shape(ctx, left - 4, beamY - 4, range + 8, 8, '#a9cbe0');
    [left, right].forEach((x, index) => {
      path(ctx, [[x, beamY + 5], [x - 10, beamY + 20], [x + 10, beamY + 20]], '#78aabc', 1, '#325875');
      path(ctx, [[x - 13, beamY + 24], [x + 13, beamY + 24]], '#78aabc', 1);
      if (index) {
        shape(ctx, x - 6, beamY + 20, 4, 4, '#8ab5c9', null, 2);
        shape(ctx, x + 2, beamY + 20, 4, 4, '#8ab5c9', null, 2);
      }
    });
    const active = progress > 0 ? Math.min(1, progress * 3) : 1;
    const top = beamY - (compact ? 22 : 37);
    arrow(ctx, loadX, top, beamY - 6, colors.amber);
    const loadLabel = scenario.force + ' kN · ' + inputs.position + ' m';
    label(ctx, loadLabel, loadX, top - 11, compact ? 11 : 15, colors.amber, 'center', 700);
    [result.left, result.right].forEach((reaction, index) => {
      const x = index === 0 ? left : right;
      const color = result.ok[index] ? colors.teal : colors.red;
      arrow(ctx, x, beamY + 30, beamY + 29 - Math.max(8, reaction / scenario.force * 30) * active, color);
      label(ctx, round(reaction) + ' kN', x + (index === 0 ? 17 : -17), beamY + 29, compact ? 11 : 14, color, index === 0 ? 'left' : 'right');
    });

    const shearY = height * .62;
    const momentY = height * .90;
    const leftShear = shearY - height * .105 * result.left / scenario.force * active;
    const rightShear = shearY + height * .105 * result.right / scenario.force * active;
    const peak = momentY - height * .15 * (result.moment / (scenario.force * span / 4)) * active;
    path(ctx, [[left, shearY], [right, shearY]], '#7498ae');
    path(ctx, [[left, shearY], [left, leftShear], [loadX, leftShear], [loadX, rightShear],
      [right, rightShear], [right, shearY]], colors.blue, 2);
    label(ctx, '剪力图', left, shearY + height * .10, compact ? 11 : 14, colors.blue);
    path(ctx, [[left, momentY], [right, momentY]], '#7498ae');
    path(ctx, [[left, momentY], [loadX, peak], [right, momentY]], '#abacff', 2, '#7279d64d');
    label(ctx, '弯矩图', left, momentY + 13, compact ? 11 : 14, '#c6bcff');
    label(ctx, round(result.moment) + ' kN·m', right, momentY + 13, compact ? 11 : 14, '#c6bcff', 'right');
  }

  cases['uni-civil'] = {
    title: '载荷往哪放，两端才达标？', description: '点选载荷位置，查看支反力、剪力和弯矩的联动变化。',
    subject: '土木工程', discipline: '工学', code: '081001', level: 'university',
    sources: [directory, { label: 'OpenStax·平面静力平衡', url: 'https://openstax.org/books/university-physics-volume-1/pages/12-2-examples-of-static-equilibrium' },
      { label: 'Engineering Statics·剪力与弯矩图', url: 'https://engineeringstatics.org/graphical_method.html' }],
    note: '用理想铰支座和滚动支座、单点静载、忽略自重的平面模型。课堂限值用于推理校核，模型不包含实际结构设计所需的工况与规范验算。',
    controls: [ranged('position', '载荷距左端', .5, 5.5, .5, 'm')],
    scenarios: loads, duration: 5, simulate: calculateBeam, draw: drawBeam,
    pick({ x, y, width, height }) {
      const edge = width < 510 ? 38 : 73;
      const beamY = height * .28 + 12;
      if (Math.abs(y - beamY) > 22 || x < edge || x > width - edge) return null;
      const position = Math.round((x - edge) / (width - 2 * edge) * span * 2) / 2;
      return { position: Math.max(.5, Math.min(5.5, position)) };
    }
  };

  const plotSupply = 90;
  const retention = { continuous: [.6, .7], pulse: [.8, .8] };
  const plots = [
    {
      title: '情境一 · 北田较干', need: [44, 24],
      brief: '虚拟基地今日可供水 90 m³，北田根区缺水 44 m³，南田缺水 24 m³。调整供水量和供水方式。',
      limits: '两田的根区缺水都要补足。连续供水的计入比例为北田 60%、南田 70%，分次供水两田均为 80%。',
      defaults: { north: 45, method: 'continuous' },
      prediction: {
        question: '如果平均分水且用连续供水，两田都能补足吗？',
        options: ['能，各田账面各有 45 m³', '要先把供水量换算成根区补给']
      },
      verification: {
        question: '北田收水 55 m³，用 80% 的计入比例后，如何判断补足？',
        options: ['进入根区 44 m³，与初始缺水量一致', '进入根区 55 m³，因此多补 11 m³'],
        answer: 0, feedback: '账面供水和根区补给是两层水量。55 × 80% = 44 m³，正好补足北田。',
        retry: '查供水方式对应的计入比例，再看根区初始缺水。'
      }
    },
    {
      title: '情境二 · 南田缺水反超', need: [28, 42],
      brief: '换一天的模拟水量表。北田缺水 28 m³，南田缺水 42 m³，总可供水仍为 90 m³。',
      limits: '两田都要补足缺水，连续与分次供水的教学系数保持不变。',
      defaults: { north: 55, method: 'pulse' },
      prediction: {
        question: '沿用北田 55 m³、南田 35 m³ 的分次供水，哪一块仍缺水？',
        options: ['北田', '南田', '两块都能补足']
      },
      verification: {
        question: '变化之后，如何用同样的原理制定方案？',
        options: ['看昨日方案，固定多供北田', '先算各区根区缺水，并用计入比例反推各区需分多少水'],
        answer: 1, feedback: '当前例已移到北田 35 m³、南田 55 m³。按 80% 折算可补足北田 28 m³ 和南田 42 m³，南田再多的 2 m³ 不计入本次根区补给。',
        retry: '比较两田新的缺水量，先算各区所需净水量再分水。'
      }
    }
  ];

  function calculateWater({ inputs, scenario }) {
    const allocated = [inputs.north, plotSupply - inputs.north];
    const usable = allocated.map((volume, index) => round(volume * retention[inputs.method][index]));
    const stored = usable.map((volume, index) => Math.min(volume, scenario.need[index]));
    const remaining = stored.map((volume, index) => round(scenario.need[index] - volume));
    const notStored = round(plotSupply - stored[0] - stored[1]);
    const pass = remaining.every(value => value === 0);
    return {
      pass, allocated, usable, stored, remaining, notStored,
      metrics: [
        metric('北田根区补给', stored[0] + ' / ' + scenario.need[0] + ' m³', remaining[0] === 0),
        metric('南田根区补给', stored[1] + ' / ' + scenario.need[1] + ' m³', remaining[1] === 0),
        metric('北田剩余缺水', remaining[0] + ' m³', remaining[0] === 0),
        metric('南田剩余缺水', remaining[1] + ' m³', remaining[1] === 0),
        metric('未计入根区', notStored + ' m³')
      ],
      feedback: pass ? '两块田的根区缺水均补足。核对分配、计入系数和超出根区缺水的水量。'
        : '仍有田块缺水。对照根区补给和各田缺水量，重新分配水量或调整供水方式。'
    };
  }

  function seedling(ctx, x, soil, plantHeight, stem) {
    path(ctx, [[x, soil + 10], [x - 2, soil - plantHeight]], stem, 2);
    const top = soil - plantHeight;
    path(ctx, [[x, top + 4], [x - 10, top - 3], [x - 9, top + 5], [x, top + 8]], null, 1, stem);
    path(ctx, [[x, top + 7], [x + 10, top + 1], [x + 9, top + 10], [x, top + 11]], null, 1, stem);
    path(ctx, [[x, soil], [x - 6, soil + 13], [x - 9, soil + 15]], '#c8b19083');
    path(ctx, [[x, soil], [x + 2, soil + 12], [x + 7, soil + 15]], '#c8b19083');
  }

  function drawField(ctx, { width, height, inputs, result, scenario, progress }) {
    background(ctx, width, height, '#183637');
    const compact = width < 545;
    const edge = compact ? 12 : 30;
    const blockWidth = (width - 2 * edge - 12) / 2;
    const soil = height * .49;
    const rootBottom = height * .74;
    const stream = Math.min(1, progress * 1.6);
    label(ctx, '灌溉分配 · 根区水量', edge, 22, compact ? 16 : 21, colors.ink, 'left', 700);
    label(ctx, '总供水 90 m³', width - edge, 23, compact ? 12 : 15, colors.blue, 'right');
    const splitter = height * .21;
    const pipeY = soil - 19;
    for (let index = 0; index < 2; index++) {
      const x = edge + index * (blockWidth + 12);
      const center = x + blockWidth / 2;
      const target = scenario.need[index];
      const after = round(target - result.stored[index] * stream);
      const rate = result.allocated[index] / plotSupply;
      const storedWidth = (blockWidth - 22) * result.stored[index] * stream / target;
      shape(ctx, x, splitter + 6, blockWidth, height - splitter - 17, '#1e3c3a', '#40705a');
      path(ctx, [[width / 2, 36], [width / 2, splitter], [center, splitter], [center, pipeY]], '#486878', 3);
      if (progress > 0) {
        ctx.save();
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -progress * 30;
        path(ctx, [[width / 2, 36], [width / 2, splitter], [center, splitter], [center, pipeY]], colors.blue, 1 + rate * 5);
        ctx.restore();
      }
      shape(ctx, x + 5, splitter + 11, compact ? blockWidth - 10 : 155, 21, '#1d4038');
      label(ctx, (index === 0 ? '北田' : '南田') + ' · 配水 ' + result.allocated[index] + ' m³', x + 9, splitter + 21, compact ? 11 : 15, colors.ink, 'left', 650);
      const earth = ctx.createLinearGradient(0, soil, 0, rootBottom);
      earth.addColorStop(0, '#90694d');
      earth.addColorStop(1, '#4c3c38');
      shape(ctx, x + 5, soil, blockWidth - 10, rootBottom - soil, earth);
      shape(ctx, x + 5, rootBottom - (rootBottom - soil) * result.stored[index] * stream / target,
        blockWidth - 10, (rootBottom - soil) * result.stored[index] * stream / target, '#4bacc573');
      for (let i = 0; i < (compact ? 4 : 7); i++) {
        seedling(ctx, x + 18 + i * (blockWidth - 36) / (compact ? 3 : 6), soil, compact ? 15 : 23, '#91cf90');
      }
      shape(ctx, x + 11, rootBottom + 8, blockWidth - 22, 7, '#355955');
      shape(ctx, x + 11, rootBottom + 8, storedWidth, 7, colors.blue);
      label(ctx, '剩余缺水 ' + after + ' m³', x + 9, rootBottom + 28, compact ? 12 : 16,
        after > 0 ? colors.amber : colors.teal, 'left', 700);
      if (!compact) label(ctx, '计入系数 ' + percent(retention[inputs.method][index]), x + blockWidth - 9,
        rootBottom + 28, 13, colors.muted, 'right');
    }
  }

  cases['uni-agronomy'] = {
    title: '同一池水，怎样分给两块田？', description: '调配两区水量与供水方式，比较配水、根区补给和剩余缺水。',
    subject: '农学', discipline: '农学', code: '090101', level: 'university',
    sources: [directory, { label: 'FAO 56·根区土壤水量平衡', url: 'https://www.fao.org/4/X0490E/x0490e0e.htm' }],
    note: '灌区、缺水量和计入比例全部是教学设定。用一个日时段演示根区水量账，不实时读取气象或传感器数据。进入田块的水乘计入比例后，以根区缺水量为补给上限。',
    controls: [ranged('north', '北田分配水量', 20, 70, 5, 'm³'), options('method', '模拟供水方式', [['continuous', '连续供水'], ['pulse', '分次供水']])],
    scenarios: plots, duration: 7, simulate: calculateWater, draw: drawField
  };
})();

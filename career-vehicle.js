(() => {
  'use strict';

  const programs = (window.WeduCareerCases ||= {});
  const cells = [
    { emf: 12.6, internal: .06, connector: .6, fault: 'connector' },
    { emf: 12.6, internal: .66, connector: .035, fault: 'supply' }
  ];
  const probePoints = [
    { key: 'source', label: '蓄电池端', color: '#69ecd7' },
    { key: 'path', label: '接插件两端', color: '#c6a7ff' },
    { key: 'module', label: '控制器端', color: '#ffd08a' }
  ];
  const font = '"Microsoft YaHei", sans-serif';
  const loadedAt = .31;
  const releasedAt = .77;
  const tracks = ['source', 'module', 'path'];
  const minimumSource = 11;
  const maximumPath = .35;
  const fmt = value => value.toFixed(2) + ' V';

  function measure(cell, loaded) {
    const load = loaded ? 2.14 : 120;
    const current = cell.emf / (cell.internal + cell.connector + load);
    const source = cell.emf - current * cell.internal;
    const path = current * cell.connector;
    return { source, path, module: source - path, current };
  }

  function simulate({ inputs, scenarioIndex }) {
    const cell = cells[scenarioIndex];
    const loaded = inputs.test === 'load';
    const reading = measure(cell, loaded);
    const diagnosed = loaded && inputs.diagnosis === cell.fault;
    let feedback = '静置时电流小，两端都接近标称电压。切到模拟上电并比较带载读数。';
    if (loaded) {
      feedback = cell.fault === 'connector'
        ? '带载时蓄电池端仍高于参考下限，接插件两端压差超过参考值。用同一帧的三处读数定位连接处。'
        : '蓄电池端带载下陷，接插件两端压差仍在参考范围内。用同一帧读数定位电源侧。';
    }
    return {
      pass: diagnosed,
      metrics: [
        { label: '蓄电池端', value: fmt(reading.source) },
        { label: '接插件压差', value: fmt(reading.path) },
        { label: '控制器端', value: fmt(reading.module) },
        { label: '故障定位', value: diagnosed ? '证据匹配' : '待对照波形', ok: diagnosed }
      ],
      feedback, cell, loaded
    };
  }

  function box(ctx, x, y, w, h, radius, fill, stroke) {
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

  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function dot(ctx, x, y, radius, color) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function words(ctx, value, x, y, size, color, align = 'left', weight = 600) {
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function geometry(width, height) {
    const compact = width < 620;
    const inset = compact ? 12 : 24;
    const midway = height * .39;
    const graphTop = height * .49;
    const pad = compact ? 36 : 55;
    return {
      compact, inset, midway, graphTop,
      points: probePoints.map((_, index) => width * (.19 + index * .31)),
      graph: [pad, graphTop + (compact ? 24 : 36), width - pad - inset - 7, height - graphTop - (compact ? 51 : 78)]
    };
  }

  function drawProbe(ctx, probe, x, y, width, reading, selected, compact) {
    const height = compact ? 48 : 66;
    const top = y - height - (compact ? 9 : 14);
    const face = ctx.createLinearGradient(x, top, x, top + height);
    face.addColorStop(0, selected ? '#255267' : '#1c3549');
    face.addColorStop(1, '#102234');
    box(ctx, x - width / 2, top + 5, width, height, 10, '#060e1c');
    box(ctx, x - width / 2, top, width, height, 10, face, selected ? probe.color : '#365568');
    words(ctx, probe.label, x, top + height * .29, compact ? 12 : 15, '#d7eaf3', 'center');
    words(ctx, fmt(reading), x, top + height * .67, compact ? 14 : 23, probe.color, 'center', 700);
    dot(ctx, x, y, selected ? 5 : 3, probe.color);
  }

  function draw(ctx, { width, height, progress, inputs, result, scenarioIndex, scenario }) {
    const { compact, inset, midway, graphTop, points, graph } = geometry(width, height);
    const snapshot = result || simulate({ inputs, scenarioIndex, scenario });
    const elapsed = Math.max(0, Math.min(1, progress));
    const energized = snapshot.loaded && elapsed >= loadedAt && elapsed < releasedAt;
    const reading = measure(snapshot.cell, energized);
    const backdrop = ctx.createLinearGradient(0, 0, width, height);
    backdrop.addColorStop(0, '#102e42');
    backdrop.addColorStop(.57, '#0f1d32');
    backdrop.addColorStop(1, '#080e1e');
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, width, height);
    for (let x = inset; x < width; x += 25) line(ctx, x, 0, x, height, '#a7d6ef0e');
    for (let y = inset; y < height; y += 25) line(ctx, 0, y, width, y, '#a7d6ef0e');

    words(ctx, '低压供电检测台', inset + 3, compact ? 18 : 25, compact ? 16 : 24, '#ebf6fa', 'left', 700);
    words(ctx, energized ? '带载' : '静置', width - inset - 3, compact ? 18 : 25, compact ? 12 : 15, energized ? '#ffd08a' : '#aac6da', 'right');
    line(ctx, points[0], midway, points[2], midway, '#456879', 5);
    if (energized) {
      line(ctx, points[0], midway, points[2], midway, '#6ee1db7e', 2);
      for (let i = 0; i < 4; i++) {
        const fraction = (elapsed * 5 + i * .25) % 1;
        dot(ctx, points[0] + (points[2] - points[0]) * fraction, midway, 2.7, '#9ffff0');
      }
    }
    for (let index = 0; index < probePoints.length; index++) {
      const probe = probePoints[index];
      drawProbe(ctx, probe, points[index], midway, Math.min(compact ? width * .279 : width * .24, 201), reading[probe.key], inputs.probe === probe.key, compact);
    }
    words(ctx, '点读数切换测点', width / 2, midway + (compact ? 14 : 19), compact ? 10 : 13, '#adc5d7', 'center', 400);

    const [left, top, span, rise] = graph;
    if (span < 1 || rise < 10) return;
    box(ctx, inset, graphTop, width - 2 * inset, height - graphTop - inset, 10, '#0c1729', '#304d63');
    words(ctx, '上电事件回放', left, graphTop + (compact ? 11 : 16), compact ? 11 : 14, '#e5f3ff');
    if (snapshot.loaded) {
      ctx.fillStyle = '#6ee1db19';
      ctx.fillRect(left + span * loadedAt, top, span * (releasedAt - loadedAt), rise);
    }
    const y = voltage => top + rise * (1 - voltage / 14);
    for (const mark of [0, 7, 14]) {
      line(ctx, left, y(mark), left + span, y(mark), '#416075');
      words(ctx, String(mark), left - 5, y(mark), compact ? 9 : 12, '#abc3d3', 'right', 400);
    }
    words(ctx, 'V', left - (compact ? 11 : 17), top - 9, compact ? 9 : 11, '#abc3d3', 'right');
    const order = tracks.filter(key => key !== inputs.probe).concat(inputs.probe);
    for (const key of order) {
      const probe = probePoints.find(point => point.key === key);
      if (!probe) continue;
      const idleValue = measure(snapshot.cell, false)[key];
      const loadValue = measure(snapshot.cell, snapshot.loaded)[key];
      const breakpoints = [0, loadedAt, loadedAt, releasedAt, releasedAt, 1];
      const values = [idleValue, idleValue, loadValue, loadValue, idleValue, idleValue];
      ctx.beginPath();
      ctx.moveTo(left, y(values[0]));
      for (let i = 1; i < breakpoints.length; i++) {
        const end = breakpoints[i];
        const start = breakpoints[i - 1];
        if (elapsed < end) {
          const ratio = (elapsed - start) / (end - start);
          ctx.lineTo(left + elapsed * span, y(values[i - 1] + (values[i] - values[i - 1]) * ratio));
          break;
        }
        ctx.lineTo(left + end * span, y(values[i]));
      }
      ctx.strokeStyle = probe.color;
      ctx.lineWidth = key === inputs.probe ? (compact ? 2.3 : 3) : 1.3;
      ctx.stroke();
      if (elapsed > 0) dot(ctx, left + span * elapsed, y(reading[key]), key === inputs.probe ? 3.7 : 2.3, probe.color);
    }
    line(ctx, left + span * elapsed, top, left + span * elapsed, top + rise, '#d0edff80');
    words(ctx, '0 秒', left, top + rise + 12, compact ? 9 : 12, '#b6cbdd');
    words(ctx, '8 秒', left + span, top + rise + 12, compact ? 9 : 12, '#b6cbdd', 'right');
  }

  function pick({ x, y, width, height }) {
    const { midway, points, compact } = geometry(width, height);
    const index = points.findIndex(center => Math.abs(center - x) < width * .14);
    return y >= midway - (compact ? 59 : 85) && y <= midway + 9 && index >= 0
      ? { probe: probePoints[index].key } : null;
  }

  programs.vehicle = {
    title: '12 V上电失败，故障在哪？',
    subject: '新能源汽车运用与维修',
    code: '700209',
    level: 'secondary-voc',
    description: '给虚拟低压电路带载，回放三处电压，在同一帧定位故障，再换车复验。',
    duration: 8,
    note: '电路将低压蓄电池、接插件和控制器负载等效为串联模型。11 V 与 0.35 V 是本工单的教学参考值，8 秒为模拟回放时长。',
    sources: [
      { label: '教育部 · 新能源汽车运用与维修专业教学标准', url: 'https://hudong.moe.gov.cn/s78/A07/zcs_ztzl/2017_zt06/17zt06_bznr/bznr_zyjyzyjxbz/zyjyzyjxbz_zz/zz_jtysdl/jtysdl_tlysl/202502/P020250207447064916023.pdf' },
      { label: 'OpenStax · 电源内阻与端电压', url: 'https://openstax.org/books/university-physics-volume-2/pages/10-1-electromotive-force' }
    ],
    controls: [
      { key: 'test', label: '测试工况', type: 'select', options: [{ value: 'idle', label: '静置读数' }, { value: 'load', label: '模拟上电' }] },
      { key: 'probe', label: '突出测点', type: 'select', displayOnly: true, options: probePoints.map(({ key, label }) => ({ value: key, label })) },
      { key: 'diagnosis', label: '工单诊断', type: 'select', options: [
        { value: 'pending', label: '保留判断' },
        { value: 'supply', label: '电源端带载下陷' },
        { value: 'connector', label: '接插件压差过大' }
      ] }
    ],
    scenarios: [
      {
        title: '工单 A · 上电后控制器掉线',
        brief: '虚拟车辆刚上电便失去控制器响应。先判断，再用三处带载读数定位故障。',
        limits: '本模型带载参考：蓄电池端至少 11 V，接插件压差不超过 0.35 V。验收须包含带载证据和准确定位。',
        defaults: { test: 'idle', probe: 'module', diagnosis: 'pending' },
        prediction: { question: '你准备先排查哪里？', options: ['电源端带载下陷', '接插件压差过大', '先测量再判断'] },
        verification: {
          question: '哪一条同帧证据支持你的定位？',
          options: ['静置电压接近 12 V，所以两侧都正常。', '带载蓄电池端高于参考下限，接插件压差超过参考值。', '只要控制器端电压低，就能确定电源故障。'],
          answer: 1,
          feedback: '带载时连接处消耗了较大的电压。对照接插件两端的压差，才能把故障定位到连接处。',
          retry: '找带载区段，同时看蓄电池端和接插件压差。控制器端低是两种故障都可产生的结果。'
        }
      },
      {
        title: '工单 B · 换车，同样掉线',
        brief: '第二辆虚拟车也在上电后掉线。复用测试方法，重新判断故障位置。',
        limits: '带载参考仍为蓄电池端至少 11 V、接插件压差不超过 0.35 V。以前一次的故障位置作对照。',
        defaults: { test: 'idle', probe: 'module', diagnosis: 'pending' },
        prediction: { question: '同样掉线，第二辆车的故障点会在哪里？', options: ['仍是接插件', '可能在电源侧', '仅凭症状还不能定位'] },
        verification: {
          question: '哪一条证据将工单 B 与工单 A 区分开？',
          options: ['带载蓄电池端跌破下限，而接插件压差没有超限。', '两辆车的控制器都掉线。', '两辆车静置蓄电池端都接近标称电压。'],
          answer: 0,
          feedback: '电压在经过接插件之前已经下陷。对照同一带载时刻的端电压和局部压差，可定位电源侧。',
          retry: '遇到相同症状，再用同一带载时刻的两项读数找出异常位置。'
        }
      }
    ],
    simulate, draw, pick
  };
})();

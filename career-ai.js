(() => {
  'use strict';

  const programs = (window.WeduCareerCases ||= {});
  const batches = [
    { good: [6, 12, 17, 22, 27, 31, 36, 42, 48, 52, 56, 64, 70], defect: [55, 61, 65, 69, 73, 77, 84, 87, 91, 95], miss: 1, reject: 2, review: 0 },
    { good: [8, 14, 19, 23, 26, 32, 37, 44, 48, 52, 58], defect: [49, 57, 62, 68, 74, 81, 86, 92], miss: 0, reject: 1, review: 4 }
  ];
  const low = 20;
  const high = 95;
  const reviewMargin = 5;
  const font = '"Microsoft YaHei", sans-serif';
  const number = value => String(value).padStart(2, '0');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function counts(items) {
    let missed = 0;
    let falselyRejected = 0;
    let reviewed = 0;
    for (const item of items) {
      if (item.decision === 'review') reviewed++;
      else if (item.defect && item.decision === 'release') missed++;
      else if (!item.defect && item.decision === 'reject') falselyRejected++;
    }
    return { missed, falselyRejected, reviewed };
  }

  function simulate({ inputs, scenarioIndex }) {
    const batch = batches[scenarioIndex];
    const threshold = Number(inputs.threshold);
    const review = Boolean(inputs.review);
    const samples = [];
    const append = (score, defect, index) => {
      if (score === undefined) return;
      const decision = review && Math.abs(score - threshold) <= reviewMargin
        ? 'review' : score >= threshold ? 'reject' : 'release';
      samples.push({ score, defect, decision, index, label: (defect ? '缺陷' : '合格') + number(index + 1) });
    };
    for (let i = 0; i < Math.max(batch.good.length, batch.defect.length); i++) {
      append(batch.good[i], false, i);
      append(batch.defect[i], true, i);
    }
    const { missed, falselyRejected, reviewed } = counts(samples);
    const metrics = [
      { label: '自动放过的缺陷', value: missed + ' 件', ok: missed <= batch.miss },
      { label: '自动拦下的合格品', value: falselyRejected + ' 件', ok: falselyRejected <= batch.reject },
      { label: '转人工复检', value: reviewed + ' 件', ok: reviewed <= batch.review },
      { label: '已验证样本', value: samples.length + ' 件' }
    ];
    const pass = metrics.slice(0, 3).every(entry => entry.ok);
    const feedback = pass
      ? '这批样本符合工单要求。对照两类样品的分值，解释阈值和复检如何改变去向。'
      : scenarioIndex === 0
        ? '关注高分合格品和低分缺陷。微调阈值后重放，看误拦和漏检各怎样变化。'
        : '两类样本有分值重叠。可把阈值附近的样品转人工复检，同时核对误拦及复检额度。';
    return { samples, threshold, review, pass, metrics, feedback };
  }

  function tile(ctx, x, y, w, h, radius, fill, border) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = border;
    ctx.stroke();
  }

  function line(ctx, x1, y1, x2, y2, color, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function label(ctx, value, x, y, size, color, align = 'left', weight = 600) {
    ctx.font = weight + ' ' + size + 'px ' + font;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }

  function plot(width, height) {
    const compact = width < 620;
    const padding = compact ? 12 : 28;
    return {
      compact, padding,
      from: padding + (compact ? 16 : 39),
      to: width - padding - (compact ? 12 : 25),
      top: height * .23,
      axis: height * .66
    };
  }

  function marker(ctx, item, x, y, size, visible, active) {
    const error = item.defect ? item.decision === 'release' : item.decision === 'reject';
    const review = item.decision === 'review';
    ctx.save();
    ctx.globalAlpha = visible ? 1 : .24;
    if (visible && (error || review || active)) {
      ctx.beginPath();
      ctx.arc(x, y, size + 4, 0, Math.PI * 2);
      ctx.lineWidth = active ? 2.2 : 1.3;
      ctx.strokeStyle = active ? '#ffffff' : error ? '#ff837e' : '#ffe09b';
      ctx.stroke();
    }
    ctx.fillStyle = item.defect ? '#ef87b8' : '#75e2d4';
    if (item.defect) {
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-size * .65, -size * .65, size * 1.3, size * 1.3);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(ctx, { width, height, progress, inputs, result, scenarioIndex, scenario }) {
    const { compact, padding, from, to, top, axis } = plot(width, height);
    const snapshot = result || simulate({ inputs, scenarioIndex, scenario });
    const { samples, threshold, review } = snapshot;
    const completed = clamp(Math.floor(progress * samples.length + 1e-8), 0, samples.length);
    const confirmed = samples.slice(0, completed);
    const { missed, falselyRejected, reviewed } = counts(confirmed);
    const x = score => from + (to - from) * score / 100;
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#111f38');
    background.addColorStop(.54, '#121c33');
    background.addColorStop(1, '#0a1225');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    label(ctx, '视觉质检 · 分值回放', padding, height * .088, compact ? 16 : 25, '#f1f6fd', 'left', 700);
    label(ctx, '阈值 ' + threshold, width - padding, height * .088, compact ? 13 : 19, '#bcd0ff', 'right', 700);
    label(ctx, '红圈：自动处置错例', padding, height * .154, compact ? 10 : 13, '#ffa9a7', 'left', 400);
    if (review) label(ctx, '黄圈：待人工复检', width - padding, height * .154, compact ? 10 : 13, '#ffe09b', 'right', 400);
    tile(ctx, padding, top - (compact ? 15 : 22), width - 2 * padding, axis - top + (compact ? 37 : 52), 12, '#101b30', '#35496a');

    const bar = (color, left, right) => {
      ctx.fillStyle = color;
      ctx.fillRect(x(left), top, x(right) - x(left), axis - top);
    };
    bar('#50cbbb14', 0, threshold);
    bar('#8c9cff20', threshold, 100);
    if (review) bar('#ffd68138', clamp(threshold - reviewMargin, 0, 100), clamp(threshold + reviewMargin, 0, 100));

    for (let value = 0; value <= 100; value += 10) {
      line(ctx, x(value), top, x(value), axis, value % 20 ? '#bdc8ee14' : '#8eabd54a');
      if (value % 20 === 0) label(ctx, String(value), x(value), axis + (compact ? 10 : 14), compact ? 10 : 13, '#b5c4e2', 'center', 400);
    }
    line(ctx, from, axis, to, axis, '#7e97bc');
    line(ctx, x(threshold), top - 12, x(threshold), axis, '#abbbff', 2);
    label(ctx, '○ 合格', from + 3, top + 11, compact ? 11 : 14, '#abeee3');
    label(ctx, '◇ 缺陷', from + 3, top + (axis - top) * .57, compact ? 11 : 14, '#ffc6df');

    for (let index = 0; index < samples.length; index++) {
      const item = samples[index];
      const row = item.defect ? .79 : .27;
      const shift = ((item.index % 3) - 1) * (compact ? 4.5 : 7);
      const center = top + row * (axis - top) + shift;
      marker(ctx, item, x(item.score), center, compact ? 3 : 5, index < completed, completed < samples.length && index === completed - 1);
    }
    const scoreY = top - (compact ? 7 : 10);
    label(ctx, '分值轴可点击', x(100), scoreY, compact ? 10 : 13, '#acbfdf', 'right', 400);
    if (review) label(ctx, '复检区', x(threshold), top + (compact ? 10 : 13), compact ? 10 : 13, '#ffe4a6', 'center');
    const stripTop = height * .769;
    const gap = compact ? 6 : 10;
    const tileWidth = (width - 2 * padding - 3 * gap) / 4;
    const indicators = [
      { label: '已扫描', value: completed + '/' + samples.length, color: '#a4c6ff' },
      { label: '漏检', value: String(missed), color: missed ? '#ffa7a3' : '#d3e2f9' },
      { label: '误拦', value: String(falselyRejected), color: falselyRejected ? '#ffa7a3' : '#d3e2f9' },
      { label: '复检', value: String(reviewed), color: '#ffe0a1' }
    ];
    const stripHeight = height * .148;
    indicators.forEach((item, index) => {
      const left = padding + index * (tileWidth + gap);
      tile(ctx, left, stripTop, tileWidth, stripHeight, 8, '#182941', '#354e70');
      label(ctx, item.label, left + tileWidth / 2, stripTop + stripHeight * .3, compact ? 10 : 14, '#becfe7', 'center', 400);
      label(ctx, item.value, left + tileWidth / 2, stripTop + stripHeight * .72, compact ? 14 : 23, item.color, 'center', 700);
    });
    const examples = confirmed.filter(item => item.decision !== 'review' && (item.defect === (item.decision === 'release')));
    const summary = examples.length ? '错例 · ' + examples.slice(0, compact ? 2 : 4).map(item => item.label + '｜' + item.score).join('、')
      : completed ? '自动处置未见错例' : '浅色为待扫描样品';
    label(ctx, summary, padding, height * .955, compact ? 10 : 13, '#c2cee5', 'left', 400);
  }

  function pick({ x, y, width, height }) {
    const { from, to, top, axis } = plot(width, height);
    if (x < from || x > to || y < top - 12 || y > axis + 17) return null;
    return { threshold: clamp(Math.round(100 * (x - from) / (to - from)), low, high) };
  }

  programs.ai = {
    title: '视觉质检阈值，调到多少才能放行？',
    subject: '人工智能技术应用',
    code: '510209',
    level: 'vocational',
    description: '在缺陷散点图上移动阈值，复盘漏检与误拦，再用新批次验收。',
    duration: 7,
    note: '两批为合成的已标注样品分值。达到阈值的样品进入拦截，开启灰区后阈值前后各 5 分范围内优先送人工复检，暂缓自动处置。人工仍需独立确认。工单验收只覆盖当前样本。',
    sources: [
      { label: '教育部 · 人工智能技术应用专业教学标准', url: 'https://hudong.moe.gov.cn/s78/A07/zcs_ztzl/2017_zt06/17zt06_bznr/bznr_zyjyzyjxbz/gdzyjy_zk/zk_dzyxxdl/dzxxdl_jsjl/202502/P020250207532415004946.pdf' },
      { label: 'Google 机器学习课程 · 阈值与混淆矩阵', url: 'https://developers.google.com/machine-learning/crash-course/classification/thresholding' }
    ],
    controls: [
      { key: 'threshold', label: '缺陷分值阈值', type: 'range', min: low, max: high, step: 1, unit: '分' },
      { key: 'review', label: '阈值前后 5 分转复检', type: 'toggle' }
    ],
    scenarios: [
      {
        title: '工单 A · 常规光照',
        brief: '给合成质检样品做一次离线验收。缺陷分数越高，越倾向拦截。观察调阈值后漏检和误拦的变化。',
        limits: '漏检最多 1 件，误拦最多 2 件。首单无人工复检席。',
        defaults: { threshold: 50, review: false },
        prediction: { question: '阈值提高时，两类错例会怎样变化？', options: ['误拦和漏检都会减少', '误拦可能减少，漏检可能增加', '误拦可能增加，漏检可能减少'] },
        verification: {
          question: '为何把阈值从 50 分调高可以减少误拦？',
          options: ['真实缺陷数量会随着阈值改变。', '一部分分值较高的合格品低于新阈值，改为自动放行。', '高阈值会把误拦合格品自动改成缺陷标签。'],
          answer: 1,
          feedback: '标签来自已知的真值。提高阈值会让更少样品被拦截，因此误拦可能减少，同时要留意低分缺陷。',
          retry: '阈值改变样品被处置的方式。回看位于原阈值和新阈值之间的合格样品。'
        }
      },
      {
        title: '工单 B · 换灯后的复验',
        brief: '更换光源后，两类样品的分值出现更明显的重叠。调阈值，必要时把阈值附近的样品交人工复检。',
        limits: '自动放行漏检 0 件，误拦最多 1 件，人工复检最多 4 件。',
        defaults: { threshold: 60, review: false },
        prediction: { question: '常规批次的设置可以直接沿用吗？', options: ['工单 A 合格，换灯后直接沿用', '看新批次分值并重新验证', '只用一项准确率决定'] },
        verification: {
          question: '开启阈值附近的人工复检后，为什么能满足新工单？',
          options: ['复检让每个样品的缺陷分值重新排序。', '凡是进复检区的样品都当作正确分类。', '分值重叠处的一些样品暂停自动处置，由人工核验。'],
          answer: 2,
          feedback: '灰区削减了模型直接处理边界样品的风险。放行要同时核对自动漏检、误拦和人工负荷。',
          retry: '区分分值和处置方式。复检区改变的是边界样品的去向。'
        }
      }
    ],
    simulate, draw, pick
  };
})();

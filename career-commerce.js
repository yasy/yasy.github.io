(() => {
  'use strict';

  const channelNames = ['店铺定向', '短视频流量'];
  const channelColors = ['#69efe0', '#ffc77a'];
  const waves = [
    [
      { cpm: 36, ctr: .09, conversion: .22, refund: .08 },
      { cpm: 21, ctr: .058, conversion: .112, refund: .20 }
    ],
    [
      { cpm: 44, ctr: .081, conversion: .18, refund: .22 },
      { cpm: 19, ctr: .078, conversion: .155, refund: .09 }
    ]
  ];
  const number = new Intl.NumberFormat('zh-CN');
  const stages = ['曝光', '点击', '订单', '退款', '留存订单'];
  const unitContribution = 34;
  const refundHandling = 9;
  const carryingCost = 3;
  const requirements = [
    { budget: 220, kept: 56, contribution: 1650 },
    { budget: 200, kept: 56, contribution: 1650 }
  ];

  function simulate({ inputs, scenarioIndex }) {
    const { budget, share, stock } = inputs;
    const targetBudget = Math.round(budget * share / 100);
    const channels = waves[scenarioIndex].map((rates, i) => {
      const investment = i === 0 ? targetBudget : budget - targetBudget;
      const impressions = Math.round(investment / rates.cpm * 1000);
      const clicks = Math.round(impressions * rates.ctr);
      return { ...rates, investment, impressions, clicks, demand: Math.round(clicks * rates.conversion) };
    });

    const demand = channels[0].demand + channels[1].demand;
    const orders = Math.min(demand, stock);
    channels[0].orders = demand ? Math.round(orders * channels[0].demand / demand) : 0;
    channels[1].orders = orders - channels[0].orders;
    for (const channel of channels) {
      channel.refunds = Math.round(channel.orders * channel.refund);
      channel.kept = channel.orders - channel.refunds;
    }

    const refunds = channels[0].refunds + channels[1].refunds;
    const kept = orders - refunds;
    const unused = stock - orders;
    const contribution = kept * unitContribution - budget - refunds * refundHandling - unused * carryingCost;
    const targets = requirements[scenarioIndex];
    const withinBudget = budget <= targets.budget;
    const enoughSales = kept >= targets.kept;
    const enoughMargin = contribution >= targets.contribution;
    const pass = withinBudget && enoughSales && enoughMargin;
    const issues = [];
    if (!withinBudget) issues.push('投放超过委托上限');
    if (!enoughSales) issues.push('留存订单未达标');
    if (!enoughMargin) issues.push('本批贡献毛益未达标');
    const totals = [
      channels[0].impressions + channels[1].impressions,
      channels[0].clicks + channels[1].clicks,
      orders,
      refunds,
      kept
    ];
    const summary = `留存 ${kept} 单×34 元，扣去投放 ${budget} 元、退款处理 ${refunds} 单×9 元和余货 ${unused} 件×3 元，得到 ${number.format(contribution)} 元。`;
    return {
      pass, channels, totals, contribution, unused, missed: demand - orders,
      metrics: [
        { label: '曝光 → 点击', value: number.format(totals[0]) + ' → ' + number.format(totals[1]) },
        { label: '订单 → 退款', value: `${orders} → ${refunds} 单` },
        { label: '留存订单', value: kept + ' 单', ok: enoughSales },
        { label: '投放费用', value: budget + ' 元', ok: withinBudget },
        { label: '贡献毛益', value: number.format(contribution) + ' 元', ok: enoughMargin }
      ],
      feedback: (issues.length ? issues.join('。') + '。' : '三项约束均达到。') + summary
    };
  }

  function geometry(width, height) {
    const side = Math.max(9, Math.min(width * .032, 27));
    const gap = Math.max(7, width * .014);
    const cardWidth = (width - 2 * side - gap) / 2;
    const cardHeight = Math.max(61, Math.min(116, height * .228));
    return { side, gap, cardWidth, cardHeight, cardY: height * .117 };
  }

  function panel(ctx, x, y, w, h, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function label(ctx, value, x, y, size, normal = '#eefcff', weight = 600, align = 'left') {
    ctx.fillStyle = normal;
    ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function draw(ctx, frame) {
    const { width, height, inputs, progress, scenarioIndex } = frame;
    const result = frame.result || simulate(frame);
    const narrow = width < 580;
    const column = geometry(width, height);
    const { side, gap, cardWidth, cardHeight, cardY } = column;
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#101a32');
    gradient.addColorStop(.56, '#0e243a');
    gradient.addColorStop(1, '#19243a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#70b4d319';
    const grid = narrow ? 14 : 19;
    for (let x = grid; x < width; x += grid) {
      for (let y = grid; y < height; y += grid) ctx.fillRect(x, y, 1, 1);
    }

    label(ctx, '双渠道运营台', side, cardY / 2, narrow ? 16 : 22, '#f0faff', 700);
    label(ctx, scenarioIndex === 0 ? '首批 · 常规流量' : '复验 · 渠道变化', width - side, cardY / 2, narrow ? 10 : 14, '#b5d4df', 600, 'right');

    waves[scenarioIndex].forEach((rates, i) => {
      const x = side + i * (cardWidth + gap);
      const color = channelColors[i];
      panel(ctx, x, cardY, cardWidth, cardHeight, 10, '#152b41', i ? '#795d43' : '#36706c');
      panel(ctx, x + 9, cardY + 9, 4, cardHeight - 18, 2, color);
      label(ctx, channelNames[i], x + 20, cardY + cardHeight * .23, narrow ? 13 : 17, color, 700);
      const allocation = i === 0 ? inputs.share : 100 - inputs.share;
      label(ctx, allocation + '%', x + cardWidth - 9, cardY + cardHeight * .23, narrow ? 15 : 21, '#f5f8fc', 700, 'right');
      const clickRate = (rates.ctr * 100).toFixed(1).replace(/\.0$/, '') + '%';
      label(ctx, `点击 ${clickRate} · 退款 ${Math.round(rates.refund * 100)}%`, x + 20, cardY + cardHeight * .52, narrow ? 10 : 14, '#b7cbd9');
      label(ctx, '点此主投，设为 75%', x + 20, cardY + cardHeight * .79, narrow ? 10 : 12, '#94adc0');
    });

    const flowTop = cardY + cardHeight + (height * (narrow ? .105 : .12));
    const flowHeight = Math.max(52, Math.min(114, height * .235));
    const stageGap = narrow ? 4 : Math.min(17, width * .02);
    const stageWidth = (width - side * 2 - stageGap * 4) / 5;
    const active = Math.min(4, Math.floor(progress * 5));
    const ready = progress > 0;
    const columns = ['impressions','clicks','orders','refunds','kept'];
    const ys = flowTop - height * .045;
    const flowText = progress >= 1 ? '本批已结算' : ready ? `回放 · ${stages[active]}` : '开始后查看每一步结果';
    label(ctx, flowText, side, ys, narrow ? 11 : 15, '#c5d6ec');

    ctx.lineWidth = narrow ? 1.4 : 2;
    ctx.strokeStyle = '#71c7d3a8';
    ctx.beginPath();
    ctx.moveTo(side + stageWidth * .5, flowTop + flowHeight * .53);
    ctx.lineTo(width - side - stageWidth * .5, flowTop + flowHeight * .53);
    ctx.stroke();

    stages.forEach((stage, i) => {
      const x = side + i * (stageWidth + stageGap);
      const current = ready && i === active;
      const done = ready && i <= active;
      const edge = current ? '#74eadb' : '#3e576c';
      panel(ctx, x, flowTop, stageWidth, flowHeight, 9, current ? '#204255' : '#172e49', edge);
      label(ctx, stage, x + stageWidth / 2, flowTop + flowHeight * .24, narrow ? 10 : 15, '#cfe3ea', 700, 'center');
      label(ctx, done ? number.format(result.totals[i]) : '·', x + stageWidth / 2, flowTop + flowHeight * .54, narrow ? 14 : 26, done ? '#f0ffff' : '#7593a7', 700, 'center');
      const stageValue = result.totals[i];
      if (done && stageValue > 0) {
        const barWidth = stageWidth - (narrow ? 10 : 17);
        const ratio = result.channels[0][columns[i]] / stageValue;
        if (ratio > 0) panel(ctx, x + (stageWidth - barWidth) / 2, flowTop + flowHeight * .81, barWidth * ratio, 4, 1, channelColors[0]);
        if (ratio < 1) panel(ctx, x + (stageWidth - barWidth) / 2 + barWidth * ratio, flowTop + flowHeight * .81, barWidth * (1 - ratio), 4, 1, channelColors[1]);
      }
    });

    if (ready && progress < .999) {
      const dx = side + stageWidth * .5 + progress * (width - side * 2 - stageWidth);
      ctx.beginPath();
      ctx.arc(dx, flowTop - (narrow ? 4 : 8), narrow ? 2 : 3.8, 0, 2 * Math.PI);
      ctx.fillStyle = '#80ffea';
      ctx.fill();
    }

    const summaryTop = flowTop + flowHeight + height * .07;
    const summaryHeight = Math.max(34, height - summaryTop - (narrow ? 9 : 15));
    panel(ctx, side, summaryTop, width - side * 2, summaryHeight, 9, '#103047', '#487488');
    const calc = progress >= .82;
    label(ctx, '本批贡献毛益', side + 10, summaryTop + summaryHeight * .28, narrow ? 10 : 14, '#c4d9e6');
    label(ctx, calc ? number.format(result.contribution) + ' 元' : '待结算', side + 10, summaryTop + summaryHeight * .72, narrow ? 16 : 27, '#8ff2dd', 700);
    label(ctx, '备货 ' + inputs.stock + ' 件', width - side - 10, summaryTop + summaryHeight * .28, narrow ? 10 : 14, '#c4d9e6', 600, 'right');
    label(ctx, calc ? `未发 ${result.unused} 件 · 缺货 ${result.missed} 单` : '投放 ' + inputs.budget + ' 元', width - side - 10, summaryTop + summaryHeight * .72, narrow ? 10 : 14, '#dee9f2', 600, 'right');
  }

  function pick({ x, y, width, height }) {
    const { side, gap, cardWidth, cardHeight, cardY } = geometry(width, height);
    if (y < cardY || y > cardY + cardHeight) return null;
    if (x >= side && x <= side + cardWidth) return { share: 75 };
    if (x >= side + cardWidth + gap && x <= width - side) return { share: 25 };
    return null;
  }

  window.WeduCareerCases ||= {};
  window.WeduCareerCases.commerce = {
    title: '流量涨了，毛益怎么跌了？',
    subject: '电子商务',
    code: '730701',
    level: 'secondary-voc',
    description: '分配投放、预算和备货，回放双渠道流量漏斗，再用变化后的流量复验。',
    sources: [
      { label: '教育部 · 中职电子商务专业教学标准', url: 'https://www.moe.gov.cn/jyb_xwfb/moe_2082/siju/zyjyycrjys/zyjygjjxbztx/17zt06_bznr/bznr_zyjyzyjxbz/zyjyzyjxbz_zz/zz_cjsmdl/cjsmdl_dzswl/202502/P020250207457714575190.pdf' }
    ],
    note: '数据为课堂合成。曝光按千次曝光成本计算，订单按两渠道意向比例分配，同批最多发出备货数量。每单留存订单在扣除商品与发货成本后计34元，再扣本批投放费、每退款单9元处理费和每件余货3元占用费，得到课堂模型的贡献毛益。模型未计固定成本及其他费用。',
    controls: [
      { key: 'budget', label: '投放总预算', type: 'range', min: 140, max: 260, step: 20, unit: '元' },
      { key: 'share', label: '店铺定向占比', type: 'range', min: 0, max: 100, step: 5, unit: '%' },
      { key: 'stock', label: '本批备货', type: 'range', min: 48, max: 80, step: 8, unit: '件' }
    ],
    scenarios: [
      {
        title: '常规投放',
        brief: '你是店铺运营助理。两渠道可以购买曝光，备货决定本批最多能发出多少。请兼顾留存订单与毛益。',
        limits: ['投放不超过 220 元', '留存至少 56 单', '贡献毛益至少 1,650 元'],
        defaults: { budget: 220, share: 25, stock: 64 },
        prediction: {
          question: '只增加曝光量，贡献毛益一定会变好吗？',
          options: ['会，看到商品的人越多就越赚钱', '不一定，还要看订单留存和投放、退款成本']
        },
        verification: {
          question: '为什么看到更多曝光之后，仍需检查贡献毛益？',
          options: ['曝光量可直接当作收入', '部分订单会退款，同时还会发生投放和持货成本', '订单发出后就再也不用核对'],
          answer: 1,
          feedback: '对照漏斗末端的留存订单，再扣除投放、退款和备货占用费用，才得到本批毛益。',
          retry: '先从订单中扣掉看到的退款单，再看结算区计入了哪些费用。'
        }
      },
      {
        title: '渠道条件改变',
        brief: '上轮的常用方案把更多预算给店铺定向。这批定向流量成本、退款率上升，短视频流量表现改善。请重做分配。',
        limits: ['投放不超过 200 元', '留存至少 56 单', '贡献毛益至少 1,650 元'],
        defaults: { budget: 140, share: 75, stock: 64 },
        prediction: {
          question: '上批多投店铺定向，这批照搬会怎样？',
          options: ['渠道名称没变，可以直接照搬', '渠道数据变了，需重新回放比较']
        },
        verification: {
          question: '下批再发生渠道变化时，哪种复验最能解释渠道配置的影响？',
          options: ['只比较两个方案的总曝光', '固定预算及备货，只改渠道占比，再比较留存和毛益', '同时改变预算、备货和分配，把所有差值都算成渠道影响'],
          answer: 1,
          feedback: '固定总预算和备货，只改渠道占比。再对照两个漏斗的留存单与费用，可以解释配置为什么要换。',
          retry: '这次要比较投放分配。先把与分配无关的两项输入固定。'
        }
      }
    ],
    duration: 6,
    simulate,
    draw,
    pick
  };
})();

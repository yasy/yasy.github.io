(() => {
  'use strict';

  const groups = [
    { id: 'leaf', code: 'A', title: '带叶植株组', setup: '叶面无水滴 · 盆土隔离', color: '#146252', droplets: 11 },
    { id: 'empty', code: 'B', title: '空袋组', setup: '袋中无叶片和盆土', color: '#205975', droplets: 0 },
    { id: 'soil', code: 'C', title: '植株与盆土组', setup: '枝叶和盆土都接触袋内空气', color: '#864321', droplets: 15 }
  ];

  function rectangle(ctx, x, y, width, height, radius, fill, border) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (border) {
      ctx.strokeStyle = border;
      ctx.stroke();
    }
  }

  function label(ctx, value, x, y, options = {}) {
    const { size = 19, color = '#184439', weight = 400, align = 'left' } = options;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function leaf(ctx, x, y, length, tip, angle, dark) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const green = ctx.createLinearGradient(0, -tip, length, tip);
    green.addColorStop(0, dark ? '#287a51' : '#308456');
    green.addColorStop(.72, dark ? '#65aa4b' : '#6fba54');
    green.addColorStop(1, '#9fca66');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(length * .21, -tip, length * .78, -tip * .91, length, -3);
    ctx.bezierCurveTo(length * .74, tip * .71, length * .21, tip * 1.09, 0, 0);
    ctx.fillStyle = green;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#c4da8e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(length / 2, 7, length - 6, -2);
    for (const fraction of [.27, .48, .65, .8]) {
      const position = length * fraction;
      const span = tip * (.84 - fraction * .54);
      ctx.moveTo(position, 3);
      ctx.lineTo(position + 10, 3 - span);
      ctx.moveTo(position, 3);
      ctx.lineTo(position + 6, span * .66);
    }
    ctx.stroke();
    ctx.restore();
  }

  function plant(ctx, x, y, soilIsolated) {
    const terracotta = ctx.createLinearGradient(x - 65, 0, x + 65, 0);
    terracotta.addColorStop(0, '#a34c32');
    terracotta.addColorStop(.6, '#d17a59');
    terracotta.addColorStop(1, '#ad5035');
    ctx.beginPath();
    ctx.moveTo(x - 60, y);
    ctx.lineTo(x + 60, y);
    ctx.quadraticCurveTo(x + 52, y + 31, x + 44, y + 49);
    ctx.quadraticCurveTo(x, y + 62, x - 44, y + 49);
    ctx.closePath();
    ctx.fillStyle = terracotta;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, 64, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = soilIsolated ? '#c3dfc8' : '#674a36';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = soilIsolated ? '#698c76' : '#a24d39';
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#477852';
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.bezierCurveTo(x - 5, y - 34, x + 8, y - 83, x - 4, y - 137);
    ctx.stroke();
    leaf(ctx, x - 3, y - 35, 58, 21, -.27, true);
    leaf(ctx, x - 1, y - 50, 62, 24, -2.74, false);
    leaf(ctx, x, y - 72, 68, 23, -.41, false);
    leaf(ctx, x + 3, y - 94, 57, 24, -2.55, true);
    leaf(ctx, x + 1, y - 119, 52, 20, -.79, true);
    leaf(ctx, x - 3, y - 136, 40, 16, -1.96, false);
  }

  function bagShape(ctx, x, y) {
    ctx.beginPath();
    ctx.moveTo(x + 32, y + 12);
    ctx.quadraticCurveTo(x + 85, y - 2, x + 177, y + 10);
    ctx.quadraticCurveTo(x + 202, y + 13, x + 204, y + 37);
    ctx.lineTo(x + 208, y + 219);
    ctx.quadraticCurveTo(x + 207, y + 242, x + 187, y + 246);
    ctx.quadraticCurveTo(x + 110, y + 257, x + 23, y + 245);
    ctx.quadraticCurveTo(x + 7, y + 241, x + 8, y + 220);
    ctx.lineTo(x + 10, y + 38);
    ctx.quadraticCurveTo(x + 10, y + 19, x + 32, y + 12);
    ctx.closePath();
  }

  function droplet(ctx, x, y, radius) {
    const water = ctx.createLinearGradient(x, y - radius, x + radius, y + radius);
    water.addColorStop(0, '#fbffffe8');
    water.addColorStop(.43, '#acd9e2ea');
    water.addColorStop(1, '#59a4b6ec');
    ctx.beginPath();
    ctx.moveTo(x, y - radius * 1.07);
    ctx.quadraticCurveTo(x + radius * 1.43, y + radius * .7, x + .1, y + radius);
    ctx.quadraticCurveTo(x - radius * 1.4, y + radius * .73, x, y - radius * 1.07);
    ctx.fillStyle = water;
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#3f8899c9';
    ctx.stroke();
  }

  function sample(ctx, group, x, state, selected) {
    const y = 91;
    ctx.save();
    ctx.lineWidth = selected ? 3.5 : 1.5;
    rectangle(ctx, x, y, 296, 408, 23, selected ? '#fcfdf2' : '#edf6e8', selected ? group.color : '#a5c4a8');
    rectangle(ctx, x + 18, y + 17, 38, 36, 13, group.color);
    label(ctx, group.code, x + 37, y + 35, { size: 20, color: '#fff', weight: 700, align: 'center' });
    label(ctx, group.title, x + 67, y + 36, { size: 24, weight: 700 });

    const bagX = x + 38;
    const bagY = y + 63;
    const air = ctx.createLinearGradient(bagX, 0, bagX + 212, 0);
    air.addColorStop(0, '#9ac7c453');
    air.addColorStop(.36, '#e5f8e83a');
    air.addColorStop(.72, '#c7e6d536');
    air.addColorStop(1, '#a3c7bf70');
    bagShape(ctx, bagX, bagY);
    ctx.fillStyle = air;
    ctx.fill();

    ctx.fillStyle = '#52765a20';
    ctx.beginPath();
    ctx.ellipse(x + 148, y + 304, 83, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    if (group.id !== 'empty') plant(ctx, x + 149, y + 244, group.id === 'leaf');

    bagShape(ctx, bagX, bagY);
    ctx.lineWidth = 2.7;
    ctx.strokeStyle = '#7ba89e';
    ctx.stroke();
    ctx.strokeStyle = '#b2d1bc';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bagX + 24, bagY + 35);
    ctx.lineTo(bagX + 18, bagY + 225);
    ctx.lineTo(bagX + 39, bagY + 239);
    ctx.moveTo(bagX + 184, bagY + 25);
    ctx.lineTo(bagX + 195, bagY + 221);
    ctx.lineTo(bagX + 174, bagY + 239);
    ctx.stroke();
    ctx.strokeStyle = '#ffffffba';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bagX + 31, bagY + 34);
    ctx.lineTo(bagX + 27, bagY + 115);
    ctx.moveTo(bagX + 178, bagY + 187);
    ctx.lineTo(bagX + 179, bagY + 215);
    ctx.stroke();

    if (state === 'later') {
      const positions = [[28, 47], [177, 62], [67, 53], [120, 37], [45, 84], [185, 98], [32, 116], [171, 136], [43, 152], [174, 175], [57, 191], [114, 64], [91, 31], [154, 45], [190, 201]];
      positions.slice(0, group.droplets).forEach(([px, py], index) => {
        droplet(ctx, bagX + px, bagY + py, 4.8 + (index % 4) * 1.25);
      });
    }
    label(ctx, group.setup, x + 148, y + 332, { size: 18, color: '#456556', align: 'center' });
    const status = !state ? '待观察' : state === 'start' ? '开始时 · 袋壁干燥' : group.droplets ? '稍后 · 袋壁有水珠' : '稍后 · 无可见水珠';
    rectangle(ctx, x + 18, y + 351, 260, 40, 12, state ? group.color : '#ddeae0');
    label(ctx, status, x + 148, y + 372, { size: 21, weight: 700, color: state ? '#fff' : '#446456', align: 'center' });
    ctx.restore();
  }

  function draw(ctx, { width, height, evidenceId, activityId, observedActivities = {} }) {
    ctx.save();
    ctx.scale(width / 1000, height / 562.5);
    const background = ctx.createLinearGradient(0, 0, 0, 563);
    background.addColorStop(0, '#103c35');
    background.addColorStop(.64, '#275e4c');
    background.addColorStop(1, '#426852');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1000, 563);
    const wash = ctx.createRadialGradient(520, 130, 0, 520, 130, 490);
    wash.addColorStop(0, '#cfe6a82b');
    wash.addColorStop(1, '#cfe6a800');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1000, 563);
    label(ctx, '植物蒸腾对照实验', 32, 43, { size: 30, color: '#f8fff1', weight: 700 });
    rectangle(ctx, 753, 22, 215, 43, 12, '#dbe8c724');
    label(ctx, '模拟观察记录', 860, 44, { size: 21, color: '#f2ffe6', align: 'center' });
    groups.forEach((group, index) => {
      const selected = group.id === evidenceId;
      sample(ctx, group, 32 + index * 320, selected ? activityId : observedActivities[group.id], selected);
    });
    label(ctx, '同种透明袋，环境与起始湿度相同。水珠数量为示意。', 32, 533, { size: 20, color: '#edf9e8' });
    ctx.restore();
  }

  function comparisonActivities(later) {
    return {
      prompt: '分别观察两个时间点，再把这组记录选作证据。',
      choices: [
        { id: 'start', text: '开始时', readout: '袋内壁干燥，未见水珠。' },
        { id: 'later', text: '一段时间后', readout: later }
      ],
      required: ['start', 'later']
    };
  }

  window.WeduReadingLesson = {
    lesson: '植物的蒸腾作用',
    context: '初中七年级下册 · 生物学',
    title: '袋子里的水珠是叶片送出来的吗？',
    statement: '三组密闭观察袋环境与起始空气湿度相同。分别观察袋壁，再判断哪两组对照能支持植株蒸腾的解释。水珠数量为示意。',
    theme: 'biology',
    sceneTitle: '植物蒸腾观察台',
    sceneTag: '模拟观察',
    quoteSource: '虚拟对照记录',
    sources: [
      { label: '人教社 · 生物学新教材介绍', url: 'https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240914_1995532.html' },
      { label: '美国地质调查局 · 蒸腾与蒸发', url: 'https://www.usgs.gov/media/images/evapotranspiration-sum-plant-transpiration-and-evaporation' },
      { label: 'OpenStax · 植物蒸腾', url: 'https://openstax.org/books/biology-2e/pages/30-5-transport-of-water-and-solutes-in-plants' }
    ],
    prediction: {
      prompt: '小禾看见盆栽外的透明袋内壁有水珠，说一定是叶片送出来的。只看这一袋，你会怎么判断？',
      options: [
        { id: 'leaf', text: '水珠一定只来自叶片。' },
        { id: 'soil', text: '水珠一定只来自盆土。' },
        { id: 'unclear', text: '还要比较不同组，才好判断。' }
      ],
      placeholder: '我这样想，因为……'
    },
    evidence: {
      title: '观察现象，选对照证据',
      observationLabel: '实验条件',
      prompt: '记录每组袋壁在两个时间点的表现。找一对能比较叶片作用的证据，再看看为什么只用第三组容易误判。',
      items: [
        {
          id: 'leaf',
          title: 'A · 带叶植株组',
          quote: '袋内有带叶植株，叶面起初没有水滴，盆土与袋内空气隔开。',
          observation: 'A 组的光照、温度、袋子规格和起始空气湿度与 B 组相同。',
          thinking: '这个条件隔开了盆土的水汽。还需要哪组记录，才能判断水珠与植株的地上部分有关？',
          sceneCaption: 'A 组带叶盆栽的土面有隔离层，袋内壁在不同时间点显示对应的模拟观察结果。',
          activity: comparisonActivities('袋内壁出现水珠。')
        },
        {
          id: 'empty',
          title: 'B · 空袋组',
          quote: '空袋放在与 A 组相同的环境中。',
          observation: 'B 组的袋内没有叶片或盆土，起始袋壁和 A 组一样干燥。',
          thinking: '把这组与 A 组在同一个时间点的现象放在一起，判断水珠与哪项条件有关。',
          sceneCaption: 'B 组观察袋与 A 组相同，袋内没有叶片和盆土。切换时间可以观察袋壁。',
          activity: comparisonActivities('袋内壁仍未出现可见的水珠。')
        },
        {
          id: 'soil',
          title: 'C · 植株与盆土',
          quote: '袋中有带叶植株，盆土也接触袋内空气。',
          observation: '植株地上部分和盆土都可能给袋内空气增加水蒸气。',
          thinking: '即使袋内壁出现水珠，也要另外做对照，才能区分这些来源。',
          sceneCaption: 'C 组中带叶盆栽的土面裸露。盆土散出的水蒸气也能进入袋内空气。',
          activity: comparisonActivities('袋内壁出现水珠。')
        }
      ],
      requiredGroups: [
        { ids: ['leaf'], hint: '补看 A 组，记录盆土已隔离时袋壁怎样变化。' },
        { ids: ['empty'], hint: '补看同环境的空袋 B，和 A 组的相同时间点比较。' },
        { ids: ['soil'], hint: '补看 C 组，找出植株的枝叶与盆土两类来源为何难以区分。' }
      ],
      solution: 'A 组隔开盆土后出现水珠，B 空袋没有可见水珠。这支持植株地上部分释放水蒸气，随后在袋壁凝结。叶片是蒸腾的主要部位，这组对照没有把叶与茎分开。C 组还有盆土蒸发的可能，要分辨来源还需另作对照。'
    },
    writing: {
      prompt: '写两三句话回答小禾。用 A、B 的记录解释水珠怎样形成，再说单看 C 组为什么还不能分辨水汽的来源。',
      placeholder: 'A 组……，B 组……，这支持……。C 组的条件中还有……',
      model: '隔开盆土的 A 组后来出现水珠，同环境的 B 空袋没有可见水珠。这支持枝叶释放水蒸气，水蒸气在袋壁凝结。C 组还有盆土蒸发的可能，单看这一组无法判断水珠的来源。',
      criteria: [
        '把 A、B 放在相同时间点比较，写出两组各自的表现。',
        '区分枝叶释放水蒸气和袋壁凝结两个过程。',
        '指出 C 组还有盆土蒸发这条可能的水汽来源。'
      ]
    },
    transfer: {
      passage: '两盆大小相近的豆苗罩在相同的透明袋里，土壤都已隔离，起始时两袋内壁都干燥。甲组光照较强，附近空气也较暖；乙组光照较弱，附近空气也较凉。一段时间后，甲袋的内壁可见水珠更多。',
      question: '同学把甲袋水珠较多归因为光照更强。根据这组模拟记录，你会怎样回应？哪条记录最能支持你的判断？',
      options: [
        { id: 'light', text: '光照更强是水珠较多的唯一原因。', feedback: '回看甲、乙两组的条件。除了光照，温度也发生了变化。' },
        { id: 'confound', text: '光照和温度同时变了，要在相同温度下再比较光照。', feedback: '你找到了同时变化的条件。把温度控制一致，才便于判断光照差异的作用。' },
        { id: 'drop-rate', text: '数一数水珠，就能算出两组准确的蒸腾速率。', feedback: '水珠可能大小不同，袋内还可能有尚未凝结的水蒸气。要估计速率，需要另外设计测量。' }
      ],
      correct: 'confound',
      evidence: [
        { id: 'same-start', text: '起始时两袋内壁都干燥。', feedback: '这说明起始袋壁状态相同。再找出比较中一起变化的条件。' },
        { id: 'both', text: '甲组光照强且空气较暖，乙组光照弱且空气较凉。', feedback: '这句话直接给出了光照和温度两项差异。' },
        { id: 'outcome', text: '后来甲袋内壁的可见水珠更多。', feedback: '这是观察到的结果。还需要查条件记录，才能判断证据是否足够。' }
      ],
      correctEvidence: 'both',
      closing: '做对照时先看两组哪些条件相同、哪些条件不同，再用现象支持范围明确的解释。'
    },
    draw
  };
})();

(() => {
  'use strict';

  const paper = '#f0e6cf';
  const outline = '#264943';
  const frame = { width: 1000, height: 530 };
  let landscape;

  function seededRandom(initial) {
    let seed = initial;
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function path(ctx, points, fill, stroke, width = 1) {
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

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function cloudyMountain(ctx, base, peaks, color) {
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (const [x1, y1, x2, y2, x3, y3] of peaks) ctx.bezierCurveTo(x1, y1, x2, y2, x3, y3);
    ctx.lineTo(frame.width, base);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function river(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, 342);
    ctx.bezierCurveTo(62, 321, 116, 339, 192, 351);
    ctx.bezierCurveTo(261, 365, 269, 306, 354, 306);
    ctx.bezierCurveTo(411, 304, 437, 282, 506, 290);
    ctx.bezierCurveTo(450, 307, 422, 324, 368, 327);
    ctx.bezierCurveTo(288, 334, 307, 394, 224, 413);
    ctx.bezierCurveTo(131, 433, 77, 476, 0, 470);
    ctx.closePath();
  }

  function peach(ctx, x, y, scale, variation) {
    const random = seededRandom(variation);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ellipse(ctx, 4, 2, 27, 6, '#35524836');
    path(ctx, [[-4, 2], [-2, -19], [2, -44], [6, -57]], null, '#60594a', 4.1);
    path(ctx, [[0, -26], [-8, -37], [-23, -43]], null, '#786053', 2.1);
    path(ctx, [[2, -37], [19, -44], [29, -54]], null, '#786053', 2.1);
    path(ctx, [[-1, -32], [-19, -51], [-15, -61]], null, '#786053', 1.6);
    const buds = [
      { x: -26, y: -44, size: 14 }, { x: -14, y: -58, size: 15 }, { x: 3, y: -59, size: 16 },
      { x: 16, y: -51, size: 15 }, { x: 28, y: -46, size: 12 }, { x: -11, y: -36, size: 11 }
    ];
    const colors = ['#efd5c7', '#e0a7a7', '#e7bbad', '#f1ccc0', '#c88492', '#efddd0'];
    for (const bud of buds) {
      for (let dot = 0; dot < 16; dot++) {
        const angle = random() * Math.PI * 2;
        const radius = Math.sqrt(random()) * bud.size;
        const size = 2.2 + random() * 4.2;
        ellipse(ctx, bud.x + Math.cos(angle) * radius, bud.y + Math.sin(angle) * radius * .62,
          size, size * .75, colors[Math.floor(random() * colors.length)]);
      }
    }
    ctx.restore();
  }

  function house(ctx, x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ellipse(ctx, 4, 23, 30, 7, '#394d4041');
    path(ctx, [[-22, -6], [24, -6], [24, 20], [-22, 20]], '#e7d8b8');
    path(ctx, [[24, -6], [35, -12], [35, 14], [24, 20]], '#c8b695');
    path(ctx, [[-29, -4], [-24, -9], [-5, -28], [27, -24], [33, -18], [42, -10], [24, -5]], '#314c49');
    path(ctx, [[-29, -4], [-2, -27], [26, -7]], null, '#6e8a77', 1.5);
    path(ctx, [[-15, -8], [27, -10], [38, -12]], null, '#182f2d', 1.6);
    path(ctx, [[-6, 20], [-6, 2], [4, 2], [4, 20]], '#806846');
    path(ctx, [[12, 2], [19, 2], [19, 9], [12, 9]], '#829884');
    ctx.restore();
  }

  function field(ctx, rows, colors) {
    for (let index = 0; index < rows.length - 1; index++) {
      path(ctx, [...rows[index], ...rows[index + 1].slice().reverse()], colors[index % colors.length], '#c2b585', 1.2);
      const [left, right] = rows[index];
      const [nextLeft, nextRight] = rows[index + 1];
      for (let tile = 1; tile < 8; tile++) {
        const t = tile / 8;
        path(ctx, [left.map((value, axis) => value * (1 - t) + right[axis] * t),
          nextLeft.map((value, axis) => value * (1 - t) + nextRight[axis] * t)], null, '#536a44a8', 1.1);
      }
    }
  }

  function paintLandscape(ctx) {
    const { width, height } = frame;
    const sky = ctx.createLinearGradient(0, 0, width * .55, height);
    sky.addColorStop(0, '#ecedda');
    sky.addColorStop(.63, '#e1e8d6');
    sky.addColorStop(1, '#cad8c0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);
    ellipse(ctx, 780, 106, 46, 46, '#f5e5c2');
    ellipse(ctx, 779, 106, 62, 61, '#f7edd32c');

    cloudyMountain(ctx, 280, [
      [51, 251, 102, 153, 161, 154], [193, 151, 223, 202, 257, 184],
      [294, 169, 309, 113, 355, 122], [385, 129, 415, 208, 477, 196],
      [513, 182, 565, 135, 604, 136], [667, 139, 687, 195, 736, 190],
      [816, 179, 840, 118, 893, 128], [926, 137, 929, 171, 1000, 184]
    ], '#aebfac');
    cloudyMountain(ctx, 316, [
      [53, 284, 77, 216, 142, 216], [188, 215, 221, 253, 276, 240],
      [321, 232, 343, 190, 387, 188], [458, 185, 481, 228, 532, 218],
      [560, 212, 606, 176, 645, 180], [704, 190, 703, 229, 770, 225],
      [841, 222, 827, 185, 893, 175], [931, 166, 971, 206, 1000, 208]
    ], '#7f9d90');
    cloudyMountain(ctx, 376, [
      [100, 366, 117, 303, 205, 299], [302, 298, 381, 281, 447, 292],
      [567, 330, 617, 225, 723, 227], [806, 227, 890, 230, 1000, 266]
    ], '#8da68a');

    const meadow = ctx.createLinearGradient(0, 280, 0, 530);
    meadow.addColorStop(0, '#b3c29d');
    meadow.addColorStop(1, '#738d6f');
    ctx.fillStyle = meadow;
    ctx.beginPath();
    ctx.moveTo(0, 301);
    ctx.bezierCurveTo(131, 267, 251, 325, 340, 326);
    ctx.bezierCurveTo(429, 327, 536, 291, 629, 255);
    ctx.bezierCurveTo(748, 209, 878, 235, 1000, 270);
    ctx.lineTo(1000, 530);
    ctx.lineTo(0, 530);
    ctx.closePath();
    ctx.fill();
    const random = seededRandom(42);
    for (let fleck = 0; fleck < 420; fleck++) {
      const x = random() * width;
      const y = 300 + random() * 228;
      if (x > 637 && y < 425) continue;
      ellipse(ctx, x, y, 1 + random() * 5, .55 + random() * 1.15, fleck % 3 ? '#e4e7ba38' : '#253f3824');
    }

    const water = ctx.createLinearGradient(0, 482, 486, 268);
    water.addColorStop(0, '#537f82');
    water.addColorStop(.54, '#7faba6');
    water.addColorStop(1, '#9bbfb0');
    river(ctx);
    ctx.fillStyle = water;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let shimmer = 0; shimmer < 240; shimmer++) {
      const x = random() * 530;
      const y = 271 + random() * 235;
      const length = 3 + random() * 23;
      const color = shimmer % 3 ? '#e2eee378' : '#315a5d4c';
      path(ctx, [[x, y], [x + length, y - 1]], null, color, .55 + random() * .65);
    }
    ctx.restore();
    river(ctx);
    ctx.strokeStyle = '#d9dcc08f';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(548, 294);
    ctx.bezierCurveTo(644, 317, 660, 287, 731, 296);
    ctx.bezierCurveTo(805, 303, 858, 359, 953, 356);
    ctx.strokeStyle = '#decfa7';
    ctx.lineWidth = 12;
    ctx.stroke();
    field(ctx, [
      [[679, 333], [844, 355]], [[649, 350], [818, 373]], [[620, 369], [792, 395]],
      [[600, 390], [763, 419]], [[578, 414], [734, 444]]
    ], ['#9ca971', '#849a65', '#adad76']);
    field(ctx, [
      [[881, 372], [1000, 385]], [[857, 394], [1000, 410]], [[831, 415], [1000, 433]], [[802, 441], [1000, 463]]
    ], ['#9aaa76', '#b0ae7a', '#80976a']);

    [[656, 283, .63], [711, 257, .67], [760, 271, .9], [823, 269, .69], [883, 296, .91],
      [924, 278, .69], [803, 317, 1.07], [906, 338, .93]].forEach(([x, y, scale]) => house(ctx, x, y, scale));
    const mountain = ctx.createLinearGradient(465, 125, 601, 343);
    mountain.addColorStop(0, '#668779');
    mountain.addColorStop(1, '#2e5b51');
    path(ctx, [[365, 304], [407, 273], [419, 196], [450, 163], [467, 111], [498, 139],
      [525, 125], [558, 162], [582, 166], [615, 224], [610, 266], [636, 314], [574, 335],
      [532, 310], [479, 321], [415, 319]], mountain);
    path(ctx, [[421, 258], [455, 206], [466, 140], [471, 126], [479, 172], [457, 227],
      [451, 271], [422, 297]], '#b3b79238');
    path(ctx, [[535, 150], [532, 206], [556, 221], [546, 263], [560, 287], [547, 315],
      [591, 307], [572, 253], [586, 222], [556, 182]], '#3e675c');
    path(ctx, [[385, 306], [414, 286], [436, 298], [457, 283], [479, 302], [471, 317]], '#77957a');
    ctx.beginPath();
    ctx.moveTo(509, 310);
    ctx.quadraticCurveTo(497, 292, 513, 265);
    ctx.quadraticCurveTo(525, 245, 536, 266);
    ctx.quadraticCurveTo(547, 294, 535, 314);
    ctx.closePath();
    ctx.fillStyle = '#192e2a';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(520, 306);
    ctx.quadraticCurveTo(516, 277, 528, 267);
    ctx.quadraticCurveTo(539, 286, 531, 307);
    ctx.closePath();
    ctx.fillStyle = '#e9d19a';
    ctx.fill();
    path(ctx, [[509, 309], [518, 297], [529, 297], [540, 311], [551, 325], [528, 329]], '#c5b988');

    [[34, 329, 1.14], [87, 321, .84], [150, 331, 1.23], [221, 349, .88], [293, 327, .82], [347, 302, .72],
      [392, 297, .66], [668, 297, .58], [955, 326, .81], [194, 461, 1.28], [241, 450, .84],
      [324, 432, 1.15], [388, 403, .83], [95, 516, 1.48], [568, 477, 1.34], [946, 507, 1.52],
      [992, 474, 1.17]].forEach(([x, y, scale], index) => peach(ctx, x, y, scale, 180 + index * 63));

    const shade = ctx.createLinearGradient(0, 440, 0, 530);
    shade.addColorStop(0, '#16322e00');
    shade.addColorStop(1, '#16322e48');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 440, width, 90);
    for (let dot = 0; dot < 4600; dot++) {
      const x = random() * width;
      const y = random() * height;
      ctx.fillStyle = dot % 2 === 0 ? '#f5eee820' : '#2b44310d';
      ctx.fillRect(x, y, .8 + random() * 1.1, .8);
    }
    ctx.strokeStyle = '#fff3dc68';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);
  }

  function boat(ctx, x, y, scale, mirror = false) {
    ellipse(ctx, x + 4, y + 7, 25 * scale, 5 * scale, '#183e4454');
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mirror ? -scale : scale, scale);
    path(ctx, [[-28, -3], [-16, 6], [13, 6], [27, -4], [5, 0]], '#573d31');
    path(ctx, [[-27, -3], [-14, 2], [8, 3], [26, -4]], null, '#c1985d', 2);
    path(ctx, [[-9, 0], [-5, -10], [7, -11], [14, 0]], '#c6a36a');
    path(ctx, [[-17, -1], [-19, -10], [-14, -17], [-10, -8], [-12, 0]], '#354b48');
    path(ctx, [[-24, -13], [-11, -14], [-17, -19]], '#c8ae77');
    path(ctx, [[-15, -9], [-27, 12]], null, '#c4b081', 1.6);
    ctx.restore();
  }

  const firstRoute = [[39, 418], [115, 411], [191, 386], [244, 363], [286, 354], [331, 327],
    [380, 314], [433, 305], [470, 313], [524, 304], [578, 297], [634, 295], [700, 292]];
  const retrace = [[46, 414], [103, 407], [164, 388], [209, 367], [264, 367], [299, 352], [321, 331], [368, 321]];
  const marks = [[421, 321], [343, 343], [274, 374], [174, 403]];

  function route(ctx, points, color, dotted = false) {
    ctx.setLineDash(dotted ? [8, 10] : []);
    path(ctx, points, null, '#f7efceae', 7);
    path(ctx, points, null, color, 3.6);
    ctx.setLineDash([]);
    const [endX, endY] = points.at(-1);
    const [beforeX, beforeY] = points.at(-2);
    const angle = Math.atan2(endY - beforeY, endX - beforeX);
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(angle);
    path(ctx, [[6, 0], [-8, -6], [-5, 0], [-8, 6]], color);
    ctx.restore();
  }

  function pin(ctx, x, y) {
    ellipse(ctx, x, y, 11, 11, '#f5ead5');
    ellipse(ctx, x, y, 7.5, 7.5, '#a9515a');
    ellipse(ctx, x, y, 2.6, 2.6, '#fdf2d3');
  }

  function caption(ctx, text, x, y, tint, width, height) {
    const fontSize = Math.max(12, Math.min(17, width * .025));
    ctx.font = `700 ${fontSize}px "Microsoft YaHei", sans-serif`;
    const pad = 9;
    const boxWidth = ctx.measureText(text).width + pad * 2;
    const boxHeight = fontSize + 12;
    const left = Math.min(width - boxWidth - 7, Math.max(7, width * x - boxWidth / 2));
    const top = height * y;
    ctx.beginPath();
    ctx.roundRect(left, top, boxWidth, boxHeight, 5);
    ctx.fillStyle = tint;
    ctx.fill();
    ctx.fillStyle = paper;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, left + pad, top + boxHeight / 2 + .5);
  }

  function draw(ctx, { width, height, evidenceId, stage }) {
    if (width <= 0 || height <= 0) return;
    if (!landscape) {
      landscape = document.createElement('canvas');
      landscape.width = frame.width;
      landscape.height = frame.height;
      paintLandscape(landscape.getContext('2d'));
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(landscape, 0, 0, width, height);
    ctx.save();
    ctx.scale(width / frame.width, height / frame.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (stage === 'transfer') {
      boat(ctx, 88, 418, 1.22);
      ctx.restore();
      return;
    }
    if (evidenceId === 'arrival') {
      route(ctx, firstRoute, '#306d67');
      boat(ctx, 473, 301, 1.06);
      pin(ctx, 525, 293);
    } else if (evidenceId === 'mark') {
      route(ctx, firstRoute.slice(0, 10).reverse(), '#a9515a');
      marks.forEach(point => pin(ctx, ...point));
      boat(ctx, 166, 403, 1.1, true);
    } else if (evidenceId === 'lost') {
      route(ctx, retrace, outline, true);
      marks.forEach(point => pin(ctx, ...point));
      boat(ctx, 278, 353, 1.03);
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.arc(372, 319, 16, 0, Math.PI * 2);
      ctx.strokeStyle = '#f8f0d4';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (evidenceId === 'ending') {
      boat(ctx, 78, 413, 1.08);
    } else {
      boat(ctx, 127, 407, 1.32);
    }
    ctx.restore();
    if (evidenceId === 'arrival') caption(ctx, '首次入源', .62, .64, outline, width, height);
    if (evidenceId === 'mark') caption(ctx, '沿旧路做记号', .32, .82, '#844653', width, height);
    if (evidenceId === 'lost') caption(ctx, '重寻未得', .38, .46, outline, width, height);
    if (evidenceId === 'ending') caption(ctx, '后遂无问津者', .22, .44, outline, width, height);
  }

  window.WeduReadingLesson = {
    lesson: '桃花源记',
    context: '初中八年级下册·语文',
    title: '渔人做了记号，为什么还是找不到桃花源？',
    statement: '沿着渔人的行踪读陶渊明的《桃花源记》，用原文分清结局和原因。',
    theme: 'peach',
    sources: [
      { label: '人教社八年级下册同步字帖目录', url: 'https://www.pep.com.cn/products/jc/201905/t20190522_1938496.shtml' },
      { label: '《陶渊明集》原文', url: 'https://ehipassa.org/classics/tao/6/' }
    ],
    prediction: {
      prompt: '渔人回去时已经做了记号，再来却迷路了。先选一个想法，写下你这样判断的理由。',
      options: [
        { id: 'erased', text: '可能有人把记号抹掉了。' },
        { id: 'wrong', text: '可能渔人带错了路。' },
        { id: 'unclear', text: '我还不能确定，要回原文找证据。' }
      ],
      placeholder: '我暂时这样想，因为……'
    },
    evidence: {
      prompt: '点按节点，核对文字和路线图。标记能证明“做过记号”和“重寻未得”的短句，再补看一处首尾照应。',
      items: [
        {
          id: 'arrival', title: '偶然入源', quote: '忘路之远近……豁然开朗。',
          observation: '渔人沿溪而行，忘了走过多远，偶然遇见桃林，再经山口进入村落。',
          thinking: '第一次是偶然遇见。想一想，这与后来有意寻找有什么不同？',
          sceneCaption: '村落和水路按文意示意，无法据此确定地理位置。'
        },
        {
          id: 'mark', title: '沿路留记', quote: '便扶向路，处处志之。',
          observation: '“扶”是沿着，“向”是先前。渔人沿旧路回去，在多处做记号。',
          thinking: '这句只交代了做记号的动作。能从中判断记号后来怎么样了吗？',
          sceneCaption: '粉红圆点示意“处处志之”，位置和记号样式为绘图设定。'
        },
        {
          id: 'lost', title: '随人重寻', quote: '寻向所志，遂迷，不复得路。',
          observation: '太守派人跟随渔人找先前的记号，结果迷路，没有再找到通往桃花源的路。',
          thinking: '“遂迷”写了结果。找一找，这句有没有说记号被抹掉，或者是谁带错了路？',
          sceneCaption: '圆点仍是先前留记的示意。虚线止于山口之前，对应“重寻未得”。'
        },
        {
          id: 'ending', title: '无人问津', quote: '未果，寻病终。后遂无问津者。',
          observation: '刘子骥的探访计划未能实现，不久病逝。后来无人再寻访桃花源。',
          thinking: '从偶遇到重寻失败，再到无人问津，这样收尾给桃花源留下怎样的意味？',
          sceneCaption: '画面保留村落，重寻路线消失，呼应后来无人问津的结尾。'
        }
      ],
      requiredGroups: [
        { ids: ['mark'], hint: '回看“沿路留记”，找出渔人做记号的原文。' },
        { ids: ['lost'], hint: '回看“随人重寻”，找出重寻结果的原文。' },
        { ids: ['arrival', 'ending'], hint: '从开头的偶遇或结尾的无人问津选一处，想想它和重寻失败的关系。' }
      ],
      solution: '“处处志之”说明渔人做了记号，“遂迷，不复得路”交代重寻失败。原文没有说记号被改动，也没有交代迷路的具体原因。'
    },
    writing: {
      prompt: '你现在能回答开头的问题吗？用两处原文写出已经知道的事和仍不能确定的原因，再说说这样收尾的阅读感受。',
      placeholder: '“______”写了……。“______”交代了……。我还不能确定……。这样的结尾让我觉得……',
      model: '“处处志之”说明渔人确实做了记号，“遂迷，不复得路”交代重寻失败，却没有写迷路的原因。第一次偶然遇见，后来有意找却找不到，让桃花源显得可向往，却难以重访。',
      criteria: [
        '我用“处处志之”说明渔人做过记号。',
        '我用“遂迷，不复得路”说明重寻的结果，并指出具体原因留白。',
        '我结合偶遇或无人问津，解释结尾带来的阅读感受。'
      ]
    },
    transfer: {
      passage: '《蓝纸签》（课堂自编）\n放学后，阿宁在一座旧院的门外挂了一张蓝纸签。夜里下了一场雨。第二天，他按记下的巷名回来，走过了沿街的院门，也没看到蓝纸签。',
      question: '读这段新故事。哪句话概括了能够确认的结果？再挑出最直接支持它的证据。',
      options: [
        { id: 'rain', text: '夜里的雨冲走了蓝纸签。', feedback: '短文写了下雨，没写蓝纸签被雨冲走。事情发生在前面，并不能证明它就是原因。' },
        { id: 'not-seen', text: '阿宁回来后没看到蓝纸签，原因仍不清楚。', feedback: '你区分了“没看到”的结果和文本未交代的原因。' },
        { id: 'removed', text: '旧院的人把蓝纸签摘掉了。', feedback: '短文没有写谁摘了纸签。重读最后一句，把看到的结果与可能的原因分开。' }
      ],
      correct: 'not-seen',
      evidence: [
        { id: 'hung', text: '在一座旧院的门外挂了一张蓝纸签。', feedback: '这句支持曾经挂过纸签。要证明回来没看到，还需要看第二天的叙述。' },
        { id: 'rain-line', text: '夜里下了一场雨。', feedback: '这句只能证明夜里下了雨。它没有写阿宁回来后看到了什么。' },
        { id: 'looked', text: '走过了沿街的院门，也没看到蓝纸签。', feedback: '这句直接交代了找寻结果，保留了对原因的判断。' }
      ],
      correctEvidence: 'looked',
      closing: '换一篇文章也可以这样读。先指出文本写清的结果，再看句子能否支持你对原因的解释。'
    },
    draw
  };
})();

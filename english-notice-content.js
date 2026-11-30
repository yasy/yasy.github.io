(() => {
  'use strict';

  const workshops = [
    { id: 'paper', name: 'Paper Art', start: '3:00', end: '3:40', room: 'Room 2' },
    { id: 'robot', name: 'Robot Lab', start: '3:30', end: '4:00', room: 'Room 4' },
    { id: 'photo', name: 'Photo Club', start: '3:35', end: '4:05', room: 'Room 6' }
  ];
  const amyMessage = "I'm free from 3:20 to 4:10 p.m.\nI have my phone, but I don't have a camera.";
  const workshopTimeRule = 'Please stay for the whole workshop.';
  const cameraRequired = 'Bring your own camera.';
  const noPhones = "You can't use a phone.";
  const photoRule = `Photo Club: ${cameraRequired} ${noPhones}`;
  const colors = {
    ink: '#203345', paper: '#fff8e7', blue: '#274962', darkBlue: '#162c3c',
    teal: '#32665d', paleBlue: '#adcee0'
  };

  function box(ctx, x, y, width, height, fill, radius = 0, border) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function poly(ctx, color, ...points) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function type(ctx, value, x, y, size, fill = colors.ink, weight = 400, align = 'left') {
    ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    ctx.fillStyle = fill;
    ctx.fillText(value, x, y);
  }

  function pavilionWindow(ctx, x, y, width = 53, height = 56) {
    box(ctx, x, y, width, height, '#f5d9ac', 2);
    box(ctx, x + 4, y + 4, width - 8, height - 8, '#557987', 1);
    poly(ctx, '#7198a1', [x + 4, y + 5], [x + width - 9, y + 5], [x + 4, y + height - 11]);
    box(ctx, x + width / 2 - 1, y + 4, 2, height - 9, '#dfcdb0');
    box(ctx, x + 4, y + height / 2 - 1, width - 8, 2, '#dfcdb0');
    box(ctx, x - 3, y + height, width + 6, 4, '#a87965', 1);
  }

  function tree(ctx, x, y, size) {
    ellipse(ctx, x + 9 * size, y + 3, 44 * size, 8 * size, '#2e50412d');
    box(ctx, x - 3 * size, y - 44 * size, 6 * size, 46 * size, '#7b6453', 2);
    ellipse(ctx, x, y - 60 * size, 32 * size, 41 * size, '#49755b');
    ellipse(ctx, x - 16 * size, y - 57 * size, 24 * size, 25 * size, '#658869');
    ellipse(ctx, x + 9 * size, y - 81 * size, 24 * size, 28 * size, '#6f916b');
    ellipse(ctx, x + 23 * size, y - 61 * size, 20 * size, 21 * size, '#5b805e');
  }

  function visitor(ctx, x, y, size, shirt, skin, backpack) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ellipse(ctx, 0, 1, 19, 4, '#31434b3d');
    poly(ctx, '#294657', [-10, -27], [10, -27], [10, -2], [4, -2], [1, -17], [-3, -2], [-10, -2]);
    box(ctx, -12, -3, 9, 4, '#253f4f', 2);
    box(ctx, 3, -3, 10, 4, '#253f4f', 2);
    box(ctx, -12, -50, 24, 27, shirt, 5);
    box(ctx, 5, -46, 12, 19, backpack, 4);
    box(ctx, -16, -47, 7, 21, shirt, 3);
    box(ctx, -14, -31, 5, 7, skin, 2);
    ellipse(ctx, -1, -56, 8, 10, skin);
    ellipse(ctx, -2, -62, 9, 5, '#283a3d');
    ctx.restore();
  }

  function campus(ctx, width, height, showSign) {
    const scale = Math.max(width / 900, height / 505);
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#a4c9d9');
    sky.addColorStop(.63, '#e4ebdc');
    sky.addColorStop(1, '#c6c2a9');
    box(ctx, 0, 0, width, height, sky);
    ctx.save();
    ctx.translate((width - 900 * scale) / 2, (height - 505 * scale) / 2);
    ctx.scale(scale, scale);
    ellipse(ctx, 698, 78, 41, 41, '#fff1c5');
    ellipse(ctx, 106, 109, 75, 13, '#eff5ec75');
    ellipse(ctx, 170, 121, 55, 8, '#eff5ec81');
    ellipse(ctx, 780, 125, 65, 10, '#eff5ec99');
    poly(ctx, '#99b6a7', [0, 252], [0, 212], [120, 165], [233, 212], [357, 182], [479, 213], [634, 161], [760, 209], [900, 171], [900, 265]);
    poly(ctx, '#b0b596', [0, 290], [900, 290], [900, 505], [0, 505]);
    poly(ctx, '#d4c6ab', [251, 291], [590, 291], [900, 505], [0, 505]);
    ctx.strokeStyle = '#a8977f59';
    ctx.lineWidth = 1.5;
    for (let row = 1; row <= 7; row++) {
      const y = 287 + row * row * 5.5;
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(886, y);
      ctx.stroke();
    }

    box(ctx, 139, 144, 613, 145, '#b37f6d', 2);
    box(ctx, 163, 145, 570, 142, '#d8a88e');
    poly(ctx, '#784e53', [135, 146], [177, 122], [708, 122], [758, 146]);
    box(ctx, 132, 145, 630, 8, '#835c58', 2);
    for (const x of [180, 245, 309, 551, 615, 680]) pavilionWindow(ctx, x, 169, 44, 48);
    box(ctx, 158, 246, 576, 41, '#e4b99a');
    box(ctx, 159, 242, 574, 4, '#a87162');
    poly(ctx, '#7c5155', [334, 135], [438, 80], [548, 135]);
    poly(ctx, '#edd3a4', [354, 131], [438, 91], [527, 131]);
    box(ctx, 363, 131, 155, 167, '#e8c4a0');
    box(ctx, 362, 132, 158, 8, '#a16e61');
    box(ctx, 380, 204, 121, 89, '#8e635c', 2);
    box(ctx, 388, 210, 105, 78, '#366272');
    box(ctx, 437, 211, 4, 76, '#f0d9b4');
    poly(ctx, '#54818c', [389, 211], [430, 211], [389, 273]);
    box(ctx, 371, 288, 137, 6, '#b6947c');
    box(ctx, 361, 294, 157, 6, '#e0c6ad');
    box(ctx, 348, 300, 182, 5, '#a98d78');
    if (showSign) type(ctx, 'SCHOOL HALL', 438, 165, 14, '#765752', 700, 'center');

    tree(ctx, 111, 301, 1.13);
    tree(ctx, 792, 304, 1.2);
    tree(ctx, 844, 359, 1.11);
    tree(ctx, 19, 382, 1.48);
    tree(ctx, 908, 421, 1.7);
    ellipse(ctx, 123, 402, 127, 22, '#7d8a65');
    ellipse(ctx, 800, 430, 119, 27, '#8e976e');
    visitor(ctx, 289, 368, 1.17, '#ba8051', '#8f604e', '#374f60');
    visitor(ctx, 325, 390, .97, '#3e7566', '#e0a87b', '#ac7651');
    visitor(ctx, 535, 348, .94, '#b36861', '#c68867', '#405d6b');
    visitor(ctx, 628, 407, 1.21, '#507f92', '#d49c76', '#713e4b');

    if (showSign) {
      ellipse(ctx, 473, 461, 177, 18, '#4a5a5540');
      poly(ctx, '#8a603f', [347, 374], [359, 373], [337, 464], [326, 464]);
      poly(ctx, '#8a603f', [587, 374], [598, 374], [620, 464], [609, 464]);
      box(ctx, 325, 335, 296, 104, '#6e533f', 10);
      box(ctx, 330, 340, 287, 94, colors.darkBlue, 7, '#ebc98c');
      type(ctx, 'SATURDAY', 473, 365, 15, '#a5c6c6', 700, 'center');
      type(ctx, 'OPEN DAY', 473, 399, 32, '#fff1d5', 700, 'center');
      box(ctx, 364, 419, 219, 1, '#e6c483');
    }
    ctx.restore();
  }

  function card(ctx, width, height, title, kind) {
    const narrow = width < 520;
    const cardWidth = narrow ? width - 25 : width * .55;
    const cardHeight = height * (narrow ? .88 : .79);
    const x = width - cardWidth - (narrow ? 12.5 : width * .04);
    const y = (height - cardHeight) / 2;
    const unit = Math.min(cardWidth / 410, cardHeight / 310);
    box(ctx, 0, 0, width, height, '#1a304675');
    box(ctx, x + 4, y + 8, cardWidth, cardHeight, '#172e4472', 14);
    box(ctx, x, y, cardWidth, cardHeight, colors.paper, 13);
    const displayWidth = cardWidth / unit;
    const displayHeight = cardHeight / unit;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(unit, unit);
    box(ctx, 15, 15, displayWidth - 30, 57, colors.darkBlue, 8);
    type(ctx, kind, 29, 31, 12.5, colors.paleBlue, 700);
    type(ctx, title, 29, 52, 23, colors.paper, 700);
    return { width: displayWidth, height: displayHeight };
  }

  function messageCard(ctx, width, height) {
    const panel = card(ctx, width, height, 'From Amy', 'MESSAGE');
    const body = ['I’m free from 3:20 to 4:10 p.m.', 'I have my phone, but', 'I don’t have a camera.'];
    const inset = 29;
    box(ctx, 16, 88, panel.width - 32, panel.height - 109, '#e0ebdf', 9);
    ellipse(ctx, inset + 18, 118, 17, 17, colors.blue);
    type(ctx, 'A', inset + 18, 118, 18, '#fff7e2', 700, 'center');
    type(ctx, 'Amy', inset + 45, 118, 17, colors.teal, 700);
    body.forEach((line, index) => type(ctx, line, inset + 4, 163 + 34 * index, 20, colors.ink, index === 0 ? 700 : 400));
    ctx.restore();
  }

  function timetableCard(ctx, width, height, activeId) {
    const panel = card(ctx, width, height, 'Workshop timetable', 'SATURDAY OPEN DAY');
    const innerWidth = panel.width - 32;
    const font = 16.5;
    const timeX = 23 + innerWidth * .43;
    const roomX = panel.width - 26;
    type(ctx, 'Workshop', 25, 95, 13, colors.teal, 700);
    type(ctx, 'Time (p.m.)', timeX, 95, 13, colors.teal, 700);
    type(ctx, 'Place', roomX, 95, 13, colors.teal, 700, 'right');
    workshops.forEach((workshop, index) => {
      const active = activeId === workshop.id;
      const row = 109 + index * 48;
      box(ctx, 16, row, innerWidth, 41, active ? '#f4d69d' : '#e7ebdf', 6, active ? '#b17b43' : undefined);
      type(ctx, workshop.name, 25, row + 21, font, colors.ink, 700);
      type(ctx, `${workshop.start}–${workshop.end}`, timeX, row + 21, font, colors.ink, active ? 700 : 400);
      type(ctx, workshop.room, roomX, row + 21, font - .5, colors.ink, 400, 'right');
    });
    ctx.restore();
  }

  function rulesCard(ctx, width, height, activeId) {
    const panel = card(ctx, width, height, 'Workshop rules', 'NOTICE');
    const notes = [
      { id: 'whole', title: 'All workshops', lines: [workshopTimeRule] },
      { id: 'camera', title: 'Photo Club', lines: [cameraRequired, noPhones] }
    ];
    for (const [index, notice] of notes.entries()) {
      const active = activeId === notice.id;
      const y = 87 + index * 91;
      box(ctx, 16, y, panel.width - 32, index ? 102 : 81, active ? '#f4d69d' : '#e7ebdf', 8, active ? '#b17b43' : undefined);
      type(ctx, notice.title, 27, y + 21, 17.5, colors.teal, 700);
      notice.lines.forEach((line, i) => type(ctx, line, 27, y + 47 + 24 * i, 17, colors.ink));
    }
    ctx.restore();
  }

  function draw(ctx, { width, height, evidenceId, activityId }) {
    campus(ctx, width, height, !evidenceId);
    if (evidenceId === 'message') messageCard(ctx, width, height);
    if (evidenceId === 'timetable') timetableCard(ctx, width, height, activityId);
    if (evidenceId === 'notice') rulesCard(ctx, width, height, activityId);
  }

  window.WeduReadingLesson = {
    lesson: '校园开放日',
    context: '初中英语 · 实用阅读',
    title: 'Which workshop can Amy join?',
    statement: 'Amy 要在校园开放日选一个活动。帮她把自己的消息、活动时间表和现场公告对起来，用英文给她答复。',
    theme: 'english',
    language: 'en',
    quoteSource: '原创英语任务材料',
    sources: [
      { label: '义务教育英语课程标准（2022年版）', url: 'https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf' },
      { label: '阅读能力参考｜欧洲委员会 CEFR A2', url: 'https://rm.coe.int/cefr-companion-volume-with-new-descriptors-2020/16809ea0d4#page=56' }
    ],
    prediction: {
      prompt: 'Amy 有空的时间是 3:20–4:10 p.m. 同学见 Photo Club 排在 3:35–4:05，就说她一定能参加。你同意吗？',
      options: [
        { id: 'time-fits', text: 'Yes. She is free at that time.', lang: 'en' },
        { id: 'check-rules', text: 'Maybe. I need to check the rules.', lang: 'en' },
        { id: 'no-time', text: 'No. She is not free at that time.', lang: 'en' }
      ],
      placeholder: 'I think … because …'
    },
    evidence: {
      title: '对照信息，选证据',
      prompt: '先读 Amy 的时间和物品，再逐项对照时间表与公告。查看过的活动与规则可以用来支持你的答复。',
      items: [
        {
          id: 'message',
          title: 'Amy 的消息',
          quote: amyMessage,
          observation: '找出 Amy 何时有空，手上有什么，缺少什么。',
          thinking: '她有手机。公告里的 camera 能不能用 phone 代替？',
          sceneCaption: "Amy's message. I'm free from 3:20 to 4:10 p.m. I have my phone, but I don't have a camera."
        },
        {
          id: 'timetable',
          title: '活动时间表',
          quote: ['Saturday Open Day (p.m.)', ...workshops.map(({ name, start, end, room }) => `${name}  ${start}–${end}  ·  ${room}`)].join('\n'),
          observation: '把每个活动的开始和结束时间，与 Amy 的 3:20–4:10 对照。',
          thinking: '场次与她的空闲时间有重叠。重叠意味着她能从头参加到尾吗？',
          sceneCaption: 'Three workshop times highlighted one at a time. Paper Art starts at 3:00; Robot Lab starts at 3:30; Photo Club starts at 3:35 p.m.',
          activity: {
            prompt: '依次看三行时间，核对开场及结束。',
            choices: workshops.map(({ id, name, start, end, room }) => ({ id, text: name, lang: 'en', readout: `${start}–${end} p.m. · ${room}` })),
            required: workshops.map(({ id }) => id)
          }
        },
        {
          id: 'notice',
          title: '现场公告',
          quote: `${workshopTimeRule}\n${photoRule}`,
          observation: 'whole 表示全程。Photo Club 还有一条只适用于它的规则。',
          thinking: '同一场活动需要同时满足时间与物品要求。时间合适，还要比对什么？',
          sceneCaption: 'Open Day rules. Stay for the whole workshop. Photo Club requires a camera; phones are not allowed.',
          activity: {
            prompt: '分别查看通用规则和 Photo Club 的要求。',
            choices: [
              { id: 'whole', text: 'All workshops', lang: 'en', readout: workshopTimeRule },
              { id: 'camera', text: 'Photo Club', lang: 'en', readout: `${cameraRequired} ${noPhones}` }
            ],
            required: ['whole', 'camera']
          }
        }
      ],
      requiredGroups: [
        { ids: ['message'], hint: '选入 Amy 的消息。明确她什么时候有空、能带什么。' },
        { ids: ['timetable'], hint: '对照三项活动的时间，把活动时间表选入。' },
        { ids: ['notice'], hint: '选入现场公告，用全程和相机两条规则解释取舍。' }
      ],
      solution: 'Robot Lab 在 3:30–4:00 举行，Amy 可以全程参加。Paper Art 在她有空之前就开始了。Photo Club 的时间合适，但公告要求自带相机，Amy 只有手机。'
    },
    writing: {
      prompt: '给 Amy 写两三句英文。建议一项活动，用时间和公告解释你为什么这样选。',
      placeholder: 'You can join … It runs from … to … Photo Club needs …, but …',
      model: 'You can join Robot Lab. It runs from 3:30 to 4:00, so you can stay for the whole workshop. Photo Club needs a camera, but you only have a phone.',
      criteria: [
        '第一句用 You can join … 清楚给出建议。',
        '写出准确的起止时间，用 so 说明为什么 Amy 能全程参加。',
        '用 but 连接公告要求和 Amy 的实际情况，解释她为什么不能选 Photo Club。'
      ]
    },
    transfer: {
      passage: "Leo’s message\nI’m free from 10:15 to 11:00 a.m. I can swim, but I don’t have a swim cap.\n\nSunday Sports Centre (a.m.)\nSwim Class: 10:20–10:50\nTable Tennis: 10:30–10:55\nDance Class: 10:10–10:40\n\nNotice\nPlease stay for the whole class. Bring your own swim cap to Swim Class.",
      question: 'Which class can Leo join? Choose an answer and the pair of clues that supports it.',
      options: [
        { id: 'swim', text: 'Swim Class', lang: 'en', feedback: '游泳的时间合适。再对照公告和 Leo 的消息，看他缺少什么。' },
        { id: 'table-tennis', text: 'Table Tennis', lang: 'en', feedback: '10:30 开始，10:55 结束，Leo 可以全程参加。' },
        { id: 'dance', text: 'Dance Class', lang: 'en', feedback: 'Dance Class 在 10:10 就开始了。公告要求全程参加，Leo 不能在中途加入。' }
      ],
      correct: 'table-tennis',
      evidence: [
        { id: 'just-swim', text: 'Swim Class starts at 10:20, and Leo can swim.', lang: 'en', feedback: '知道他会游泳和开场时间，还缺少公告规定的物品信息。' },
        { id: 'fits-time', text: '10:30–10:55 fits Leo’s free time. He has no swim cap for Swim Class.', lang: 'en', feedback: '这组线索说明乒乓球能全程参加，也说清了为何排除同样符合时间的游泳。' },
        { id: 'just-ends', text: 'Dance Class ends before 11:00. Swimming needs a cap.', lang: 'en', feedback: '两条信息本身成立。判断能否参加舞蹈还要核对开场时间。' }
      ],
      correctEvidence: 'fits-time',
      closing: '把消息、时间表和公告里的条件放在一起核对，再用英文说出“能参加哪项”和“为什么”。'
    },
    draw
  };
})();

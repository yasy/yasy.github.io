(() => {
  'use strict';

  const font = '"Microsoft YaHei", sans-serif';
  const colors = { wall: '#e0c6a0', shadow: '#26333a', blue: '#194a5c', rust: '#9d523b', skin: '#d59b71', ink: '#22313b', cream: '#fff2d6' };
  const frames = {
    close: { moment: 'pick', name: '局部特写', time: '00:02' },
    wide: { moment: 'pick', name: '走廊全景', time: '00:02' },
    before: { moment: 'drop', name: '前一镜', time: '00:01' },
    after: { moment: 'return', name: '后一镜', time: '00:03' }
  };

  function rounded(ctx, x, y, width, height, radius, fill) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function poly(ctx, points, fill) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function line(ctx, points, color, width = 1) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function text(ctx, value, x, y, size, color, weight = 600, align = 'left') {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    ctx.fillText(value, x, y);
  }

  function artwork(ctx, x, y, width, height, color, style) {
    rounded(ctx, x, y + 4, width, height, 3, '#57362830');
    rounded(ctx, x, y, width, height, 2, '#634c45');
    rounded(ctx, x + 5, y + 5, width - 10, height - 10, 1, colors.cream);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 10, y + 10, width - 20, height - 20);
    ctx.clip();
    if (style === 'hills') {
      ellipse(ctx, x + width * .7, y + height * .3, 10, 10, '#c56e50');
      poly(ctx, [[x + 8, y + height], [x + width * .45, y + height * .45], [x + width, y + height]], color);
      poly(ctx, [[x + width * .35, y + height], [x + width * .7, y + height * .58], [x + width, y + height * .87], [x + width, y + height]], '#9c8f69');
    } else {
      ellipse(ctx, x + width * .4, y + height * .38, 13, 13, color);
      ellipse(ctx, x + width * .62, y + height * .58, 17, 17, '#b1785b');
      line(ctx, [[x + width * .32, y + height * .68], [x + width * .64, y + height * .28]], '#393f3a', 3);
    }
    ctx.restore();
  }

  function corridor(ctx) {
    const paint = ctx.createLinearGradient(0, 0, 0, 250);
    paint.addColorStop(0, '#bc987d');
    paint.addColorStop(1, '#efd8a9');
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, 840, 244);
    poly(ctx, [[0, 21], [840, 12], [840, 0], [0, 0]], '#ab8169');
    poly(ctx, [[0, 220], [840, 205], [840, 244], [0, 270]], '#ad886e');
    const floor = ctx.createLinearGradient(0, 243, 0, 431);
    floor.addColorStop(0, '#ac9a7b');
    floor.addColorStop(1, '#e2cba5');
    poly(ctx, [[0, 270], [840, 239], [840, 432], [0, 432]], floor);
    for (const x of [-120, 86, 282, 486, 676, 872, 1090]) {
      line(ctx, [[407 + (x - 407) * .35, 255], [x, 434]], '#72574350', 1.5);
    }
    for (const y of [286, 326, 377]) line(ctx, [[0, y + 4], [840, y - 15]], '#72574340', 1.5);
    poly(ctx, [[149, 230], [274, 230], [402, 433], [92, 433]], '#fff1bd52');
    poly(ctx, [[273, 228], [333, 227], [561, 433], [444, 433]], '#fff3c432');

    rounded(ctx, 24, 30, 257, 198, 3, '#584745');
    rounded(ctx, 33, 39, 239, 180, 1, '#aaccba');
    poly(ctx, [[33, 157], [95, 100], [163, 157], [229, 111], [272, 136], [272, 219], [33, 219]], '#82a39a');
    poly(ctx, [[33, 180], [130, 130], [206, 163], [272, 143], [272, 219], [33, 219]], '#5d877b');
    ellipse(ctx, 207, 77, 24, 25, '#f8dea2');
    for (const x of [114, 194]) line(ctx, [[x, 39], [x, 219]], '#9a785a', 7);
    line(ctx, [[33, 129], [272, 129]], '#9a785a', 8);
    rounded(ctx, 15, 220, 278, 11, 3, '#704b3d');
    artwork(ctx, 324, 70, 90, 106, '#557978', 'hills');
    artwork(ctx, 429, 70, 95, 106, '#c49768', 'circles');
    artwork(ctx, 540, 70, 87, 106, '#876e89', 'hills');
    rounded(ctx, 655, 65, 150, 110, 5, '#315b5d');
    text(ctx, '校园美展', 730, 108, 26, '#f4e4bc', 700, 'center');
    line(ctx, [[706, 142], [748, 142], [739, 135]], '#f4e4bc', 3);
  }

  function face(ctx, x, y, side, hair, skin) {
    ellipse(ctx, x, y, 17, 21, skin);
    poly(ctx, [[x - 17, y + 3], [x - 19, y - 14], [x - 6, y - 23], [x + 12, y - 21], [x + 19, y - 11], [x + 15, y - 4], [x + 5, y - 12], [x - 1, y - 6], [x - 7, y - 8], [x - 13, y + 2]], hair);
    ellipse(ctx, x + side * 7, y + 1, 1.7, 2, colors.ink);
  }

  function card(ctx, x, y, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    rounded(ctx, -16, -10, 34, 23, 2, '#3f3a3450');
    rounded(ctx, -17, -13, 34, 23, 2, '#f7e2ae');
    rounded(ctx, -14, -10, 12, 16, 2, '#bc6d4d');
    line(ctx, [[1, -7], [13, -7]], '#806451', 1.8);
    line(ctx, [[1, -2], [13, -2]], '#806451', 1.8);
    line(ctx, [[1, 3], [10, 3]], '#806451', 1.8);
    ctx.restore();
  }

  function stand(ctx, x, y, color, side, reaching = false) {
    ellipse(ctx, x + 4, y + 77, 32, 7, '#392c2a31');
    line(ctx, [[x - 10, y + 30], [x - 12, y + 71], [x - 22, y + 74]], '#39434e', 12);
    line(ctx, [[x + 10, y + 31], [x + 15, y + 71], [x + 24, y + 74]], '#35404c', 12);
    poly(ctx, [[x - 19, y - 10], [x + 19, y - 10], [x + 25, y + 33], [x - 19, y + 33]], color);
    line(ctx, [[x - side * 16, y], [x - side * 22, y + 24]], color, 11);
    ellipse(ctx, x - side * 22, y + 27, 5, 7, colors.skin);
    const handX = x + side * (reaching ? 47 : 27);
    const handY = reaching ? y + 13 : y + 25;
    line(ctx, [[x + side * 15, y - 2], [x + side * 28, y + 12], [handX, handY]], color, 11);
    ellipse(ctx, handX + side * 4, handY, 6, 4, colors.skin);
    face(ctx, x, y - 27, side, '#2b2a30', colors.skin);
    line(ctx, [[x - 7, y - 9], [x, y + 7], [x + 7, y - 9]], color === colors.rust ? '#f1bc8e' : '#bcd6c4', 2);
    rounded(ctx, x - 5, y + 7, 10, 11, 1, colors.cream);
  }

  function crouch(ctx) {
    ellipse(ctx, 486, 371, 54, 9, '#392c2a44');
    line(ctx, [[478, 318], [451, 349], [471, 367], [453, 368]], '#374453', 13);
    line(ctx, [[469, 322], [489, 346], [484, 364], [503, 366]], '#465665', 14);
    poly(ctx, [[468, 328], [457, 307], [490, 270], [515, 293], [492, 329]], colors.blue);
    line(ctx, [[505, 286], [518, 320], [529, 344]], '#2f6370', 18);
    ellipse(ctx, 534, 347, 10, 7, colors.skin);
    line(ctx, [[536, 346], [542, 350]], colors.skin, 5);
    face(ctx, 519, 269, 1, '#282b31', colors.skin);
    line(ctx, [[501, 289], [512, 309]], '#bbd5bc', 2.5);
    rounded(ctx, 508, 307, 10, 12, 1, colors.cream);
  }

  function hallway(ctx, moment) {
    corridor(ctx);
    if (moment === 'drop') {
      stand(ctx, 478, 275, colors.blue, 1);
      stand(ctx, 604, 270, colors.rust, -1);
      const stack = ['#b68157', '#efc186', '#fff0ca'];
      stack.forEach((tone, i) => rounded(ctx, 568, 279 + i * 4, 24, 4, 1, tone));
      card(ctx, 552, 311, .65);
      line(ctx, [[548, 287], [548, 294]], '#fff4db', 2);
      line(ctx, [[555, 282], [556, 291]], '#fff4db', 2);
    } else if (moment === 'return') {
      stand(ctx, 506, 281, colors.blue, 1, true);
      stand(ctx, 614, 281, colors.rust, -1, true);
      card(ctx, 560, 292, -.18);
    } else {
      stand(ctx, 615, 277, colors.rust, -1);
      crouch(ctx);
      card(ctx, 551, 357, -.24);
    }
  }

  function draw(ctx, {width, height, stage, evidenceId, activityId}) {
    const frameKey = activityId || (evidenceId === 'sequence' ? 'before' : 'close');
    const frame = frames[frameKey];
    const scale = Math.min(width / 920, height / 520);
    ctx.fillStyle = '#171f29';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate((width - 920 * scale) / 2, (height - 520 * scale) / 2);
    ctx.scale(scale, scale);
    text(ctx, stage === 0 ? '先看这一镜' : frame.name, 35, 32, 31, '#fff2d9', 700);
    rounded(ctx, 743, 13, 142, 39, 7, '#323c49');
    ellipse(ctx, 771, 32, 5, 5, '#f18b70');
    text(ctx, frame.time, 869, 32, 24, '#fff2d9', 700, 'right');

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(35, 64, 850, 392, 9);
    ctx.clip();
    ctx.translate(35, 64);
    if (frameKey === 'close') {
      // Frame exactly the same reach from the wide view, omitting both faces and the setting.
      ctx.scale(8.2, 8.2);
      ctx.translate(-493, -325);
    } else {
      ctx.scale(850 / 840, 850 / 840);
      ctx.translate(0, -22);
    }
    hallway(ctx, frame.moment);
    ctx.restore();

    const timeline = [['前一镜', '00:01', 'before'], ['伸手动作', '00:02', 'wide'], ['后一镜', '00:03', 'after']];
    const active = frameKey === 'close' ? 'wide' : frameKey;
    timeline.forEach(([label, time, key], index) => {
      const x = 35 + index * 286;
      const selected = key === active;
      rounded(ctx, x, 474, 277, 34, 5, selected ? '#b35f48' : '#303b48');
      text(ctx, label, x + 15, 491, 22, '#fff2d9');
      text(ctx, time, x + 262, 491, 20, '#fff2d9', 500, 'right');
    });
    ctx.restore();
  }

  function sportsBackdrop(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 195);
    sky.addColorStop(0, '#94bbb4');
    sky.addColorStop(1, '#d7d4a7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 262, 286);
    poly(ctx, [[0, 167], [68, 102], [116, 133], [178, 94], [262, 139], [262, 204], [0, 220]], '#597b71');
    poly(ctx, [[0, 192], [94, 165], [180, 180], [262, 166], [262, 229], [0, 227]], '#577c51');
    poly(ctx, [[0, 229], [262, 207], [262, 286], [0, 286]], '#9d654f');
    for (const y of [244, 267]) line(ctx, [[0, y], [262, y - 19]], '#efce9e', 2);
  }

  function bib(ctx, x, y, size) {
    const height = .71 * size;
    rounded(ctx, x - size / 2, y - height / 2, size, height, 3, '#f4e9cd');
    text(ctx, '07', x, y + 1, size * .63, '#213340', 700, 'center');
  }

  function drawTransfer(ctx, {width, height}) {
    const scale = Math.min(width / 920, height / 520);
    ctx.fillStyle = '#171f29';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate((width - 920 * scale) / 2, (height - 520 * scale) / 2);
    ctx.scale(scale, scale);
    text(ctx, '校运会 · 三个镜头', 35, 48, 31, '#fff2d9', 700);

    const shots = ['特写', '全景', '下一镜'];
    for (const [index, label] of shots.entries()) {
      const x = 35 + 287 * index;
      ctx.save();
      ctx.translate(x, 104);
      ctx.beginPath();
      ctx.roundRect(0, 0, 262, 286, 8);
      ctx.clip();
      sportsBackdrop(ctx);
      if (index === 0) {
        poly(ctx, [[0, 160], [220, 146], [262, 238], [0, 250]], '#836051');
        poly(ctx, [[0, 173], [221, 153], [262, 226], [0, 236]], '#aa8270');
        bib(ctx, 138, 192, 67);
        line(ctx, [[3, 95], [74, 131], [115, 166]], '#245967', 34);
        line(ctx, [[42, 116], [57, 123]], '#dac073', 36);
        ellipse(ctx, 125, 176, 22, 15, '#d59b71');
        line(ctx, [[125, 174], [142, 191]], '#d59b71', 10);
      } else if (index === 1) {
        rounded(ctx, 131, 146, 113, 33, 3, '#615347');
        rounded(ctx, 126, 168, 124, 9, 2, '#b88c6b');
        rounded(ctx, 135, 177, 105, 61, 2, '#c5b491');
        rounded(ctx, 199, 106, 4, 68, 1, '#f3dbad');
        rounded(ctx, 124, 76, 122, 37, 3, '#f7e9cb');
        text(ctx, '领本队号码牌', 185, 94, 17, '#1c3c46', 700, 'center');
        stand(ctx, 74, 168, '#245967', 1, true);
        line(ctx, [[91, 168], [99, 171]], '#dac073', 12);
        bib(ctx, 141, 171, 25);
      } else {
        stand(ctx, 70, 156, '#245967', 1, true);
        stand(ctx, 182, 156, '#3c6e72', -1, true);
        line(ctx, [[85, 154], [96, 158]], '#dac073', 12);
        line(ctx, [[168, 154], [158, 158]], '#dac073', 12);
        bib(ctx, 127, 173, 32);
      }
      ctx.restore();
      rounded(ctx, x, 412, 262, 43, 6, index === 0 ? '#b35f48' : '#303b48');
      text(ctx, label, x + 131, 433, 24, '#fff2d9', 700, 'center');
    }
    ctx.restore();
  }

  (window.WeduSubjectCases ||= {})['film-framing'] = {
    lesson: '景别与镜头叙事',
    level: 'middle',
    subject: '影视',
    context: '初中八至九年级 · 艺术（影视）',
    title: '同一个动作，换个景别会讲成两个故事吗？',
    description: '切换同一时刻的特写和全景，再看前后镜头，用画面证据写旁白。',
    tags: '艺术 影视 景别 特写 全景 剪辑 叙事',
    sceneTitle: '展览走廊剪辑台',
    sceneTag: '原创场景',
    statement: '走廊里，一只手伸向地上的卡片。若只收到这段画面，你会怎么描述这件事？',
    quoteSource: '原创分镜材料',
    sources: [{label: '教育部 · 义务教育艺术课程标准', url: 'https://hudong.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html'}],
    draw,
    prediction: {
      prompt: '只凭眼前这个局部镜头，下面哪一句适合先写进旁白？',
      options: [
        {id: 'help', text: '这位同学在帮另一个人捡卡片。'},
        {id: 'keep', text: '这位同学打算把卡片拿走。'},
        {id: 'reach', text: '一只手伸向地上的卡片，事情的来龙去脉还不清楚。'}
      ],
      placeholder: '我能看到……，还想知道……'
    },
    evidence: {
      title: '切换景别，再查前后镜头',
      observationLabel: '画面证据',
      prompt: '先比较同一时刻的两个画框，再往前和往后各看一镜。挑出能支撑你后来写的旁白的证据。',
      items: [
        {
          id: 'framing',
          title: '同一时刻，两种景别',
          quote: '两种景别取自同一时刻 00:02，人物动作和场地相同。',
          observation: '特写把注意力集中到手和卡片。全景让走廊、另一位同学和两人的位置进入画面。',
          thinking: '全景提供了关系线索。它能确定卡片是谁掉的吗？',
          sceneCaption: '可在同一取卡时刻查看手和卡片的特写，或查看两位学生处在同一条走廊的全景。',
          activity: {
            prompt: '两个画框都看一次。',
            choices: [
              {id: 'close', text: '看特写', readout: '手伸向卡片。画面没有交代附近谁在，也没有交代卡片怎么到地上。'},
              {id: 'wide', text: '看全景', readout: '蓝衣同学蹲下伸手，红衣同学站在旁边，两人都在展览走廊。'}
            ],
            required: ['close', 'wide']
          }
        },
        {
          id: 'sequence',
          title: '查看前后镜头',
          quote: '把前一镜和后一镜接回 00:02，核对动作和物件是否连得上。',
          observation: '跟住带红色标记的卡片，看它在不同镜头里出现的位置。',
          thinking: '旁白可以确认发生了哪些动作？哪些人物心理仍然没有直接出现在画面里？',
          sceneCaption: '可查看卡片从红衣同学手边落下，或蓝衣同学把卡片递到红衣同学手边的两个相邻镜头。',
          activity: {
            prompt: '前一镜、后一镜都看一次。',
            choices: [
              {id: 'before', text: '前一镜：00:01', readout: '红衣同学拿着一叠卡片，其中一张带红色标记的卡片正在落下。'},
              {id: 'after', text: '后一镜：00:03', readout: '蓝衣同学把那张卡片递到红衣同学伸出的手边。'}
            ],
            required: ['before', 'after']
          }
        }
      ],
      requiredGroups: [
        {ids: ['framing'], hint: '选入同一时刻两种景别的比较，指出特写之外多了哪条线索。'},
        {ids: ['sequence'], hint: '再查相邻镜头，找出能支撑动作先后关系的信息。'}
      ],
      solution: '景别会改变观众首先看到的信息。把全景和前后镜头接起来，才有画面依据说清捡起与递还的过程。'
    },
    writing: {
      prompt: '为完整片段写一段 40–80 字的旁白。写明至少两个可见动作，并补一句特写遗漏了什么。',
      placeholder: '特写只能看见……。接上前后镜头，可以确认……。',
      model: '红衣同学手边落下一张卡片。蓝衣同学蹲下伸手，随后把卡片递到红衣同学手边。特写只拍到伸来的手，没有交代卡片从哪儿落下。',
      criteria: [
        '点明特写看到了什么，以及画框外漏掉了什么。',
        '按前后顺序写出可见动作，让说法能回到具体镜头。',
        '删去无法从画面证实的评价或心理推测。'
      ]
    },
    transfer: {
      passage: '校运会短片里，一个特写只拍到小陈伸手拿走桌上的号码牌。全景还拍到桌边立着“领本队号码牌”的牌子。下一镜拍到小陈把号码牌交给戴着同色袖章的队友。',
      draw: drawTransfer,
      sceneCaption: '从左到右为手伸向号码牌的特写、有领本队号码牌提示的全景，以及两名戴相同颜色袖章的同学递交号码牌的下一镜。',
      question: '哪句旁白合适？再选一组最能支持它的画面线索。',
      options: [
        {id: 'collects', text: '小陈在领取处拿起号码牌，随后交给了队友。', feedback: '这句按镜头次序说明了看得到的动作。'},
        {id: 'wrongful', text: '小陈趁别人不注意，拿走了不属于自己的号码牌。', feedback: '特写只记录了拿起的动作，画面还给了领取处和递交的信息。'}
      ],
      correct: 'collects',
      evidence: [
        {id: 'sign-handoff', text: '全景中的领取牌和下一镜的递交动作。', feedback: '全景交代地点用途，下一镜交代号码牌接下来到了谁手边。'},
        {id: 'reach-only', text: '特写里手碰到牌子的瞬间。', feedback: '这一镜只能支持“拿起”，还需要别的镜头说明如何领取和递交。'}
      ],
      correctEvidence: 'sign-handoff',
      closing: '用一部手机拍两次同一个日常动作。给同桌先看片段，再看前后镜头，听听哪些词会被他改掉。'
    }
  };
})();

(() => {
  'use strict';

  const cases = window.WeduSubjectCases ||= {};
  const font = '"Microsoft YaHei", sans-serif';
  const tempo = 108;
  const melody = [
    [60, 0, 1], [64, 1, .5], [67, 1.5, .5], [69, 2, 1], [67, 3, 1],
    [64, 4, .5], [65, 4.5, .5], [62, 5, 1], [60, 6, 2]
  ];
  const newMelody = [
    [67, 0, .5], [69, .5, .5], [71, 1, 1], [74, 2, 1], [72, 3, 1],
    [71, 4, 1], [69, 5, .5], [67, 5.5, .5], [64, 6, 1], [67, 7, 1]
  ];
  const harmony = [
    [48, 0, 4], [52, 0, 4], [55, 0, 4],
    [43, 4, 2], [50, 4, 2], [53, 4, 2],
    [48, 6, 2], [52, 6, 2], [55, 6, 2]
  ];
  const variants = {
    pluck: { label: '片段甲', bpm: tempo, notes: melody, voice: 'pluck' },
    smooth: { label: '片段乙', bpm: tempo, notes: melody, voice: 'smooth' },
    solo: { label: '只听主旋律', bpm: tempo, notes: melody, voice: 'smooth' },
    layered: { label: '加入伴奏', bpm: tempo, notes: melody, voice: 'smooth', harmony },
    third: { label: '片段丙', bpm: 96, notes: newMelody, voice: 'pluck' },
    fourth: { label: '片段丁', bpm: 132, notes: newMelody, voice: 'pluck' }
  };

  let audio;
  let waves;
  let current;
  let request = 0;
  let lastStatus = '';

  function stopPlayback() {
    request++;
    const old = current;
    current = null;
    lastStatus = '';
    if (!old || !audio) return;
    const now = audio.currentTime;
    old.bus.gain.cancelScheduledValues(now);
    old.bus.gain.setTargetAtTime(0, now, .012);
    for (const node of old.nodes) {
      try { node.stop(now + .034); } catch { /* Earlier notes have ended. */ }
    }
    setTimeout(() => old.bus.disconnect(), 90);
  }

  function makeWave(context, harmonics) {
    return context.createPeriodicWave(
      new Float32Array(harmonics.length + 1),
      new Float32Array([0, ...harmonics])
    );
  }

  function addNotes(bus, clip, notes, voice, volume) {
    const beat = 60 / clip.variant.bpm;
    for (const [pitch, offset, length] of notes) {
      const starts = clip.start + offset * beat;
      const ends = starts + length * beat;
      const osc = audio.createOscillator();
      const env = audio.createGain();
      osc.setPeriodicWave(waves[voice]);
      osc.frequency.setValueAtTime(440 * 2 ** ((pitch - 69) / 12), starts);
      const peak = starts + (voice === 'pluck' ? .011 : .074);
      env.gain.setValueAtTime(.0002, starts);
      env.gain.linearRampToValueAtTime(volume, peak);
      if (voice === 'pluck') {
        env.gain.exponentialRampToValueAtTime(Math.max(.001, volume * .23), Math.min(starts + .17, ends - .045));
      } else {
        env.gain.linearRampToValueAtTime(volume * .83, ends - .036);
      }
      env.gain.exponentialRampToValueAtTime(.0002, ends);
      osc.connect(env).connect(bus);
      osc.start(starts);
      osc.stop(ends + .012);
      osc.onended = () => { osc.disconnect(); env.disconnect(); };
      clip.nodes.push(osc);
    }
  }

  async function play(id) {
    stopPlayback();
    const token = request;
    const Audio = window.AudioContext || window.webkitAudioContext;
    const variant = variants[id];
    if (!Audio) {
      lastStatus = '无音频，使用下方读图线索';
      throw new Error('Web Audio 不可用');
    }
    try {
      audio ||= new Audio();
      if (audio.state === 'suspended') await audio.resume();
      if (token !== request) return false;
      waves ||= {
        pluck: makeWave(audio, [1, .48, .33, .18, .10, .06]),
        smooth: makeWave(audio, [1, .21, .07, .025]),
        pad: makeWave(audio, [1, .10, .03])
      };
      const bus = audio.createGain();
      bus.gain.value = .78;
      bus.connect(audio.destination);
      const start = audio.currentTime + .068;
      const end = start + 8 * 60 / variant.bpm;
      const clip = { id, variant, start, end, bus, nodes: [] };
      current = clip;
      addNotes(bus, clip, variant.notes, variant.voice, .24);
      if (variant.harmony) addNotes(bus, clip, variant.harmony, 'pad', .068);
      setTimeout(() => {
        if (current === clip) {
          current = null;
          bus.disconnect();
        }
      }, (end - audio.currentTime) * 1000 + 90);
      return true;
    } catch (error) {
      if (token === request) {
        stopPlayback();
        lastStatus = '无音频，使用下方读图线索';
      }
      throw error;
    }
  }

  function rect(ctx, x, y, w, h, color, radius = 8, border) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(radius, w / 2, h / 2));
    ctx.fillStyle = color;
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.stroke();
    }
  }

  function text(ctx, content, x, y, size, color, weight = 400, align = 'left') {
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(content, x, y);
  }

  function segment(ctx, x, y, x2, y2, style, width = 1) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function drawEnvelope(ctx, x, y, w, h, voice) {
    const volumeEnvelope = voice === 'pluck'
      ? [[0, 0], [.045, 1], [.22, .45], [.46, .27], [.8, .16], [1, 0]]
      : [[0, 0], [.16, .93], [.27, .91], [.77, .83], [.89, .65], [1, 0]];
    const color = voice === 'pluck' ? '#ffcb82' : '#98eddf';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (const [time, level] of volumeEnvelope) ctx.lineTo(x + time * w, y + h * (1 - level));
    ctx.lineTo(x + w, y + h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fillStyle = voice === 'pluck' ? '#ffcb821c' : '#98eddf1c';
    ctx.fill();
  }

  function drawTimeline(ctx, { width, height, stage, evidenceId, activityId }) {
    const small = width < 520;
    const gutter = small ? 13 : Math.max(23, width * .037);
    const axis = gutter + (small ? 49 : width * .112);
    const endX = width - gutter;
    const step = (endX - axis) / 8;
    const active = stage !== 0 && current && current.id === activityId && audio.currentTime <= current.end ? current : null;
    const variant = stage === 0 ? null : variants[activityId];
    const mode = stage === 0 ? '' : evidenceId;
    const accent = '#acb3ff';
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#111626');
    grad.addColorStop(.65, '#1d1940');
    grad.addColorStop(1, '#24284c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * .88, height * .07, 0, width * .88, height * .07, width * .56);
    glow.addColorStop(0, '#6374ee41');
    glow.addColorStop(1, '#6374ee00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const label = small ? 10 : 14;
    const title = small ? 16 : Math.min(32, width * .044);
    const topY = height * .111;
    text(ctx, '旋律调色室', gutter, topY, title, '#f1f2ff', 700);
    const status = active ? '正在试听' : lastStatus ? '读图模式' : variant ? variant.label : '等待试听';
    text(ctx, status, endX, topY, label, active ? '#9aebd7' : '#cbd1fc', 700, 'right');
    segment(ctx, gutter, height * .186, endX, height * .186, '#bcc5ff3e');

    const plotY = height * .307;
    const rowH = height * .204;
    const rowGap = height * .031;
    const lowY = plotY + rowH + rowGap;
    const noteHue = mode === 'tone' && variant ? (variant.voice === 'pluck' ? '#ffcb82' : '#98eddf') : accent;
    rect(ctx, gutter, plotY, endX - gutter, rowH, '#181e3ded', small ? 6 : 10, '#525c92');
    rect(ctx, gutter, lowY, endX - gutter, rowH, '#181e3ded', small ? 6 : 10, '#525c92');
    text(ctx, '主旋律', gutter + (small ? 7 : 14), plotY + rowH * .49, small ? 10 : 16, '#e0e4ff', 700);
    text(ctx, '伴奏', gutter + (small ? 7 : 14), lowY + rowH * .49, small ? 10 : 16, '#e0e4ff', 700);
    text(ctx, '第 1 小节', axis, height * .242, label, '#d6dbff', 700);
    text(ctx, '第 2 小节', axis + step * 4, height * .242, label, '#d6dbff', 700);

    for (let i = 0; i <= 8; i++) {
      const x = axis + i * step;
      segment(ctx, x, plotY, x, lowY + rowH, i % 4 === 0 ? '#7d86b08d' : '#8d95bf38');
    }

    const cursor = active ? Math.min(8, Math.max(0, (audio.currentTime - active.start) * active.variant.bpm / 60)) : null;
    const notes = variant?.notes || melody;
    for (const [pitch, offset, length] of notes) {
      const x = axis + offset * step + 2;
      const y = plotY + rowH * (.714 - (pitch - 60) / 19);
      const playing = cursor !== null && offset <= cursor && cursor < offset + length;
      rect(ctx, x, y, Math.max(3, length * step - 4), Math.max(5, rowH * .14), playing ? '#ffffff' : noteHue, 3);
    }

    if (variant?.harmony) {
      for (const [pitch, offset, length] of variant.harmony) {
        const y = lowY + rowH * (.71 - (pitch - 43) / 22);
        rect(ctx, axis + offset * step + 2, y, Math.max(3, step * length - 4), Math.max(4, rowH * .092), '#82dac2', 3);
      }
    } else {
      segment(ctx, axis + 4, lowY + rowH * .49, endX - 4, lowY + rowH * .49, '#8189bb77');
    }

    if (cursor !== null) {
      const x = axis + step * cursor;
      segment(ctx, x, plotY - 3, x, lowY + rowH + 2, '#ffdb9b', small ? 1.5 : 2.4);
      ctx.beginPath();
      ctx.arc(x, plotY - 4, small ? 3 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffdb9b';
      ctx.fill();
    }

    const bottom = height * .858;
    if (mode === 'tone' && variant && !active) {
      text(ctx, '发音包络示意', gutter, bottom, label, '#d8defd', 700);
      drawEnvelope(ctx, axis + step * 2, bottom - height * .052, endX - axis - step * 2, height * .1, variant.voice);
    } else {
      const footer = lastStatus || (mode === 'score' ? '两次对照都保留主旋律与速度' : `原创两小节　·　${tempo} 拍/分`);
      text(ctx, footer, gutter, bottom, label, '#d8defd');
      if (!small && mode !== 'score' && !lastStatus) text(ctx, '每列代表一拍', endX, bottom, label, '#b4bdf1', 400, 'right');
    }
  }

  const material = {
    lesson: '生活中的音色与织体',
    level: 'middle',
    subject: '音乐',
    context: '初中 · 音乐',
    title: '同一段旋律，为什么听起来像换了情节？',
    description: '听同一旋律的两组对照，分别改变音色或伴奏。',
    tags: '音乐 音色 织体 主旋律 伴奏 节奏 速度 听辨 创作 配乐 旋律',
    sceneTitle: '校园短片配乐',
    sceneTag: '原创有声练习',
    statement: '试做一回校园短片的配乐。听同一条旋律，留意哪些东西变了、哪些保持原样。',
    quoteSource: '原创旋律与试听记录',
    sources: [{ label: '教育部 · 义务教育艺术课程标准', url: 'https://hudong.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html' }],
    intro: [
      { label: '听旋律', value: '试配乐', note: '对照相同素材的两种处理' },
      { label: '核证据', value: '读轨迹', note: '观察每拍和声部变化' }
    ],
    draw: drawTimeline,
    animated: () => Boolean(current && audio && audio.currentTime <= current.end),
    stopPlayback,
    prediction: {
      prompt: '校刊配乐组把同一段旋律试录了两个版本。有同学听完，说场景从轻快的奔跑变成了安静的等待。你觉得应该查什么？',
      options: [
        { id: 'fast', text: '先认定奔跑感来自更快的速度。' },
        { id: 'compare', text: '比较速度、音色和伴奏，看哪一项变了。' },
        { id: 'unsure', text: '只有“听着不一样”还不够，我需要再听。' }
      ],
      placeholder: '我会留意……，因为……'
    },
    evidence: {
      title: '一次只改变一项',
      observationLabel: '听辨提示',
      prompt: '听完每组的两个版本，再选入你用来判断的记录。没开声音时，可以根据轨迹和读图线索作答。',
      items: [
        {
          id: 'tone',
          title: '试听甲、乙',
          quote: '都只有主旋律。留意每个音刚响起和尾音收住时的差别。',
          observation: '两段音符的位置一样。试听结束后可查看单音发音包络示意。',
          thinking: '跟着节拍点手指。如果节拍没有变，声音的哪种特点可能改变了画面的感觉？',
          sceneCaption: '甲、乙只有主旋律。图中音符横向对应时间与时值，纵向位置提示音高。无声时可对比发音轮廓。',
          activity: {
            prompt: '先完整听一段，再点另一段。每段约 4.4 秒。',
            choices: [
              { id: 'pluck', text: '试听甲', play: () => play('pluck'), readout: '两小节，108 拍/分。试听后可看单音发音轮廓。' },
              { id: 'smooth', text: '试听乙', play: () => play('smooth'), readout: '两小节，108 拍/分。试听后可看单音发音轮廓。' }
            ],
            required: ['pluck', 'smooth']
          }
        },
        {
          id: 'texture',
          title: '对照有无伴奏',
          quote: '把乙的主旋律保留下来，再试叠一层低一些的持续和声。',
          observation: '两次播放的主旋律音色、音高、节奏和速度相同。',
          thinking: '伴奏进来后，主旋律还认得出来吗？听到的是声音加快，还是多了一层同时进行的声音？',
          sceneCaption: '保持主旋律轨迹不动，试听第二项时伴奏声部出现持续和弦。',
          activity: {
            prompt: '先听主旋律，再听加入伴奏的版本。',
            choices: [
              { id: 'solo', text: '只听主旋律', play: () => play('solo'), readout: '保留乙的主旋律。只有一个声部。' },
              { id: 'layered', text: '加入伴奏', play: () => play('layered'), readout: '保留乙的主旋律，低音区多出一层持续和声。' }
            ],
            required: ['solo', 'layered']
          }
        },
        {
          id: 'score',
          title: '核对谱面',
          quote: '同一条主旋律 · 两小节 · 每分钟 108 拍。',
          observation: '甲的发音轮廓起音陡、衰减快。乙起音柔、保持得更久。有无伴奏对照保留乙的音色，只改变同时出现的声部。',
          thinking: '用两个对照分开解释：哪次是单音发音的质感变了，哪次是声部层次变了？',
          sceneCaption: '两次对照共用一条主旋律和同一速度。主旋律上的色块表示音符位置和时值。'
        }
      ],
      requiredGroups: [
        { ids: ['tone'], hint: '分别试听甲、乙后，选入这一组记录。' },
        { ids: ['texture'], hint: '分别查看有无伴奏的两次记录。' },
        { ids: ['score'], hint: '选入谱面证据，写清哪些条件相同。' }
      ],
      solution: '甲、乙速度、音符位置和时值相同，模型改变了音色的谐波和每个音的强弱起落。有无伴奏的比较保留同一主旋律音色，改变了同时进行的声部，形成不同的织体。'
    },
    writing: {
      prompt: '你会选哪个版本配「安静等候」？用两条听辨或读图证据解释。也可选别的感觉，说清声音和场景怎样联系。',
      placeholder: '我会用……。与……相比，它……，两者的……都一样。',
      model: '我会选「加入伴奏」的版本配安静等候。甲乙都是108拍/分，乙的起音较缓，声音在相同时值内保持得更久。在乙的旋律上加入低音区和声后，两层声音同时进行。我觉得这种连贯、有底色的听感适合等候。',
      criteria: ['用几拍或谱面核对速度相同。', '分别给出音色和声部层次的证据。', '把自己的听感和证据对应起来。']
    },
    transfer: {
      passage: '下面是新旋律的丙、丁两个版本。调音单显示，两段使用同一种音色，旋律的音高顺序相同，都没有伴奏。丙的四拍计时为 2.50 秒，丁约 1.82 秒。',
      auditions: [
        { id: 'third', text: '试听丙', play: () => play('third') },
        { id: 'fourth', text: '试听丁', play: () => play('fourth') }
      ],
      question: '丁听起来更紧凑。这个新对照中，哪项发生了变化？哪条证据最直接？',
      options: [
        { id: 'tempo', text: '丁的速度比丙快。', feedback: '同样四拍，丁用时更短，说明每拍间隔缩短。' },
        { id: 'timbre', text: '丁用了另一种主旋律音色。', feedback: '调音单记录两段音色一致，请再比较四拍用时。' },
        { id: 'texture', text: '丁增加了伴奏。', feedback: '这次两段都只有主旋律，声部层次没有变化。' }
      ],
      correct: 'tempo',
      evidence: [
        { id: 'four-beats', text: '丙、丁走完四拍各用 2.50 秒和约 1.82 秒。', feedback: '拍数相同而用时不同，直接支持速度有变化。' },
        { id: 'same-notes', text: '丙、丁的音高顺序相同。', feedback: '这条能排除音高顺序变化，不能确定谁更快。' },
        { id: 'without-pad', text: '两段都没有伴奏。', feedback: '这条能排除声部变化，不能比较拍子的快慢。' }
      ],
      correctEvidence: 'four-beats',
      closing: '遇到两个“不一样”的版本，先听、再查时间与声部，一次只比较一种变化。'
    }
  };
  cases['music-arrangement'] = material;
})();

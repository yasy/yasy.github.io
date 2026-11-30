(() => {
  'use strict';

  const catalog = (window.WeduSubjectCases ||= {});
  const basic = 'https://hudong.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html';
  const renewedStandards = 'https://www.ictr.edu.cn/Uploads/File/2025/12/01/2025%E5%B9%B412%E6%9C%88%E7%9B%AE%E5%BD%95.20251201190727.pdf';
  const card = (label, value, note, amount) => ({ label, value, note, amount });
  const pendulums = [
    { id: 'base', label: 'A 基准摆', length: 25, mass: 30, color: '#5bd0c2' },
    { id: 'long', label: 'B 加长摆', length: 100, mass: 30, color: '#ffc97a' },
    { id: 'heavy', label: 'C 换重锤', length: 25, mass: 60, color: '#c5abff' }
  ];
  const period = length => 2 * Math.PI * Math.sqrt(length / 100 / 9.81);
  const trialTime = length => (10 * period(length)).toFixed(1);
  const trialCard = ({ label, length, mass }) => card(label, trialTime(length) + ' 秒', `${length} cm · ${mass} g · 10 次摆动`, Number(trialTime(length)) / 25);

  function pendulumDraw(ctx, { width, height, stage, evidenceId, activityId, elapsed }) {
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#143e4a');
    background.addColorStop(1, '#131f3a');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const titleSize = Math.min(30, width / 24);
    const title = (words, x, y, size, color, weight = 600) => {
      ctx.font = `${weight} ${size}px "Microsoft YaHei", sans-serif`;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(words, x, y);
    };
    title('摆的对照实验', width / 2, height * .105, titleSize, '#edf9fc', 700);
    title('起始角相同 · 模型数据', width / 2, height * .185, Math.max(11, titleSize * .64), '#b5d1db');
    for (const [index, pendulum] of pendulums.entries()) {
      const x = width * (.18 + .32 * index);
      const y = height * .34;
      const length = height * .44 * pendulum.length / 100;
      const isCompared = stage > 0 && (pendulum.id === 'base' || (evidenceId === 'length' ? pendulum.id === 'long' : pendulum.id === 'heavy'));
      const read = activityId === pendulum.id;
      const angle = (.14) * (isCompared ? Math.cos(2 * Math.PI * elapsed / period(pendulum.length)) : 1);
      const endX = x + length * Math.sin(angle);
      const endY = y + length * Math.cos(angle);
      ctx.strokeStyle = read ? '#fff' : isCompared ? pendulum.color : '#9ab4bf87';
      ctx.lineWidth = read ? 3.2 : 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.fillStyle = '#f0f6ea';
      ctx.fillRect(x - width * .09, y - 5, width * .18, 6);
      ctx.beginPath();
      ctx.arc(endX, endY, Math.max(6, width * (pendulum.mass === 60 ? .018 : .014)), 0, Math.PI * 2);
      ctx.fillStyle = pendulum.color;
      ctx.fill();
      title(pendulum.label, x, height * .86, Math.max(11, titleSize * .76), pendulum.color, 700);
      const footer = read ? trialTime(pendulum.length) + ' 秒 / 10 次' : pendulum.length + ' cm · ' + pendulum.mass + ' g';
      title(footer, x, height * .928, Math.max(9, titleSize * .62), '#e3edf1');
    }
  }

  catalog.science = {
    level: 'primary',
    subject: '科学',
    lesson: '摆的对照实验',
    context: '小学·科学',
    theme: 'science',
    title: '摆得快慢，和什么有关？',
    description: '动手比较摆长和摆锤质量，用同一口径解释摆的快慢。',
    statement: '在小角度模型中，一次完整来回记一次。用摆动10次的时间比较快慢。',
    sceneTitle: '摆的对照实验',
    sceneTag: '模拟计时',
    quoteSource: '小角度摆的教学模拟',
    intro: [card('A 基准摆', '25 cm', '摆锤30 g'), card('B 加长摆', '100 cm', '摆锤30 g'), card('C 换重锤', '25 cm', '摆锤60 g')],
    sources: [{ label: '教育部义务教育科学课程标准', url: basic }, { label: 'OpenStax·简谐摆', url: 'https://openstax.org/books/university-physics-volume-1/pages/15-4-pendulums' }],
    prediction: {
      prompt: '做两次比较。一次只换长绳，一次只换大质量摆锤。起始角度都一样。你猜哪一种改动会使摆动10次的时间明显变长？',
      options: [
        { id: 'length', text: '只把摆长加长。' },
        { id: 'mass', text: '只让摆锤变重。' },
        { id: 'both', text: '两种改动都会使10次摆动用时变长。' }
      ],
      placeholder: '我猜……，我想比较……'
    },
    evidence: {
      title: '只改一个条件，比较用时',
      observationLabel: '怎样比较',
      prompt: '把同一对摆的两条计时记录都读完，再把这组比较选入证据。',
      items: [
        {
          id: 'length', title: '只变摆长', quote: 'A 与 B 的摆锤都为30 g，起始角度都约8°。',
          observation: 'A 的摆长25 cm，B 的摆长100 cm。摆长从悬点量到摆锤中心。',
          thinking: '两组都摆动10次，用时长的一组摆得怎样？',
          sceneCaption: '同样的摆锤与起始角度下比较短摆与长摆。读数为模型计时。',
          visual: [card('A', '25 cm', '摆锤30 g'), card('B', '100 cm', '摆锤30 g')],
          activity: {
            prompt: '播放或查看两条10次计时',
            choices: [
              { id: 'base', text: 'A 基准摆', readout: '摆动10次约用10.0秒。', visual: [trialCard(pendulums[0])] },
              { id: 'long', text: 'B 加长摆', readout: '摆动10次约用20.1秒。', visual: [trialCard(pendulums[1])] }
            ],
            required: ['base', 'long']
          }
        },
        {
          id: 'mass', title: '只变摆锤质量', quote: 'A 与 C 的摆长都为25 cm，起始角度都约8°。',
          observation: 'A 的摆锤30 g，C 的摆锤60 g。',
          thinking: '现在只改变摆锤质量，10次摆动用时有可见差别吗？',
          sceneCaption: '在相同摆长和起始角度下比较轻摆锤与重摆锤。',
          visual: [card('A', '30 g', '摆长25 cm'), card('C', '60 g', '摆长25 cm')],
          activity: {
            prompt: '查看两条10次计时',
            choices: [
              { id: 'base', text: 'A 基准摆', readout: '摆动10次约用10.0秒。', visual: [trialCard(pendulums[0])] },
              { id: 'heavy', text: 'C 换重锤', readout: '摆动10次约用10.0秒。', visual: [trialCard(pendulums[2])] }
            ],
            required: ['base', 'heavy']
          }
        }
      ],
      requiredGroups: [
        { ids: ['length'], hint: '先选入只改变摆长的两条计时。' },
        { ids: ['mass'], hint: '再选入只改变摆锤质量的两条计时。' }
      ],
      solution: '同样的起始角度和计时口径下，加长摆用时明显变长。只增大摆锤质量时，两次模拟计时相同。'
    },
    writing: {
      prompt: '用两组数据说明哪一种改动会让摆变慢。每组都说清保持了哪些条件。',
      placeholder: 'A 和 B 都……，只改变……。A 和 C 都……，只改变……。',
      model: 'A、B 的摆锤和起始角度相同，摆长从25 cm增加到100 cm后，10次用时从约10.0秒变为20.1秒。A、C 的摆长和起始角度相同，换重锤后同为约10.0秒。小角度模型里，加长摆会变慢。',
      criteria: ['明确一次只改变的条件。', '两组比较都用10次摆动的用时。', '结论限定在课件的比较条件下。']
    },
    transfer: {
      passage: '另一轮模拟均从约8°开始：甲摆长40 cm、摆锤30 g，10次用时12.7秒。乙摆长90 cm、摆锤30 g，10次用时19.0秒。丙摆长90 cm、摆锤60 g，10次用时19.0秒。',
      question: '要检验摆长，应该怎样比较？选出一对直接支持判断的记录。',
      options: [
        { id: 'longer', text: '保持摆锤质量相同，摆长90 cm的用时更长。', feedback: '两次只换摆长，而且10次摆动的用时不同。' },
        { id: 'heavier', text: '摆锤越重就摆得越慢。', feedback: '到相同摆长的记录里找一找，换重锤前后用时怎样。' }
      ],
      correct: 'longer',
      evidence: [
        { id: 'ab', text: '甲与乙，摆锤同为30 g，用时12.7秒和19.0秒。', feedback: '这对记录加长了摆，其他所列条件相同。' },
        { id: 'ac', text: '甲与丙，摆长、摆锤质量都不同。', feedback: '同时变两个量，无法仅凭这对记录把差别归给摆长。' }
      ],
      correctEvidence: 'ab',
      closing: '比较条件时先固定其他因素，再用相同次数的用时判定快慢。'
    },
    animated: true,
    draw: pendulumDraw
  };

  const lux = [30, 30, 30, 85, 30, 30];
  const visibleSamples = (interval) => lux
    .map((value, time) => ({ value, time }))
    .filter(({ time }) => time % interval === 0);
  function luxCards(samples) {
    if (samples.length <= 3) {
      return samples.map(({ value, time }) => card(`第${time}秒`, `${value} lx`, value >= 50 ? '达到提示阈值' : '低于50 lx', value / 100));
    }
    return [0, 2, 4].map(index => {
      const [start, end] = samples.slice(index, index + 2);
      const peak = Math.max(start.value, end.value);
      const note = peak >= 50 ? `第${end.time}秒达到50 lx阈值` : '两个读数均低于50 lx';
      return card(`第${start.time}–${end.time}秒`, `${start.value} / ${end.value} lx`, note, peak / 100);
    });
  }
  const mean = readings => readings.reduce((total, value) => total + value, 0) / readings.length;
  const averages = [mean(lux.slice(0, 3)), mean(lux.slice(3))];

  catalog.info = {
    level: 'middle',
    subject: '信息科技',
    lesson: '采样与信息表达',
    context: '初中·信息科技',
    theme: 'info',
    title: '屏幕没有尖峰，真的没有吗？',
    description: '将原始光照读数和稀疏采样、分组平均的显示结果对照。',
    statement: '走廊光线只在短时间里变亮。换一种显示规则，屏幕还能不能把这次变化留住？',
    sceneTitle: '光照监测台',
    sceneTag: '模拟读数',
    quoteSource: '原创情境与教学模拟数据',
    intro: [card('监测对象', '走廊光照', '连续查看6秒'), card('提示阈值', '50 lx', '达到或超过即提示'), card('比较任务', '同一信号', '只改取数或显示方法')],
    sources: [{ label: '教育部义务教育信息科技课程标准', url: basic }],
    prediction: {
      prompt: '走廊屏幕显示的读数都低于50 lx。有同学说，这六秒里一定从没出现达到50 lx的读数。你怎么看？',
      options: [
        { id: 'never', text: '只要屏幕上没显示，就可以断定没有。' },
        { id: 'inspect', text: '先看每隔几秒取数，以及屏幕有没有处理读数。' },
        { id: 'always', text: '所有监测屏幕都会漏掉短时变化。' }
      ],
      placeholder: '我想先确认屏幕上的读数从哪儿来。'
    },
    evidence: {
      title: '同一信号，换两种呈现方式',
      observationLabel: '核对什么',
      prompt: '比较同一段模拟光照的原始采样、隔点采样与分组平均。两张证据卡都读完。',
      items: [
        {
          id: 'sampling', title: '稀疏采样', quote: '每秒一次，或从第0秒起每2秒一次。',
          observation: '两种取法从同一个时间点开始，使用同一段原始记录。',
          thinking: '亮起来的那一秒有没有被隔点采样录进来？',
          sceneCaption: '比较每秒取数与每两秒取数的光照读数。',
          visual: [card('采样间隔', '1秒 / 2秒', '从第0秒开始'), card('阈值', '50 lx', '寻找达到阈值的读数')],
          activity: {
            prompt: '切换采样间隔',
            choices: [
              { id: 'second', text: '每1秒采样', readout: '第0–5秒依次为30、30、30、85、30、30 lx，第3秒达到阈值。', visual: luxCards(visibleSamples(1)) },
              { id: 'stride', text: '每2秒采样', readout: '只保留第0、2、4秒，三条记录均为30 lx。', visual: luxCards(visibleSamples(2)) }
            ],
            required: ['second', 'stride']
          }
        },
        {
          id: 'display', title: '分组平均', quote: '已经取得每秒读数，屏幕每3个数显示一次平均值。',
          observation: '采样完整时也可能看不见一个瞬时的高读数。',
          thinking: '在哪个步骤里，85 lx不再单独显示？',
          sceneCaption: '每三个读数分成一组。比较逐点显示和分组平均显示。',
          visual: [card('处理前', '6个读数', '每秒1个'), card('处理后', '2个平均值', '每组3个')],
          activity: {
            prompt: '切换屏幕显示规则',
            choices: [
              { id: 'raw', text: '逐个显示', readout: '完整显示6条读数，其中第3秒为85 lx。', visual: luxCards(visibleSamples(1)) },
              { id: 'mean', text: '显示平均值', readout: '第0–2秒平均30 lx，第3–5秒平均约48.3 lx，显示值均低于阈值。', visual: averages.map((value, index) => card(index ? '第3–5秒' : '第0–2秒', `${value.toFixed(1)} lx`, '3个读数的平均值', value / 100)) }
            ],
            required: ['raw', 'mean']
          }
        }
      ],
      requiredGroups: [{ ids: ['sampling'], hint: '比较两种取数间隔，找出哪一秒没有录到。' }, { ids: ['display'], hint: '再比较逐个显示和分组平均，区分加工与漏采。' }],
      solution: '这次瞬时高读数出现在第3秒。从第0秒每2秒取数会跳过这一秒。每秒都取数但分组求平均时，85 lx已经被采集，屏幕却只显示所在组的平均值约48.3 lx。'
    },
    writing: {
      prompt: '用这次的具体读数解释屏幕上看不见尖峰的两种原因。',
      placeholder: '第……秒实际记录了……。每两秒取数时……。如果改成分组平均……。',
      model: '原始记录第3秒达到85 lx。每两秒从第0秒采样只取到第0、2、4秒，所以没有录下它。若每秒取数后每组三个求平均，第3–5秒显示约48.3 lx，单独的85 lx仍留在原始记录里。',
      criteria: ['引用尖峰所在时刻和数值。', '分清没有采到与采到但没有单独显示。', '说明本例取数间隔与起点，避免推广到所有屏幕。']
    },
    transfer: {
      passage: '另一台模型设备每秒光照读数依次为6、14、6、6 lx，对应第0、1、2、3秒。它从第0秒起每2秒取一次，提示阈值为10 lx。',
      question: '为什么这台设备没有提示？选出能直接支持解释的一条证据。',
      options: [
        { id: 'skip', text: '第1秒的高读数没被采到。', feedback: '间隔为2秒且从第0秒开始，设备只取第0和第2秒。' },
        { id: 'mean', text: '记录都有，只是显示了平均值。', feedback: '题目只说每2秒取数，没有说明进行了求平均。' }
      ],
      correct: 'skip',
      evidence: [
        { id: 'points', text: '实际取到的第0、2秒都是6 lx，第1秒有14 lx。', feedback: '这对照点明了阈值以上的读数被跳过。' },
        { id: 'later', text: '第3秒读数是6 lx。', feedback: '只看末尾读数，无法解释为什么缺少第1秒的高值。' }
      ],
      correctEvidence: 'points',
      closing: '看到一张监测图时先问采了哪些时刻、怎样处理，再判断能从图上得到什么。'
    }
  };

  const draftJudge = (width, goodLook) => width > 98 && width <= 102 && goodLook;
  const validJudge = (width, goodLook) => width >= 98 && width <= 102 && goodLook;
  const inspection = (id, name, width, goodLook) => {
    const output = draftJudge(width, goodLook) ? '合格' : '复核';
    const expected = validJudge(width, goodLook) ? '合格' : '复核';
    return {
      id,
      text: name,
      readout: `样品${width.toFixed(1)} mm，${goodLook ? '无裂纹' : '有裂纹'}。规则应判${expected}，程序实际判${output}。`,
      visual: [card('尺寸', `${width.toFixed(1)} mm`, '允许区间98–102 mm'), card('外观', goodLook ? '无裂纹' : '有裂纹', '与尺寸条件同时检查'), card('输出', output, `按规则应判${expected}`)]
    };
  };
  const retest = (id, text, verifyAppearance) => {
    const samples = [[97.9, true], [98, true], [102, true], [102.1, true], [100, true], [100, false]];
    const results = samples.map(([width, goodLook]) => validJudge(width, !verifyAppearance || goodLook) ? '合格' : '复核');
    return {
      id,
      text,
      readout: `无裂纹的97.9、98.0、102.0、102.1、100.0 mm样品依次判${results.slice(0, 5).join('、')}；有裂纹的100.0 mm样品判${results[5]}。`,
      visual: [card('98.0 mm无裂纹', results[1], '规则应判合格'), card('102.1 mm无裂纹', results[3], '规则应判复核'), card('100.0 mm有裂纹', results[5], '规则应判复核')]
    };
  };

  catalog.computing = {
    level: 'high',
    subject: '信息科技',
    lesson: '条件判断与边界测试',
    context: '高中·信息科技',
    theme: 'computing',
    tags: '信息技术 边界测试 条件判断',
    title: '程序说合格，边界值测过吗？',
    description: '输入边界和组合样例，依据输出修正程序中的条件。',
    statement: '校内模型验收规则规定：边长在98–102 mm之间（含端点），同时外观无裂纹，才能判为合格。',
    sceneTitle: '分类规则测试台',
    sceneTag: '教学模拟',
    quoteSource: '原创情境与教学模拟数据',
    intro: [card('尺寸规则', '98–102 mm', '包括98与102'), card('外观规则', '无裂纹', '与尺寸要求同时满足'), card('输出', '合格 / 复核', '输入是课堂模拟样例')],
    sources: [{ label: '课程教材研究所 · 高中信息科技课标修订解读目录', url: renewedStandards }],
    prediction: {
      prompt: '用一个100 mm且无裂纹的样品测试，程序输出合格。仅凭这个样例，能确认程序写对了吗？',
      options: [
        { id: 'one', text: '能，普通的合格样品已经测过。' },
        { id: 'edges', text: '还要测边界及两项条件只满足一项的情况。' },
        { id: 'appearance', text: '只需多试几次同样的合格样品。' }
      ],
      placeholder: '我还想测……，因为这个输入可以检查……'
    },
    evidence: {
      title: '预期输出和程序输出逐条核对',
      observationLabel: '核对什么',
      prompt: '用边界样例检查区间，再用外观样例检查“同时满足”。实际输出来自本课件内置的待检规则。',
      items: [
        {
          id: 'edges', title: '测试边界', quote: '四个样品均无裂纹，只改变边长。',
          observation: '上下限的两个端点、各略超出端点的样品，分别应怎样分类？',
          thinking: '哪一个样例最能帮助定位比较符号错误？',
          sceneCaption: '选择样品后显示按验收规则的预期结果和实际程序输出。',
          visual: [card('允许区间', '98–102 mm', '两个端点均包含'), card('固定条件', '无裂纹', '仅改变样品边长')],
          activity: {
            prompt: '运行四条边界检查',
            choices: [inspection('below', '97.9 mm', 97.9, true), inspection('minimum', '98.0 mm', 98, true), inspection('maximum', '102.0 mm', 102, true), inspection('above', '102.1 mm', 102.1, true)],
            required: ['below', 'minimum', 'maximum', 'above']
          }
        },
        {
          id: 'and', title: '组合测试', quote: '两个样品均为100 mm，外观条件不同。',
          observation: '尺寸满足时，仍需判断外观条件。',
          thinking: '这个对照说明条件之间应使用“且”还是“或”？',
          sceneCaption: '尺寸相同的两个教学样品分别无裂纹和有裂纹。',
          visual: [card('固定尺寸', '100 mm', '均符合允许区间'), card('变化条件', '外观', '有裂纹或无裂纹')],
          activity: {
            prompt: '比较同尺寸的两条测试',
            choices: [inspection('clean', '外观无裂纹', 100, true), inspection('cracked', '外观有裂纹', 100, false)],
            required: ['clean', 'cracked']
          }
        },
        {
          id: 'retest', title: '按两个改法复测', quote: '两个改法都把下限改为包含98 mm，上限仍包含102 mm，区别在于是否继续检查裂纹。',
          observation: '对比两次复测，特别留意有裂纹的100.0 mm样品。',
          thinking: '哪个改法修好已发现的错误，同时保留了验收规则？',
          sceneCaption: '复测两种改法的实际输出，分别核对尺寸边界和裂纹条件。',
          activity: {
            prompt: '对照两种修正方案的测试结果',
            choices: [retest('keep', '保留裂纹检查', true), retest('remove', '省去裂纹检查', false)],
            required: ['keep', 'remove']
          }
        }
      ],
      requiredGroups: [{ ids: ['edges'], hint: '用上下限样例核对是否包含端点。' }, { ids: ['and'], hint: '再加入同尺寸的外观对照，检查是否同时判断两项。' }, { ids: ['retest'], hint: '对照两个改法的复测记录，验证哪一个符合原规则。' }],
      solution: '98.0 mm且无裂纹应判合格，待检程序却判复核。把尺寸下限的 > 98 改为 ≥ 98，继续保留 ≤ 102 和无裂纹的“且”关系，再复测。'
    },
    writing: {
      prompt: '写一则测试报告。给出能定位错误的样例、修正后的条件和一条保留外观检查的理由。',
      placeholder: '当输入……时，预期……，实际……。因此应改为……。同时……。',
      model: '98.0 mm且无裂纹按规则应合格，程序却输出复核。将下限比较从“> 98”改为“≥ 98”并保留裂纹检查后，复测中98.0 mm无裂纹样品判合格，100.0 mm有裂纹样品仍判复核。上限仍按原规则处理。',
      criteria: ['同时给出出错输入、预期与实际输出。', '只修正有证据支持的下限条件。', '用复测结果核对上下限和外观要求。']
    },
    transfer: {
      passage: '另一项校本登记规则规定：评分60至90分（含60和90）且登记已确认才算达标。程序把60分且已确认判为未达标，把90分且已确认判为达标，把75分但未确认判为未达标。',
      question: '优先检查哪一处条件？选出最直接的测试证据。',
      options: [
        { id: 'lower', text: '检查下限是否包含60。', feedback: '含下限且满足其他条件的样例应该达标。' },
        { id: 'upper', text: '先把上限改成不含90。', feedback: '90分正是规则包含的端点，当前结果符合。' },
        { id: 'remove', text: '取消登记确认条件。', feedback: '规则明确要求确认。取消它会破坏规则。' }
      ],
      correct: 'lower',
      evidence: [
        { id: 'sixty', text: '60分且已确认，预期达标，实际未达标。', feedback: '这个不一致刚好出现在下限。' },
        { id: 'ninety', text: '90分且已确认，实际达标。', feedback: '它检查了上限，不能直接定位下限错误。' }
      ],
      correctEvidence: 'sixty',
      closing: '把规则、输入、预期、实际分开记录。修正后再测边界和条件组合。'
    }
  };

  const frameModels = [
    { id: 'zero', text: '无斜撑框架', displacement: 12, mass: 54 },
    { id: 'single', text: '单斜撑框架', displacement: 3, mass: 64 },
    { id: 'double', text: '双斜撑框架', displacement: 2, mass: 72 }
  ];
  const frameMeasure = (model, kind) => ({
    id: model.id,
    text: model.text,
    readout: kind === 'displacement'
      ? `施加相同的1 N横向力，顶部偏移${model.displacement} mm。`
      : `框架质量${model.mass} g，顶部偏移${model.displacement} mm。`,
    visual: [card('顶部偏移', model.displacement + ' mm', '相同1 N横向力', model.displacement / 12), card('模型质量', model.mass + ' g', '此处单独核对质量约束')]
  });

  catalog.design = {
    level: 'high',
    subject: '技术与工程',
    lesson: '结构试验与设计评价',
    context: '高中·技术与工程',
    theme: 'design',
    tags: '通用技术 斜撑 稳定性 结构试验',
    title: '加斜撑越多，模型就越好吗？',
    description: '比较同一横向力下的偏移量，再按质量限制选择桌面模型方案。',
    statement: '为学校展览选一款桌面框架模型。方案须满足顶部偏移不超过4 mm、质量不超过65 g。',
    sceneTitle: '桌面框架测试台',
    sceneTag: '模拟测试',
    quoteSource: '原创桌面模型情境与模拟数据',
    intro: [card('相同测试', '1 N', '横向力与固定条件相同'), card('偏移要求', '≤ 4 mm', '顶部相对原位置移动'), card('质量要求', '≤ 65 g', '桌面展示模型限制')],
    sources: [{ label: '课程教材研究所 · 高中技术与工程课标修订解读', url: 'https://www.ictr.edu.cn/curriculum_reform/ke/detail/6046.html' }],
    prediction: {
      prompt: '同伴说“双斜撑偏移最小，就直接选它”。这条理由够用吗？',
      options: [
        { id: 'smallest', text: '够用，只比较顶部偏移。' },
        { id: 'both', text: '要同时看偏移和质量两条要求。' },
        { id: 'fewest', text: '够用，只看模型用了几根斜撑。' }
      ],
      placeholder: '我会先查……，还需要查……。'
    },
    evidence: {
      title: '做公平对照，再按约束选择',
      observationLabel: '观察什么',
      prompt: '先对照有无斜撑时的顶部偏移，再核对三种方案的质量和偏移是否同时满足要求。',
      items: [
        {
          id: 'brace', title: '相同横向力', quote: '同尺寸、同杆件材料、同固定条件。比较无斜撑与单斜撑。',
          observation: '只变是否增加一根斜撑，施加同样的横向力。',
          thinking: '两种模型的顶部偏移相差多少？比较范围是什么？',
          sceneCaption: '教学桌面模型在相同横向力下的偏移读数。',
          visual: [card('固定条件', '1 N', '推力、材料、尺寸与固定相同'), card('只改变', '是否加斜撑', '比较顶部位置变化')],
          activity: {
            prompt: '运行两条模型记录',
            choices: frameModels.slice(0, 2).map(model => frameMeasure(model, 'displacement')),
            required: ['zero', 'single']
          }
        },
        {
          id: 'criteria', title: '检查两项约束', quote: '选择顶部偏移≤4 mm，且质量≤65 g的框架模型。',
          observation: '三种方案有不同的位移和质量，要逐条检查。',
          thinking: '偏移最小和符合全部要求，是否指向同一方案？',
          sceneCaption: '逐一查看三种桌面框架模型的质量和顶部偏移。',
          visual: [card('顶部偏移', '≤ 4 mm', '先检查是否超限'), card('质量上限', '65 g', '再检查是否超限')],
          activity: {
            prompt: '查看三张模型记录',
            choices: frameModels.map(model => frameMeasure(model, 'both')),
            required: ['zero', 'single', 'double']
          }
        }
      ],
      requiredGroups: [{ ids: ['brace'], hint: '先用同横向力的两个模型解释加入斜撑后的变化。' }, { ids: ['criteria'], hint: '再核对三种方案的质量和偏移是否同时满足要求。' }],
      solution: '模拟中，同力下加单斜撑后顶部偏移从12 mm减到3 mm。双斜撑虽为2 mm，质量72 g超限。单斜撑3 mm、64 g，两项都符合展示要求。'
    },
    writing: {
      prompt: '写出推荐方案。用同力对照说明斜撑起到的作用，再用两个限制解释方案选择。',
      placeholder: '同样的横向力下……。展示要求是……，因此我推荐……。',
      model: '相同横向力下，无斜撑模型顶部偏移12 mm，单斜撑模型3 mm。在这次教学比较里，斜撑使偏移变小。推荐单斜撑，3 mm和64 g都合格。双斜撑虽偏移更小，但72 g超过展示的质量限制。',
      criteria: ['把相同测试条件和两组偏移写清。', '用两项限制而非一个最好数值作决定。', '把结论限制在这些桌面教学模型和这次测试。']
    },
    transfer: {
      passage: '另一次桌面展示允许顶部偏移≤6 mm，模型质量≤60 g。同一条件下，甲偏移5 mm、质量55 g，乙偏移3 mm、质量64 g，丙偏移8 mm、质量50 g。',
      question: '按新要求应选谁？选出能直接同时核对两项数据的依据。',
      options: [
        { id: 'first', text: '甲，两项都符合。', feedback: '甲的5 mm和55 g分别在两个上限以内。' },
        { id: 'second', text: '乙，因为偏移最小。', feedback: '乙的质量64 g超过60 g，仍有一项超限。' },
        { id: 'third', text: '丙，因为质量最低。', feedback: '丙偏移8 mm，超过6 mm上限。' }
      ],
      correct: 'first',
      evidence: [
        { id: 'both-values', text: '甲偏移5 mm且质量55 g。', feedback: '可用同一份记录与两项上限分别比较。' },
        { id: 'one-value', text: '乙偏移只有3 mm。', feedback: '只支持一个条件，无法证明乙达到全部要求。' }
      ],
      correctEvidence: 'both-values',
      closing: '先做同条件对照，再按任务要求比较多个指标。模型记录仅适用于给定的课堂场景。'
    }
  };
})();

(() => {
  'use strict';

  const cases = window.WeduSubjectCases ||= {};
  const curriculum = 'https://hudong.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html';
  const source = label => [{ label, url: curriculum }];
  const view = (label, value, note, amount) => ({ label, value, note, amount });

  let sound;
  let playing = [];
  let beatRequest = 0;

  function stopBeats() {
    beatRequest++;
    for (const oscillator of playing) {
      try { oscillator.stop(); } catch { /* The note may already have ended. */ }
    }
    playing = [];
  }

  async function playBeats(group) {
    stopBeats();
    const request = beatRequest;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try {
      sound ||= new Audio();
      if (sound.state === 'suspended') await sound.resume();
      if (request !== beatRequest) return true;
      for (let i = 0; i < 6; i += 1) {
        const at = sound.currentTime + .045 + i * .41;
        const hit = sound.createOscillator();
        const volume = sound.createGain();
        hit.type = 'sine';
        hit.frequency.setValueAtTime(660, at);
        volume.gain.setValueAtTime(.001, at);
        volume.gain.linearRampToValueAtTime(i % group === 0 ? .14 : .043, at + .009);
        volume.gain.exponentialRampToValueAtTime(.001, at + .12);
        hit.connect(volume).connect(sound.destination);
        hit.start(at);
        hit.stop(at + .13);
        hit.onended = () => { hit.disconnect(); volume.disconnect(); };
        playing.push(hit);
      }
      return true;
    } catch {
      if (request === beatRequest) stopBeats();
      return false;
    }
  }

  cases.music = {
    lesson: '听节拍，找强拍', level: 'primary', subject: '音乐', context: '小学高年级 · 音乐',
    title: '一样快的六个声音，为什么拍法不同？',
    description: '听两组六拍，比较强拍间隔，分辨二拍与三拍。',
    sceneTitle: '节拍听辨台', sceneTag: '原创有声练习',
    statement: '用拍手跟上同样速度的六个声音。听哪几拍更响，再判断强拍如何分组。',
    quoteSource: '原创节拍练习', sources: source('教育部 · 义务教育艺术课程标准'), stopPlayback: stopBeats,
    intro: [view('听速度', '均匀的间隔', '两个片段各有六拍'), view('找强拍', '留意哪拍更响', '用拍手或敲桌轻跟')],
    prediction: {
      prompt: '老师放了两段都一样快、各有六个声音的节拍。它们会是同一种拍法吗？',
      options: [{ id: 'same', text: '速度一样，拍法一定一样。' }, { id: 'different', text: '如果强拍的位置不同，拍法可以不同。' }, { id: 'listen', text: '我想先听一听。' }],
      placeholder: '我猜……，因为……'
    },
    evidence: {
      title: '先听，再数强拍', observationLabel: '听辨线索',
      prompt: '分别试听甲、乙，跟拍并记录强拍。无声时可对照屏幕上的强弱记录。再核对两段的速度条件。',
      items: [
        {
          id: 'beats', title: '听甲和乙', quote: '每个片段都可重复听。',
          observation: '两个片段都是同样音色的六个声音。听到较响的拍子，就轻点一下桌面。',
          thinking: '相邻强拍的位置编号相差几？用这个差来判断每组有几拍。',
          sceneCaption: '可分别试听甲、乙，并查看强弱记录。',
          visual: [view('片段甲', '点击试听', '边听边数'), view('片段乙', '点击试听', '找下一次重音')],
          activity: {
            prompt: '点一下播放，听完再选另一段。',
            choices: [
              { id: 'two', text: '试听甲', readout: '1、3、5拍较强，强弱分组为「强弱｜强弱｜强弱」。', play: () => playBeats(2),
                visual: [view('第1、2拍', '强　弱', '第一组'), view('第3、4拍', '强　弱', '第二组'), view('第5、6拍', '强　弱', '第三组')] },
              { id: 'three', text: '试听乙', readout: '1、4拍较强，强弱分组为「强弱弱｜强弱弱」。', play: () => playBeats(3),
                visual: [view('第1、2、3拍', '强　弱　弱', '第一组'), view('第4、5、6拍', '强　弱　弱', '第二组')] }
            ],
            required: ['two', 'three']
          }
        },
        {
          id: 'same-rate', title: '核对速度', quote: '甲、乙相邻两拍的间隔相同。',
          observation: '两段只改变了周期性重音的位置。音色、拍间隔和总拍数相同。',
          thinking: '比较的是节拍怎样分组，还是声音是快是慢？',
          sceneCaption: '两段均保持匀速，改变的是重音分组。',
          visual: [view('相同', '速度与总拍数', '两段都六拍'), view('变化', '强拍出现位置', '听一听第3、4拍')]
        }
      ],
      requiredGroups: [{ ids: ['beats'], hint: '先分别试听甲和乙，再选入听辨记录。' }, { ids: ['same-rate'], hint: '也选入速度条件，说明比较时保持了什么。' }],
      solution: '甲每两拍出现一次强拍，乙每三拍一次。它们速度相同，节拍分组不同。本例只用周期性重音帮助听出二拍与三拍。'
    },
    writing: {
      prompt: '用两句话告诉同学，你怎样从听到的强拍分辨甲和乙？',
      placeholder: '甲的强拍在……，乙在……。两段速度……，但分组……。',
      model: '甲的第1、3、5拍较强，两拍一组。乙的第1、4拍较强，三拍一组。两段速度相同，我用强拍再次出现的位置分辨拍法。',
      criteria: ['写出两段强拍的位置或分组。', '说清楚这次听到的差异与速度无关。']
    },
    transfer: {
      passage: '同学敲了九拍，每拍间隔相同，第1、4、7拍较重，其他拍较轻。她随后把所有拍子均匀放慢，重拍的位置保持原样。',
      question: '放慢后，重音仍怎样分组？哪条证据能说明？',
      options: [{ id: 'two', text: '变成两拍一组。', feedback: '放慢没有改变每次重音隔着的拍数。' }, { id: 'three', text: '仍是三拍一组。', feedback: '每过三拍出现下一次重音，所以分组保留。' }, { id: 'none', text: '没有固定分组。', feedback: '请把1、4、7依次连起来，找重音之间的拍数。' }],
      correct: 'three',
      evidence: [{ id: 'slow', text: '所有拍子放慢。', feedback: '这能说明速度变化，不能确定分组。' }, { id: 'positions', text: '第1、4、7拍依然较重。', feedback: '每三拍出现一次重音，直接支持三拍分组。' }],
      correctEvidence: 'positions',
      closing: '下一次听音乐时，先跟拍，再标重音，最后用相邻强拍之间的拍数判断分组。'
    }
  };

  function drawPoster(ctx, { width, height, evidenceId, activityId }) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#352845');
    grad.addColorStop(1, '#183849');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / 850, height / 466);
    ctx.save();
    ctx.translate((width - 850 * scale) / 2, (height - 466 * scale) / 2);
    ctx.scale(scale, scale);
    const print = (copy, x, y, size, color, weight = 600, align = 'left') => {
      ctx.font = weight + ' ' + size + 'px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(copy, x, y);
    };
    const box = (x, y, w, h, radius, color) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = color;
      ctx.fill();
    };
    print('海报排版台', 48, 34, 24, '#fbf3e1', 700);
    print('同一活动 · 原创海报', 802, 34, 18, '#c8d8e6', 600, 'right');
    for (const [id, label, x] of [['a', 'A版', 60], ['b', 'B版', 447]]) {
      const emphasized = id === 'b' && Boolean(evidenceId);
      box(x - 5, 68, 353, 346, 14, activityId === id ? '#ffcb8a' : '#bccbd1');
      box(x, 73, 343, 336, 11, '#fff4dd');
      box(x + 21, 93, 301, 100, 6, '#d9ccb9');
      for (const [index, color] of ['#cf6959', '#486e6c', '#7a578b'].entries()) {
        const cx = x + 79 + index * 93;
        ctx.beginPath();
        ctx.arc(cx, 142, 30 - index * 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
      print('校园版画展', x + 172, 225, 46, '#273742', 700, 'center');
      print('周五 15:30', x + 172, 302, emphasized ? 35 : 21, '#273742', 700, 'center');
      print('图书馆一层', x + 172, 359, 21, '#273742', 700, 'center');
      print(id === 'b' && !evidenceId ? 'B版 · 待调整' : label, x + 172, 437, 19, '#ecf2f1', 700, 'center');
    }
    ctx.restore();
  }

  cases.art = {
    lesson: '海报的视觉层级', level: 'middle', subject: '美术', context: '初中 · 美术',
    title: '哪张海报更容易找到时间？',
    description: '并排看同一海报的两种排版，用可见差异解释信息层级。',
    sceneTitle: '海报排版台', sceneTag: '原创设计素材', draw: drawPoster,
    statement: '校园版画展要印海报。设计任务规定，活动名称仍最容易识别，观众还要容易找到开始时间。',
    quoteSource: '原创海报和设计任务', sources: source('教育部 · 义务教育艺术课程标准'),
    intro: [view('校园版画展', '海报A版', '日期和地点字号相同'), view('校园版画展', '海报B版', '比较活动时间的视觉分量')],
    prediction: {
      prompt: '地点和时间都要保留。为了让观众更容易找到时间，你会先调整哪项？',
      options: [{ id: 'all', text: '把所有文字都放大。' }, { id: 'time', text: '只把活动时间提出来，让它更显眼。' }, { id: 'image', text: '只把画面装饰加多。' }],
      placeholder: '我先尝试……，因为……'
    },
    evidence: {
      title: '比较A、B两张海报', observationLabel: '看得见的线索', prompt: '比较字号，再读设计任务。说明一处可见的变化怎样服务于读者。',
      items: [
        {
          id: 'posters', title: '切换观察两版', quote: '两版使用同一配色、文字和位置，只调整活动时间的字号。',
          observation: '对照画面里的「周五15:30」和「图书馆一层」，看哪一项更容易从其他信息中跳出来。',
          thinking: '请给同伴指出能在图上找到的一个变化。',
          sceneCaption: '两张版画展海报并排，B版放大了活动时间。',
          activity: {
            prompt: '各点一次，再一起看。',
            choices: [
              { id: 'a', text: '观察A版', readout: '活动时间和地点字号相同，标题仍最醒目。' },
              { id: 'b', text: '观察B版', readout: '只放大活动时间，地点和标题的字号、位置未变。' }
            ],
            required: ['a', 'b']
          }
        },
        {
          id: 'goal', title: '读设计任务', quote: '让读者仍能认出展名，也能快速找到开始时间。',
          observation: '标题负责告诉观众是什么活动，时间负责帮助安排到场。',
          thinking: '评价海报时，哪些问题可以看图回答？若要说大家都快了，需要补做什么？',
          sceneCaption: '从展名、开始时间、地点三个信息层级比较海报。'
        }
      ],
      requiredGroups: [{ ids: ['posters'], hint: '请观察A、B两版，选入画面比较。' }, { ids: ['goal'], hint: '把任务要求也选入，方便说明为什么要强化时间。' }],
      solution: '放大日期与时刻能增加它们的视觉分量。这个排版比较提供设计依据。若要声称观众更快找到时间，可请同伴实际查找并计时。'
    },
    writing: {
      prompt: '选一版供展览使用。指出一处画面证据，再说明它怎样帮助读者。',
      placeholder: '我选……版。我在图上看到……，这能帮助想知道……的观众。',
      model: '我选B版。与A版相比，B版把「周五15:30」放大，地点和位置没动，展名依然清楚。这符合让观众容易找到开场时间的任务。我会请两组同学试找时间，检验是否更快。',
      criteria: ['指出两版中一处可见的变化。', '把变化与读者要寻找的具体信息相连。', '区分自己的设计判断和需要试读才能得到的结果。']
    },
    transfer: {
      passage: '运动会补水指引牌要让参赛同学远处先看见最近补水站的方向。两稿条件相同。甲稿将方向箭头放大，乙稿将饮水杯的装饰图放大。',
      question: '先选一稿，再指出最能支持你选择的版面证据。',
      options: [{ id: 'a', text: '优先试用甲稿。', feedback: '甲稿让主要任务需要的方向信息更醒目，可以再实地试读。' }, { id: 'b', text: '优先试用乙稿。', feedback: '饮水杯有助识别用途，但这次要优先找到方向。' }],
      correct: 'a',
      evidence: [{ id: 'arrow', text: '甲稿把指向补水站的箭头放大。', feedback: '箭头就是读者要找的方向信息。' }, { id: 'cup', text: '乙稿的装饰水杯更大。', feedback: '装饰变大不等于方向更容易辨认。' }],
      correctEvidence: 'arrow',
      closing: '选一张班级海报，把一项关键信息的字号改一处，再请同学看图找信息。'
    }
  };

  cases.pe = {
    lesson: '接力跑的交接配合', level: 'middle', subject: '体育与健康', context: '初中 · 体育与健康',
    title: '接力交接更连贯，这一段能快多少？',
    description: '对照同一组交接练习的分段记录，用接棒动作和用时提出调整。',
    sceneTitle: '接力交接记录台', sceneTag: '模拟练习数据',
    statement: '同一对同学在同一条练习道做两组交接，约定整体配速，只改变是否提前统一口令，观察交接前后的连贯性。数据为课堂模拟。',
    quoteSource: '教学模拟记录', sources: source('教育部 · 义务教育体育与健康课程标准'),
    intro: [view('进入记录区', '持棒队员接近', '用同一到达标志'), view('交接区', '观察接棒停顿', '对比两种配合'), view('离开记录区', '接棒队员通过', '同一结束标志')],
    prediction: {
      prompt: '两人跑得差不多快。一位同学说，“想缩短接力时间，只要个人再跑快一点。”你怎么看？',
      options: [{ id: 'speed', text: '个人速度足以解释练习的时间差。' }, { id: 'handoff', text: '交接能否连贯，也可能影响这一段时间。' }, { id: 'wait', text: '先看交接和计时再判断。' }],
      placeholder: '我想比较……'
    },
    evidence: {
      title: '比同一段用时，再找动作证据', observationLabel: '怎样读数',
      prompt: '看两组模拟练习的平均分段时间，同时记录有没有在交接时停步。',
      items: [
        {
          id: 'runs', title: '比较两组练习', quote: '同一对队员、同一记录区间，约定配速相同。',
          observation: '每组模拟三次，计时起点和终点相同。',
          thinking: '把时间差与动作记录一起看，交接哪一步值得调整？',
          sceneCaption: '切换两组练习查看平均用时和停顿次数。',
          activity: {
            prompt: '两组都查看一次。',
            choices: [
              { id: 'first', text: '看第一次安排', readout: '未预先统一口令。三次用时5.8、6.1、5.9秒，平均约5.9秒，三次中两次接棒前停步。',
                visual: [view('平均分段用时', '约5.9秒', '同一区段，三次均值'), view('接棒前停步', '2次／3次', '两人没有统一口令')] },
              { id: 'second', text: '看调整后记录', readout: '提前统一交接口令。三次用时5.4、5.6、5.5秒，平均5.5秒，未记录到接棒前停步。',
                visual: [view('平均分段用时', '5.5秒', '同一区段，三次均值'), view('接棒前停步', '0次／3次', '练习前统一口令')] }
            ],
            required: ['first', 'second']
          }
        },
        {
          id: 'limits', title: '核对计时范围', quote: '计时只覆盖交接区前后的同一小段，每种安排各试三次。',
          observation: '这份记录看局部配合，不能代表全程速度，也不能推到所有队伍。',
          thinking: '如果建议本组继续试用一种安排，怎样说明结论范围？',
          sceneCaption: '计时标记限定交接区前后，保留同组条件。',
          visual: [view('比较范围', '交接这一段', '不能当成全程成绩'), view('后续检验', '多练几次', '记录是否仍减少停顿')]
        }
      ],
      requiredGroups: [{ ids: ['runs'], hint: '先看两组的用时与停顿。' }, { ids: ['limits'], hint: '选入计时范围，限定讨论的成绩。' }],
      solution: '模拟中，提前统一口令的三次练习停顿更少，平均分段用时约短0.4秒。记录支持本组继续试验同一种交接约定。它不能替代全程计时。'
    },
    writing: {
      prompt: '给这对队员写两句话。用用时和停顿证据提出一项练习建议。',
      placeholder: '在这个计时区间内，……。我建议这组继续试……，下一轮记录……。',
      model: '本组统一口令后，模拟平均分段用时约从5.9秒降到5.5秒，接棒前停步从两次降到零次。我建议保留口令，再练三次并记录停顿和同一区间用时。',
      criteria: ['都用到分段用时和动作记录。', '写出能在下一轮复核的一项安排。', '把结论限定在本组和该计时区间。']
    },
    transfer: {
      passage: '另一组做双人篮球传接球。距离相同，各试8次。原来接到5次。约好先给一个接球信号后接到7次。两组记录都没有测出手速度。',
      question: '怎样向队友复述这份记录？再找一条支持你说法的证据。',
      options: [{ id: 'local', text: '本组有信号时接球成功次数更多，可以继续试。', feedback: '表述限于有记录的安排和本组结果。' }, { id: 'all', text: '给信号会让所有人传球更快。', feedback: '没有出手速度数据，两人练习也不能代表所有人。' }],
      correct: 'local',
      evidence: [{ id: 'matches', text: '相同距离、各试8次，接到的次数由5增到7。', feedback: '分母相同的次数差，直接支持本组接球结果的比较。' }, { id: 'court', text: '两人使用同一块球场。', feedback: '同一地点只是条件，不能说明成功结果怎样变化。' }],
      correctEvidence: 'matches',
      closing: '小组练习先定观察指标，保留同一计时范围，试一个调整，再根据记录商量要不要留下它。'
    }
  };

  cases.labor = {
    lesson: '图书角的整理和维护', level: 'primary', subject: '劳动', context: '小学高年级 · 劳动',
    title: '图书角的标识配成对，能少几次返工？',
    description: '先看复位错在哪，再比较标签方案，最后到真实图书角检验。',
    sceneTitle: '图书角复位台', sceneTag: '模拟观察记录',
    statement: '两位同学负责整理图书角。同一批十本书用两套标记方案复位，记录需要重新摆放的次数。所有数据均为教学模拟。',
    quoteSource: '原创图书角模拟任务', sources: source('教育部 · 义务教育劳动课程标准'),
    intro: [view('绘本格', '紫圆点＋绘本', '书标与架标匹配'), view('科普格', '蓝方形＋科普', '文字和图形一起辨认'), view('故事格', '绿三角＋故事', '归还后观察是否放错')],
    prediction: {
      prompt: '图书角常有书放错。有人说：“颜色够亮，大家一定不会放错。”你会怎么试？',
      options: [{ id: 'color', text: '只换更亮的颜色就够了。' }, { id: 'match', text: '先比较书标和书架标识能不能对应。' }, { id: 'again', text: '不用调整，只要整理的人多提醒几遍。' }],
      placeholder: '我想先看……'
    },
    evidence: {
      title: '先找返工，再选改法', observationLabel: '整理记录',
      prompt: '查看两套标签模拟记录，再查返工原因。记录中的“一次”是一本书放错后需要重放。',
      items: [
        {
          id: 'labels', title: '比较标识方案', quote: '同一对同学、同一批10本书，书架位置保持不变。',
          observation: '第一套只有颜色点。第二套保留原颜色，在书标和架标上加入相同的类别词与形状。',
          thinking: '同样归还10本，哪套让这组返工更少？',
          sceneCaption: '切换两套标识方案查看需要重新摆放的书数。',
          activity: {
            prompt: '两套方案都查看一次。',
            choices: [
              { id: 'dot', text: '看只有颜色点', readout: '同一批10本书，4本放错，需要重新放回。', visual: [view('需要重放', '4本／10本', '只有彩色点', 4), view('无需重放', '6本／10本', '其他六本已放对', 6), view('归还总数', '10本', '作为比较基准', 10)] },
              { id: 'matched', text: '看图形和类别词', readout: '同一批10本书，添加配对的图形和类别词后，1本放错，需要重新放回。', visual: [view('需要重放', '1本／10本', '配对的图形和类别词', 1), view('无需重放', '9本／10本', '其他九本已放对', 9), view('归还总数', '10本', '与方案一相同', 10)] }
            ],
            required: ['dot', 'matched']
          }
        },
        {
          id: 'check', title: '追查剩余一次', quote: '剩余一本书的书标折到了背面，归还时没有看见。',
          observation: '标签本身有没有看得见、读得清，也会影响能否配对。',
          thinking: '除了选标签方案，值日时还要检查什么？',
          sceneCaption: '发现仍有一本书因书标折到背面而放错。',
          visual: [view('剩余一本', '书标折到背面', '先让标记能被看到'), view('值日检查', '检查标签完好', '再看配对是否清楚')]
        }
      ],
      requiredGroups: [{ ids: ['labels'], hint: '请查看两套标识的返工记录。' }, { ids: ['check'], hint: '还要选入剩余一次返工的原因。' }],
      solution: '在这组教学模拟里，加相同的图形和类别词后，返工由4本降为1本。剩余一本提示劳动维护还需检查标记是否清楚。真实图书角要用本班的复位记录再检验。'
    },
    writing: {
      prompt: '给班级值日同学写一个小方案。用返工记录说明改哪项，再写出怎样复查。',
      placeholder: '我先把……贴到……，因为记录里……。下一次我会检查……并记录……。',
      model: '我建议给书和对应书架配同样的图形与类别词。模拟里归还10本，返工由4本降到1本。实施前把折起的标签贴平，下次值日统计同样数量书里有几本放错。',
      criteria: ['写出标识贴在哪些位置。', '用两次返工记录说明选择。', '说明谁复查、要检查和记录什么。']
    },
    transfer: {
      passage: '班级要整理美术工具。用了带颜色的盒子，但相近的两个盒子常被放错。工具盒侧面可以贴纸，柜子里也能在对应格口贴标。值日负责人数保持不变。',
      question: '选一个能在下一次值日验证的办法，再说明依据。',
      options: [{ id: 'pair', text: '给盒子和对应格口贴一样的图形与类别词，数放错几盒。', feedback: '成对标识方便匹配，统计错放可以验收。' }, { id: 'more', text: '给柜门多贴几个彩色装饰。', feedback: '装饰未说明盒子与格口怎样对应，也没有检验方式。' }],
      correct: 'pair',
      evidence: [{ id: 'work', text: '相近颜色的盒子会放错，盒侧和格口都可贴标。', feedback: '记录给出困难及可实施的位置，支持匹配办法。' }, { id: 'staff', text: '负责的同学人数没有变化。', feedback: '这只是保留条件，未说明标识怎么做。' }],
      correctEvidence: 'work',
      closing: '实做时先记一次原来怎样摆、错几次，再一起贴标、归还并复查。请用自己的记录修改方案。'
    }
  };
})();

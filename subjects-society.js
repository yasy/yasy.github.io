(() => {
  'use strict';

  const cases = (window.WeduSubjectCases ||= {});
  const compulsory = { label: '教育部义务教育课程方案和课程标准', url: 'https://hudong.moe.gov.cn/srcsite/A26/s8001/202204/t20220420_619921.html' };

  cases.morals = {
    level: 'middle',
    subject: '道德与法治',
    lesson: '网络交往与尊重他人',
    context: '初中 · 道德与法治',
    title: '拍到同学的照片，可以直接群发吗？',
    description: '对照两个群的用途和同学的原话，决定如何分享活动照片。',
    statement: '课上拍摄的活动照片里，小宁的脸清楚可辨。班级值日组想把照片发到全年级活动群。请按本案例提供的虚构校园规则和同学的意愿作出判断。',
    sceneTitle: '活动照片分享台',
    sceneTag: '原创校园情境',
    quoteSource: '虚构活动记录',
    sources: [compulsory],
    intro: [
      { label: '现有照片', value: '面部可辨认', note: '小宁参与布置展台' },
      { label: '已有约定', value: '本班整理', note: '查看最初的分享约定' },
      { label: '本次申请', value: '全年级群', note: '判断分享范围有无变化' }
    ],
    prediction: {
      prompt: '照片能展示班级合作成果。班级值日组现在可以把原图直接发到全年级活动群吗？',
      options: [
        { id: 'direct', text: '可以，大家在同一所学校。' },
        { id: 'ask', text: '先核对小宁同意的范围。' },
        { id: 'never', text: '任何照片都不能分享。' }
      ],
      placeholder: '我这样判断的理由是……'
    },
    evidence: {
      title: '对照约定与分享范围',
      observationLabel: '材料提示',
      prompt: '先查小宁当时怎么说，再看两个群的成员和本次活动约定。',
      items: [
        {
          id: 'agreement', title: '小宁的回应', quote: '小宁同意把露脸照片放到本班复盘群，供本班同学整理活动记录。',
          observation: '发群之前，小宁已经说清了范围和用途。', thinking: '原来的同意覆盖了哪个群？',
          sceneCaption: '原约定仅涉及本班复盘群。',
          visual: [{ label: '本人回应', value: '本班复盘群', note: '用来整理活动记录' }]
        },
        {
          id: 'audience', title: '比较分享范围', quote: '同一张原图，可以选择不同的接收群。',
          observation: '切换两个群，查看它们的成员和用途。', thinking: '本班复盘和全年级展示，面向的人相同吗？',
          sceneCaption: '两个分享对象需要分别打开查看。',
          activity: {
            prompt: '分别查看两个群的用途',
            choices: [
              { id: 'class', text: '本班复盘群', readout: '本班师生可见，用于整理本班活动记录。', visual: [{ label: '接收对象', value: '本班师生', note: '为活动复盘整理记录' }] },
              { id: 'grade', text: '全年级活动群', readout: '全年级师生可见，用于展示各班活动成果。', visual: [{ label: '接收对象', value: '全年级师生', note: '对更多人展示活动成果' }] }
            ],
            required: ['class', 'grade']
          }
        },
        {
          id: 'school-rule', title: '活动约定', quote: '本次活动约定：发送可以辨认出同学的照片前，要确认对方同意发送的对象和用途。范围变化时重新确认。',
          observation: '活动展示也可以用不含可辨认人物的展品照。', thinking: '如果小宁不想发全年级群，怎样照顾双方的需求？',
          sceneCaption: '虚构活动约定提供重新确认和替换材料两种做法。',
          visual: [{ label: '范围扩大', value: '再次确认', note: '说明发给谁、用来做什么' }, { label: '另选材料', value: '展品照片', note: '画面里没有可辨认的同学' }]
        }
      ],
      requiredGroups: [
        { ids: ['agreement'], hint: '请选入小宁的回应，看看他具体同意了什么。' },
        { ids: ['audience'], hint: '请查看两种分享对象，比较谁能看到。' },
        { ids: ['school-rule'], hint: '请选入本次活动约定，确定接下来能做什么。' }
      ],
      solution: '小宁应允的是本班复盘，全年级展示扩大了对象，也改变了用途。值日组应当先说明新用途并再次问他。对方不愿意时，可以用展品照片展示成果。'
    },
    writing: {
      prompt: '给班级值日组写两三句建议，说明依据和你会怎样处理照片。',
      placeholder: '他原先同意的是……，这次计划……。我会先……。如果……，我就……。',
      model: '小宁原先同意本班复盘，全年级活动群会让更多师生看到，属于新的展示用途。发原图前，我会说明发给谁、为什么发，再问小宁愿不愿意。如果他不想发，就用展品照片展示。',
      criteria: ['说清原来同意的用途和对象。', '指出本次分享发生了什么变化。', '给出尊重同学选择且能继续完成展示的办法。']
    },
    transfer: {
      passage: '广播站征集节目。小雨同意把自己读诗的录音发班级群供排练使用。广播员随后想把录音转给校外交流小组播放。这一活动也约定，扩大录音分享范围前应重新确认。',
      question: '广播员接下来应怎样做？再选一条直接支持这个判断的证据。',
      options: [
        { id: 'recheck', text: '说明对外交流的对象与用途，再征求小雨的意见。', feedback: '你发现分享对象与用途变了，并给出了可操作的步骤。' },
        { id: 'go-ahead', text: '直接发送，因为班级群里已经有这段录音。', feedback: '再比一比排练群与校外交流小组能看到的人。' }
      ],
      correct: 'recheck',
      evidence: [
        { id: 'scope', text: '小雨同意在班级群供排练使用，后来拟转给校外交流小组播放。', feedback: '这条把原先同意的范围和新提议放在一起。' },
        { id: 'poem', text: '这段录音是小雨读诗。', feedback: '这说明录音内容，无法比较前后分享范围。' }
      ],
      correctEvidence: 'scope',
      closing: '分享能辨认出同学的照片或声音前，先把对象和用途说清楚。真实校园发布还要请老师核对学校要求及监护人同意规则。'
    }
  };

  cases.politics = {
    level: 'high',
    subject: '思想政治',
    lesson: '资源有限时的配置选择',
    context: '高中 · 思想政治 · 经济与社会',
    title: '同一个服务点，怎样让更多同学用得上？',
    description: '对照服务总量与现场可及性，说明校园服务安排的取舍。',
    statement: '校园打印帮助台只能开 40 分钟。学校试了预约优先和预留现场两种安排，想在服务总量和只能到场者的机会之间作选择。所有人数均为原创教学模拟。',
    sceneTitle: '校园服务方案比较',
    sceneTag: '教学模拟',
    quoteSource: '原创教学试运行记录',
    sources: [
      { label: '高教社 · 高中思想政治课标（2025 年修订）解读', url: 'https://xuanshu.hep.com.cn/front/h5Mobile/bookDetails?bookId=6a2998fee119ac972940b901' }
    ],
    intro: [
      { label: '试行条件', value: '40 分钟', note: '同一场地、时长与值班力量' },
      { label: '安排 A', value: '预约优先', note: '剩余时间供现场同学使用' },
      { label: '安排 B', value: '预留现场', note: '给不能预约的同学留窗口' }
    ],
    prediction: {
      prompt: '有人主张只需要比较服务总人数。你会考虑哪些条件？',
      options: [
        { id: 'total-only', text: '总人数多就选它。' },
        { id: 'two-targets', text: '同时看总人数和只能到场的同学有没有机会。' },
        { id: 'walk-up-only', text: '现场办得多就选它，不必再看总量。' }
      ],
      placeholder: '由于资源有限，我认为应优先……'
    },
    evidence: {
      title: '同一条件下比较两种安排',
      observationLabel: '记录范围',
      prompt: '查看两个方案，分别记录服务总人数和只能到场的同学中已获得服务的人数。再查学校的目标。',
      items: [
        {
          id: 'comparison', title: '两次试运行', quote: '两个方案分别运行 40 分钟。地点、值班力量和任务相同，每次均有 36 名能预约者和 16 名只能到场者提出需求。',
          observation: '总量表示实际完成服务的人数，现场人数属于总量的一部分。', thinking: '哪一种做法提高了现场可及性？它的代价是什么？',
          sceneCaption: '比较方案 A 与 B 的总体服务量及只能到场者获得服务的人数。',
          activity: {
            prompt: '分别查看 A、B 两种方案',
            choices: [
              { id: 'appointment', text: '查看 A：预约优先', readout: '总量 36 人＝预约 34 人＋只能到场 2 人。', visual: [{ label: '服务总量', value: '36 人', note: '预约优先试行', amount: 36 }, { label: '只能到场者', value: '2 人', note: '已获得服务', amount: 2 }] },
              { id: 'reserve', text: '查看 B：预留现场', readout: '总量 32 人＝预约 22 人＋只能到场 10 人。', visual: [{ label: '服务总量', value: '32 人', note: '预留现场试行', amount: 32 }, { label: '只能到场者', value: '10 人', note: '已获得服务', amount: 10 }] }
            ],
            required: ['appointment', 'reserve']
          }
        },
        {
          id: 'goal', title: '本轮服务目标', quote: '本轮希望至少服务 8 名只能到场的学生。在达到这个条件的方案中，尽量多服务同学。',
          observation: '学校先确定基本可及性，再比较服务总量。', thinking: '如何用 8 人这条目标解释你的推荐？',
          sceneCaption: '比较方案时，应检验只能到场者的服务人数是否达到本轮目标。',
          visual: [{ label: '现场可及性目标', value: '至少 8 人', note: '面向只能到场的同学' }, { label: '其次比较', value: '服务总人数', note: '在符合基本目标的方案中比较' }]
        }
      ],
      requiredGroups: [
        { ids: ['comparison'], hint: '补齐两次试运行，核对总体与现场人数。' },
        { ids: ['goal'], hint: '请选入本轮目标，再判断为什么总量最高的方案未必合适。' }
      ],
      solution: '按本轮目标选 B。B 服务了 10 名只能到场者，达到至少 8 人的目标。相较 A，B 的服务总量少了 4 人，但多覆盖了 8 名只能到场者。'
    },
    writing: {
      prompt: '给学生会写三四句话。推荐一个试行方案，给出两项记录，并说明这一选择放弃了什么。',
      placeholder: '按本轮目标，我选……。与……相比，这个方案……。它的代价是……。',
      model: '我选 B。B 服务了 10 名只能到场的同学，达到至少 8 人的目标，A 只服务了 2 名。和 A 相比，B 的服务总人数少 4 人。建议再在相同条件下试行一周，检验这个取舍是否稳定。',
      criteria: ['写出目标与推荐方案的关系。', '同时比较服务总量和只能到场者人数。', '说清这次取舍以及试行结果的适用范围。']
    },
    transfer: {
      passage: '球场安排试行一周。方案甲接待 30 人，其中无社团的学生 4 人。乙接待 24 人，其中无社团的学生 10 人。学校要求至少给 8 名无社团学生机会，同时希望在达到要求后服务人数尽可能多。',
      question: '如果仅在甲、乙中选，哪一个更符合目标？哪条证据最直接？',
      options: [
        { id: 'b-works', text: '选乙，把让无社团学生达到基本参与机会放在前面。', feedback: '乙满足至少 8 人的条件。' },
        { id: 'a-count', text: '选甲，因为接待总量高就能同时照顾到各组。', feedback: '请将无社团学生的 4 人与最低 8 人要求对照。' }
      ],
      correct: 'b-works',
      evidence: [
        { id: 'threshold', text: '甲、乙各覆盖 4 名、10 名无社团学生，只有乙达到至少 8 人的要求。', feedback: '这条直接检验了学校最先确定的约束。' },
        { id: 'totals', text: '甲和乙的总人数相差 6 人。', feedback: '这条说明了总体数量差异，未检验谁满足基本参与要求。' }
      ],
      correctEvidence: 'threshold',
      closing: '评价公共服务的安排，先说明它要解决谁的需要，再比较目标、总量和代价。'
    }
  };

  cases.history = {
    level: 'middle',
    subject: '历史',
    lesson: '隋唐时期的中外文化交流',
    context: '初中七年级下册 · 中国历史',
    title: '一件唐代玛瑙杯，能证明它在哪儿做吗？',
    description: '把考古出土地、器物造型和产地判断分别核对，写一张有依据的展签。',
    statement: '唐代镶金兽首玛瑙杯在西安何家村出土。小讲解员准备给它写展签。请比较博物馆的出土信息和器形说明，判断展签怎样写才有根据。',
    sceneTitle: '何家村藏品研究桌',
    sceneTag: '博物馆资料改写',
    quoteSource: '据陕西历史博物馆藏品介绍改写',
    sources: [
      { label: '人教社修订教材说明', url: 'https://www.pep.com.cn/xw/zt/hd/sktbjc/zcjd/202606/t20260612_2006874.html' },
      { label: '陕西历史博物馆藏品介绍', url: 'https://www.sxhm.com/collections/detail/512.html' }
    ],
    intro: [
      { label: '时代', value: '唐', note: '陕西历史博物馆藏品' },
      { label: '出土', value: '西安何家村', note: '考古发现地点' },
      { label: '研究问题', value: '器形从哪来？', note: '先找材料能够回答的问题' }
    ],
    prediction: {
      prompt: '小讲解员说：“这件杯子在西安出土，一定是在西安制作的。”你同意吗？',
      options: [
        { id: 'dig-proves', text: '同意，在哪里出土就在哪里制作。' },
        { id: 'dig-differs', text: '需要再找证据。出土地和制作地点是不同问题。' },
        { id: 'looks-foreign', text: '只看造型就能判定它在国外制作。' }
      ],
      placeholder: '我先判断……，还想知道……。'
    },
    evidence: {
      title: '把出土、器形与产地分别读',
      observationLabel: '资料说明',
      prompt: '分别查看考古记录、器形对照和馆方对产地的说明，选入能支持展签的证据。',
      items: [
        {
          id: 'findspot', title: '考古发现', quote: '唐代镶金兽首玛瑙杯，1970 年在西安何家村唐代窖藏中出土。',
          observation: '地点来自考古记录。', thinking: '这项记录可以确定哪一种地点？',
          sceneCaption: '考古信息记录了出土时间和地点。',
          visual: [{ label: '发掘时间', value: '1970 年', note: '现代考古发现' }, { label: '发掘地点', value: '西安何家村', note: '唐代窖藏' }]
        },
        {
          id: 'shape', title: '器形对照', quote: '馆方介绍将这件兽角形酒具与中亚、西亚常见的来通类器具作比较。',
          observation: '根据馆方藏品介绍，分别查看杯的两个部分，再读它们与来通造型的联系。', thinking: '相近的造型可能是交流的线索。要判断具体工坊还需要什么材料？',
          sceneCaption: '对照杯体和兽嘴两处结构，寻找可观察的器形特征。',
          activity: {
            prompt: '查看同一件器物的两处外形',
            choices: [
              { id: 'body', text: '杯体', readout: '杯体仿兽角，整体沿狭窄一端收拢。', visual: [{ label: '被观察的特征', value: '兽角形杯体', note: '与来通类酒具有造型联系' }] },
              { id: 'spout', text: '兽嘴', readout: '兽嘴镶金，镶金处可作塞子。取下后液体可从兽嘴流出。', visual: [{ label: '被观察的特征', value: '兽嘴可出液', note: '镶金部分可作塞子' }] }
            ],
            required: ['body', 'spout']
          }
        },
        {
          id: 'limit', title: '馆方的结论边界', quote: '陕西历史博物馆说明，这件杯的制造产地仍有不同看法。',
          observation: '器物的外来式样、出土地可以用于讨论文化交流。馆方仍保留产地争议。', thinking: '展签怎样把证实的发现和仍待研究的问题区分开？',
          sceneCaption: '馆方将器形联系和具体产地作为两个证据要求不同的问题。',
          visual: [{ label: '证据可支持', value: '外来器形出现', note: '可讨论唐代的交流' }, { label: '仍需查证', value: '具体产地', note: '馆方保留不同意见' }]
        }
      ],
      requiredGroups: [
        { ids: ['findspot'], hint: '先选入考古记录，说清在哪出土。' },
        { ids: ['shape'], hint: '看杯体和兽嘴，找造型相似的证据。' },
        { ids: ['limit'], hint: '查馆方对制造地的说明，免得结论超出材料。' }
      ],
      solution: '何家村出土信息能确定考古发现地点。兽角造型、兽嘴出液的构造与来通类酒具有联系，是讨论交流的线索。杯的具体制作地仍有不同看法。'
    },
    writing: {
      prompt: '写两三句展签说明，至少写一个出土信息、一个器形特征，并说明制造产地的证据边界。',
      placeholder: '这件杯出土于……。它的……让我们想到……。关于制造地点，……。',
      model: '这件杯出土于西安何家村唐代窖藏。它的兽角形杯体和可出液的兽嘴，与中亚、西亚一带所见的来通类酒具有联系，为理解唐代交流提供线索。具体制作地点仍有不同看法。',
      criteria: ['写清出土信息。', '用具体形状或构造支持器形联系。', '在讨论交流时保留产地的不确定性。']
    },
    transfer: {
      passage: '练习用的假想展签记录了一只壶：发掘记录写明它出土于河边遗址。馆员查对图录，发现外形与另一地区常见的壶很相似。目前没有出土作坊或题记可以说明这只壶的制造地点。',
      question: '现在怎样写展签更妥当？选一条最能支持这个判断的证据。',
      options: [
        { id: 'limit-origin', text: '写明出土位置和外形相似之处，对产地保持开放。', feedback: '考古地点、器形联系和制造地点各需要相应证据。' },
        { id: 'same-shape', text: '因为器形相似，直接标为另一地区制造。', feedback: '相似性可提示联系，查找能锁定产地的信息还没有找到。' }
      ],
      correct: 'limit-origin',
      evidence: [
        { id: 'both-records', text: '发掘记录说明出土地，图录显示器形相似，缺少确定作坊的材料。', feedback: '这条同时交代了已知信息和仍未确定的事实。' },
        { id: 'shape-alone', text: '图录里有外形相似的壶。', feedback: '这只能支持相似，未交代出土地或产地证据。' }
      ],
      correctEvidence: 'both-records',
      closing: '写历史解释之前，先问每条材料究竟记录了什么，再判断结论能走多远。'
    }
  };

  cases.practice = {
    level: 'primary',
    subject: '综合实践活动',
    lesson: '校园取水点调查',
    context: '小学高年级 · 综合实践活动',
    title: '只调查一次，能决定给哪处取水点增设引导吗？',
    description: '用同一方法观察两个取水点，比较不同时段，再提出补查计划。',
    statement: '校园开放日想安排志愿者引导取水。有同学早课间在走廊取水点看到人多，想把志愿者只安排在那里。请补齐其他时段和地点的观察。入队人次均为模拟记录。',
    sceneTitle: '取水点观察记录',
    sceneTag: '模拟调查',
    quoteSource: '原创教学调查记录',
    sources: [
      compulsory,
      { label: '教育部综合实践活动课程指导纲要', url: 'https://hudong.moe.gov.cn/srcsite/A26/s8001/201710/t20171017_316616.html' }
    ],
    intro: [
      { label: '地点 A', value: '教学楼走廊', note: '早课间看见人多' },
      { label: '地点 B', value: '操场入口', note: '比较同一时段的另一处' },
      { label: '主要问题', value: '哪个时段？', note: '同一地点的情况会随时段变化' }
    ],
    prediction: {
      prompt: '同学提议“早上看见走廊人多，一整天都安排在走廊”。你怎么看？',
      options: [
        { id: 'single', text: '同意，他已经看见走廊人多。' },
        { id: 'compare', text: '先在两个地点、两个时段用同一方法观察。' },
        { id: 'ask-one', text: '只问一位同学平时去哪儿接水。' }
      ],
      placeholder: '我认为还应该观察……，因为……'
    },
    evidence: {
      title: '按同一规则补齐观察',
      observationLabel: '调查条件',
      prompt: '先看怎么记，再比较两个时间点。为了让地点之间能对照，每个时段都同时观察两处。',
      items: [
        {
          id: 'rule', title: '怎样记录', quote: '每组到指定地点，从铃响起连续观察 5 分钟。每有一人进入等候队伍就记 1 人次，只记录这个时段的总人次。',
          observation: '两处同时开始、同时结束，用同一办法记录入队人次。', thinking: '如果一组只观察 1 分钟，两个数字还能直接比吗？',
          sceneCaption: '调查规则明确了计数对象、时长和不记录个人身份。',
          visual: [{ label: '观察窗', value: '5 分钟', note: '两处同时开始、同时结束' }, { label: '统计内容', value: '入队人次', note: '每进入一次记 1 人次' }]
        },
        {
          id: 'counts', title: '两次现场对照', quote: '周二，两名记录员在两个地点，用同一办法各记录两段。',
          observation: '选择一个时段，同时看两处。两个记录都来自周二，比较后仍可提出补查。', thinking: '换了时间以后，入队人次较多的地点有什么变化？',
          sceneCaption: '切换早课间与午休后观察，图表并列展示两处计数。',
          activity: {
            prompt: '切换时段，比较两处入队人次',
            choices: [
              { id: 'morning', text: '早课间', readout: '教学楼走廊 9 人次，操场入口 4 人次。', visual: [{ label: '教学楼走廊', value: '9 人次', note: '早课间的 5 分钟', amount: 9 }, { label: '操场入口', value: '4 人次', note: '同一早课间', amount: 4 }] },
              { id: 'noon', text: '午休后', readout: '教学楼走廊 3 人次，操场入口 8 人次。', visual: [{ label: '教学楼走廊', value: '3 人次', note: '午休后的 5 分钟', amount: 3 }, { label: '操场入口', value: '8 人次', note: '同一午休后', amount: 8 }] }
            ],
            required: ['morning', 'noon']
          }
        }
      ],
      requiredGroups: [
        { ids: ['rule'], hint: '先确定两组在同样长的窗口内如何计数。' },
        { ids: ['counts'], hint: '请记录早课间和午休后两个时段，再比较两处。' }
      ],
      solution: '周二的早课间，走廊入队 9 人次，多于操场的 4 人次。午休后，操场入队 8 人次，多于走廊的 3 人次。可以按时段试行，再记录几天的入队人次和等候时间，看看引导该怎样安排。'
    },
    writing: {
      prompt: '给活动小组写一则建议。用两个时段的数据说明谁先去哪个地点，再提出下一次怎么查。',
      placeholder: '周二早课间……，午休后……。我建议先……，再用同样的办法……。',
      model: '周二早课间，走廊入队 9 人次，操场 4 人次。午休后，走廊入队 3 人次，操场 8 人次。建议先让志愿者早课间去走廊，午休后去操场。接下来再选几天，在同样时段和时长观察两处。',
      criteria: ['用不同时段的两组入队人次说明。', '建议与本次观察相符，并注明仅查了周二。', '补查时保持地点、时段和计数办法可比较。']
    },
    transfer: {
      passage: '阅读角调查只做了周一午休的 5 分钟。东角有 7 人借书，西角有 2 人。有同学建议西角永远不必安排管理员。',
      question: '你会怎样补查，才能让这个建议更有依据？现有材料最能支持什么？',
      options: [
        { id: 'repeat', text: '再选几天和其他时段，让两处按同一办法观察相同时长。', feedback: '这样能查看一次的差异是否稳定。' },
        { id: 'east-only', text: '再去东角看一次就好。', feedback: '如果缺少同一时段的西角记录，两处仍不能比较。' }
      ],
      correct: 'repeat',
      evidence: [
        { id: 'one-window', text: '周一午休这 5 分钟，东角借书人数多于西角。', feedback: '这条包含地点、时间和次数，符合调查能说明的范围。' },
        { id: 'never', text: '其他任何时候西角都不用安排管理员。', feedback: '只记录了周一的一段。请找能直接从这段记录读出的事实。' }
      ],
      correctEvidence: 'one-window',
      closing: '调查报告记清什么时候、在哪里、用什么方法。提出新建议时，也要说明还需要补查什么。'
    }
  };
})();

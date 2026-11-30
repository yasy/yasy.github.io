(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const model = window.WeduSoundModel;
  const drawScene = window.drawWeduSoundScene;
  const lab = byId('sound-lab');
  const task = byId('task');
  const canvas = byId('sound-stage');
  const context = canvas.getContext('2d');
  if (!model || !drawScene || !context) {
    task.textContent = '动画未能加载。请检查课件文件是否完整，再重新打开本页。';
    return;
  }

  const chapterButtons = [...document.querySelectorAll('.sequence button')];
  const playhead = byId('playhead');
  const clock = byId('clock');
  const play = byId('play');
  const previousFrame = byId('previous-frame');
  const nextFrame = byId('next-frame');
  const speed = byId('speed');
  const wave = byId('show-wave');
  const fullscreen = byId('fullscreen');
  const siteHeader = document.querySelector('.site-header');
  const marker = model.defaultMarker;
  const seconds = (value) => value.toFixed(1);

  const predictions = [
    ['carry', '空气微粒会随声音一路向前'],
    ['oscillate', '空气微粒只在原处附近来回振动'],
    ['unsure', '还不能确定']
  ];
  const middle = model.arrival(marker, 'forward');
  const snapshots = [
    { label: '波到达前', time: middle - .2, result: '微粒在原位' },
    { label: '波经过时', time: middle + .6, result: '微粒偏离原位' },
    { label: '波通过后', time: middle + 2.5, result: '微粒回到原位' }
  ];
  const observed = new Set();
  const records = new Map();
  let stage = 0;
  let time = 0;
  let playing = false;
  let showWave = true;
  let prediction = '';
  let verified = false;
  let previousTick = 0;
  let frame = 0;
  let refreshTask = () => {};
  let visualWidth = 0;
  let visualHeight = 0;
  const direction = () => stage === 3 ? 'reverse' : 'forward';
  const arrival = (point, side = direction()) => model.arrival(model.sensors[point], side);
  playhead.max = model.duration;

  function add(tag, content, parent, className) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = content;
    parent.append(element);
    return element;
  }

  function heading(title, instruction) {
    const titleElement = add('h2', title, task);
    titleElement.id = 'task-title';
    titleElement.tabIndex = -1;
    add('p', instruction, task);
  }

  function action(text, callback, parent, primary = false) {
    const button = add('button', text, parent, primary ? 'primary' : '');
    button.type = 'button';
    button.addEventListener('click', callback);
    return button;
  }

  function choices(name, title, items, selected = '') {
    const group = add('fieldset', '', task, 'choice-list');
    add('legend', title, group);
    return items.map(([value, label]) => {
      const row = add('label', '', group);
      const input = add('input', '', row);
      input.type = 'radio';
      input.name = name;
      input.value = value;
      input.checked = value === selected;
      add('span', label, row);
      return input;
    });
  }

  function feedback() {
    const reply = add('p', '', task, 'feedback');
    reply.setAttribute('role', 'status');
    return (message, kind = 'info') => {
      reply.dataset.kind = kind;
      reply.textContent = message;
    };
  }

  function draw() {
    if (!visualWidth || !visualHeight) return;
    context.setTransform(canvas.width / visualWidth, 0, 0, canvas.height / visualHeight, 0, 0);
    drawScene(context, {
      width: visualWidth, height: visualHeight, stage, time,
      direction: direction(), marker, showWave, model
    });
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (width < 1 || height < 1) return;
    visualWidth = width;
    visualHeight = height;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    draw();
  }

  function syncTime() {
    playhead.value = seconds(time);
    clock.textContent = seconds(time) + ' / ' + seconds(model.duration) + ' 秒';
    previousFrame.disabled = time <= 0;
    nextFrame.disabled = time >= model.duration;
    refreshTask();
    draw();
  }

  function setPlaying(value) {
    playing = value;
    play.textContent = value ? '暂停动画' : '播放动画';
    play.setAttribute('aria-pressed', String(value));
    cancelAnimationFrame(frame);
    previousTick = 0;
    if (value) frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    if (previousTick) {
      const elapsed = Math.min((now - previousTick) / 1000, .1);
      time = Math.min(model.duration, time + elapsed * Number(speed.value));
      syncTime();
    }
    previousTick = now;
    if (time < model.duration) {
      frame = requestAnimationFrame(tick);
    } else {
      setPlaying(false);
    }
  }

  function seek(value) {
    setPlaying(false);
    time = Math.max(0, Math.min(model.duration, value));
    syncTime();
  }

  function advanceFrame(step) {
    seek(Number((Math.round(time * 10) / 10 + step * .1).toFixed(1)));
  }

  function setStage(next, focus = false) {
    setPlaying(false);
    stage = next;
    time = 0;
    chapterButtons.forEach((button, index) => {
      if (index === stage) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    canvas.setAttribute('aria-label', [
      '扬声器在左，管中显示声波怎样传播。',
      '追踪金色微粒。原位有参考线，下方曲线记录该微粒的位移。',
      '扬声器在左。声波经过探测点 A 和 B 时，探测点亮起并显示时刻。',
      '扬声器移到右侧。声波经过探测点 B 和 A 时，探测点亮起并显示时刻。'
    ][stage]);
    task.replaceChildren();
    refreshTask = () => {};
    [buildPrediction, buildTracking, buildArrival, buildTransfer][stage]();
    syncTime();
    if (focus) byId('task-title').focus({ preventScroll: true });
  }

  function buildPrediction() {
    heading('声音传出去了，微粒去哪儿？', '扬声器振动时，离它较远的地方也能听到声音。猜一猜，管里同一颗空气微粒会怎么动？');
    const inputs = choices('prediction', '我的猜想', predictions, prediction);
    const actions = add('div', '', task, 'phase-actions');
    const next = action('记下猜想，追踪微粒', () => {
      prediction = inputs.find((input) => input.checked).value;
      verified = false;
      setStage(1, true);
    }, actions, true);
    next.disabled = !prediction;
    inputs.forEach((input) => input.addEventListener('change', () => { next.disabled = false; }));
  }

  function buildTracking() {
    heading('盯住同一颗微粒', '播放动画，看金色微粒和它下方的位移曲线。暂停在三个时刻，比较它与原位的关系。');
    const moments = add('div', '', task, 'phase-actions');
    const speak = feedback();
    const actions = add('div', '', task, 'phase-actions');
    const next = action('带着证据，比较到达', () => setStage(2, true), actions, true);
    const updateObservations = () => {
      next.disabled = observed.size < snapshots.length;
      if (!next.disabled) speak('波通过后，这颗微粒回到原位。指着位移曲线，说说你看到了哪三段变化。');
    };
    snapshots.forEach(({ label, time: when, result }) => {
      const button = action(label, () => {
        seek(Number(seconds(when)));
        observed.add(label);
        button.setAttribute('aria-pressed', 'true');
        updateObservations();
        if (observed.size < snapshots.length) {
          speak('在 ' + seconds(when) + ' 秒，' + result + '。已观察 ' + observed.size + ' / ' + snapshots.length + ' 个时刻。');
        }
      }, moments);
      button.setAttribute('aria-pressed', String(observed.has(label)));
    });
    updateObservations();
  }

  function buildArrival() {
    heading('两个探测点，谁先亮？', '播放或拖动时间轴。在每个探测点亮起后记录时刻，也可以逐帧找出它首次亮起的瞬间。');
    const readings = add('dl', '', task, 'readings');
    const points = ['A', 'B'].map((point) => {
      const panel = add('div', '', readings);
      add('dt', point + ' 点到达时刻', panel);
      const reading = add('dd', '待记录', panel);
      const button = action('记录 ' + point, () => {
        records.set(point, arrival(point));
        updateRecords();
      }, panel);
      return { point, reading, button };
    });
    const speak = feedback();
    const actions = add('div', '', task, 'phase-actions');
    const next = action('换到右边发声', () => setStage(3, true), actions, true);
    function updateRecords() {
      for (const { point, reading } of points) {
        reading.textContent = records.has(point) ? seconds(records.get(point)) + ' 秒' : '待记录';
      }
      next.disabled = records.size < points.length;
      if (!next.disabled) {
        speak('A 点比 B 点早 ' + seconds(records.get('B') - records.get('A')) + ' 秒亮起。对照动画，说说 A、B 离扬声器的远近。');
      }
      refreshTask();
    }
    refreshTask = () => {
      for (const { point, button } of points) {
        button.disabled = records.has(point) || time + .000001 < arrival(point);
      }
    };
    updateRecords();
  }

  function buildTransfer() {
    heading('扬声器换边，谁先亮？', '先选一个预测，再播放动画比较 A、B 的到达时刻。');
    const points = choices('transfer-point', '这次谁先亮？', [['A', 'A 点'], ['B', 'B 点']], verified ? 'B' : '');
    const reasons = choices('transfer-reason', '你的依据是什么？', [
      ['near', '它离这次的发声位置更近'],
      ['carry', '原来的空气微粒先跑到那里'],
      ['sensor', '探测点的字母决定到达顺序']
    ], verified ? 'near' : '');
    const actions = add('div', '', task, 'phase-actions');
    const speak = feedback();
    const evidence = () => {
      const original = predictions.find(([key]) => key === prediction)?.[1];
      const outcome = 'B 在 ' + seconds(arrival('B')) + ' 秒亮起，A 在 ' + seconds(arrival('A')) + ' 秒亮起。'
        + '空气微粒在各自的原位附近振动，声波沿空气向外传播。';
      speak(original ? '你的起初猜想是「' + original + '」。' + outcome : outcome);
    };
    const check = action('核对证据', () => {
      verified = points[1].checked && reasons[0].checked;
      if (verified) {
        evidence();
      } else {
        speak('回看两个探测点亮起的时刻，再比较它们到右侧扬声器的距离。想一想，前面追踪的金色微粒最后停在哪里？', 'warning');
      }
    }, actions, true);
    action('回看微粒证据', () => setStage(1, true), actions);
    if (verified) evidence();
    refreshTask = () => {
      check.disabled = time + .000001 < Math.max(arrival('A'), arrival('B'))
        || !points.some((input) => input.checked) || !reasons.some((input) => input.checked);
    };
    [...points, ...reasons].forEach((input) => input.addEventListener('change', () => {
      verified = false;
      speak('');
      refreshTask();
    }));
  }

  function syncFullscreen() {
    const active = document.fullscreenElement === lab || lab.classList.contains('sound-fullscreen');
    document.body.classList.toggle('sound-show', active);
    siteHeader.inert = active;
    fullscreen.textContent = active ? '退出全屏' : '全屏演示';
    fullscreen.setAttribute('aria-pressed', String(active));
  }

  fullscreen.addEventListener('click', async () => {
    if (document.fullscreenElement === lab) {
      await document.exitFullscreen();
    } else if (lab.classList.contains('sound-fullscreen')) {
      lab.classList.remove('sound-fullscreen');
    } else {
      try {
        await lab.requestFullscreen();
      } catch {
        lab.classList.add('sound-fullscreen');
      }
    }
    syncFullscreen();
  });
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && lab.classList.contains('sound-fullscreen')) {
      lab.classList.remove('sound-fullscreen');
      syncFullscreen();
    }
  });
  chapterButtons.forEach((button, index) => button.addEventListener('click', () => {
    if (index !== stage) setStage(index);
  }));
  play.addEventListener('click', () => {
    if (time >= model.duration) seek(0);
    setPlaying(!playing);
  });
  previousFrame.addEventListener('click', () => advanceFrame(-1));
  nextFrame.addEventListener('click', () => advanceFrame(1));
  byId('restart').addEventListener('click', () => {
    seek(0);
    setPlaying(true);
  });
  playhead.addEventListener('input', () => seek(Number(playhead.value)));
  wave.addEventListener('click', () => {
    showWave = !showWave;
    wave.setAttribute('aria-pressed', String(showWave));
    draw();
  });

  setStage(0);
  new ResizeObserver(resize).observe(canvas.parentElement);
})();

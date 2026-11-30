(() => {
  'use strict';

  const art = window.WeduKidsScenes;
  const lesson = document.body.dataset.kidsLesson;
  const lab = document.getElementById('kids-lab');
  const canvas = lab.querySelector('[data-scene]');
  const stories = document.getElementById('kids-stories');
  const task = document.getElementById('kids-task');
  const replay = document.getElementById('kids-replay');
  const fullscreen = document.getElementById('kids-full');
  const siteHeader = document.querySelector('.site-header');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!art || !canvas.getContext('2d')) {
    task.textContent = '故事画面未加载，请确认课件文件完整。';
    return;
  }

  const scripts = [
    {
      caption: '积木倒了', picture: '积木散在地毯上，亮亮皱眉，双手贴在身前。',
      face: '眉毛往中间抬，嘴角落下。', hands: '小手收在身前。',
      expected: 'sad', response: '请朋友帮忙', alternative: '推开小朋友',
      retry: '手先停一停，用话说出你现在需要什么。',
      closure: '「我有点难过，能陪我再搭吗？」'
    },
    {
      caption: '朋友来了', picture: '亮亮和朋友一起玩球。亮亮笑起来，把手举向朋友。',
      face: '眼睛弯弯的，嘴角扬起来了。', hands: '亮亮举起手，想和朋友打招呼。',
      expected: 'happy', response: '邀请朋友一起玩', alternative: '把球藏起来',
      retry: '想和朋友一起玩，可以直接告诉他。',
      closure: '「和你一起玩，我很开心！」'
    },
    {
      caption: '球找不到', picture: '球滚到长凳下面，亮亮张着小嘴，小手收在身前。',
      face: '眼睛睁大了，嘴巴微微张开。', hands: '亮亮把双手收到身前，停住了。',
      expected: 'worried', response: '请老师一起找', alternative: '着急往外跑',
      retry: '停在安全的地方，找老师一起想办法。',
      closure: '「我的球找不到了，我有点担心。你能帮我吗？」'
    }
  ];
  const feelings = [
    { key: 'sad', label: '有点难过' }, { key: 'happy', label: '很开心' }, { key: 'worried', label: '有点担心' }
  ];
  const moments = [
    { title: '点心前', prompt: '点心端上桌啦！', picture: '亮亮伸手要去拿桌上的点心。', needsWash: true, why: '吃点心前，先洗小手。' },
    { title: '如厕后', prompt: '刚上完厕所。', picture: '亮亮走出卫生间。', needsWash: true, why: '上完厕所，记得洗手。' },
    { title: '玩沙后', prompt: '小手沾了沙子。', picture: '亮亮从沙池站起来，手上沾着细沙。', needsWash: true, why: '玩沙之后要洗手，把手上的沙土洗掉。' },
    { title: '刚洗好', prompt: '手刚洗净擦干，还没碰东西。', picture: '亮亮正在用干净的布擦手。', needsWash: false, why: '刚洗干净，还没碰别的东西，可以去吃点心。' }
  ];
  const routines = [
    { key: 'wet', title: '打湿抹皂', hint: '用流水打湿，关水，抹肥皂。' },
    { key: 'scrub', title: '搓一搓', hint: '手心、手背、指缝、拇指和指尖都要搓到。' },
    { key: 'rinse', title: '冲掉泡泡', hint: '开水龙头，用流水把泡泡冲干净。' },
    { key: 'dry', title: '擦干手', hint: '用干净的毛巾或纸巾把小手擦干。' }
  ];
  const theatre = scripts.map(() => ({ phase: 'look', clue: null, feeling: null, done: false, feedback: '' }));
  const tried = new Set();
  let scene = 0;
  let frame = 0;
  let lastPaint = 0;
  let start = 0;
  let phase = 'ready';
  let routineIndex = 0;
  let scrubUntil = 0;
  let feedback;
  let timerBar;
  let timerLabel;
  let timerRemaining = -1;

  function node(tag, content, parent, className) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = content;
    parent.append(element);
    return element;
  }

  function button(text, click, parent, options = {}) {
    const control = node('button', '', parent, options.primary ? 'kids-primary' : '');
    control.type = 'button';
    if (options.icon) {
      const icon = node('canvas', '', control);
      icon.width = icon.height = 56;
      icon.setAttribute('aria-hidden', 'true');
      art.icon(icon, options.icon);
    }
    node('span', text, control);
    control.addEventListener('click', click);
    return control;
  }

  function heading(text, instruction) {
    const title = node('h2', text, task);
    title.tabIndex = -1;
    if (instruction) node('p', instruction, task);
    return title;
  }

  function addFeedback(message = '') {
    feedback = node('p', message, task, 'kids-feedback');
    feedback.setAttribute('role', 'status');
    return feedback;
  }

  function sceneArt(progress = 1, time = 0) {
    art.paint(canvas, lesson, scene, lesson === 'emotions' ? theatre[scene] : { step: phase }, progress, time);
  }

  function stopMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function playStory() {
    if (scrubUntil) return;
    stopMotion();
    if (reducedMotion.matches) {
      sceneArt();
      return;
    }
    start = performance.now();
    lastPaint = 0;
    function step(now) {
      const time = (now - start) / 1000;
      const progress = Math.min(1, time / 1.45);
      if (now - lastPaint >= 30 || progress >= 1) {
        sceneArt(progress, time);
        lastPaint = now;
      }
      frame = progress < 1 ? requestAnimationFrame(step) : 0;
    }
    frame = requestAnimationFrame(step);
  }

  function selectScene(index, moveFocus = false) {
    if (index === scene && !moveFocus) {
      playStory();
      return;
    }
    stopMotion();
    if (scrubUntil) {
      scrubUntil = 0;
      phase = routines[routineIndex - 1].key;
    }
    scene = index;
    render(moveFocus);
    playStory();
  }

  function render(moveFocus = false) {
    stories.querySelectorAll('button').forEach((item, index) => {
      if (index === scene) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    replay.disabled = Boolean(scrubUntil);
    task.replaceChildren();
    if (lesson === 'emotions') {
      const story = scripts[scene];
      canvas.setAttribute('aria-label', story.picture);
      renderEmotion(story, theatre[scene]);
    } else if (scene < moments.length) {
      canvas.setAttribute('aria-label', moments[scene].picture);
      renderMoment(moments[scene]);
    } else {
      canvas.setAttribute('aria-label', phase === 'ready' ? '洗手池旁有肥皂。' : '洗手池特写，' + routines.find(item => item.key === phase)?.title + '。');
      renderPractice();
    }
    sceneArt();
    if (moveFocus) task.querySelector('h2').focus({ preventScroll: true });
  }

  function renderEmotion(story, state) {
    if (state.phase === 'look') {
      heading('找一找线索', '看看亮亮的脸和小手。');
      const group = node('div', '', task, 'kids-choices two');
      const clueButtons = [
        { key: 'face', title: '看脸' }, { key: 'hands', title: '看小手' }
      ].map(({ key, title }) => {
        const control = button(title, () => {
          state.clue = key;
          state.feedback = story[key];
          feedback.textContent = state.feedback;
          clueButtons.forEach(({ key, control }) => control.setAttribute('aria-pressed', String(state.clue === key)));
          sceneArt();
        }, group);
        control.setAttribute('aria-pressed', String(state.clue === key));
        return { key, control };
      });
      addFeedback(state.feedback);
      button('我来猜', () => {
        state.phase = 'feel';
        state.feedback = '';
        render(true);
      }, node('div', '', task, 'kids-actions'), { primary: true });
    } else if (state.phase === 'feel') {
      heading('亮亮感觉怎样？', '猜一猜，再说说你看到了什么。');
      const group = node('div', '', task, 'kids-choices with-art');
      const choices = feelings.map(({ key, label }) => {
        const control = button(label, () => {
          state.feeling = key;
          state.feedback = key === story.expected
            ? '故事里的亮亮感觉' + label + '。你遇到这件事会怎样？'
            : '遇到这件事，可以有这样的感觉。亮亮说：我' + feelings.find(item => item.key === story.expected).label + '。';
          feedback.textContent = state.feedback;
          choices.forEach(({ key, control }) => control.setAttribute('aria-pressed', String(key === state.feeling)));
          next.disabled = false;
        }, group, { icon: key });
        control.setAttribute('aria-pressed', String(key === state.feeling));
        return { key, control };
      });
      addFeedback(state.feedback);
      const next = button('想个办法', () => {
        state.phase = 'help';
        state.clue = null;
        state.feedback = '';
        render(true);
      }, node('div', '', task, 'kids-actions'), { primary: true });
      next.disabled = !state.feeling;
    } else if (state.phase === 'help') {
      heading('可以怎么说、怎么做？', '帮亮亮选一种做法。');
      const group = node('div', '', task, 'kids-choices');
      const help = () => {
        state.phase = 'done';
        state.done = true;
        render(true);
        playStory();
      };
      const reconsider = () => { feedback.textContent = story.retry; };
      if (scene % 2) {
        button(story.alternative, reconsider, group);
        button(story.response, help, group);
      } else {
        button(story.response, help, group);
        button(story.alternative, reconsider, group);
      }
      addFeedback();
    } else {
      heading('轮到你来演', story.closure);
      addFeedback('说一说：我有点……因为……');
      const actions = node('div', '', task, 'kids-actions');
      button('换一幕', () => selectScene((scene + 1) % scripts.length, true), actions, { primary: true });
      button('再猜一次', () => {
        Object.assign(state, { phase: 'look', clue: null, feeling: null, feedback: '', done: false });
        render(true);
      }, actions);
    }
  }

  function renderMoment(moment) {
    heading('现在要洗手吗？', moment.prompt);
    const group = node('div', '', task, 'kids-choices two');
    const choose = (washing) => {
      const right = moment.needsWash === washing;
      feedback.textContent = right ? moment.why : (
        moment.needsWash ? '回想一下，刚才小手碰过什么？' : '看看小手，刚用干净的水和肥皂洗好了。'
      );
      if (right) tried.add(scene);
      next.disabled = !tried.has(scene);
    };
    button('先洗手', () => choose(true), group);
    button('可以先不洗', () => choose(false), group);
    addFeedback(tried.has(scene) ? moment.why : '');
    const next = button('去洗手池练习', () => selectScene(moments.length, true), node('div', '', task, 'kids-actions'), { primary: true });
    next.disabled = !tried.has(scene);
  }

  function renderPractice() {
    if (routineIndex === routines.length) {
      heading('小手洗好了！', '和老师去水池做一遍。');
      addFeedback('下次吃点心前，谁能自己想起先洗手？');
      const actions = node('div', '', task, 'kids-actions');
      button('再练一次', () => {
        phase = 'ready';
        routineIndex = 0;
        render(true);
      }, actions);
      button('换个场景', () => selectScene((2 + tried.size) % moments.length, true), actions, { primary: true });
      return;
    }
    if (scrubUntil) {
      heading('跟我搓小手', '手心、手背、指缝、拇指、指尖和指甲边，都搓一搓。');
      const count = node('div', '', task, 'kids-count');
      timerBar = node('progress', '', count);
      timerBar.max = 20;
      timerBar.value = 0;
      timerBar.setAttribute('aria-label', '搓手计时');
      timerLabel = node('output', '20 秒', count);
      timerLabel.setAttribute('aria-live', 'off');
      addFeedback('跟着做动作，慢慢搓满 20 秒。');
      return;
    }
    heading('接下来点哪一个？');
    if (routineIndex === 0) node('p', '把四个洗手动作排好。', task);
    const progress = node('ol', '', task, 'kids-progress');
    progress.setAttribute('aria-label', '已完成的洗手步骤');
    routines.forEach((item, index) => {
      const complete = index < routineIndex;
      const tile = node('li', complete ? '✓' : String(index + 1), progress);
      tile.dataset.done = String(complete);
      tile.setAttribute('aria-label', complete ? '已选 ' + item.title : '待选第 ' + (index + 1) + ' 步');
    });
    const group = node('div', '', task, 'kids-choices two with-art');
    for (const index of [2, 0, 3, 1]) {
      const item = routines[index];
      const pick = button(item.title, () => {
        if (index !== routineIndex) {
          feedback.textContent = [
            '干手先用流水打湿，再抹肥皂。',
            '肥皂抹好后，先把手的各处搓一搓。',
            '搓过之后，看看小手上还有什么。',
            '泡泡冲掉了。手还有点湿，接下来怎么办？'
          ][routineIndex];
          return;
        }
        phase = item.key;
        if (phase === 'scrub') {
          startScrub();
        } else {
          routineIndex += 1;
          render(true);
          if (routineIndex < routines.length) feedback.textContent = item.hint;
          playStory();
        }
      }, group, { icon: item.key });
      pick.disabled = index < routineIndex;
    }
    addFeedback(routineIndex === 2 ? '搓满 20 秒啦，接下来做什么？' : '');
  }

  function startScrub() {
    stopMotion();
    scrubUntil = performance.now() + 20000;
    timerRemaining = -1;
    lastPaint = 0;
    render(true);
    function tick(now) {
      const remaining = Math.max(0, (scrubUntil - now) / 1000);
      const seconds = Math.ceil(remaining);
      if (seconds !== timerRemaining) {
        timerBar.value = 20 - seconds;
        timerLabel.textContent = seconds + ' 秒';
        timerRemaining = seconds;
      }
      if (!reducedMotion.matches && now - lastPaint >= 34) {
        sceneArt(1, 20 - remaining);
        lastPaint = now;
      }
      if (remaining > 0) {
        frame = requestAnimationFrame(tick);
      } else {
        scrubUntil = 0;
        routineIndex += 1;
        render(true);
        frame = 0;
      }
    }
    frame = requestAnimationFrame(tick);
  }

  function syncFullscreen() {
    const active = document.fullscreenElement === lab || lab.classList.contains('kids-fullscreen');
    document.body.classList.toggle('kids-show', active);
    siteHeader.inert = active;
    fullscreen.textContent = active ? '退出全屏' : '全屏演示';
    fullscreen.setAttribute('aria-pressed', String(active));
  }

  fullscreen.addEventListener('click', async () => {
    if (document.fullscreenElement === lab) {
      await document.exitFullscreen();
    } else if (lab.classList.contains('kids-fullscreen')) {
      lab.classList.remove('kids-fullscreen');
    } else {
      try {
        await lab.requestFullscreen();
      } catch {
        lab.classList.add('kids-fullscreen');
      }
    }
    syncFullscreen();
  });
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && lab.classList.contains('kids-fullscreen')) {
      lab.classList.remove('kids-fullscreen');
      syncFullscreen();
    }
  });
  replay.addEventListener('click', playStory);

  const chapters = lesson === 'emotions'
    ? scripts.map(({ caption }) => caption)
    : [...moments.map(({ title }) => title), '练洗手'];
  stories.style.setProperty('--tab-count', chapters.length);
  stories.classList.toggle('five', chapters.length === 5);
  chapters.forEach((title, index) => button(title, () => selectScene(index), stories));
  render();
})();

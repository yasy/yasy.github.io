(() => {
  'use strict';

  const lab = document.getElementById('animation-lab');
  const lesson = window.WeduAnimatedLesson;
  if (!lab || !lesson) return;

  lab.innerHTML = `
    <header class="lab-title"><h1></h1><button id="lab-fullscreen" type="button" aria-pressed="false">全屏演示</button></header>
    <nav class="lab-sequence" aria-label="学习环节">
      <button type="button">先猜</button><button type="button">暂停观察</button><button type="button">验证判断</button>
    </nav>
    <div class="lab-grid">
      <section class="lab-film" aria-label="动画和时间轴">
        <div class="lab-stage">
          <canvas id="lab-canvas" aria-describedby="lab-mode"></canvas>
          <div class="lab-tag-plane" aria-hidden="true"></div>
          <p id="lab-mode" class="lab-mode"></p>
          <button id="lab-view" class="lab-view-button" type="button" hidden>正面观察</button>
        </div>
        <div class="lab-transport">
          <div class="lab-controls">
            <button id="lab-play" class="primary" type="button" aria-pressed="false">播放动画</button>
            <button id="lab-back" class="frame-button" type="button" aria-label="前一帧">‹</button>
            <button id="lab-forward" class="frame-button" type="button" aria-label="后一帧">›</button>
            <button id="lab-replay" type="button">从头播放</button>
            <label>速度<select id="lab-speed"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select></label>
          </div>
          <div class="lab-clock"><label for="lab-time">动画时间</label><input id="lab-time" type="range" min="0" step=".1" value="0"><output for="lab-time" aria-live="off"></output></div>
          <div class="lab-moments" role="group" aria-label="暂停观察的关键帧"></div>
        </div>
      </section>
      <section class="lab-task" aria-labelledby="lab-task-title"></section>
    </div>
    <details class="lab-note"><summary>模型说明</summary><p></p></details>
    <footer class="lab-credit"><span>制作者：南宁师范大学 杨上影</span><div class="lab-sources"></div></footer>`;

  const find = (selector) => lab.querySelector(selector);
  const add = (parent, tag, content, className) => {
    const element = document.createElement(tag);
    element.textContent = content;
    if (className) element.className = className;
    parent.append(element);
    return element;
  };
  function button(parent, text, callback, primary = false) {
    const control = add(parent, 'button', text, primary ? 'primary' : '');
    control.type = 'button';
    control.addEventListener('click', callback);
    return control;
  }

  const panels = [...lab.querySelectorAll('.lab-sequence button')];
  const canvas = find('#lab-canvas');
  const stage = find('.lab-stage');
  const tagPlane = find('.lab-tag-plane');
  const mode = find('#lab-mode');
  const viewButton = find('#lab-view');
  const fullscreen = find('#lab-fullscreen');
  const siteHeader = document.querySelector('.site-header');
  const play = find('#lab-play');
  const previous = find('#lab-back');
  const next = find('#lab-forward');
  const replay = find('#lab-replay');
  const speed = find('#lab-speed');
  const slider = find('#lab-time');
  const clock = find('.lab-clock output');
  const momentBar = find('.lab-moments');
  const task = find('.lab-task');
  const observations = lesson.observations;
  slider.max = lesson.duration;
  find('h1').textContent = lesson.title;
  find('.lab-note p').textContent = lesson.note;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', lesson.canvasLabel);
  for (const { label, url } of lesson.sources) {
    const source = add(find('.lab-sources'), 'a', label);
    source.href = url;
    source.target = '_blank';
    source.rel = 'noopener';
  }

  const evidence = new Set();
  const choicesByMoment = new Map();
  let phase = 0;
  let moment = 0;
  let prediction = -1;
  let revision = -1;
  let reviewed = false;
  let transferChoice = -1;
  let verified = false;
  let time = 0;
  let playing = false;
  let previousTick = 0;
  let frame = 0;
  let refreshTask = () => {};
  let paint = () => {};
  let resizeStage = () => {};
  let interactiveAnimation = false;

  function mountStage() {
    const T = window.WeduGardenThree;
    const display = {
      target: [0, 1, 0], distance: 14, yaw: .38, pitch: .31, extent: 8, minWidth: 0,
      ...lesson.display
    };
    const cameraTarget = T && new T.Vector3(...display.target);
    let renderer;
    let scene;
    let camera;
    let model;
    try {
      if (!T) throw new Error('缺少本地三维引擎');
      renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true});
      renderer.setClearColor(0x0a1928, 0);
      renderer.outputColorSpace = T.SRGBColorSpace;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
      scene = new T.Scene();
      camera = new T.PerspectiveCamera(30, 1, .05, 120);
      model = lesson.createScene(T, scene);
    } catch (error) {
      renderer?.dispose();
      mountFallback();
      return;
    }

    interactiveAnimation = true;
    canvas.dataset.orbit = '';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Home');
    viewButton.hidden = false;
    mode.textContent = '三维场景 · 可拖动';
    let yaw = display.yaw;
    let pitch = display.pitch;
    let size = {width: 0, height: 0};
    let drag = null;
    const position = new T.Vector3();
    const tags = (model.tags || []).map((tag) => {
      const label = add(tagPlane, 'span', tag.text, 'lab-tag');
      label.dataset.tone = tag.tone || 'blue';
      return { tag, label };
    });

    function setView() {
      const radius = display.distance * Math.cos(pitch);
      camera.position.set(
        cameraTarget.x + Math.sin(yaw) * radius,
        cameraTarget.y + Math.sin(pitch) * display.distance,
        cameraTarget.z + Math.cos(yaw) * radius
      );
      camera.lookAt(cameraTarget);
      viewButton.textContent = Math.abs(yaw) < .01 && Math.abs(pitch) < .12 ? '斜向观察' : '正面观察';
      paint();
    }
    function placeTags() {
      const placed = [];
      const controls = [mode, viewButton].map((control) => ({
        left: control.offsetLeft - 4,
        right: control.offsetLeft + control.offsetWidth + 4,
        top: control.offsetTop - 4,
        bottom: control.offsetTop + control.offsetHeight + 4
      }));
      for (const {tag, label} of tags) {
        if (tag.visible && !tag.visible(time)) {
          label.hidden = true;
          continue;
        }
        position.set(...tag.position()).project(camera);
        const x = (position.x + 1) * .5 * size.width;
        let y = (1 - position.y) * .5 * size.height;
        const half = 8 + tag.text.length * 6;
        for (const region of controls) {
          if (x + half > region.left && x - half < region.right && y + 11 > region.top && y - 11 < region.bottom) {
            y = region.bottom + 11;
          }
        }
        label.hidden = x < half || x > size.width - half || y < 14 || y > size.height - 16
          || placed.some((item) => Math.abs(x - item.x) < half + item.half && Math.abs(y - item.y) < 24);
        if (label.hidden) continue;
        label.style.left = x + 'px';
        label.style.top = y + 'px';
        placed.push({x, y, half});
      }
    }
    paint = () => {
      if (!size.width || !size.height) return;
      model.update(time);
      renderer.render(scene, camera);
      placeTags();
    };
    resizeStage = () => {
      const {width, height} = stage.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      size = {width, height};
      const ratio = width / height;
      const extent = Math.max(display.extent, display.minWidth / ratio);
      camera.aspect = ratio;
      camera.fov = 360 / Math.PI * Math.atan(extent / (2 * display.distance));
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      setView();
    };
    const rotate = (dx, dy) => {
      yaw = Math.max(-1.05, Math.min(1.05, yaw - dx));
      pitch = Math.max(-.12, Math.min(.79, pitch + dy));
      setView();
    };
    viewButton.onclick = () => {
      const front = Math.abs(yaw) < .01 && Math.abs(pitch) < .12;
      yaw = front ? display.yaw : 0;
      pitch = front ? display.pitch : .09;
      setView();
    };
    canvas.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      rotate((event.clientX - drag.x) * .007, (event.clientY - drag.y) * .006);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    canvas.addEventListener('lostpointercapture', () => { drag = null; });
    canvas.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') rotate(.14, 0);
      else if (event.key === 'ArrowRight') rotate(-.14, 0);
      else if (event.key === 'Home') { yaw = display.yaw; pitch = display.pitch; setView(); }
      else return;
      event.preventDefault();
    });
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      setPlaying(false);
      mountFallback();
      sync();
    }, {once: true});
  }

  function mountFallback() {
    canvas.hidden = true;
    viewButton.hidden = true;
    tagPlane.hidden = true;
    const diagram = document.createElement('canvas');
    const context = typeof lesson.drawFallback === 'function' ? diagram.getContext('2d') : null;
    interactiveAnimation = Boolean(context);
    if (!context) {
      const poster = add(stage, 'img', '', 'lab-poster');
      const file = new URL(location.href).pathname.split('/').pop().replace(/\.html$/, '');
      poster.src = lesson.poster || 'case-previews/' + file + '.webp';
      poster.alt = lesson.canvasLabel;
      mode.textContent = '三维不可用 · 静态预览';
      paint = resizeStage = () => {};
      return;
    }
    stage.append(diagram);
    diagram.setAttribute('role', 'img');
    diagram.setAttribute('aria-label', lesson.canvasLabel);
    mode.textContent = '二维动画';
    let width = 0;
    let height = 0;
    paint = () => {
      if (!width || !height) return;
      context.setTransform(diagram.width / width, 0, 0, diagram.height / height, 0, 0);
      lesson.drawFallback(context, { width, height, time });
    };
    resizeStage = () => {
      ({width, height} = stage.getBoundingClientRect());
      const scale = Math.min(devicePixelRatio || 1, 1.75);
      diagram.width = Math.round(width * scale);
      diagram.height = Math.round(height * scale);
      paint();
    };
    resizeStage();
  }

  function heading(title, guidance) {
    const h2 = add(task, 'h2', title);
    h2.id = 'lab-task-title';
    h2.tabIndex = -1;
    if (guidance) return add(task, 'p', guidance);
  }
  function radioGroup(name, question, options, selected, change) {
    const group = add(task, 'fieldset', '');
    add(group, 'legend', question);
    return options.map((option, index) => {
      const row = add(group, 'label', '', 'lab-choice');
      const radio = add(row, 'input', '');
      radio.type = 'radio';
      radio.name = name;
      radio.checked = selected === index;
      radio.addEventListener('change', () => change(index));
      add(row, 'span', option);
      return radio;
    });
  }
  function feedback() {
    const reply = add(task, 'p', '', 'lab-feedback');
    reply.setAttribute('role', 'status');
    return (message, tone = '') => {
      reply.dataset.tone = tone;
      reply.textContent = message;
    };
  }

  function renderPrediction() {
    heading('先猜一猜', lesson.opening);
    const {question, options} = lesson.prediction;
    radioGroup('prediction', question, options, prediction, (index) => {
      prediction = index;
      revision = -1;
      reviewed = verified = false;
      proceed.disabled = false;
    });
    const actions = add(task, 'div', '', 'lab-task-actions');
    const proceed = button(actions, '记下猜想，开始观察', () => setPhase(1, true), true);
    proceed.disabled = prediction < 0;
  }

  function renderObservation() {
    const observation = observations[moment];
    const guidance = heading(observation.label, observation.prompt);
    const say = feedback();
    const options = radioGroup('observation', observation.question, observation.options, choicesByMoment.get(moment), (index) => {
      choicesByMoment.set(moment, index);
      say('');
      refreshTask();
    });
    const actions = add(task, 'div', '', 'lab-task-actions');
    const locate = button(actions, '定位这帧', () => seek(observation.time));
    const record = button(actions, '记下这条证据', () => {
      if (choicesByMoment.get(moment) !== observation.answer) {
        say(observation.retry, 'amber');
        return;
      }
      evidence.add(moment);
      syncMoments();
      syncEvidence();
      say(observation.feedback);
    }, true);
    const onward = button(actions, '继续观察下一处', () => {
      const unobserved = observations.findIndex((_, index) => !evidence.has(index));
      if (unobserved < 0) setPhase(2, true);
      else jumpTo(unobserved, true);
    });
    const syncEvidence = () => {
      onward.hidden = !evidence.has(moment);
      onward.textContent = evidence.size === observations.length ? '用证据验证' : '继续观察下一处';
      options.forEach((option) => { option.disabled = evidence.has(moment); });
      refreshTask();
    };
    refreshTask = () => {
      const onFrame = Math.abs(time - observation.time) <= .055;
      const hint = onFrame ? observation.prompt : playing
        ? '动画正在播放。也可以点时间轴下方的观察点。'
        : '点「定位这帧」回到这个观察时刻，再记录证据。';
      if (guidance.textContent !== hint) guidance.textContent = hint;
      locate.disabled = onFrame || !interactiveAnimation;
      record.disabled = !interactiveAnimation || !onFrame || playing
        || !choicesByMoment.has(moment) || evidence.has(moment);
    };
    if (!interactiveAnimation) say('这台设备暂时只能预览。切换支持 WebGL 的浏览器可完成观察。', 'amber');
    else if (evidence.has(moment)) say(observation.feedback);
    syncEvidence();
  }

  function renderVerification() {
    const complete = evidence.size === observations.length;
    heading('用证据验证', !complete
      ? '先在关键帧中看清现象，记下每条证据，再回来核对。'
      : '对照已记录的现象，检验原来的猜想，再把这条规律用在新情境里。');
    if (prediction >= 0) add(task, 'p', '我原来猜：' + lesson.prediction.options[prediction], 'prior');
    if (evidence.size) {
      const summary = add(task, 'ul', '', 'lab-evidence');
      observations.forEach((observation, index) => {
        if (evidence.has(index)) add(summary, 'li', observation.options[observation.answer]);
      });
    }
    if (!complete) {
      const actions = add(task, 'div', '', 'lab-task-actions');
      button(actions, '回到未记录的关键帧', () => jumpTo(observations.findIndex((_, index) => !evidence.has(index)), true), true);
      return;
    }
    const original = lesson.prediction;
    if (!reviewed && Number.isInteger(original.answer)) {
      radioGroup('revision', '现在，你的判断是？', original.options, revision, (index) => {
        revision = index;
        check.disabled = false;
        say('');
      });
      const actions = add(task, 'div', '', 'lab-task-actions');
      const check = button(actions, '核对原来的判断', () => {
        if (revision !== original.answer) {
          say('对照上面的观察记录，想想哪项判断能解释看到的现象。', 'amber');
          return;
        }
        reviewed = true;
        renderTask(true);
      }, true);
      check.disabled = revision < 0;
      button(actions, '回看关键帧', () => jumpTo(0, true));
      const say = feedback();
      return;
    }
    if (reviewed) {
      add(task, 'p', '证据支持：' + original.options[original.answer], 'prior');
    }
    const challenge = lesson.transfer;
    radioGroup('transfer', challenge.question, challenge.options, transferChoice, (index) => {
      transferChoice = index;
      verified = false;
      say('');
      check.disabled = false;
    });
    const actions = add(task, 'div', '', 'lab-task-actions');
    const check = button(actions, '核对判断', () => {
      verified = transferChoice === challenge.answer;
      say(verified ? challenge.feedback : challenge.retry, verified ? '' : 'amber');
    }, true);
    check.disabled = transferChoice < 0;
    button(actions, '回看关键帧', () => jumpTo(0, true));
    const say = feedback();
    if (verified) say(challenge.feedback);
  }

  function renderTask(focus = false) {
    task.replaceChildren();
    refreshTask = () => {};
    [renderPrediction, renderObservation, renderVerification][phase]();
    if (focus) find('#lab-task-title').focus({preventScroll: true});
  }
  function syncMoments() {
    momentButtons.forEach((control, index) => {
      control.textContent = observations[index].label + (evidence.has(index) ? ' ✓' : '');
      control.setAttribute('aria-pressed', String(phase === 1 && moment === index));
    });
  }
  function sync() {
    const canPlay = phase !== 0 && interactiveAnimation;
    play.disabled = replay.disabled = slider.disabled = speed.disabled = !canPlay;
    previous.disabled = !canPlay || time <= 0;
    next.disabled = !canPlay || time >= lesson.duration;
    slider.value = time.toFixed(1);
    clock.textContent = time.toFixed(1) + ' / ' + lesson.duration.toFixed(1) + ' 秒';
    refreshTask();
    paint();
  }
  function setPlaying(value) {
    playing = value;
    play.textContent = value ? '暂停动画' : '播放动画';
    play.setAttribute('aria-pressed', String(value));
    cancelAnimationFrame(frame);
    previousTick = 0;
    if (value) frame = requestAnimationFrame(tick);
  }
  function seek(value) {
    setPlaying(false);
    time = Math.max(0, Math.min(lesson.duration, value));
    if (phase === 1) {
      const match = observations.findIndex((item) => Math.abs(item.time - time) < .00001);
      if (match >= 0 && match !== moment) {
        moment = match;
        renderTask();
        syncMoments();
      }
    }
    sync();
  }
  function setPhase(value, focus) {
    setPlaying(false);
    phase = value;
    if (phase === 0) time = 0;
    panels.forEach((control, index) => {
      if (index === value) control.setAttribute('aria-current', 'step');
      else control.removeAttribute('aria-current');
    });
    momentBar.hidden = phase === 0 || !interactiveAnimation;
    renderTask(focus);
    syncMoments();
    sync();
  }
  function jumpTo(index, focus = false) {
    moment = index;
    time = observations[index].time;
    setPhase(1, focus);
  }
  function tick(now) {
    if (previousTick) {
      const candidate = Math.min(lesson.duration, time + Math.min((now - previousTick) / 1000, .12) * Number(speed.value));
      const pauseAt = phase === 1 ? observations.findIndex((item) => item.time > time + .00001 && item.time <= candidate) : -1;
      if (pauseAt >= 0) {
        jumpTo(pauseAt);
        return;
      }
      time = candidate;
    }
    previousTick = now;
    if (time >= lesson.duration) setPlaying(false);
    else frame = requestAnimationFrame(tick);
    sync();
  }

  const momentButtons = observations.map((observation, index) => button(momentBar, observation.label, () => jumpTo(index)));
  panels.forEach((control, index) => control.addEventListener('click', () => {
    if (index !== phase) setPhase(index, false);
  }));
  play.addEventListener('click', () => {
    if (time >= lesson.duration) time = 0;
    setPlaying(!playing);
    sync();
  });
  replay.addEventListener('click', () => { time = 0; setPlaying(true); sync(); });
  previous.addEventListener('click', () => seek(Number((time - .1).toFixed(1))));
  next.addEventListener('click', () => seek(Number((time + .1).toFixed(1))));
  slider.addEventListener('input', () => seek(Number(slider.value)));

  function updateFullscreen() {
    const active = document.fullscreenElement === lab || lab.classList.contains('lab-fullscreen');
    document.body.classList.toggle('animated-show', active);
    if (siteHeader) siteHeader.inert = active;
    fullscreen.setAttribute('aria-pressed', String(active));
    fullscreen.textContent = active ? '退出全屏' : '全屏演示';
  }
  fullscreen.addEventListener('click', async () => {
    if (document.fullscreenElement === lab) {
      await document.exitFullscreen();
    } else if (lab.classList.contains('lab-fullscreen')) {
      lab.classList.remove('lab-fullscreen');
    } else {
      try { await lab.requestFullscreen(); }
      catch { lab.classList.add('lab-fullscreen'); }
    }
    updateFullscreen();
  });
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (lab.classList.contains('lab-fullscreen')) {
      lab.classList.remove('lab-fullscreen');
      updateFullscreen();
    }
  });

  mountStage();
  setPhase(0, false);
  new ResizeObserver(() => resizeStage()).observe(stage);
})();

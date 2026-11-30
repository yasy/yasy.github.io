(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const key = new URLSearchParams(location.search).get('case');
  const catalog = window.WeduCareerCases || {};
  const lab = $('career-lab');
  if (!Object.hasOwn(catalog, key)) {
    const home = document.querySelector('.site-brand').cloneNode(true);
    lab.replaceChildren(document.createTextNode('请从案例库选择一个实训。'), document.createElement('br'), home);
    return;
  }

  const course = catalog[key];
  const { controls, scenarios, duration } = course;
  const displayControls = controls.filter(control => control.displayOnly);
  const displayKeys = new Set(displayControls.map(control => control.key));
  const work = scenarios.map(scenario => ({
    inputs: { ...scenario.defaults }, guess: -1, reason: -1,
    run: null, first: null, last: null, progress: 0, accepted: false
  }));
  let job = 0;
  let preview;
  let playing = false;
  let previousTick = 0;
  let frame = 0;
  let paint = () => {};
  let resize = () => {};
  const state = () => work[job];
  const scenario = () => scenarios[job];
  const grades = {'secondary-voc':'中职',vocational:'高职',university:'本科'};
  const todayGrade = grades[course.level];
  document.body.dataset.case = key;
  document.title = course.title + '｜交互课件案例库';
  $('lab-title').textContent = course.title;
  $('lab-profile').textContent = [todayGrade, course.discipline, course.subject, course.code].filter(Boolean).join(' · ');
  document.querySelector('.site-header-context').textContent = todayGrade + ' · ' + course.subject;
  $('lab-note').textContent = course.note;

  function add(parent, tag, text = '', className = '') {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    parent.append(element);
    return element;
  }
  function button(parent, text, invoke, className = '') {
    const control = add(parent, 'button', text, className);
    control.type = 'button';
    control.addEventListener('click', invoke);
    return control;
  }
  for (const { label, url } of course.sources) {
    const link = add($('lab-sources'), 'a', label);
    link.href = url;
    link.rel = 'noopener';
    link.target = '_blank';
  }
  const jobButtons = scenarios.map((item, index) => button($('lab-jobs'), item.title, () => openJob(index)));
  const test = $('lab-test');
  const resume = $('lab-resume');
  const next = $('lab-step');
  const speed = $('lab-speed');
  const timeline = $('lab-timeline');
  const clock = $('lab-clock');
  const region = $('lab-feedback');
  const taskTitle = $('task-title');
  taskTitle.tabIndex = -1;
  const settings = new Map();
  const review = $('lab-review');
  let verification = null;

  function feedback(message, tone = '') {
    region.textContent = message;
    region.dataset.tone = tone;
  }
  function format(control, value) {
    if (control.format) return control.format(value);
    return String(value) + (control.unit ? ' ' + control.unit : '');
  }
  function currentFrame() {
    const current = state();
    let inputs = current.run ? current.run.inputs : current.inputs;
    if (current.run && displayControls.length) {
      inputs = { ...inputs };
      for (const {key: field} of displayControls) inputs[field] = current.inputs[field];
    }
    return {
      progress: current.progress,
      inputs,
      result: current.run ? current.run.result : preview,
      scenarioIndex: job, scenario: scenario()
    };
  }

  function setPlaying(value) {
    playing = value;
    previousTick = 0;
    cancelAnimationFrame(frame);
    if (value) frame = requestAnimationFrame(tick);
    refreshTransport();
  }
  function refreshTransport() {
    const current = state();
    const hasRun = Boolean(current.run);
    test.disabled = current.guess < 0 || playing;
    resume.disabled = next.disabled = timeline.disabled = speed.disabled = !hasRun;
    resume.textContent = playing ? '暂停回放' : '播放回放';
    resume.setAttribute('aria-pressed', String(playing));
    next.disabled = !hasRun || current.progress >= 1;
    timeline.value = current.progress * 100;
    clock.textContent = (current.progress * duration).toFixed(1) + ' / ' + duration + ' 秒';
    if (verification) verification.disabled = playing || current.reason < 0 || current.accepted;
  }
  function tick(now) {
    if (previousTick) {
      state().progress = Math.min(1, state().progress + Math.min((now - previousTick) / 1000, .12) * Number(speed.value) / duration);
      if (state().progress >= 1) {
        finishRun();
        return;
      }
      refreshTransport();
      paint();
    }
    previousTick = now;
    frame = requestAnimationFrame(tick);
  }
  function hold(progress) {
    setPlaying(false);
    state().progress = Math.max(0, Math.min(1, progress));
    if (state().progress >= 1) finishRun();
    else {
      refreshTransport();
      paint();
    }
  }
  function finishRun() {
    const current = state();
    setPlaying(false);
    if (!current.run.complete) {
      current.run.complete = true;
      current.first ??= current.run;
      current.last = current.run;
      renderResults();
      renderReview();
      feedback(current.run.result.feedback, current.run.result.pass ? '' : 'warn');
    }
    refreshTransport();
    paint();
  }
  function launch() {
    const current = state();
    if (current.guess < 0) return;
    current.accepted = false;
    current.reason = -1;
    current.run = { inputs: { ...current.inputs }, result: preview, complete: false };
    current.progress = 0;
    renderPrediction();
    renderReview();
    syncJobs();
    feedback('正在试做，可以暂停或拖动回放。');
    setPlaying(true);
    paint();
    if (matchMedia('(max-width: 780px)').matches) {
      resume.focus({preventScroll:true});
      $('lab-viewport').scrollIntoView({block:'start'});
    }
  }
  function simulate() {
    preview = course.simulate({inputs: state().inputs, scenarioIndex: job, scenario: scenario()});
  }

  function changeSettings(patch) {
    const current = state();
    const changed = Object.keys(patch).filter(field => current.inputs[field] !== patch[field]);
    if (!changed.length) return;
    Object.assign(current.inputs, patch);
    if (changed.every(field => displayKeys.has(field))) {
      refreshSettings();
      paint();
      return;
    }
    setPlaying(false);
    current.run = null;
    current.progress = 0;
    current.reason = -1;
    current.accepted = false;
    simulate();
    refreshSettings();
    renderResults();
    renderReview();
    syncJobs();
    feedback(current.last ? '参数已调整。运行试做后，对照两轮结果。' : '');
    refreshTransport();
    paint();
  }
  function mountSettings() {
    for (const control of controls) {
      const wrap = add($('lab-controls'), 'label', '', 'lab-control');
      const label = add(wrap, 'span', control.label);
      let output;
      let input;
      if (control.type === 'select') {
        input = add(wrap, 'select');
        for (const { value, label: optionLabel } of control.options) {
          const option = add(input, 'option', optionLabel);
          option.value = String(value);
        }
      } else {
        if (control.type === 'range') output = add(wrap, 'output');
        input = add(wrap, 'input');
        input.type = control.type === 'toggle' ? 'checkbox' : 'range';
        if (input.type === 'range') {
          Object.assign(input, { min: control.min, max: control.max, step: control.step ?? 1 });
        }
      }
      label.id = 'control-name-' + control.key;
      input.setAttribute('aria-labelledby', label.id);
      input.id = 'control-' + control.key;
      if (output) {
        output.htmlFor = input.id;
        output.setAttribute('aria-live', 'off');
      }
      input.addEventListener('input', () => {
        const value = control.type === 'select' ? control.options[input.selectedIndex].value
          : control.type === 'toggle' ? input.checked : Number(input.value);
        changeSettings({[control.key]:value});
      });
      settings.set(control.key, {input, output});
    }
  }
  function refreshSettings() {
    for (const control of controls) {
      const {input, output} = settings.get(control.key);
      const value = state().inputs[control.key];
      if (input.type === 'checkbox') input.checked = value;
      else input.value = String(value);
      if (output) output.textContent = format(control, value);
    }
  }

  function choices(parent, name, challenge, selected, onChange) {
    const group = add(parent, 'fieldset');
    add(group, 'legend', challenge.question);
    return challenge.options.map((option, index) => {
      const row = add(group, 'label', '', 'lab-choice');
      const input = add(row, 'input');
      input.type = 'radio';
      input.name = name;
      input.value = String(index);
      input.checked = index === selected;
      input.addEventListener('change', () => onChange(index));
      add(row, 'span', option);
      return input;
    });
  }
  function renderPrediction() {
    const current = state();
    const prediction = $('lab-prediction');
    prediction.replaceChildren();
    if (current.first || current.run) {
      add(prediction, 'p', '原判断：' + scenario().prediction.options[current.guess], 'decision');
    } else {
      choices(prediction, 'prediction', scenario().prediction, current.guess, index => {
        current.guess = index;
        refreshTransport();
      });
    }
  }
  function renderResults() {
    const current = state();
    const metrics = $('lab-metrics');
    metrics.replaceChildren();
    $('lab-results').hidden = !current.last;
    if (!current.last) return;
    const initial = new Map(current.first.result.metrics.map(metric => [metric.label, metric.value]));
    for (const { label, value, ok } of current.last.result.metrics) {
      const tile = add(metrics, 'div', '', 'metric');
      if (typeof ok === 'boolean') tile.dataset.ok = String(ok);
      add(tile, 'span', label);
      add(tile, 'strong', String(value));
      if (current.last !== current.first && initial.has(label)) add(tile, 'small', '首轮 ' + initial.get(label));
    }
  }
  function renderReview() {
    const current = state();
    const check = scenario().verification;
    review.replaceChildren();
    verification = null;
    if (!current.run?.complete || !current.run.result.pass) return;
    if (!current.accepted) {
      choices(review, 'verification', check, current.reason, index => {
        current.reason = index;
        refreshTransport();
      });
      verification = button(add(review,'div','','task-actions'),'核对验收依据', () => {
        if (current.reason !== check.answer) {
          feedback(check.retry,'warn');
          return;
        }
        current.accepted = true;
        feedback(check.feedback);
        renderReview();
        syncJobs();
      }, 'primary');
      refreshTransport();
      return;
    }
    add(review, 'p', '验收依据：' + check.options[current.reason], 'decision');
    const actions = add(review, 'div', '', 'task-actions');
    if (job < scenarios.length - 1) button(actions, '进入新工况', () => openJob(job + 1, true), 'primary');
    else if (work.every(item => item.accepted)) button(actions, '下载实训记录', download, 'primary');
  }
  function syncJobs() {
    jobButtons.forEach((control, index) => {
      control.disabled = index > 0 && !work[index - 1].accepted;
      if (index === job) control.setAttribute('aria-current', 'step');
      else control.removeAttribute('aria-current');
    });
  }
  function openJob(index, focus = false) {
    if (index > 0 && !work[index - 1].accepted) return;
    setPlaying(false);
    job = index;
    taskTitle.textContent = scenario().title;
    $('task-brief').textContent = scenario().brief;
    const limits = scenario().limits;
    $('task-limits').textContent = Array.isArray(limits) ? limits.join(' ') : limits;
    simulate();
    refreshSettings();
    renderPrediction();
    renderResults();
    renderReview();
    syncJobs();
    const current = state();
    feedback(current.accepted ? scenario().verification.feedback : current.run?.complete ? current.run.result.feedback
      : current.run ? '可继续播放这一轮。' : '');
    refreshTransport();
    paint();
    if (focus) taskTitle.focus({ preventScroll:true });
  }
  function download() {
    const lines = [course.title, course.subject + ' ' + course.code, '课堂模拟记录'];
    work.forEach((item, index) => {
      const step = scenarios[index];
      lines.push('', step.title, '原判断：' + step.prediction.options[item.guess]);
      lines.push('首轮：' + item.first.result.metrics.map(metric => metric.label + ' ' + metric.value).join('，'));
      lines.push('验收参数：' + controls.filter(control => !control.displayOnly).map(control => {
        const value = item.last.inputs[control.key];
        const option = control.options?.find(entry => entry.value === value);
        return control.label + ' ' + (option?.label ?? format(control,value));
      }).join('，'));
      lines.push('复验：' + item.last.result.metrics.map(metric => metric.label + ' ' + metric.value).join('，'));
      lines.push('验收依据：' + step.verification.options[item.reason]);
    });
    const url = URL.createObjectURL(new Blob(['\ufeff', lines.join('\r\n')], {type:'text/plain;charset=utf-8'}));
    const anchor = add(document.body,'a');
    anchor.href = url;
    anchor.download = course.subject + '-实训记录.txt';
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function mountPlane(fallback = false) {
    const canvas = $('lab-plane');
    const ctx = canvas.getContext('2d');
    $('lab-space').hidden = true;
    canvas.hidden = false;
    $('lab-view').hidden = true;
    $('lab-mode').hidden = !fallback;
    $('lab-mode').textContent = fallback ? '二维回放' : '';
    let width = 0;
    let height = 0;
    paint = () => {
      if (!ctx || !width || !height) return;
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.clearRect(0,0,width,height);
      course.draw(ctx, {...currentFrame(),width,height});
    };
    resize = () => {
      ({width,height} = canvas.getBoundingClientRect());
      const scale = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = Math.round(width*scale);
      canvas.height = Math.round(height*scale);
      paint();
    };
    if (course.pick) {
      canvas.style.cursor = 'pointer';
      canvas.addEventListener('click', event => {
        const box = canvas.getBoundingClientRect();
        const patch = course.pick({...currentFrame(),x:event.clientX-box.left,y:event.clientY-box.top,width,height});
        if (patch) changeSettings(patch);
      });
    }
  }
  function mountSpace(T) {
    const canvas = $('lab-space');
    const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true});
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.65));
    const scene = new T.Scene();
    const model = course.createScene(T,scene);
    const spec = {target:[0,0,0],distance:15,yaw:.6,pitch:.55,extent:8,minWidth:0,...model.camera};
    const target = new T.Vector3(...spec.target);
    const camera = new T.PerspectiveCamera(40,1,.1,180);
    const view = $('lab-view');
    let yaw = spec.yaw;
    let pitch = spec.pitch;
    let top = false;
    let pointer;
    $('lab-plane').hidden = true;
    canvas.hidden = false;
    canvas.tabIndex = 0;
    view.hidden = false;
    $('lab-mode').hidden = false;
    $('lab-mode').textContent = '三维工作区 · 可拖动';
    paint = () => {
      model.update(currentFrame());
      renderer.render(scene,camera);
    };
    function position() {
      const radius = spec.distance * Math.cos(pitch);
      camera.position.set(target.x + radius * Math.sin(yaw), target.y + spec.distance * Math.sin(pitch), target.z + radius * Math.cos(yaw));
      camera.lookAt(target);
      paint();
    }
    resize = () => {
      const {width,height} = canvas.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width/height;
      camera.fov = 360/Math.PI * Math.atan(Math.max(spec.extent,spec.minWidth/camera.aspect)/(2*spec.distance));
      camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);
      position();
    };
    view.addEventListener('click', () => {
      top = !top;
      yaw = top ? 0 : spec.yaw;
      pitch = top ? 1.49 : spec.pitch;
      view.textContent = top ? '斜视' : '俯视';
      position();
    });
    canvas.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      pointer = {id:event.pointerId,x:event.clientX,y:event.clientY};
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (pointer?.id !== event.pointerId) return;
      yaw -= (event.clientX - pointer.x)*.007;
      pitch = Math.max(.06,Math.min(1.49,pitch + (event.clientY-pointer.y)*.006));
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      position();
    });
    canvas.addEventListener('lostpointercapture', () => { pointer = null; });
    canvas.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft') yaw += .15;
      else if (event.key === 'ArrowRight') yaw -= .15;
      else if (event.key === 'Home') { yaw = spec.yaw; pitch = spec.pitch; }
      else return;
      event.preventDefault();
      position();
    });
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      mountPlane(true);
      resize();
    }, { once:true });
  }

  test.addEventListener('click', launch);
  $('lab-reset').addEventListener('click', () => changeSettings(scenario().defaults));
  resume.addEventListener('click', () => {
    if (state().progress >= 1) state().progress = 0;
    setPlaying(!playing);
    paint();
  });
  next.addEventListener('click', () => hold(state().progress + .5/duration));
  timeline.addEventListener('input', () => hold(Number(timeline.value)/100));
  const full = $('lab-fullscreen');
  let pending = false;
  function syncFullscreen() {
    const active = document.fullscreenElement === lab || lab.classList.contains('career-fullscreen');
    document.body.classList.toggle('career-show',active);
    document.querySelector('.site-header').inert = active;
    full.textContent = active ? '退出全屏' : '全屏演示';
    full.setAttribute('aria-pressed',String(active));
  }
  full.addEventListener('click', async () => {
    if (pending) return;
    pending = true;
    try {
      if (document.fullscreenElement === lab) await document.exitFullscreen();
      else if (lab.classList.contains('career-fullscreen')) lab.classList.remove('career-fullscreen');
      else {
        try { await lab.requestFullscreen(); }
        catch { lab.classList.add('career-fullscreen'); }
      }
      syncFullscreen();
    } finally { pending = false; }
  });
  document.addEventListener('fullscreenchange',syncFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !lab.classList.contains('career-fullscreen')) return;
    lab.classList.remove('career-fullscreen');
    syncFullscreen();
  });

  mountSettings();
  openJob(0);
  if (course.createScene && window.WeduGardenThree) {
    try { mountSpace(window.WeduGardenThree); }
    catch { mountPlane(true); }
  } else mountPlane(Boolean(course.createScene));
  new ResizeObserver(() => resize()).observe($('lab-viewport'));
})();

(() => {
  'use strict';

  const lesson = window.WeduReadingLesson;
  const $ = (id) => document.getElementById(id);
  const root = $('reading');
  const study = $('study');
  const scene = $('scene');
  const review = $('review');
  const workspace = $('workspace');
  const steps = ['先判断', '读证据', '写与修订', '独立迁移', '学习回顾'];

  function el(tag, text = '', className = '') {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function button(text, action, style) {
    const control = el('button', text, style);
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  }

  if (!lesson) {
    const heading = el('h2', '未能加载课件内容');
    heading.id = 'task-title';
    const openCatalog = el('a', '返回案例库', 'catalog-return');
    openCatalog.href = 'index.html#catalog';
    $('steps').hidden = true;
    $('fullscreen').hidden = true;
    $('reset').hidden = true;
    scene.closest('.scene-panel').hidden = true;
    workspace.classList.add('lesson-failed');
    study.append(heading, el('p', '请从案例库重新打开需要的课件。', 'task-prompt'), openCatalog);
    return;
  }

  function newSession() {
    return {
      stage: 0, unlocked: 0, prediction: '', reason: '', evidenceId: lesson.evidence.items[0].id,
      selected: new Set(), observations: new Map(), writingEvidence: [], finalEvidence: [], draft: '', written: false,
      revisionInput: '', revision: '', transferAnswer: '', transferEvidence: '', transferAttempts: 0, passedAttempt: 0,
      auditioned: new Set(), passedTransfer: null
    };
  }
  let state = newSession();
  let fullscreenPending = false;
  let drawQueued = false;
  let activateObservation;
  let clipRequest = 0;
  const context = scene.getContext('2d');
  const drawTransfer = lesson.transfer.draw;
  workspace.dataset.transferScene = String(typeof drawTransfer === 'function');
  const sourceNote = lesson.sources.at(-1)?.label || '原文';
  const choices = lesson.prediction.options;
  const items = lesson.evidence.items;
  const startTime = performance.now();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  $('lesson-name').textContent = `《${lesson.lesson}》`;
  $('lesson-question').textContent = lesson.title;
  if (lesson.language) $('lesson-question').lang = lesson.language;
  const jumpToTask = button('到任务区', () => {
    const taskTitle = $('task-title');
    if (!taskTitle) return;
    taskTitle.tabIndex = -1;
    study.scrollIntoView({ block: 'start' });
    taskTitle.focus({ preventScroll: true });
  }, 'scene-task-link');
  $('scene-current').after(jumpToTask);
  for (const { label, url } of lesson.sources) {
    const link = el('a', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener';
    $('sources').append(link);
  }

  const stepButtons = steps.map((name, index) => {
    const control = button('', () => go(index));
    const number = el('span', String(index + 1).padStart(2, '0'), 'step-number');
    number.setAttribute('aria-hidden', 'true');
    control.append(number, document.createTextNode(name));
    $('steps').append(control);
    return control;
  });

  function go(stage, unlock = false) {
    lesson.stopPlayback?.();
    if (unlock) state.unlocked = Math.max(stage, state.unlocked);
    state.stage = stage;
    render();
    root.scrollTop = 0;
    window.scrollTo(0, 0);
    stepButtons[stage].focus({ preventScroll: true });
  }

  function queueDraw() {
    if (drawQueued || !context) return;
    drawQueued = true;
    requestAnimationFrame(draw);
  }

  function draw(now) {
    drawQueued = false;
    const { clientWidth: width, clientHeight: height } = scene;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (scene.width !== pixelWidth || scene.height !== pixelHeight) {
      scene.width = pixelWidth;
      scene.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.save();
    const painter = state.stage === 3 && drawTransfer ? drawTransfer : lesson.draw;
    painter(context, {
      width, height, stage: state.stage, evidenceId: state.stage === 0 ? null : state.evidenceId,
      activityId: state.observations.get(state.evidenceId)?.active,
      observedActivities: Object.fromEntries([...state.observations].map(([id, observation]) => [id, observation.active])),
      elapsed: reducedMotion.matches ? 0 : (now - startTime) / 1000
    });
    context.restore();
    const animated = typeof lesson.animated === 'function' ? lesson.animated() : lesson.animated;
    if (animated && !reducedMotion.matches && !document.hidden) queueDraw();
  }

  if (typeof ResizeObserver === 'function') new ResizeObserver(queueDraw).observe(scene);
  else window.addEventListener('resize', queueDraw);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lesson.stopPlayback?.();
    else queueDraw();
  });
  window.addEventListener('pagehide', () => lesson.stopPlayback?.());
  reducedMotion.addEventListener('change', queueDraw);
  lesson.interact?.(scene, {
    selectObservation: id => activateObservation?.(id) || false,
    getState: () => ({
      stage: state.stage,
      evidenceId: state.evidenceId,
      activityId: state.observations.get(state.evidenceId)?.active
    })
  });

  function sceneEvidence() {
    const note = $('scene-note');
    const current = $('scene-current');
    note.replaceChildren();
    if (state.stage === 0) {
      $('scene-title').textContent = lesson.sceneTitle || '故事场景';
      current.textContent = lesson.sceneTag || '阅读示意';
      scene.setAttribute('aria-label', lesson.statement);
      note.append(el('p', lesson.statement));
      return;
    }
    if (state.stage === 3) {
      if (drawTransfer) {
        $('scene-title').textContent = '迁移观察';
        current.textContent = '';
        scene.setAttribute('aria-label', lesson.transfer.sceneCaption || lesson.transfer.passage);
      }
      const passage = el('article', '', 'transfer-material');
      const text = el('p', lesson.transfer.passage);
      const question = el('p', lesson.transfer.question, 'transfer-question');
      if (lesson.language) text.lang = question.lang = lesson.language;
      passage.append(el('h2', '新材料'), text);
      note.append(passage, question);
      return;
    }
    const item = items.find(({ id }) => id === state.evidenceId);
    $('scene-title').textContent = '证据与场景';
    current.textContent = item.title;
    scene.setAttribute('aria-label', item.sceneCaption);
    const quote = el('blockquote', item.quote);
    if (lesson.language) quote.lang = lesson.language;
    const cite = el('cite', item.sourceLabel || lesson.quoteSource || sourceNote);
    cite.lang = 'zh-CN';
    quote.append(cite);
    const observation = el('p', '', 'scene-observe');
    observation.append(el('strong', lesson.evidence.observationLabel || '从原文读到'), document.createTextNode('　' + item.observation));
    const thinking = el('p', '', 'scene-observe');
    thinking.append(el('strong', '继续想'), document.createTextNode('　' + item.thinking));
    note.append(quote, observation, thinking);
  }

  function task(title, prompt) {
    const heading = el('h2', title);
    heading.id = 'task-title';
    study.replaceChildren(heading);
    if (prompt) study.append(el('p', prompt, 'task-prompt'));
  }

  function radioGroup(name, title, options, active, handler) {
    const group = el('fieldset', '', 'choices');
    group.append(el('legend', title));
    for (const { id, text, lang } of options) {
      const label = el('label');
      const input = el('input');
      input.type = 'radio';
      input.name = name;
      input.value = id;
      input.checked = id === active;
      input.addEventListener('change', () => handler(id));
      const copy = el('span', text);
      if (lang) copy.lang = lang;
      label.append(input, copy);
      group.append(label);
    }
    return group;
  }

  function entry(id, labelText, value, placeholder, handler) {
    const label = el('label', labelText, 'field-label');
    const field = el('textarea');
    label.htmlFor = field.id = id;
    field.maxLength = 500;
    field.placeholder = placeholder || '';
    field.value = value;
    field.addEventListener('input', () => handler(field.value));
    study.append(label, field);
  }

  function feedback() {
    const region = el('div', '', 'feedback');
    region.setAttribute('role', 'status');
    study.append(region);
    return region;
  }

  function showFeedback(region, messages, level) {
    region.replaceChildren(...messages.map(text => el('p', text)));
    region.dataset.state = level;
  }

  function playClip(play, region) {
    if (!play) return;
    const request = ++clipRequest;
    const onFailure = () => {
      if (request !== clipRequest) return;
      showFeedback(region, ['当前设备未能播放声音，请检查系统音量，或参考屏幕上的材料。'], 'warn');
      queueDraw();
    };
    try {
      const playback = play();
      if (playback?.then) playback.then(played => {
        if (played === false) onFailure();
        else queueDraw();
      }, onFailure);
      else if (playback === false) onFailure();
    } catch {
      onFailure();
    }
  }

  function actions(...buttons) {
    const row = el('div', '', 'actions');
    row.append(...buttons);
    study.append(row);
  }

  function prediction() {
    const { prompt, placeholder } = lesson.prediction;
    task('先作出自己的判断', prompt);
    if (state.unlocked > 0) {
      const first = choices.find(({ id }) => id === state.prediction);
      study.append(el('p', first.text, 'draft'));
      if (state.reason) study.append(el('p', state.reason, 'task-prompt'));
      actions(button('继续读证据', () => go(1), 'primary'));
      return;
    }
    study.append(radioGroup('prediction', '我的判断', choices, state.prediction, id => { state.prediction = id; }));
    entry('prediction-reason', '我的理由（选填）', state.reason, placeholder, value => { state.reason = value; });
    const result = feedback();
    actions(button('记下判断，读证据', () => {
      if (!state.prediction) return showFeedback(result, ['请先选一个判断。一时拿不准也可以记录下来。'], 'warn');
      state.reason = state.reason.trim();
      go(1, true);
    }, 'primary'));
  }

  function evidence() {
    task(lesson.evidence.title || '读原文，选证据', lesson.evidence.prompt);
    const list = el('div', '', 'evidence-list');
    const controls = items.map((item, index) => {
      const control = button('', () => {
        if (state.evidenceId !== item.id) lesson.stopPlayback?.();
        state.evidenceId = item.id;
        updateSelection();
        showActivity();
        sceneEvidence();
        queueDraw();
      });
      control.dataset.evidence = item.id;
      const title = el('span', item.title);
      const mark = el('span', ' ✓', 'evidence-mark');
      mark.setAttribute('aria-label', '已选入');
      control.append(el('span', `${index + 1}. `, 'evidence-mark'), title, mark);
      list.append(control);
      return { item, control, mark };
    });
    study.append(list);
    const narrowQuote = el('p', '', 'narrow-quote');
    study.append(narrowQuote);
    const activityPanel = el('div', '', 'observation-controls');
    study.append(activityPanel);
    const collect = button('', () => {
      const item = items.find(({ id }) => id === state.evidenceId);
      if (state.selected.has(state.evidenceId)) {
        state.selected.delete(state.evidenceId);
      } else {
        const seen = state.observations.get(item.id)?.seen;
        const missing = (item.activity?.required || []).filter(id => !seen?.has(id));
        if (missing.length) {
          const titles = item.activity.choices.filter(({ id }) => missing.includes(id)).map(({ text }) => text);
          return showFeedback(result, ['请先查看这些记录：' + titles.join('、') + '。'], 'warn');
        }
        state.selected.add(state.evidenceId);
      }
      result.replaceChildren();
      updateSelection();
    }, 'quiet');
    collect.id = 'collect';
    study.append(collect, el('h3', '我的证据'));
    const selection = el('div', '', 'selection');
    selection.setAttribute('aria-live', 'polite');
    study.append(selection);
    const notebook = el('details', '', 'draft observation-notes');
    const notebookTitle = el('summary', '对照已选证据');
    const notebookBody = el('div', '', 'evidence-notebook');
    notebook.append(notebookTitle, notebookBody);
    study.append(notebook);
    const result = feedback();
    actions(button('用证据写解释', () => {
      const missing = lesson.evidence.requiredGroups.filter(group => !group.ids.some(id => state.selected.has(id)));
      if (missing.length) return showFeedback(result, missing.map(group => group.hint), 'warn');
      state.writingEvidence = captureEvidence();
      go(2, true);
    }, 'primary'));

    function updateSelection() {
      for (const { item, control, mark } of controls) {
        control.setAttribute('aria-pressed', String(item.id === state.evidenceId));
        mark.hidden = !state.selected.has(item.id);
      }
      const selected = items.filter(({ id }) => state.selected.has(id));
      selection.replaceChildren(...(selected.length ? selected.map(({ title }) => el('span', title)) : [el('span', '还没有选入证据。', 'empty-selection')]));
      notebook.hidden = selected.length === 0;
      notebookTitle.textContent = `对照已选证据（${selected.length}）`;
      notebookBody.replaceChildren(...listReadouts(captureEvidence()).map(text => el('p', text)));
      const hasEvidence = state.selected.has(state.evidenceId);
      narrowQuote.textContent = items.find(({ id }) => id === state.evidenceId).quote;
      if (lesson.language) narrowQuote.lang = lesson.language;
      collect.textContent = hasEvidence ? '移出当前证据' : '选入当前证据';
      collect.setAttribute('aria-pressed', String(hasEvidence));
    }
    updateSelection();
    showActivity();

    function showActivity() {
      const item = items.find(({ id }) => id === state.evidenceId);
      activityPanel.replaceChildren();
      activityPanel.hidden = !item.activity;
      activateObservation = undefined;
      if (!item.activity) return;
      const { prompt, choices } = item.activity;
      const group = el('div', '', 'observation-options');
      const readouts = el('div', '', 'observation-readouts');
      readouts.setAttribute('aria-live', 'polite');
      const title = el('p', prompt, 'observation-title');
      title.id = 'observation-title';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-labelledby', title.id);
      const observation = state.observations.get(item.id) || { active: '', seen: new Set() };
      state.observations.set(item.id, observation);

      const controls = choices.map(({ id, text, play }) => {
        const control = button(text, () => {
          observation.active = id;
          observation.seen.add(id);
          result.replaceChildren();
          updateReadouts();
          queueDraw();
          playClip(play, result);
        });
        if (lesson.language) control.lang = lesson.language;
        control.dataset.observation = id;
        group.append(control);
        return { id, control };
      });
      activateObservation = id => {
        const match = controls.find(choice => choice.id === id);
        if (!match) return false;
        match.control.click();
        return true;
      };
      function updateReadouts() {
        for (const { id, control } of controls) control.setAttribute('aria-pressed', String(observation.active === id));
        const records = observedReadouts(item);
        readouts.replaceChildren(...records.map(text => {
          const record = el('p', text);
          if (lesson.language) record.lang = lesson.language;
          return record;
        }));
        readouts.hidden = !records.length;
      }
      updateReadouts();
      activityPanel.append(title, group, readouts);
    }
  }

  function observedReadouts(item) {
    const seen = state.observations.get(item.id)?.seen;
    return (item.activity?.choices || []).filter(({ id }) => seen?.has(id)).map(({ text, readout }) => `${text} · ${readout}`);
  }

  function listReadouts(evidence) {
    return evidence.map(({ title, quote, source, records }) => [title, quote, source, ...records].filter(Boolean).join('\n'));
  }

  function captureEvidence() {
    return items.filter(({ id }) => state.selected.has(id)).map(item => ({
      title: item.title,
      quote: item.quote,
      source: item.sourceLabel || lesson.quoteSource || sourceNote,
      records: observedReadouts(item)
    }));
  }

  function writing() {
    const { prompt, model, criteria, placeholder } = lesson.writing;
    task('写出解释，再修订', prompt);
    const evidenceRow = el('div', '', 'selection');
    evidenceRow.append(...state.writingEvidence.map(({ title }) => el('span', title)));
    study.append(evidenceRow);
    const records = listReadouts(state.writingEvidence);
    if (records.length) {
      const notes = el('details', '', 'draft observation-notes');
      notes.append(el('summary', '展开证据记录'), ...records.map(text => el('p', text)));
      study.append(notes);
    }
    if (!state.written) {
      entry('draft', '我的初稿', state.draft, placeholder, value => { state.draft = value; });
      const result = feedback();
      actions(button('提交初稿，看修订提示', () => {
        if (!state.draft.trim()) return showFeedback(result, ['先写下自己的解释，再对照修订提示。'], 'warn');
        state.draft = state.draft.trim();
        state.written = true;
        state.revisionInput = state.draft;
        writing();
        $('revision').focus();
        $('revision').setSelectionRange(state.revisionInput.length, state.revisionInput.length);
      }, 'primary'), button('回看证据', () => go(1), 'quiet'));
      return;
    }
    const draft = el('div', '', 'draft');
    draft.append(el('h3', '初稿已保留'), el('p', state.draft));
    const pointers = el('ul', '', 'criteria');
    pointers.append(...criteria.map(text => el('li', text)));
    const example = el('details', '', 'example');
    example.append(el('summary', '查看参考写法'), el('p', model));
    study.append(draft, pointers, example);
    entry('revision', '我的修订稿', state.revisionInput, placeholder, value => { state.revisionInput = value; });
    const result = feedback();
    const normalized = (value) => value.replace(/\s+/g, '');
    actions(button('保存修订，独立迁移', () => {
      if (!state.revisionInput.trim() || normalized(state.revisionInput) === normalized(state.draft)) {
        return showFeedback(result, ['请根据提示改一处。可以补一条证据，或把证据与判断的关系写清楚。'], 'warn');
      }
      state.revision = state.revisionInput.trim();
      state.finalEvidence = [...state.writingEvidence];
      go(3, true);
    }, 'primary'), button('回看证据', () => go(1), 'quiet'));
  }

  function transfer() {
    const { options, evidence: excerpts, correct, correctEvidence, auditions = [] } = lesson.transfer;
    task('读新材料，独立判断', '先选判断，再选最能支持它的一条证据。');
    if (auditions.length) {
      const group = el('div', '', 'observation-options transfer-auditions');
      const status = el('p', '', 'audition-status');
      status.setAttribute('role', 'status');
      const updateStatus = () => { status.textContent = `已查看 ${state.auditioned.size} / ${auditions.length} 段`; };
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', '试听迁移材料');
      for (const { id, text, play } of auditions) {
        group.append(button(text, () => {
          state.auditioned.add(id);
          updateStatus();
          result.replaceChildren();
          playClip(play, result);
        }));
      }
      updateStatus();
      study.append(group, status);
    }
    study.append(
      radioGroup('transfer-answer', '我的判断', options, state.transferAnswer, id => { state.transferAnswer = id; result.replaceChildren(); }),
      radioGroup('transfer-evidence', '我选的证据', excerpts, state.transferEvidence, id => { state.transferEvidence = id; result.replaceChildren(); })
    );
    const result = feedback();
    const feedbackForCurrent = () => {
      const answer = options.find(({ id }) => id === state.transferAnswer);
      const proof = excerpts.find(({ id }) => id === state.transferEvidence);
      const passed = answer.id === correct && proof.id === correctEvidence;
      showFeedback(result, [answer.feedback, proof.feedback, passed ? '判断和证据能对应起来。' : '可换一个选项，再核对。'], passed ? 'pass' : 'warn');
      return passed;
    };
    actions(button('核对反馈', () => {
      if (state.auditioned.size < auditions.length) return showFeedback(result, ['请先试听所有新片段，再选判断和证据。没有声音时可对照文字记录。'], 'warn');
      if (!state.transferAnswer || !state.transferEvidence) return showFeedback(result, ['请分别选一个判断和一条证据。'], 'warn');
      state.transferAttempts++;
      if (feedbackForCurrent()) {
        if (!state.passedAttempt) {
          state.passedAttempt = state.transferAttempts;
          state.passedTransfer = {
            answer: options.find(({ id }) => id === state.transferAnswer).text,
            proof: excerpts.find(({ id }) => id === state.transferEvidence).text
          };
        }
        result.append(button('查看学习回顾', () => go(4, true), 'primary'));
      }
    }, 'primary'));
    if (state.passedAttempt && state.transferAnswer === correct && state.transferEvidence === correctEvidence) {
      feedbackForCurrent();
      result.append(button('查看学习回顾', () => go(4, true), 'primary'));
    }
  }

  function summary() {
    const heading = el('h2', '回看自己的推理');
    heading.id = 'review-title';
    const initial = choices.find(({ id }) => id === state.prediction)?.text;
    const grid = el('div', '', 'review-grid');
    const records = listReadouts(state.finalEvidence);
    const evidenceText = records.join('\n\n');
    const sections = [['第一次判断', initial + (state.reason ? '\n' + state.reason : '')], ['选入的证据', evidenceText], ['解释初稿', state.draft], ['修订后的解释', state.revision]];
    for (const [title, text] of sections) {
      const article = el('article');
      article.append(el('h3', title), el('p', text));
      grid.append(article);
    }
    const closing = el('div', '', 'takeaway');
    closing.append(el('p', lesson.evidence.solution), el('p', `独立迁移在第 ${state.passedAttempt} 次核对时通过。`), el('p', lesson.transfer.closing));
    const transferRecord = [`第 ${state.passedAttempt} 次核对时通过`, state.passedTransfer.answer, state.passedTransfer.proof].join('\n');
    const transferDetails = el('details', '', 'draft observation-notes');
    transferDetails.append(el('summary', '查看迁移答案'), el('p', transferRecord));
    const controls = el('div', '', 'actions');
    controls.append(button('下载学习记录', () => {
      const lines = [lesson.title, `《${lesson.lesson}》`, ...[...sections, ['独立迁移', transferRecord]].map(([title, text]) => `${title}\r\n${text.replace(/\r?\n/g, '\r\n')}`)];
      const url = URL.createObjectURL(new Blob(['\ufeff', lines.join('\r\n\r\n')], { type: 'text/plain;charset=utf-8' }));
      const link = el('a');
      link.href = url;
      link.download = `${lesson.lesson.replace(/[<>:"/\\|?*]/g, '')}-学习记录.txt`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'primary'), button('回看原文证据', () => go(1), 'quiet'), button('再看修订稿', () => go(2), 'quiet'));
    review.replaceChildren(heading, el('p', '对照读一读。你补上的哪句理由让判断更站得住？'), grid, closing, transferDetails, controls);
  }

  function render() {
    activateObservation = undefined;
    scene.classList.toggle('scene-interactive', state.stage === 1 && Boolean(lesson.interact));
    stepButtons.forEach((control, index) => {
      control.disabled = index > state.unlocked;
      control.setAttribute('aria-current', index === state.stage ? 'step' : 'false');
    });
    workspace.dataset.stage = state.stage;
    workspace.hidden = state.stage === 4;
    review.hidden = state.stage !== 4;
    if (state.stage === 4) {
      summary();
      return;
    }
    sceneEvidence();
    [prediction, evidence, writing, transfer][state.stage]();
    queueDraw();
  }

  $('reset').addEventListener('click', () => {
    const started = state.unlocked > 0 || state.reason || state.prediction;
    if (started && !window.confirm('清空当前课件里的判断、证据和写作记录，重新开始？')) return;
    state = newSession();
    go(0);
  });

  const fullscreen = $('fullscreen');
  function updateFullscreen() {
    const active = document.fullscreenElement === root || root.classList.contains('reading-fullscreen');
    document.body.classList.toggle('is-reading-fullscreen', active);
    document.querySelector('.site-header').inert = active;
    fullscreen.setAttribute('aria-pressed', String(active));
    fullscreen.lastElementChild.textContent = active ? '退出全屏' : '全屏演示';
    queueDraw();
  }

  fullscreen.addEventListener('click', async () => {
    if (fullscreenPending) return;
    fullscreenPending = true;
    try {
      if (root.classList.contains('reading-fullscreen')) root.classList.remove('reading-fullscreen');
      else if (document.fullscreenElement === root) await document.exitFullscreen();
      else {
        try { await root.requestFullscreen(); }
        catch {
          root.classList.add('reading-fullscreen');
          root.scrollTop = 0;
        }
      }
      updateFullscreen();
    } finally { fullscreenPending = false; }
  });
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !root.classList.contains('reading-fullscreen')) return;
    root.classList.remove('reading-fullscreen');
    updateFullscreen();
    fullscreen.focus();
  });
  render();
})();

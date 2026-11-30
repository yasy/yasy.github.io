(() => {
  'use strict';
  const organs = {
    heart: { name: '心脏', type: 'heart', note: '在胸腔纵隔内，位于双肺之间，心尖朝向人体左下方。' },
    'right-lung': { name: '右肺', type: 'lung', note: '在人体右侧胸腔。从正面观察时，它在画面左侧。' },
    'left-lung': { name: '左肺', type: 'lung', note: '在人体左侧胸腔。左肺前缘可见心切迹，为心脏留出空间。' },
    liver: { name: '肝脏', type: 'liver', note: '主要位于人体右上腹，紧邻膈下。肝左叶可以跨过中线。' },
    spleen: { name: '脾脏', type: 'spleen', note: '位于人体左上腹，偏外侧，靠膈下。旋转模型可观察它和左肾的位置关系。' },
    'right-kidney': { name: '右肾', type: 'kidney', note: '在腹膜后，靠近人体右侧腹后壁。右肾通常比左肾稍低。' },
    'left-kidney': { name: '左肾', type: 'kidney', note: '在腹膜后，靠近人体左侧腹后壁。从侧面或背面可对照它与脾脏的位置。' }
  };
  const allKeys = Object.keys(organs);
  const layers = {
    all: allKeys,
    chest: ['heart', 'right-lung', 'left-lung'],
    upper: ['liver', 'spleen'],
    kidneys: ['right-kidney', 'left-kidney']
  };
  const relations = [
    {
      name: '心脏与双肺', keys: layers.chest, selected: 'heart', view: 'anterior',
      question: '心脏在双肺的什么位置？',
      hint: '先从正面观察，再切人体左侧。注意心尖朝哪里。',
      answer: '心脏在纵隔内、双肺之间，主体偏人体左侧，心尖朝左下方。'
    },
    {
      name: '肝与脾', keys: layers.upper, selected: 'liver', view: 'anterior',
      question: '肝和脾主要分布在哪侧？',
      hint: '在正面视图先核对人体左右方向，再观察两件器官与中线的关系。',
      answer: '肝主要在人体右上腹，肝左叶可越过中线。脾脏在人体左上腹、偏外侧。'
    },
    {
      name: '双肾与腹前后', keys: ['liver', 'spleen', ...layers.kidneys], selected: 'right-kidney', view: 'posterior',
      question: '从背面看，双肾和肝脾的前后关系怎样？',
      hint: '在背面和人体右侧之间往返，判断哪些器官较靠近腹后壁。',
      answer: '双肾在腹膜后、靠近腹后壁，右肾通常略低。腹膜边界可结合教材核对。'
    }
  ];
  const questions = [
    { prompt: '在正面视图找出位于纵隔、在双肺之间的器官。', keys: ['right-lung', 'heart', 'spleen'], correct: 'heart', view: 'anterior', why: '心脏在胸腔中央偏左，两侧是肺。' },
    { prompt: '按人体自身的左右判断。主要在人体右上腹的器官是哪一件？', keys: ['spleen', 'right-kidney', 'liver'], correct: 'liver', view: 'anterior', why: '肝主要位于人体右上腹。正面对看时，人体的右侧在画面左侧。' },
    { prompt: '现在从人体背后看。请定位人体右肾。', keys: ['left-kidney', 'right-kidney'], correct: 'right-kidney', view: 'posterior', why: '背面观察时，人体右侧在画面右侧。右肾通常也比左肾稍低。' }
  ];
  const chapterNames = { atlas: '胸腹器官全景', relations: '同场观察', quiz: '看模型辨方位' };
  const viewNames = { anterior: '正面', posterior: '背面', left: '人体左侧', right: '人体右侧', free: '自由视角' };
  const $ = (id) => document.getElementById(id);
  const canvas = $('anatomy-canvas');
  const label = $('model-label');
  const workbench = $('anatomy-workbench');
  const chapterButtons = [...document.querySelectorAll('[data-chapter]')];
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  const layerButtons = [...document.querySelectorAll('[data-layer]')];
  const organButtons = new Map();
  const relationButtons = [];
  const revealed = new Set();
  const atlas = { layer: 'all', picked: null, isolated: false, faded: false };
  const quiz = { index: 0, picked: null, solved: false, feedback: '' };
  const hasSpine = Boolean(window.anatomyMeshes?.context);
  let showSpine = hasSpine;
  let relation = 0;
  let relationOrgan = relations[0].selected;
  let chapter = 'atlas';
  let activeView = 'anterior';
  let visual;
  let webglReady = false;
  let projection = [];

  function selectedKey() {
    if (chapter === 'atlas') return atlas.picked;
    if (chapter === 'relations') return relationOrgan;
    return quiz.picked;
  }

  function renderLabel() {
    const key = selectedKey();
    const pin = projection.find(item => item.key === key && item.visible);
    label.hidden = !webglReady || !pin || (chapter === 'quiz' && !quiz.solved);
    if (label.hidden) return;
    label.textContent = organs[key].name;
    $('scene').style.setProperty('--key-color', `var(--${organs[key].type})`);
    label.style.setProperty('--x', `${Math.max(50, Math.min(canvas.clientWidth - 50, pin.x))}px`);
    label.style.setProperty('--y', `${Math.max(43, pin.y)}px`);
  }

  function renderScene() {
    if (webglReady) {
      const keys = chapter === 'atlas' ? layers[atlas.layer] : chapter === 'relations' ? relations[relation].keys : allKeys;
      const withSpine = showSpine && !(chapter === 'atlas' && atlas.isolated);
      visual.setVisible(withSpine ? [...keys, 'context'] : keys);
      visual.select(selectedKey(), {
        isolate: chapter === 'atlas' && atlas.isolated,
        dim: chapter === 'atlas' && atlas.faded && !atlas.isolated
      });
    }
    $('spine-guide').hidden = !webglReady || !hasSpine;
    $('spine-guide').disabled = chapter === 'atlas' && atlas.isolated;
    $('spine-guide').setAttribute('aria-pressed', String(showSpine && !$('spine-guide').disabled));
    const heading = chapter === 'atlas' && atlas.isolated && atlas.picked ? organs[atlas.picked].name + ' · 单独查看' : chapterNames[chapter];
    $('scene-heading').textContent = heading;
    renderLabel();
  }

  function updateViewControls() {
    $('view-status').textContent = viewNames[activeView] + (webglReady ? '' : ' · 图示');
    $('axis-note').textContent = {
      anterior: '正面：人体右侧在画面左侧',
      posterior: '背面：人体右侧在画面右侧',
      left: '从人体左侧看',
      right: '从人体右侧看',
      free: '自由视角 · 以人体自身方位为准'
    }[activeView];
    for (const button of viewButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.view === activeView));
      button.disabled = !webglReady && ['left', 'right'].includes(button.dataset.view);
    }
  }

  function chooseView(view) {
    activeView = webglReady ? view : view === 'posterior' ? view : 'anterior';
    if (webglReady) visual.setView(activeView);
    else {
      const still = $('static-view');
      still.src = activeView === 'posterior' ? 'anatomy-assets/back.webp' : 'anatomy-assets/front.webp';
      still.alt = '胸腹器官的' + viewNames[activeView] + '视图';
    }
    updateViewControls();
  }

  function updateRendererMode() {
    canvas.hidden = !webglReady;
    $('static-view').hidden = webglReady;
    $('zoom-in').disabled = $('zoom-out').disabled = !webglReady;
    $('canvas-tip').textContent = webglReady ? '拖动旋转，双指缩放，也可聚焦画面后用方向键。器官为教学配色。' : '点正面或背面查看图示。器官为教学配色。';
    chooseView(activeView === 'free' ? 'anterior' : activeView);
  }

  function renderAtlas() {
    const keys = layers[atlas.layer];
    for (const button of layerButtons) button.setAttribute('aria-pressed', String(button.dataset.layer === atlas.layer));
    for (const [key, button] of organButtons) {
      button.hidden = !keys.includes(key);
      button.setAttribute('aria-pressed', String(atlas.picked === key));
    }
    const organ = organs[atlas.picked];
    $('organ-detail').hidden = !organ;
    if (!organ) return;
    $('organ-name').textContent = organ.name;
    $('organ-description').textContent = organ.note;
    $('organ-detail').style.setProperty('--detail-color', `var(--${organ.type})`);
    $('isolate').disabled = !webglReady;
    $('isolate').setAttribute('aria-pressed', String(atlas.isolated));
    $('isolate').textContent = atlas.isolated ? '恢复同组器官' : '仅看此器官';
    $('fade-neighbors').disabled = !webglReady || atlas.isolated;
    $('fade-neighbors').setAttribute('aria-pressed', String(atlas.faded));
    $('fade-neighbors').textContent = atlas.faded ? '恢复周围明暗' : '淡化周围';
  }

  function renderRelations() {
    const item = relations[relation];
    relationButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === relation)));
    $('relation-question').textContent = item.question;
    $('relation-hint').textContent = webglReady ? item.hint : '请切换正面和背面图，核对画面对应的人体方位，再验证你的判断。';
    $('relation-answer').textContent = item.answer;
    $('relation-answer').hidden = !revealed.has(relation);
    $('reveal-relation').hidden = revealed.has(relation);
  }

  function renderQuiz() {
    const item = questions[quiz.index];
    $('quiz-progress').textContent = `第 ${quiz.index + 1} / ${questions.length} 题`;
    $('quiz-prompt').textContent = item.prompt;
    $('quiz-choices').replaceChildren();
    for (const key of item.keys) {
      const option = document.createElement('label');
      option.className = 'option';
      const input = document.createElement('input');
      input.type = 'radio';
      input.value = key;
      input.name = 'organ';
      input.checked = quiz.picked === key;
      input.disabled = quiz.solved;
      input.addEventListener('change', () => pickOrgan(key));
      option.append(input, document.createTextNode(organs[key].name));
      $('quiz-choices').append(option);
    }
    $('quiz-check').disabled = !quiz.picked || quiz.solved;
    const final = quiz.solved && quiz.index === questions.length - 1;
    $('quiz-next').hidden = !quiz.solved || final;
    $('quiz-restart').hidden = !final;
    $('quiz-feedback').hidden = !quiz.feedback;
    $('quiz-feedback').textContent = final ? quiz.feedback + ' 三题均已核对。' : quiz.feedback;
    $('quiz-feedback').classList.toggle('correct', quiz.solved);
  }

  function pickOrgan(key) {
    if (chapter === 'atlas' && layers[atlas.layer].includes(key)) {
      if (atlas.picked !== key) atlas.isolated = false;
      atlas.picked = key;
      renderAtlas();
    } else if (chapter === 'relations' && relations[relation].keys.includes(key)) {
      relationOrgan = key;
    } else if (chapter === 'quiz' && !quiz.solved && questions[quiz.index].keys.includes(key)) {
      quiz.picked = key;
      quiz.feedback = '';
      for (const option of $('quiz-choices').querySelectorAll('input')) option.checked = option.value === key;
      $('quiz-check').disabled = false;
      $('quiz-feedback').hidden = true;
    }
    renderScene();
  }

  function switchChapter(target) {
    chapter = Object.hasOwn(chapterNames, target) ? target : 'atlas';
    for (const button of chapterButtons) {
      const current = button.dataset.chapter === chapter;
      $('panel-' + button.dataset.chapter).hidden = !current;
      if (current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    if (chapter === 'atlas') {
      chooseView('anterior');
      renderAtlas();
    } else if (chapter === 'relations') {
      chooseView(relations[relation].view);
      renderRelations();
    } else {
      chooseView(questions[quiz.index].view);
      renderQuiz();
    }
    renderScene();
  }

  for (const key of allKeys) {
    const organ = organs[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'organ ' + organ.type;
    button.dataset.organ = key;
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.setAttribute('aria-hidden', 'true');
    button.append(dot, document.createTextNode(organ.name));
    button.addEventListener('click', () => pickOrgan(key));
    organButtons.set(key, button);
    $('organs').append(button);
  }
  relations.forEach((item, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'relation';
    button.dataset.relation = index;
    button.textContent = item.name;
    button.addEventListener('click', () => {
      relation = index;
      relationOrgan = item.selected;
      chooseView(item.view);
      renderRelations();
      renderScene();
    });
    relationButtons.push(button);
    $('relations').append(button);
  });

  chapterButtons.forEach(button => button.addEventListener('click', () => { location.hash = button.dataset.chapter; }));
  window.addEventListener('hashchange', () => switchChapter(location.hash.slice(1)));
  viewButtons.forEach(button => button.addEventListener('click', () => chooseView(button.dataset.view)));
  layerButtons.forEach(button => button.addEventListener('click', () => {
    atlas.layer = button.dataset.layer;
    atlas.picked = null;
    atlas.isolated = atlas.faded = false;
    renderAtlas();
    renderScene();
  }));
  $('clear-selection').addEventListener('click', () => {
    atlas.picked = null;
    atlas.isolated = atlas.faded = false;
    renderAtlas();
    renderScene();
  });
  $('fade-neighbors').addEventListener('click', () => {
    if (!webglReady || !atlas.picked || atlas.isolated) return;
    atlas.faded = !atlas.faded;
    renderAtlas();
    renderScene();
  });
  $('isolate').addEventListener('click', () => {
    if (!webglReady || !atlas.picked) return;
    atlas.isolated = !atlas.isolated;
    renderAtlas();
    renderScene();
  });
  $('reveal-relation').addEventListener('click', () => {
    revealed.add(relation);
    renderRelations();
  });
  $('quiz-form').addEventListener('submit', event => {
    event.preventDefault();
    const item = questions[quiz.index];
    if (!quiz.picked || quiz.solved) return;
    quiz.solved = quiz.picked === item.correct;
    quiz.feedback = quiz.solved ? item.why : '再核对这个视角的人体方位或器官位置，然后重试。';
    renderQuiz();
    renderScene();
    if (quiz.solved) (quiz.index < questions.length - 1 ? $('quiz-next') : $('quiz-restart')).focus({ preventScroll: true });
  });
  function showQuestion(index) {
    Object.assign(quiz, { index, picked: null, solved: false, feedback: '' });
    chooseView(questions[index].view);
    renderQuiz();
    renderScene();
    $('quiz-choices').querySelector('input').focus({ preventScroll: true });
  }
  $('quiz-next').addEventListener('click', () => { if (quiz.solved && quiz.index + 1 < questions.length) showQuestion(quiz.index + 1); });
  $('quiz-restart').addEventListener('click', () => showQuestion(0));
  $('spine-guide').addEventListener('click', () => {
    showSpine = !showSpine;
    renderScene();
  });
  $('zoom-in').addEventListener('click', () => visual?.zoom(1.15));
  $('zoom-out').addEventListener('click', () => visual?.zoom(1 / 1.15));
  $('reset-view').addEventListener('click', () => {
    if (webglReady) visual.resetView();
    chooseView('anterior');
  });
  let grab;
  canvas.addEventListener('pointerdown', event => { grab = { x: event.clientX, y: event.clientY }; });
  canvas.addEventListener('pointermove', event => {
    if (!grab || !canvas.hasPointerCapture(event.pointerId)) return;
    if (Math.hypot(event.clientX - grab.x, event.clientY - grab.y) > 5) {
      activeView = 'free';
      updateViewControls();
    }
  });
  canvas.addEventListener('lostpointercapture', () => { grab = null; });
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Home') activeView = 'anterior';
    else if (event.key.startsWith('Arrow')) activeView = 'free';
    else return;
    updateViewControls();
  });

  let fallback = false;
  let switching = false;
  const full = $('fullscreen');
  function syncFullscreen() {
    const on = fallback || document.fullscreenElement === workbench;
    workbench.classList.toggle('fullscreen-mode', on);
    workbench.classList.toggle('fullscreen-fallback', fallback);
    document.body.classList.toggle('fullscreen-open', fallback);
    for (const section of document.querySelectorAll('.site-header,.page-foot')) section.inert = on;
    full.textContent = on ? '退出全屏' : '全屏演示';
  }
  full.addEventListener('click', async () => {
    if (switching) return;
    if (fallback) {
      fallback = false;
      syncFullscreen();
      return;
    }
    switching = true;
    try {
      if (workbench === document.fullscreenElement) await document.exitFullscreen();
      else await workbench.requestFullscreen();
    } catch {
      fallback = !document.fullscreenElement;
      syncFullscreen();
    } finally {
      switching = false;
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !fallback) return;
    fallback = false;
    syncFullscreen();
    full.focus({ preventScroll: true });
  });
  try {
    visual = window.createAnatomyRenderer?.(canvas, {
      onPick: pickOrgan,
      onProject: (items) => { projection = items; renderLabel(); }
    });
    webglReady = Boolean(visual);
  } catch { webglReady = false; }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    webglReady = false;
    updateRendererMode();
    switchChapter(chapter);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    webglReady = Boolean(visual);
    updateRendererMode();
    switchChapter(chapter);
  });
  updateRendererMode();
  switchChapter(location.hash.slice(1));
})();

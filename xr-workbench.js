(() => {
  'use strict';

  const T = window.WeduGardenThree;
  const lesson = window.WeduXRLesson;
  const $ = id => document.getElementById(id);
  const shell = $('xr-lab');
  const canvas = $('lab-canvas');
  const viewport = $('viewport');
  const fullscreen = $('lab-fullscreen');
  const report = $('lab-report');
  const markers = $('scene-markers');
  const status = $('xr-status');
  const viewButtons = new Map();
  const modelTargets = [];
  let boardTargets = [];
  let renderer, xr, course, view;
  let center, distance, baseDistance, yaw, pitch;
  let previousTime = 0;
  let lastUpdate = 0;
  let panelKey = '';
  let actionsKey = '';
  let boardKey = '';
  let fullscreenBusy = false;
  let staticLoop = false;
  let xrAvailable = { vr: false, ar: false };

  function node(tag, text) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    return element;
  }
  function control(label, fn) {
    const button = node('button', label);
    button.type = 'button';
    button.addEventListener('click', fn);
    return button;
  }
  function text(el, value = '') {
    value = String(value);
    if (el.textContent !== value) el.textContent = value;
  }
  function showError(message) {
    text($('task-heading'), message);
    const link = node('a', '返回案例库');
    link.href = 'index.html#catalog';
    $('task-prompt').replaceChildren(link);
    fullscreen.hidden = true;
    $('lab-reset').hidden = true;
    report.hidden = true;
    $('viewport').hidden = true;
    text(status, '请从首页重新打开这套实训。');
  }
  if (!T || !lesson) {
    showError('无法载入实训内容');
    return;
  }

  const scene = new T.Scene();
  const world = new T.Group();
  const cameraRig = new T.Group();
  const camera = new T.PerspectiveCamera(40, 1, .045, 130);
  const board = new T.Group();
  const boardPlane = new T.PlaneGeometry(1, 1);
  board.visible = false;
  cameraRig.add(camera);
  scene.add(world, cameraRig, board);
  scene.add(new T.HemisphereLight(0xe5f4ff, 0x516374, 2.05));
  const sun = new T.DirectionalLight(0xffe4c4, 2.65);
  sun.position.set(6, 12, 5);
  const fill = new T.DirectionalLight(0x92bfff, 1.1);
  fill.position.set(-4, 5, -6);
  scene.add(sun, fill);

  const progressSteps = lesson.phases.map(label => node('li', label));
  $('lab-progress').append(...progressSteps);
  $('course-context').textContent = lesson.subject;
  $('scene-hint').textContent = '点场景标记操作 · 拖动旋转 · 滚轮或双指缩放';
  if (lesson.description) viewport.setAttribute('aria-description', lesson.description);

  function registerTarget(id, object, { radius = .38, label, enabled = () => true } = {}) {
    const marker = label ? control(label, () => act(id)) : null;
    if (marker) {
      marker.className = 'choice-mark';
      marker.hidden = true;
      markers.append(marker);
    }
    modelTargets.push({ id, object, radius, label, enabled, marker });
  }

  function desktopMode() { return !xr || xr.mode === 'desktop'; }
  function vrView() {
    const position = view.vrOrigin || [view.eye[0], 0, view.eye[2]];
    return { position, yaw: view.vrYaw ?? Math.atan2(position[0] - view.target[0], position[2] - view.target[2]) };
  }

  function goView(id) {
    const selected = lesson.views.find(preset => preset.id === id);
    if (!selected) return;
    view = selected;
    center = new T.Vector3(...view.target);
    const offset = new T.Vector3(...view.eye).sub(center);
    baseDistance = distance = offset.length();
    yaw = Math.atan2(offset.x, offset.z);
    pitch = Math.atan2(offset.y, Math.hypot(offset.x, offset.z));
    for (const [name, button] of viewButtons) button.setAttribute('aria-pressed', String(name === id));
    if (xr?.mode === 'vr') {
      xr.setVRView(vrView());
      placeVRBoard();
    }
    if (desktopMode()) moveDesktop();
  }

  function moveDesktop() {
    if (!center || !desktopMode()) return;
    const horizontal = Math.cos(pitch);
    camera.position.set(
      center.x + Math.sin(yaw) * horizontal * distance,
      Math.max(.12, center.y + Math.sin(pitch) * distance),
      center.z + Math.cos(yaw) * horizontal * distance
    );
    camera.lookAt(center);
  }

  function zoom(scale) {
    distance = Math.max(baseDistance * .52, Math.min(baseDistance * 2.4, distance * scale));
    moveDesktop();
  }

  function orbit(dx, dy) {
    yaw -= dx * .009;
    pitch = Math.min(1.41, Math.max(-.52, pitch + dy * .008));
    moveDesktop();
  }

  function clearBoard() {
    for (const object of [...board.children]) {
      object.material.map?.dispose();
      object.material.dispose();
      object.removeFromParent();
    }
    boardTargets = [];
  }

  function tile(copy, width, height, x, y, { primary = false, secondary = '', caption = '' } = {}) {
    const bitmap = document.createElement('canvas');
    bitmap.width = Math.round(width * 380);
    bitmap.height = Math.round(height * 380);
    const context = bitmap.getContext('2d');
    const w = bitmap.width;
    const h = bitmap.height;
    context.fillStyle = primary ? '#9ee5d7' : '#12283a';
    context.fillRect(0, 0, w, h);
    context.strokeStyle = primary ? '#d0fbf5' : '#91bad3';
    context.lineWidth = 6;
    context.strokeRect(3, 3, w - 6, h - 6);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = primary ? '#102c28' : '#effaff';
    context.font = '700 46px "Microsoft YaHei", sans-serif';
    context.fillText(copy, w / 2, h * (secondary ? .32 : .5), w * .9);
    if (secondary) {
      context.font = '30px "Microsoft YaHei", sans-serif';
      context.fillText(secondary, w / 2, h * .63, w * .92);
    }
    if (caption) {
      context.font = '25px "Microsoft YaHei", sans-serif';
      context.fillText(caption, w / 2, h * .83, w * .92);
    }
    const texture = new T.CanvasTexture(bitmap);
    texture.colorSpace = T.SRGBColorSpace;
    const material = new T.MeshStandardMaterial({ map: texture, roughness: 1, emissiveMap: texture, emissive: 0xffffff, emissiveIntensity: .55 });
    const mesh = new T.Mesh(boardPlane, material);
    mesh.position.set(x, y, .01);
    mesh.scale.set(width, height, 1);
    board.add(mesh);
    return mesh;
  }

  function refreshBoard(data) {
    if (!board.visible) return;
    const available = data.actions.filter(item => !item.disabled);
    const entries = [...available, { id: '$exit', label: '退出 XR' }];
    const boardSummary = data.metrics.slice(0, 3).map(item => item.label + ' ' + item.value).join('  ·  ');
    const key = JSON.stringify([data.heading, boardSummary, data.feedback, entries]);
    if (key === boardKey) return;
    boardKey = key;
    clearBoard();
    tile(data.heading, 2.5, .69, 0, .48, { secondary: boardSummary || lesson.label, caption: data.feedback || data.prompt });
    entries.forEach(({ id, label, primary }, index) => {
      const object = tile(label, 1.19, .371, index % 2 ? .65 : -.65, -.12 - Math.floor(index / 2) * .41, { primary });
      object.userData.action = id;
      boardTargets.push({ id, object, radius: .29, board: true, enabled: () => true });
    });
  }

  function placeVRBoard() {
    if (board.parent !== scene) scene.add(board);
    const { position, yaw: rotation } = vrView();
    const size = .64;
    board.position.set(
      position[0] - Math.sin(rotation) * 2.42 + Math.cos(rotation) * 1.24,
      position[1] + 1.44,
      position[2] - Math.cos(rotation) * 2.42 - Math.sin(rotation) * 1.24
    );
    board.rotation.set(0, Math.atan2(position[0] - board.position.x, position[2] - board.position.z), 0);
    board.scale.setScalar(size);
  }
  function placeARBoard() {
    world.add(board);
    const options = lesson.xrPanel || { position: [0, 2.1, 2.6] };
    board.position.set(...options.position);
    board.rotation.set(0, options.rotationY || 0, 0);
    board.scale.setScalar(options.scale || .8);
  }

  function renderPanel() {
    const data = course.describe();
    refreshBoard(data);
    const key = JSON.stringify(data);
    if (key === panelKey) return;
    panelKey = key;
    text($('task-heading'), data.heading);
    text($('task-prompt'), data.prompt);
    text($('task-feedback'), data.feedback);
    progressSteps.forEach((item, index) => {
      item.setAttribute('aria-current', index === data.phase ? 'step' : 'false');
      item.dataset.done = String(index < data.phase);
    });
    const metricRows = data.metrics.map(({ label, value }) => {
      const cell = node('div');
      cell.append(node('dt', label), node('dd', String(value)));
      return cell;
    });
    $('lab-metrics').replaceChildren(...metricRows);
    const actionData = JSON.stringify(data.actions);
    if (actionsKey !== actionData) {
      actionsKey = actionData;
      const buttons = data.actions.map(({ id, label, primary, disabled }) => {
        const button = control(label, () => act(id));
        button.dataset.act = id;
        button.disabled = Boolean(disabled);
        if (primary) button.classList.add('primary');
        return button;
      });
      $('lab-actions').replaceChildren(...buttons);
    }
    $('lab-log').hidden = !data.log?.length;
    $('lab-log-list').replaceChildren(...(data.log || []).map(message => node('li', message)));
    report.hidden = data.phase !== lesson.phases.length - 1;
  }

  function act(id) {
    if (id === '$exit') {
      xr?.exit();
      return;
    }
    course.act(id);
    renderPanel();
  }

  function worldVisible(object) {
    for (let item = object; item; item = item.parent) if (!item.visible) return false;
    return true;
  }

  const targetCenter = new T.Vector3();
  const targetOffset = new T.Vector3();
  const panelNormal = new T.Vector3();
  const localHit = new T.Vector3();
  function choose(origin, direction) {
    let closest = Infinity;
    let chosen;
    for (const entry of [...boardTargets, ...modelTargets]) {
      if (!entry.enabled() || !worldVisible(entry.object)) continue;
      entry.object.getWorldPosition(targetCenter);
      targetOffset.copy(targetCenter).sub(origin);
      if (entry.board) {
        panelNormal.set(0, 0, 1).transformDirection(entry.object.matrixWorld);
        const angle = panelNormal.dot(direction);
        if (angle > -.0001) continue;
        const distanceToPanel = panelNormal.dot(targetOffset) / angle;
        if (distanceToPanel <= 0 || distanceToPanel >= closest) continue;
        entry.object.worldToLocal(localHit.copy(origin).addScaledVector(direction, distanceToPanel));
        if (Math.abs(localHit.x) > .5 || Math.abs(localHit.y) > .5) continue;
        closest = distanceToPanel;
        chosen = entry.id;
        continue;
      }
      const depth = targetOffset.dot(direction);
      if (depth <= 0 || depth >= closest) continue;
      const radius = entry.radius * Math.max(world.scale.x, world.scale.y, world.scale.z);
      if (targetOffset.lengthSq() - depth * depth > radius * radius) continue;
      closest = depth;
      chosen = entry.id;
    }
    if (chosen) act(chosen);
  }

  const markerPoint = new T.Vector3();
  function renderMarkers() {
    if (!desktopMode()) return;
    for (const { object, enabled, marker } of modelTargets) {
      if (!marker) continue;
      object.getWorldPosition(markerPoint).project(camera);
      const shown = enabled() && worldVisible(object) && markerPoint.z > -1 && markerPoint.z < 1 && Math.abs(markerPoint.x) < .9 && Math.abs(markerPoint.y) < .9;
      marker.hidden = !shown;
      if (shown) {
        marker.style.left = `${Math.round((markerPoint.x + 1) * 50)}%`;
        marker.style.top = `${Math.round((1 - markerPoint.y) * 50)}%`;
      }
    }
  }

  function resize() {
    if (!renderer || !desktopMode()) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width < 1 || height < 1) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function tickCourse(ms) {
    const time = ms / 1000;
    const delta = !previousTime ? 0 : Math.max(0, Math.min(time - previousTime, .06));
    previousTime = time;
    course.update?.(time, delta);
    if (time - lastUpdate > .12) {
      lastUpdate = time;
      renderPanel();
    }
  }

  function updateClock(ms, frame) {
    xr?.update(frame);
    tickCourse(ms);
    renderer.render(scene, camera);
    renderMarkers();
  }

  function onXRState(state) {
    markers.hidden = state.mode !== 'desktop';
    $('xr-overlay').hidden = state.mode === 'desktop' || state.status === 'starting';
    text($('xr-overlay-status'), state.message);
    status.dataset.error = String(state.status === 'error');
    text(status, state.message || supportText());
    const immersive = state.status === 'running' || state.status === 'placed';
    board.visible = immersive;
    if (immersive && state.mode === 'vr') placeVRBoard();
    if (immersive && state.mode === 'ar') placeARBoard();
    if (state.mode === 'desktop') {
      boardKey = '';
      clearBoard();
      moveDesktop();
      resize();
    }
    syncXRControls(state.status === 'starting' || state.mode !== 'desktop');
    renderPanel();
  }

  function supportText() {
    const available = [xrAvailable.vr && 'VR', xrAvailable.ar && 'AR'].filter(Boolean);
    return available.length ? `此设备可用 ${available.join('、')}。` : '本设备可使用屏幕三维。进入 VR 或 AR 需支持 WebXR 的设备和浏览器。';
  }

  function syncXRControls(lock = false) {
    $('enter-vr').disabled = lock || !xrAvailable.vr;
    $('enter-ar').disabled = lock || !xrAvailable.ar;
  }

  function useStaticScene(message) {
    if (renderer) renderer.setAnimationLoop(null);
    viewport.dataset.static = 'true';
    canvas.hidden = true;
    markers.hidden = true;
    $('scene-fallback').hidden = false;
    $('scene-hint').hidden = true;
    $('lab-views').hidden = true;
    text(status, message);
    syncXRControls(true);
    if (!staticLoop) {
      staticLoop = true;
      function updateStatic(time) {
        tickCourse(time);
        requestAnimationFrame(updateStatic);
      }
      requestAnimationFrame(updateStatic);
    }
  }

  for (const preset of lesson.views) {
    if (preset.internal) continue;
    const viewButton = control(preset.label, () => goView(preset.id));
    viewButtons.set(preset.id, viewButton);
    $('lab-views').append(viewButton);
  }
  goView(lesson.views[0].id);
  try {
    course = lesson.create({ T, world, registerTarget, goView });
  } catch (error) {
    console.warn('实训场景载入失败', error);
    showError('无法建立实训场景');
    return;
  }

  $('lab-reset').addEventListener('click', () => {
    course.reset();
    goView(lesson.views[0].id);
    renderPanel();
  });
  report.addEventListener('click', () => {
    const data = course.describe();
    if (data.phase !== lesson.phases.length - 1) return;
    const lines = [
      lesson.title, lesson.subject, data.heading,
      ...data.metrics.map(item => item.label + '　' + item.value),
      '', '操作与验收记录', ...(course.history?.() || data.log || [])
    ];
    const url = URL.createObjectURL(new Blob(['\ufeff', lines.join('\r\n')], { type: 'text/plain;charset=utf-8' }));
    const link = node('a');
    link.href = url;
    link.download = lesson.title + '-实训记录.txt';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  function setupInput() {
    const contacts = new Map();
    let down;
    canvas.addEventListener('pointerdown', event => {
      if (!desktopMode() || event.button > 0) return;
      canvas.setPointerCapture(event.pointerId);
      contacts.set(event.pointerId, [event.clientX, event.clientY]);
      if (contacts.size === 1) down = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false };
      else if (down) down.dragged = true;
    });
    canvas.addEventListener('pointermove', event => {
      if (!contacts.has(event.pointerId)) return;
      const [x, y] = contacts.get(event.pointerId);
      const next = [event.clientX, event.clientY];
      contacts.set(event.pointerId, next);
      if (contacts.size === 2) {
        const [, other] = [...contacts.entries()].find(([id]) => id !== event.pointerId);
        const before = Math.hypot(x - other[0], y - other[1]);
        const after = Math.hypot(next[0] - other[0], next[1] - other[1]);
        if (before > 5 && after > 5) zoom(before / after);
        return;
      }
      if (down && Math.hypot(next[0] - down.x, next[1] - down.y) > 5) down.dragged = true;
      orbit(next[0] - x, next[1] - y);
    });
    const finish = event => {
      contacts.delete(event.pointerId);
      if (event.type === 'pointerup' && down?.id === event.pointerId && !down.dragged) {
        const rect = canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) * 2 / rect.width - 1;
        const y = 1 - (event.clientY - rect.top) * 2 / rect.height;
        const origin = camera.getWorldPosition(new T.Vector3());
        const direction = new T.Vector3(x, y, .55).unproject(camera).sub(origin).normalize();
        choose(origin, direction);
      }
      if (!contacts.size) down = undefined;
    };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, finish);
    canvas.addEventListener('wheel', event => {
      if (!desktopMode()) return;
      event.preventDefault();
      zoom(Math.exp(Math.max(-250, Math.min(250, event.deltaY)) * .0018));
    }, { passive: false });
    canvas.addEventListener('keydown', event => {
      const directions = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] };
      if (directions[event.key]) orbit(...directions[event.key]);
      else if (event.key === '+' || event.key === '=') zoom(.85);
      else if (event.key === '-') zoom(1.18);
      else if (event.key === 'Home') goView(lesson.views[0].id);
      else return;
      event.preventDefault();
    });
  }

  function updateFullscreen() {
    const active = document.fullscreenElement === shell || shell.classList.contains('lab-fullscreen');
    document.body.classList.toggle('has-lab-fullscreen', active);
    document.querySelector('.site-header').inert = active;
    fullscreen.setAttribute('aria-pressed', String(active));
    text(fullscreen, active ? '退出全屏' : '全屏演示');
    resize();
  }
  fullscreen.addEventListener('click', async () => {
    if (fullscreenBusy) return;
    fullscreenBusy = true;
    try {
      if (shell.classList.contains('lab-fullscreen')) shell.classList.remove('lab-fullscreen');
      else if (document.fullscreenElement === shell) await document.exitFullscreen();
      else {
        try { await shell.requestFullscreen(); }
        catch {
          shell.classList.add('lab-fullscreen');
          shell.scrollTop = 0;
        }
      }
      updateFullscreen();
    } finally { fullscreenBusy = false; }
  });
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !shell.classList.contains('lab-fullscreen')) return;
    shell.classList.remove('lab-fullscreen');
    updateFullscreen();
    fullscreen.focus();
  });

  try {
    renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    resize();
    renderer.setAnimationLoop(updateClock);
    if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(viewport);
    else window.addEventListener('resize', resize);
    canvas.addEventListener('webglcontextlost', () => {
      xr?.exit();
      useStaticScene('三维连接已中断，仍可用屏幕任务完成实训。');
    }, { once: true });
    setupInput();
  } catch {
    useStaticScene('浏览器无法启用实时三维，仍可使用右侧任务。');
  }

  if (renderer && !canvas.hidden && window.createWeduXRSession) {
    xr = window.createWeduXRSession({
      T, renderer, scene, camera, cameraRig, world, overlay: $('xr-overlay'),
      arScale: lesson.arScale, arOffset: lesson.arOffset,
      getVRView: vrView, onState: onXRState, onChoose: choose
    });
    $('enter-vr').addEventListener('click', () => xr.enter('vr'));
    $('enter-ar').addEventListener('click', () => xr.enter('ar'));
    $('exit-xr').addEventListener('click', () => xr.exit());
    xr.probe().then(availability => {
      xrAvailable = availability;
      syncXRControls();
      text(status, supportText());
    });
    window.addEventListener('pagehide', () => xr.exit());
  } else if (!canvas.hidden) {
    text(status, supportText());
  }
  renderPanel();
})();

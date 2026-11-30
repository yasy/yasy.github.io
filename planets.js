(() => {
  'use strict';
  // NASA: Sun mean diameter, planetary equatorial diameters, in kilometres.
  const sunDiameterKm = 1391400;
  const planets = [
    { key: 'mercury', name: '水星', caption: '你能找到它脸上的小坑吗？', color: '#bcb4a9', diameterKm: 4879 },
    { key: 'venus', name: '金星', caption: '厚厚的云盖着最热的行星。', color: '#e2b776', diameterKm: 12104 },
    { key: 'earth', name: '地球', caption: '转一转，找找蓝色的海。', color: '#80cef4', diameterKm: 12756 },
    { key: 'mars', name: '火星', caption: '找找红色里藏着的白色小帽。', color: '#e88562', diameterKm: 6792 },
    { key: 'jupiter', name: '木星', caption: '它是最大的行星。找找一条条云带。', color: '#efc79d', diameterKm: 142984 },
    { key: 'saturn', name: '土星', caption: '转个角度，看看它的冰环。', color: '#f3d598', diameterKm: 120536 },
    { key: 'uranus', name: '天王星', caption: '它几乎是躺着转的。', color: '#9bdcd7', diameterKm: 51118 },
    { key: 'neptune', name: '海王星', caption: '飞得最远，才能到这里。', color: '#7da8f1', diameterKm: 49528 }
  ];
  const earth = planets.find(planet => planet.key === 'earth');
  const jupiter = planets.find(planet => planet.key === 'jupiter');
  const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
  const portraitDiameter = .89;
  const iconScale = .96;
  const saturnBodyScale = .47;
  const missions = [
    { title: '我们的家在哪？', clue: '找找有蓝色海洋的那颗。', answer: 'earth', voice: 'find-earth', win: '地球是我们的家。指一指蓝色的海。' },
    { title: '谁的环最显眼？', clue: '观察哪颗行星周围有醒目的宽环。', answer: 'saturn', voice: 'find-saturn', win: '土星的环很显眼，里面有许多冰粒。' },
    { title: '谁是最大的？', clue: '图标大小是示意。找找有棕白云带和大红斑的行星。', answer: 'jupiter', voice: 'find-largest', win: '木星最大，直径约有 11 个地球那么宽。' }
  ];
  const $ = (id) => document.getElementById(id);
  const experience = $('experience');
  const stage = document.querySelector('.stage');
  const voice = $('voice');
  const model = $('planet-model');
  const picture = $('planet-picture');
  const choiceArea = $('planet-choices');
  const status = $('mission-feedback');
  const progress = $('mission-progress');
  const views = window.planetTextureViews || {};
  const textures = new Map();
  const buttons = new Map();
  const atlas = window.planetImages || {};
  const map = $('system-map');
  const sun = $('system-sun');
  const compareAll = $('compare-all');
  const comparePlanets = $('compare-planets');
  const pins = [];
  const portraits = [];
  const visited = new Set();
  let ringProfile;
  let selected = null;
  let game = null;
  let sound = true;
  let visual;
  let planetsOnly = false;

  function loadImage(source) {
    if (!source) return Promise.resolve(null);
    const image = new Image();
    image.src = source;
    return image.decode().then(() => image, () => null);
  }

  async function loadTextures() {
    await Promise.all([...planets.map(async (planet) => {
      const image = await loadImage(atlas[planet.key]);
      if (!image) return;
      const art = document.createElement('canvas');
      art.width = image.naturalWidth;
      art.height = image.naturalHeight;
      const ctx = art.getContext('2d');
      ctx.drawImage(image, 0, 0);
      textures.set(planet.key, { art, pixels: ctx.getImageData(0, 0, art.width, art.height).data });
    }), loadImage(atlas.rings).then(image => {
      if (!image) return;
      const line = document.createElement('canvas');
      line.width = 36;
      line.height = 1;
      const ctx = line.getContext('2d');
      ctx.drawImage(image, 0, 0, line.width, 1);
      ringProfile = ctx.getImageData(0, 0, line.width, 1).data;
    })]);
  }

  function textureFor(planet) {
    return textures.get(planet.key) || {};
  }

  function portrait(canvas, planet, scale) {
    const ctx = canvas.getContext('2d');
    const side = canvas.width;
    const mid = side / 2;
    const radius = side * portraitDiameter / 2 * (planet.key === 'saturn' ? Math.min(saturnBodyScale, scale) : scale);
    const { art, pixels } = textureFor(planet);
    const center = views[planet.key] ?? .25;
    const base = [1, 3, 5].map(start => parseInt(planet.color.slice(start, start + 2), 16));
    ctx.clearRect(0, 0, side, side);
    function rings(start, end) {
      const shades = ['#b7a27b', '#d8c396', '#ad9878', '#f1d9ae', '#7b705d', '#c1af91', '#ded0ae'];
      const bands = ringProfile ? ringProfile.length / 4 : shades.length;
      for (let i = 0; i < bands; i++) {
        const width = radius * (1.232 + (2.331 - 1.232) * (i + .5) / bands);
        if (ringProfile) {
          const [r, g, b, alpha] = ringProfile.subarray(i * 4, i * 4 + 4);
          ctx.strokeStyle = `rgba(${r},${g},${b},${alpha / 255})`;
        } else ctx.strokeStyle = shades[i];
        ctx.lineWidth = Math.max(.7, radius * 1.1 / bands);
        ctx.beginPath();
        ctx.ellipse(mid, mid, width, width * .38, -.27, start, end);
        ctx.stroke();
      }
    }
    const disk = ctx.createImageData(side, side);
    for (let y = Math.max(0, Math.floor(mid - radius)); y < Math.min(side, mid + radius); y++) {
      const ny = (mid - y) / radius;
      if (Math.abs(ny) >= 1) continue;
      const slice = Math.sqrt(1 - ny * ny);
      const row = art ? Math.min(art.height - 1, Math.floor((.5 - Math.asin(ny) / Math.PI) * art.height)) : 0;
      for (let x = Math.floor(mid - radius * slice); x < mid + radius * slice; x++) {
        const nx = (x - mid) / radius;
        if (Math.abs(nx) >= slice) continue;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        const light = .48 + .52 * Math.max(0, -.43 * nx + .46 * ny + .81 * nz);
        const col = art ? Math.floor(((center + 1 + Math.asin(nx / slice) / (2 * Math.PI)) % 1) * art.width) : 0;
        const from = (row * (art?.width ?? 0) + col) * 4;
        const to = (y * side + x) * 4;
        for (let c = 0; c < 3; c++) disk.data[to + c] = (pixels ? pixels[from + c] : base[c]) * light;
        disk.data[to + 3] = Math.min(255, (slice - Math.abs(nx)) * radius * 380);
      }
    }
    if (planet.key !== 'saturn') {
      ctx.putImageData(disk, 0, 0);
      return;
    }
    const layer = document.createElement('canvas');
    layer.width = layer.height = side;
    layer.getContext('2d').putImageData(disk, 0, 0);
    rings(Math.PI, 2 * Math.PI);
    ctx.drawImage(layer, 0, 0);
    rings(0, Math.PI);
  }

  function mountModel() {
    const T = window.WeduGardenThree;
    if (!T) return null;
    const renderer = new T.WebGLRenderer({ canvas: model, antialias: true, alpha: true });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(36, 1, .1, 50);
    const rig = new T.Group();
    scene.add(rig);
    const fill = new T.HemisphereLight(0xe5edff, 0x726b96, 1.05);
    const sunlight = new T.DirectionalLight(0xfff0df, 2.15);
    sunlight.position.set(-3.4, 4, 4.6);
    const bounce = new T.DirectionalLight(0x6a90f1, .42);
    bounce.position.set(3, -1, -2);
    scene.add(fill, sunlight, bounce);
    const globe = new T.Mesh(new T.SphereGeometry(1, 64, 48),
      new T.MeshStandardMaterial({ roughness: .94 }));
    rig.add(globe);
    const ringGeometry = new T.BufferGeometry();
    const position = [], color = [], ringUv = [];
    const radii = [1.232, 1.38, 1.53, 1.68, 1.8, 1.86, 2.03, 2.2, 2.331];
    const bandColors = [0x867a69, 0xc4ad86, 0xe1cba3, 0xd4b992, null, 0xc7ad87, 0xad997c, 0xaba088];
    bandColors.forEach((tone, band) => {
      const shade = new T.Color(tone ?? 0x273149);
      const point = (i, r) => [r * Math.cos(i * Math.PI / 48), 0, r * Math.sin(i * Math.PI / 48)];
      const u = r => (r - radii[0]) / (radii.at(-1) - radii[0]);
      const inner = u(radii[band]), outer = u(radii[band + 1]);
      for (let i = 0; i < 96; i++) {
        const a = point(i, radii[band]), b = point(i, radii[band + 1]);
        const c = point(i + 1, radii[band]), d = point(i + 1, radii[band + 1]);
        position.push(...a, ...c, ...b, ...b, ...c, ...d, ...a, ...b, ...c, ...b, ...d, ...c);
        ringUv.push(inner,.5,inner,.5,outer,.5,outer,.5,inner,.5,outer,.5,
          inner,.5,outer,.5,inner,.5,outer,.5,outer,.5,inner,.5);
        for (let j = 0; j < 12; j++) color.push(shade.r, shade.g, shade.b);
      }
    });
    ringGeometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    ringGeometry.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    ringGeometry.setAttribute('uv', new T.Float32BufferAttribute(ringUv, 2));
    ringGeometry.computeVertexNormals();
    const ring = new T.Mesh(ringGeometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    rig.add(ring);
    loadImage(atlas.rings).then(image => {
      if (!image) return;
      const map = new T.CanvasTexture(image);
      map.colorSpace = T.SRGBColorSpace;
      ring.material.map = map;
      ring.material.vertexColors = false;
      ring.material.transparent = true;
      ring.material.depthWrite = false;
      ring.material.alphaTest = .06;
      ring.material.needsUpdate = true;
    });
    const maps = new Map();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let drag = null, last = 0, frame = 0, active = true;
    let cameraWidth = 0, cameraHeight = 0;
    function resize() {
      const { clientWidth: width, clientHeight: height } = model;
      if (!width || !height) return;
      if (width === cameraWidth && height === cameraHeight) return;
      cameraWidth = width;
      cameraHeight = height;
      camera.aspect = width / height;
      const baseDistance = ring.visible ? 7.62 : 5.65;
      camera.position.set(0, .14, baseDistance * Math.max(1, .9 / camera.aspect));
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
      renderer.setSize(width, height, false);
    }
    function draw(now) {
      if (!active) return;
      if (!model.hidden && !$('planet-view').hidden) resize();
      if (last && !drag && !reduced.matches && !document.hidden) globe.rotation.y += Math.min(36, now - last) * .00017;
      if (!$('planet-view').hidden && cameraWidth && cameraHeight) renderer.render(scene, camera);
      last = now;
      frame = requestAnimationFrame(draw);
    }
    model.addEventListener('pointerdown', (event) => {
      if (!active || event.button !== 0 || drag) return;
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      model.setPointerCapture(event.pointerId);
    });
    model.addEventListener('pointermove', (event) => {
      if (drag?.id !== event.pointerId) return;
      globe.rotation.y += (event.clientX - drag.x) * .009;
      rig.rotation.x = T.MathUtils.clamp(rig.rotation.x + (event.clientY - drag.y) * .007, -.65, .9);
      drag.x = event.clientX;
      drag.y = event.clientY;
    });
    model.addEventListener('lostpointercapture', (event) => {
      if (drag?.id === event.pointerId) drag = null;
    });
    model.addEventListener('keydown', (event) => {
      const turn = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, .19], ArrowDown: [0, -.19] }[event.key];
      if (!turn) return;
      globe.rotation.y += turn[0];
      rig.rotation.x = T.MathUtils.clamp(rig.rotation.x + turn[1], -.85, .95);
      event.preventDefault();
    });
    model.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      active = false;
      cancelAnimationFrame(frame);
      showPicture();
    });
    model.addEventListener('webglcontextrestored', () => {
      active = true;
      last = 0;
      cameraWidth = cameraHeight = 0;
      showPlanet();
      frame = requestAnimationFrame(draw);
    });
    frame = requestAnimationFrame(draw);
    return {
      update(planet) {
        if (!active) return false;
        const { art } = textureFor(planet);
        if (art && !maps.has(planet.key)) {
          const map = new T.CanvasTexture(art);
          map.colorSpace = T.SRGBColorSpace;
          map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          maps.set(planet.key, map);
        }
        globe.material.map = maps.get(planet.key) || null;
        globe.material.color.set(art ? '#ffffff' : planet.color);
        globe.material.needsUpdate = true;
        globe.rotation.set(0, (.25 - (views[planet.key] ?? .25)) * 2 * Math.PI, 0);
        ring.visible = planet.key === 'saturn';
        rig.rotation.set(ring.visible ? .39 : .09, 0, ring.visible ? -.29 : planet.key === 'uranus' ? 1.31 : -.12);
        globe.scale.setScalar(ring.visible ? .98 : planet.key === 'jupiter' ? 1.38 : 1.27);
        cameraWidth = cameraHeight = 0;
        return true;
      }
    };
  }

  function renderSystemMap() {
    const { clientWidth: width, clientHeight: height } = map;
    if (!width || !height) return;
    const stacked = width < 600;
    const gridStart = !planetsOnly && !stacked ? width * .43 : 0;
    const step = (width - gridStart) / 4;
    const sunDiameter = stacked
      ? Math.min(width * .74, height * .56 - 30)
      : Math.min(width * .39, height - 72);
    const pixelsPerKm = planetsOnly
      ? Math.min(step * .44, height * .31) / jupiter.diameterKm
      : sunDiameter / sunDiameterKm;
    const gridTop = !planetsOnly && stacked ? sunDiameter + 38 : 0;
    const gridHeight = height - gridTop;
    const rows = [gridTop + gridHeight * .25, gridTop + gridHeight * .71];
    if (!planetsOnly) {
      placeBody(sun, width * (stacked ? .50 : .22), stacked ? sunDiameter / 2 + 8 : height / 2 - 11,
        sunDiameter, sunDiameter, sunDiameter / 2 + 8);
    }
    pins.forEach(({ pin, planet }, index) => {
      const body = planet.diameterKm * pixelsPerKm;
      // Fit the image around the true-sized disk. Saturn's ring is outside that disk.
      const ringed = planet.key === 'saturn';
      const art = body / (portraitDiameter * (ringed ? saturnBodyScale : iconScale));
      placeBody(pin, gridStart + (index % 4 + .5) * step, rows[Math.floor(index / 4)],
        body, art, Math.max(13, body * (ringed ? .58 : .5) + 8));
    });
  }

  function placeBody(pin, x, y, body, art, offset) {
    for (const [name, value] of Object.entries({ x, y, 'body-diameter': body, 'art-diameter': art, 'label-offset': offset })) {
      pin.style.setProperty('--' + name, value + 'px');
    }
  }

  function setComparison(onlyPlanets) {
    planetsOnly = onlyPlanets;
    sun.hidden = onlyPlanets;
    map.dataset.comparison = onlyPlanets ? 'planets' : 'system';
    map.setAttribute('aria-label', onlyPlanets ? '八颗行星的直径对照' : '太阳与八颗行星的直径对照');
    compareAll.setAttribute('aria-pressed', String(!onlyPlanets));
    comparePlanets.setAttribute('aria-pressed', String(onlyPlanets));
    $('scale-note').textContent = onlyPlanets ? '八颗行星一起放大，直径比例相同。' : '直径按同一比例绘制，间距为示意。';
    renderSystemMap();
  }

  function currentPlanet() { return planets.find(planet => planet.key === selected) || earth; }

  function showPicture() {
    const planet = currentPlanet();
    portrait(picture, planet, planet.key === 'saturn' ? .55 : .88);
    model.hidden = true;
    picture.hidden = false;
    $('turn-tip').hidden = true;
  }

  function showPlanet() {
    const planet = currentPlanet();
    stage.style.setProperty('--accent', planet.color);
    model.setAttribute('aria-label', planet.name + '三维模型，可用方向键旋转');
    picture.setAttribute('aria-label', planet.name + '示意图');
    if (visual?.update(planet)) {
      picture.hidden = true;
      model.hidden = false;
      $('turn-tip').hidden = false;
    } else showPicture();
  }

  function read(key) {
    if (!sound) return;
    voice.pause();
    voice.src = 'planet-audio/' + key + '.mp3';
    voice.play().catch(() => {});
  }

  function showState() {
    const inGame = Boolean(game);
    const overview = !selected && !inGame;
    $('system-view').hidden = !overview;
    $('planet-view').hidden = overview;
    $('planet-deck').hidden = overview;
    stage.setAttribute('aria-labelledby', overview ? 'system-title' : 'focus-title');
    stage.classList.toggle('overview', overview);
    stage.classList.toggle('mission', inGame);
    stage.classList.toggle('picking', inGame && !game.tried && !game.done);
    if (overview) {
      const progressText = $('trip-progress');
      progressText.hidden = visited.size === 0;
      progressText.textContent = `已近看 ${visited.size}／8 颗`;
      for (const { pin, planet } of pins) {
        const seen = visited.has(planet.key);
        pin.classList.toggle('visited', seen);
        pin.setAttribute('aria-label', planet.name + '，直径约 ' + number.format(planet.diameterKm) + ' 千米' + (seen ? '，已近看' : ''));
      }
      renderSystemMap();
      return;
    }
    const planet = currentPlanet();
    $('planet-order').hidden = inGame;
    $('planet-size').hidden = inGame;
    progress.hidden = !inGame;
    $('planet-caption').hidden = Boolean(game?.passed || game?.done);
    status.hidden = !inGame || !game.message;
    status.textContent = game?.message || '';
    status.classList.toggle('success', Boolean(game?.passed || game?.done));
    $('planet-order').textContent = '离太阳第 ' + (planets.indexOf(planet) + 1) + ' 颗';
    $('planet-size').textContent = planet === earth
      ? '放大观察 · 直径约 ' + number.format(earth.diameterKm) + ' 千米'
      : '放大观察 · 约 ' + number.format(planet.diameterKm / earth.diameterKm) + ' 个地球宽';
    $('focus-title').textContent = inGame ? (game.done ? '任务完成！' : missions[game.index].title) : planet.name;
    $('planet-caption').textContent = inGame ? missions[game.index].clue : planet.caption;
    $('mission-toggle').hidden = inGame;
    $('mission-next').hidden = !(game?.passed && !game.done);
    $('mission-next').textContent = game?.index === missions.length - 1 ? '完成' : '下一题';
    [...progress.children].forEach((dot, index) => {
      dot.className = game && (game.done || index < game.index || (index === game.index && game.passed)) ? 'passed'
        : game?.index === index ? 'current' : '';
      dot.setAttribute('aria-label', '第 ' + (index + 1) + ' 题');
    });
    buttons.forEach((button, key) => {
      button.setAttribute('aria-pressed', String(key === selected && (!inGame || game.tried)));
      button.classList.toggle('correct', Boolean(game?.passed && key === selected));
    });
    showPlanet();
  }

  function choose(key, fromSystem = false) {
    if (game?.passed || game?.done) return;
    selected = key;
    if (!game) {
      visited.add(key);
      showState();
      read(key);
      if (fromSystem) $('back-system').focus({ preventScroll: true });
      return;
    }
    game.tried = true;
    game.passed = key === missions[game.index].answer;
    game.message = game.passed ? missions[game.index].win : '再看看，试试另一颗。';
    showState();
    read(game.passed ? 'right' : 'retry');
  }

  for (const planet of planets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'planet-choice';
    button.dataset.planet = planet.key;
    const icon = document.createElement('canvas');
    icon.width = icon.height = 96;
    icon.setAttribute('aria-hidden', 'true');
    portraits.push({ icon, planet, scale: iconScale });
    const label = document.createElement('span');
    label.textContent = planet.name;
    button.append(icon, label);
    button.addEventListener('click', () => choose(planet.key));
    buttons.set(planet.key, button);
    choiceArea.append(button);
    const pin = button.cloneNode(true);
    pin.className = 'system-pin';
    const overviewIcon = pin.querySelector('canvas');
    overviewIcon.width = overviewIcon.height = 160;
    portraits.push({ icon: overviewIcon, planet, scale: iconScale });
    pin.addEventListener('click', () => choose(planet.key, true));
    pins.push({ pin, planet });
    map.append(pin);
  }

  compareAll.addEventListener('click', () => setComparison(false));
  comparePlanets.addEventListener('click', () => setComparison(true));
  $('listen').addEventListener('click', () => {
    if (game) read(game.done ? 'done' : game.passed ? 'right' : missions[game.index].voice);
    else read(selected);
  });
  $('listen-intro').addEventListener('click', () => read('intro'));
  $('sound-toggle').addEventListener('click', () => {
    sound = !sound;
    $('sound-toggle').textContent = sound ? '声音开' : '声音关';
    $('sound-toggle').setAttribute('aria-pressed', String(sound));
    $('listen').disabled = !sound;
    $('listen-intro').disabled = !sound;
    if (!sound) voice.pause();
  });
  function startMission() {
    game = { index: 0, tried: false, passed: false, message: '' };
    read(missions[0].voice);
    showState();
    $('listen').focus({ preventScroll: true });
  }
  $('mission-toggle').addEventListener('click', startMission);
  $('start-mission').addEventListener('click', startMission);
  $('back-system').addEventListener('click', () => {
    const previous = selected;
    selected = null;
    game = null;
    voice.pause();
    showState();
    (($('system-map').querySelector('[data-planet="' + previous + '"]')) || $('listen-intro')).focus({ preventScroll: true });
  });
  $('mission-next').addEventListener('click', () => {
    if (!game?.passed) return;
    if (game.index < missions.length - 1) {
      game = { index: game.index + 1, tried: false, passed: false, message: '' };
      read(missions[game.index].voice);
    } else {
      game.done = true;
      game.message = '三个任务都完成啦！说说你是怎么认出它们的。';
      read('done');
    }
    showState();
  });

  let fallback = false;
  let pending = false;
  const full = $('fullscreen-toggle');
  function syncFull() {
    const on = fallback || document.fullscreenElement === experience;
    experience.classList.toggle('fullscreen-mode', on);
    experience.classList.toggle('fullscreen-fallback', fallback);
    document.body.classList.toggle('fallback-open', fallback);
    full.textContent = on ? '退出全屏' : '全屏演示';
    full.setAttribute('aria-pressed', String(on));
    document.querySelector('.site-header').inert = on;
    document.querySelector('.page-foot').inert = on;
  }
  full.addEventListener('click', async () => {
    if (pending) return;
    if (fallback) {
      fallback = false;
      syncFull();
      return;
    }
    pending = true;
    try {
      if (document.fullscreenElement === experience) await document.exitFullscreen();
      else await experience.requestFullscreen();
    } catch {
      fallback = !document.fullscreenElement;
      syncFull();
    } finally { pending = false; }
  });
  document.addEventListener('fullscreenchange', syncFull);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !fallback) return;
    fallback = false;
    syncFull();
    full.focus();
  });
  try { visual = mountModel(); } catch { visual = null; }
  new ResizeObserver(renderSystemMap).observe(map);
  portraits.forEach(({ icon, planet, scale }) => portrait(icon, planet, scale));
  setComparison(false);
  showState();
  loadTextures().then(() => {
    portraits.forEach(({ icon, planet, scale }) => portrait(icon, planet, scale));
    if (!$('planet-view').hidden && !(game && !game.tried)) showPlanet();
  });
})();

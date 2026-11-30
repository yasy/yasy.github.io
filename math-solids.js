'use strict';

const byId = (id) => document.getElementById(id);
const canvas = byId('geometry-canvas');
const drawing = canvas.getContext('2d');
const chapterLinks = [...document.querySelectorAll('[data-chapter]')];
const figures = ['prism', 'net', 'views'];
const cameraStart = { yaw: .57, pitch: .52, zoom: 1 };
const colors = { prism: [77, 164, 154], vertex: '#deb574', edge: '#d8f3e1', letters: '#fafff2' };
const numberNames = ['', '一', '二', '三', '四', '五', '六', '七', '八'];
const faceColors = {
  A: [69, 155, 140], B: [207, 135, 69], C: [89, 148, 194],
  D: [153, 123, 184], E: [115, 164, 115], F: [201, 111, 108]
};
const nets = {
  line: [['A', 0, 0], ['B', -1, 0], ['C', 1, 0], ['D', 0, -1], ['E', 0, 1], ['F', 2, 0]],
  turn: [['A', 0, 0], ['D', -1, 0], ['B', 1, 0], ['F', 0, -1], ['C', 1, 1], ['E', 0, -2]]
};
const stacks = {
  a: [[0, 1, 1], [2, 2, 1], [1, 1, 0]],
  b: [[0, 2, 1], [1, 1, 1], [1, 3, 0]]
};
const basis = {
  front: { right: [1, 0, 0], up: [0, 1, 0], toward: [0, 0, 1], label: '主视图' },
  left: { right: [0, 0, 1], up: [0, 1, 0], toward: [-1, 0, 0], label: '左视图' },
  top: { right: [1, 0, 0], up: [0, 0, -1], toward: [0, 1, 0], label: '俯视图' }
};

const state = {
  chapter: 'prism', camera: { ...cameraStart }, sides: 6, part: 'edge', hiddenEdges: true,
  prismPicked: '', net: 'line', fold: 0, netPicked: '', netMatch: '', stack: 'a', view: 'space',
  visitedStacks: new Set(['a'])
};

const add = (left, right) => left.map((value, axis) => value + right[axis]);
const subtract = (left, right) => left.map((value, axis) => value - right[axis]);
const scaleBy = (point, factor) => point.map((value) => value * factor);
const dot = (left, right) => left.reduce((sum, value, axis) => sum + value * right[axis], 0);
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const unit = (point) => scaleBy(point, 1 / (Math.hypot(...point) || 1));
const mean = (points) => points.reduce((sum, point) => add(sum, scaleBy(point, 1 / points.length)), [0, 0, 0]);

function turnAround(point, axis, radians) {
  return add(add(scaleBy(point, Math.cos(radians)), scaleBy(cross(axis, point), Math.sin(radians))),
    scaleBy(axis, dot(axis, point) * (1 - Math.cos(radians))));
}

function makeFace(id, points, color, extras = {}) {
  const normal = unit(cross(subtract(points[1], points[0]), subtract(points[2], points[0])));
  return { id, points, color, normal, center: mean(points), ...extras };
}

function makePrism(sides) {
  const vertices = [-.96, .96].flatMap((y) => Array.from({ length: sides }, (_, index) => {
    const theta = (index + .18) * Math.PI * 2 / sides;
    return [1.39 * Math.cos(theta), y, 1.39 * Math.sin(theta)];
  }));
  const faces = [];
  const edges = new Map();
  const bottom = Array.from({ length: sides }, (_, index) => index);
  const top = bottom.map((index) => index + sides).reverse();

  function addFace(id, indexes, name) {
    faces.push(makeFace(id, indexes.map((index) => vertices[index]), colors.prism, { name, indexes }));
    indexes.forEach((one, index) => {
      const other = indexes[(index + 1) % indexes.length];
      const key = one < other ? `${one}:${other}` : `${other}:${one}`;
      if (!edges.has(key)) edges.set(key, { from: one, to: other, faces: [] });
      edges.get(key).faces.push(id);
    });
  }

  addFace('bottom', bottom, '下底面');
  addFace('top', top, '上底面');
  for (let index = 0; index < sides; index++) {
    const next = (index + 1) % sides;
    addFace(`side-${index}`, [index, index + sides, next + sides, next], `第 ${index + 1} 个侧面`);
  }
  return { faces, vertices, edges: [...edges.values()], floor: -1.08 };
}

// 各正方形沿展开图中的公共边转动。子面的坐标系继承父面的转动。
function foldFrames(net, fraction) {
  const frames = [{ letter: 'A', x: 0, z: 0, center: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }];
  const used = new Set(['A']);
  const angle = fraction * Math.PI / 2;
  for (const frame of frames) {
    for (const [letter, x, z] of net) {
      const dx = x - frame.x;
      const dz = z - frame.z;
      if (used.has(letter) || Math.abs(dx) + Math.abs(dz) !== 1) continue;
      used.add(letter);
      const hinge = dx ? frame.v : frame.u;
      const direction = dx || -dz;
      const offset = scaleBy(add(scaleBy(frame.u, dx), scaleBy(frame.v, dz)), .5);
      const rotate = (vector) => turnAround(vector, hinge, direction * angle);
      frames.push({ letter, x, z, center: add(add(frame.center, offset), rotate(offset)), u: rotate(frame.u), v: rotate(frame.v) });
    }
  }
  return frames;
}

function makeNet() {
  const frames = foldFrames(nets[state.net], state.fold);
  const faces = frames.map(({ letter, center, u, v }) => {
    const points = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]
      .map(([x, z]) => add(center, add(scaleBy(u, x), scaleBy(v, z))));
    return makeFace(letter, points, faceColors[letter], { doubleSide: true, name: `${letter} 面` });
  });
  return { faces, floor: -.15 };
}

function oppositeOfA() {
  const frames = foldFrames(nets[state.net], 1);
  const base = unit(cross(frames[0].u, frames[0].v));
  return frames.find(({ u, v }) => dot(base, unit(cross(u, v))) < -.999).letter;
}

// 方块贴合处不是外表面，只生成积木组合可见的边界面。
function makeStack(heightMap) {
  const faces = [];
  const shades = [[81, 153, 153], [120, 180, 160], [218, 172, 98]];
  const occupied = (x, y, z) => y >= 0 && (heightMap[z]?.[x] ?? 0) > y;
  heightMap.forEach((row, z) => row.forEach((height, x) => {
    for (let y = 0; y < height; y++) {
      const X = x - 1.5, Y = y, Z = z - 1.5;
      const sides = [
        [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
        [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
        [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]],
        [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]],
        [[0, 1, 0], [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]]],
        [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]]
      ];
      sides.forEach(([[dx, dy, dz], points], face) => {
        if (!occupied(x + dx, y + dy, z + dz)) {
          faces.push(makeFace(`${x}:${y}:${z}:${face}`, points.map(([a, b, c]) => [X + a, Y + b, Z + c]), shades[y]));
        }
      });
    }
  }));
  return { faces, floor: -.07 };
}

function preferredView() {
  if (state.chapter === 'views' && state.view !== 'space') return basis[state.view];
  const { yaw, pitch } = state.camera;
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const toward = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  return { right, toward, up: cross(toward, right) };
}

function cssColor(rgb, factor) {
  return `rgb(${rgb.map((component) => Math.round(Math.min(255, component * factor))).join(' ')})`;
}

let frameQueued = false;
let hitFaces = [];
function queueDraw() {
  if (frameQueued) return;
  frameQueued = true;
  requestAnimationFrame(drawModel);
}

function drawModel() {
  frameQueued = false;
  if (!drawing) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width < 1 || height < 1) return;
  const ratio = Math.min(2, devicePixelRatio || 1, Math.sqrt(1900000 / (width * height)));
  const pixelWidth = Math.round(width * ratio), pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = drawing;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const prism = state.chapter === 'prism';
  const net = state.chapter === 'net';
  const model = prism ? makePrism(state.sides) : net ? makeNet() : makeStack(stacks[state.stack]);
  const view = preferredView();
  const flat = Boolean(view.label);
  const target = [0, prism ? 0 : net ? .35 : 1.2, 0];
  const scale = Math.min(width / (net ? 5.2 : 4.15), height / (net ? 4.0 : 3.83)) * state.camera.zoom;

  function viewCoords(point) {
    const relative = subtract(point, target);
    const depth = dot(relative, view.toward);
    const correction = flat ? 1 : 10 / (10 - depth);
    return [dot(relative, view.right) * correction, -dot(relative, view.up) * correction, depth];
  }

  const extents = model.faces.flatMap((face) => face.points.map(viewCoords));
  const midpoint = [0, 1].map((axis) => {
    const values = extents.map((point) => point[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  });
  const project = (point) => {
    const [x, y] = viewCoords(point);
    return [width / 2 + (x - midpoint[0]) * scale, height * .49 + (y - midpoint[1]) * scale];
  };

  function strokeLine(from, to, color, thickness, dash = []) {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (!flat) {
    for (let index = -4; index <= 4; index++) {
      strokeLine(project([index, model.floor, -4]), project([index, model.floor, 4]), '#a0cbbb22', 1);
      strokeLine(project([-4, model.floor, index]), project([4, model.floor, index]), '#a0cbbb22', 1);
    }
    const [shadowX, shadowY] = project([0, model.floor, 0]);
    ctx.save();
    ctx.translate(shadowX, shadowY);
    ctx.scale(scale * 1.65, scale * .52);
    const shadow = ctx.createRadialGradient(0, 0, .15, 0, 0, 1);
    shadow.addColorStop(0, '#0b1829bb');
    shadow.addColorStop(1, '#0b182900');
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  const eye = add(target, scaleBy(view.toward, 10));
  const atFront = (face) => dot(face.normal, flat ? view.toward : subtract(eye, face.center)) > .0001;
  const visible = model.faces.filter((face) => face.doubleSide || atFront(face))
    .sort((left, right) => viewCoords(left.center)[2] - viewCoords(right.center)[2]);
  const visibleIds = new Set(visible.map((face) => face.id));
  const selected = (face) => prism ? face.id === state.prismPicked : net &&
    (face.id === state.netPicked || Boolean(state.netMatch) && ['A', state.netMatch].includes(face.id));
  const light = unit([-.56, .94, .57]);
  hitFaces = [];

  for (const face of visible) {
    const polygon = face.points.map(project);
    const normal = face.doubleSide && !atFront(face) ? scaleBy(face.normal, -1) : face.normal;
    const brightness = .72 + .39 * Math.max(0, dot(normal, light));
    const highlight = selected(face);
    const top = Math.min(...polygon.map((point) => point[1]));
    const bottom = Math.max(...polygon.map((point) => point[1]));
    const gradient = ctx.createLinearGradient(0, top, 0, bottom + 1);
    gradient.addColorStop(0, cssColor(face.color, brightness + .12));
    gradient.addColorStop(1, cssColor(face.color, brightness - .06));
    ctx.beginPath();
    polygon.forEach(([x, y], index) => { if (index) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = highlight ? '#ffe2a0' : net ? '#f3f6e79e' : '#122f41ac';
    ctx.lineWidth = highlight ? 3 : 1.25;
    ctx.stroke();
    hitFaces.push({ face, polygon });
    if (net) {
      const [x, y] = project(face.center);
      ctx.font = `700 ${Math.max(13, Math.min(28, scale * .26))}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#192d365d';
      ctx.strokeText(face.id, x, y);
      ctx.fillStyle = colors.letters;
      ctx.fillText(face.id, x, y);
    }
  }

  if (prism) {
    const explainedVertices = new Set(visible.flatMap((face) => face.indexes));
    for (const edge of model.edges) {
      const visibleEdge = edge.faces.some((id) => visibleIds.has(id));
      if (!visibleEdge && !state.hiddenEdges) continue;
      const lineColor = visibleEdge ? state.part === 'edge' ? colors.edge : '#cadfd59a' : '#effbe99a';
      strokeLine(project(model.vertices[edge.from]), project(model.vertices[edge.to]), lineColor,
        visibleEdge && state.part === 'edge' ? 2.5 : 1.5, visibleEdge ? [] : [6, 6]);
    }
    if (state.part === 'vertex') {
      model.vertices.forEach((point, index) => {
        const visiblePoint = explainedVertices.has(index);
        if (!visiblePoint && !state.hiddenEdges) return;
        ctx.beginPath();
        ctx.arc(...project(point), visiblePoint ? 5 : 4, 0, 2 * Math.PI);
        ctx.fillStyle = visiblePoint ? colors.vertex : '#e6c99280';
        ctx.fill();
        ctx.strokeStyle = '#493d37';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      });
    }
  }

  if (state.chapter === 'views' && !flat) {
    const [x, y] = project([0, model.floor, 1.92]);
    ctx.font = '600 13px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#c6e5da';
    ctx.fillText('前方', x, y);
  }
}

function showFeedback(id, text, correct = false) {
  const output = byId(id);
  output.textContent = text;
  output.dataset.state = correct ? 'correct' : 'retry';
}

function setPressed(selector, key, value) {
  document.querySelectorAll(selector).forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset[key] === String(value)));
  });
}

function syncModel() {
  const prism = state.chapter === 'prism';
  const net = state.chapter === 'net';
  const title = prism ? `${numberNames[state.sides]}棱柱` : net ? `展开图${state.net === 'line' ? '甲' : '乙'}` : `积木搭法${state.stack === 'a' ? '甲' : '乙'}`;
  const prismLabel = { vertex: '标出顶点', edge: '标出棱', face: '点击选面' };
  const netLabel = state.fold === 0 ? '摊平' : state.fold === 1 ? '折合成形' : `折叠 ${Math.round(state.fold * 100)}%`;
  const overview = prism ? prismLabel[state.part] : net ? netLabel : basis[state.view]?.label ?? '立体视角';
  byId('model-title').textContent = title;
  byId('model-mode').textContent = overview;
  byId('prism-task-title').textContent = `填出${numberNames[state.sides]}棱柱的计数`;
  byId('camera-help').textContent = net || (prism && state.part === 'face')
    ? '拖动旋转，点可见的面描边。'
    : '拖动画面旋转，方向键也可操作。';
  canvas.setAttribute('aria-label', `${title}，${overview}`);
  queueDraw();
}

function updateSelection(text = '') {
  const note = byId('model-selection');
  note.textContent = text;
  note.hidden = !text;
}

function resetCamera() {
  state.camera = { ...cameraStart };
  if (state.chapter === 'net') Object.assign(state.camera, { yaw: .24, pitch: .83 });
  queueDraw();
}

function activateChapter(name) {
  state.chapter = figures.includes(name) ? name : 'prism';
  chapterLinks.forEach((link) => {
    const active = link.dataset.chapter === state.chapter;
    byId(`chapter-${link.dataset.chapter}`).hidden = !active;
    if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  updateSelection();
  resetCamera();
  syncModel();
}

chapterLinks.forEach((link) => link.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const key = link.dataset.chapter;
  history.replaceState(null, '', `#${key}`);
  activateChapter(key);
}));
window.addEventListener('hashchange', () => activateChapter(location.hash.slice(1)));

for (const button of document.querySelectorAll('[data-sides]')) {
  button.addEventListener('click', () => {
    const sides = Number(button.dataset.sides);
    if (state.sides === sides) return;
    state.sides = sides;
    state.prismPicked = '';
    setPressed('[data-sides]', 'sides', sides);
    byId('prism-form').reset();
    showFeedback('prism-feedback', '');
    updateSelection();
    syncModel();
  });
}

for (const button of document.querySelectorAll('[data-part]')) {
  button.addEventListener('click', () => {
    state.part = button.dataset.part;
    state.prismPicked = '';
    setPressed('[data-part]', 'part', state.part);
    updateSelection();
    syncModel();
  });
}
byId('hidden-edges').addEventListener('change', (event) => {
  state.hiddenEdges = event.target.checked;
  queueDraw();
});

byId('prism-form').addEventListener('input', () => showFeedback('prism-feedback', ''));
byId('prism-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const shape = makePrism(state.sides);
  const expected = [shape.vertices.length, shape.edges.length, shape.faces.length];
  const actual = ['vertices', 'edges', 'faces'].map((id) => Number(byId(id).value));
  const mistakes = ['顶点', '棱', '面'].filter((_, index) => expected[index] !== actual[index]);
  if (mistakes.length) {
    showFeedback('prism-feedback', `再核对${mistakes.join('、')}。分开数两个底面和侧面，再把不重复的部分加起来。`);
    return;
  }
  const [vertex, edge, face] = expected;
  const n = state.sides;
  showFeedback('prism-feedback', `数对了。顶点有两层，各 ${n} 个。棱分上底、下底和侧棱三组，各 ${n} 条。面是两个底面加 ${n} 个侧面。代入欧拉关系，${vertex} − ${edge} + ${face} = 2。`, true);
});

function setFold(value) {
  state.fold = value / 100;
  byId('fold').value = value;
  byId('fold-output').value = `${value}%`;
  if (state.fold !== 1 && state.netMatch) {
    state.netMatch = '';
    showFeedback('net-feedback', '');
    updateSelection();
  }
  syncModel();
}

for (const button of document.querySelectorAll('[data-net]')) {
  button.addEventListener('click', () => {
    if (state.net === button.dataset.net) return;
    state.net = button.dataset.net;
    state.netPicked = state.netMatch = '';
    setPressed('[data-net]', 'net', state.net);
    byId('net-form').reset();
    showFeedback('net-feedback', '');
    updateSelection();
    setFold(0);
  });
}
byId('fold').addEventListener('input', (event) => setFold(Number(event.target.value)));
byId('unfold-net').addEventListener('click', () => setFold(0));
byId('half-net').addEventListener('click', () => setFold(50));
byId('close-net').addEventListener('click', () => setFold(100));
byId('net-answer').addEventListener('change', () => {
  state.netMatch = '';
  showFeedback('net-feedback', '');
  updateSelection();
  queueDraw();
});
byId('net-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (state.fold < 1) {
    showFeedback('net-feedback', '先折到 100%，再确认哪个面和 A 平行，而且没有公共棱。');
    return;
  }
  const other = oppositeOfA();
  if (byId('net-answer').value !== other) {
    showFeedback('net-feedback', '转到侧面或底面，找一对平行又不相邻的面。');
    return;
  }
  state.netMatch = other;
  showFeedback('net-feedback', `A 面与 ${other} 面相对。转动模型，分别找出这两个面。`, true);
  updateSelection(`描边标出 A 面与 ${other} 面。`);
  queueDraw();
});

function chooseView(view) {
  state.view = view;
  setPressed('[data-view]', 'view', view);
  syncModel();
}

for (const button of document.querySelectorAll('[data-view]')) {
  button.addEventListener('click', () => chooseView(button.dataset.view));
}
for (const button of document.querySelectorAll('[data-stack]')) {
  button.addEventListener('click', () => {
    state.stack = button.dataset.stack;
    state.visitedStacks.add(state.stack);
    setPressed('[data-stack]', 'stack', state.stack);
    syncModel();
  });
}

function projectionCells(heightMap, view) {
  if (view === 'top') return heightMap.flatMap((row) => row.map((height) => height > 0));
  const profiles = view === 'front'
    ? heightMap[0].map((_, x) => Math.max(...heightMap.map((row) => row[x])))
    : heightMap.map((row) => Math.max(...row));
  return [3, 2, 1].flatMap((row) => profiles.map((height) => height >= row));
}

function drawViewEvidence() {
  const sections = Object.entries(stacks).map(([key, heightMap]) => {
    const section = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = key === 'a' ? '搭法甲' : '搭法乙';
    const strip = document.createElement('div');
    strip.className = 'diagram-row';
    for (const [view, { label }] of Object.entries(basis)) {
      const cells = projectionCells(heightMap, view);
      const figure = document.createElement('figure');
      figure.className = 'diagram';
      const grid = document.createElement('div');
      grid.className = 'diagram-grid';
      grid.setAttribute('role', 'img');
      grid.setAttribute('aria-label', `${label}有 ${cells.filter(Boolean).length} 个方格。`);
      for (const filled of cells) {
        const tile = document.createElement('span');
        if (filled) tile.className = 'filled';
        grid.append(tile);
      }
      const caption = document.createElement('figcaption');
      caption.textContent = label;
      figure.append(grid, caption);
      strip.append(figure);
    }
    section.append(title, strip);
    return section;
  });
  const evidence = byId('views-evidence');
  evidence.replaceChildren(...sections);
  evidence.hidden = false;
}

byId('views-answer').addEventListener('change', () => showFeedback('views-feedback', ''));
byId('views-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (state.visitedStacks.size < 2) {
    showFeedback('views-feedback', '先把搭法甲和乙都看一遍，再对照视图。');
    return;
  }
  const correct = byId('views-answer').value === 'no';
  showFeedback('views-feedback', correct
    ? '两组占用的底面方格相同，俯视图相同。主视图和左视图的轮廓有差别，能看出积木堆叠高度不同。'
    : '俯视只看底面占了哪些位置。对照两组主视图和左视图，看最高的方块在哪。', correct);
  drawViewEvidence();
});

function moveCamera(yaw = 0, pitch = 0, zoom = 0) {
  if ((yaw || pitch) && state.chapter === 'views' && state.view !== 'space') chooseView('space');
  state.camera.yaw += yaw;
  state.camera.pitch = Math.max(-.7, Math.min(1.43, state.camera.pitch + pitch));
  state.camera.zoom = Math.max(.72, Math.min(1.55, state.camera.zoom + zoom));
  queueDraw();
}
for (const button of document.querySelectorAll('[data-rotate]')) {
  button.addEventListener('click', () => moveCamera(.26 * Number(button.dataset.rotate)));
}
for (const button of document.querySelectorAll('[data-zoom]')) {
  button.addEventListener('click', () => moveCamera(0, 0, .14 * Number(button.dataset.zoom)));
}
byId('reset-camera').addEventListener('click', () => {
  if (state.chapter === 'views') chooseView('space');
  resetCamera();
});

function insidePolygon([x, y], vertices) {
  let inside = false;
  for (let index = 0, previous = vertices.length - 1; index < vertices.length; previous = index++) {
    const [x0, y0] = vertices[index], [x1, y1] = vertices[previous];
    if ((y0 > y) !== (y1 > y) && x < (x1 - x0) * (y - y0) / (y1 - y0) + x0) inside = !inside;
  }
  return inside;
}

let pointer = null;
canvas.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, travelled: 0 };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', (event) => {
  if (pointer?.id !== event.pointerId) return;
  const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
  pointer.travelled += Math.hypot(dx, dy);
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  if (pointer.travelled > 4) moveCamera(dx * -.012, dy * .01);
});
canvas.addEventListener('pointerup', (event) => {
  if (pointer?.id !== event.pointerId || pointer.travelled > 4) return;
  const rect = canvas.getBoundingClientRect();
  const point = [event.clientX - rect.left, event.clientY - rect.top];
  const hit = [...hitFaces].reverse().find(({ polygon }) => insidePolygon(point, polygon));
  if (!hit) return;
  if (state.chapter === 'net') state.netPicked = hit.face.id;
  else if (state.chapter === 'prism' && state.part === 'face') state.prismPicked = hit.face.id;
  else return;
  updateSelection(`已选中${hit.face.name}。`);
  queueDraw();
});
canvas.addEventListener('lostpointercapture', () => { pointer = null; });
const keyMoves = { ArrowLeft: [-.19, 0], ArrowRight: [.19, 0], ArrowUp: [0, .13], ArrowDown: [0, -.13], '+': [0, 0, .12], '-': [0, 0, -.12] };
canvas.addEventListener('keydown', (event) => {
  if (event.key === 'Home') {
    event.preventDefault();
    byId('reset-camera').click();
  } else if (Object.hasOwn(keyMoves, event.key)) {
    event.preventDefault();
    moveCamera(...keyMoves[event.key]);
  }
});

const workbench = byId('workbench');
const fullscreen = byId('fullscreen-toggle');
const surround = document.querySelectorAll('.site-header, .intro, .page-foot');
let fallback = false;
let switching = false;

function syncFullscreen() {
  const active = fallback || document.fullscreenElement === workbench;
  workbench.classList.toggle('presentation', active);
  workbench.classList.toggle('fixed-presentation', fallback);
  document.body.classList.toggle('fallback-presentation', fallback);
  surround.forEach((section) => { section.inert = active; });
  fullscreen.textContent = active ? '退出全屏' : '全屏演示';
  queueDraw();
}

fullscreen.addEventListener('click', async () => {
  if (switching) return;
  if (fallback) {
    fallback = false;
    syncFullscreen();
  } else if (document.fullscreenElement === workbench) {
    await document.exitFullscreen();
  } else {
    switching = true;
    try {
      if (!document.fullscreenEnabled || !workbench.requestFullscreen) throw new Error('Fullscreen unavailable');
      await workbench.requestFullscreen();
    } catch {
      fallback = true;
      syncFullscreen();
    } finally {
      switching = false;
    }
  }
});
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !fallback) return;
  fallback = false;
  syncFullscreen();
  fullscreen.focus({ preventScroll: true });
});

new ResizeObserver(queueDraw).observe(canvas);
activateChapter(location.hash.slice(1));

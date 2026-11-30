'use strict';

const byId = id => document.getElementById(id);
const focusPoints = {
  arch: {
    x: .499, y: .235, title: '1 拱架',
    detail: '桥从两岸向中间拱起，拱架画出多组交接的杆件。朝可见的水面看，拱下没有画出独立的河中桥墩。',
    question: '这处能辨认桥式。还需要什么线索才能认出具体哪座桥？'
  },
  boat: {
    x: .627, y: .372, title: '2 船只',
    detail: '桥右下方的船靠近拱桥，船上人物、杆索和桥上的人群出现在同一画面。',
    question: '图上能指明船的位置。事后发生了什么，还需要看什么材料？'
  },
  market: {
    x: .284, y: .637, title: '3 棚摊',
    detail: '桥左侧岸边的道路上画着棚伞、低矮的陈设和往来人物。',
    question: '可先描述图中可见的活动。若要说明摊位具体卖什么、经营规模怎样，还需要什么资料？'
  }
};

const passages = {
  structure: {
    title: '桥的构造',
    quote: '其橋無柱，皆以巨木虛架',
    note: '书中说那座虹桥没有河中立柱，用大木材架起。可与画中的拱架、拱下水面比较。'
  },
  location: {
    title: '桥名和相似桥式',
    quote: '從東水門外七里曰虹橋……其上下土橋亦如之',
    note: '作者先定位东水门外七里的虹桥，也说上土桥、下土桥的构造相似。识别桥址需要桥形以外的证据。'
  },
  transport: {
    title: '汴河的货运',
    quote: '運東南之糧，凡東南方物，自此入京城',
    note: '这是对汴河总体运输功用的文字记录。图上的船只可与这条背景对读，船上的具体货物还需另证。'
  }
};

const reviewNotes = {
  traffic: '可以。指出桥上的行人与桥旁的舟船即可支持这条观察；〈河道〉记汴河运输，补充了河道用途的背景。',
  location: '请回看“其上下土橋亦如之”。既然多座桥样式相近，可以进一步找方位、相邻桥梁、桥名标识或其他可定位材料。',
  accident: '请先指画中能看见的船、杆索和人物。若要写成一件已经发生的事故，需要能识别时间、地点与事件结果的记录。'
};

const modeAssets = {
  detail: { src: 'scroll-assets/rainbow-bridge.webp', width: 4800, height: 1800, alt: '画卷中段，木拱桥跨越河面，桥面与两岸有行人，河中有舟船。' },
  overview: { src: 'scroll-assets/scroll-overview.webp', width: 8400, height: 394, alt: '张择端《清明上河图》全卷索引，卷首在右，中央标出虹桥段。' }
};

const viewer = byId('viewer');
const plane = byId('plane');
const painting = byId('painting');
const workbench = byId('workbench');
const fullscreen = byId('fullscreen');
const pointButtons = [...document.querySelectorAll('[data-point]')];
const pins = pointButtons.filter(button => button.classList.contains('pin'));
const citeText = byId('excerpt');
const state = { mode: 'detail', point: 'arch', zoom: 1, x: 0, y: 0, card: '' };
const pointers = new Map();
let gesture = null;

function bounded(value, minimum, maximum) { return Math.max(minimum, Math.min(maximum, value)); }

function imageGeometry() {
  const width = viewer.clientWidth;
  const height = viewer.clientHeight;
  const asset = modeAssets[state.mode];
  const horizontalScale = width / asset.width;
  const verticalScale = height / asset.height;
  const fit = state.mode === 'detail' ? Math.max(horizontalScale, verticalScale) : Math.min(horizontalScale, verticalScale);
  const projectedWidth = asset.width * fit * state.zoom;
  const projectedHeight = asset.height * fit * state.zoom;
  const limitX = Math.max(0, (projectedWidth - width) / 2);
  const limitY = Math.max(0, (projectedHeight - height) / 2);
  state.x = bounded(state.x, -limitX, limitX);
  state.y = bounded(state.y, -limitY, limitY);
  return {
    width: projectedWidth, height: projectedHeight,
    left: (width - projectedWidth) / 2 + state.x,
    top: (height - projectedHeight) / 2 + state.y,
    viewerWidth: width, viewerHeight: height
  };
}

function paint() {
  const figure = imageGeometry();
  plane.style.width = `${figure.width}px`;
  plane.style.height = `${figure.height}px`;
  plane.style.transform = `translate(${figure.left}px,${figure.top}px)`;
  for (const pin of pins) {
    const point = focusPoints[pin.dataset.point];
    const left = figure.left + point.x * figure.width;
    const top = figure.top + point.y * figure.height;
    pin.style.left = `${left}px`;
    pin.style.top = `${top}px`;
    pin.hidden = state.mode !== 'detail' || left < 10 || top < 10 || left > figure.viewerWidth - 10 || top > figure.viewerHeight - 10;
  }
  const overview = byId('overview-point');
  overview.style.left = `${figure.left + figure.width * .508}px`;
  overview.style.top = `${figure.top + figure.height * .50}px`;
  byId('zoom-in').disabled = state.mode === 'overview' || state.zoom >= 3;
  byId('zoom-out').disabled = state.mode === 'overview' || state.zoom <= 1;
}

function setMode(mode) {
  state.mode = mode;
  state.zoom = 1;
  state.x = 0;
  state.y = 0;
  const asset = modeAssets[mode];
  painting.src = asset.src;
  painting.alt = asset.alt;
  painting.width = asset.width;
  painting.height = asset.height;
  byId('detail-view').setAttribute('aria-pressed', String(mode === 'detail'));
  byId('overview-view').setAttribute('aria-pressed', String(mode === 'overview'));
  byId('overview-point').hidden = mode !== 'overview';
  byId('overview-note').hidden = mode !== 'overview';
  paint();
}

function selectPoint(point, center) {
  state.point = point;
  const detail = focusPoints[point];
  byId('point-title').textContent = detail.title;
  byId('point-detail').textContent = detail.detail;
  byId('point-question').textContent = detail.question;
  for (const button of pointButtons) button.setAttribute('aria-pressed', String(button.dataset.point === point));
  if (center) {
    if (state.mode === 'overview') setMode('detail');
    state.zoom = 1.65;
    const view = imageGeometry();
    state.x = (.5 - detail.x) * view.width;
    state.y = (.5 - detail.y) * view.height;
    paint();
  }
}

function showExcerpt() {
  const item = passages[citeText.value];
  byId('quote').textContent = `“${item.quote}”`;
  byId('quote-note').textContent = item.note;
}

function scaleBy(multiplier) {
  if (state.mode !== 'detail') return;
  const next = bounded(state.zoom * multiplier, 1, 3);
  state.x *= next / state.zoom;
  state.y *= next / state.zoom;
  state.zoom = next;
  paint();
}

function resetView() {
  state.zoom = 1;
  state.x = 0;
  state.y = 0;
  paint();
}

function saveGesture() {
  const [first, second] = pointers.values();
  if (!first) { gesture = null; return; }
  const centerX = second ? (first.x + second.x) / 2 : first.x;
  const centerY = second ? (first.y + second.y) / 2 : first.y;
  const distance = second ? Math.hypot(first.x - second.x, first.y - second.y) : 0;
  gesture = { centerX, centerY, distance, x: state.x, y: state.y, zoom: state.zoom };
}

viewer.addEventListener('pointerdown', event => {
  if (state.mode !== 'detail' || event.target.closest('button') || event.button !== 0) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  viewer.setPointerCapture(event.pointerId);
  viewer.dataset.dragging = 'true';
  saveGesture();
});

viewer.addEventListener('pointermove', event => {
  if (!pointers.has(event.pointerId) || !gesture) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  const [first, second] = pointers.values();
  const centerX = second ? (first.x + second.x) / 2 : first.x;
  const centerY = second ? (first.y + second.y) / 2 : first.y;
  const distance = second ? Math.hypot(first.x - second.x, first.y - second.y) : 0;
  const next = gesture.distance > 3 ? bounded(gesture.zoom * distance / gesture.distance, 1, 3) : gesture.zoom;
  state.zoom = next;
  state.x = gesture.x * next / gesture.zoom + centerX - gesture.centerX;
  state.y = gesture.y * next / gesture.zoom + centerY - gesture.centerY;
  paint();
});

function endGesture(event) {
  pointers.delete(event.pointerId);
  viewer.dataset.dragging = String(pointers.size > 0);
  saveGesture();
}

viewer.addEventListener('lostpointercapture', endGesture);
viewer.addEventListener('pointercancel', endGesture);
viewer.addEventListener('wheel', event => {
  if (!event.ctrlKey || state.mode !== 'detail') return;
  event.preventDefault();
  scaleBy(event.deltaY < 0 ? 1.13 : 1 / 1.13);
}, { passive: false });
viewer.addEventListener('keydown', event => {
  if (event.target !== viewer || state.mode !== 'detail') return;
  const move = { ArrowLeft: [45, 0], ArrowRight: [-45, 0], ArrowUp: [0, 45], ArrowDown: [0, -45] }[event.key];
  if (move) {
    state.x += move[0];
    state.y += move[1];
    paint();
  } else if (event.key === '+' || event.key === '=') scaleBy(1.28);
  else if (event.key === '-') scaleBy(1 / 1.28);
  else if (event.key === 'Home') resetView();
  else return;
  event.preventDefault();
});

byId('detail-view').addEventListener('click', () => setMode('detail'));
byId('overview-view').addEventListener('click', () => setMode('overview'));
byId('overview-point').addEventListener('click', () => { setMode('detail'); viewer.focus(); });
byId('zoom-in').addEventListener('click', () => scaleBy(1.28));
byId('zoom-out').addEventListener('click', () => scaleBy(1 / 1.28));
byId('reset-view').addEventListener('click', resetView);
new ResizeObserver(paint).observe(viewer);

for (const button of pointButtons) button.addEventListener('click', () => selectPoint(button.dataset.point, true));
citeText.addEventListener('change', showExcerpt);
byId('cite-image').addEventListener('click', () => {
  byId('image-choice').value = state.point;
  byId('selection-note').textContent = `证据卡已引用图像中的${focusPoints[state.point].title}。`;
});
byId('cite-text').addEventListener('click', () => {
  byId('text-choice').value = citeText.value;
  byId('selection-note').textContent = `证据卡已引用〈河道〉中“${passages[citeText.value].title}”一处。`;
});

const review = byId('review');
review.addEventListener('change', () => {
  byId('check').disabled = false;
  byId('review-note').textContent = '';
});
review.addEventListener('submit', event => {
  event.preventDefault();
  const choice = review.querySelector('input:checked');
  if (choice) byId('review-note').textContent = reviewNotes[choice.value];
});

byId('evidence-form').addEventListener('submit', event => {
  event.preventDefault();
  const claim = byId('claim').value.trim();
  const limits = byId('limits').value.trim();
  const picture = focusPoints[byId('image-choice').value];
  const passage = passages[byId('text-choice').value];
  if (!claim || !limits || !picture || !passage) {
    byId('evidence-note').textContent = '补齐图像和古籍来源、展签正文及证据限度。';
    return;
  }
  state.card = [
    '《一座“虹桥”能证明什么？》',
    `展签正文：${claim}`,
    `图像证据：张择端《清明上河图》中段，${picture.title}`,
    `文献证据：孟元老《东京梦华录》卷一〈河道〉，“${passage.quote}”`,
    `证据限度：${limits}`
  ].join('\n');
  byId('card-copy').textContent = state.card;
  byId('evidence-card').hidden = false;
  byId('evidence-note').textContent = '证据卡已生成。用卡片旁的复核问题检查内容。';
});

byId('download').addEventListener('click', () => {
  if (!state.card) return;
  const url = URL.createObjectURL(new Blob(['\uFEFF',state.card], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.download = '清明上河图证据卡.txt';
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
});

function updateFullscreen(active) {
  workbench.classList.toggle('is-full', active);
  document.body.classList.toggle('full', active);
  document.querySelector('.site-header').inert = active;
  fullscreen.textContent = active ? '退出全屏' : '全屏演示';
  fullscreen.setAttribute('aria-pressed', String(active));
  requestAnimationFrame(paint);
}

async function toggleFullscreen() {
  if (document.fullscreenElement === workbench) {
    await document.exitFullscreen();
  } else if (workbench.classList.contains('fixed-full')) {
    workbench.classList.remove('fixed-full');
    updateFullscreen(false);
  } else {
    try {
      if (!workbench.requestFullscreen) throw new Error('Fullscreen unavailable');
      await workbench.requestFullscreen();
    } catch {
      workbench.classList.add('fixed-full');
      updateFullscreen(true);
    }
  }
}

fullscreen.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => updateFullscreen(document.fullscreenElement === workbench));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && workbench.classList.contains('fixed-full')) toggleFullscreen();
});

selectPoint('arch', false);
showExcerpt();
paint();

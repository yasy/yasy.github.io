(() => {
  'use strict';

  const sign = [0.40, 2.17, -5.49];
  const boardDepth = .16;
  const boardDepthAt = .45;
  const aisleLeft = -1.20;
  const aisleRight = 3.25;
  const requiredWidth = 1.80;
  const points = [
    { id: 'entry', label: '入口', x: -2.90, z: 4.80 },
    { id: 'turn', label: '转角', x: 2.80, z: 2.70 },
    { id: 'inside', label: '近展区', x: -3.95, z: -2.55 },
    { id: 'low', label: '侧入口', x: -4.00, z: 4.50 }
  ];
  const layouts = [
    { label: 'A 原布局', x: -.25, width: 4, height: 2.40 },
    { label: 'B 降低展板', x: -.25, width: 4, height: 1.50 },
    { label: 'C 左移展板', x: -4.35, width: 4, height: 2.40 }
  ];
  const eyeHeights = { stand: 1.55, low: 1.10 };
  const normalPoints = points.slice(0, 3);
  const pointViews = points.flatMap(point => Object.entries(eyeHeights).map(([mode, height]) => ({
    id: point.id + '-' + mode,
    label: point.label + (mode === 'low' ? ' · 低视点' : ''),
    internal: true,
    eye: [point.x, height, point.z],
    target: sign,
    vrOrigin: [point.x, height - eyeHeights.stand, point.z],
    vrYaw: Math.atan2(point.x - sign[0], point.z - sign[2])
  })));

  function firstIntersection(start, end, bounds) {
    let low = 0;
    let high = 1;
    for (let axis = 0; axis < 3; axis++) {
      const delta = end[axis] - start[axis];
      const min = bounds.min[axis];
      const max = bounds.max[axis];
      if (Math.abs(delta) < .000001) {
        if (start[axis] < min || start[axis] > max) return null;
        continue;
      }
      const near = (min - start[axis]) / delta;
      const far = (max - start[axis]) / delta;
      low = Math.max(low, Math.min(near, far));
      high = Math.min(high, Math.max(near, far));
      if (low > high) return null;
    }
    return low;
  }

  const cabinetX = moved => moved ? -5.50 : -3.15;

  function trace(point, eye, layout, moved) {
    const start = [point.x, eyeHeights[eye], point.z];
    const board = layouts[layout];
    const island = cabinetX(moved);
    const blockers = [
      { label: '活动展板', min: [board.x-board.width/2, 0, boardDepthAt-boardDepth/2], max: [board.x+board.width/2, board.height, boardDepthAt+boardDepth/2] },
      { label: '作品展台', min: [island-.39, 0, 2.25], max: [island+.39, 1.52, 2.95] }
    ];
    let closest = null;
    for (const blocker of blockers) {
      const fraction = firstIntersection(start, sign, blocker);
      if (fraction !== null && (!closest || fraction < closest.fraction)) {
        closest = { label: blocker.label, fraction };
      }
    }
    return { start, blocker: closest };
  }

  const aisleWidth = index => {
    const layout = layouts[index];
    return aisleRight - Math.max(aisleLeft, layout.x + layout.width / 2);
  };

  function create({ T, world, registerTarget, goView }) {
    function initial() {
      return {
        phase: 0, layout: 0, selected: null, eye: 'stand', measured: false, moved: false,
        didLowCheck: false, lowPass: false, checked: false, tests: new Set(), survey: new Map(),
        feedback: '', log: []
      };
    }
    let state = initial();
    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .76, ...extra });
    const floor = mat('#ded5bc');
    const foundation = mat('#697e7f');
    const wall = mat('#edf0e7');
    const joinery = mat('#41666a');
    const edge = mat('#7e958f');
    const sand = mat('#e7c49c');
    const brass = mat('#c79c56', { metalness: .30 });
    const velvet = mat('#283b47');
    const glass = mat('#9ac5cf', { transparent: true, opacity: .31 });
    const laneMaterial = mat('#6eae9c', { transparent: true, opacity: .22, depthWrite: false });
    const markerColors = {
      standby: mat('#527876', { emissive: '#294b45', emissiveIntensity: .28 }),
      selected: mat('#dcad56', { emissive: '#8f6031', emissiveIntensity: .24 }),
      clear: mat('#4d9473', { emissive: '#38654e', emissiveIntensity: .30 }),
      blocked: mat('#cb8058', { emissive: '#985032', emissiveIntensity: .25 })
    };
    const clearRay = mat('#208a71', { emissive: '#328875', emissiveIntensity: .48 });
    const blockedRay = mat('#d37a4f', { emissive: '#a34421', emissiveIntensity: .43 });

    function box(w, h, d, x, y, z, color, parent = world) {
      const object = new T.Mesh(new T.BoxGeometry(w, h, d), color);
      object.position.set(x, y, z);
      object.castShadow = true;
      object.receiveShadow = true;
      parent.add(object);
      return object;
    }

    function cylinder(top, base, length, x, y, z, surface, parent = world) {
      const object = new T.Mesh(new T.CylinderGeometry(top, base, length, 32), surface);
      object.position.set(x, y, z);
      object.castShadow = true;
      object.receiveShadow = true;
      parent.add(object);
      return object;
    }

    function picture(w, h, x, y, z, painter, parent = world, angle = 0) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = Math.round(512 * h / w);
      painter(canvas.getContext('2d'), canvas.width, canvas.height);
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      const art = new T.Mesh(new T.PlaneGeometry(w, h), mat('#ffffff', { map: texture, roughness: .96 }));
      art.position.set(x, y, z);
      art.rotation.y = angle;
      parent.add(art);
      return art;
    }

    function abstractArt(ctx, w, h, style) {
      const palettes = [
        ['#112c38', '#27776d', '#e9a972', '#eadcb9', '#d47755'],
        ['#273237', '#36696c', '#eeb984', '#c8c194', '#a0b8ad'],
        ['#453f45', '#2f6570', '#f0d5a5', '#eca57e', '#dfc289']
      ];
      const palette = palettes[style % palettes.length];
      const background = ctx.createLinearGradient(0, 0, w, h);
      background.addColorStop(0, palette[0]);
      background.addColorStop(1, palette[1]);
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      const sunX = w * (.30 + (style % 3) * .16);
      const sunY = h * (.31 + (style % 2) * .08);
      const sun = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, w * .24);
      sun.addColorStop(0, palette[3]);
      sun.addColorStop(1, palette[2]);
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.ellipse(sunX, sunY, w*.135, h*.14, -.22, 0, Math.PI*2);
      ctx.fill();
      for (let layer = 0; layer < 5; layer++) {
        ctx.fillStyle = [palette[2], palette[4], palette[1], palette[3], palette[0]][layer];
        ctx.globalAlpha = .77;
        ctx.beginPath();
        ctx.moveTo(-12, h*(.52 + layer*.07));
        ctx.bezierCurveTo(w*.14, h*(.10 + layer*.10), w*.42, h*(.83 + layer*.04), w*.56, h*(.55 + layer*.07));
        ctx.quadraticCurveTo(w*.86, h*(.25 + layer*.08), w+10, h*(.56 + layer*.08));
        ctx.lineTo(w+10, h+6);
        ctx.lineTo(-12, h+6);
        ctx.fill();
      }
      ctx.globalAlpha = .30;
      ctx.strokeStyle = palette[3];
      ctx.lineWidth = 1;
      for (let line = 0; line < 26; line++) {
        const x = w*(.06 + line*.035);
        const y = h*(.67 + Math.sin(line*.61)*.09);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w*.06, y + h*.036);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function signText(ctx, w, h) {
      ctx.fillStyle = '#193a3d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#efc67b';
      ctx.fillRect(0, 0, w, 10);
      ctx.fillStyle = '#f5f5e9';
      ctx.font = 'bold 64px "Microsoft YaHei", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('二号展厅', w*.09, h*.51);
      ctx.font = 'bold 82px "Microsoft YaHei", sans-serif';
      ctx.fillText('→', w*.72, h*.50);
    }

    box(14.20, .30, 12.20, 0, -.20, 0, foundation);
    box(14, .085, 12, 0, -.045, 0, floor);
    const joints = mat('#c4bea9');
    for (let x = -6; x <= 6; x += 1.2) {
      box(.012, .004, 11.90, x, .002, 0, joints);
    }
    for (let z = -5; z <= 5; z += 1) {
      box(13.90, .004, .012, 0, .002, z, joints);
    }
    box(13.96, 3.10, .22, 0, 1.54, -5.80, wall);
    box(.22, 3.10, 7.55, -6.89, 1.54, -2.11, wall);
    box(.22, 1.08, 7.48, 6.89, .54, -2.15, wall);
    box(13.87, .15, .26, 0, 3.13, -5.79, joinery);
    box(.26, .15, 7.50, -6.89, 3.13, -2.13, joinery);
    box(.27, .10, 7.50, 6.89, 1.11, -2.13, joinery);
    box(13.88, .23, .09, 0, .12, -5.64, edge);
    box(.09, .23, 7.52, -6.75, .12, -2.16, edge);
    box(4.7, .034, .47, -2.95, .025, 5.61, joinery);
    box(4.7, .039, .045, -2.95, .026, 5.39, brass);
    box(.18, 2.24, .15, 2.35, 1.11, -5.59, joinery);
    box(.18, 2.24, .15, 4.70, 1.11, -5.59, joinery);
    box(2.43, .15, .15, 3.54, 2.23, -5.59, joinery);
    box(2.16, 2.18, .09, 3.54, 1.09, -5.65, velvet);
    box(.05, 2.04, .035, 3.54, 1.03, -5.58, edge);
    box(2.42, .62, .12, .40, 2.17, -5.56, velvet);
    picture(2.38, .59, .40, 2.17, -5.495, signText);

    for (const [i, x] of [-5.48, -3.70, 6.05].entries()) {
      box(1.32, 1.68, .055, x, 1.77, -5.659, joinery);
      picture(1.25, 1.58, x, 1.77, -5.628, (ctx, w, h) => abstractArt(ctx, w, h, i));
      box(.28, .080, .027, x+.45, .83, -5.61, brass);
    }
    for (const [i, z] of [-3.40, -1.28].entries()) {
      box(.05, 1.72, 1.48, -6.747, 1.76, z, joinery);
      picture(1.40, 1.63, -6.720, 1.76, z, (ctx, w, h) => abstractArt(ctx, w, h, i + 4), world, Math.PI/2);
    }

    box(1.80, .72, 1.92, 4.15, .36, .45, joinery);
    box(1.84, .05, 1.96, 4.15, .745, .45, sand);
    box(1.74, .31, 1.85, 4.15, .925, .45, glass);
    cylinder(.22, .28, .17, 3.85, .845, .54, brass);
    cylinder(.15, .21, .22, 4.52, .885, .10, velvet);
    box(2.28, .43, .64, 4.71, .42, -3.80, joinery);
    box(2.30, .09, .68, 4.71, .67, -3.80, sand);
    for (const x of [3.77, 5.67]) box(.12, .31, .50, x, .16, -3.8, velvet);

    const screen = new T.Group();
    screen.position.z = boardDepthAt;
    world.add(screen);
    const board = box(4, 1, boardDepth, 0, .5, 0, joinery, screen);
    const boardFrame = box(4.05, .052, .20, 0, .96, 0, brass, screen);
    const screenArt = picture(3.25, .965, 0, 1.15, boardDepth/2 + .006,
      (ctx, w, h) => abstractArt(ctx, w, h, 2), screen);
    for (const x of [-1.63, 1.63]) box(.24, .10, .53, x, .05, 0, velvet, screen);
    const screenAnchor = new T.Object3D();
    screenAnchor.position.set(0, 1.08, .12);
    screen.add(screenAnchor);
    registerTarget('layout-next', screenAnchor, {
      radius: .49, label: '切换展板方案', enabled: () => state.phase === 1
    });

    const exhibit = new T.Group();
    exhibit.position.z = 2.60;
    world.add(exhibit);
    box(.78, 1.46, .70, 0, .73, 0, joinery, exhibit);
    box(.78, .06, .70, 0, 1.49, 0, brass, exhibit);
    const sculpture = new T.Mesh(new T.CylinderGeometry(.10, .16, .058, 6), velvet);
    sculpture.position.y = 1.49;
    exhibit.add(sculpture);
    const exhibitAnchor = new T.Object3D();
    exhibitAnchor.position.set(0, 1.19, .35);
    exhibit.add(exhibitAnchor);
    registerTarget('move-island', exhibitAnchor, {
      radius: .31, label: '移动作品展台', enabled: () => state.phase === 2 && state.didLowCheck
    });

    const passage = box(1, .006, 1.21, 0, .008, .45, laneMaterial);
    const widthMark = box(1, .014, .028, 0, .022, 1.02, markerColors.clear);
    const farEdge = box(.045, .013, 1.24, aisleRight, .019, .45, brass);
    farEdge.castShadow = false;
    const pointMarkers = points.map((point, index) => {
      const disc = cylinder(.27, .30, .045, point.x, .03, point.z, markerColors.standby);
      const center = cylinder(.075, .075, .052, point.x, .040, point.z, brass);
      const plate = picture(.84, .25, point.x, .019, point.z + .45, (ctx, w, h) => {
        ctx.fillStyle = '#2c4f50';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#ddc08a';
        ctx.lineWidth = 10;
        ctx.strokeRect(6, 6, w-12, h-12);
        ctx.fillStyle = '#fff2cc';
        ctx.font = 'bold 58px "Microsoft YaHei", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.fillText((index + 1) + ' ' + point.label, w/2, h/2);
      });
      plate.rotation.x = -Math.PI / 2;
      const anchor = new T.Object3D();
      anchor.position.set(point.x, .14, point.z);
      world.add(anchor);
      registerTarget('post-' + point.id, anchor, {
        radius: .36, label: point.label, enabled: () => point.id === 'low' ? state.phase >= 2 : state.phase < 2
      });
      return { point, disc, center, plate };
    });
    const line = box(.024, .024, 1, 0, 0, 0, clearRay);
    const lineStart = new T.Mesh(new T.SphereGeometry(.072, 16, 10), clearRay);
    const lineEnd = new T.Mesh(new T.SphereGeometry(.081, 16, 10), clearRay);
    world.add(lineStart, lineEnd);

    function writeLog(text) {
      state.log.push(text);
      state.feedback = text;
    }

    function regularVisibility() {
      return normalPoints.reduce((good, point) => good + Number(!trace(point, 'stand', state.layout, state.moved).blocker), 0);
    }

    function redraw() {
      const selectedLayout = layouts[state.layout];
      screen.position.x = selectedLayout.x;
      board.position.y = selectedLayout.height / 2;
      board.scale.y = selectedLayout.height;
      boardFrame.position.y = selectedLayout.height - .02;
      screenArt.scale.y = selectedLayout.height / 2.40;
      screenArt.position.y = selectedLayout.height * .56;
      exhibit.position.x = cabinetX(state.moved);
      const width = aisleWidth(state.layout);
      const mid = aisleRight-width/2;
      passage.scale.x = width;
      passage.position.x = mid;
      widthMark.scale.x = width;
      widthMark.position.x = mid;
      widthMark.material = width >= requiredWidth ? markerColors.clear : markerColors.blocked;
      const measuredPost = state.selected && state.measured;
      for (const { point, disc, center, plate } of pointMarkers) {
        disc.visible = center.visible = plate.visible = point.id !== 'low' || state.phase >= 2;
        const recorded = state.phase === 0 ? state.survey.has(point.id) : state.checked || measuredPost && point === state.selected;
        if (recorded) {
          const outcome = trace(point, point === state.selected ? state.eye : 'stand', state.layout, state.moved);
          disc.material = outcome.blocker ? markerColors.blocked : markerColors.clear;
        } else {
          disc.material = point === state.selected ? markerColors.selected : markerColors.standby;
        }
      }
      line.visible = lineStart.visible = lineEnd.visible = Boolean(measuredPost);
      if (!measuredPost) return;
      const result = trace(state.selected, state.eye, state.layout, state.moved);
      const start = new T.Vector3(...result.start);
      const endpoint = new T.Vector3(...sign);
      if (result.blocker) endpoint.lerp(start, 1-result.blocker.fraction);
      const color = result.blocker ? blockedRay : clearRay;
      line.material = lineStart.material = lineEnd.material = color;
      lineStart.position.copy(start);
      lineEnd.position.copy(endpoint);
      line.position.copy(start).lerp(endpoint, .5);
      const direction = endpoint.clone().sub(start);
      line.scale.z = direction.length();
      direction.normalize();
      line.rotation.set(-Math.asin(direction.y), Math.atan2(direction.x, direction.z), 0, 'YXZ');
    }

    const pointAction = point => ({ id: 'post-' + point.id, label: '去' + point.label });
    const labelSeen = () => {
      if (!state.selected || !state.measured) return '待记录';
      const result = trace(state.selected, state.eye, state.layout, state.moved);
      return result.blocker ? '被' + result.blocker.label + '遮挡' : '可见';
    };

    function describe() {
      const selected = state.selected?.label || '未选观察点';
      const standard = state.checked || state.phase >= 2 ? regularVisibility() + ' / 3 点' : '待复测';
      const aisle = aisleWidth(state.layout).toFixed(2) + ' m';
      const metrics = [
        { label: '当前布局', value: layouts[state.layout].label },
        { label: '主通道最窄处', value: aisle },
        { label: '站姿视点', value: state.phase === 0 ? state.survey.size + ' / 3 已记录' : standard },
        { label: selected, value: labelSeen() }
      ];
      if (state.phase === 0) return {
        phase: 0, heading: '现场踏勘',
        prompt: '从入口、转角、近展区分别观察。以二号展厅导向牌的中心为测量目标，记录它是否被挡住。',
        feedback: state.feedback, metrics, log: state.log.slice(-12),
        actions: [
          ...normalPoints.map(pointAction), { id: 'record', label: '记录视线', primary: true, disabled: !state.selected },
          { id: 'design', label: '进入改案', disabled: state.survey.size !== 3 }
        ]
      };
      if (state.phase === 1) return {
        phase: 1, heading: '对照两种改案',
        prompt: '分别复测「降低展板」「左移展板」。三处站姿都应看见导向牌，模型主通道至少保留 1.80 m。',
        feedback: state.feedback, metrics, log: state.log.slice(-12),
        actions: [
          ...layouts.map(({ label }, index) => ({ id: 'layout-' + index, label })),
          { id: 'retest', label: '复测三处与通道', primary: true },
          { id: 'low-test', label: '开展低视点验收', disabled: !(state.checked && state.tests.has(1) && state.tests.has(2) && regularVisibility() === 3 && aisleWidth(state.layout) >= requiredWidth) }
        ]
      };
      if (state.phase === 2) return {
        phase: 2, heading: '低视点验收',
        prompt: '从新增侧入口换到 1.10 m 视点。先核对遮挡来自哪里，再决定是否移动作品展台。',
        feedback: state.feedback, metrics: [...metrics, { label: '观察高度', value: eyeHeights[state.eye].toFixed(2) + ' m' }], log: state.log.slice(-12),
        actions: [
          { id: 'eye-stand', label: '1.55 m 视点' }, { id: 'eye-low', label: '1.10 m 视点' },
          { id: 'record', label: '记录视线', primary: true },
          { id: 'move-island', label: state.moved ? '移回作品展台' : '移动作品展台', disabled: !state.didLowCheck },
          { id: 'accept', label: '提交布展方案', disabled: !state.lowPass }
        ]
      };
      return {
        phase: 3, heading: '布展方案通过课堂验收',
        prompt: '说清为什么方案 B 看得见导向牌，通道仍然偏窄。再用侧入口的低视点记录，说明最终为何要移动展台。',
        feedback: state.feedback, metrics: [...metrics, { label: '侧入口低视点', value: '可见' }], log: state.log.slice(-12),
        actions: [{ id: 'overview', label: '回到全馆总览', primary: true }, { id: 'post-low', label: '重看侧入口' }]
      };
    }

    function visit(point, eye = 'stand') {
      state.selected = point;
      state.eye = eye;
      state.measured = false;
      goView(point.id + '-' + eye);
    }

    function record() {
      if (!state.selected) return;
      state.measured = true;
      const result = trace(state.selected, state.eye, state.layout, state.moved);
      const visible = !result.blocker;
      const outcome = visible ? '看得见导向牌' : '被' + result.blocker.label + '遮挡';
      if (state.phase === 0) state.survey.set(state.selected.id, visible);
      if (state.phase === 2 && state.eye === 'low') {
        state.didLowCheck = true;
        state.lowPass = visible;
      }
      writeLog(state.selected.label + ' · ' + eyeHeights[state.eye].toFixed(2) + ' m：' + outcome + '。');
    }

    function chooseLayout(index) {
      if (!layouts[index] || index === state.layout) return;
      state.layout = index;
      state.checked = false;
      state.selected = null;
      state.measured = false;
      state.feedback = '';
      goView('overview');
    }

    function act(action) {
      const point = points.find(post => action === 'post-' + post.id);
      if (point) {
        if (point.id === 'low' ? state.phase >= 2 : state.phase < 2) {
          visit(point, point.id === 'low' ? 'low' : 'stand');
        }
      } else if (action === 'record' && (state.phase === 0 || state.phase === 2)) {
        record();
      } else if (action === 'design' && state.phase === 0 && state.survey.size === 3) {
        state.phase = 1;
        state.selected = null;
        state.measured = false;
        state.feedback = '基线记录已保存。切换布局后复测，看看只降低展板能解决哪些问题。';
        goView('overview');
      } else if (action.startsWith('layout-') && state.phase === 1) {
        chooseLayout(action === 'layout-next' ? (state.layout + 1) % layouts.length : Number(action.slice(7)));
      } else if (action === 'retest' && state.phase === 1) {
        state.checked = true;
        state.tests.add(state.layout);
        const open = regularVisibility(), width = aisleWidth(state.layout);
        const widthNote = width >= requiredWidth ? '已达课堂要求' : '小于课堂要求 1.80 m';
        writeLog(layouts[state.layout].label + '：' + open + '/3 点可见，最窄 ' + width.toFixed(2) + ' m，' + widthNote + '。');
      } else if (action === 'low-test' && state.phase === 1 && state.checked && state.tests.has(1) && state.tests.has(2) &&
          regularVisibility() === 3 && aisleWidth(state.layout) >= requiredWidth) {
        state.phase = 2;
        state.feedback = '';
        visit(points[3], 'low');
      } else if ((action === 'eye-low' || action === 'eye-stand') && state.phase === 2) {
        visit(points[3], action === 'eye-low' ? 'low' : 'stand');
      } else if (action === 'move-island' && state.phase === 2 && state.didLowCheck) {
        state.moved = !state.moved;
        state.lowPass = false;
        writeLog((state.moved ? '展台已移到侧墙' : '展台已移回原位') + '，请在低视点重新记录。');
        visit(points[3], 'low');
      } else if (action === 'accept' && state.phase === 2 && state.lowPass) {
        state.phase = 3;
        state.feedback = '三处站姿、通道宽度和侧入口低视点均通过课堂模型验收。';
      } else if (action === 'overview') {
        goView('overview');
      }
      redraw();
    }

    function reset() {
      state = initial();
      redraw();
      goView('overview');
    }

    redraw();
    return { describe, act, reset, history: () => [...state.log] };
  }

  window.WeduXRLesson = {
    title: '展馆动线与视线验证',
    subject: '本科 · 环境设计',
    label: '空间设计实训',
    description: '从参观者眼高踏勘展馆，调整展板与展台，用视线和通道数据验收布展方案。',
    phases: ['现场踏勘', '布局改案', '低视点验收', '方案交付'],
    views: [
      { id: 'overview', label: '全馆总览', eye: [13.5, 11.9, 17.3], target: [0, .75, -.60], vrOrigin: [0, 0, 6.14], vrYaw: 0 },
      ...pointViews
    ],
    arScale: .069,
    xrPanel: { position: [5.15, 1.55, 5.0], rotationY: -.24, scale: 1.0 },
    create
  };
})();

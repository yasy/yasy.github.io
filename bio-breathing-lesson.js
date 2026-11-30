(() => {
  'use strict';

  const title = '吸气时，膈肌往哪儿走？';
  const duration = 12;
  const inhaleStart = .9;
  const inhaleEnd = 5.2;
  const exhaleStart = 5.8;
  const exhaleEnd = 11.3;
  const clamp = (value) => Math.min(1, Math.max(0, value));
  const lerp = (a, b, fraction) => a + (b - a) * fraction;

  function breathAt(time) {
    const entering = time >= inhaleStart && time < inhaleEnd;
    const leaving = time >= exhaleStart && time < exhaleEnd;
    const inPhase = clamp((time - inhaleStart) / (inhaleEnd - inhaleStart));
    const outPhase = clamp((time - exhaleStart) / (exhaleEnd - exhaleStart));
    return {
      expansion: (1 - Math.cos(Math.PI * inPhase)) * .5 - (1 - Math.cos(Math.PI * outPhase)) * .5,
      flow: entering ? Math.sin(Math.PI * inPhase) : leaving ? -Math.sin(Math.PI * outPhase) : 0
    };
  }

  function surfacePoint(side, x, y, z) {
    const fraction = (y + 1) * .5;
    const height = .52 + 3.76 * fraction;
    const taper = 1.12 - .45 * fraction;
    const notch = side === 1
      ? .38 * Math.exp(-((fraction - .41) ** 2) / .022) * Math.max(0, -x) * Math.max(.3, z)
      : 0;
    return [
      side * (1.41 - .37 * fraction) + x * taper + notch,
      height - (side === 1 ? fraction * .09 : 0),
      .10 + z * (.99 - .22 * fraction)
    ];
  }

  function diaphragmHeight(x, z, radius, expansion) {
    const spread = (offset) => Math.exp(-(((x - offset) / 1.13) ** 2 + (z / 1.06) ** 2));
    const domes = (spread(-.88) + .95 * spread(.88)) * (1 - radius ** 4);
    return -.08 - .13 * expansion + (.57 - .45 * expansion) * domes;
  }

  function createScene(T, scene) {
    const front = new T.DirectionalLight(0xffe6db, 2.1);
    front.position.set(-3.8, 7.5, 6.5);
    const rim = new T.DirectionalLight(0x7ed9ef, 2.9);
    rim.position.set(4.4, 4.6, -4);
    scene.add(new T.HemisphereLight(0xfff1e9, 0x423958, 1.85), front, rim);

    const root = new T.Group();
    scene.add(root);
    const lit = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .55, ...extra });
    const flat = (color, extra = {}) => lit(0x101010, { emissive: color, ...extra });
    function mesh(geometry, material, parent = root) {
      const object = new T.Mesh(geometry, material);
      parent.add(object);
      return object;
    }
    function curve(points) {
      const vertices = [];
      for (let segment = 0; segment < points.length - 1; segment++) {
        const before = points[Math.max(0, segment - 1)];
        const from = points[segment];
        const to = points[segment + 1];
        const after = points[Math.min(points.length - 1, segment + 2)];
        for (let step = 0; step < 8; step++) {
          const fraction = step / 8;
          vertices.push(new T.Vector3(...from.map((value, axis) => {
            const slope = (to[axis] - before[axis]) * .5;
            const nextSlope = (after[axis] - value) * .5;
            return value + fraction * (slope + fraction * (
              3 * (to[axis] - value) - 2 * slope - nextSlope
              + fraction * (2 * (value - to[axis]) + slope + nextSlope)
            ));
          })));
        }
      }
      vertices.push(new T.Vector3(...points.at(-1)));
      const lengths = [0];
      for (let i = 1; i < vertices.length; i++) {
        lengths.push(lengths[i - 1] + vertices[i].distanceTo(vertices[i - 1]));
      }
      const endIndex = vertices.length - 1;
      function sample(fraction) {
        const position = clamp(fraction) * lengths[endIndex];
        const index = Math.max(1, lengths.findIndex((length) => length >= position));
        return { index, blend: (position - lengths[index - 1]) / (lengths[index] - lengths[index - 1]) };
      }
      return {
        getPointAt(fraction) {
          const { index, blend } = sample(fraction);
          return vertices[index - 1].clone().lerp(vertices[index], blend);
        },
        getTangentAt(fraction) {
          const after = this.getPointAt(fraction + .006);
          return after.sub(this.getPointAt(fraction - .006)).normalize();
        }
      };
    }
    function tube(path, radius, material, parent = root, segments = 34) {
      const sides = 9;
      const points = [];
      const faces = [];
      const normal = new T.Vector3(1, 0, 0);
      for (let i = 0; i <= segments; i++) {
        const center = path.getPointAt(i / segments);
        const tangent = path.getTangentAt(i / segments);
        if (Math.abs(normal.dot(tangent)) > .95) normal.set(0, 1, 0);
        normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
        const binormal = new T.Vector3().crossVectors(tangent, normal);
        for (let j = 0; j <= sides; j++) {
          const angle = Math.PI * 2 * j / sides;
          const position = center.clone().addScaledVector(normal, radius * Math.cos(angle))
            .addScaledVector(binormal, radius * Math.sin(angle));
          points.push(...position.toArray());
          if (i && j) {
            const a = i * (sides + 1) + j;
            const b = a - sides - 1;
            faces.push(b - 1, b, a - 1, b, a, a - 1);
          }
        }
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
      geometry.setIndex(faces);
      geometry.computeVertexNormals();
      return mesh(geometry, material, parent);
    }
    function ring(radius, level, girth, material, half = false) {
      const points = Array.from({ length: 41 }, (_, index) => {
        const angle = index * (half ? Math.PI : 2 * Math.PI) / 40;
        return [Math.cos(angle) * radius, level, Math.sin(angle) * radius];
      });
      return tube(curve(points), girth, material, root, 80);
    }
    function line(from, to, radius, material) {
      const direction = new T.Vector3(...to).sub(new T.Vector3(...from));
      const object = mesh(new T.CylinderGeometry(radius, radius, direction.length(), 6, 1, true), material);
      object.position.set(...from).addScaledVector(direction, .5);
      object.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
      return object;
    }

    const platform = mesh(new T.CylinderGeometry(3.54, 3.62, .22, 96), lit(0x263449, { metalness: .38 }));
    platform.position.y = -.89;
    ring(3.22, -.778, .016, flat(0x9ac5d5, { transparent: true, opacity: .73 }));
    ring(2.79, -.776, .009, flat(0x91acbb, { transparent: true, opacity: .35 }));
    const gridInk = flat(0x668da2, { transparent: true, opacity: .31 });
    for (let offset = -2.45; offset <= 2.5; offset += .49) {
      const length = Math.sqrt(2.75 ** 2 - offset ** 2);
      line([-length, -.773, offset], [length, -.773, offset], .008, gridInk);
      line([offset, -.773, -length], [offset, -.773, length], .008, gridInk);
    }

    const ribMaterial = lit(0x9ccccc, { transparent: true, opacity: .48, depthWrite: false, metalness: .18 });
    const ribGroups = [];
    for (let row = 0; row < 7; row++) {
      const span = [1.79, 2.08, 2.29, 2.48, 2.58, 2.62, 2.56][row];
      const level = new T.Group();
      root.add(level);
      for (const side of [-1, 1]) {
        const points = [];
        for (let i = 0; i <= 20; i++) {
          const angle = lerp(.55 + row * .025, Math.PI - .075, i / 20);
          points.push([side * span * Math.sin(angle), -.27 * Math.cos(angle), 1.46 * Math.cos(angle) - .09]);
        }
        tube(curve(points), .072 - row * .002, ribMaterial, level);
      }
      ribGroups.push(level);
    }
    const spine = mesh(new T.CylinderGeometry(.12, .15, 3.40, 14), lit(0x83aeaf, {
      transparent: true, opacity: .39, depthWrite: false
    }));
    spine.position.set(0, 2.25, -1.56);

    const lungs = new T.Group();
    root.add(lungs);
    const lungsMaterial = lit(0xffffff, { vertexColors: true, roughness: .70 });
    const lobeLine = lit(0xb96465, { roughness: .69, transparent: true, opacity: .65, depthWrite: false });
    for (const side of [-1, 1]) {
      const geometry = new T.SphereGeometry(1, 50, 38);
      const positions = geometry.attributes.position;
      const colors = new Float32Array(positions.count * 3);
      const tint = new T.Color();
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i);
        const y = positions.getY(i);
        const z = positions.getZ(i);
        positions.setXYZ(i, ...surfacePoint(side, x, y, z));
        const grain = .5 + .25 * Math.cos(52 * x + 35 * y) * Math.cos(44 * z - 17 * x)
          + .25 * Math.sin(13 * x + 17 * y + 8 * z);
        tint.setHSL(.026 + .027 * grain, .60 - .15 * grain, .53 + .05 * y + .06 * grain);
        colors.set([tint.r, tint.g, tint.b], i * 3);
      }
      geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals();
      mesh(geometry, lungsMaterial, lungs);

      function addFissure(first, last, row) {
        const points = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          const x = lerp(first, last, t);
          const y = row + .19 * Math.sin(Math.PI * t) - .38 * t;
          const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
          const point = surfacePoint(side, x, y, z);
          point[2] += .013;
          points.push(point);
        }
        tube(curve(points), .018, lobeLine, lungs);
      }
      addFissure(-.67, .63, -.08);
      if (side === -1) addFissure(-.67, .44, .32);
    }

    const tracheaMaterial = lit(0xa7c9d2, { transparent: true, opacity: .72, depthWrite: false });
    const cartilage = lit(0xb6d8e2, { metalness: .11 });
    const orifice = mesh(new T.CylinderGeometry(.174, .174, .022, 30), flat(0x1c283b));
    orifice.position.set(0, 5.46, .48);
    const trunk = curve([[0, 5.46, .48], [0, 4.68, .47], [0, 3.95, .48], [0, 3.53, .61]]);
    tube(trunk, .218, tracheaMaterial);
    for (let ring = 0; ring <= 11; ring++) {
      const radius = .219 - Math.max(0, ring - 9) * .007;
      const collar = mesh(new T.CylinderGeometry(radius, radius, .038, 28, 1, true), cartilage);
      collar.position.copy(trunk.getPointAt(ring / 12));
    }
    const tipMaterial = lit(0xadced2, { transparent: true, depthWrite: false, opacity: .65 });
    const paths = [];
    for (const side of [-1, 1]) {
      const main = [[0, 3.55, .61], [side * .36, 3.34, .7], [side * .74, 3.06, .87]];
      for (const bend of [0, 1]) {
        const end = bend ? [side * 1.50, 2.79, .89] : [side * 1.18, 2.11, .91];
        const start = bend ? main.at(-1) : main[1];
        tube(curve([start, [side * (bend ? 1.08 : .77), bend ? 2.94 : 2.70, .99], end]), .081, tipMaterial);
        if (bend) tube(curve(main), .124, tracheaMaterial);
        paths.push(curve([[0, 5.91, .48], [0, 4.68, .47], [0, 3.58, .61], main[1],
          [side * .84, bend ? 3.05 : 2.66, .97], end]));
      }
    }

    const diaphragmGeometry = new T.BufferGeometry();
    const relaxed = [];
    const displacement = [];
    const indices = [];
    const stride = 69;
    const layers = 16;
    for (let row = 0; row <= layers; row++) {
      const r = row / layers;
      for (let column = 0; column < stride; column++) {
        const angle = column / (stride - 1) * Math.PI * 2;
        const x = 2.64 * r * Math.cos(angle);
        const z = 1.41 * r * Math.sin(angle) + .05;
        const rest = diaphragmHeight(x, z, r, 0);
        relaxed.push(x, rest, z);
        displacement.push(x * .037, diaphragmHeight(x, z, r, 1) - rest, (z - .05) * .029);
        if (row && column) {
          const a = row * stride + column;
          indices.push(a - stride - 1, a, a - 1, a - stride - 1, a - stride, a);
        }
      }
    }
    diaphragmGeometry.setAttribute('position', new T.Float32BufferAttribute(relaxed, 3));
    diaphragmGeometry.setIndex(indices);
    diaphragmGeometry.computeVertexNormals();
    diaphragmGeometry.morphAttributes.position = [new T.Float32BufferAttribute(displacement, 3)];
    diaphragmGeometry.morphTargetsRelative = true;
    const diaphragm = mesh(diaphragmGeometry, lit(0xc76377, { roughness: .47, metalness: .20 }));
    const diaphragmEdge = ring(2.64, -.075, .025, flat(0xffbd9a, { transparent: true, opacity: .90 }), true);

    const rulerX = -2.95;
    const rulerZ = .69;
    const levelInk = flat(0x92ccdc, { transparent: true, opacity: .65 });
    const restMarker = diaphragmHeight(-.88, 0, .333, 0);
    for (let offset = -.29; offset < .52; offset += .18) {
      line([rulerX + offset, restMarker, rulerZ], [rulerX + offset + .11, restMarker, rulerZ], .011, levelInk);
    }
    for (let offset = -.36; offset < .82; offset += .17) {
      line([rulerX, offset, rulerZ], [rulerX, offset + .1, rulerZ], .011, levelInk);
    }
    const musclePointer = mesh(new T.CylinderGeometry(0, .117, .23, 18), flat(0xffc28e));
    musclePointer.rotation.z = -Math.PI / 2;

    const airIn = flat(0x9bf0fc);
    const airOut = flat(0xffce94);
    const flowCones = [];
    const flowTip = new T.CylinderGeometry(0, .107, .24, 14);
    const positions = new T.SphereGeometry(.055, 12, 8);
    for (let path = 0; path < paths.length; path++) {
      const tip = mesh(flowTip, airIn);
      const dots = Array.from({ length: 3 }, () => mesh(positions, airIn));
      flowCones.push({ tip, dots });
    }
    const up = new T.Vector3(0, 1, 0);
    let latestExpansion = 0;

    function update(time) {
      const { expansion, flow } = breathAt(time);
      latestExpansion = expansion;
      diaphragm.morphTargetInfluences[0] = expansion;
      diaphragmEdge.scale.set(1 + .037 * expansion, 1, 1.41 / 2.64 * (1 + .029 * expansion));
      diaphragmEdge.position.set(0, -.13 * expansion, .05);
      const stretch = 1 + .125 * expansion;
      lungs.scale.set(1 + .082 * expansion, stretch, 1 + .05 * expansion);
      lungs.position.y = 4.22 * (1 - stretch);
      ribGroups.forEach((rib, row) => {
        rib.position.y = 3.98 - row * .455 + (.08 + row * .009) * expansion;
        rib.scale.set(1 + .062 * expansion, 1, 1 + .072 * expansion);
      });
      musclePointer.position.set(rulerX - .17, diaphragmHeight(-.88, 0, .333, expansion), rulerZ);
      flowCones.forEach(({ tip, dots }, index) => {
        const path = paths[index];
        const inward = flow > 0;
        const pace = inward ? 1 : -1;
        const material = inward ? airIn : airOut;
        const visible = Math.abs(flow) > .05;
        const leading = .09 + ((time * .64 + index * .30) % 1) * .85;
        const moving = inward ? leading : 1 - leading;
        tip.visible = visible;
        tip.material = material;
        tip.position.copy(path.getPointAt(moving));
        tip.position.z += .138;
        tip.quaternion.setFromUnitVectors(up, path.getTangentAt(moving).multiplyScalar(pace).normalize());
        dots.forEach((dot, dotIndex) => {
          const position = moving - pace * (dotIndex + 1) * .057;
          dot.visible = visible && position >= 0 && position <= 1;
          dot.material = material;
          dot.position.copy(path.getPointAt(clamp(position)));
          dot.position.z += .134;
          dot.scale.setScalar(1 - .17 * dotIndex);
        });
      });
    }
    update(0);
    return {
      update,
      tags: [
        { text: '膈肌', position: () => [-1.92, .03 - .18 * latestExpansion, 1.25], visible: () => true, tone: 'amber', priority: 10 },
        { text: '起始高度', position: () => [-2.92, .69, .68], visible: (time) => time > .9, tone: 'blue', priority: 7 },
        { text: '肺', position: () => [1.64, 2.12, 1.24], visible: () => true, tone: 'amber', priority: 8 },
        { text: '气管', position: () => [.57, 4.82, .58], visible: () => true, tone: 'blue', priority: 8 },
        { text: '气流进入', position: () => [-.95, 5.69, .44], visible: (time) => breathAt(time).flow > .05, tone: 'blue', priority: 9 },
        { text: '气流排出', position: () => [-.95, 5.69, .44], visible: (time) => breathAt(time).flow < -.05, tone: 'amber', priority: 9 }
      ]
    };
  }

  function drawFallback(ctx, { width, height, time }) {
    const { expansion, flow } = breathAt(time);
    const unit = Math.min(width / 9.4, height / 7.75);
    const skin = ctx.createRadialGradient(width * .54, height * .37, 0, width * .52, height * .51, width * .63);
    skin.addColorStop(0, '#423247');
    skin.addColorStop(1, '#091a28');
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2 + .13 * unit);
    ctx.scale(unit, unit);
    ctx.lineCap = 'round';
    const stroke = (color, weight, draw) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.beginPath();
      draw();
      ctx.stroke();
    };
    const label = (text, x, y, tone = '#d9e8f0') => {
      ctx.font = '700 .31px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = tone;
      ctx.fillText(text, x, y);
    };
    for (const direction of [-1, 1]) {
      ctx.save();
      ctx.scale(direction, 1);
      for (let i = 0; i < 7; i++) {
        const y = -1.74 + i * .49 - expansion * .22;
        stroke('#6793a3', .072, () => {
          ctx.moveTo(.34, y - .32);
          ctx.quadraticCurveTo((2.5 + .18 * expansion) * (1 + i * .027), y - .48, 2.56 + .24 * expansion, y + .36);
        });
      }
      const bottom = 1.62 + .47 * expansion;
      const fill = ctx.createLinearGradient(.36, -.9, 2, 1.32);
      fill.addColorStop(0, '#ffbaad');
      fill.addColorStop(1, '#a65b78');
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(.83, -2.06);
      ctx.bezierCurveTo(1.30, -2.30, 2.43 + expansion * .19, -.27, 2.37 + expansion * .19, bottom - .04);
      ctx.bezierCurveTo(2.35, bottom + .42, 1.34, bottom + .12, .60, bottom - .1);
      ctx.bezierCurveTo(.40, bottom - .28, .44, -1.70, .83, -2.06);
      ctx.fill();
      stroke('#ad6377', .046, () => {
        ctx.moveTo(.64, .28);
        ctx.quadraticCurveTo(1.64, .10, 2.05, .63);
      });
      ctx.restore();
    }
    stroke('#aac4ce', .35, () => {
      ctx.moveTo(0, -3.25); ctx.lineTo(0, -1.31);
      ctx.lineTo(-1.27, -.47); ctx.moveTo(0, -1.31); ctx.lineTo(1.27, -.47);
    });
    for (let i = 0; i < 10; i++) {
      const y = -3.25 + i * .197;
      stroke('#d5e7ee', .056, () => { ctx.moveTo(-.21, y); ctx.lineTo(.21, y); });
    }
    if (Math.abs(flow) > .05) {
      const inward = flow > 0;
      const color = inward ? '#a5f6ff' : '#ffd099';
      const position = (time * .65) % 1;
      const y = -3.19 + (inward ? position : 1 - position) * 1.38;
      stroke(color, .062, () => {
        const delta = inward ? .24 : -.24;
        ctx.moveTo(0, y - delta);
        ctx.lineTo(0, y + delta);
        ctx.moveTo(-.11, y + delta * .39);
        ctx.lineTo(0, y + delta);
        ctx.lineTo(.11, y + delta * .39);
      });
      label(inward ? '气流进入' : '气流排出', .43, -2.72, color);
    }
    const peak = 1.50 + .48 * expansion;
    stroke('#ffb19b', .14, () => {
      ctx.moveTo(-2.61, 2.46);
      ctx.quadraticCurveTo(-1.53, peak - .61, 0, peak + .27);
      ctx.quadraticCurveTo(1.55, peak - .61, 2.61, 2.46);
    });
    ctx.setLineDash([.17, .1]);
    stroke('#87b6c5', .036, () => { ctx.moveTo(-3.62, 1.50); ctx.lineTo(-2.62, 1.50); });
    ctx.setLineDash([]);
    stroke('#ffb19b', .06, () => { ctx.moveTo(-3.48, peak); ctx.lineTo(-3.08, peak); });
    label('起始高度', -3.78, 1.31, '#b8d9e9');
    label('膈肌', -.28, 2.89, '#ffc09a');
    label('肺', 1.35, .22);
    ctx.restore();
  }

  window.WeduAnimatedLesson = {
    title, duration,
    subject: '初中七年级 · 生物',
    opening: '空气进肺之前，胸廓和膈肌发生了什么？',
    canvasLabel: '静息呼吸三维模型。胸廓后方有肋骨，两肺下方是膈肌，中央气管显示气流方向。',
    display: { target: [0, 2.45, .08], distance: 14, yaw: .19, pitch: .13, extent: 7.78, minWidth: 7.10 },
    prediction: {
      question: '吸气时，两肺下方的膈肌会怎样运动？',
      options: ['向下，给胸腔腾出空间', '向上，把空气推入肺', '留在原位，只有肺会动'],
      answer: 0
    },
    observations: [
      {
        time: 4.0,
        label: '暂停看吸气',
        prompt: '对照左侧的起始高度虚线和橙色标记，再看两肺与气管。',
        question: '吸气进行时，哪些现象一起出现？',
        options: ['膈肌低于起始高度，两肺扩张，气流进入', '膈肌高于起始高度，两肺缩小，气流进入', '膈肌与起始高度齐平，气流排出'],
        answer: 0,
        feedback: '膈肌收缩下降，肋骨向上向外移动，胸廓容积增大。肺随之扩张，肺内气压暂时低于外界，空气进入。',
        retry: '先比一比橙色标记和起始高度线，再沿气管里的箭头看空气往哪里走。'
      },
      {
        time: 8.9,
        label: '暂停看呼气',
        prompt: '回看吸气，再比较此刻的膈肌、肺轮廓和气流。',
        question: '和刚吸足时相比，呼气时发生了什么？',
        options: ['膈肌继续下降，两肺继续扩张', '膈肌逐渐回升，两肺回缩，气流排出', '膈肌不动，空气留在肺里'],
        answer: 1,
        feedback: '静息呼气时，膈肌舒张回升，胸廓容积减小，肺回缩。肺内气压暂时高于外界，空气排出。',
        retry: '把两个暂停点切换着看。观察橙色标记回到哪个高度，再看气管里的箭头指向哪里。'
      }
    ],
    transfer: {
      question: '钟罩模型底部是一张可拉动的橡皮膜，里面的气球连着外面的导管。下拉橡皮膜，相当于哪一种变化？',
      options: ['肺先收缩，推动膈肌下降', '肋骨抬起，肺里空气排出', '膈肌下降，内部空间增大，气球随之变大'],
      answer: 2,
      feedback: '橡皮膜模拟膈肌，气球模拟肺。比较两种模型时，先看空间怎样变化，再解释空气进出。',
      retry: '下拉橡皮膜后，钟罩里的空间是变大还是变小？把这个变化和吸气暂停点对照。'
    },
    note: '模型放大了结构位移，动画时间用于观察。颜色区分气流方向。肺叶、支气管和胸廓轮廓为示意，省略胸膜细节。钟罩侧壁固定，人体的肋骨也会参与静息呼吸。',
    sources: [
      { label: '人教版生物学教材介绍', url: 'https://www.pep.com.cn/xw/zt/hd/12/xjcjs/cz/202409/t20240914_1995532.html' },
      { label: '美国国立心肺血液研究所：吸气与呼气', url: 'https://www.nhlbi.nih.gov/health/lungs/breathing-benefits' },
      { label: 'OpenStax：肺通气的力学过程', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing' }
    ],
    createScene, drawFallback
  };
})();

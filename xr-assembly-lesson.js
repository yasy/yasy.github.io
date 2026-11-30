(() => {
  'use strict';

  const partIds = ['shaft', 'ring', 'gear', 'guard'];
  const partNames = { shaft: '主轴', ring: '定位隔圈', gear: '传动轮', guard: '透明护罩' };
  const phaseNames = ['读工单', '装配', '试车验收', '独立换单'];
  const benchViews = [
    { id: 'bench', label: '工作台', eye: [3.55, 2.88, 4.80], target: [0, 1.04, 0], vrOrigin: [.1, 0, 2.1] },
    { id: 'marks', label: '定位记号', eye: [.34, 2.58, 3.56], target: [.42, 1.46, .08], vrOrigin: [.25, 0, 1.42] },
    { id: 'side', label: '轴向检查', eye: [4.9, 2.18, 2.6], target: [.26, 1.34, -.14], vrOrigin: [2.85, 0, 1.55], vrYaw: 1 }
  ];

  window.WeduXRLesson = {
    title: '传动单元装配与验收',
    subject: '高职 · 机电一体化',
    label: '岗位实训',
    description: '你是本班次的装配检验员。查看定位记号，依工序复装，再凭模拟读数签收。',
    phases: phaseNames,
    views: benchViews,
    arScale: .145,
    xrPanel: { position: [0, 2.45, -.98], scale: .76 },
    create: createWorkbench
  };

  function createWorkbench({ T, world, registerTarget, goView }) {
    const workshop = new T.Group();
    world.add(workshop);
    const parts = {};
    const log = [];
    const inspected = new Set();
    const installed = [];
    const orientation = { ring: false, guard: true };
    const positions = {
      shaft: { tray: [-1.62, 1.34, .46], fit: [-.01, 1.42, -.23] },
      ring: { tray: [-.53, 1.42, .48], fit: [-.31, 1.42, -.23] },
      gear: { tray: [.47, 1.54, .48], fit: [.16, 1.42, -.23] },
      guard: { tray: [1.48, 1.47, .49], fit: [.26, 1.42, -.23] }
    };
    let phase = 0;
    let order = 'A';
    let focused = '';
    let feedback = '';
    let running = false;
    let trialClock = 0;
    let lastIndex = null;
    let passed = false;
    let variantCompleted = false;
    let trialCount = 0;
    let trialVisualAngle = 0;
    const transparent = { transparent: true, opacity: .28, roughness: .29, depthWrite: false, metalness: .03 };
    const palette = {
      stand: material('#233a4d', .45), dark: material('#14242e', .12), mat: material('#22515d', .1),
      edge: material('#4a929d', .26), chrome: material('#a9c5c9', .64), trim: material('#3d6470', .34),
      yellow: material('#edb250', .36), gold: material('#9b6734', .49), cyan: material('#71dbe2', .29),
      acrylic: new T.MeshStandardMaterial({ color: '#73cfd1', ...transparent }),
      red: material('#ef835a', .14), green: material('#99df9b', .13),
      glow: new T.MeshStandardMaterial({ color: '#78e0de', emissive: '#4cd9d9', emissiveIntensity: .38, roughness: .32 })
    };

    function material(color, metalness) {
      return new T.MeshStandardMaterial({ color, metalness, roughness: .42 });
    }

    function mesh(parent, geometry, mat, x = 0, y = 0, z = 0) {
      const object = new T.Mesh(geometry, mat);
      object.position.set(x, y, z);
      parent.add(object);
      return object;
    }

    function block(parent, w, h, d, mat, x, y, z, rounded = 0) {
      const geometry = rounded && T.RoundedBoxGeometry ? new T.RoundedBoxGeometry(w, h, d, 2, rounded) : new T.BoxGeometry(w, h, d);
      return mesh(parent, geometry, mat, x, y, z);
    }

    function cylinder(parent, r, length, mat, x, y, z, along = 'x', endRadius = r) {
      const object = mesh(parent, new T.CylinderGeometry(r, endRadius, length, 32, 1), mat, x, y, z);
      if (along === 'x') object.rotation.z = -Math.PI / 2;
      if (along === 'z') object.rotation.x = Math.PI / 2;
      return object;
    }

    function annulus(parent, inner, outer, depth, mat, x, y, z) {
      const vertices = [];
      const faces = [];
      const segments = 48;
      for (let index = 0; index < segments; index++) {
        const theta = index * Math.PI * 2 / segments;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        vertices.push(-depth / 2, outer * c, outer * s, depth / 2, outer * c, outer * s,
          -depth / 2, inner * c, inner * s, depth / 2, inner * c, inner * s);
        const a = index * 4;
        const b = ((index + 1) % segments) * 4;
        faces.push(a, b, a + 1, a + 1, b, b + 1,
          a + 2, a + 3, b + 2, a + 3, b + 3, b + 2,
          a, a + 2, b, a + 2, b + 2, b,
          a + 1, b + 1, a + 3, a + 3, b + 1, b + 3);
      }
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
      geometry.setIndex(faces);
      geometry.computeVertexNormals();
      return mesh(parent, geometry, mat, x, y, z);
    }

    function labelTexture(width, height, paint) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      return { texture, repaint: () => {
        context.clearRect(0, 0, width, height);
        paint(context, width, height);
        texture.needsUpdate = true;
      } };
    }

    function plate(parent, width, height, x, y, z, paint) {
      const card = labelTexture(768, Math.round(768 * height / width), paint);
      const face = new T.MeshStandardMaterial({ map: card.texture, emissive: '#263d42', emissiveMap: card.texture, emissiveIntensity: .44, transparent: true, roughness: .8 });
      mesh(parent, new T.PlaneGeometry(width, height), face, x, y, z);
      card.repaint();
      return card.repaint;
    }

    function canvasText(context, content, size, x, y, color, bold = false) {
      context.fillStyle = color;
      context.font = `${bold ? 700 : 400} ${size}px "Microsoft YaHei", sans-serif`;
      context.textBaseline = 'middle';
      context.fillText(content, x, y);
    }

    function move(part, target) {
      part.root.position.set(...target);
    }

    function makeBase() {
      block(workshop, 4.96, .20, 2.18, palette.stand, 0, .87, -.02, .062);
      block(workshop, 4.72, .073, 1.97, palette.mat, 0, .994, -.01, .02);
      for (const x of [-2.19, 2.19]) {
        for (const z of [-.88, .84]) {
          block(workshop, .16, .86, .16, palette.stand, x, .44, z, .017);
          block(workshop, .29, .052, .25, palette.trim, x, .043, z, .021);
        }
      }
      for (const z of [-.88, .84]) block(workshop, 4.43, .12, .10, palette.stand, 0, .34, z, .014);
      block(workshop, 4.7, .24, .09, palette.dark, 0, .86, 1.05, .015);
      block(workshop, 4.71, .034, .104, palette.edge, 0, .968, 1.093, .008);
      block(workshop, 4.65, .36, .10, palette.stand, 0, 1.19, -.96, .021);
      block(workshop, 4.57, .043, .115, palette.edge, 0, 1.38, -.96, .011);
      for (const x of [-1.62, -.53, .47, 1.48]) {
        block(workshop, .82, .028, .78, palette.trim, x, 1.039, .51, .027);
        block(workshop, .76, .015, .70, palette.dark, x, 1.057, .51, .019);
        block(workshop, .82, .011, .027, palette.edge, x, 1.07, .861);
      }
      for (let index = 0; index < 13; index++) {
        block(workshop, .021, .012, .035, index % 3 === 0 ? palette.yellow : palette.edge, -.89 + .147 * index, 1.052, -.665);
      }
      block(workshop, 2.28, .09, .70, palette.chrome, -.04, 1.052, -.25, .025);
      for (const x of [-.89, .79]) {
        block(workshop, .23, .24, .52, palette.trim, x, 1.18, -.23, .029);
        annulus(workshop, .094, .209, .19, palette.stand, x, 1.42, -.23);
        annulus(workshop, .098, .154, .205, palette.chrome, x, 1.42, -.23);
        for (const z of [-.5, .04]) cylinder(workshop, .037, .029, palette.dark, x, 1.122, z, 'y');
      }
      for (const x of [-1.14, 1.14]) block(workshop, .073, .035, .53, palette.yellow, x, 1.1, -.25, .006);
      plate(workshop, 1.54, .165, -1.42, .84, 1.098, (ctx, width, height) => {
        ctx.fillStyle = '#15282e';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#62d5d4';
        ctx.fillRect(0, 15, 14, height - 30);
        canvasText(ctx, '传动单元工作台', 54, 42, height / 2, '#e9fafa', true);
      });
      plate(workshop, 1.12, .19, .42, 1.205, -.905, (ctx, width, height) => {
        canvasText(ctx, '定位侧', 80, 10, height / 2, '#b3eded', true);
        canvasText(ctx, '→ 负载侧', 80, 290, height / 2, '#f9cf78', true);
      });
    }

    function makeParts() {
      for (const id of partIds) {
        const root = new T.Group();
        const spin = new T.Group();
        const halo = annulus(root, .16, .17, .012, palette.glow, 0, 0, 0);
        halo.rotation.z = Math.PI / 2;
        halo.position.y = -.215;
        halo.scale.setScalar(id === 'gear' || id === 'guard' ? 2.10 : 1.54);
        halo.visible = false;
        root.add(spin);
        workshop.add(root);
        parts[id] = { root, spin, halo, target: new T.Vector3(), targetYaw: 0 };
        move(parts[id], positions[id].tray);
        registerTarget(id, spin, { radius: id === 'gear' || id === 'guard' ? .37 : .26, label: partNames[id],
          enabled: () => phase === 0 || (phase === 1 && !installed.includes(id)) });
      }
      const shaft = parts.shaft.spin;
      cylinder(shaft, .086, 1.89, palette.chrome, 0, 0, 0);
      cylinder(shaft, .122, .18, palette.trim, -.79, 0, 0);
      cylinder(shaft, .109, .25, palette.chrome, -.46, 0, 0);
      cylinder(shaft, .071, .164, palette.cyan, 1.012, 0, 0);
      block(shaft, .36, .036, .041, palette.yellow, .10, .09, 0);
      for (let i = 0; i < 5; i++) annulus(shaft, .069, .089, .018, palette.trim, .81 + i * .046, 0, 0);

      const ring = parts.ring.spin;
      annulus(ring, .086, .188, .215, palette.gold, 0, 0, 0);
      annulus(ring, .086, .170, .068, palette.yellow, .13, 0, 0);
      annulus(ring, .15, .192, .046, palette.yellow, -.09, 0, 0);
      block(ring, .082, .048, .083, palette.cyan, .105, .173, 0);
      block(ring, .055, .044, .048, palette.cyan, .139, .173, 0);

      const gear = parts.gear.spin;
      annulus(gear, .084, .31, .16, palette.gold, 0, 0, 0);
      annulus(gear, .086, .165, .245, palette.chrome, 0, 0, 0);
      for (let i = 0; i < 28; i++) {
        const a = Math.PI * 2 * i / 28;
        const tooth = block(gear, .143, .066, .053, palette.yellow, 0, Math.cos(a) * .313, Math.sin(a) * .313, .008);
        tooth.rotation.x = a;
      }
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * 2 * i / 8;
        cylinder(gear, .032, .182, palette.trim, 0, Math.cos(a) * .214, Math.sin(a) * .214);
      }

      const guard = parts.guard.spin;
      const quarter = Math.PI * 2 / 40;
      for (let i = 2; i < 19; i++) {
        const a = i * quarter - Math.PI / 2;
        const panel = block(guard, .58, .021, .079, palette.acrylic, 0, Math.cos(a) * .397, Math.sin(a) * .397);
        panel.rotation.x = a;
        if (i === 2 || i === 18) {
          const rim = block(guard, .64, .04, .039, palette.trim, 0, Math.cos(a) * .402, Math.sin(a) * .402, .008);
          rim.rotation.x = a;
        }
        for (const x of [-.30, .30]) {
          const rib = block(guard, .036, .043, .078, palette.cyan, x, Math.cos(a) * .403, Math.sin(a) * .403);
          rib.rotation.x = a;
        }
      }
      block(guard, .13, .044, .112, palette.yellow, .218, .389, 0, .008);
      block(guard, .14, .048, .108, palette.trim, -.215, .392, 0, .008);

      const labels = ['01 主轴', '02 隔圈', '03 传动轮', '04 护罩'];
      for (const [index, id] of partIds.entries()) {
        const [x] = positions[id].tray;
        plate(workshop, .65, .137, x, 1.127, .875, (ctx, width, height) => {
          ctx.fillStyle = '#1c353d';
          ctx.fillRect(0, 0, width, height);
          canvasText(ctx, labels[index], 116, 28, height * .5, '#d6eff1', true);
        });
      }
    }

    makeBase();
    makeParts();
    const repaintStatus = plate(workshop, 2.35, .175, 1.12, .841, 1.098, (ctx, width, height) => {
      ctx.fillStyle = '#122e36';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = running ? '#ffc975' : lastIndex === null ? '#72c4d3' : passed ? '#a2e7a4' : '#ff9672';
      ctx.fillRect(18, 17, 13, height - 34);
      const signal = running ? '试车中' : lastIndex === null ? '等待试车' : passed ? '验收通过' : '读数超限';
      canvasText(ctx, `工单 ${order}    ${signal}${lastIndex === null || running ? '' : `    ${lastIndex} / 15`}`, 36, 45, height / 2, '#dff4f0', true);
    });

    function record(message) {
      feedback = message;
      log.push(message);
    }

    function markPart(id) {
      focused = id;
      for (const name of partIds) parts[name].halo.visible = name === id;
    }

    function alignParts(immediate = false) {
      for (const id of partIds) {
        const part = parts[id];
        part.target.set(...(installed.includes(id) ? positions[id].fit : positions[id].tray));
        part.targetYaw = orientation[id] === false ? Math.PI : 0;
        if (immediate) {
          part.root.position.copy(part.target);
          part.root.rotation.y = part.targetYaw;
        }
        part.spin.rotation.x = 0;
      }
    }

    function startOrder(nextOrder) {
      phase = 0;
      order = nextOrder;
      running = false;
      trialClock = 0;
      trialVisualAngle = 0;
      lastIndex = null;
      passed = false;
      inspected.clear();
      installed.length = 0;
      orientation.ring = order === 'B';
      orientation.guard = order === 'A';
      alignParts(true);
      markPart('');
      feedback = order === 'A'
        ? '备料区有一处朝向异常。对照工作台右端的负载侧记号。'
        : '换了一批备料。请重新辨认需要调转的零件，再交付验收。';
      repaintStatus();
    }

    function operatePart(id) {
      if (phase > 1) return;
      markPart(id);
      if (phase === 0) {
        inspected.add(id);
        if (id === 'ring') record(`隔圈的青色定位块朝${orientation.ring ? '向' : '背离'}负载侧。装配要求定位块朝向负载侧。`);
        if (id === 'guard') record(`护罩的金色卡舌朝${orientation.guard ? '向' : '背离'}负载侧。装配要求卡舌朝向负载侧。`);
        if (id === 'shaft') record('主轴的长键位应由两侧轴承共同支撑，主轴先就位。');
        if (id === 'gear') record('传动轮的孔套在主轴的键位上，隔圈先提供轴向定位。');
        return;
      }
      if (installed.includes(id)) return;
      const expected = partIds[installed.length];
      if (id !== expected) return record(`工作台还在等待${partNames[expected]}就位。观察定位次序，再选零件。`);
      installed.push(id);
      alignParts();
      record(`${partNames[id]}已就位。${installed.length === partIds.length ? '四件已装好，可进入模拟试车。' : ''}`);
    }

    function turn(id) {
      if (phase !== 1 || installed.includes(id)) return;
      orientation[id] = !orientation[id];
      markPart(id);
      alignParts();
      record(`${partNames[id]}已调转。定位记号现${orientation[id] ? '朝向' : '背离'}负载侧。`);
    }

    function runTrial() {
      if (phase !== 1 || installed.length !== partIds.length) return;
      phase = 2;
      running = true;
      trialClock = 0;
      lastIndex = null;
      trialCount++;
      markPart('');
      repaintStatus();
      record('模拟试车开始。观察轴与传动轮转动，等待读数稳定。');
    }

    function completeTrial() {
      running = false;
      lastIndex = 8 + (orientation.ring ? 0 : 22) + (orientation.guard ? 0 : 18);
      passed = lastIndex <= 15;
      if (passed) {
        record(`模拟振动指数 ${lastIndex}，符合本工单的验收阈值 15。请签收。`);
      } else {
        const suspect = !orientation.ring && !orientation.guard ? '隔圈、护罩两处定位记号' : !orientation.ring ? '隔圈定位块' : '护罩卡舌';
        record(`模拟振动指数 ${lastIndex}，超过验收阈值 15。返修时对照${suspect}。`);
      }
      repaintStatus();
    }

    function takeBack() {
      if (phase !== 2 || running || passed) return;
      const firstError = orientation.ring ? partIds.indexOf('guard') : partIds.indexOf('ring');
      installed.splice(firstError);
      alignParts();
      markPart(partIds[firstError]);
      phase = 1;
      record(`从${partNames[partIds[firstError]]}开始返修。已有正确就位的前序零件保留。`);
    }

    function act(id) {
      if (partIds.includes(id)) return operatePart(id);
      if (id === 'assemble' && phase === 0 && inspected.has('ring') && inspected.has('guard')) {
        phase = 1;
        markPart('');
        return record('根据轴承、轴肩和键位判断就位次序。确认定位记号再装隔圈与护罩。');
      }
      if (id === 'flip-ring') return turn('ring');
      if (id === 'flip-guard') return turn('guard');
      if (id === 'undo' && phase === 1 && installed.length) {
        const restored = installed.pop();
        alignParts();
        markPart(restored);
        return record(`已退回${partNames[restored]}，其余已就位零件保留。`);
      }
      if (id === 'trial') return runTrial();
      if (id === 'rework') return takeBack();
      if (id === 'accept' && phase === 2 && !running && passed) {
        phase = 3;
        variantCompleted = order === 'B';
        return record(`已签收工单 ${order}。记录：${installed.map(id => partNames[id]).join(' → ')}，模拟振动指数 ${lastIndex}。`);
      }
      if (id === 'challenge' && phase === 3 && order === 'A') {
        startOrder('B');
        goView('bench');
      }
    }

    function describe() {
      const action = (id, label, primary = false, disabled = false) => ({ id, label, primary, disabled });
      let heading;
      let prompt;
      let actions;
      if (phase === 0) {
        heading = order === 'A' ? '核对定位记号' : '独立处理新批次';
        prompt = '在三维台面上点查零件，也可按下方按钮。核对两处定位记号后开始装配。';
        actions = partIds.map(id => action(id, `检查${partNames[id]}`));
        actions.push(action('assemble', '开始装配', true, !inspected.has('ring') || !inspected.has('guard')));
      } else if (phase === 1) {
        heading = '按定位次序就位';
        prompt = '比对主轴、定位隔圈、传动轮和护罩的配合位置。点未就位件装入，可调转朝向或退回末件。';
        actions = partIds.map(id => action(id, `${installed.includes(id) ? '已装' : '装入'}${partNames[id]}`, false, installed.includes(id)));
        actions.push(action('flip-ring', '调转隔圈', false, installed.includes('ring')), action('flip-guard', '调转护罩', false, installed.includes('guard')),
          action('undo', '退回末件', false, !installed.length), action('trial', '运行模拟试车', true, installed.length !== partIds.length));
      } else if (phase === 2) {
        heading = running ? '观察试车' : passed ? '对照工单阈值' : '根据读数返修';
        prompt = '虚拟试车仅比较教学模型的振动指数。本工单要求指数不高于 15，读数单位和限值均为模拟。';
        actions = running ? [] : passed ? [action('accept', '签收工单', true)] : [action('rework', '退回返修', true)];
      } else {
        heading = variantCompleted ? '完成两次验收' : '完成首单验收';
        prompt = variantCompleted
          ? '解释两批零件的疑点各在何处，并用装配记录和试车读数支持你的判断。'
          : '找一处你实际检查过的定位记号，说出它怎样影响验收。然后独立完成后续工单。';
        actions = variantCompleted ? [] : [action('challenge', '换一批零件', true)];
      }
      return {
        phase, heading, prompt, feedback, actions,
        metrics: [
          { label: '工单', value: order },
          { label: '已就位', value: `${installed.length} / 4` },
          { label: '模拟振动指数', value: running ? '取样中' : lastIndex === null ? '待测' : String(lastIndex) },
          { label: '试车次数', value: String(trialCount) }
        ],
        log: log.slice(-7).reverse()
      };
    }

    function update(_time, delta) {
      const interpolation = 1 - Math.exp(-10 * delta);
      for (const part of Object.values(parts)) {
        if (part.root.position.distanceToSquared(part.target) < .000001) part.root.position.copy(part.target);
        else part.root.position.lerp(part.target, interpolation);
        part.root.rotation.y += (part.targetYaw - part.root.rotation.y) * interpolation;
      }
      if (!running) return;
      trialClock += delta;
      trialVisualAngle += delta * 11;
      const rough = (!orientation.ring || !orientation.guard) ? Math.sin(trialClock * 54) * .018 : 0;
      for (const id of ['shaft', 'gear']) {
        parts[id].spin.rotation.x = trialVisualAngle;
        if (trialClock > .35) parts[id].root.position.y = positions[id].fit[1] + rough;
      }
      if (trialClock > 1.7) {
        for (const id of ['shaft', 'gear']) parts[id].root.position.y = positions[id].fit[1];
        completeTrial();
      }
    }

    function reset() {
      log.length = 0;
      trialCount = 0;
      variantCompleted = false;
      startOrder('A');
    }

    reset();
    return { describe, act, update, reset, history: () => [...log] };
  }
})();

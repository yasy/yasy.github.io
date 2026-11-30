(() => {
  'use strict';

  const sourceX = -2.75;
  const targetX = 2.75;
  const trackZ = .54;
  const deck = .29;
  const mm = .012;
  const part = { length: .98, width: .50, height: .24 };
  const blockWidth = .94;
  const requiredMargin = 20;
  const tasks = [
    {
      title: '工单 A · 标准料盘',
      brief: '把取料台的长方形工件搬进右侧料盘。黄色挡块高 100 毫米，料盘长边与搬运方向平行。',
      limits: '工件底面净空至少 20 毫米。工件长边须与料盘长边平行。',
      obstacle: 100, slotYaw: 0, defaults: { lift: 90, yaw: 0 },
      prediction: { question: '保持初始方案，工件会在哪里停住？', options: ['穿过挡块前', '放入料盘时', '能搬运到位'] },
      verification: {
        question: '为什么抬升读数是 120 毫米时，正好达到这张工单的净空要求？',
        options: ['工件底面比挡块顶面高 20 毫米', '控制器显示了 120 毫米的路程', '夹爪上边缘已经越过挡块'],
        answer: 0, feedback: '以工件底面为基准，120 − 100 = 20 毫米。检查的是搬运包络，不只检查夹爪的位置。',
        retry: '回到越障一段，比较工件底面与挡块顶面。'
      }
    },
    {
      title: '工单 B · 高挡块和转向料盘',
      brief: '工位换了更高的挡块，接收料盘也转了 90°。沿用上一班的参考设置，先跑一遍再调整。',
      limits: '挡块高 145 毫米，工件底面净空仍须至少 20 毫米。接收位的长边转了 90°。',
      obstacle: 145, slotYaw: 90, defaults: { lift: 130, yaw: 0 },
      prediction: { question: '如果只调高搬运高度，是否就能交件？', options: ['可以，抬高后必然合格', '还要检查工件的放置方向', '只要下降更快就可以'] },
      verification: {
        question: '这次同时改变两个设置，各自解决了哪一项问题？',
        options: ['旋转用来增加通过挡块的高度', '抬升保证净空，旋转使工件长边对齐料盘', '两个设置都只影响搬运速度'],
        answer: 1, feedback: '沿路径的净空与终点姿态是两道检查。换工单后，要分别复验。',
        retry: '分别暂停在挡块前和料盘上方，对照两个检查项。'
      }
    }
  ];

  function simulate({ inputs, scenario }) {
    const lift = Number(inputs.lift);
    const yaw = Number(inputs.yaw);
    const gap = lift - scenario.obstacle;
    const clear = gap >= requiredMargin;
    const aligned = yaw === scenario.slotYaw;
    const pass = clear && aligned;
    const metrics = [
      { label: '越障计划净空', value: gap + ' 毫米', ok: clear },
      { label: '放置方向', value: yaw + '° / 要求 ' + scenario.slotYaw + '°', ...(clear ? { ok: aligned } : {}) },
      { label: '工件到位', value: pass ? '已放入料盘' : clear ? '停在料盘上方' : '停在挡块前', ok: pass }
    ];
    const feedback = pass ? '已通过搬运与放置复验。回放越障画面，确认工件底面和料盘长边。'
      : !clear ? (gap < 0 ? '预测有几何重叠，模拟工位在挡块前停止。' : '预测能穿过，但软限位要求保留 20 毫米净空，模拟工位在挡块前停止。')
      : '净空达标。工件长边与接收位不一致，停止下降，请调整放置方向再运行。';
    return { pass, metrics, feedback, lift, yaw, gap, clear, aligned };
  }

  function lerp(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  function motion(t, result) {
    const lift = result.lift * mm;
    const yaw = result.yaw * Math.PI / 180;
    const extent = result.yaw ? part.width : part.length;
    const stopBefore = -(blockWidth + extent) / 2 - .055;
    const stopTime = .38 + .36 * (stopBefore - sourceX) / (targetX - sourceX);
    const freeze = !result.clear ? stopTime : result.aligned ? 1 : .74;
    const at = Math.min(t, freeze);

    if (at < .18) {
      return { x: sourceX, bottom: 0, grip: lerp(.98, 0, at / .16), yaw: 0, state: '对准取料', stopped: false };
    }
    if (at < .38) {
      const rise = (at - .18) / .20;
      return { x: sourceX, bottom: lerp(0, lift, rise), grip: 0, yaw: lerp(0, yaw, rise), state: '抬升与转向', stopped: false };
    }
    if (at < .74 || !result.clear || !result.aligned) {
      return {
        x: lerp(sourceX, targetX, (at - .38) / .36), bottom: lift, grip: 0, yaw,
        state: t >= freeze ? '检查停止' : '水平搬运', stopped: t >= freeze
      };
    }
    if (at < .92) {
      return { x: targetX, bottom: lerp(lift, 0, (at - .74) / .18), grip: 0, yaw, state: '对准料盘并落位', stopped: false };
    }
    return { x: targetX, bottom: 0, grip: lerp(0, 1.05, (at - .92) / .08), yaw, state: '复位', stopped: false };
  }

  function createScene(T, scene) {
    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .53, ...extra });
    const graphite = mat(0x203444, { metalness: .31 });
    const floor = mat(0x283f4f);
    const support = mat(0x7393a0, { metalness: .42 });
    const darkSteel = mat(0x182833, { metalness: .37 });
    const rail = mat(0xb0c6d1, { metalness: .49 });
    const cyan = mat(0x429fbd, { metalness: .26 });
    const strongCyan = mat(0x5bd5e8, { emissive: 0x2b9bb7, emissiveIntensity: .40 });
    const yellow = mat(0xe0a12a, { roughness: .55 });
    const lightYellow = mat(0xffce62, { emissive: 0xab5600, emissiveIntensity: .19 });
    const red = mat(0xf26554, { emissive: 0xce311d, emissiveIntensity: .5 });
    const aqua = mat(0x8aded0, { emissive: 0x2a7c88, emissiveIntensity: .2, transparent: true, opacity: .68 });
    const darkGrid = mat(0x345565, { roughness: .8 });
    const box = (w, h, d, x, y, z, material, group = scene) => {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      group.add(mesh);
      return mesh;
    };
    const cylinder = (top, bottom, h, x, y, z, material, group = scene) => {
      const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, h, 20), material);
      mesh.position.set(x, y, z);
      group.add(mesh);
      return mesh;
    };
    scene.add(new T.HemisphereLight(0xddf5ff, 0x3b4858, 2.25));
    const key = new T.DirectionalLight(0xd8f2ff, 2.55);
    key.position.set(3.5, 6, 7);
    const fill = new T.DirectionalLight(0x83c8f7, 1.45);
    fill.position.set(-5, 4, -2);
    scene.add(key, fill);
    box(8.85, .20, 4.28, 0, -.11, 0, graphite);
    box(8.66, .035, 4.10, 0, 0, 0, floor);
    for (let x = -4; x <= 4; x += .5) box(.012, .009, 4, x, .022, 0, darkGrid);
    for (let z = -2; z <= 2; z += .5) box(8.61, .009, .012, 0, .023, z, darkGrid);
    for (const x of [-3.93, 3.93]) {
      for (const z of [-1.36, 1.54]) {
        box(.53, .09, .50, x, .06, z, darkSteel);
        box(.19, 3.6, .24, x, 1.84, z, support);
        box(.067, 3.54, .253, x, 1.84, z, darkSteel);
        for (const side of [-1, 1]) {
          cylinder(.036, .036, .026, x + side * .18, .12, z + .16, rail);
          cylinder(.036, .036, .026, x + side * .18, .12, z - .16, rail);
        }
      }
      box(.23, .27, 3.19, x, 3.61, .09, graphite);
    }
    box(8.12, .25, .33, 0, 3.63, trackZ, support);
    box(8.13, .09, .39, 0, 3.51, trackZ, darkSteel);
    box(8.05, .023, .10, 0, 3.46, trackZ + .17, rail);
    box(8.2, .089, .19, 0, 3.66, -1.35, graphite);
    for (let x = -3.2; x <= 3.2; x += .16) box(.025, .025, .02, x, 3.60, trackZ + .18, strongCyan);

    function pallet(x, colors) {
      box(1.72, .23, 1.42, x, .13, trackZ, darkSteel);
      box(1.66, .06, 1.36, x, deck - .03, trackZ, colors);
      for (const offset of [-.68, .68]) box(.035, .10, 1.22, x + offset, .15, trackZ, darkGrid);
    }
    pallet(sourceX, cyan);
    pallet(targetX, cyan);
    const receiver = new T.Group();
    receiver.position.set(targetX, deck, trackZ);
    scene.add(receiver);
    for (const z of [-.31, .31]) box(1.11, .07, .048, 0, .04, z, strongCyan, receiver);
    for (const x of [-.55, .55]) box(.043, .07, .66, x, .04, 0, strongCyan, receiver);
    for (const s of [-1, 1]) box(.099, .086, .22, .45, .043, s * .29, rail, receiver);

    const obstacle = new T.Group();
    obstacle.position.set(0, deck, trackZ);
    scene.add(obstacle);
    const block = box(blockWidth, 1, 1.45, 0, .5, 0, yellow, obstacle);
    const plate = box(blockWidth + .04, .026, 1.49, 0, 1, 0, lightYellow, obstacle);
    const stripes = [];
    for (let x = -.40; x <= .405; x += .145) {
      stripes.push(box(.063, .19, .014, x, .72, .733, darkSteel, obstacle));
    }
    box(1.16, .045, 1.67, 0, .07, trackZ, graphite);
    box(1.36, .012, .045, 0, .039, trackZ + 1.0, lightYellow);
    box(1.36, .012, .045, 0, .039, trackZ - 1.0, lightYellow);

    const carriage = new T.Group();
    scene.add(carriage);
    box(.68, .31, .54, 0, 3.35, trackZ, graphite, carriage);
    box(.63, .16, .56, 0, 3.47, trackZ, cyan, carriage);
    box(.30, .069, .04, 0, 3.35, trackZ + .28, strongCyan, carriage);
    const column = box(.11, 1, .13, 0, 1.85, trackZ, rail, carriage);
    const wrist = new T.Group();
    scene.add(wrist);
    cylinder(.16, .13, .15, 0, .15, 0, darkSteel, wrist);
    box(.43, .09, .60, 0, .054, 0, cyan, wrist);
    const jaws = [-1, 1].map(side => box(.12, .27, .05, 0, -.112, side * .25, rail, wrist));
    const work = new T.Group();
    scene.add(work);
    box(part.length, part.height, part.width, 0, part.height / 2, 0,  mat(0xcbdde0, { metalness: .43 }), work);
    box(part.length * .69, .012, part.width * .56, 0, part.height + .008, 0, strongCyan, work);
    for (const x of [-.37, .37]) cylinder(.06, .06, .016, x, part.height + .012, 0, darkSteel, work);
    const path = Array.from({ length: 23 }, (_, index) => box(.095, .020, .022,
      lerp(sourceX, targetX, index / 22), 1, trackZ + .38, aqua));
    const stopBeacon = cylinder(.09, .09, .15, 0, 0, 0, red);
    stopBeacon.visible = false;
    return {
      camera: { target: [0, 1.66, .13], distance: 17, yaw: .35, pitch: .37, extent: 6.08, minWidth: 10.04 },
      update({ progress, result, scenario }) {
        const frame = motion(progress, result);
        const blockHeight = scenario.obstacle * mm;
        block.scale.y = blockHeight;
        block.position.y = blockHeight / 2;
        plate.position.y = blockHeight - .013;
        stripes.forEach(mark => { mark.position.y = blockHeight - .15; });
        receiver.rotation.y = Math.PI * scenario.slotYaw / 180;
        carriage.position.x = frame.x;
        work.position.set(frame.x, deck + frame.bottom, trackZ);
        work.rotation.y = frame.yaw;
        const wristHeight = deck + frame.bottom + frame.grip + part.height + .07;
        wrist.position.set(frame.x, wristHeight, trackZ);
        wrist.rotation.y = frame.yaw;
        jaws.forEach((jaw, index) => { jaw.position.z = (index === 0 ? -1 : 1) * (.265 + Math.min(.12, frame.grip)); });
        const columnBottom = wristHeight + .13;
        column.position.y = (3.22 + columnBottom) / 2;
        column.scale.y = Math.max(.035, 3.22 - columnBottom);
        path.forEach(point => { point.position.y = deck + result.lift * mm; });
        stopBeacon.visible = frame.stopped;
        stopBeacon.position.set(frame.x, deck + frame.bottom + .46, trackZ + .20);
        plate.material = frame.stopped && !result.clear ? red : lightYellow;
      }
    };
  }

  function draw(ctx, { width, height, progress, result, scenario }) {
    const frame = motion(progress, result);
    const factor = Math.min(width / 9.12, (height - 64) / 4.6);
    const sx = x => width / 2 + factor * x;
    const floor = height - 51;
    const sy = y => floor - y * factor;
    const box = (x, y, w, h, fill, border = '') => {
      ctx.fillStyle = fill;
      ctx.fillRect(sx(x - w / 2), sy(y + h), w * factor, h * factor);
      if (border) {
        ctx.strokeStyle = border;
        ctx.strokeRect(sx(x - w / 2), sy(y + h), w * factor, h * factor);
      }
    };
    const words = (text, x, y, size, fill = '#c3e4f1') => {
      ctx.fillStyle = fill;
      ctx.font = '700 ' + size + 'px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y);
    };
    const background = ctx.createLinearGradient(0, 0, 0, height);
    background.addColorStop(0, '#142e44');
    background.addColorStop(1, '#0b1726');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#95c3da23';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = sx(-4.5); x < sx(4.6); x += .5 * factor) {
      ctx.moveTo(x, sy(3.95)); ctx.lineTo(x, sy(0));
    }
    for (let y = .3; y < 3.9; y += .35) {
      ctx.moveTo(sx(-4.45), sy(y)); ctx.lineTo(sx(4.45), sy(y));
    }
    ctx.stroke();
    box(0, -.14, 8.70, .14, '#29455c');
    box(0, 3.40, 8.12, .22, '#567d97', '#93b7ce');
    for (const x of [-3.94, 3.94]) box(x, 0, .20, 3.42, '#476d87', '#7294ab');
    for (const x of [sourceX, targetX]) box(x, 0, 1.63, deck, '#246080', '#69bfd3');
    box(0, deck, blockWidth, scenario.obstacle * mm, '#af6c27', frame.stopped && !result.clear ? '#ff8c78' : '#ffd279');
    const yTop = deck + result.lift * mm;
    ctx.strokeStyle = '#81f0f8bc';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(sx(sourceX), sy(deck)); ctx.lineTo(sx(sourceX), sy(yTop));
    ctx.lineTo(sx(targetX), sy(yTop)); ctx.lineTo(sx(targetX), sy(deck));
    ctx.stroke();
    ctx.setLineDash([]);
    const projectedBody = part.length * Math.cos(frame.yaw) + part.width * Math.sin(frame.yaw);
    const wristY = deck + frame.bottom + frame.grip + part.height + .075;
    box(frame.x, wristY, .10, 3.4 - wristY, '#a8c5d0');
    box(frame.x, 3.24, .59, .29, '#387d9d', '#78d0e6');
    box(frame.x, wristY - .04, .39, .14, '#66aecd');
    box(frame.x, deck + frame.bottom, projectedBody, part.height, '#dfebed', '#85effa');
    const small = width < 520;
    words(frame.state, width / 2, 25, small ? 14 : 18, frame.stopped ? '#ff9c89' : '#92f0f6');
    words('取料', sx(sourceX), floor + 24, 13);
    words('挡块 ' + scenario.obstacle + ' 毫米', width / 2, floor + 24, 13, '#ffcf80');
    words('放料 · ' + scenario.slotYaw + '°', sx(targetX), floor + 24, 13);
  }

  window.WeduCareerCases ||= {};
  window.WeduCareerCases.robot = {
    title: '搬运机器人，怎样越过挡块？',
    subject: '工业机器人技术应用', code: '660303', level: 'secondary-voc',
    description: '拖动回放，观察龙门搬运机器人的越障余量与放置姿态。更换挡块和料盘后重新验收。',
    sources: [{ label: '教育部工业机器人技术应用专业教学标准', url: 'https://hudong.moe.gov.cn/s78/A07/zcs_ztzl/2017_zt06/17zt06_bznr/bznr_zyjyzyjxbz/zyjyzyjxbz_zz/zz_zbzzdl/zbzzdl_zdhl/202502/P020250207448108562209.pdf' }],
    note: '简化龙门工位演示水平移动、竖直抬升和腕部旋转。抬升指工件底面相对取料面的高度。20 毫米是本工单的模拟净空标准。',
    controls: [
      { key: 'lift', label: '工件底面抬升', type: 'range', min: 50, max: 190, step: 5, unit: '毫米' },
      { key: 'yaw', label: '放置方向', type: 'select', options: [{ value: 0, label: '0° · 平行搬运方向' }, { value: 90, label: '90° · 垂直搬运方向' }] }
    ],
    scenarios: tasks, duration: 7, simulate, draw, createScene
  };
})();

(() => {
  'use strict';

  const duration = 11;
  const filters = [
    { x: -2.37, name: 'A · 盐水', hue: 0x64deee, foreground: '#87def3' },
    { x: 2.37, name: 'B · 浑水（含砂）', hue: 0xf3b76a, foreground: '#f8c384' }
  ];
  const colours = { flow: '#81cee6', sodium: '#61e4fd', chloride: '#b8a2ff', sand: '#edaa60' };
  const clamp = (value) => Math.max(0, Math.min(1, value));
  const mix = (from, to, progress) => from + (to - from) * progress;
  const ease = (value) => value * value * (3 - 2 * value);
  const feedBottom = 4.02;
  const beakerBottom = .45;
  const funnelTop = 3.62;
  const funnelBottom = 2.42;
  const flowStart = 1.4;
  const flowEnd = 8.6;
  const feedDepth = .91;
  const settledDepth = feedDepth * (.823 / .883) ** 2;
  const particleCount = 26;
  const dropletCount = 6;
  const feedsRemaining = (time) => 1 - clamp((time - flowStart) / (flowEnd - flowStart));
  const filtrateVolume = (time) => clamp((time - 3.0) / (duration - 3.2));
  const direction = (index) => index * 2.399963;

  function dropletHeight(time, index) {
    const age = time - (2.67 + index * .18);
    if (age < 0 || time >= 9.95) return null;
    const surface = beakerBottom + .08 + filtrateVolume(time) * settledDepth;
    return mix(1.96, surface, (age % 1.06) / 1.06);
  }

  // 同一粒子的路径由时间唯一确定，拖动或倒看会得到同一位置。
  function particlePosition(index, type, time) {
    const angle = direction(index);
    const radius = .16 + (index * 13 % 19) / 31;
    const sx = Math.cos(angle) * radius;
    const sz = Math.sin(angle) * radius;
    const start = flowStart + (index % 22) * .28;
    const age = time - start;
    const layer = .15 + (index * 11 % 17) / 25;
    const inputY = (at) => feedBottom + .06 + layer * feedsRemaining(at);
    if (age < 0) {
      return [sx, inputY(time), sz];
    }
    if (age < .66) {
      const ratio = ease(age / .66);
      return [
        mix(sx, .15 * Math.sin(angle), ratio),
        mix(inputY(start), funnelTop - .05, ratio),
        mix(sz, .15 * Math.cos(angle), ratio)
      ];
    }
    if (type === 'sand') {
      const landX = sx * .60;
      const landZ = sz * .60;
      const depositHeight = Math.hypot(landX, landZ) * .89 + (index % 4) * .035;
      const ratio = ease(clamp((age - .66) / .86));
      return [
        mix(.15 * Math.sin(angle), landX, ratio),
        mix(funnelTop - .05, funnelBottom + .16 + depositHeight, ratio),
        mix(.15 * Math.cos(angle), landZ, ratio)
      ];
    }
    if (age < 2.04) {
      const ratio = (age - .66) / 1.38;
      return [
        .15 * Math.sin(angle) * (1 - ratio) + Math.sin(ratio * 7 + angle) * Math.sin(Math.PI * ratio) * .043,
        mix(funnelTop - .05, 2, ratio),
        .15 * Math.cos(angle) * (1 - ratio)
      ];
    }
    const ratio = ease(clamp((age - 2.04) / .98));
    const depth = .18 + (index * 7 % 15) / 21;
    return [
      sx * ratio,
      mix(2, beakerBottom + .065 + depth * settledDepth * filtrateVolume(time), ratio),
      mix(0, sz, ratio)
    ];
  }

  function createScene(T, scene) {
    const room = new T.Group();
    const floor = new T.Mesh(
      new T.PlaneGeometry(32, 28),
      new T.MeshStandardMaterial({ color: 0x142937, roughness: .88 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -.11;
    room.add(floor);
    scene.add(room, new T.HemisphereLight(0xc0e7fa, 0x304967, 2.18));
    const light = new T.DirectionalLight(0xd9f6ff, 3.05);
    light.position.set(-4, 9, 7);
    const rim = new T.DirectionalLight(0x65bdff, 2.6);
    rim.position.set(4, 5, -7);
    scene.add(light, rim);

    // 本地 Three 构建未导出 DoubleSide 枚举。
    const bothSides = 2;
    const softMetal = new T.MeshStandardMaterial({ color: 0x243845, metalness: .68, roughness: .33 });
    const steel = new T.MeshStandardMaterial({ color: 0x7994a1, metalness: .72, roughness: .38 });
    const white = new T.MeshStandardMaterial({ color: 0xd8c7a8, roughness: .78, side: bothSides, transparent: true, opacity: .53, depthWrite: false });
    const glass = new T.MeshStandardMaterial({ color: 0x9be5fa, metalness: .15, roughness: .19, transparent: true, opacity: .15, side: bothSides, depthWrite: false });
    const glassEdge = new T.MeshStandardMaterial({ color: 0xa3cfdb, metalness: .28, roughness: .28 });
    const paleWater = new T.MeshStandardMaterial({ color: 0x2184ac, roughness: .23, transparent: true, opacity: .32, depthWrite: false, side: bothSides });
    const cloudyWater = new T.MeshStandardMaterial({ color: 0x9d6138, roughness: .36, transparent: true, opacity: .41, depthWrite: false, side: bothSides });
    const streamMaterial = new T.MeshStandardMaterial({ color: 0x50badd, roughness: .24, transparent: true, opacity: .58, depthWrite: false });
    const mineral = new T.MeshStandardMaterial({ color: 0xe4a25f, roughness: .8, flatShading: true });
    const sodium = new T.MeshStandardMaterial({ color: 0x43cdf5, emissive: 0x147eaa, emissiveIntensity: .65, roughness: .29 });
    const chloride = new T.MeshStandardMaterial({ color: 0xa286fb, emissive: 0x6448c9, emissiveIntensity: .57, roughness: .29 });
    const unitCube = new T.BoxGeometry(1, 1, 1);
    const grid = new T.InstancedMesh(unitCube, new T.MeshStandardMaterial({ color: 0x224252 }), 62);
    const point = new T.Object3D();
    for (let index = 0; index < 31; index++) {
      point.position.set((index - 15) / 2, -.101, 0);
      point.scale.set(.014, .009, 15);
      point.updateMatrix();
      grid.setMatrixAt(index, point.matrix);
      point.position.set(0, -.101, (index - 15) / 2);
      point.scale.set(15, .009, .014);
      point.updateMatrix();
      grid.setMatrixAt(index + 31, point.matrix);
    }
    room.add(grid);
    const round = new T.CylinderGeometry(1, 1, 1, 48);
    const rimShape = new T.CylinderGeometry(1, 1, .034, 48, 1, true);
    const grain = new T.SphereGeometry(1, 6, 4);
    const ball = new T.SphereGeometry(1, 14, 9);
    const drop = new T.SphereGeometry(1, 12, 8);

    function mesh(parent, shape, material, x, y, z, sx = 1, sy = 1, sz = 1) {
      const element = new T.Mesh(shape, material);
      element.position.set(x, y, z);
      element.scale.set(sx, sy, sz);
      parent.add(element);
      return element;
    }

    function lip(parent, material, r, y, z = 0) {
      return mesh(parent, rimShape, material, 0, y, z, r, 1, r);
    }

    function beaker(parent, radius, bottom, height) {
      const shell = new T.CylinderGeometry(radius, radius, height, 48, 1, true);
      mesh(parent, shell, glass, 0, bottom + height / 2, 0);
      mesh(parent, round, glass, 0, bottom + .035, 0, radius, .07, radius);
      lip(parent, glassEdge, radius, bottom + height);
      lip(parent, glassEdge, radius, bottom);
      for (let tick = 1; tick <= 5; tick += 1) {
        const x = radius * .60;
        const z = radius * .817;
        const mark = mesh(parent, unitCube, glassEdge, x, bottom + height * tick / 6, z, tick % 2 ? .14 : .225, .012, .013);
        mark.rotation.y = Math.asin(.60);
      }
    }

    function channel(filter, index) {
      const group = new T.Group();
      group.position.x = filter.x;
      room.add(group);
      const status = new T.MeshStandardMaterial({ color: filter.hue, emissive: filter.hue, emissiveIntensity: .26, roughness: .45 });
      mesh(group, unitCube, softMetal, 0, .12, 0, 3.93, .40, 2.72);
      mesh(group, unitCube, steel, 0, .34, 0, 3.79, .075, 2.56);
      mesh(group, unitCube, status, 0, .14, 1.37, 3.18, .033, .035);
      for (const x of [-1.35, 1.35]) {
        mesh(group, round, softMetal, x, 1.99, -.72, .10, 3.31, .10);
        mesh(group, round, steel, x, .48, -.72, .23, .19, .23);
        mesh(group, round, steel, x, 3.52, -.72, .19, .12, .19);
      }
      mesh(group, unitCube, softMetal, 0, 3.53, -.73, 2.91, .15, .24);
      lip(group, steel, 1.13, 3.58);
      const height = funnelTop - funnelBottom;
      mesh(group, new T.CylinderGeometry(1.10, .17, height, 48, 1, true), glass, 0, funnelBottom + height / 2, 0);
      mesh(group, new T.CylinderGeometry(1.03, .13, height * .96, 48, 1, true), white, 0, funnelBottom + height / 2 + .037, 0);
      lip(group, glassEdge, 1.10, funnelTop);
      const feedStem = new T.CylinderGeometry(.094, .094, .37, 24, 1, true);
      mesh(group, feedStem, glass, 0, 3.84, 0);
      const stem = new T.CylinderGeometry(.137, .137, .43, 28, 1, true);
      mesh(group, stem, glass, 0, 2.205, 0);
      lip(group, glassEdge, .14, 1.99);
      beaker(group, .84, feedBottom, 1.02);
      beaker(group, .91, beakerBottom, 1.43);
      const feedLiquid = mesh(group, round, index ? cloudyWater : paleWater, 0, feedBottom, 0, .823, 1, .823);
      const filtrate = mesh(group, round, paleWater, 0, beakerBottom, 0, .883, 1, .883);
      const stream = mesh(group, round, streamMaterial, 0, 3.81, 0, .041, .42, .041);
      const drops = Array.from({ length: dropletCount }, () => mesh(group, drop, streamMaterial, 0, 2.03, 0, .058, .104, .058));
      const particles = Array.from({ length: particleCount }, (_, count) => {
        const size = index ? .067 + (count % 5) * .011 : count % 2 ? .055 : .074;
        const element = mesh(group, index ? grain : ball, index ? mineral : count % 2 ? sodium : chloride, 0, 0, 0, size, size, size);
        element.rotation.set(direction(count), count * .33, direction(count) * .9);
        return element;
      });
      return { feedLiquid, filtrate, stream, drops, particles };
    }

    const channels = filters.map(channel);
    const tags = filters.map((filter, index) => ({
      text: filter.name,
      position: () => [filter.x, 4.84, .12],
      visible: () => true,
      tone: index ? 'amber' : 'blue'
    }));
    tags.push(
      { text: '滤纸', position: () => [-.99, 3.21, .51], visible: (time) => time >= 2 && time < 8, tone: 'blue' },
      { text: '砂粒示意', position: () => [3.65, 2.76, .67], visible: (time) => time >= 4.1, tone: 'amber' },
      { text: 'Na⁺ / Cl⁻ 示意', position: () => [-2.37, .33, 1.45], visible: (time) => time >= 7.8, tone: 'blue' }
    );

    return {
      tags,
      update(time) {
        channels.forEach(({ feedLiquid, filtrate, stream, drops, particles }, side) => {
          const fill = feedsRemaining(time) * feedDepth;
          const collected = filtrateVolume(time) * settledDepth;
          feedLiquid.visible = fill > .006;
          feedLiquid.scale.y = fill;
          feedLiquid.position.y = feedBottom + .05 + fill / 2;
          filtrate.visible = collected > .006;
          filtrate.scale.y = collected;
          filtrate.position.y = beakerBottom + .05 + collected / 2;
          stream.visible = time >= flowStart && time < flowEnd;
          drops.forEach((element, index) => {
            const y = dropletHeight(time, index);
            element.visible = y !== null;
            if (y !== null) element.position.y = y;
          });
          particles.forEach((element, index) => {
            element.visible = time >= flowStart;
            element.position.set(...particlePosition(index, side ? 'sand' : 'ion', time));
          });
        });
      }
    };
  }

  function drawFallback(ctx, { width, height, time }) {
    const scale = Math.min(width / 10.20, height / 6.18);
    const x = (value) => width / 2 + value * scale;
    const y = (value) => height / 2 + (2.58 - value) * scale;
    const captions = (value, wx, wy, colour, size = 15) => {
      ctx.font = '700 ' + Math.max(11, Math.min(size, width / 23)) + 'px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = colour;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value, x(wx), y(wy));
    };
    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = 'round';
    filters.forEach((filter, side) => {
      const column = filter.x;
      const vessel = (radius, bottom, h, fill, tint) => {
        ctx.fillStyle = '#45607428';
        ctx.fillRect(x(column - radius), y(bottom + h), radius * 2 * scale, h * scale);
        ctx.fillStyle = tint;
        ctx.fillRect(x(column - radius), y(bottom + fill), 2 * radius * scale, fill * scale);
        ctx.strokeStyle = '#a1cbd4';
        ctx.lineWidth = Math.max(1, scale * .027);
        ctx.beginPath();
        ctx.moveTo(x(column - radius), y(bottom + h));
        ctx.lineTo(x(column - radius), y(bottom));
        ctx.lineTo(x(column + radius), y(bottom));
        ctx.lineTo(x(column + radius), y(bottom + h));
        ctx.stroke();
      };
      captions(filter.name, column, 5.34, filter.foreground);
      ctx.fillStyle = '#213b4e';
      ctx.fillRect(x(column - 1.81), y(.35), 3.62 * scale, .22 * scale);
      vessel(.84, feedBottom, 1.02, feedsRemaining(time) * feedDepth, side ? '#c391675c' : '#4bacca55');
      vessel(.91, beakerBottom, 1.43, filtrateVolume(time) * settledDepth, '#4bacca6b');
      ctx.beginPath();
      ctx.moveTo(x(column - 1.10), y(funnelTop));
      ctx.lineTo(x(column - .17), y(funnelBottom));
      ctx.lineTo(x(column - .13), y(1.98));
      ctx.lineTo(x(column + .13), y(1.98));
      ctx.lineTo(x(column + .17), y(funnelBottom));
      ctx.lineTo(x(column + 1.10), y(funnelTop));
      ctx.fillStyle = '#f3e2b847';
      ctx.fill();
      ctx.lineWidth = Math.max(1, scale * .035);
      ctx.strokeStyle = '#e5d3b0';
      ctx.stroke();
      if (time >= flowStart && time < flowEnd) {
        ctx.strokeStyle = colours.flow;
        ctx.beginPath();
        ctx.moveTo(x(column), y(feedBottom));
        ctx.lineTo(x(column), y(funnelTop));
        ctx.stroke();
      }
      ctx.fillStyle = colours.flow;
      for (let index = 0; index < dropletCount; index++) {
        const height = dropletHeight(time, index);
        if (height === null) continue;
        ctx.beginPath();
        ctx.ellipse(x(column), y(height), .038 * scale, .069 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (time >= flowStart) {
        for (let index = 0; index < particleCount; index++) {
          const [px, py] = particlePosition(index, side ? 'sand' : 'ion', time);
          ctx.fillStyle = side ? colours.sand : index % 2 ? colours.sodium : colours.chloride;
          ctx.beginPath();
          ctx.arc(x(column + px), y(py), Math.max(1.2, scale * (side ? .078 : .051)), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (time >= 4.1 && side) captions('棕点表示砂粒', column, .02, colours.sand, 13);
      if (time >= 7.8 && !side) captions('蓝紫点表示离子', column, .02, colours.sodium, 13);
    });
  }

  window.WeduAnimatedLesson = {
    title: '盐水和浑水，滤纸会留下什么？',
    subject: '初中 · 化学',
    duration,
    opening: '两套装置用同样的滤纸。一边倒入食盐已完全溶解的盐水，一边倒入含砂的浑水。',
    canvasLabel: '两套三维过滤装置。左侧倒入盐水，右侧倒入含砂的浑水，比较滤纸上下。',
    display: { target: [0, 2.51, 0], distance: 15, yaw: .17, pitch: .26, extent: 6.88, minWidth: 10.40 },
    prediction: {
      question: '过滤后，哪一边的滤纸上会有固体残留？',
      options: ['只有盐水一边', '只有浑水一边', '两边都有', '两边都没有'],
      answer: 1
    },
    observations: [
      {
        time: 4.8,
        label: '对比两张滤纸',
        prompt: '暂停看两张滤纸内侧。右边的棕色颗粒代表砂粒，注意它们停在哪里。',
        question: '哪一幕支持你的判断？',
        options: ['右边砂粒积在滤纸上，液体继续流下', '两边的固体都随液体流下', '左边滤纸上出现白色食盐晶体'],
        answer: 0,
        feedback: '右边可见砂粒积在滤纸上。这些砂粒悬浮在水中，大小超过模型中的滤孔。',
        retry: '看右边的滤纸尖部和下方杯子。砂粒集中在哪一处？'
      },
      {
        time: 10.7,
        label: '追踪盐的去向',
        prompt: '对照左边的滤纸和接液杯。蓝点、紫点分别表示钠离子和氯离子。',
        question: '左边滤液看起来清澈，动画中仍有什么？',
        options: ['可见的食盐晶体', '悬浮的砂粒', '已溶解食盐形成的钠离子和氯离子'],
        answer: 2,
        feedback: '模型里的离子随水通过滤纸，进入了滤液。实际观察时，溶解的食盐肉眼看不见。',
        retry: '从左边滤纸上方追踪蓝点与紫点。最后在哪个容器里能见到这些示意点？'
      }
    ],
    transfer: {
      question: '一杯水里同时有完全溶解的食盐和悬浮的砂粒。怎样分别得到砂和盐？',
      options: ['蒸发整杯水，只收集杯底的固体', '先过滤收集砂，再蒸发滤液获得盐', '反复用同样的滤纸过滤滤液，把盐留在纸上'],
      answer: 1,
      feedback: '第一次过滤把砂留在滤纸上，滤液中仍有盐。让滤液里的水蒸发，盐析出成为固体。',
      retry: '试着分别说出砂和盐在过滤后的去向，再选分别回收它们的办法。'
    },
    note: '动画放大了粒子，液体着色便于观察流向。本例的食盐完全溶解，砂粒大于所用滤纸的有效孔径。更细的颗粒可能通过滤纸。',
    sources: [
      { label: '英国皇家化学学会 · 分离盐和砂', url: 'https://edu.rsc.org/experiments/separating-sand-and-salt-by-filtering-and-evaporation/386.article' },
      { label: 'OpenStax · 食盐在水中的解离', url: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/2-4-inorganic-compounds-essential-to-human-functioning' }
    ],
    createScene,
    drawFallback
  };
})();

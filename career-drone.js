(() => {
  'use strict';

  const yard = { width: 660, height: 398, floorHeight: 38 };
  const landmarks = {
    dock: { x: 83, y: 328, code: '起', name: '起降区' },
    valve: { x: 176, y: 120, code: 'A', name: '阀门' },
    pump: { x: 500, y: 102, code: 'B', name: '泵房' },
    pool: { x: 582, y: 276, code: 'C', name: '水池' },
    bendA: { x: 222, y: 203 },
    bendB: { x: 425, y: 203 }
  };
  const buildings = [
    { x: 270, y: 60, w: 136, h: 94, altitude: 72, title: '高屋面', tone: '#4a5777' },
    { x: 497, y: 187, w: 57, h: 66, altitude: 41, title: '管廊', tone: '#364856' }
  ];
  const routes = {
    direct: {
      label: '直穿线', color: '#73dcf4',
      points: ['dock', 'valve', 'pump', 'pool', 'dock'], exposure: [.6, .4, .3, .42]
    },
    outer: {
      label: '绕行线', color: '#ffcb78',
      points: ['dock', 'valve', 'bendA', 'bendB', 'pump', 'pool', 'dock'], exposure: [.6, 1.2, 2.1, 1.4, .3, .42]
    }
  };
  const clearanceRequired = 12;
  const reserveRequired = 25;

  const tasks = [
    {
      title: '航单 A · 常风巡检',
      brief: '在虚拟园区按 A、B、C 的顺序巡检，然后返回起降区。两条候选路线都经过巡检点，直穿线会越过高屋面。',
      limits: '完整航线最低净空不少于 12 米。回到起降区后的预计剩余电量不少于 25%。',
      weather: .005,
      defaults: { route: 'direct', altitude: 80 },
      prediction: { question: '初始设定走直穿线，预演最值得先查哪一项？', options: ['能否跨过 72 米屋面并留足净空', '三个巡检点是否在同一条直线上', '三点是否都处在起降区'] },
      verification: {
        question: '绕行线为何能在较低设定高度下符合净空要求？',
        options: ['转弯后，飞行高度读数会自动增加', '它没有越过最高屋面，整条航线的最高障碍更低', '模型允许绕行时忽略净空'],
        answer: 1, feedback: '航线和高度共同决定净空。比较轨迹穿过的障碍，再核对回到起降区的剩余电量。',
        retry: '分别点两条路线，查看剖面中的屋面高度。'
      }
    },
    {
      title: '航单 B · 东行迎风',
      brief: '天气变化后，绕行线经过更长的开阔迎风段。沿用初始绕行方案，先预演再决定是否改线。',
      limits: '风修正用于虚拟耗电模型。仍须同时满足 12 米净空与返航余量 25%。',
      weather: .0476,
      defaults: { route: 'outer', altitude: 85 },
      prediction: { question: '沿用绕行线，哪项可能先不达标？', options: ['最低净空', '返航电量余量', '巡检点顺序'] },
      verification: {
        question: '这次改走直穿线以后，还需要同时核对什么？',
        options: ['路线变短后，已经无需核对其他指标', '只核对剩余电量，屋面会随天气降低', '既要看回到起降区的电量余量，也要看跨高屋面的净空'],
        answer: 2, feedback: '风变了，长绕行可能耗电过多。改走直穿线，还须把工况高度或路线调到净空达标。',
        retry: '把两条路线的返航余量与最低净空放在一起比较。'
      }
    }
  ];

  function intersect(a, b, rectangle) {
    let first = 0;
    let final = 1;
    for (const [axis, span] of [['x', 'w'], ['y', 'h']]) {
      const direction = b[axis] - a[axis];
      const min = rectangle[axis];
      const max = min + rectangle[span];
      if (direction === 0) {
        if (a[axis] < min || a[axis] > max) return null;
        continue;
      }
      const t0 = (min - a[axis]) / direction;
      const t1 = (max - a[axis]) / direction;
      first = Math.max(first, Math.min(t0, t1));
      final = Math.min(final, Math.max(t0, t1));
      if (first > final) return null;
    }
    return [first, final];
  }

  const plans = Object.fromEntries(Object.entries(routes).map(([id, route]) => {
    let distance = 0;
    const legs = [];
    const obstacles = [];
    for (let index = 1; index < route.points.length; index += 1) {
      const a = landmarks[route.points[index - 1]];
      const b = landmarks[route.points[index]];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const headwind = Math.max(0, b.x - a.x) * route.exposure[index - 1];
      legs.push({ a, b, length, start: distance, headwind });
      for (const zone of buildings) {
        const crossing = intersect(a, b, zone);
        if (crossing) obstacles.push({
          title: zone.title, altitude: zone.altitude,
          start: distance + length * crossing[0], end: distance + length * crossing[1]
        });
      }
      distance += length;
    }
    return [id, { ...route, legs, obstacles, distance }];
  }));

  function simulate({ inputs, scenario }) {
    const route = inputs.route;
    const altitude = Number(inputs.altitude);
    const plan = plans[route];
    const peak = Math.max(yard.floorHeight, ...plan.obstacles.map(zone => zone.altitude));
    const clearance = altitude - peak;
    const takeoffCost = 11 + altitude * .16;
    const windCost = scenario.weather * plan.legs.reduce((sum, leg) => sum + leg.headwind, 0);
    const reserve = 100 - takeoffCost - plan.distance * .027 - windCost;
    const clear = clearance >= clearanceRequired;
    const power = reserve >= reserveRequired;
    const conflict = plan.obstacles.find(zone => altitude - zone.altitude < clearanceRequired);
    const feedback = !clear && !power ? '净空与返航余量均不足。请从两项指标分别查原因。'
      : !clear ? '最低净空不足。观察移动点停在哪段，试着改线或调整仿真高度。'
      : !power ? '净空达标，完成巡检后的估算电量不足。比一比绕行与迎风段的耗电代价。'
      : '两项验收通过。记录估算余量、最低净空和所选路线，再换工况复验。';
    return {
      pass: clear && power, feedback, route, altitude, plan, reserve, clearance, conflict, takeoffCost, weather: scenario.weather,
      metrics: [
        { label: '巡检往返里程', value: Math.round(plan.distance) + ' 米' },
        { label: '附加风耗', value: windCost.toFixed(1) + ' 个百分点' },
        { label: '估算返航余量', value: reserve.toFixed(1) + '%', ok: power },
        { label: '最低净空', value: clearance + ' 米', ok: clear }
      ]
    };
  }

  function mapBounds(width, height) {
    const compact = width < 545;
    const upper = compact ? 33 : 52;
    const profile = compact ? 79 : 115;
    const available = Math.max(64, height - upper - profile - 11);
    const scale = Math.min((width - 29) / yard.width, available / yard.height);
    const actual = { width: yard.width * scale, height: yard.height * scale };
    return {
      scale, compact, x: (width - actual.width) / 2,
      y: upper + (available - actual.height) / 2, profile,
      width: actual.width, height: actual.height
    };
  }

  function distanceToSegment(x, y, leg) {
    const dx = leg.b.x - leg.a.x;
    const dy = leg.b.y - leg.a.y;
    const u = Math.max(0, Math.min(1, ((x - leg.a.x) * dx + (y - leg.a.y) * dy) / (leg.length * leg.length)));
    return Math.hypot(x - leg.a.x - u * dx, y - leg.a.y - u * dy);
  }

  function pick({ x, y, width, height, inputs }) {
    const map = mapBounds(width, height);
    if (y < map.y || y > map.y + map.height || x < map.x || x > map.x + map.width) return null;
    const worldX = (x - map.x) / map.scale;
    const worldY = (y - map.y) / map.scale;
    const opposite = inputs.route === 'direct' ? 'outer' : 'direct';
    const chosen = Math.min(...plans[inputs.route].legs.map(leg => distanceToSegment(worldX, worldY, leg)));
    const alternate = Math.min(...plans[opposite].legs.map(leg => distanceToSegment(worldX, worldY, leg)));
    return alternate < 19 / map.scale && alternate + 4 / map.scale < chosen ? { route: opposite } : null;
  }

  function trace(result, progress) {
    const { conflict, plan } = result;
    const distance = Math.min(progress * plan.distance, conflict ? Math.max(0, conflict.start - 6) : plan.distance);
    const legIndex = plan.legs.findIndex(leg => leg.start + leg.length >= distance - .0001);
    const leg = plan.legs[legIndex];
    const portion = (distance - leg.start) / leg.length;
    const paidWind = plan.legs.slice(0, legIndex).reduce((sum, earlier) => sum + earlier.headwind, 0) + portion * leg.headwind;
    const battery = 100 - result.takeoffCost - distance * .027 - result.weather * paidWind;
    return {
      distance, battery, portion, legIndex,
      x: leg.a.x + portion * (leg.b.x - leg.a.x), y: leg.a.y + portion * (leg.b.y - leg.a.y),
      direction: Math.atan2(leg.b.y - leg.a.y, leg.b.x - leg.a.x),
      stopped: Boolean(conflict && progress * plan.distance >= conflict.start - 6)
    };
  }

  function draw(ctx, { width, height, progress, result, inputs }) {
    const map = mapBounds(width, height);
    const sx = x => map.x + x * map.scale;
    const sy = y => map.y + y * map.scale;
    const active = trace(result, progress);
    const words = (text, x, y, size, color = '#bad8d6', align = 'left', weight = 500) => {
      ctx.textAlign = align;
      ctx.textBaseline = 'alphabetic';
      ctx.font = weight + ' ' + size + 'px "Microsoft YaHei", sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };
    const line = (x0, y0, x1, y1) => {
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    };
    const background = ctx.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, '#122b38');
    background.addColorStop(1, '#101d34');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    words('巡检任务 · 航线与高度', 13, map.compact ? 22 : 30, map.compact ? 14 : 20, '#e3f6f4', 'left', 700);
    words(progress > 0 ? '当前余量 ' + active.battery.toFixed(0) + '%' :
      result.weather > .02 ? '东行迎风模型' : '常风模型',
      width - 14, map.compact ? 22 : 30, map.compact ? 11 : 14, '#82e0ca', 'right', 700);

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(map.x, map.y, map.width, map.height, 8);
    ctx.clip();
    ctx.fillStyle = '#193743';
    ctx.fillRect(map.x, map.y, map.width, map.height);
    ctx.strokeStyle = '#b4e3e027';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= yard.width; x += 32) {
      ctx.moveTo(sx(x), sy(0)); ctx.lineTo(sx(x), sy(yard.height));
    }
    for (let y = 0; y <= yard.height; y += 32) {
      ctx.moveTo(sx(0), sy(y)); ctx.lineTo(sx(yard.width), sy(y));
    }
    ctx.stroke();
    const landscape = [
      [[0, 95], [76, 48], [167, 42], [212, 1], [0, 0]],
      [[455, 377], [524, 321], [627, 311], [660, 290], [660, 398], [466, 398]],
      [[252, 304], [302, 268], [394, 271], [451, 304], [410, 341], [285, 352]]
    ];
    ctx.fillStyle = '#254b4b';
    for (const polygon of landscape) {
      ctx.beginPath();
      for (const [x, y] of polygon) ctx.lineTo(sx(x), sy(y));
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#27506a';
    ctx.beginPath();
    ctx.roundRect(sx(550), sy(256), 61 * map.scale, 54 * map.scale, 9 * map.scale);
    ctx.fill();
    for (const zone of buildings) {
      const x = sx(zone.x), y = sy(zone.y);
      const w = zone.w * map.scale, h = zone.h * map.scale;
      ctx.fillStyle = '#0b2228bb';
      ctx.fillRect(x + 3, y + 4, w, h);
      ctx.fillStyle = zone.tone;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#bad0ec8c';
      ctx.strokeRect(x, y, w, h);
      ctx.strokeStyle = '#b9cad680';
      for (let strip = 8; strip < w; strip += Math.max(5, 11 * map.scale)) line(x + strip, y, x + strip, y + h);
      if (!map.compact || zone === buildings[0]) {
        words(zone.altitude + ' 米', x + w / 2, y + h / 2 + 5, map.compact ? 10 : 12, '#f6d49b', 'center', 700);
      }
    }
    const selected = result.plan;
    const rejected = plans[inputs.route === 'direct' ? 'outer' : 'direct'];
    ctx.lineWidth = map.compact ? 1.6 : 2.5;
    ctx.strokeStyle = rejected.color + 'a7';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    for (const key of rejected.points) ctx.lineTo(sx(landmarks[key].x), sy(landmarks[key].y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = selected.color;
    ctx.lineWidth = map.compact ? 1.6 : 3;
    ctx.beginPath();
    for (const key of selected.points) ctx.lineTo(sx(landmarks[key].x), sy(landmarks[key].y));
    ctx.stroke();
    if (result.weather > .02) {
      ctx.strokeStyle = '#bccfe8cb';
      ctx.lineWidth = 1;
      for (const y of [157, 228]) {
        for (const x of [350, 471, 572]) {
          line(sx(x + 24), sy(y), sx(x), sy(y));
          line(sx(x), sy(y), sx(x + 5), sy(y - 4));
          line(sx(x), sy(y), sx(x + 5), sy(y + 4));
        }
      }
    }
    for (const key of ['dock', 'valve', 'pump', 'pool']) {
      const point = landmarks[key];
      const x = sx(point.x), y = sy(point.y);
      const radius = map.compact ? 8 : 12;
      ctx.fillStyle = '#102b43';
      ctx.strokeStyle = '#92ebd9';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x, y, radius, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      words(point.code, x, y + 3.5, map.compact ? 9 : 12, '#f1fded', 'center', 700);
      words(point.name, x, y + radius + (map.compact ? 12 : 17), map.compact ? 10 : 13, '#cfebe8', 'center', 700);
    }
    if (progress > 0) {
      ctx.save();
      ctx.translate(sx(active.x), sy(active.y));
      ctx.rotate(active.direction);
      ctx.fillStyle = active.stopped ? '#ff885e' : '#d2fff1';
      ctx.strokeStyle = '#18384d';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    const chart = { x: 16, y: height - map.profile + 30, w: width - 32, h: map.profile - 49 };
    const zx = x => chart.x + (x / selected.distance) * chart.w;
    const zy = y => chart.y + chart.h - (y / 116) * chart.h;
    const lineY = height - map.profile + 17;
    words(selected.label + ' · 高度剖面', chart.x, lineY, map.compact ? 11 : 14, '#daeae9', 'left', 700);
    const caption = active.stopped ? '净空不足，预演停止' : progress ? '模型高度 ' + result.altitude + ' 米' : '可点虚线换路线';
    words(caption, width - 16, lineY, map.compact ? 10 : 12, active.stopped ? '#ffae94' : '#b0d4dc', 'right');
    ctx.fillStyle = '#1b3447';
    ctx.fillRect(chart.x, chart.y, chart.w, chart.h);
    ctx.fillStyle = '#34535b';
    ctx.fillRect(chart.x, zy(yard.floorHeight), chart.w, chart.y + chart.h - zy(yard.floorHeight));
    ctx.fillStyle = '#a9794e';
    for (const zone of selected.obstacles) ctx.fillRect(zx(zone.start), zy(zone.altitude), Math.max(1, zx(zone.end) - zx(zone.start)), chart.y + chart.h - zy(zone.altitude));
    ctx.strokeStyle = selected.color;
    ctx.lineWidth = 1.6;
    line(chart.x, zy(result.altitude), chart.x + chart.w, zy(result.altitude));
    if (progress > 0) {
      ctx.fillStyle = active.stopped ? '#ff885e' : '#d2fff1';
      ctx.beginPath(); ctx.arc(zx(active.distance), zy(result.altitude), 4, 0, Math.PI * 2); ctx.fill();
    }
    words('起飞', chart.x, height - 7, map.compact ? 9 : 11, '#a2b7c8');
    words('返航 ' + Math.round(selected.distance) + ' 米', width - 16, height - 7, map.compact ? 9 : 11, '#a2b7c8', 'right');
  }

  window.WeduCareerCases ||= {};
  window.WeduCareerCases.drone = {
    title: '园区巡检，哪条航线能飞回来？', subject: '无人机应用技术', code: '460609', level: 'vocational',
    description: '在可点选的园区航线图上切换路线，按高度剖面核查净空，用第二次风况复验返航余量。',
    sources: [{ label: '教育部无人机应用技术专业教学标准', url: 'https://www.moe.gov.cn/s78/A07/zcs_ztzl/2017_zt06/17zt06_bznr/bznr_zyjyzyjxbz/gdzyjy_zk/zk_zbzzdl/zbzzdl_hkzbl/202502/P020250207527168340391.pdf' }],
    note: '本案例是虚拟园区的教学预演，所有高度采用同一仿真基准，起降只发生在安全区。简化耗电按起飞与高度项、航段长度和迎风暴露累计。净空与余量仅为本题条件，实际作业按当地空域要求、设备手册和飞行规程执行。',
    controls: [
      { key: 'route', label: '航线', type: 'select', options: [{ value: 'direct', label: '直穿线 · 越过屋面' }, { value: 'outer', label: '绕行线 · 沿开放通道' }] },
      { key: 'altitude', label: '仿真高度', type: 'range', min: 60, max: 105, step: 5, unit: '米' }
    ],
    scenarios: tasks, duration: 8, simulate, draw, pick
  };
})();

(() => {
  'use strict';

  const stations = [
    ['receiving', '收货备料', '验收空瓶和饮品，登记同一生产批次。'],
    ['feed', '空瓶上料', '上料机将空瓶拉开间距，送到灌装位。'],
    ['fill', '灌装', '空瓶到位后灌装，完成才向下游移交。'],
    ['cap', '封盖', '旋盖头压下并旋紧瓶盖。卡瓶会暂停整条教学产线。'],
    ['inspect', '视觉质检', '检验合格的瓶继续装箱，异常瓶转入剔除支线并记录。'],
    ['pack', '装箱', '每凑齐 6 瓶合格品组为一箱，保存箱号和瓶号的对应关系。'],
    ['pallet', '码垛', '码垛机械臂将 4 箱合为一托，保留托盘与箱号的对应关系。'],
    ['warehouse', '入库', '托盘进入货架，登记库位并等待人工放行。'],
    ['dispatch', '出库', '人工放行后转入装车区，发运结束才计入交付。']
  ];
  const stationInfo = Object.fromEntries(stations.map(([id, name, description]) => [id, { name, description }]));
  const views = { overview: '全厂总览', line: '生产线近景', logistics: '仓储与发运' };
  const stationStates = { working: '运行中', paused: '暂停', fault: '故障', stored: '等待放行', waiting: '待机', complete: '工单完成' };
  const metrics = ['admitted', 'good', 'rejected', 'cartons', 'stored', 'shipped'];
  const orderMessages = {
    ready: '完成工单后，在「追溯」解释上料与发运数量的差额。',
    manual: '推进已暂停，工位保留当前进度。',
    step: '单步推进到下一条工序事件。',
    processing: '设备并行工作。可在「排障」模拟停机。',
    fault: '请在「排障」解除故障，再继续生产。',
    recovered: '故障已解除。继续生产或单步推进。',
    'awaiting-dispatch': '合格品已入库。点「放行并发运」完成交付。',
    'release-queued': '托盘已放行，正在进入发运流程。',
    shipped: '工单完成。打开「追溯」核对本批次的来源和去向。'
  };

  const byId = (id) => document.getElementById(id);
  const setText = (el, value) => { if (el.textContent !== value) el.textContent = value; };
  const target = byId('factory');
  const canvas = byId('factory-scene');
  const path = byId('station-path');
  const markers = byId('station-markers');
  const overviewButtons = [...document.querySelectorAll('[data-view]')];
  const faultButtons = [...document.querySelectorAll('[data-fault]')];
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const pathButtons = {};
  const markerButtons = {};
  const metricOutputs = {};
  const sim = window.createFactorySimulation({ targetPallets: 1, autoFault: false });
  let snapshot = sim.snapshot();
  let camera;
  let selected = 'receiving';
  let projectedStation = '';
  let recordsKey = '';
  let exerciseBroken = false;
  let pendingFault = '';
  let fullPending = false;
  let lastFrame = 0;

  for (const [index, [id, name]] of stations.entries()) {
    const number = String(index + 1).padStart(2, '0');
    const button = document.createElement('button');
    button.type = 'button';
    const indexLabel = document.createElement('span');
    indexLabel.className = 'station-number';
    indexLabel.textContent = number;
    button.append(indexLabel, document.createTextNode(name));
    button.addEventListener('click', () => selectStation(id));
    path.append(button);
    pathButtons[id] = button;

    const marker = document.createElement('button');
    marker.type = 'button';
    marker.className = 'marker';
    marker.hidden = true;
    marker.setAttribute('aria-label', name);
    const label = document.createElement('span');
    label.setAttribute('aria-hidden', 'true');
    label.textContent = number;
    marker.append(label);
    marker.addEventListener('click', () => selectStation(id));
    markers.append(marker);
    markerButtons[id] = marker;
  }
  for (const key of metrics) metricOutputs[key] = byId('kpi-' + key).firstChild;

  function selectStation(id, moveCamera = true) {
    if (!stationInfo[id]) return;
    selected = id;
    if (moveCamera && camera) {
      camera.focus(id);
      projectedStation = id;
      for (const button of overviewButtons) button.setAttribute('aria-pressed', 'false');
      setText(byId('scene-name'), stationInfo[id].name);
    }
    renderStation();
  }

  function renderStation() {
    const info = stationInfo[selected];
    const station = snapshot.stations.find(({ id }) => id === selected);
    if (!station) return;
    for (const item of snapshot.stations) {
      const active = String(item.id === selected);
      const pathButton = pathButtons[item.id];
      const marker = markerButtons[item.id];
      pathButton.setAttribute('aria-current', active === 'true' ? 'step' : 'false');
      marker.setAttribute('aria-pressed', active);
      pathButton.dataset.state = item.status;
      marker.dataset.state = item.status;
    }
    setText(byId('station-title'), info.name);
    setText(byId('station-description'), info.description);
    byId('station-state').dataset.state = station.status;
    setText(byId('station-state'), stationStates[station.status]);
    setText(byId('station-count'), `累计处理 ${station.throughput} ${station.unit}${station.queue ? ` · 排队 ${station.queue} ${station.unit}` : ''}`);
  }

  function setView(view) {
    if (!camera) return;
    projectedStation = '';
    camera.setView(view);
    for (const button of overviewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    setText(byId('scene-name'), views[view]);
  }

  function projectMarkers(positions) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    for (const [id, marker] of Object.entries(markerButtons)) {
      const position = positions[id];
      const visible = position?.visible && (!projectedStation || projectedStation === id || snapshot.fault?.station === id) &&
        position.x > 24 && position.x < width - 24 && position.y > 60 && position.y < height - 37;
      marker.hidden = !visible;
      if (visible) marker.style.transform = `translate(${Math.round(position.x - 22)}px,${Math.round(position.y - 22)}px)`;
    }
  }

  function useSceneFallback() {
    byId('scene').dataset.fallback = 'true';
    byId('scene-fallback').hidden = false;
    byId('gesture-hint').hidden = true;
    canvas.hidden = true;
    markers.hidden = true;
    setText(byId('scene-name'), '静态总览');
  }

  try {
    camera = window.createFactoryRenderer(canvas, { onSelect: selectStation, onProject: projectMarkers });
    if (!camera) useSceneFallback();
    canvas.addEventListener('webglcontextlost', () => {
      camera?.dispose();
      camera = undefined;
      useSceneFallback();
    }, { once: true });
  } catch (error) {
    console.warn('工厂场景进入静态显示', error);
    useSceneFallback();
  }
  for (const button of overviewButtons) button.addEventListener('click', () => setView(button.dataset.view));
  byId('zoom-in').addEventListener('click', () => camera?.zoom(1.23));
  byId('zoom-out').addEventListener('click', () => camera?.zoom(1 / 1.23));
  byId('reset-view').addEventListener('click', () => setView('overview'));
  canvas.addEventListener('keydown', event => {
    if (event.key === 'Home') setView('overview');
  });

  function clock(value) {
    const minutes = Math.floor(value / 60);
    const seconds = Math.floor(value % 60);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function markStatus() {
    const { status, statusReason, inventory } = snapshot;
    const waiting = statusReason === 'awaiting-dispatch';
    let label = { running: '生产中', fault: '故障停机', complete: '已完成', paused: '已暂停' }[status];
    if (statusReason === 'ready') label = '待开工';
    if (waiting) label = '等待出库';
    if (status === 'running' && inventory.releasedPallets.length) label = '发运中';
    byId('system-status').dataset.state = waiting ? 'waiting' : status;
    setText(byId('system-status'), label);
  }

  function renderTrace() {
    const { events, eventCount, balance, inventory, order } = snapshot;
    setText(byId('balance'), `${order.lotId} · 数量核对 ${balance.total} / ${balance.admitted} 瓶${balance.ok ? '，相符' : '，请检查'}`);
    byId('batch-check').hidden = snapshot.status !== 'complete';
    const key = `${eventCount}/${events.at(-1)?.text}`;
    if (key === recordsKey) return;
    recordsKey = key;
    const pallets = [
      ...inventory.storedPallets.map(pallet => [pallet, '在库 ' + pallet.location]),
      ...inventory.releasedPallets.map(pallet => [pallet, '发运中']),
      ...inventory.shipments.map(pallet => [pallet, '已发运'])
    ];
    byId('pallet-trace').hidden = pallets.length === 0;
    setText(byId('pallet-summary'), `查看 ${pallets.length} 托的来源`);
    byId('pallet-records').replaceChildren(...pallets.map(([pallet, status]) => {
      const record = document.createElement('div');
      const heading = document.createElement('strong');
      heading.textContent = `${pallet.id} · ${status}`;
      const boxes = document.createElement('p');
      boxes.textContent = `箱号：${pallet.sourceIds.join('、')}`;
      const bottles = document.createElement('p');
      bottles.textContent = `${pallet.bottleCount} 瓶：${pallet.bottleIds.join('、')}`;
      record.append(heading, boxes, bottles);
      return record;
    }));
    const eventList = byId('events');
    const recent = events.slice(-14).reverse();
    // Keep existing rows in place while appending new events.
    const previous = new Map([...eventList.children].map(row => [row.dataset.id, row]));
    const nextIds = new Set(recent.map(event => String(event.id)));
    for (const [id, row] of previous) if (!nextIds.has(id)) row.remove();
    for (const event of recent.slice().reverse()) {
      if (previous.has(String(event.id))) continue;
      const row = document.createElement('li');
      row.dataset.id = event.id;
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.level = event.level;
      const time = document.createElement('time');
      time.textContent = clock(event.time);
      const description = document.createElement('span');
      description.textContent = event.text;
      button.append(time, description);
      button.addEventListener('click', () => selectStation(event.station));
      row.append(button);
      eventList.prepend(row);
    }
  }

  function renderDashboard() {
    const { order, counts, status, statusReason, fault, inventory } = snapshot;
    markStatus();
    setText(byId('scene-clock'), clock(snapshot.clock));
    setText(byId('lot-id'), order.lotId);
    setText(byId('shipment-text'), `已发运 ${counts.shipped} / ${order.targetPallets} 托`);
    byId('shipment-meter').max = order.targetPallets;
    byId('shipment-meter').value = counts.shipped;
    byId('order-size').disabled = statusReason !== 'ready';
    byId('run').disabled = status === 'fault' || status === 'complete' || statusReason === 'awaiting-dispatch';
    byId('step').disabled = byId('run').disabled || status === 'running';
    setText(byId('run'), status === 'running' ? '暂停生产' : statusReason === 'ready' ? '开始生产' : '继续生产');
    byId('ship').disabled = counts.stored === 0 || status === 'fault';
    let note = orderMessages[statusReason] || '';
    if (status === 'running' && inventory.releasedPallets.length) note = '已放行的托盘正在发运。可切到「物流区」查看。';
    if (status === 'running' && counts.stored > 0 && !inventory.releasedPallets.length) note = `已有 ${counts.stored} 托入库，可人工放行。`;
    setText(byId('order-message'), note);
    const hasProduction = counts.inspected < order.targetBottles + counts.rejected;
    for (const button of faultButtons) button.disabled = status !== 'running' || !hasProduction || Boolean(pendingFault);
    byId('clear').disabled = !fault;
    byId('recover').disabled = status !== 'paused' || !exerciseBroken || statusReason === 'awaiting-dispatch';
    const faultNote = pendingFault ? `等待瓶子到达${stationInfo[pendingFault].name}工位。` : '等待演练';
    setText(byId('fault-message'), fault ? fault.text : exerciseBroken ? '故障已解除，可继续生产。' : faultNote);
    for (const key of metrics) {
      const node = metricOutputs[key];
      const value = `${counts[key]} `;
      if (node.nodeValue !== value) node.nodeValue = value;
    }
    renderStation();
    if (!byId('trace-panel').hidden) renderTrace();
  }

  function update() {
    snapshot = sim.snapshot();
    applyPendingFault();
    camera?.setSnapshot(snapshot);
    renderDashboard();
  }

  function selectTab(tab, focus = false) {
    for (const item of tabs) {
      const current = item === tab;
      item.setAttribute('aria-selected', String(current));
      item.tabIndex = current ? 0 : -1;
      byId(item.getAttribute('aria-controls')).hidden = !current;
    }
    if (focus) tab.focus();
    if (tab.id === 'tab-trace') renderTrace();
  }

  for (const [index, tab] of tabs.entries()) {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectTab(tabs[next], true);
    });
  }
  byId('run').addEventListener('click', () => {
    if (snapshot.status === 'running') sim.pause();
    else if (sim.start()) exerciseBroken = false;
    update();
  });
  byId('step').addEventListener('click', () => { sim.step(); update(); });
  byId('order-size').addEventListener('change', resetOrder);
  byId('reset').addEventListener('click', resetOrder);

  function resetOrder() {
    const targetPallets = Number(byId('order-size').value);
    sim.reset({ targetPallets });
    exerciseBroken = false;
    pendingFault = '';
    recordsKey = '';
    byId('events').replaceChildren();
    byId('pallet-trace').open = false;
    byId('batch-check').reset();
    setText(byId('batch-feedback'), '');
    setView('overview');
    selectStation('receiving', false);
    update();
  }

  byId('ship').addEventListener('click', () => {
    if (sim.dispatch()) {
      selectStation('dispatch');
      if (snapshot.status === 'paused') sim.start();
      update();
    }
  });
  for (const button of faultButtons) {
    button.addEventListener('click', () => {
      pendingFault = button.dataset.fault;
      selectStation(pendingFault);
      update();
    });
  }
  function applyPendingFault() {
    if (!pendingFault) return;
    const advancing = snapshot.status === 'running' || snapshot.statusReason === 'step';
    if (advancing && snapshot.items.some(item => item.stage === pendingFault && !item.waiting && !item.reject)) {
      if (sim.injectFault(pendingFault)) {
        pendingFault = '';
        snapshot = sim.snapshot();
      }
    } else if (snapshot.statusReason === 'awaiting-dispatch' || snapshot.status === 'complete') {
      pendingFault = '';
    }
  }
  byId('clear').addEventListener('click', () => {
    exerciseBroken = sim.clearFault();
    update();
  });
  byId('recover').addEventListener('click', () => {
    if (sim.start()) exerciseBroken = false;
    update();
  });

  byId('batch-check').addEventListener('submit', event => {
    event.preventDefault();
    if (snapshot.status !== 'complete') return;
    const issued = snapshot.inventory.shipments.reduce((total, pallet) => total + pallet.bottleCount, 0);
    const { admitted, rejected } = snapshot.counts;
    const selected = byId('batch-answer').value;
    setText(byId('batch-feedback'), selected === 'reject'
      ? `本批上料 ${admitted} 瓶，实际发出 ${issued} 瓶，差额 ${rejected} 瓶在质检时剔除。展开托盘来源，核对箱号和瓶号。`
      : '请在托盘来源核对已发出的瓶数，再看质检工位的剔除记录。');
  });

  byId('export').addEventListener('click', () => {
    const rows = [['批次', '仿真秒', '工位', '等级', '事件']];
    const levels = { info: '记录', success: '通过', warning: '异常', fault: '故障' };
    for (const event of sim.history()) rows.push([event.lotId, event.time.toFixed(3), stationInfo[event.station]?.name || '', levels[event.level], event.text]);
    const csv = rows.map(row => row.map(value => '"' + String(value).replaceAll('"', '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${snapshot.order.lotId}-生产记录.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  function fullscreenState() {
    const active = document.fullscreenElement === target || target.classList.contains('fullscreen-fallback');
    document.body.classList.toggle('has-fullscreen', active);
    document.querySelector('.site-header').inert = active;
    byId('fullscreen').setAttribute('aria-pressed', String(active));
    setText(byId('fullscreen').lastElementChild, active ? '退出全屏' : '全屏演示');
  }

  byId('fullscreen').addEventListener('click', async () => {
    if (fullPending) return;
    fullPending = true;
    try {
      if (target.classList.contains('fullscreen-fallback')) target.classList.remove('fullscreen-fallback');
      else if (document.fullscreenElement === target) await document.exitFullscreen();
      else {
        try {
          await target.requestFullscreen();
        } catch {
          target.classList.add('fullscreen-fallback');
          target.scrollTop = 0;
        }
      }
      fullscreenState();
    } finally {
      fullPending = false;
    }
  });
  document.addEventListener('fullscreenchange', fullscreenState);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && target.classList.contains('fullscreen-fallback')) {
      target.classList.remove('fullscreen-fallback');
      fullscreenState();
      byId('fullscreen').focus();
    }
  });

  function frame(now) {
    const elapsed = lastFrame ? Math.min((now - lastFrame) / 1000, .083) : 0;
    lastFrame = now;
    if (snapshot.status === 'running' && sim.tick(elapsed * Number(byId('speed').value))) {
      const oldSnapshot = snapshot;
      snapshot = sim.snapshot();
      applyPendingFault();
      camera?.setSnapshot(snapshot);
      if (snapshot.eventCount !== oldSnapshot.eventCount || snapshot.status !== oldSnapshot.status ||
          Math.floor(snapshot.clock) !== Math.floor(oldSnapshot.clock)) renderDashboard();
    }
    requestAnimationFrame(frame);
  }
  update();
  requestAnimationFrame(frame);
})();

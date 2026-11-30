(function (global) {
  'use strict';

  const BOTTLES_PER_CASE = 6;
  const CASES_PER_PALLET = 4;
  const BOTTLES_PER_PALLET = BOTTLES_PER_CASE * CASES_PER_PALLET;
  const AUTO_STOP_AT_BOTTLE = 12;
  const MAX_UNINSPECTED = 9;
  const REJECT_TRANSIT = 740;
  const MAX_RECENT_EVENTS = 150;

  // 这些时间仅供课堂仿真。各工位可并行工作，步进按完成事件排序。
  const stationSpecs = [
    { id: 'receiving', label: '来料验收', duration: 950, unit: '瓶' },
    { id: 'feed', label: '送瓶', duration: 1130, unit: '瓶' },
    { id: 'fill', label: '灌装', duration: 1660, unit: '瓶' },
    { id: 'cap', label: '旋盖', duration: 1190, unit: '瓶' },
    { id: 'inspect', label: '质量检验', duration: 1270, unit: '瓶' },
    { id: 'pack', label: '装箱', duration: 1820, unit: '箱' },
    { id: 'pallet', label: '码托', duration: 2090, unit: '托' },
    { id: 'warehouse', label: '入库', duration: 1540, unit: '托' },
    { id: 'dispatch', label: '发运', duration: 1830, unit: '托' }
  ];
  const upstream = stationSpecs.slice(0, 5).map(({ id }) => id);
  const transitions = { receiving: 'feed', feed: 'fill', fill: 'cap', cap: 'inspect', pack: 'pallet', pallet: 'warehouse' };
  const finishText = {
    receiving: (item) => `空瓶 ${item.id} 验收入线。`,
    feed: (item) => `空瓶 ${item.id} 送至灌装工位。`,
    fill: (item) => `${item.id} 已灌装，扣减 1 份合格饮料。`,
    cap: (item) => `${item.id} 已完成旋盖，转入待检。`,
    pack: (item) => `${item.id} 完成装箱，含 ${item.bottleCount} 瓶合格品。`,
    pallet: (item) => `${item.id} 完成码托，含 ${item.sourceIds.length} 箱。`
  };
  const faultText = {
    cap: '模拟旋盖工位卡停，产线暂停。',
    inspect: '模拟质检信号中断，产线暂停。'
  };

  const seconds = (milliseconds) => Math.round(milliseconds) / 1000;
  const serialize = (prefix, index, digits = 3) => `${prefix}${String(index).padStart(digits, '0')}`;
  const countBottles = (items) => items.reduce((sum, item) => sum + item.bottleCount, 0);

  function optionsFor(input) {
    const count = Number(input.targetPallets);
    const interval = Number(input.rejectEvery);
    return {
      targetPallets: Number.isInteger(count) ? Math.max(1, Math.min(8, count)) : 2,
      autoFault: input.autoFault !== false,
      rejectEvery: interval === 0 ? 0 : Number.isInteger(interval) && interval >= 2 ? interval : 17
    };
  }

  function copyItem(item) {
    const copy = { id: item.id, type: item.type, lotId: item.lotId, bottleCount: item.bottleCount };
    if (item.sourceIds) copy.sourceIds = [...item.sourceIds];
    if (item.bottleIds) copy.bottleIds = [...item.bottleIds];
    if (item.location) copy.location = item.location;
    if ('storedAt' in item) copy.storedAt = item.storedAt;
    if ('releasedAt' in item) copy.releasedAt = item.releasedAt;
    if ('shippedAt' in item) copy.shippedAt = item.shippedAt;
    return copy;
  }

  function createFactorySimulation(options = {}) {
    let settings = optionsFor(options);
    let state;

    function log(station, text, level = 'info') {
      const event = { id: ++state.eventId, time: seconds(state.clock), station, text, level, lotId: state.order.lotId };
      state.events.push(event);
    }

    function initialize() {
      const targetBottles = settings.targetPallets * BOTTLES_PER_PALLET;
      const plannedRejects = settings.rejectEvery ? Math.floor((targetBottles - 1) / (settings.rejectEvery - 1)) : 0;
      state = {
        clock: 0,
        status: 'paused',
        statusReason: 'ready',
        order: { id: '订单 001', lotId: 'LOT-001', targetPallets: settings.targetPallets, targetBottles, bottlesPerCase: BOTTLES_PER_CASE, casesPerPallet: CASES_PER_PALLET },
        supply: targetBottles + plannedRejects,
        started: false,
        throughput: Object.fromEntries(stationSpecs.map(({ id }) => [id, 0])),
        queues: Object.fromEntries(stationSpecs.map(({ id }) => [id, []])),
        jobs: Object.fromEntries(stationSpecs.map(({ id }) => [id, null])),
        admitted: 0,
        good: 0,
        rejected: 0,
        caseSerial: 0,
        palletSerial: 0,
        stored: [],
        shipped: [],
        rejectBranch: [],
        fault: null,
        autoStopUsed: false,
        eventId: 0,
        events: []
      };
      log('receiving', `训练订单已建立，目标 ${state.order.targetPallets} 托合格品。`);
    }

    function admitBottle() {
      const uninspected = state.admitted - state.throughput.inspect;
      if (state.good + uninspected >= state.order.targetBottles || uninspected >= MAX_UNINSPECTED || state.admitted >= state.supply) return null;
      const serial = ++state.admitted;
      return { id: serialize('B', serial), type: 'bottle', lotId: state.order.lotId, bottleCount: 1, serial };
    }

    function takePack() {
      const queue = state.queues.pack;
      if (queue.length < BOTTLES_PER_CASE) return null;
      const group = queue.splice(0, BOTTLES_PER_CASE);
      const ids = group.map(({ id }) => id);
      return { id: serialize('C', ++state.caseSerial), type: 'case', lotId: state.order.lotId, bottleCount: BOTTLES_PER_CASE, sourceIds: ids, bottleIds: ids };
    }

    function takePallet() {
      const queue = state.queues.pallet;
      if (queue.length < CASES_PER_PALLET) return null;
      const group = queue.splice(0, CASES_PER_PALLET);
      return {
        id: serialize('P', ++state.palletSerial), type: 'pallet', lotId: state.order.lotId, bottleCount: countBottles(group),
        sourceIds: group.map(({ id }) => id), bottleIds: group.flatMap(({ bottleIds }) => bottleIds)
      };
    }

    function schedule() {
      if (state.fault || state.status === 'complete') return;
      for (const { id, duration } of stationSpecs) {
        if (state.jobs[id]) continue;
        let item;
        if (id === 'receiving') item = admitBottle();
        else if (id === 'pack') item = takePack();
        else if (id === 'pallet') item = takePallet();
        else item = state.queues[id].shift();
        if (item) state.jobs[id] = { item, start: state.clock, due: state.clock + duration };
      }
    }

    function nextEvent() {
      const candidate = [];
      const cap = state.jobs.cap;
      if (settings.autoFault && !state.autoStopUsed && cap?.item.serial === AUTO_STOP_AT_BOTTLE) {
        candidate.push({ due: (cap.start + cap.due) / 2, kind: 'auto-stop', station: 'cap' });
      }
      for (const { id } of stationSpecs) {
        const job = state.jobs[id];
        if (job) candidate.push({ due: job.due, kind: 'done', station: id });
      }
      const reject = state.rejectBranch[0];
      if (reject) candidate.push({ due: reject.due, kind: 'scrap', station: 'inspect' });
      return candidate.reduce((earliest, current) => !earliest || current.due < earliest.due ? current : earliest, null);
    }

    function markFault(station) {
      state.fault = { station, text: faultText[station], time: seconds(state.clock) };
      state.status = 'fault';
      state.statusReason = 'fault';
      log(station, state.fault.text, 'fault');
    }

    function finishJob(station) {
      const { item } = state.jobs[station];
      state.jobs[station] = null;
      state.throughput[station]++;
      if (station === 'inspect') {
        const rejected = settings.rejectEvery && item.serial % settings.rejectEvery === 0;
        if (rejected) {
          state.rejected++;
          state.rejectBranch.push({ item, start: state.clock, due: state.clock + REJECT_TRANSIT });
          log(station, `${item.id} 出现模拟质量异常，已分拣到废品支线。`, 'warning');
        } else {
          state.good++;
          state.queues.pack.push(item);
          log(station, `${item.id} 检验合格，计入待装箱。`, 'success');
        }
      } else if (station === 'warehouse') {
        item.location = serialize('W-', state.throughput.warehouse, 2);
        item.storedAt = seconds(state.clock);
        state.stored.push(item);
        log(station, `${item.id} 已入库，库位 ${item.location}。`, 'success');
      } else if (station === 'dispatch') {
        item.shippedAt = seconds(state.clock);
        state.shipped.push(item);
        log(station, `${item.id} 发运完成。`, 'success');
      } else {
        state.queues[transitions[station]].push(item);
        log(station, finishText[station](item), station === 'pack' || station === 'pallet' ? 'success' : 'info');
      }
    }

    function settle() {
      if (state.fault) return;
      if (state.shipped.length === state.order.targetPallets) {
        if (state.status !== 'complete') log('dispatch', '目标托盘全部发运，订单已完成。', 'success');
        state.status = 'complete';
        state.statusReason = 'shipped';
        return;
      }
      if (!nextEvent() && state.stored.length) {
        if (state.statusReason !== 'awaiting-dispatch') log('warehouse', '当前托盘已入库，等待人工放行发运。');
        state.status = 'paused';
        state.statusReason = 'awaiting-dispatch';
      }
    }

    function advance(event) {
      state.clock = event.due;
      if (event.kind === 'auto-stop') {
        state.autoStopUsed = true;
        markFault(event.station);
        return;
      }
      if (event.kind === 'scrap') {
        const { item } = state.rejectBranch.shift();
        log('inspect', `${item.id} 退出产线，仅记入废品数。`, 'warning');
      } else {
        finishJob(event.station);
      }
      schedule();
      settle();
    }

    function beginBatch() {
      if (state.started) return;
      state.started = true;
      log('receiving', `验收通过。备齐 ${state.supply} 个空瓶和 ${state.supply} 份合格饮料，使用同一批号。`, 'success');
    }

    function start() {
      if (state.status !== 'paused') return false;
      beginBatch();
      schedule();
      if (!nextEvent()) {
        settle();
        return false;
      }
      state.status = 'running';
      state.statusReason = 'processing';
      log('receiving', '产线开始推进。');
      return true;
    }

    function pause() {
      if (state.status !== 'running') return false;
      state.status = 'paused';
      state.statusReason = 'manual';
      log('receiving', '暂停推进。各工位保留当前进度。');
      return true;
    }

    function tick(elapsedSeconds) {
      if (state.status !== 'running' || !Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return false;
      const limit = state.clock + elapsedSeconds * 1000;
      while (state.status === 'running') {
        const event = nextEvent();
        if (!event || event.due - limit > 1e-7) {
          state.clock = Math.max(state.clock, limit);
          break;
        }
        advance(event);
      }
      return true;
    }

    function step() {
      if (state.fault || state.status === 'complete') return false;
      beginBatch();
      schedule();
      const event = nextEvent();
      if (!event) {
        settle();
        return false;
      }
      state.status = 'paused';
      state.statusReason = 'step';
      advance(event);
      return true;
    }

    function injectFault(station = 'cap') {
      if (!Object.hasOwn(faultText, station) || state.fault || state.status === 'complete') return false;
      if (station === 'cap' && state.jobs.cap?.item.serial === AUTO_STOP_AT_BOTTLE) state.autoStopUsed = true;
      markFault(station);
      return true;
    }

    function clearFault() {
      if (!state.fault) return false;
      const { station } = state.fault;
      state.fault = null;
      state.status = 'paused';
      state.statusReason = 'recovered';
      log(station, '模拟故障已解除。请继续或单步推进。', 'success');
      return true;
    }

    function dispatch() {
      if (state.fault || state.status === 'complete' || !state.stored.length) return false;
      const item = state.stored.shift();
      item.releasedAt = seconds(state.clock);
      state.queues.dispatch.push(item);
      schedule();
      if (state.status === 'paused') state.statusReason = 'release-queued';
      log('dispatch', `${item.id} 已人工放行，等待完成发运。`);
      return true;
    }

    function activeOrQueued(key) {
      const job = state.jobs[key];
      return job ? [...state.queues[key], job.item] : state.queues[key];
    }

    function stationStatus(id) {
      if (state.fault?.station === id) return 'fault';
      if (state.status === 'complete') return 'complete';
      if (state.jobs[id]) return state.status === 'running' ? 'working' : 'paused';
      if (id === 'warehouse' && state.stored.length) return 'stored';
      return 'waiting';
    }

    function snapshot() {
      const counts = {
        admitted: state.admitted, filled: state.throughput.fill, capped: state.throughput.cap, inspected: state.throughput.inspect,
        rejected: state.rejected, good: state.good, cartons: state.throughput.pack, pallets: state.throughput.pallet,
        stored: state.stored.length, shipped: state.shipped.length
      };
      const balance = {
        admitted: state.admitted,
        uninspected: upstream.reduce((sum, station) => sum + countBottles(activeOrQueued(station)), 0),
        rejected: state.rejected,
        looseGood: countBottles(state.queues.pack),
        inCases: countBottles(activeOrQueued('pallet').filter(({ type }) => type === 'case')) + (state.jobs.pack?.item.bottleCount ?? 0),
        inPallets: countBottles(activeOrQueued('warehouse')) + (state.jobs.pallet?.item.bottleCount ?? 0),
        inWarehouse: countBottles(state.stored),
        inDispatch: countBottles(activeOrQueued('dispatch')),
        shipped: countBottles(state.shipped)
      };
      const countedGood = balance.looseGood + balance.inCases + balance.inPallets + balance.inWarehouse + balance.inDispatch + balance.shipped;
      balance.total = balance.uninspected + balance.rejected + countedGood;
      balance.ok = balance.total === state.admitted && countedGood === state.good && counts.inspected === state.good + state.rejected &&
        counts.inspected <= counts.capped && counts.capped <= counts.filled && counts.filled <= state.admitted;
      const inventory = {
        emptyBottles: state.supply - state.admitted,
        approvedDrinkPortions: state.supply - counts.filled,
        looseGood: balance.looseGood,
        storedPallets: state.stored.map(copyItem),
        releasedPallets: activeOrQueued('dispatch').map(copyItem),
        shipments: state.shipped.map(copyItem)
      };
      const stations = stationSpecs.map(({ id, label, unit }) => ({ id, label, throughput: state.throughput[id], unit, queue: state.queues[id].length, status: stationStatus(id) }));
      const items = [];
      function display(item, stage, progress, { reject = false, waiting = false, stored = false } = {}) {
        items.push({ ...copyItem(item), stage, progress, reject, waiting, stored });
      }
      for (const { id } of stationSpecs) {
        const job = state.jobs[id];
        if (job) display(job.item, id, Math.min(1, Math.max(0, (state.clock - job.start) / (job.due - job.start))));
        for (const item of state.queues[id]) display(item, id, 0, { waiting: true });
      }
      for (const job of state.rejectBranch) display(job.item, 'inspect', Math.min(1, (state.clock - job.start) / (job.due - job.start)), { reject: true });
      for (const item of state.stored) display(item, 'warehouse', 1, { stored: true });
      return {
        clock: seconds(state.clock), status: state.status, statusReason: state.statusReason, order: { ...state.order }, counts,
        stations, items, inventory, balance, fault: state.fault ? { ...state.fault } : null,
        events: state.events.slice(-MAX_RECENT_EVENTS).map((event) => ({ ...event })), eventCount: state.eventId
      };
    }

    function reset(nextOptions) {
      if (nextOptions) settings = optionsFor({ ...settings, ...nextOptions });
      initialize();
      return snapshot();
    }

    function history() {
      return state.events.map((event) => ({ ...event }));
    }

    initialize();
    return { start, pause, tick, step, reset, injectFault, clearFault, dispatch, snapshot, history };
  }

  global.createFactorySimulation = createFactorySimulation;
})(window);

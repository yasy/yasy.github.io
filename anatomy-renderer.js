(function (global) {
  'use strict';

  const palette = {
    heart: 0xad424c,
    'left-lung': 0xba7d94,
    'right-lung': 0xba7d94,
    liver: 0x9f593f,
    stomach: 0xc48d54,
    spleen: 0x744555,
    'left-kidney': 0x8f759d,
    'right-kidney': 0x8f759d
  };
  const coreKeys = ['heart', 'left-lung', 'right-lung', 'liver', 'left-kidney', 'right-kidney'];
  const contextColor = 0xa7b3c1;
  const viewAngles = { anterior: 0, posterior: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 };
  const initialView = { yaw: .12, pitch: .025, zoom: 1 };

  const littleEndian = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;

  function arrayFrom(encoded, ArrayType, reader) {
    const binary = atob(encoded);
    if (binary.length % 4) throw new Error('器官网格的二进制长度无效。');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    if (littleEndian) return new ArrayType(bytes.buffer);
    const view = new DataView(bytes.buffer);
    const values = new ArrayType(bytes.length / 4);
    for (let i = 0; i < values.length; i++) values[i] = view[reader](i * 4, true);
    return values;
  }

  function decodeMesh(key, pair) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some((value) => typeof value !== 'string')) {
      throw new Error(`缺少器官网格 ${key}。`);
    }
    const positions = arrayFrom(pair[0], Float32Array, 'getFloat32');
    const indices = arrayFrom(pair[1], Uint32Array, 'getUint32');
    if (positions.length < 9 || positions.length % 3 || indices.length < 3 || indices.length % 3) {
      throw new Error(`器官网格 ${key} 的顶点或三角面不完整。`);
    }
    if (indices.some((index) => index >= positions.length / 3)) throw new Error(`器官网格 ${key} 的索引超出顶点范围。`);
    return { key, positions, indices };
  }

  // 总览网格统一平移和等比缩放，解剖相对位置和比例不变。
  function normalizeMeshes(items, context = null) {
    const lower = [Infinity, Infinity, Infinity];
    const upper = [-Infinity, -Infinity, -Infinity];
    for (const { key, positions } of context ? [...items, context] : items) {
      for (let i = 0; i < positions.length; i++) {
        const coordinate = positions[i];
        if (!Number.isFinite(coordinate)) throw new Error(`器官网格 ${key} 的坐标无效。`);
        if (key === 'context') continue;
        const axis = i % 3;
        lower[axis] = Math.min(lower[axis], coordinate);
        upper[axis] = Math.max(upper[axis], coordinate);
      }
    }

    const sizes = upper.map((coordinate, axis) => coordinate - lower[axis]);
    if (sizes.some((size) => size <= 0)) throw new Error('器官网格不构成有效的三维范围。');
    const center = upper.map((coordinate, axis) => (coordinate + lower[axis]) / 2);
    const factor = 3.2 / Math.max(...sizes);
    for (const { positions } of context ? [...items, context] : items) {
      for (let i = 0; i < positions.length; i++) positions[i] = (positions[i] - center[i % 3]) * factor;
    }
    return sizes.map((size) => size * factor / 2);
  }

  function intersectsBox(ray, min, max) {
    let enter = 0;
    let exit = Infinity;
    for (const axis of ['x', 'y', 'z']) {
      const origin = ray.origin[axis];
      const direction = ray.direction[axis];
      if (Math.abs(direction) < 1e-9) {
        if (origin < min[axis] || origin > max[axis]) return false;
        continue;
      }
      const first = (min[axis] - origin) / direction;
      const last = (max[axis] - origin) / direction;
      enter = Math.max(enter, Math.min(first, last));
      exit = Math.min(exit, Math.max(first, last));
      if (enter > exit) return false;
    }
    return true;
  }

  // 用世界射线求与可见三角面的交点。返回相机到最靠前三角面的距离。
  function meshHit(ray, item) {
    const { min, max } = item.mesh.geometry.boundingBox;
    if (!intersectsBox(ray, min, max)) return Infinity;
    const { x: ox, y: oy, z: oz } = ray.origin;
    const { x: dx, y: dy, z: dz } = ray.direction;
    const { positions, indices } = item;
    let nearest = Infinity;
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
      const ax = positions[a], ay = positions[a + 1], az = positions[a + 2];
      const ux = positions[b] - ax, uy = positions[b + 1] - ay, uz = positions[b + 2] - az;
      const vx = positions[c] - ax, vy = positions[c + 1] - ay, vz = positions[c + 2] - az;
      const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx;
      const determinant = ux * px + uy * py + uz * pz;
      if (determinant <= 1e-10) continue;
      const sX = ox - ax, sY = oy - ay, sZ = oz - az;
      const u = (sX * px + sY * py + sZ * pz) / determinant;
      if (u < 0 || u > 1) continue;
      const qx = sY * uz - sZ * uy, qy = sZ * ux - sX * uz, qz = sX * uy - sY * ux;
      const v = (dx * qx + dy * qy + dz * qz) / determinant;
      if (v < 0 || u + v > 1) continue;
      const distance = (vx * qx + vy * qy + vz * qz) / determinant;
      if (distance > 0 && distance < nearest) nearest = distance;
    }
    return nearest;
  }

  function createAnatomyRenderer(canvas, { onPick, onProject } = {}) {
    const T = global.WeduGardenThree;
    if (!T || !canvas) throw new Error('三维渲染器不可用。');
    const sources = global.anatomyMeshes;
    const abdominalKey = sources?.spleen ? 'spleen' : 'stomach';
    const items = [...coreKeys, abdominalKey].map((key) => decodeMesh(key, sources?.[key]));
    let context = null;
    if (sources?.context) {
      try {
        const extra = decodeMesh('context', sources.context);
        if (extra.positions.some((coordinate) => !Number.isFinite(coordinate))) throw new Error('背景轮廓坐标无效。');
        context = extra;
      } catch (error) {
        console.warn('无法载入背景轮廓，继续显示器官。', error);
      }
    }
    const radii = normalizeMeshes(items, context);
    const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(34, 1, .08, 65);
    const target = new T.Vector3(0, 0, 0);
    const ambiance = new T.HemisphereLight(0xf5e2d9, 0x584b6b, 1.06);
    function directionLight(color, strength, x, y, z) {
      const light = new T.DirectionalLight(color, strength);
      light.position.set(x, y, z);
      scene.add(light);
      return light;
    }
    scene.add(ambiance);
    directionLight(0xffe7d8, 2.33, -4.2, 4, 3.6);
    directionLight(0xaed8dc, .63, 4.3, 1.7, 1.2);
    directionLight(0x8ec4cb, 1.51, 3.2, 2.1, -4.6);
    directionLight(0xf1d4df, 1.19, -2.6, 4.4, -3.9);
    const viewerFill = directionLight(0xffe7e3, .31, 0, 0, 5);

    function mountMesh(item) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position', new T.Float32BufferAttribute(item.positions, 3));
      geometry.setIndex(Array.from(item.indices));
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      const color = item === context ? contextColor : palette[item.key];
      const material = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .012, metalness: .025, roughness: .49 });
      item.mesh = new T.Mesh(geometry, material);
      item.anchor = geometry.boundingBox.getCenter(new T.Vector3());
      const { x, y, z } = geometry.boundingBox.getSize(new T.Vector3());
      item.radii = [x / 2, y / 2, z / 2];
      scene.add(item.mesh);
    }
    items.forEach(mountMesh);
    if (context) {
      mountMesh(context);
      Object.assign(context.mesh.material, { transparent: true, opacity: .17, depthWrite: false, roughness: .68 });
      context.mesh.visible = false;
    }

    const detailMeshes = new Map();
    function getDetail(key) {
      if (detailMeshes.has(key)) return detailMeshes.get(key);
      const pair = global.anatomyDetailMeshes?.[key];
      if (!pair) return null;
      let item = null;
      try {
        const detail = decodeMesh(key, pair);
        normalizeMeshes([detail]);
        mountMesh(detail);
        detail.mesh.visible = false;
        detail.detail = true;
        item = detail;
      } catch (error) {
        console.warn(`无法载入 ${key} 的精细网格，继续使用总览网格。`, error);
      }
      detailMeshes.set(key, item);
      return item;
    }

    const overviewView = { ...initialView };
    let view = overviewView;
    let focusItem = null;
    let visibleKeys = new Set(items.map(({ key }) => key));
    let selected = null;
    let dimOthers = false;
    let isolate = false;
    let queued = null;
    let disposed = false;
    let lastWidth = 0, lastHeight = 0, lastRatio = 0;
    const events = new AbortController();

    function queueDraw() {
      if (queued !== null || disposed) return;
      queued = requestAnimationFrame(draw);
    }

    function draw() {
      queued = null;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height || renderer.getContext().isContextLost()) return;
      const pixelRatio = Math.min(global.devicePixelRatio || 1, 1.65, Math.sqrt(2100000 / (width * height)));
      if (width !== lastWidth || height !== lastHeight || pixelRatio !== lastRatio) {
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
        lastWidth = width;
        lastHeight = height;
        lastRatio = pixelRatio;
      }
      // 总览和独立器官使用各自的取景范围，离开隔离时恢复总览相机。
      const center = focusItem?.anchor ?? target;
      const frameRadii = focusItem?.radii ?? radii;
      const aspect = width / height;
      const tangent = Math.tan(camera.fov * Math.PI / 360);
      const breadth = Math.hypot(frameRadii[0], frameRadii[2]);
      const distance = (Math.max(frameRadii[1], breadth / aspect) / tangent * 1.19 + breadth * .23) / view.zoom;
      const horizontal = Math.cos(view.pitch) * distance;
      camera.aspect = aspect;
      camera.position.set(Math.sin(view.yaw) * horizontal, Math.sin(view.pitch) * distance, Math.cos(view.yaw) * horizontal).add(center);
      camera.lookAt(center);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      viewerFill.position.copy(camera.position).sub(center);
      renderer.render(scene, camera);

      if (typeof onProject === 'function') {
        onProject(items.map((overview) => {
          const item = focusItem?.key === overview.key ? focusItem : overview;
          const isSelected = item.key === selected;
          let anchor = item.anchor.clone();
          if (isSelected && item.mesh.visible) {
            const direction = anchor.clone().sub(camera.position).normalize();
            const distanceToSurface = meshHit({ origin: camera.position, direction }, item);
            if (Number.isFinite(distanceToSurface)) anchor = direction.multiplyScalar(distanceToSurface).add(camera.position);
          }
          const projection = anchor.project(camera);
          return {
            key: item.key, x: (projection.x + 1) * width / 2, y: (1 - projection.y) * height / 2,
            depth: projection.z, selected: isSelected, detail: Boolean(item.detail),
            visible: item.mesh.visible && Math.abs(projection.x) <= 1 && Math.abs(projection.y) <= 1 && Math.abs(projection.z) <= 1
          };
        }));
      }
    }

    function refreshVisibility() {
      const next = isolate && visibleKeys.has(selected)
        ? getDetail(selected) ?? items.find((item) => item.key === selected)
        : null;
      if (focusItem !== next) {
        if (focusItem?.detail) focusItem.mesh.visible = false;
        focusItem = next;
        view = focusItem ? { ...overviewView, zoom: 1 } : overviewView;
      }
      for (const item of items) {
        const active = item.key === selected;
        const faded = Boolean(selected && dimOthers && !active);
        const material = item.mesh.material;
        item.mesh.visible = visibleKeys.has(item.key) && (!isolate || item === focusItem);
        if (material.transparent !== faded) {
          material.transparent = faded;
          material.depthWrite = !faded;
          material.needsUpdate = true;
        }
        material.opacity = faded ? .20 : 1;
        material.color.setHex(palette[item.key]).multiplyScalar(active ? 1.13 : faded ? .73 : 1);
        material.emissiveIntensity = active ? .068 : faded ? .009 : .012;
        material.roughness = active ? .44 : .49;
      }
      if (context) context.mesh.visible = visibleKeys.has('context') && !isolate;
      if (focusItem?.detail) focusItem.mesh.visible = true;
      queueDraw();
    }

    function setVisible(keys) {
      visibleKeys = new Set(keys);
      refreshVisibility();
    }

    function select(key, options = {}) {
      selected = items.some((item) => item.key === key) ? key : null;
      dimOthers = Boolean(selected && options.dim);
      isolate = Boolean(selected && options.isolate);
      refreshVisibility();
    }

    function setView(name) {
      if (!Object.hasOwn(viewAngles, name)) return;
      view.yaw = viewAngles[name];
      view.pitch = 0;
      queueDraw();
    }

    function resetView() {
      Object.assign(view, initialView);
      queueDraw();
    }

    function zoom(multiplier) {
      if (!Number.isFinite(multiplier) || multiplier <= 0) return;
      view.zoom = Math.max(.64, Math.min(2.25, view.zoom * multiplier));
      queueDraw();
    }

    function rotate(dx, dy) {
      view.yaw -= dx * .0105;
      view.pitch = Math.max(-1.36, Math.min(1.36, view.pitch + dy * .008));
      queueDraw();
    }

    function pick(clientX, clientY) {
      if (typeof onPick !== 'function' || !lastWidth || !lastHeight) return;
      const rect = canvas.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width * 2 - 1;
      const y = 1 - (clientY - rect.top) / rect.height * 2;
      const direction = new T.Vector3(x, y, .25).unproject(camera).sub(camera.position).normalize();
      const ray = { origin: camera.position, direction };
      let nearest = Infinity;
      let key = null;
      for (const item of focusItem ? [focusItem] : items) {
        if (!item.mesh.visible) continue;
        const distance = meshHit(ray, item);
        if (distance < nearest) {
          nearest = distance;
          key = item.key;
        }
      }
      if (key) onPick(key);
    }

    const pointers = new Map();
    let moved = false;
    let pinchDistance = 0;
    const pointerSpan = () => {
      if (pointers.size < 2) return 0;
      const [first, second] = pointers.values();
      return Math.hypot(first.x - second.x, first.y - second.y);
    };
    const listen = (type, handler, options = {}) => canvas.addEventListener(type, handler, { ...options, signal: events.signal });

    listen('pointerdown', (event) => {
      if (event.button !== 0) return;
      if (!pointers.size) moved = false;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, distance: 0 });
      canvas.setPointerCapture(event.pointerId);
      if (pointers.size >= 2) {
        moved = true;
        pinchDistance = pointerSpan();
      }
    });

    listen('pointermove', (event) => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, distance: previous.distance + Math.hypot(dx, dy) });
      if (pointers.size >= 2) {
        const span = pointerSpan();
        if (pinchDistance > 1 && span > 1) zoom(span / pinchDistance);
        pinchDistance = span;
      } else if (moved || pointers.get(event.pointerId).distance > 5) {
        moved = true;
        rotate(dx, dy);
      }
    });

    function finishPointer(event) {
      if (!pointers.has(event.pointerId)) return;
      const tapped = event.type === 'pointerup' && pointers.size === 1 && !moved;
      pointers.delete(event.pointerId);
      pinchDistance = pointerSpan();
      if (tapped) pick(event.clientX, event.clientY);
    }

    listen('pointerup', finishPointer);
    listen('pointercancel', finishPointer);
    listen('lostpointercapture', finishPointer);
    listen('wheel', (event) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      zoom(Math.exp(-event.deltaY * .0035));
    }, { passive: false });

    const arrows = { ArrowLeft: [19, 0], ArrowRight: [-19, 0], ArrowUp: [0, 17], ArrowDown: [0, -17] };
    listen('keydown', (event) => {
      if (Object.hasOwn(arrows, event.key)) rotate(...arrows[event.key]);
      else if (event.key === '+' || event.key === '=') zoom(1.14);
      else if (event.key === '-') zoom(1 / 1.14);
      else if (event.key === 'Home') resetView();
      else return;
      event.preventDefault();
    });

    listen('webglcontextrestored', queueDraw);
    const sizeObserver = new ResizeObserver(queueDraw);
    sizeObserver.observe(canvas);
    queueDraw();

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (queued !== null) cancelAnimationFrame(queued);
      events.abort();
      sizeObserver.disconnect();
      for (const { mesh } of [...items, context, ...detailMeshes.values()].filter(Boolean)) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      detailMeshes.clear();
      renderer.dispose();
    }

    return { setVisible, select, setView, resetView, zoom, dispose };
  }

  global.createAnatomyRenderer = createAnatomyRenderer;
})(window);

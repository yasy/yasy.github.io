(() => {
  'use strict';

  const sessionTypes = { vr: 'immersive-vr', ar: 'immersive-ar' };
  const guidance = {
    starting: '正在启动会话，请在设备上确认。',
    vr: '用手柄指向场景里的可操作标记并选择。',
    scanning: '缓慢移动手机，让定位环对准水平桌面或地面。',
    target: '已找到可放置的平面，点按将模型放在这里。',
    placed: '模型已放置，点按场景里的可操作标记。',
    ended: '已返回屏幕模式。',
    unsupported: '当前设备没有可用的 WebXR，可继续用屏幕操作。'
  };

  function transformOf(object) {
    return {
      position: object.position.clone(), quaternion: object.quaternion.clone(),
      scale: object.scale.clone(), visible: object.visible
    };
  }

  function restoreTransform(object, transform) {
    object.position.copy(transform.position);
    object.quaternion.copy(transform.quaternion);
    object.scale.copy(transform.scale);
    object.visible = transform.visible;
    object.updateMatrixWorld(true);
  }

  function makeReticle(T) {
    const coordinates = [];
    const segments = 48;
    const vertex = (angle, radius) => [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
    for (let step = 0; step < segments; step++) {
      const a = step * Math.PI * 2 / segments;
      const b = (step + 1) * Math.PI * 2 / segments;
      const inner = vertex(a, .105);
      const outer = vertex(a, .125);
      const nextInner = vertex(b, .105);
      const nextOuter = vertex(b, .125);
      coordinates.push(...inner, ...nextOuter, ...outer, ...inner, ...nextInner, ...nextOuter);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(coordinates, 3));
    geometry.computeVertexNormals();
    const material = new T.MeshStandardMaterial({
      color: 0x71fbd1, emissive: 0x2fe9a6, emissiveIntensity: .65,
      transparent: true, opacity: .96, depthWrite: false, toneMapped: false
    });
    const reticle = new T.Mesh(geometry, material);
    reticle.name = 'XR placement reticle';
    reticle.visible = false;
    return reticle;
  }

  function errorMessage(mode, error) {
    if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') {
      return '设备未授权或进入请求已取消。可继续用屏幕操作。';
    }
    if (error?.name === 'NotSupportedError') {
      return mode === 'ar' ? '此设备无法启动带平面检测的 AR。可继续用屏幕操作。' :
        '此设备无法启动带地面定位的 VR。可继续用屏幕操作。';
    }
    return '本次沉浸会话未能启动。可继续用屏幕操作或重试。';
  }

  window.createWeduXRSession = function createWeduXRSession({
    T, renderer, scene, camera, cameraRig, world, overlay, arScale = .18, arOffset = [0, 0, 0],
    getVRView = () => null, onState = () => {}, onChoose = () => {}
  }) {
    const manager = renderer.xr;
    const reticle = makeReticle(T);
    const pointerLength = 5.5;
    const pointerGeometry = new T.BoxGeometry(.008, .008, pointerLength);
    const pointerMaterial = new T.MeshStandardMaterial({
      color: 0x83dfff, emissive: 0x42cfff, emissiveIntensity: .7,
      transparent: true, opacity: .68, depthWrite: false, toneMapped: false
    });
    const pointers = Array.from({ length: 2 }, () => {
      const group = new T.Group();
      const beam = new T.Mesh(pointerGeometry, pointerMaterial);
      beam.position.z = -pointerLength / 2;
      group.add(beam);
      group.name = 'XR selection ray';
      group.visible = false;
      cameraRig.add(group);
      return group;
    });
    scene.add(reticle);

    const rayOrigin = new T.Vector3();
    const rayDirection = new T.Vector3();
    const surfaceNormal = new T.Vector3();
    const offset = new T.Vector3(...arOffset);
    let current = null;
    let disposed = false;
    let state = { mode: 'desktop', status: 'ended', message: '' };

    function notify(mode, status, message) {
      if (state.mode === mode && state.status === status && state.message === message) return;
      state = { mode, status, message };
      onState({ ...state });
    }

    async function probe() {
      const xr = navigator.xr;
      if (!window.isSecureContext || !manager || !xr?.isSessionSupported) return { vr: false, ar: false };
      async function available(type) {
        try { return Boolean(await xr.isSessionSupported(type)); }
        catch { return false; }
      }
      const [vr, ar] = await Promise.all([available(sessionTypes.vr), available(sessionTypes.ar)]);
      return { vr, ar };
    }

    function captureDesktop() {
      const size = renderer.getSize(new T.Vector3());
      return {
        world: transformOf(world), camera: transformOf(camera), rig: transformOf(cameraRig),
        cameraProjection: { fov: camera.fov, zoom: camera.zoom, aspect: camera.aspect },
        background: scene.background, clearAlpha: renderer.getClearAlpha(),
        pixelRatio: renderer.getPixelRatio(), width: size.x, height: size.y, enabled: manager.enabled
      };
    }

    function removeTracking(job) {
      if (job.hitSource) {
        try { job.hitSource.cancel(); } catch { /* Session end also cancels the source. */ }
        job.hitSource = null;
      }
      if (job.session) {
        job.session.removeEventListener('end', job.onEnd);
        job.session.removeEventListener('select', job.onSelect);
      }
      overlay?.removeEventListener('beforexrselect', preventOverlaySelection);
      reticle.visible = false;
      for (const pointer of pointers) pointer.visible = false;
    }

    function finish(job) {
      if (current !== job) return;
      removeTracking(job);
      if (job.saved) {
        const original = job.saved;
        scene.background = original.background;
        restoreTransform(world, original.world);
        restoreTransform(cameraRig, original.rig);
        restoreTransform(camera, original.camera);
        Object.assign(camera, original.cameraProjection);
        camera.updateProjectionMatrix();
        renderer.setClearAlpha(original.clearAlpha);
        manager.enabled = original.enabled;
        if (renderer.getPixelRatio() !== original.pixelRatio) renderer.setPixelRatio(original.pixelRatio);
        const size = renderer.getSize(new T.Vector3());
        if (size.x !== original.width || size.y !== original.height) renderer.setSize(original.width, original.height, false);
      }
      current = null;
      notify('desktop', job.failed ? 'error' : 'ended', job.failed || guidance.ended);
    }

    function setVRView(view) {
      if (current?.mode !== 'vr' || !current.saved || !view) return;
      const position = view.position || [0, 0, 0];
      cameraRig.position.set(...position);
      cameraRig.rotation.set(0, Number.isFinite(view.yaw) ? view.yaw : 0, 0);
      cameraRig.updateWorldMatrix(true, true);
    }

    function preventOverlaySelection(event) {
      if (event.target.closest?.('button, a, input, textarea, select, [role="button"], [data-no-xr-select]')) {
        event.preventDefault();
      }
    }

    function placeOnSurface(job) {
      if (!reticle.visible) return;
      const placementOffset = offset.clone().multiply(job.saved.world.scale).multiplyScalar(arScale)
        .applyQuaternion(job.saved.world.quaternion);
      world.position.copy(reticle.position).add(placementOffset);
      world.quaternion.copy(job.saved.world.quaternion);
      world.scale.copy(job.saved.world.scale).multiplyScalar(arScale);
      world.visible = true;
      world.updateMatrixWorld(true);
      job.placed = true;
      reticle.visible = false;
      notify('ar', 'placed', guidance.placed);
    }

    function select(job, event) {
      if (current !== job || !job.ready || job.nativeEnded || job.cancelled) return;
      if (job.mode === 'ar' && !job.placed) {
        placeOnSurface(job);
        return;
      }
      const referenceSpace = manager.getReferenceSpace();
      const target = event.inputSource?.targetRaySpace;
      if (!target || !referenceSpace) return;
      const pose = event.frame.getPose(target, referenceSpace);
      if (!pose) return;
      cameraRig.updateWorldMatrix(true, false);
      rayOrigin.copy(pose.transform.position).applyMatrix4(cameraRig.matrixWorld);
      rayDirection.set(0, 0, -1).applyQuaternion(pose.transform.orientation).transformDirection(cameraRig.matrixWorld);
      onChoose(rayOrigin.clone(), rayDirection.clone());
    }

    async function terminate(job) {
      if (job.session && !job.nativeEnded) {
        try { await job.session.end(); } catch { /* It may have ended between the state check and this call. */ }
      }
      finish(job);
    }

    async function enter(mode) {
      if (disposed || current || !Object.hasOwn(sessionTypes, mode)) return false;
      const xr = navigator.xr;
      if (!window.isSecureContext || !manager || !xr?.requestSession) {
        const message = window.isSecureContext ? guidance.unsupported : '请在支持的设备上打开 HTTPS 页面，再进入 VR 或 AR。';
        notify('desktop', 'error', message);
        return false;
      }

      const job = { mode, session: null, saved: null, hitSource: null, placed: false, ready: false, nativeEnded: false, cancelled: false };
      job.onEnd = () => {
        job.nativeEnded = true;
        queueMicrotask(() => finish(job));
      };
      job.onSelect = event => select(job, event);

      const options = mode === 'vr' ? { requiredFeatures: ['local-floor'] } :
        { requiredFeatures: ['local', 'hit-test'] };
      if (mode === 'ar' && overlay) {
        options.optionalFeatures = ['dom-overlay'];
        options.domOverlay = { root: overlay };
      }
      current = job;
      try {
        const opening = xr.requestSession(sessionTypes[mode], options);
        notify(mode, 'starting', guidance.starting);
        job.session = await opening;
        if (current !== job || job.cancelled) {
          if (current === job) await terminate(job);
          else await job.session.end().catch(() => {});
          return false;
        }
        job.session.addEventListener('end', job.onEnd, { once: true });
        job.session.addEventListener('select', job.onSelect);
        job.saved = captureDesktop();
        manager.enabled = true;
        manager.setReferenceSpaceType(mode === 'vr' ? 'local-floor' : 'local');
        camera.position.set(0, 0, 0);
        camera.quaternion.set(0, 0, 0, 1);
        if (mode === 'vr') {
          setVRView(getVRView() || { position: [0, 0, 0], yaw: 0 });
        } else {
          cameraRig.position.set(0, 0, 0);
          cameraRig.rotation.set(0, 0, 0);
          cameraRig.updateWorldMatrix(true, true);
          scene.background = null;
          renderer.setClearAlpha(0);
          world.visible = false;
          overlay?.addEventListener('beforexrselect', preventOverlaySelection);
        }
        await manager.setSession(job.session);
        if (current !== job || job.cancelled || job.nativeEnded) return false;
        if (mode === 'ar') {
          const viewer = await job.session.requestReferenceSpace('viewer');
          if (current !== job || job.cancelled || job.nativeEnded) return false;
          const hitSource = await job.session.requestHitTestSource({ space: viewer, entityTypes: ['plane'] });
          if (current !== job || job.cancelled || job.nativeEnded) {
            try { hitSource.cancel(); } catch { /* Already ended. */ }
            return false;
          }
          job.hitSource = hitSource;
        }
        job.ready = true;
        notify(mode, mode === 'ar' ? 'scanning' : 'running', mode === 'ar' ? guidance.scanning : guidance.vr);
        return true;
      } catch (error) {
        if (current === job && !job.nativeEnded && !job.cancelled) {
          job.failed = errorMessage(mode, error);
          await terminate(job);
        }
        return false;
      }
    }

    async function exit() {
      const job = current;
      if (!job || job.cancelled) return false;
      job.cancelled = true;
      await terminate(job);
      return true;
    }

    function updatePointers(frame, job, referenceSpace) {
      const tracked = Array.from(job.session.inputSources).filter(input => input.targetRayMode === 'tracked-pointer');
      pointers.forEach((pointer, index) => {
        const input = tracked[index];
        const pose = input ? frame.getPose(input.targetRaySpace, referenceSpace) : null;
        pointer.visible = Boolean(pose);
        if (!pose) return;
        pointer.position.copy(pose.transform.position);
        pointer.quaternion.copy(pose.transform.orientation);
      });
    }

    function update(frame) {
      const job = current;
      if (!frame || !job?.ready || job.cancelled || frame.session !== job.session) return;
      const referenceSpace = manager.getReferenceSpace();
      if (!referenceSpace) return;
      if (job.mode === 'vr') {
        updatePointers(frame, job, referenceSpace);
        return;
      }
      if (job.placed || !job.hitSource) return;
      let flatPose = null;
      for (const result of frame.getHitTestResults(job.hitSource)) {
        const pose = result.getPose(referenceSpace);
        if (!pose) continue;
        surfaceNormal.set(0, 1, 0).applyQuaternion(pose.transform.orientation);
        if (surfaceNormal.y >= .85) {
          flatPose = pose;
          break;
        }
      }
      reticle.visible = Boolean(flatPose);
      if (flatPose) {
        reticle.position.copy(flatPose.transform.position);
        reticle.position.y += .001;
        reticle.quaternion.copy(flatPose.transform.orientation);
      }
      notify('ar', 'scanning', flatPose ? guidance.target : guidance.scanning);
    }

    async function dispose() {
      if (disposed) return;
      disposed = true;
      await exit();
      scene.remove(reticle);
      reticle.geometry.dispose();
      reticle.material.dispose();
      for (const pointer of pointers) cameraRig.remove(pointer);
      pointerGeometry.dispose();
      pointerMaterial.dispose();
    }

    return { probe, enter, exit, update, setVRView, dispose, get mode() { return state.mode; } };
  };
})();


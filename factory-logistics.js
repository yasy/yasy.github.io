(function () {
  'use strict';

  window.addFactoryLogistics = function addFactoryLogistics(env) {
    const { T, world, mat, box, tube, sphere, beam, mark } = env;
    const logistics = new T.Group();
    logistics.name = '包装、码垛、仓储和发货';
    world.add(logistics);

    const steel = mat('#617d90', { metalness: .45, roughness: .43 });
    const silver = mat('#b4c8ca', { metalness: .58, roughness: .36 });
    const navy = mat('#223c54', { metalness: .23, roughness: .58 });
    const dark = mat('#172a35', { roughness: .8 });
    const rubber = mat('#0d2029', { roughness: .92 });
    const teal = mat('#16838a', { metalness: .31, roughness: .43 });
    const aqua = mat('#50c9c9', { emissive: '#16766a', emissiveIntensity: .19 });
    const safety = mat('#e9a13d', { roughness: .51 });
    const orange = mat('#ed8737', { metalness: .19, roughness: .39 });
    const light = mat('#ccf6e8', { emissive: '#76ffdd', emissiveIntensity: 1.12 });
    const signal = mat('#47daba', { emissive: '#41f9cf', emissiveIntensity: .42 });
    const armSignal = mat('#83dfdd', { emissive: '#63ffdc', emissiveIntensity: .38 });
    const cartons = [
      mat('#b8824e', { roughness: .91 }),
      mat('#d0a171', { roughness: .91 }),
      mat('#ac774c', { roughness: .91 })
    ];
    const tape = mat('#e7c39a', { roughness: .83 });
    const tag = mat('#e2eeeb', { roughness: .87 });
    const wood = mat('#93694c', { roughness: .9 });
    const glass = mat('#81d9db', {
      transparent: true, opacity: .23, depthWrite: false, side: T.DoubleSide,
      metalness: .1, roughness: .24
    });
    const wrap = mat('#a9d3c3', { transparent: true, opacity: .22, depthWrite: false });
    const floorPaint = mat('#e7ab54', { emissive: '#ad6221', emissiveIntensity: .1, roughness: .88 });
    const lanePaint = mat('#6fb2b5', { roughness: .88 });

    function group(parent, x, y, z) {
      const object = new T.Group();
      object.position.set(x, y, z);
      parent.add(object);
      return object;
    }

    const stockBins = new Map();
    function stock(material, x, y, z, width, height, depth) {
      if (!stockBins.has(material)) stockBins.set(material, []);
      stockBins.get(material).push([x, y, z, width, height, depth]);
    }

    function stockCarton(x, y, z, width, height, depth, colorIndex) {
      stock(cartons[colorIndex % cartons.length], x, y, z, width, height, depth);
      stock(tape, x, y + height / 2 + .001, z, width * .19, .015, depth * .98);
      stock(tag, x + width * .20, y, z + depth / 2 + .006, width * .22, height * .30, .016);
    }

    function stockPallet(x, y, z, width, depth) {
      for (const runner of [-.32, 0, .32]) stock(wood, x + runner * width, y + .055, z, .10, .11, depth);
      stock(wood, x, y + .135, z, width, .065, depth);
    }

    function packingPortal() {
      const object = group(logistics, 8, 0, 4);
      for (const x of [-1.58, 1.58]) {
        for (const z of [-1.2, 1.2]) {
          box(dark, x, .07, z, .44, .12, .40, object);
          box(steel, x, 1.54, z, .18, 2.97, .18, object);
          box(navy, x, .72, z, .23, 1.01, .21, object);
          box(safety, x, 1.27, z, .235, .10, .224, object);
        }
        box(steel, x, 3.08, 0, .23, .23, 2.58, object);
        box(navy, x, 2.77, 0, .13, .25, 2.25, object);
      }
      for (const z of [-1.20, 1.20]) {
        box(steel, 0, 3.07, z, 3.30, .19, .20, object);
        box(teal, 0, 3.26, z, 3.53, .27, .21, object);
        box(aqua, 0, 3.32, z + Math.sign(z) * .116, 2.45, .045, .019, object);
        box(glass, 0, 2.11, z, 2.96, 1.36, .045, object, { cast: false });
        box(silver, 0, 1.43, z, 3.03, .069, .071, object);
        for (const x of [-.50, .50]) box(steel, x, 2.10, z, .067, 1.38, .068, object);
      }
      box(glass, 0, 3.21, 0, 3.43, .064, 2.36, object, { cast: false });
      box(light, 0, 3.103, .74, 2.78, .034, .074, object, { cast: false });
      box(light, 0, 3.103, -.74, 2.78, .034, .074, object, { cast: false });
      box(dark, .92, 1.84, 1.335, .69, .44, .13, object);
      box(aqua, .92, 1.86, 1.414, .49, .23, .031, object, { cast: false });
      for (const x of [.76, .92, 1.08]) tube(signal, x, 1.687, 1.415, .034, .035, 'z', object);
      tube(steel, 1.31, 3.54, .94, .04, .34, 'y', object);
      tube(signal, 1.31, 3.73, .94, .085, .13, 'y', object);

      // Four visible press pads descend with the active carton.
      const press = group(object, 0, 2.53, 0);
      box(teal, 0, 0, 0, .96, .20, 1.13, press);
      for (const x of [-.32, .32]) {
        for (const z of [-.36, .36]) {
          tube(silver, x, -.21, z, .049, .34, 'y', press);
          tube(dark, x, -.41, z, .12, .075, 'y', press);
        }
      }
      for (const z of [-.44, .44]) tube(silver, 0, 2.88, z, .053, .72, 'y', object);

      // Flat blanks and a sample open carton occupy the side tray.
      box(navy, -.69, .73, 2.19, 1.94, .13, .83, object);
      for (const x of [-1.48, .12]) box(steel, x, .36, 2.19, .083, .69, .62, object);
      for (let i = 0; i < 4; i++) box(cartons[i % 3], -1.03, .824 + i * .047, 2.17, .66, .038, .48, object);
      const open = group(object, -.13, .80, 2.19);
      box(cartons[1], 0, .03, 0, .51, .06, .45, open);
      for (const x of [-.24, .24]) box(cartons[1], x, .22, 0, .043, .42, .45, open);
      for (const z of [-.21, .21]) {
        box(cartons[0], 0, .22, z, .49, .42, .049, open);
        const flap = box(cartons[1], 0, .49, z * 1.12, .50, .17, .035, open);
        flap.rotation.x = Math.sign(z) * -.57;
      }
      return press;
    }

    function palletizer() {
      const stand = group(logistics, 12.58, 0, 2.10);
      box(navy, 0, .10, 0, 1.27, .18, 1.27, stand);
      for (const x of [-.48, .48]) for (const z of [-.48, .48]) {
        tube(silver, x, .20, z, .060, .055, 'y', stand);
      }
      tube(steel, 0, .33, 0, .53, .29, 'y', stand);
      tube(teal, 0, .60, 0, .38, .38, 'y', stand);
      tube(dark, 0, .78, 0, .32, .092, 'y', stand);
      const base = sphere(orange, 0, .93, 0, .26, .25, .26, stand);
      const elbow = sphere(orange, 0, 0, 0, .225, .225, .225, stand);
      const wrist = sphere(teal, 0, 0, 0, .14, .15, .14, stand);
      const blockGeometry = new T.BoxGeometry(.25, 1, .29);
      const upperGeometry = new T.BoxGeometry(.17, 1, .23);
      const lowerArm = new T.Mesh(blockGeometry, orange);
      const upperArm = new T.Mesh(upperGeometry, safety);
      for (const arm of [lowerArm, upperArm]) {
        arm.castShadow = true;
        stand.add(arm);
      }
      const claw = group(stand, 0, 0, 0);
      box(navy, 0, -.11, 0, .59, .16, .48, claw);
      box(teal, 0, -.20, 0, .47, .10, .39, claw);
      box(armSignal, 0, -.11, .247, .29, .03, .02, claw, { cast: false });
      for (const z of [-.22, .22]) box(silver, 0, -.30, z, .56, .12, .06, claw);

      // The finished pallet stage has a low turntable and adjacent wrapping post.
      tube(dark, 14.15, .072, 5.21, .87, .13, 'y', logistics);
      tube(steel, 14.15, .145, 5.21, .82, .044, 'y', logistics);
      tube(teal, 14.15, .171, 5.21, .76, .026, 'y', logistics);
      box(navy, 15.37, .13, 6.16, .57, .25, .69, logistics);
      box(safety, 15.37, 1.38, 6.16, .20, 2.42, .26, logistics);
      box(steel, 15.29, 1.45, 6.16, .061, 2.11, .134, logistics);
      const film = group(logistics, 15.10, 1.12, 6.16);
      box(navy, .09, 0, 0, .27, .27, .31, film);
      tube(wrap, -.038, -.05, 0, .137, .40, 'y', film);
      box(dark, 15.56, 1.84, 6.16, .22, .36, .26, logistics);
      box(aqua, 15.67, 1.88, 6.16, .02, .17, .13, logistics, { cast: false });

      for (const x of [11.52, 13.98, 15.52]) {
        box(safety, x, .42, 6.61, .13, .80, .13, logistics);
        box(dark, x, .11, 6.61, .19, .18, .18, logistics);
      }
      box(safety, 13.53, .47, 6.61, 4.06, .075, .078, logistics);
      box(safety, 13.53, .75, 6.61, 4.06, .075, .078, logistics);

      const up = new T.Vector3(0, 1, 0);
      const delta = new T.Vector3();
      const joint = new T.Vector3();
      const grip = new T.Vector3();
      function orient(mesh, start, end) {
        delta.subVectors(end, start);
        mesh.position.copy(start).lerp(end, .5);
        mesh.scale.y = delta.length();
        mesh.quaternion.setFromUnitVectors(up, delta.normalize());
      }
      return function move(progress) {
        const across = Math.sin(Math.PI * progress) ** 2;
        const pick = Math.sin(2 * Math.PI * progress);
        joint.set(.29 + across * .43, 2.45 + pick * .15, .68 + across * .19);
        grip.set(.42 + across * 1.06, 1.83 + Math.abs(pick) * .52, 1.70 + across * 1.35);
        elbow.position.copy(joint);
        wrist.position.copy(grip);
        claw.position.copy(grip);
        orient(lowerArm, base.position, joint);
        orient(upperArm, joint, grip);
        film.position.y = 1.05 + across * .42;
      };
    }

    function warehouseRack(x, z, bays) {
      const width = 1.37;
      const length = bays * width;
      const low = x - length / 2;
      for (let column = 0; column <= bays; column++) {
        const px = low + column * width;
        for (const side of [-1, 1]) {
          const pz = z + side * .69;
          stock(teal, px, 2.18, pz, .115, 4.28, .115);
          stock(navy, px, .085, pz, .23, .15, .23);
          for (const y of [1.33, 2.74, 4.18]) stock(silver, px, y, pz, .155, .11, .152);
        }
        beam(steel, [px, 1.1, z - .67], [px, 2.13, z + .67], .024, logistics);
        beam(steel, [px, 2.54, z + .67], [px, 3.57, z - .67], .024, logistics);
      }
      const shelves = [.21, 1.56, 2.91];
      shelves.forEach((height, levelIndex) => {
        for (const side of [-1, 1]) stock(safety, x, height, z + side * .68, length, .14, .109);
        stock(steel, x, height + .042, z, length, .064, 1.29);
        for (let bay = 0; bay < bays; bay++) {
          const mid = low + (bay + .5) * width;
          if ((levelIndex + bay) % 5 === 3) continue;
          stockPallet(mid, height + .073, z, 1.04, 1.18);
          for (const pos of [-1, 1]) for (const row of [-1, 1]) {
            stockCarton(mid + pos * .254, height + .427, z + row * .257, .48, .46, .48, levelIndex + bay);
          }
          if ((levelIndex + bay) % 3 !== 1) {
            for (const pos of [-1, 1]) stockCarton(mid + pos * .254, height + .827, z + .119, .48, .34, .52, bay + 1);
          }
        }
      });
    }

    function forklift() {
      const object = group(logistics, 15.02, 0, 1.71);
      box(navy, 0, .25, .13, 1.09, .35, 1.62, object);
      box(orange, 0, .52, .47, 1.08, .49, .90, object);
      box(dark, 0, .67, -.20, .86, .23, .35, object);
      box(dark, 0, .86, .30, .47, .10, .45, object);
      box(dark, 0, 1.02, .46, .47, .36, .09, object);
      box(navy, 0, 1.87, .23, 1.05, .13, 1.21, object);
      for (const x of [-.46, .46]) {
        for (const z of [-.26, .72]) box(navy, x, 1.27, z, .085, 1.11, .085, object);
        for (const z of [-.54, .67]) {
          tube(rubber, x * 1.15, .245, z, .244, .22, 'x', object);
          tube(silver, x * 1.41, .245, z, .100, .026, 'x', object);
        }
      }
      for (const x of [-.28, .28]) {
        box(steel, x, 1.12, -.65, .091, 1.88, .121, object);
        box(silver, x, .25, -1.06, .11, .077, .84, object);
      }
      box(navy, 0, 1.99, -.65, .68, .15, .16, object);
      box(steel, 0, .40, -.68, .68, .102, .090, object);
      tube(aqua, .31, 1.99, .48, .074, .14, 'y', object);
      box(light, -.37, .66, -.36, .16, .10, .035, object, { cast: false });
      box(light, .37, .66, -.36, .16, .10, .035, object, { cast: false });
      return object;
    }

    function dispatchDock() {
      const z = -8.46;
      box(navy, 16.79, 3.89, z, 7.56, .49, .52, logistics);
      for (const x of [13.08, 16.69, 20.49]) {
        box(steel, x, 1.86, z, .36, 3.67, .49, logistics);
        box(dark, x, .36, z + .30, .42, .68, .11, logistics);
        box(safety, x, .72, z + .35, .45, .12, .07, logistics);
      }
      // The left bay is open. The adjacent shutter shows the next loading berth.
      box(dark, 14.9, 1.74, z - .64, 3.24, 3.25, .13, logistics);
      box(steel, 18.59, 1.83, z + .03, 3.49, 3.49, .16, logistics);
      for (let i = 0; i < 13; i++) stock(navy, 18.59, .24 + i * .25, z + .123, 3.47, .044, .032);
      for (const x of [14.89, 18.57]) {
        box(teal, x, 3.92, z + .285, 2.45, .25, .081, logistics);
        box(light, x, 3.59, z + .297, 2.02, .07, .065, logistics, { cast: false });
        box(steel, x, .08, z + .45, 3.01, .14, .94, logistics);
        for (const offset of [-1.61, 1.61]) {
          tube(safety, x + offset, .42, z + .89, .077, .80, 'y', logistics);
          tube(dark, x + offset, .07, z + .89, .123, .13, 'y', logistics);
        }
      }

      const truck = group(logistics, 18.32, 0, -5.86);
      truck.rotation.y = -Math.PI / 2;
      box(dark, 0, .32, .16, 1.24, .23, 3.81, truck);
      box(silver, 0, 1.18, .65, 1.63, 1.54, 2.60, truck);
      box(teal, 0, 1.08, -1.30, 1.46, 1.19, 1.19, truck);
      box(teal, 0, .65, -1.63, 1.52, .47, .55, truck);
      box(navy, 0, 1.31, -1.81, 1.18, .43, .085, truck);
      box(navy, 0, 1.23, 1.964, 1.52, 1.36, .047, truck);
      box(steel, 0, 1.20, 2.003, .052, 1.29, .042, truck);
      for (const x of [-.83, .83]) {
        box(teal, x, 1.06, .68, .046, .21, 2.59, truck);
        for (const z of [-1.36, 1.31, .79]) {
          tube(rubber, x * .79, .252, z, .254, .21, 'x', truck);
          tube(silver, x * .944, .252, z, .10, .029, 'x', truck);
        }
      }
      for (const x of [-.47, .47]) box(light, x, .69, -1.93, .23, .13, .048, truck, { cast: false });
    }

    const press = packingPortal();
    const movePalletizer = palletizer();
    warehouseRack(18.20, -1.98, 3);
    warehouseRack(18.20, -.25, 3);
    const vehicle = forklift();
    dispatchDock();

    for (const x of [13.79, 16.06]) box(floorPaint, x, .021, -1.54, .052, .017, 10.54, logistics, { cast: false });
    for (const z of [2.64, .84, -.96, -2.76, -4.56, -6.36]) {
      box(lanePaint, 14.93, .023, z, .083, .018, .48, logistics, { cast: false });
      beam(lanePaint, [14.93, .035, z - .31], [14.72, .035, z - .08], .025, logistics);
      beam(lanePaint, [14.93, .035, z - .31], [15.14, .035, z - .08], .025, logistics);
    }
    for (let index = 0; index < 11; index++) {
      box(index % 2 ? dark : safety, 13.73 + index * .228, .026, -7.71, .232, .021, .20, logistics, { cast: false });
    }
    const stockGeometry = new T.BoxGeometry(1, 1, 1);
    for (const [material, items] of stockBins) {
      const mesh = new T.InstancedMesh(stockGeometry, material, items.length);
      const transform = new T.Object3D();
      items.forEach(([x, y, z, width, height, depth], index) => {
        transform.position.set(x, y, z);
        transform.scale.set(width, height, depth);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      logistics.add(mesh);
    }
    stockBins.clear();

    mark('pack', { x: 8, y: 3.96, z: 4 });
    mark('pallet', { x: 13, y: 3.42, z: 4 });
    mark('warehouse', { x: 15, y: 4.55, z: -2 });
    mark('dispatch', { x: 15, y: 4.43, z: -8 });

    function stageProgress(items, stage) {
      const item = items.find(candidate => candidate.stage === stage && !candidate.waiting && !candidate.stored);
      return item ? Math.min(1, Math.max(0, Number(item.progress) || 0)) : 0;
    }

    movePalletizer(0);
    return function updateLogistics(snapshot) {
      const items = Array.isArray(snapshot?.items) ? snapshot.items : [];
      const packing = stageProgress(items, 'pack');
      const palletizing = stageProgress(items, 'pallet');
      const warehousing = stageProgress(items, 'warehouse');
      press.position.y = 2.53 - Math.sin(Math.PI * packing) * .72;
      press.position.x = -.24 + packing * .49;
      signal.emissiveIntensity = packing > 0 ? .92 : .42;
      armSignal.emissiveIntensity = palletizing > 0 ? .85 : .38;
      movePalletizer(palletizing);
      vehicle.position.z = 1.71 - warehousing * 2.69;
    };
  };
})();

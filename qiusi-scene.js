(function () {
  'use strict';

  window.createQiusiScene = function createQiusiScene(canvas, onProject) {
    const T = window.WeduGardenThree;
    if (!T) throw new Error('找不到本地三维引擎');
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(34, 1, .1, 155);
    const world = new T.Group();
    scene.add(world);
    const clamp = T.MathUtils.clamp;
    const v = (x, y, z) => new T.Vector3(x, y, z);
    let seed = 71384;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const rand = (min, max) => min + (max - min) * random();
    const boxGeometry = new T.BoxGeometry(1, 1, 1);
    const sphereGeometry = new T.SphereGeometry(1, 14, 9);
    const cylinderGeometry = new T.CylinderGeometry(.7, 1, 1, 8);
    const yDirection = v(0, 1, 0);
    function matte(color, options = {}) {
      return new T.MeshStandardMaterial({ color, roughness: .94, ...options });
    }
    function add(geometry, material, x, y, z, sx = 1, sy = 1, sz = 1, parent = world) {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    }
    function box(material, x, y, z, sx, sy, sz, parent = world) {
      const mesh = add(boxGeometry, material, x, y, z, sx, sy, sz, parent);
      mesh.castShadow = true;
      return mesh;
    }
    function oval(material, x, y, z, sx, sy, sz, parent = world) {
      const mesh = add(sphereGeometry, material, x, y, z, sx, sy, sz, parent);
      mesh.castShadow = true;
      return mesh;
    }
    function limb(parent, material, from, to, radius, width = 1) {
      const center = from.clone().lerp(to, .5);
      const direction = to.clone().sub(from);
      const piece = add(cylinderGeometry, material, center.x, center.y, center.z,
        radius, direction.length() + radius * .35, radius * width, parent);
      piece.quaternion.setFromUnitVectors(yDirection, direction.normalize());
      piece.castShadow = true;
      return piece;
    }
    function geometry(positions, colors, texCoords) {
      const result = new T.BufferGeometry();
      result.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      if (colors) result.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      if (texCoords) result.setAttribute('uv', new T.Float32BufferAttribute(texCoords, 2));
      result.computeVertexNormals();
      return result;
    }
    function colorBuffer(target, color, count = 3) {
      for (let index = 0; index < count; index++) target.push(color.r, color.g, color.b);
    }
    function texture(w, h, draw) {
      const surface = document.createElement('canvas');
      surface.width = w;
      surface.height = h;
      draw(surface.getContext('2d'), w, h);
      const map = new T.CanvasTexture(surface);
      map.colorSpace = T.SRGBColorSpace;
      return map;
    }

    const sky = texture(384, 256, (ctx, w, h) => {
      const wash = ctx.createLinearGradient(0, 0, 0, h);
      wash.addColorStop(0, '#a88d7c');
      wash.addColorStop(.34, '#d0a08b');
      wash.addColorStop(.58, '#eeb182');
      wash.addColorStop(.8, '#f5cc9d');
      wash.addColorStop(1, '#e0b48b');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);
      for (let index = 0; index < 70; index++) {
        const x = rand(-.22, 1.15) * w;
        const y = rand(.1, .63) * h;
        const span = rand(.06, .33) * w;
        const streak = ctx.createLinearGradient(x - span, y, x + span, y);
        streak.addColorStop(0, '#ffe0ad00');
        streak.addColorStop(.5, '#ffe0ad38');
        streak.addColorStop(1, '#ffe0ad00');
        ctx.fillStyle = streak;
        ctx.fillRect(x - span, y, span * 2, rand(.4, 2.3));
      }
    });
    scene.background = sky;
    const ambient = new T.HemisphereLight(0xffdec5, 0x8c6959, 1.55);
    const sun = new T.DirectionalLight(0xffc88b, 2.2);
    sun.position.set(10, 12, -7);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 12, bottom: -12, far: 45 });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -.0003;
    sun.shadow.normalBias = .035;
    const fill = new T.DirectionalLight(0xd9d5cd, .6);
    fill.position.set(-6, 9, 14);
    scene.add(ambient, sun, fill);

    const sunDisc = add(sphereGeometry, matte(0xfaab68, { emissive: 0xff9e56, emissiveIntensity: .85 }),
      11, 6.0, -23, 1.34, 1.34, 1.34);
    sunDisc.receiveShadow = false;
    function hill(x, z, width, depth, height, color) {
      const curved = new T.SphereGeometry(1, 38, 16);
      const points = curved.attributes.position;
      for (let index = 0; index < points.count; index++) {
        const px = points.getX(index);
        const py = points.getY(index);
        const pz = points.getZ(index);
        const ripple = Math.sin(px * 13 + pz * 5) * .08 + Math.cos(px * 22 - pz * 13) * .034;
        points.setY(index, py * (1 + ripple));
      }
      curved.computeVertexNormals();
      add(curved, matte(color), x, -.5, z, width, height, depth).receiveShadow = false;
    }
    hill(-41, -27, 25, 9, 8.2, 0xa38d82);
    hill(40, -30, 26, 9, 7.8, 0xa28d80);
    hill(-15, -35, 15, 6, 7.8, 0xa1928c);
    hill(0, -39, 18, 6, 8.8, 0xb4a399);
    hill(21, -34, 18, 7, 8.3, 0xa7968d);
    hill(-13, -25, 15, 8, 5.6, 0x766d65);
    hill(17, -27, 16, 8, 5.0, 0x8d7868);
    hill(0, -21, 10, 7, 3.75, 0x93816a);
    hill(-35, -18, 17, 7, 3.8, 0x968271);
    hill(35, -19, 18, 9, 4.2, 0x9b826e);

    const riverCenter = z => -.1 - Math.sin(z * .32) * 1.27 - Math.sin(z * .1) * 1.2;
    const riverWidth = z => 1.31 + Math.max(0, z) * .062;
    const roadCenter = z => 4.5 + Math.sin((z - 1) * .39) * .98 + Math.max(0, z) * .12;
    function height(x, z) {
      const channel = Math.abs(x - riverCenter(z)) - riverWidth(z);
      const pool = clamp((channel + .02) / .82, 0, 1);
      const relief = .14 + Math.cos(x * .32 + z * .1) * .21
        + Math.sin(x * .46 - z * .31) * .17 + Math.sin(z * .83 + x * .2) * .1;
      return -.64 * (1 - pool) + pool * relief;
    }
    const ground = new T.Color(0xa09273);
    const gravel = new T.Color(0x695f51);
    const road = new T.Color(0xd6b98e);
    const ochre = new T.Color(0xb49b6d);
    const bank = new T.Color(0x7f644d);
    function groundColor(x, z) {
      const edge = Math.abs(x - riverCenter(z)) - riverWidth(z);
      const roadOffset = Math.abs(x - roadCenter(z));
      const variation = .5 + Math.sin(x * 2.56 + z * 1.62) * .16 + Math.sin(z * 3.98 - x * .3) * .12;
      const color = ground.clone().lerp(ochre, variation);
      color.lerp(gravel, clamp(Math.sin(x * .75 + z * .22) * .21 + rand(.03, .27), 0, .51));
      color.lerp(road, clamp((1.33 - roadOffset) * 1.3, 0, .81));
      color.lerp(bank, clamp((.65 - edge), 0, .9));
      if (z < -8) color.lerp(new T.Color(0xa28b71), clamp((-8 - z) * .08, 0, .75));
      return color;
    }
    const terrain = [], terrainColors = [];
    const rows = 116, cols = 132;
    const coords = (i, j) => [-36 + i * 72 / cols, 18 - j * 64 / rows];
    function terrainTriangle(points) {
      for (const [x, z] of points) {
        terrain.push(x, height(x, z), z);
        colorBuffer(terrainColors, groundColor(x, z), 1);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const a = coords(i, j), b = coords(i + 1, j);
        const c = coords(i, j + 1), d = coords(i + 1, j + 1);
        terrainTriangle([a, b, c]);
        terrainTriangle([c, b, d]);
      }
    }
    const groundMesh = add(geometry(terrain, terrainColors), matte(0xffffff, { vertexColors: true }), 0, 0, 0);
    groundMesh.castShadow = false;

    const flow = texture(160, 512, (ctx, w, h) => {
      const wash = ctx.createLinearGradient(0, 0, w, 0);
      wash.addColorStop(0, '#656651');
      wash.addColorStop(.17, '#8d9a95');
      wash.addColorStop(.47, '#bfc3b6');
      wash.addColorStop(.63, '#ecd8b6');
      wash.addColorStop(.81, '#9da9a0');
      wash.addColorStop(1, '#666958');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1550; i++) {
        const x = rand(-15, w);
        const y = rand(0, h);
        ctx.strokeStyle = i % 5 ? '#fff0d02c' : '#464d4840';
        ctx.lineWidth = rand(.28, 1.1);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 11, y + rand(-2, 2), x + rand(6, 26), y);
        ctx.stroke();
      }
    });
    const water = [], waterUv = [];
    const waterHeight = -.41;
    for (let layer = 0; layer < 180; layer++) {
      const z = 18 - layer * .36;
      const next = z - .36;
      const left = (z) => riverCenter(z) - riverWidth(z) - .30;
      const right = (z) => riverCenter(z) + riverWidth(z) + .30;
      water.push(left(z),waterHeight,z, right(z),waterHeight,z, left(next),waterHeight,next,
        left(next),waterHeight,next, right(z),waterHeight,z, right(next),waterHeight,next);
      const p = layer / 180, q = (layer + 1) / 180;
      waterUv.push(0,p, 1,p, 0,q, 0,q, 1,p, 1,q);
    }
    add(geometry(water, null, waterUv), matte(0xd5d4cc, { map: flow, roughness: .45, metalness: .09 }), 0, 0, 0);

    function scatter(geometry, material, candidates) {
      if (!candidates.length) return;
      const batch = new T.InstancedMesh(geometry, material, candidates.length);
      const transform = new T.Object3D();
      candidates.forEach((item, index) => {
        transform.position.set(...item.position);
        transform.scale.set(...item.scale);
        transform.rotation.set(...item.rotation);
        transform.updateMatrix();
        batch.setMatrixAt(index, transform.matrix);
        if (item.color) batch.setColorAt(index, item.color);
      });
      batch.instanceMatrix.needsUpdate = true;
      batch.receiveShadow = true;
      world.add(batch);
    }
    const rocks = [];
    for (let i = 0; i < 360; i++) {
      const z = rand(-18, 12);
      const side = random() > .5 ? 1 : -1;
      const x = riverCenter(z) + side * (riverWidth(z) + rand(-.21, 1.15));
      const size = rand(.045, .31);
      rocks.push({ position: [x, Math.max(height(x,z), waterHeight) + .035, z],
        scale: [size * rand(.8, 1.65), size * rand(.48, .91), size],
        rotation: [rand(-.6, .6), rand(-Math.PI, Math.PI), rand(-.4,.4)],
        color: new T.Color(random() > .35 ? 0x74706a : 0xa0927f).multiplyScalar(rand(.68, 1.16)) });
    }
    const pebble = new T.SphereGeometry(1, 7, 5);
    scatter(pebble, matte(0xd9c9b5), rocks);

    const grass = [], shades = [];
    const wheat = [0x786043, 0xac824e, 0xc69a54, 0x855f37, 0x5f563c].map(color => new T.Color(color));
    for (let i = 0; i < 10200; i++) {
      const z = rand(-16, 11), x = rand(-16, 16);
      if (Math.abs(x - riverCenter(z)) < riverWidth(z) + .52) continue;
      if (Math.abs(x - roadCenter(z)) < random() * .46 + .74 && z > -.8) continue;
      if (Math.abs(x) < 3.7 && z > -6.6 && z < .5) continue;
      const h = height(x, z), tall = rand(.07, z > 2 ? .36 : .29);
      const bend = rand(-.06, .14);
      const width = rand(.013, .034);
      const tipZ = z + rand(-.092, .055);
      grass.push(x - width, h, z, x + width, h, z + .026, x + bend, h + tall, tipZ,
        x + bend, h + tall, tipZ, x + width, h, z + .026, x - width, h, z);
      colorBuffer(shades, wheat[Math.floor(random() * wheat.length)], 6);
    }
    add(geometry(grass, shades), matte(0xffffff, { vertexColors: true }), 0, 0, 0);

    const bridgeX = riverCenter(.28);
    const stone = [0x7b7367, 0x928776, 0xa1947e, 0xb2a18a, 0x817865].map(color => matte(color));
    const grout = matte(0x544b44);
    const handrail = matte(0xb4a088);
    const bridgeHalf = 2.82, bridgeZ = .28, bridgeWidth = 1.25;
    const bridgeDeck = x => .32 + 1.32 * Math.pow(Math.max(0, 1 - Math.abs(x) / bridgeHalf), .8);
    const bridgeArch = x => -.44 + 1.63 * Math.sqrt(Math.max(0, 1 - (x / 1.89) ** 2));
    const deckBase = x => bridgeDeck(x) - .16;
    const abutment = x => Math.abs(x) < 1.9 ? bridgeArch(x) : -.38;
    // The road crosses the stream on a stone arch. The arch opening stays open from both sides.
    for (let i = 0; i < 34; i++) {
      const a = -bridgeHalf + i * bridgeHalf / 17, b = a + bridgeHalf / 17;
      const floorA = abutment(a), floorB = abutment(b);
      const topA = deckBase(a), topB = deckBase(b);
      const x1 = bridgeX + a, x2 = bridgeX + b, z1 = bridgeZ - bridgeWidth / 2, z2 = bridgeZ + bridgeWidth / 2;
      const front = [[x1,floorA,z2],[x2,floorB,z2],[x2,topB,z2],[x1,topA,z2]];
      const back = [[x2,floorB,z1],[x1,floorA,z1],[x1,topA,z1],[x2,topB,z1]];
      const base = [[x2,floorB,z2],[x1,floorA,z2],[x1,floorA,z1],[x2,floorB,z1]];
      const panels = [front, back, base].flatMap(q => [q[0],q[1],q[2],q[0],q[2],q[3]]).flat();
      add(geometry(panels), grout, 0, 0, 0).castShadow = true;
    }
    for (let i = 0; i < 21; i++) {
      const x = -bridgeHalf + (i + .5) * bridgeHalf / 10.5;
      const slope = Math.atan2(bridgeDeck(x + .15) - bridgeDeck(x - .15), .3);
      box(stone[i % stone.length], bridgeX + x, bridgeDeck(x) - .05, bridgeZ, .28, .14, bridgeWidth + .06).rotation.z = slope;
      for (const side of [-1, 1]) {
        const z = bridgeZ + side * bridgeWidth * .48;
        const lower = abutment(x);
        const upper = bridgeDeck(x) - .11;
        const layers = Math.max(1, Math.min(4, Math.floor((upper - lower) / .17)));
        for (let course = 0; course < layers; course++) {
          const y = upper - .071 - course * .146;
          if (y < lower + .04) break;
          const tile = box(stone[(i * 2 + course + (side > 0 ? 1 : 0)) % stone.length],
            bridgeX + x, y, z, .262, .126, .13);
          tile.rotation.z = slope * .28;
        }
        if (i % 3 === 0) box(handrail, bridgeX + x, bridgeDeck(x) + .207, z, .145, .45, .16);
        if (i < 20) {
          const right = x + bridgeHalf / 10.5;
          limb(world, handrail, v(bridgeX+x,bridgeDeck(x)+.36,z), v(bridgeX+right,bridgeDeck(right)+.36,z), .072);
        }
      }
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 17; i++) {
        const arc = .075 + i * (Math.PI - .15) / 16;
        const x = 1.84 * Math.cos(arc);
        const y = -.41 + 1.62 * Math.sin(arc);
        const ring = box(stone[(i + 2) % stone.length], bridgeX + x, y, bridgeZ + side * (bridgeWidth * .5 + .09), .285, .134, .14);
        ring.rotation.z = Math.atan2(1.62 * Math.cos(arc), -1.84 * Math.sin(arc));
      }
    }

    const plasterMap = texture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#cbb99a';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1300; i++) {
        ctx.fillStyle = i % 2 ? '#8a705232' : '#e9dcc33e';
        ctx.fillRect(rand(0, w), rand(0, h), rand(.4, 5.1), rand(.5, 3.8));
      }
      const shade = ctx.createLinearGradient(0, h, 0, 0);
      shade.addColorStop(0, '#75634c69');
      shade.addColorStop(.5, '#75634c00');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    });
    const timber = matte(0x453b2f), oldWall = matte(0xddc1a0, { map: plasterMap });
    const stoneFoundation = matte(0x938574);
    const roofColors = [0x514b44, 0x5a5149, 0x60564d, 0x484341].map(color => new T.Color(color));
    const windowLight = matte(0xc58944, { emissive: 0xef9b47, emissiveIntensity: .58 });
    function makeRoof(parent, width, depth, eave, pitch) {
      const peaks = [], colors = [];
      const curve = offset => eave + pitch * (1 - Math.abs(offset)) ** 1.34;
      const columns = Math.ceil(width * 10), sections = 9;
      for (const side of [-1, 1]) {
        for (let i = 0; i < columns; i++) {
          const left = -width / 2 + i * width / columns;
          const step = width / columns;
          for (let section = 0; section < sections; section++) {
            const zA = section / sections, zB = (section + 1) / sections;
            const ramp = (x, z, h) => [
              x, curve(z) + h + .17 * Math.pow(Math.abs(x * 2 / width), 10) * z,
              side * z * depth / 2
            ];
            const lowerLeft = ramp(left, zB, 0);
            const upperLeft = ramp(left, zA, 0);
            const lowerRight = ramp(left + step, zB, 0);
            const upperRight = ramp(left + step, zA, 0);
            const aRidge = ramp(left + step * .66, zA, .068);
            const bRidge = ramp(left + step * .66, zB, .068);
            const facets = [
              [lowerLeft,bRidge,aRidge], [lowerLeft,aRidge,upperLeft],
              [bRidge,lowerRight,upperRight], [bRidge,upperRight,aRidge]
            ];
            const tile = roofColors[Math.floor(random() * roofColors.length)];
            for (const face of facets) {
              peaks.push(...(side === 1 ? face : face.slice().reverse()).flat());
              colorBuffer(colors, tile.clone().multiplyScalar(rand(.86, 1.05)));
            }
          }
        }
        const rim = matte(0x4c4039);
        for (let i = 0; i < 8; i++) {
          const a = -width / 2 + i * width / 8, b = a + width / 8;
          limb(parent, rim, v(a, eave + .17 * (a * 2 / width) ** 10, side * depth * .5),
            v(b, eave + .17 * (b * 2 / width) ** 10, side * depth * .5), .059);
        }
      }
      add(geometry(peaks,colors), matte(0xffffff, { vertexColors: true }), 0, 0, 0, 1, 1, 1, parent).castShadow = true;
      limb(parent, timber, v(-width / 2, eave + pitch + .055, 0), v(width / 2, eave + pitch + .055, 0), .077);
    }
    function house(x, z, w, d, h, angle) {
      const building = new T.Group();
      building.position.set(x, height(x, z) + .015, z);
      building.rotation.y = angle;
      world.add(building);
      box(stoneFoundation, 0, .12, 0, w + .14, .28, d + .15, building);
      box(oldWall, 0, h / 2 + .12, 0, w, h, d, building);
      const rise = h * .43, eave = h + .18;
      for (const side of [-1, 1]) {
        const x = side * w * .5;
        const face = [x,eave-.06,-d*.5, x,eave-.06,d*.5, x,eave+rise,0];
        add(geometry(side === -1 ? face : [...face.slice(3, 6),...face.slice(0,3),...face.slice(6)]), oldWall,
          0, 0, 0, 1, 1, 1, building).castShadow = true;
      }
      makeRoof(building, w + .62, d + .63, eave, rise);
      const facade = d * .5 + .03;
      box(timber, 0, h + .014, facade, w + .025, .10, .095, building);
      for (const offset of [-1, -.28, .28, 1]) {
        box(timber, w * .48 * offset, (h+.26) / 2, facade, .095, h - .13, .076, building);
      }
      box(timber, 0, h * .47, facade + .014, w * .17, h * .66, .073, building);
      const windowWidth = w * .17, windowHeight = h * .30;
      for (const side of [-1, 1]) {
        const wx = w * side * .31, wy = h * .60;
        box(timber, wx, wy, facade + .025, windowWidth + .11, windowHeight + .13, .077, building);
        box(windowLight, wx, wy, facade + .066, windowWidth, windowHeight, .028, building);
        box(timber, wx, wy, facade + .093, .045, windowHeight, .035, building);
        box(timber, wx, wy + .01, facade + .095, windowWidth, .04, .035, building);
      }
      for (let stair = 0; stair < 3; stair++) {
        box(stoneFoundation, 0, .046 + stair * .043, facade + .34 - stair * .097, w * .25, .085, .21, building);
      }
    }
    house(-2.37, -3.04, 2.70, 1.65, 1.38, .095);
    house(.45, -5.75, 2.9, 1.91, 1.52, -.07);
    house(2.31, -3.95, 2.29, 1.58, 1.18, -.10);
    house(-4.05, -6.72, 1.64, 1.41, 1.11, .15);

    const bark = [];
    const barkColors = [];
    const barkBase = new T.Color(0x422f29);
    function branchSegment(source, a, b, thick, thin, sides = 7) {
      const axis = b.clone().sub(a).normalize();
      const side = v(0, 0, 1).cross(axis).normalize();
      const normal = axis.clone().cross(side);
      const base = [], tips = [];
      for (let i = 0; i < sides; i++) {
        const angle = i * Math.PI * 2 / sides;
        const extension = side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(normal, Math.sin(angle));
        const ridge = source ? 1 + .12 * Math.sin(i * 2.4) : 1.0;
        base.push(a.clone().addScaledVector(extension, thick * ridge));
        tips.push(b.clone().addScaledVector(extension, thin * ridge));
      }
      for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides;
        const surface = [base[i],base[next],tips[i],tips[i],base[next],tips[next]];
        bark.push(...surface.flatMap(point => point.toArray()));
        colorBuffer(barkColors, barkBase.clone().multiplyScalar(rand(.78, 1.30)), 6);
      }
    }
    function fork(start, dx, dz, rise, thick, depth) {
      const elbow = start.clone().add(v(dx * .43, rise * rand(.28,.48), dz * .48));
      const tip = start.clone().add(v(dx, rise, dz));
      branchSegment(depth > 1, start, elbow, thick, thick * .73, depth > 1 ? 9 : 5);
      branchSegment(false, elbow, tip, thick * .74, thick * (depth ? .35 : .09), depth > 1 ? 8 : 5);
      if (!depth) return;
      fork(elbow, dx * rand(.13,.55) + rand(-.45, .45), dz * .44 + rand(-.45,.45),
        Math.abs(rise) * .65 + rand(.18, .48), thick * .40, depth - 1);
      fork(tip, dx * rand(.30,.59) + rand(-.30,.30), dz * .42 + rand(-.35,.35),
        Math.abs(rise) * .57 + rand(.16, .38), thick * .32, depth - 1);
      fork(tip, -.35 * dx + rand(-.4,.4), -.40 * dz + rand(-.44,.44),
        Math.abs(rise) * .33 + rand(.12,.37), thick * .18, depth - 1);
    }
    const treeX = -6.15, treeZ = 1.53;
    const base = v(treeX,height(treeX,treeZ)-.06,treeZ);
    const stump = base.clone().add(v(-.39,.83,-.07));
    const split = base.clone().add(v(-.20,1.96,-.20));
    const upper = base.clone().add(v(.36,3.23,-.34));
    const crown = base.clone().add(v(.27,4.16,-.63));
    branchSegment(true, base, stump, .49, .38, 12);
    branchSegment(true, stump, split, .37, .28, 11);
    branchSegment(true, split, upper, .28, .185, 10);
    branchSegment(true, upper, crown, .19, .105, 10);
    for (let i = 0; i < 8; i++) {
      const arc = i * .785 + rand(-.09,.09);
      const x = treeX + Math.cos(arc) * rand(.75,1.41), z = treeZ + Math.sin(arc) * rand(.7,1.23);
      branchSegment(true, stump.clone().lerp(base,.65),v(x,height(x,z)+.014,z),rand(.14,.24),.045);
    }
    fork(split, -2.15, -.35, 1.08, .182, 3);
    fork(split, .90, 1.18, 1.19, .147, 2);
    fork(upper, 2.22, -.27, .81, .181, 3);
    fork(upper, -.91, -.97, 1.25, .143, 3);
    fork(crown, .34, -.21, .88, .098, 3);
    fork(crown, -.79, .41, .43, .081, 2);
    fork(stump, -1.19, .45, .48, .162, 1);

    // Coiled dry vines, the smaller lines beneath the trunk and limbs.
    let vine = base.clone().add(v(.33,.04,.18));
    for (let i = 1; i <= 52; i++) {
      const progress = i / 52, angle = progress * 21 + .5;
      const radius = .45 - progress * .27;
      const next = base.clone().add(v(Math.cos(angle)*radius + progress*.16,
        .10 + progress*3.50, Math.sin(angle)*radius - progress*.27));
      branchSegment(false, vine,next,.035,.027,4);
      vine = next;
    }
    add(geometry(bark, barkColors), matte(0xffffff, { vertexColors: true }), 0, 0, 0).castShadow = true;

    function autumnTree(x, z, scale) {
      const oak = new T.Group(); oak.position.set(x,height(x,z)-.03,z); oak.scale.setScalar(scale); world.add(oak);
      const wood = matte(0x625044);
      limb(oak, wood, v(0, 0, 0), v(-.24, 1.73, -.1), .18);
      limb(oak, wood, v(-.07, .85, 0), v(.63, 1.97, .2), .102);
      const colors = [0x9e6f39,0xc18542,0xc49654,0x916642].map(color => matte(color));
      for (let i = 0; i < 11; i++) {
        const turn = i * 2.4;
        const spread = rand(.3,1.05);
        const x = Math.cos(turn) * spread, z = Math.sin(turn) * spread;
        const y = rand(1.55,2.56);
        limb(oak,wood,v(-.12,1.14,0),v(x,y,z), .052);
        const leaves = add(pebble,colors[i % colors.length],x,y,z,rand(.26,.56),rand(.19,.42),rand(.25,.56),oak);
        leaves.castShadow = true;
      }
    }
    autumnTree(-4.34,-3.92,1.19);
    autumnTree(4.18,-5.87,1.03);
    autumnTree(7.34,-1.64,.91);
    autumnTree(-8.58,-5.28,.95);
    autumnTree(8.71,-8.11,1.15);

    const feather = matte(0x2b2a2a), birdGeometry = geometry([
      -.07,.014,0, -.41,.16,.10, -.77,.045,.23, -.07,.014,0, -.77,.045,.23, -.37,.015,-.16,
      .07,.014,0, .77,.045,.23, .41,.16,.10, .07,.014,0, .37,.015,-.16, .77,.045,.23
    ]);
    function crow(x,y,z,angle,scale) {
      const bird = new T.Group();
      bird.position.set(x,y,z);
      bird.rotation.y = angle;
      bird.rotation.z = -.15;
      bird.scale.setScalar(scale);
      world.add(bird);
      oval(feather,0,0,0,.080,.063,.23,bird);
      oval(feather,0,.052,.20,.076,.069,.085,bird);
      add(birdGeometry,feather,0,0,0,1,1,1,bird);
    }
    crow(-8.59, 4.88, -.12, .47, .99);
    crow(-5.04, 5.42, -1.40, -.33, .88);
    crow(-3.46, 5.23, -.85, -.41, .71);

    const horseX = 4.67, horseZ = 2.04;
    const colt = new T.Group();
    colt.position.set(horseX, height(horseX,horseZ), horseZ);
    colt.rotation.y = -.38;
    world.add(colt);
    const hide = matte(0x76503a), mane = matte(0x362c2a), whiteMark = matte(0xb48a68);
    oval(hide,-.22,1.12,0,.79,.38,.29,colt);
    oval(hide,-.81,1.11,0,.36,.38,.32,colt);
    const rump = oval(hide,.49,1.22,0,.33,.37,.286,colt);
    rump.rotation.z = -.26;
    const neck = oval(hide,.69,1.56,0,.31,.52,.20,colt);
    neck.rotation.z = -.54;
    const head = oval(hide,1.05,1.87,0,.27,.227,.134,colt);
    head.rotation.z = -.26;
    oval(whiteMark,1.26,1.738,0,.19,.115,.13,colt).rotation.z = -.36;
    for (const side of [-1, 1]) {
      oval(mane,.99,2.045,.09*side,.055,.143,.038,colt).rotation.z = -.13;
      oval(mane,1.119,1.898,.119*side,.026,.031,.023,colt);
    }
    oval(mane,.588,1.80,-.011,.115,.405,.222,colt).rotation.z = -.557;
    oval(mane,1.024,1.996,.005,.164,.063,.108,colt).rotation.z = -.35;
    const gait = [
      { root:[-.78,1.1,-.15], knee:[-.95,.51,-.155], hoof:[-.63,.075,-.17] },
      { root:[-.72,1.07,.18], knee:[-.92,.49,.185], hoof:[-1.12,.075,.19] },
      { root:[.46,1.07,-.15], knee:[.22,.56,-.15], hoof:[.16,.075,-.18] },
      { root:[.52,1.08,.18], knee:[.57,.54,.182], hoof:[.67,.075,.19] }
    ];
    for (const joint of gait) {
      limb(colt,hide,v(...joint.root),v(...joint.knee),.108,.90);
      limb(colt,hide,v(...joint.knee),v(...joint.hoof),.068,.85);
      oval(mane,...joint.hoof,.103,.08,.078,colt);
    }
    limb(colt,mane,v(-1.03,1.35,0),v(-1.38,1.03,.01),.087);
    limb(colt,mane,v(-1.38,1.04,.01),v(-1.44,.63,.09),.067);
    const pack = matte(0x957d61);
    box(pack,-.18,1.457,-.025,.41,.128,.643,colt).rotation.z = -.075;
    oval(mane,-.12,1.559,-.03,.27,.128,.215,colt);

    const travelerX = 6.61, travelerZ = 2.31, travelerY = height(travelerX,travelerZ);
    const wanderer = new T.Group();
    wanderer.position.set(travelerX,travelerY,travelerZ);
    wanderer.rotation.y = -.95;
    world.add(wanderer);
    const robe = matte(0x6a6861), folds = matte(0x4c4c45), straw = matte(0xa38a63);
    const flesh = matte(0xab8162), shoe = matte(0x3c3934);
    limb(wanderer,folds,v(-.16,.91,.04),v(-.23,.15,-.17),.10);
    limb(wanderer,folds,v(.16,.91,-.03),v(.27,.13,.23),.10);
    oval(shoe,-.23,.081,-.13,.12,.08,.17,wanderer);
    oval(shoe,.27,.075,.30,.12,.08,.19,wanderer);
    const coat = new T.CylinderGeometry(.213,.367,1.05,11);
    add(coat,robe,0,1.10,0,1,1,.78,wanderer).castShadow = true;
    oval(robe,0,1.59,0,.30,.135,.22,wanderer);
    limb(wanderer,folds,v(-.102,.68,.213),v(-.065,1.43,.205),.021);
    const shoulders = [
      [v(-.20,1.56,0),v(-.40,1.15,.12),v(-.41,1.08,.31)],
      [v(.20,1.56,0),v(.40,1.16,.08),v(.40,1.21,.26)]
    ];
    for (const [a,b,c] of shoulders) {
      limb(wanderer,robe,a,b,.107);
      limb(wanderer,robe,b,c,.087);
      oval(flesh,c.x,c.y,c.z,.063,.071,.056,wanderer);
    }
    oval(flesh,0,1.75,.027,.140,.175,.135,wanderer);
    oval(shoe,0,1.86,-.032,.15,.107,.14,wanderer);
    add(new T.CylinderGeometry(.032,.408,.18,18),straw,0,1.951,0,1,1,1,wanderer).castShadow = true;
    add(new T.CylinderGeometry(.398,.408,.032,18),folds,0,1.866,0,1,1,1,wanderer).castShadow = true;
    world.updateMatrixWorld(true);
    const hand = wanderer.localToWorld(v(-.37,1.14,.33));
    const nose = colt.localToWorld(v(1.34,1.74,.13));
    const sag = hand.clone().lerp(nose,.51).add(v(0,-.23,0));
    limb(world,mane,nose,sag,.017);
    limb(world,mane,sag,hand,.017);

    const pins = {
      tree: v(-6.33, 4.05, 1.22),
      home: v(-.12, 2.4, -1.18),
      road: v(5.84, 2.61, 2.37)
    };
    function selectionRing(x, z, scale) {
      const faces = [];
      const layer = (angle, r) => {
        const px = x + Math.cos(angle) * scale * r;
        const pz = z + Math.sin(angle) * scale * r;
        return [px,Math.max(height(px,pz),waterHeight)+.04,pz];
      };
      for (let i = 0; i < 65; i++) {
        const a = i * 2 * Math.PI / 65, b = (i + 1) * 2 * Math.PI / 65;
        const c = layer(a,1), d = layer(a,.94), e = layer(b,1), f = layer(b,.94);
        faces.push(...c,...d,...e,...e,...d,...f);
      }
      const paint = matte(0xffcc75,{emissive:0xa86b21,emissiveIntensity:.60});
      const halo = add(geometry(faces),paint,0,0,0);
      halo.receiveShadow = false;
      halo.visible = false;
      return halo;
    }
    const rings = {
      tree: selectionRing(treeX, treeZ, 1.21),
      home: selectionRing(bridgeX, bridgeZ, 2.20),
      road: selectionRing(5.62, 2.26, 1.66)
    };

    const initial = { yaw: .055, pitch: .223, zoom: 1 };
    const angle = { ...initial };
    const focus = v(-.3,1.95,0);
    let animation, disposed = false, frameWidth = 0, frameHeight = 0;
    function draw() {
      animation = undefined;
      if (disposed) return;
      const bounds = canvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.65);
      if (frameWidth !== bounds.width || frameHeight !== bounds.height || renderer.getPixelRatio() !== ratio) {
        frameWidth = bounds.width;
        frameHeight = bounds.height;
        renderer.setPixelRatio(ratio);
        renderer.setSize(frameWidth,frameHeight,false);
      }
      camera.aspect = frameWidth / frameHeight;
      const distance = 20.85 * clamp(1.84 / camera.aspect, .76, 1.50) / angle.zoom;
      const horizontal = Math.cos(angle.pitch) * distance;
      camera.position.set(focus.x + Math.sin(angle.yaw) * horizontal,
        focus.y + Math.sin(angle.pitch) * distance, focus.z + Math.cos(angle.yaw) * horizontal);
      camera.lookAt(focus);
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      const projected = {};
      for (const [key,pin] of Object.entries(pins)) {
        const p = pin.clone().project(camera);
        projected[key] = { x:clamp((p.x + 1) * .5,.09,.91), y:clamp((1 - p.y) * .5,.08,.87) };
      }
      onProject(projected);
    }
    function requestDraw() {
      if (animation === undefined && !disposed) animation = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(requestDraw);
    observer.observe(canvas);
    function rotate(yawDegrees,pitchDegrees = 0) {
      angle.yaw = clamp(angle.yaw + yawDegrees * Math.PI / 180,-.84,.84);
      angle.pitch = clamp(angle.pitch + pitchDegrees * Math.PI / 180,.12,.72);
      requestDraw();
    }
    function zoom(factor) {
      angle.zoom = clamp(angle.zoom * factor,.72,1.53);
      requestDraw();
    }
    const pointers = new Map();
    function pointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId,[event.clientX,event.clientY]);
    }
    function pointerMove(event) {
      if (!pointers.has(event.pointerId)) return;
      const [oldX,oldY] = pointers.get(event.pointerId);
      const now = [event.clientX,event.clientY];
      pointers.set(event.pointerId,now);
      if (pointers.size === 1) {
        rotate((oldX - now[0]) * .28,(now[1] - oldY) * .22);
      } else if (pointers.size === 2) {
        const [x,y] = [...pointers.entries()].find(([id]) => id !== event.pointerId)[1];
        const distanceBefore = Math.max(16,Math.hypot(oldX-x,oldY-y));
        zoom(Math.max(16,Math.hypot(now[0]-x,now[1]-y)) / distanceBefore);
      }
    }
    function pointerEnd(event) { pointers.delete(event.pointerId); }
    function keyDown(event) {
      switch (event.key) {
        case 'ArrowLeft': rotate(-8); break;
        case 'ArrowRight': rotate(8); break;
        case 'ArrowUp': rotate(0,6); break;
        case 'ArrowDown': rotate(0,-6); break;
        case '+': case '=': zoom(1.13); break;
        case '-': zoom(1/1.13); break;
        case 'Home': Object.assign(angle,initial); requestDraw(); break;
        default: return;
      }
      event.preventDefault();
    }
    const listeners = {
      pointerdown:pointerDown, pointermove:pointerMove, pointerup:pointerEnd,
      lostpointercapture:pointerEnd, pointercancel:pointerEnd, keydown:keyDown
    };
    Object.entries(listeners).forEach(([event,listener]) => canvas.addEventListener(event,listener));
    requestDraw();
    return {
      rotate,
      zoom,
      resetView() { Object.assign(angle,initial); requestDraw(); },
      setSelection(key) {
        Object.entries(rings).forEach(([name,ring]) => { ring.visible = key === name; });
        requestDraw();
      },
      dispose() {
        disposed = true;
        cancelAnimationFrame(animation);
        observer.disconnect();
        Object.entries(listeners).forEach(([event,listener]) => canvas.removeEventListener(event,listener));
        const resources = new Set([sky,flow,plasterMap]);
        scene.traverse(mesh => {
          if (mesh.geometry) resources.add(mesh.geometry);
          if (mesh.material) resources.add(mesh.material);
        });
        resources.forEach(resource => resource.dispose());
        renderer.dispose();
      }
    };
  };
})();

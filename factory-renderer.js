(function () {
  'use strict';

  const STATIONS = {
    receiving:[-17,4], feed:[-12,4], fill:[-7,4], cap:[-2,4], inspect:[3,4],
    pack:[8,4], pallet:[13,4], warehouse:[15,-2], dispatch:[15,-8]
  };
  const PALETTE = {
    frame:0x263b4a, rail:0x9bafb7, chrome:0xd0dfe3, panel:0x95a9ac, steel:0x5d707d,
    machine:0x287185, teal:0x1d8c92, glass:0x8bd1e0, yellow:0xe2b345, grey:0x253743,
    fine:0x3f5964, white:0xe9edea, navy:0x152b3c, floor:0xa9b2b4, blue:0x4694ad, orange:0xcd7545
  };
  const VIEWS = {
    overview:{x:.6,y:1.0,z:-1.45,yaw:.29,pitch:.58,distance:49.0,width:47.0,zoom:1},
    line:{x:-3.8,y:1.44,z:3.0,yaw:.16,pitch:.44,distance:31.7,width:31.5,zoom:1},
    logistics:{x:13.4,y:1.6,z:-1.65,yaw:-.57,pitch:.49,distance:25.2,width:23.2,zoom:1}
  };
  const RADIUS = Math.PI / 180;
  const LIMITS = { yaw:1.18, horizontal:.28, vertical:1.22 };
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  const lerp = (a,b,fraction) => a+(b-a)*fraction;
  const smooth = f => f*f*(3-2*f);
  const running = snapshot => snapshot?.status === 'running';
  function freeProject(){}
  function freeSelect(){}

  window.createFactoryRenderer = function createFactoryRenderer(canvas, {onSelect=freeSelect,onProject=freeProject}={}) {
    const T=window.WeduGardenThree;
    if (!T || !canvas) throw new Error('找不到本地工厂三维引擎。');
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.setClearColor(0x122235,0);
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;
    const scene=new T.Scene();
    const world=new T.Group();
    const camera=new T.PerspectiveCamera(34,1,.08,180);
    scene.add(world);
    const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
    let seed=419321;
    function random(){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    }
    const materials=new Set(), extras=new Set();
    function mat(color, options={}){
      const material=new T.MeshStandardMaterial({color,roughness:.76,...options});
      materials.add(material);
      return material;
    }
    const unitBox=new T.BoxGeometry(1,1,1);
    const rounded=new T.RoundedBoxGeometry(1,1,1,1,.061);
    const round=new T.CylinderGeometry(1,1,1,24);
    const ball=new T.SphereGeometry(1,22,14);
    extras.add(unitBox);extras.add(rounded);extras.add(round);extras.add(ball);
    const anchors=new Map();
    function mark(id,position){
      const key=STATIONS[id];
      anchors.set(id,vec(position.x??key?.[0],position.y??2.8,position.z??key?.[1]));
    }
    function shape(geometry,material,x,y,z,sx,sy,sz,parent=world,cast=true){
      const mesh=new T.Mesh(geometry,material);
      mesh.position.set(x,y,z);
      mesh.scale.set(sx,sy,sz);
      mesh.castShadow=cast && !material.transparent;
      mesh.receiveShadow=!material.transparent;
      parent.add(mesh);
      return mesh;
    }
    function box(material,x,y,z,w,h,d,parent=world,{cast=true}={}){
      return shape(rounded,material,x,y,z,w,h,d,parent,cast);
    }
    function flat(material,x,y,z,w,h,d,parent=world,cast=false){
      return shape(unitBox,material,x,y,z,w,h,d,parent,cast);
    }
    function tube(material,x,y,z,radius,length,axis='y',parent=world){
      const item=shape(round,material,x,y,z,radius,length,radius,parent);
      if(axis==='x') item.rotation.z=Math.PI/2;
      if(axis==='z') item.rotation.x=Math.PI/2;
      return item;
    }
    function sphere(material,x,y,z,rx,ry,rz,parent=world){
      return shape(ball,material,x,y,z,rx,ry,rz,parent);
    }
    function beam(material,from,to,radius,parent=world){
      const a=Array.isArray(from)?vec(...from):from.clone();
      const b=Array.isArray(to)?vec(...to):to.clone();
      const d=b.clone().sub(a),m=a.clone().lerp(b,.5);
      const item=tube(material,m.x,m.y,m.z,radius,d.length(),'y',parent);
      item.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize());
      return item;
    }
    function pool(geometry,material,entries,cast=false,parent=world){
      const mesh=new T.InstancedMesh(geometry,material,entries.length);
      const item=new T.Object3D();
      entries.forEach((props,i)=>{
        item.position.set(...props.slice(0,3));
        item.scale.set(...props.slice(3,6));
        item.rotation.set(props[6]??0,props[7]??0,props[8]??0);
        item.updateMatrix();
        mesh.setMatrixAt(i,item.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
      mesh.castShadow=cast && !material.transparent;
      mesh.receiveShadow=!material.transparent;
      parent.add(mesh);
      return mesh;
    }
    function sampleTexture(w,h,paint){
      const node=document.createElement('canvas');
      node.width=w;node.height=h;
      paint(node.getContext('2d'),w,h);
      const map=new T.CanvasTexture(node);
      map.colorSpace=T.SRGBColorSpace;
      extras.add(map);
      return map;
    }
    const steel=mat(PALETTE.steel,{metalness:.24,roughness:.48});
    const rail=mat(PALETTE.rail,{metalness:.31,roughness:.48});
    const chrome=mat(PALETTE.chrome,{metalness:.24,roughness:.36});
    const edge=mat(PALETTE.frame,{metalness:.14,roughness:.61});
    const dark=mat(PALETTE.navy);
    const belt=mat(PALETTE.grey,{roughness:.94});
    const rollerMaterial=mat(PALETTE.fine,{roughness:.85});
    const wall=mat(0xa1adb6);
    const windowGlass=mat(0x477187,{emissive:0x254e69,emissiveIntensity:.30,roughness:.37,metalness:.13});
    const officeWall=mat(0x788c9b);
    const brightWindow=mat(0xb5dfe5,{emissive:0x486f80,emissiveIntensity:.61,roughness:.50});
    const shell=mat(PALETTE.panel,{metalness:.06,roughness:.62});
    const clean=mat(PALETTE.white);
    const teal=mat(PALETTE.teal,{metalness:.12,roughness:.48});
    const ports=mat(0x4c989f,{metalness:.18,roughness:.58});
    const machineBlue=mat(PALETTE.machine,{metalness:.13,roughness:.63});
    const yellow=mat(PALETTE.yellow,{roughness:.65});
    const hazard=mat(0x755a36);
    const glass=mat(PALETTE.glass,{transparent:true,opacity:.17,roughness:.11,metalness:.01,depthWrite:false});
    const copper=mat(0x9c7559,{roughness:.73});
    const cardboard=mat(0xb59063,{roughness:.94});
    const cardboardLight=mat(0xc7ab7a,{roughness:.95});
    const barcode=mat(0x485854);
    const enamelRed=mat(0xbe6e47,{roughness:.67});
    const LEDgreen=mat(0x55c998,{emissive:0x3cc48d,emissiveIntensity:.67});
    const LEDorange=mat(0xe2a959,{emissive:0xd28b35,emissiveIntensity:.77});
    const LEDred=mat(0xee704f,{emissive:0xe75345,emissiveIntensity:1.0});
    const LEDidle=mat(0x718697,{emissive:0x234666,emissiveIntensity:.23});
    const light=mat(0xc0e9f1,{emissive:0x84aeb7,emissiveIntensity:.68});
    const contract={T,world,mat,box,tube,sphere,beam,mark,random};

    const main=new T.DirectionalLight(0xfff2d9,3.0);
    main.position.set(-15,23,15);
    main.castShadow=true;
    Object.assign(main.shadow.camera,{left:-31,right:26,top:21,bottom:-22,near:1,far:72});
    main.shadow.camera.updateProjectionMatrix();
    main.shadow.mapSize.set(1536,1536);
    main.shadow.bias=-.00028;
    main.shadow.normalBias=.04;
    const roofLight=new T.DirectionalLight(0xa8d9eb,1.12);
    roofLight.position.set(16,16,-17);
    const ambient=new T.HemisphereLight(0xe7ecf7,0x526874,1.62);
    scene.add(main,roofLight,ambient);

    // Open front and roof keep the machinery visible when standing at the aisle.
    const floorMap=sampleTexture(512,320,(ctx,w,h)=>{
      ctx.fillStyle='#aeb8ba';ctx.fillRect(0,0,w,h);
      for(let i=0;i<1180;i++){
        const a=random(),b=random();
        const g=Math.round(162+random()*41);
        ctx.globalAlpha=.14;
        ctx.fillStyle='rgb('+g+','+(g+4)+','+(g+4)+')';
        ctx.fillRect(a*w,b*h,random()*15+1,random()*11+1);
      }
      ctx.globalAlpha=1;
      ctx.strokeStyle='#87989d8a';ctx.lineWidth=.55;
      for(let x=1;x<w;x+=58){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
      for(let y=1;y<h;y+=49){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    });
    const floor=mat(PALETTE.floor,{map:floorMap,roughness:.77});
    const slab=mat(0x506878,{roughness:.91});
    box(slab,0,-.44,-1.44,42.1,.67,22.52,world,{cast:false});
    box(dark,0,-.74,-1.44,42.48,.22,22.95,world,{cast:false});
    const groundGeometry=new T.PlaneGeometry(41.94,22.36);
    extras.add(groundGeometry);
    const ground=shape(groundGeometry,floor,0,-.066,-1.44,1,1,1,world,false);
    ground.rotation.x=-Math.PI/2;
    const seam=mat(0x607683);
    const aisle=mat(0xc2a658,{roughness:.99});
    const walkway=mat(0x778b91,{roughness:.99});
    for(const z of [2.64,5.44]) flat(walkway,-2.25,-.057,z,33.0,.012,.09);
    for(const z of [7.0,8.82]) flat(aisle,-1.14,-.053,z,38.6,.015,.067);
    for(const x of [-19.7,17.6]) flat(aisle,x,-.051,7.92,.074,.015,1.88);
    const walk=[]; const warningBars=[];
    for(let i=0;i<13;i++){
      const x=-18.8+2.75*i;
      walk.push([x,-.051,7.94,1.28,.011,.034],[x+.55,-.051,7.94,.25,.012,.040,0,.69],
        [x+.55,-.051,7.94,.25,.012,.040,0,-.69]);
    }
    for(const x of [-19.47,-.6,14.65]){
      for(let i=0;i<6;i++) warningBars.push([x+.25*i,-.048,7.92,.116,.016,1.44,0,-.38]);
    }
    pool(unitBox,aisle,walk);
    pool(unitBox,aisle,warningBars);
    for(const z of [-8,-4,0]) flat(seam,0,-.054,z,40,.01,.034);
    for(const x of [-10.3,.4,10.5]) flat(seam,x,-.054,-1.5,.034,.01,20.8);

    box(officeWall,0,2.04,-12.23,41.8,4.36,.34);
    box(edge,0,.13,-11.95,41.9,.30,.42);
    box(wall,0,4.33,-12.25,41.8,.68,.38);
    for(let i=0;i<9;i++){
      const x=-18.97+i*4.67;
      box(edge,x,2.46,-11.98,.16,4.5,.20);
      box(windowGlass,x+1.89,2.78,-11.98,3.07,1.59,.08);
      flat(brightWindow,x+1.89,3.431,-11.925,2.92,.14,.034);
      flat(wall,x+1.89,1.953,-11.916,3.15,.095,.057);
      for(const shift of [-.98,0,.98]) flat(rail,x+1.89+shift,2.72,-11.907,.046,1.53,.041);
      flat(rail,x+1.89,2.77,-11.895,3.06,.057,.046);
    }
    box(edge,0,4.61,-11.89,42,.19,.36);
    box(wall,20.79,1.64,-5.37,.28,3.53,13.74);
    box(edge,20.65,3.39,-5.32,.39,.22,13.72);
    for(const z of [-10.8,-6.0,-1.3]){
      box(edge,20.64,1.92,z,.20,3.5,.20);
      box(windowGlass,20.622,2.35,z+1.09,.07,1.19,2.0);
      flat(brightWindow,20.576,2.89,z+1.09,.038,.095,1.88);
    }
    box(wall,-20.84,1.48,-5.74,.25,3.03,13.10);
    box(edge,-20.64,2.99,-5.76,.26,.17,13.14);
    for(const x of [-17.9,-10.9,-3.9,3.1,10.1,17.1]){
      box(edge,x,4.61,-7.92,.21,.27,7.71,world,{cast:false});
      box(light,x,4.438,-7.58,.13,.05,5.31,world,{cast:false});
    }
    box(wall,0,4.59,-4.162,41.3,.15,.19,world,{cast:false});
    for(const x of [-17.8,-12.6,-2.8,5.6,11.0,18.7]){
      box(edge,x,2.14,-10.56,.17,4.37,.17);
      box(yellow,x,.27,-10.56,.23,.54,.23);
    }

    const conveyor={y:1.02,z:4,left:-19,right:14,width:1.25};
    function beltRun(x0,x1,z,width,from=0.81){
      const mid=(x0+x1)/2;
      box(edge,mid,from,z,x1-x0,.24,width+0.12);
      flat(belt,mid,from+.187,z,x1-x0-.05,.05,width);
      for(const d of [-1,1]){
        box(steel,mid,from+.125,z+d*(width*.5+.11),x1-x0+.14,.277,.106);
        flat(chrome,mid,from+.27,z+d*(width*.5+.11),x1-x0+.14,.035,.074);
      }
    }
    beltRun(conveyor.left,conveyor.right,conveyor.z,conveyor.width);
    const beltGroup=new T.Group();
    world.add(beltGroup);
    const rollerEntries=[];
    for(let i=0;i<99;i++) rollerEntries.push([-18.89+i*.332,1.027,4,.036,.012,1.223]);
    pool(unitBox,rollerMaterial,rollerEntries,false,beltGroup);
    for(let n=0;n<14;n++){
      const x=-18.6+n*2.38;
      for(const z of [3.46,4.54]){
        box(edge,x,.377,z,.135,.76,.152);
        box(rail,x,.095,z,.32,.095,.31);
      }
      flat(steel,x,.36,4,.10,.12,1.14);
    }
    for(const x of [-18.93,13.91]){
      tube(chrome,x,.94,4,.121,1.49,'z');
      tube(edge,x,.923,3.25,.12,.30,'z');
    }

    const bottleGlass=mat(0xa9dfe7,{transparent:true,opacity:.34,depthWrite:false,roughness:.23});
    const bottleRim=mat(0xc5edf0,{transparent:true,opacity:.66,depthWrite:false,roughness:.22});
    const water=mat(0x4eafbc,{transparent:true,opacity:.76,depthWrite:false,roughness:.40});
    const label=mat(0xe7eeed,{roughness:.81});
    const cartonTape=mat(0xd3b783,{roughness:.92});
    function contour(profile){
      const slices=18, vertices=[], index=[];
      for(const [y,r] of profile) {
        for(let i=0;i<slices;i++){
          const angle=i*2*Math.PI/slices;
          vertices.push(r*Math.cos(angle),y,r*Math.sin(angle));
        }
      }
      for(let level=0;level<profile.length-1;level++){
        for(let i=0;i<slices;i++){
          const next=(i+1)%slices, a=level*slices+i, b=level*slices+next;
          index.push(a,a+slices,b,b,a+slices,b+slices);
        }
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geometry.setIndex(index);
      geometry.computeVertexNormals();
      extras.add(geometry);
      return geometry;
    }
    const bottleShell=contour([[.003,.075],[.028,.101],[.068,.112],[.12,.113],[.41,.114],[.438,.109],
      [.484,.074],[.508,.046],[.594,.043],[.605,.049],[.628,.049]]);
    const bottleFill=contour([[.025,0],[.028,.074],[.057,.098],[.401,.098],[.41,.096],[.41,0]]);
    function bottle(parent=world){
      const base=new T.Group();
      parent.add(base);
      const body=shape(bottleShell,bottleGlass,0,0,0,1,1,1,base,false);
      body.renderOrder=5;
      const interior=shape(bottleFill,water,0,0,0,1,1,1,base,false);
      interior.renderOrder=4;
      tube(bottleRim,0,.609,0,.048,.020,'y',base);
      const lid=tube(teal,0,.643,0,.057,.051,'y',base);
      const wrap=tube(label,0,.271,0,.115,.124,'y',base);
      wrap.material=label;
      flat(teal,.006,.273,.115,.094,.041,.010,base,false);
      base.userData={interior,lid,wrap};
      return base;
    }
    function caseBox(x,y,z,w=.76,d=.65,parent=world){
      const h=.48;
      const carton=box(cardboard,x,y+h*.5,z,w,h,d,parent);
      flat(cartonTape,x,y+h+.009,z,.087,.016,d-.021,parent);
      flat(cartonTape,x,y+h*.78,z+d*.496,.087,h*.42,.010,parent);
      flat(label,x+w*.23,y+h*.24,z+d*.502,w*.19,.079,.013,parent);
      for(let i=0;i<4;i++) flat(barcode,x+w*.186+i*.025,y+h*.239,z+d*.514,.009,.056,.018,parent);
      return carton;
    }
    function safetyFeet(x,z,w,d){
      for(const s of [-1,1]) for(const v of [-1,1]){
        box(edge,x+s*w*.44,.155,z+v*d*.44,.19,.28,.21);
        box(rail,x+s*w*.44,.043,z+v*d*.44,.31,.056,.29);
      }
    }
    function machineFrame(x,z,w,d,top){
      const left=x-w*.5,right=x+w*.5,near=z+d*.5,far=z-d*.5,base=1.13;
      for(const px of [left,right]) for(const pz of [near,far]){
        box(rail,px,(base+top)/2,pz,.10,top-base,.12);
        box(chrome,px,top,pz,.145,.14,.145);
      }
      for(const py of [base,top]) {
        for (const pz of [near,far]) {
          box(chrome,x,py,pz,w+.1,.11,.12);
          if(py===top) flat(edge,x,py+.07,pz,w+.17,.05,.16);
        }
        for(const px of [left,right]) box(chrome,px,py,z,.11,.11,d+.14);
      }
      // The back guard leaves the front open for a teaching view of the mechanisms.
      box(glass,x,(base+top)*.5,far-.033,w-.08,top-base-.12,.049,world,{cast:false});
      box(glass,left-.028,(base+top)*.5,z,.048,top-base-.14,d-.14,world,{cast:false});
      box(glass,right+.028,(base+top)*.5,z,.048,top-base-.14,d-.14,world,{cast:false});
      flat(light,x,top-.10,near-.18,w*.76,.062,.11);
    }
    function screen(x,y,z,parent=world){
      box(edge,x,y,z,.43,.31,.14,parent);
      flat(ports,x,y+.011,z+.081,.30,.198,.018,parent);
      for(const d of [-1,1]) flat(LEDgreen,x+d*.10,y-.074,z+.096,.048,.034,.016,parent);
      flat(chrome,x-.058,y+.058,z+.092,.112,.024,.015,parent);
      flat(chrome,x+.012,y+.011,z+.092,.16,.02,.015,parent);
    }
    const statusLamps={};
    function lamp(id,x,y,z){
      tube(edge,x,y-.138,z,.053,.276);
      const lens=tube(LEDidle,x,y+.024,z,.092,.116);
      statusLamps[id]=lens;
      return lens;
    }
    function hatch(x,z,w,d){
      flat(hazard,x,-.049,z,w,.017,d);
      const paint=[];
      for(let i=0;i<8;i++){
        const dx=-w*.45+w*.90*i/7;
        paint.push([x+dx,-.034,z,.104,.008,d*.94,0,-.29]);
      }
      pool(unitBox,yellow,paint);
    }

    // Infeed and stock verification.
    const palletWood=mat(0xb07748,{roughness:.94});
    const storageBlue=mat(0x418286,{roughness:.81});
    for(const delta of [-1.2,1.3]){
      const x=-17.35+delta;
      for(let i=0;i<6;i++) box(palletWood,x-.72+i*.25,.137,2.0,.235,.095,1.39);
      for(const sx of [-.59,.57]) box(palletWood,x+sx,.063,2,.234,.145,1.36);
      for(let j=0;j<2;j++) for(let k=0;k<2;k++) for(let r=0;r<(delta<0?2:1);r++){
        caseBox(x-.37+.72*j,.193+r*.49,1.66+k*.67,.66,.62);
      }
    }
    box(storageBlue,-18.18,.30,5.72,.89,.55,.76);
    flat(steel,-18.18,.381,5.72,.93,.071,.80);
    box(edge,-18.16,1.25,3.08,.10,2.3,.12);
    box(rail,-18.16,2.37,3.58,.12,.11,1.11);
    box(machineBlue,-18.04,2.19,3.9,.28,.16,.32);
    // Fork clearance and main staging marks remain readable in the overview.
    hatch(-17.23,6.3,2.52,.60);
    lamp('receiving',-16.09,1.85,3.2);
    mark('receiving',{x:-17.3,y:2.68,z:4.14});

    const feedX=-12.22,feedZ=2.60;
    safetyFeet(feedX,feedZ,1.97,1.65);
    tube(shell,feedX,.64,feedZ,.91,1.03);
    tube(steel,feedX,1.048,feedZ,1.03,.19);
    tube(chrome,feedX,1.169,feedZ,1.075,.093);
    const carousel=new T.Group();
    carousel.position.set(feedX,1.234,feedZ);
    world.add(carousel);
    tube(ports,0,.076,0,.36,.152,'y',carousel);
    tube(chrome,0,.17,0,.118,.342,'y',carousel);
    for(let i=0;i<15;i++){
      const angle=i*Math.PI*2/15;
      const item=bottle(carousel);
      item.position.set(.83*Math.cos(angle),.006,.83*Math.sin(angle));
      item.scale.setScalar(.81);
      item.userData.interior.visible=false;
      item.userData.lid.visible=false;
      item.userData.wrap.visible=false;
    }
    for(let i=0;i<26;i++){
      const a=.12*Math.PI+i*1.70*Math.PI/26,b=.12*Math.PI+(i+1)*1.70*Math.PI/26;
      beam(steel,[feedX+1.106*Math.cos(a),1.48,feedZ+1.106*Math.sin(a)],
        [feedX+1.106*Math.cos(b),1.48,feedZ+1.106*Math.sin(b)],.027);
    }
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      tube(rail,feedX+1.11*Math.cos(a),1.36,feedZ+1.11*Math.sin(a),.036,.35);
    }
    box(machineBlue,-11.09,1.54,3.08,.30,.16,.37);
    box(edge,-11.09,1.298,3.08,.10,.39,.102);
    screen(-11.0,1.88,2.72);
    lamp('feed',-12.72,2.28,2.71);
    mark('feed',{x:-12.12,y:2.68,z:3.97});

    // Mixing tanks and the transfer lines are attached to the filler station.
    function tank(x,z,r,tall){
      for(let i=0;i<4;i++){
        const a=Math.PI/4+i*Math.PI/2;
        const cx=x+r*.73*Math.cos(a),cz=z+r*.73*Math.sin(a);
        tube(rail,cx,.35,cz,.071,.68);
        tube(steel,cx,.065,cz,.112,.1);
      }
      tube(shell,x,.78+tall*.5,z,r,tall);
      sphere(shell,x,tall+.77,z,r,.244,r);
      sphere(shell,x,.78,z,r,.207,r);
      for(const y of [.91,tall+.65]) tube(ports,x,y,z,r*1.005,.092);
      tube(chrome,x,tall+1.08,z,r*.24,.31);
      tube(rail,x,tall+1.245,z,r*.36,.077);
      box(steel,x,.81+tall*.42,z+r*.989,r*.16,tall*.55,.06);
      const level=mat(0x81d0d1,{emissive:0x3d676e,emissiveIntensity:.37});
      box(level,x,.91+tall*.36,z+r*1.015,r*.10,tall*.41,.05);
      tube(rail,x-r*.61,tall+.72,z+r*.64,r*.082,tall*.26);
    }
    tank(-9.16,-1.11,.88,2.12);
    tank(-6.75,-1.04,.67,1.69);
    const servicePad=mat(0x637780);
    for(const x of [-8.65,-6.77]){
      box(servicePad,x,.087,.185,.63,.13,.72);
      tube(machineBlue,x,.39,.18,.24,.64,'z');
      tube(chrome,x,.39,-.195,.153,.085,'z');
      tube(edge,x,.39,.54,.195,.075,'z');
      for(let i=0;i<5;i++) flat(rail,x-.13+i*.054,.615,.198,.017,.026,.44);
      beam(chrome,[x,.39,-.17],[x,.77,-.54],.058);
    }
    for(const [a,b] of [
      [[-9.22,3.35,-1.10],[-9.22,3.35,.712]],[[-9.22,3.35,.712],[-7.53,3.35,.712]],
      [[-7.53,3.35,.712],[-7.53,3.35,2.42]],[[-7.53,3.35,2.42],[-7.53,2.89,2.42]],
      [[-6.67,2.93,-1.03],[-6.67,2.93,.78]],[[-6.67,2.93,.78],[-6.67,3.14,2.75]],
      [[-12.01,3.73,-2.69],[-4.0,3.73,-2.69]]
    ]) {
      beam(chrome,a,b,.065);
      sphere(ports,...b,.087,.087,.087);
    }

    const fillX=-7.0;
    box(shell,fillX,.579,3.43,2.68,.89,.56);
    box(machineBlue,fillX,2.75,3.24,2.77,.49,.78);
    safetyFeet(fillX,3.99,2.44,1.43);
    machineFrame(fillX,4,2.68,1.61,3.06);
    flat(machineBlue,fillX,3.126,4,2.746,.12,1.742);
    box(shell,fillX,.60,4.73,2.53,.83,.25);
    const nozzles=[];
    for(const delta of [-.94,-.32,.32,.94]){
      const x=fillX+delta;
      tube(steel,x,2.80,4,.12,.248);
      const n=new T.Group();
      n.position.set(x,0,4);world.add(n);
      tube(chrome,0,2.495,0,.067,.448,'y',n);
      tube(ports,0,2.30,0,.045,.172,'y',n);
      tube(chrome,0,2.19,0,.028,.157,'y',n);
      nozzles.push(n);
    }
    function panelForFront(){ return shell; }
    screen(-5.52,2.46,4.704);
    lamp('fill',-5.96,3.47,4.43);
    mark('fill',{x:-7,y:3.72,z:4.12});

    const capX=-2.0;
    safetyFeet(capX,4,1.97,1.55);
    machineFrame(capX,4,1.90,1.61,2.75);
    box(shell,capX,.54,4.7,1.92,.92,.267);
    box(machineBlue,capX,2.69,3.50,1.71,.394,.65);
    const capMotor=new T.Group();
    world.add(capMotor);
    capMotor.position.set(capX,0,4);
    tube(chrome,0,2.43,0,.20,.34,'y',capMotor);
    tube(ports,0,2.19,0,.151,.19,'y',capMotor);
    tube(chrome,0,2.036,0,.088,.18,'y',capMotor);
    for(let i=0;i<8;i++){
      const a=Math.PI*i/4;
      tube(steel,.177*Math.cos(a),2.236,.177*Math.sin(a),.026,.160,'y',capMotor);
    }
    tube(chrome,-2.37,3.036,3.67,.37,.22);
    tube(teal,-2.37,3.151,3.67,.316,.113);
    tube(edge,-2.37,3.169,3.67,.222,.04);
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      tube(teal,-2.37+.224*Math.cos(a),3.197,3.67+.224*Math.sin(a),.035,.045);
    }
    beam(chrome,[-2.19,3.053,3.36],[-2.0,2.626,3.94],.056);
    screen(-.936,2.188,4.673);
    lamp('cap',-1.30,3.18,4.45);
    mark('cap',{x:-2.0,y:3.52,z:4.16});

    const inspectX=3.0;
    machineFrame(inspectX,4,2.05,1.56,2.39);
    box(dark,inspectX,2.42,4,2.11,.25,1.66);
    for (const x of [2.25,3.75]){
      box(machineBlue,x,1.75,3.36,.43,1.08,.36);
      tube(LEDorange,x,1.77,3.568,.064,.091,'z');
    }
    box(shell,inspectX,.51,3.39,1.92,.86,.47);
    flat(LEDgreen,inspectX,2.245,4,1.51,.046,.091);
    const scan=mat(0x95ffd4,{transparent:true,opacity:.32,depthWrite:false,emissive:0x41b287,emissiveIntensity:1});
    const scanSheet=flat(scan,inspectX,1.57,4,.053,1.041,1.19);
    const chute=box(rail,3.85,.745,5.39,.89,.13,1.87);
    chute.rotation.x=.27;
    for(const d of [-1,1]) box(enamelRed,3.85+d*.46,.80,5.42,.10,.169,1.78).rotation.x=.27;
    box(enamelRed,3.85,.18,6.69,1.06,.28,1.15);
    for(const d of [-1,1]){
      box(enamelRed,3.85+d*.53,.37,6.69,.14,.54,1.15);
      box(enamelRed,3.85,.37,6.69+d*.555,1.06,.54,.14);
    }
    const gate=new T.Group();
    gate.position.set(3.74,1.374,3.38);world.add(gate);
    box(yellow,0,0,.52,.078,.27,1.05,gate);
    box(edge,0,-.052,0,.158,.18,.237,gate);
    box(machineBlue,3.74,1.27,3.216,.375,.31,.356);
    screen(4.11,2.0,4.708);
    lamp('inspect',3.7,2.9,4.45);
    mark('inspect',{x:3.04,y:3.28,z:4.21});
    hatch(3.85,7.24,1.14,.41);

    // Batch static structure by surface and geometry. Glass and moving parts retain their own meshes.
    const staticGroups=new Map();
    const dynamicLamps=new Set(Object.values(statusLamps));
    for(const mesh of world.children){
      if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material.transparent||dynamicLamps.has(mesh))continue;
      const key=[mesh.geometry.id,mesh.material.id,mesh.castShadow,mesh.receiveShadow].join(':');
      if(!staticGroups.has(key))staticGroups.set(key,[]);
      staticGroups.get(key).push(mesh);
    }
    for(const pieces of staticGroups.values()){
      if(pieces.length<3)continue;
      const first=pieces[0];
      const batch=new T.InstancedMesh(first.geometry,first.material,pieces.length);
      batch.castShadow=first.castShadow;
      batch.receiveShadow=first.receiveShadow;
      pieces.forEach((mesh,index)=>{
        mesh.updateMatrix();
        batch.setMatrixAt(index,mesh.matrix);
        world.remove(mesh);
      });
      world.add(batch);
    }

    const logisticsHook=typeof window.addFactoryLogistics==='function'?window.addFactoryLogistics(contract):null;
    for(const [id,[x,z]] of Object.entries(STATIONS)){
      if(!anchors.has(id)) mark(id,{x,y:3.25,z});
    }

    const routes={
      receiving:[[-18.82,4],[-15.0,4]], feed:[[-14.9,4],[-9.72,4]],
      fill:[[-9.62,4],[-4.69,4]], cap:[[-4.60,4],[.6,4]],
      inspect:[[.67,4],[6.26,4]],pack:[[6.32,4],[9.63,4]],
      pallet:[[9.67,4],[14.06,4.05]],warehouse:[[14.78,4.65],[15.04,-2.15]],
      dispatch:[[15.04,-2.15],[15.05,-8.47]]
    };
    const inventory=new Map();
    const crateWood=mat(0xa6774e,{roughness:.94});
    const palletWrap=mat(0x8fc5c7,{transparent:true,opacity:.18,depthWrite:false});
    function cargo(type){
      if(type==='bottle') return bottle();
      const root=new T.Group();
      world.add(root);
      if(type==='case') caseBox(0,0,0,.74,.68,root);
      else {
        for(let i=0;i<5;i++) flat(crateWood,-.54+i*.27,.125,0,.21,.085,1.12,root,true);
        for(const x of [-.48,.48]) flat(crateWood,x,.048,0,.18,.09,1.12,root,true);
        for(let i=0;i<2;i++) for(let j=0;j<2;j++){
          caseBox(-.285+.57*i,.173,-.265+.53*j,.54,.51,root);
        }
        box(palletWrap,0,.405,0,1.16,.44,1.09,root,{cast:false});
      }
      return root;
    }
    function getStatusMap(snapshot){
      const source=snapshot?.stations;
      if(Array.isArray(source)) return new Map(source.map(item=>[item.id,item]));
      if(source && typeof source==='object') return new Map(Object.entries(source));
      return new Map();
    }
    function poseItem(item,queuePosition,storedPosition){
      const stage=typeof item.stage==='number'?Object.keys(STATIONS)[item.stage]:item.stage;
      const type=item.type||'bottle';
      const route=routes[stage]||routes.receiving;
      let p=clamp(Number(item.progress)||0,0,1), y=conveyor.y, angle=0;
      if(item.waiting) p=0;
      let x=lerp(route[0][0],route[1][0],p), z=lerp(route[0][1],route[1][1],p);
      if(item.reject&&stage==='inspect'){
        const move=smooth(p);
        x=lerp(3.55,3.85,move);
        z=lerp(4.17,6.69,move);
        y=lerp(1.02,.43,move);
        angle=.68*move;
      } else if(type==='pallet'){
        if(item.stored){
          const row=storedPosition%4;
          x=17.88; z=-.75-row*1.69; y=.16; angle=Math.PI*.5;
        } else if(stage==='warehouse'||stage==='dispatch'){
          y=.13; angle=Math.PI*.5;
        }
      }
      if(item.waiting){
        if(type==='pallet'&&(stage==='warehouse'||stage==='dispatch')) z+=Math.min(queuePosition,4)*.43;
        else x-=Math.min(queuePosition,11)*(type==='bottle'?.266:.72);
      }
      return {x,y,z,angle,p,stage};
    }
    function updateCargo(snapshot){
      const tags=new Set(), queue=new Map();
      let stored=0;
      for(const item of snapshot?.items??[]){
        const type=item.type||'bottle';
        const key=String(item.id);
        if(tags.size>=130) break;
        tags.add(key);
        let cached=inventory.get(key);
        if(!cached||cached.type!==type){
          if(cached) world.remove(cached.mesh);
          const mesh=cargo(type);
          mesh.traverse(part=>{part.castShadow=false;});
          cached={type,mesh};
          inventory.set(key,cached);
        }
        const current=queue.get(item.stage)||0;
        if(item.waiting) queue.set(item.stage,current+1);
        const value=poseItem(item,current,item.stored?stored++:0);
        const mesh=cached.mesh;
        mesh.visible=true;
        mesh.position.set(value.x,value.y,value.z);
        mesh.rotation.y=value.angle;
        if(type==='bottle'){
          const part=mesh.userData;
          const pathIndex=Object.keys(STATIONS).indexOf(value.stage);
          const filled=pathIndex>2?1:pathIndex===2?clamp((value.p-.24)*1.7,0,1):0;
          part.interior.visible=filled>.012;
          part.interior.scale.y=filled;
          part.lid.visible=pathIndex>3||pathIndex===3&&value.p>.50;
          part.wrap.visible=pathIndex>=4;
          mesh.scale.setScalar(item.reject?.94:1);
        }
      }
      for(const [key,cached] of inventory) if(!tags.has(key)){
        world.remove(cached.mesh);inventory.delete(key);
      }
    }

    let packet=null, stationStates=new Map();
    const stateOf=id=>stationStates.get(id)?.status??stationStates.get(id);
    const isWorking=id=>stateOf(id)==='working';
    const isFaulted=id=>stateOf(id)==='fault';
    function moveMachines(time){
      const active=running(packet);
      if(active) beltGroup.position.x=(time*.18)%.331;
      if(active&&isWorking('feed')) carousel.rotation.y=-time*.91;
      for(let i=0;i<nozzles.length;i++){
        const progress=isWorking('fill')?(.5+.5*Math.cos(time*3.1-i*.48))*.46:0;
        nozzles[i].position.y=-progress;
      }
      if(isWorking('cap')){
        capMotor.position.y=-.26-.07*Math.sin(time*3.3);
        if(active)capMotor.rotation.y=time*6.5;
      } else capMotor.position.y=0;
      const rejected=(packet?.items??[]).find(item=>item.reject&&item.stage==='inspect');
      gate.rotation.y=rejected?-.94*Math.sin(Math.PI*clamp((Number(rejected.progress)||0)*1.13,.03,1)):0;
      scanSheet.visible=isWorking('inspect');
      scanSheet.material.opacity=isWorking('inspect')?.20+.13*Math.abs(Math.sin(time*3.93)):.04;
      if(active&&isWorking('inspect')) scanSheet.position.x=inspectX+Math.sin(time*4)*.48;
      for(const [id,lens] of Object.entries(statusLamps)){
        lens.material=isFaulted(id)?LEDred:isWorking(id)?LEDgreen:stateOf(id)==='paused'?LEDorange:LEDidle;
      }
      if(typeof logisticsHook==='function') logisticsHook(packet||{},time);
      else logisticsHook?.update?.(packet||{},time);
    }

    let viewMode='overview', cameraTarget={...VIEWS.overview}, cameraNow={...cameraTarget};
    let previousW=0,previousH=0, previousRatio=0, raf=0, lost=false, disposed=false, shadowReady=false;
    let lastTime=0, visualTime=0, settled=false, needProjection=true, latestPins={};
    const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
    const pointers=new Map();
    let clickRecord=null;
    function calculateCamera(){
      const aspect=camera.aspect, fov=T.MathUtils.degToRad(camera.fov*.5);
      const fit=cameraNow.width/Math.max(.38,aspect)/(2*Math.tan(fov));
      const d=Math.max(cameraNow.distance*.895,fit*1.055)/cameraNow.zoom;
      const flatDist=Math.cos(cameraNow.pitch)*d;
      camera.position.set(cameraNow.x+Math.sin(cameraNow.yaw)*flatDist,
        cameraNow.y+Math.sin(cameraNow.pitch)*d,cameraNow.z+Math.cos(cameraNow.yaw)*flatDist);
      camera.lookAt(cameraNow.x,cameraNow.y,cameraNow.z);
      camera.updateMatrixWorld();
    }
    function updateProjection(w,h){
      const pins={};
      for(const [station,location] of anchors) {
        const p=location.clone().project(camera);
        const x=(p.x+1)*w*.5, y=(1-p.y)*h*.5;
        pins[station]={x,y,visible:p.z>=-1&&p.z<=1&&x>=12&&x<=w-12&&y>=10&&y<=h-12};
      }
      latestPins=pins;
      onProject(pins);
    }
    function requestDraw(){
      if(!raf&&!lost&&!disposed) raf=requestAnimationFrame(draw);
    }
    function draw(now){
      raf=0;
      if(lost||disposed) return;
      const {clientWidth:w,clientHeight:h}=canvas;
      if(!w||!h) return;
      const ratio=Math.min(devicePixelRatio||1,1.60);
      const changed=w!==previousW||h!==previousH||ratio!==previousRatio;
      if(changed){
        previousW=w;previousH=h;previousRatio=ratio;
        renderer.setPixelRatio(ratio);
        renderer.setSize(w,h,false);
        camera.aspect=w/h;
        camera.updateProjectionMatrix();
      }
      const step=lastTime?Math.min(.10,(now-lastTime)*.001):.02;
      if(running(packet)) visualTime+=step;
      lastTime=now;
      let moving=false;
      const mix=reduceMotion.matches?1:1-Math.exp(-step*14);
      for(const key of Object.keys(cameraTarget)){
        const from=cameraNow[key],to=cameraTarget[key];
        if(Math.abs(from-to)<.0001) {
          cameraNow[key]=to;
        } else {
          cameraNow[key]=lerp(from,to,mix);
          moving=true;
        }
      }
      if(moving||changed||needProjection||!settled){
        calculateCamera();
        updateProjection(w,h);
        needProjection=false;
      }
      settled=!moving;
      moveMachines(visualTime);
      if(!shadowReady){renderer.shadowMap.needsUpdate=true;shadowReady=true;}
      renderer.render(scene,camera);
      if(moving||running(packet))requestDraw();
    }
    function setSnapshot(snapshot){
      packet=snapshot;
      stationStates=getStatusMap(snapshot);
      updateCargo(snapshot);
      requestDraw();
    }
    function setView(name){
      if(!VIEWS[name])return;
      viewMode=name;
      cameraTarget={...VIEWS[name]};
      needProjection=true;
      requestDraw();
    }
    function focus(stationId){
      const data=STATIONS[stationId];
      if(!data)return;
      const [x,z]=data;
      cameraTarget={x,y:1.29,z:z-.34,yaw:.27,pitch:.38,distance:8.6,width:8.9,zoom:1};
      needProjection=true;
      requestDraw();
    }
    function rotate(yawDegrees,pitchDegrees=0){
      cameraTarget.yaw=clamp(cameraTarget.yaw+yawDegrees*RADIUS,-LIMITS.yaw,LIMITS.yaw);
      cameraTarget.pitch=clamp(cameraTarget.pitch+pitchDegrees*RADIUS,LIMITS.horizontal,LIMITS.vertical);
      needProjection=true;
      requestDraw();
    }
    function zoom(factor){
      if(!Number.isFinite(factor)||factor<=0)return;
      cameraTarget.zoom=clamp(cameraTarget.zoom*factor,.65,2.70);
      needProjection=true;
      requestDraw();
    }
    function hitTest(clientX,clientY){
      const rect=canvas.getBoundingClientRect(), x=clientX-rect.left,y=clientY-rect.top;
      let best=null,dist=35;
      for(const [station,pin] of Object.entries(latestPins)) {
        const distance=Math.hypot(pin.x-x,pin.y-y);
        if(pin.visible&&distance<dist){dist=distance;best=station;}
        const ground=STATIONS[station], object=vec(ground[0],1.78,ground[1]).project(camera);
        const objectDist=Math.hypot((object.x+1)*rect.width*.5-x,(1-object.y)*rect.height*.5-y);
        if(object.z>=-1&&object.z<=1&&objectDist<dist){dist=objectDist;best=station;}
      }
      if(best)onSelect(best);
    }
    function pointerBegin(event){
      if(event.pointerType==='mouse'&&event.button!==0)return;
      canvas.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId,[event.clientX,event.clientY]);
      if(pointers.size===1)clickRecord={id:event.pointerId,x:event.clientX,y:event.clientY,allowed:true};
      else if(clickRecord)clickRecord.allowed=false;
    }
    function pointerMove(event){
      if(!pointers.has(event.pointerId))return;
      const before=pointers.get(event.pointerId);
      const current=[event.clientX,event.clientY];
      pointers.set(event.pointerId,current);
      if(clickRecord&&Math.hypot(current[0]-clickRecord.x,current[1]-clickRecord.y)>6)clickRecord.allowed=false;
      if(pointers.size===1) {
        if(!clickRecord?.allowed)rotate((before[0]-current[0])*.29,(current[1]-before[1])*.24);
      } else if(pointers.size===2){
        const [x,y]=[...pointers.entries()].find(([id])=>id!==event.pointerId)[1];
        const oldDistance=Math.max(12,Math.hypot(before[0]-x,before[1]-y));
        zoom(Math.max(12,Math.hypot(current[0]-x,current[1]-y))/oldDistance);
      }
    }
    function pointerEnd(event){
      if(!pointers.has(event.pointerId))return;
      pointers.delete(event.pointerId);
      if(event.type==='pointerup'&&clickRecord?.id===event.pointerId&&clickRecord.allowed)hitTest(event.clientX,event.clientY);
      if(!pointers.size)clickRecord=null;
    }
    function wheel(event){
      event.preventDefault();
      zoom(Math.exp(-clamp(event.deltaY,-280,280)*.0015));
    }
    function keyboard(event){
      const movement={ ArrowLeft:[-7,0],ArrowRight:[7,0],ArrowUp:[0,6],ArrowDown:[0,-6] }[event.key];
      if(movement)rotate(...movement);
      else if(event.key==='Home')setView(viewMode);
      else if(event.key==='+'||event.key==='=')zoom(1.13);
      else if(event.key==='-')zoom(1/1.13);
      else return;
      event.preventDefault();
    }
    function contextLost(event){
      event.preventDefault();
      lost=true;cancelAnimationFrame(raf);raf=0;
    }
    function contextRestored(){
      lost=false;shadowReady=false;needProjection=true;
      requestDraw();
    }
    const listeners={
      pointerdown:pointerBegin,pointermove:pointerMove,pointerup:pointerEnd,
      pointercancel:pointerEnd,lostpointercapture:pointerEnd,wheel,keydown:keyboard,
      webglcontextlost:contextLost,webglcontextrestored:contextRestored
    };
    for(const [event,listener] of Object.entries(listeners))canvas.addEventListener(event,listener,{passive:false});
    const observer=new ResizeObserver(requestDraw);
    observer.observe(canvas);
    updateCargo(null);
    requestDraw();
    return {
      setSnapshot,setView,focus,rotate,zoom,resetView(){setView(viewMode);},
      dispose(){
        disposed=true;
        cancelAnimationFrame(raf);
        observer.disconnect();
        for(const [event,listener] of Object.entries(listeners))canvas.removeEventListener(event,listener);
        scene.traverse(item=>{
          if(item.geometry)extras.add(item.geometry);
          if(item.material)materials.add(item.material);
        });
        extras.forEach(item=>item.dispose?.());
        materials.forEach(item=>item.dispose?.());
        renderer.dispose();
      }
    };
  };
})();
